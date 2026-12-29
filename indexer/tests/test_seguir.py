"""El toque "Sigo con…" (follows.py, docs/SEGUIR_UN_TEMA.md), contra PostgreSQL de verdad."""

from datetime import date

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app
from voteranking_indexer.draws import Draws
from voteranking_indexer.fans import Fans
from voteranking_indexer.follows import Follows
from voteranking_indexer.forum import ForumError
from voteranking_indexer.missions import Missions

from conftest import vote
from test_foro import FANS, PRACTICE, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

ME, OTHER = FANS[0], FANS[1]
XRPL = "xrpl-testnet"
TOPIC = "most-powerful"


def answer(path: str, response):
    """Lo que contestó una ruta pública. De `/trends` se quita desde qué hora mira: cambia con
    el reloj, no con lo que hizo nadie."""
    out = response.json()
    return {**out, "since": None} if path == "/trends" else out


def kept(pool) -> list[tuple]:
    with pool.connection() as conn:
        return [(r["slug"], r["week"], r["day"]) for r in conn.execute(
            "SELECT t.slug::text AS slug, f.week, f.day FROM fan_follows f JOIN topics t ON t.id = f.topic_id ORDER BY f.day, t.slug").fetchall()]


@pytest.fixture
def me(store, magos, forum):  # noqa: F811
    """Un fan que votó por faust la semana del 29 de junio de 2026, y otros por merlin."""
    store.ingest(XRPL, [vote("O", OTHER, "merlin", "2026-07-02 08:00"), vote("A", ME, "faust", "2026-07-02 10:00")], None)
    return enter(forum, ME, at("2026-07-02 09:00"))


def test_the_tap_is_once_per_topic_and_week(store, me):
    follows = Follows(store.pool, XRPL, 3)
    # La semana en que votó ya cuenta: el toque no guarda nada.
    first = follows.follow(me, TOPIC, at("2026-07-05 23:59"))
    assert (first["added"], first["followed"], first["counted"], kept(store.pool)) == (False, True, 1, [])
    assert first["favorite"] == {"candidate": "faust", "name": first["favorite"]["name"]} and first["news"] is None
    # El lunes empieza otra. Se guarda el tema y el día, sin hora y sin decir por quién.
    monday = follows.state(me, TOPIC, at("2026-07-06 00:00"))
    assert (monday["followed"], monday["counted"], monday["limit"], monday["week_ends_at"]) == (False, 0, 3, "2026-07-13T00:00:00Z")
    assert follows.follow(me, TOPIC, at("2026-07-08 15:30"))["added"] is True
    assert follows.follow(me, TOPIC, at("2026-07-09 15:30"))["added"] is False
    assert kept(store.pool) == [(TOPIC, date(2026, 7, 6), date(2026, 7, 8))]
    assert follows.state(me, TOPIC, at("2026-07-09 16:00"))["counted"] == 1


def test_you_need_a_vote_in_force_there(store, me, forum):  # noqa: F811
    follows = Follows(store.pool, XRPL, 3)
    new = enter(forum, FANS[2], at("2026-07-02 09:00"))
    with pytest.raises(ForumError) as err:
        follows.follow(new, TOPIC, at("2026-07-08 10:00"))
    assert code(err) == "no_vote_here"
    assert follows.state(new, TOPIC, at("2026-07-08 10:00"))["favorite"] is None
    for who, topic, why in ((None, TOPIC, "login_required"), (me, "no-existe", "not_found")):
        with pytest.raises(ForumError) as err:
            follows.follow(who, topic, at("2026-07-08 10:00"))
        assert code(err) == why
    assert kept(store.pool) == []


