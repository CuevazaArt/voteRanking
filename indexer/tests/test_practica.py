"""Los votos de práctica por wallet (practice.py, docs/PRACTICA.md), contra PostgreSQL de verdad."""

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import ForumError
from voteranking_indexer.housekeeping import sweep
from voteranking_indexer.practice import Practice
from voteranking_indexer.profiles import Social

from conftest import vote
from test_foro import FANS, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

ME, OTHER = FANS[0], FANS[1]
XRPL = "xrpl-testnet"
TOPIC = "most-powerful"
PATH = "/jury-room/account/practice"
NOW = at("2026-08-01 10:00")


def kept(pool) -> int:
    with pool.connection() as conn:
        return conn.execute("SELECT count(*) AS n FROM practice_votes").fetchone()["n"]


def picks(answer: dict) -> list[tuple]:
    return [(v["topic"], v["candidate"], v["season"]) for v in answer["votes"]]


def site(store, forum, practice="1") -> TestClient:  # noqa: F811
    return TestClient(create_app(store, forum=forum, settings=Settings(
        project_account="rProyecto", xrpl_url="https://s.altnet.rippletest.net:51234", cost_unit_drops=1000,
        poll_seconds=5, practice=practice)))


def headers(forum, address) -> dict:  # noqa: F811
    with forum.pool.connection() as conn:
        return {"Authorization": f"Bearer {forum._open_session(conn, address, 'wallet', at('2027-01-04 12:00'))['token']}"}


def test_one_per_topic_and_season_and_it_changes_at_will(pool, magos, forum):  # noqa: F811
    practice, me = Practice(forum, Social("1")), enter(forum, ME)
    assert practice.votes(me, NOW) == {"votes": []}
    first = practice.save(me, TOPIC, "merlin", NOW)
    assert picks(first) == [(TOPIC, "merlin", 2)]
    assert {k: first["votes"][0][k] for k in ("galaxy", "title", "season_ends_at")} == {
        "galaxy": "wizards", "title": "Which wizard is the most powerful?", "season_ends_at": None}
    # Sin espera: en el mismo minuto se cambia, y sigue habiendo una.
    assert picks(practice.save(me, TOPIC, "faust", NOW)) == [(TOPIC, "faust", 2)]
    assert kept(pool) == 1
    # Otra sesión de la misma wallet, como en otro aparato, ve lo mismo. Otra wallet, no.
    assert picks(practice.votes(enter(forum, ME), NOW)) == [(TOPIC, "faust", 2)]
    assert practice.votes(enter(forum, OTHER), NOW) == {"votes": []}
    assert practice.delete(me, TOPIC, NOW) == {"votes": []} and kept(pool) == 0
    assert practice.delete(me, TOPIC, NOW) == {"votes": []}  # borrar dos veces no es un error


@pytest.mark.parametrize("who, topic, candidate, when, why", [
    (None, TOPIC, "merlin", NOW, "login_required"),
    (ME, "no-existe", "merlin", NOW, "not_found"),
    (ME, TOPIC, "prospero", NOW, "not_found"),  # existe en el catálogo, no compite aquí
    (ME, TOPIC, "merlin", at("2026-05-20 10:00"), "season_over"),  # antes de la primera temporada
])
def test_what_cannot_be_saved(pool, magos, forum, who, topic, candidate, when, why):  # noqa: F811
    with pytest.raises(ForumError) as err:
        Practice(forum, Social("1")).save(who and enter(forum, who), topic, candidate, when)
    assert code(err) == why and kept(pool) == 0


@pytest.mark.new_accounts
def test_it_needs_the_age_answered_like_the_rest_of_the_account(pool, magos, forum):  # noqa: F811
    with pytest.raises(ForumError) as err:
        Practice(forum, Social("1")).save(enter(forum, ME), TOPIC, "merlin", NOW)
    assert code(err) == "age_required" and kept(pool) == 0


def test_a_new_season_starts_without_practice_and_the_old_one_is_swept(pool, magos, forum):  # noqa: F811
    practice, me = Practice(forum, Social("1")), enter(forum, ME)
    june = at("2026-06-15 10:00")
    assert picks(practice.save(me, TOPIC, "merlin", june)) == [(TOPIC, "merlin", 1)]
    assert practice.votes(me, NOW) == {"votes": []}
    practice.save(me, TOPIC, "faust", NOW)
    assert kept(pool) == 2
    sweep(pool, NOW)
    assert kept(pool) == 1 and picks(practice.votes(me, NOW)) == [(TOPIC, "faust", 2)]