def test_three_topics_count_each_week(store, me, forum):  # noqa: F811
    with store.pool.connection() as conn:
        catalog.load(conn, catalog.founding()[1])
        topics = conn.execute("SELECT r.slug::text AS topic, c.slug::text AS galaxy, min(n.slug::text) AS candidate FROM topics r "
                              "JOIN topic_galaxies c ON c.topic_id = r.id JOIN topic_candidates rc ON rc.topic_id = r.id "
                              "JOIN nodes n ON n.id = rc.node_id WHERE r.slug <> %s GROUP BY 1, 2 ORDER BY 1 LIMIT 4", (TOPIC,)).fetchall()
    store.ingest(XRPL, [vote(f"T{n}", ME, t["candidate"], f"2027-01-05 1{n}:00", topic=t["topic"], galaxy=t["galaxy"])
                        for n, t in enumerate(topics)], None)
    follows = Follows(store.pool, XRPL, 3)
    for n, t in enumerate(topics[:3]):
        done = follows.follow(me, t["topic"], at("2027-01-12 10:00"))
        assert (done["added"], done["counted"]) == (True, n + 1)
    # El cuarto no suma, así que tampoco se guarda. El lunes vuelve a contar.
    with pytest.raises(ForumError) as err:
        follows.follow(me, topics[3]["topic"], at("2027-01-13 10:00"))
    assert code(err) == "week_full" and len(kept(store.pool)) == 3
    assert follows.follow(me, topics[3]["topic"], at("2027-01-18 00:00"))["added"] is True


def test_what_changed_since_the_last_time(store, me, forum):  # noqa: F811
    store.ingest(XRPL, [vote("B", FANS[2], "merlin", "2026-07-03 10:00"), vote("C", FANS[3], "circe", "2026-07-04 10:00"),
                        vote("D", FANS[4], "circe", "2026-07-04 11:00"), vote("E", "rOtra", "circe", "2026-07-07 11:00")], None)
    forum.comment(enter(forum, OTHER, at("2026-07-03 09:00")), TOPIC, "Merlin was here first", now=at("2026-07-06 12:00"))
    forum.comment(me, TOPIC, "Faust returns", now=at("2026-07-02 11:00"))
    seen = Follows(store.pool, XRPL, 3).state(me, TOPIC, at("2026-07-08 10:00"))["news"]
    assert seen["since"] == "2026-07-02T10:00:00Z" and seen["messages"] == 1
    # Empatado con merlin iba en primero, como lo enseña el sitio; ahora hay dos por delante.
    assert seen["place"] == {"was": 1, "is": 3}
    assert (seen["gained"]["candidate"], seen["gained"]["votes"]) == ("circe", 3)


def test_the_tap_is_private_and_goes_with_the_account(store, magos, forum):  # noqa: F811
    client = TestClient(create_app(store, forum=forum))
    assert client.get("/jury-room/account/follows", params={"topic": TOPIC}).status_code == 401
    assert client.post("/jury-room/account/follows", json={"topic": TOPIC}).status_code == 401
    token = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}).json()["token"]
    mine = {"Authorization": f"Bearer {token}"}
    store.ingest(XRPL, [vote("A", PRACTICE, "faust", "2026-07-02 10:00")], None)
    public = ("/topics", f"/topics/{TOPIC}", f"/topics/{TOPIC}/wallet/{PRACTICE}", "/fans", "/missions", "/home", "/trends",
              "/timeline", "/everyone", "/jury-room/threads", f"/topics/{TOPIC}/history", "/draws")
    assert all(client.get(p).status_code == 200 for p in public), {p: client.get(p).status_code for p in public}
    before = {p: answer(p, client.get(p)) for p in public}
    said = client.post("/jury-room/account/follows", json={"topic": TOPIC}, headers=mine)
    assert said.status_code == 200 and said.json()["added"] is True and said.json()["counted"] == 1
    assert "arrive" in said.json()["grew"]  # segunda semana en el tema: Llegar nace
    # Ninguna respuesta pública cambia con el toque de quien no pidió salir en el ranking de
    # fans. El toque guardado descarta el caché de lecturas, así que todas se vuelven a calcular.
    for path in public:
        again = client.get(path)
        assert again.headers.get("X-VR-Cache") != "hit" and answer(path, again) == before[path], path
    votes = client.get("/jury-room/account/votes", headers=mine).json()
    assert votes["topics"][0]["followed"] is True and votes["week"]["counted"] == 1
    # Se va con la cuenta.
    assert len(kept(store.pool)) == 1
    client.delete("/jury-room/account", headers=mine)
    assert kept(store.pool) == []


def test_the_fan_ranking_counts_the_week_of_the_tap(store, me, forum):  # noqa: F811
    """Una sola regla (decisión del 28 de diciembre de 2026): la semana del toque suma un
    punto de Constante, como en las misiones. Antes el ranking de fans no lo leía."""
    fans = Fans(forum)
    forum.set_nickname(me, "faustista", at("2026-07-02 12:00"))
    me = enter(forum, ME, at("2026-07-02 12:00"))
    fans.show(me, True, at("2026-07-02 12:00"))
    now = at("2026-07-08 12:00")
    before = fans.board(now=now)
    Follows(store.pool, XRPL, 3).follow(me, TOPIC, at("2026-07-08 10:00"))
    after = fans.board(now=now)
    assert (before["rows"][0]["steady"], after["rows"][0]["steady"]) == (1, 2)
    # Lo único que cambia son sus puntos: la tabla no dice qué tema ni qué día fue.
    assert {**after, "rows": [{**after["rows"][0], "steady": 1, "points": 1}]} == before
    assert TOPIC not in str(after) and "2026-07-08" not in str(after)


def test_the_public_table_shows_the_tap_at_once_and_only_as_a_count(store, magos, forum):  # noqa: F811
    """El toque que se guarda descarta la tabla guardada del ranking de fans, que es pública;
    el que no guarda nada, no. De él solo sale un punto más: ni el tema ni el día."""
    client = TestClient(create_app(store, forum=forum))
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00")], None)
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, ME, "wallet", at("2027-01-01 00:00").replace(year=2099))["token"]
    mine = {"Authorization": f"Bearer {token}"}
    assert client.post("/jury-room/account/fan-ranking", headers=mine, json={"show": True}).json()["member"]["fan_ranking"] is True
    path = "/fans?by=steady&period=all"
    before = client.get(path).json()["rows"]
    assert [(r["address"], r["steady"]) for r in before] == [(ME, 1)] and client.get(path).headers["X-VR-Cache"] == "hit"
    assert client.post("/jury-room/account/follows", json={"topic": TOPIC}, headers=mine).json()["added"] is True
    after = client.get(path)
    assert after.headers["X-VR-Cache"] == "miss"
    assert after.json()["rows"] == [{**before[0], "steady": 2, "points": 2}]
    assert TOPIC not in after.text and "faust" not in after.text
    assert client.get("/jury-room/account/fan-ranking?period=all", headers=mine).json()["measures"]["steady"]["points"] == 2
    # Tocar otra vez no guarda nada, así que tampoco descarta lo guardado.
    assert client.post("/jury-room/account/follows", json={"topic": TOPIC}, headers=mine).json()["added"] is False
    assert client.get(path).headers["X-VR-Cache"] == "hit"


def test_a_hidden_message_does_not_count(store, me, forum):  # noqa: F811
    post = forum.comment(me, TOPIC, "Faust returns", now=at("2026-07-08 10:00"))["id"]
    evolve = lambda: Missions(store.pool, XRPL).shelf(me, at("2026-07-20 00:00"))["pieces"][0]["steps"]  # noqa: E731
    assert evolve() == 2
    with store.pool.connection() as conn:
        conn.execute("UPDATE forum_posts SET hidden_at = now() WHERE id = %s", (post,))
    assert evolve() == 1


def test_a_wallet_without_weeks_has_none(store, me):
    draws = Draws(store.pool, type("F", (), {"chain": XRPL})(), enabled=False)
    with store.pool.connection() as conn:
        ids = {r["address"]: r["id"] for r in conn.execute("SELECT id, address FROM wallets").fetchall()}
        seen = draws._standing(conn, [ids[ME]], at("2026-06-30 00:00"))
    assert seen[ids[ME]]["weeks"] == 0