def test_who_left_the_topic_is_no_longer_shown(pool, magos, forum):  # noqa: F811
    practice, me = Practice(forum, Social("1")), enter(forum, ME)
    practice.save(me, TOPIC, "merlin", NOW)
    with pool.connection() as conn:
        conn.execute("UPDATE topic_candidates SET retired_at = %s WHERE node_id = (SELECT id FROM nodes WHERE slug = 'merlin')", (NOW,))
    assert practice.votes(me, NOW) == {"votes": []}


def test_practice_is_never_a_vote(store, magos, forum):  # noqa: F811
    """Ninguna respuesta pública cambia, ni lo propio que sale de los votos."""
    client = site(store, forum)
    mine = headers(forum, ME)
    store.ingest(XRPL, [vote("A", OTHER, "faust", "2026-07-02 10:00")], None)
    public = ("/topics", f"/topics/{TOPIC}", f"/topics/{TOPIC}?view=alltime", f"/topics/{TOPIC}/wallet/{ME}", "/fans", "/missions",
              "/home", "/trends", "/timeline", "/everyone", "/network", f"/topics/{TOPIC}/history", "/draws", "/jury-room/threads")
    own = (f"/jury-room/account/votes/{TOPIC}", "/jury-room/account/votes", "/jury-room/account/missions",
           f"/jury-room/account/follows?topic={TOPIC}")
    before = {p: client.get(p).text for p in public} | {p: client.get(p, headers=mine).text for p in own}
    assert all(client.get(p).status_code == 200 for p in public) and all(client.get(p, headers=mine).status_code == 200 for p in own)
    saved = client.post(PATH, json={"topic": TOPIC, "candidate": "merlin"}, headers=mine)
    assert saved.status_code == 200 and picks(saved.json()) == [(TOPIC, "merlin", 2)]
    assert client.get("/topics").headers["X-VR-Cache"] == "hit"  # no descarta el caché de lecturas
    assert before == {p: client.get(p).text for p in public} | {p: client.get(p, headers=mine).text for p in own}
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM votes").fetchone()["n"] == 1
        assert conn.execute("SELECT count(*) AS n FROM chain_votes").fetchone()["n"] == 1
    store.rebuild()  # recontar desde el ledger no la cuenta ni la borra
    assert client.get(f"/topics/{TOPIC}").text == before[f"/topics/{TOPIC}"]
    assert picks(client.get(PATH, headers=mine).json()) == [(TOPIC, "merlin", 2)]


def test_only_its_owner_and_it_goes_with_the_account(store, magos, forum):  # noqa: F811
    client = site(store, forum)
    assert [client.get(PATH).status_code, client.post(PATH, json={"topic": TOPIC, "candidate": "merlin"}).status_code,
            client.delete(f"{PATH}/{TOPIC}").status_code] == [401] * 3
    mine = headers(forum, ME)
    client.post(PATH, json={"topic": TOPIC, "candidate": "merlin"}, headers=mine)
    assert client.get(PATH, headers=headers(forum, OTHER)).json() == {"votes": []}
    assert client.delete(f"{PATH}/{TOPIC}", headers=headers(forum, OTHER)).json() == {"votes": []}
    assert kept(store.pool) == 1  # nadie borra la de otro
    # Con algo escrito en el foro, la fila del miembro se queda al borrar la cuenta: la práctica no.
    forum.comment(enter(forum, ME), TOPIC, "Merlin was here first")
    assert client.delete("/jury-room/account", headers=mine).status_code == 200
    assert kept(store.pool) == 0


def test_the_switch(store, magos, forum):  # noqa: F811
    """Vacío: nadie. Una lista: solo esas wallets. "1": todos."""
    body = {"topic": TOPIC, "candidate": "merlin"}
    for mode, me_on, other_on in (("", False, False), (ME, True, False), (f"{ME}, {OTHER}", True, True), ("1", True, True)):
        client = site(store, forum, mode)
        for who, on in ((ME, me_on), (OTHER, other_on)):
            mine = headers(forum, who)
            assert client.get("/jury-room/me", headers=mine).json()["practice_votes"] is on, (mode, who)
            codes = {client.get(PATH, headers=mine).status_code, client.post(PATH, json=body, headers=mine).status_code,
                     client.delete(f"{PATH}/{TOPIC}", headers=mine).status_code}
            assert codes == {200 if on else 404}, (mode, who)
    assert client.get("/jury-room/me").json()["member"] is None
    assert Settings.from_env().practice == ""  # sin la variable, apagado
