"""La prueba de lectura (missions.py, docs/MISIONES.md): el fan lee su voto en el
ledger y trae su número. Contra PostgreSQL de verdad."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import ForumError
from voteranking_indexer.missions import Missions, same_ledger

from conftest import load, vote
from test_foro import FANS, PRACTICE, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

ME, OTHER = FANS[0], FANS[1]
XRPL = "xrpl-testnet"
DAY = timedelta(days=1)


@pytest.fixture
def fan(store, magos, forum):  # noqa: F811
    """Las misiones y la sesión de quien lee."""
    return Missions(store.pool, XRPL), enter(forum, ME, at("2026-07-02 09:00"))


def key(missions, me, when) -> dict:
    return next(p for p in missions.shelf(me, when)["pieces"] if p["piece"] == "read")


def reads(pool) -> int:
    with pool.connection() as conn:
        return conn.execute("SELECT count(*) AS n FROM fan_ledger_reads").fetchone()["n"]


def test_the_number_counts_whole_or_by_its_last_digits():
    assert same_ledger("14203517", 14203517) and same_ledger(" 14,203,517 ", 14203517)
    assert same_ledger("3517", 14203517) and same_ledger("03517", 14203517)
    assert same_ledger("３５１７", 14203517)  # los números anchos de un teclado japonés
    for wrong in ("", "517", "3571", "114203517", "ledger", "-", "14203517 3517"):
        assert not same_ledger(wrong, 14203517), wrong


def test_reading_a_vote_grows_the_piece_once(store, fan):
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=14203517)], None)
    now = at("2026-07-02 11:00")
    # La pieza ya está abierta con el primer voto, y espera su primera lectura.
    assert (key(missions, me, now)["state"], key(missions, me, now)["stage"]) == ("open", 0)
    # Fallar no cuesta nada, no se guarda y no dice cuál era.
    assert missions.read_vote(me, "A", "3571", now) == {"match": False}
    assert reads(store.pool) == 0 and key(missions, me, now)["steps"] == 0
    first = missions.read_vote(me, "a", "3517", now)
    assert (first["match"], first["grew"], first["stage"], first["again"]) == (True, True, 1, False)
    # Leerlo otra vez acierta, pero no suma ni cambia la fecha.
    again = missions.read_vote(me, "A", "14,203,517", now + DAY)
    assert (again["match"], again["grew"], again["again"], again["read_at"]) == (True, False, True, first["read_at"])
    assert reads(store.pool) == 1 and key(missions, me, now + DAY)["steps"] == 1
    # Votar no lee: un voto nuevo no hace crecer esta pieza por sí solo.
    store.ingest(XRPL, [vote("B", ME, "gandalf", "2026-07-03 10:00", amount=1_000_000)], None)
    assert key(missions, me, now + 2 * DAY)["steps"] == 1


def test_moving_the_vote_is_not_another_reading_and_a_boost_is(store, fan):
    missions, me = fan
    now = at("2026-07-11 11:00")
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    missions.read_vote(me, "A", "1111", at("2026-07-02 11:00"))
    store.ingest(XRPL, [
        vote("B", ME, "dumbledore", "2026-07-10 10:00", move=True, block=22222),
        vote("C", ME, "dumbledore", "2026-07-10 11:00", amount=1_000_000, block=33333),
    ], None)
    # Su voto ya está leído, aunque ahora viva en otro pago.
    assert missions.read_vote(me, "B", "2222", now)["again"] is True
    assert key(missions, me, now)["steps"] == 1
    # Un Empujón es otro voto: un paso, no dos. Pagar no pesa más aquí.
    assert missions.read_vote(me, "C", "3333", now)["again"] is False
    assert key(missions, me, now)["steps"] == 2


def test_only_your_own_counted_votes(store, fan):
    missions, me = fan
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111),
        vote("O", OTHER, "merlin", "2026-07-02 10:00", block=22222),
        vote("X", ME, "nadie-con-este-nombre", "2026-07-02 10:30", block=33333),  # no contó
    ], None)
    for tx, number in (("O", "2222"), ("X", "3333"), ("Z", "1111")):
        with pytest.raises(ForumError) as err:
            missions.read_vote(me, tx, number, at("2026-07-02 11:00"))
        assert code(err) == "not_found"
    with pytest.raises(ForumError) as err:
        missions.read_vote(None, "A", "1111")
    assert code(err) == "login_required"
    assert reads(store.pool) == 0


def test_the_piece_can_be_finished_with_one_vote_per_topic(store, pool, magos, forum):  # noqa: F811
    slugs = [f"r{n:02}" for n in range(30)]
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": "wizards"}, {"kind": "candidate", "slug": "merlin"},
                      {"kind": "candidate", "slug": "gandalf"}],
            "topics": [{
                "galaxy": "wizards", "slug": slug, "title": slug, "status": "consolidated",
                "joined_at": "2026-05-01T00:00:00Z", "seasons": [{"number": 1, "starts_at": "2026-07-01T00:00:00Z"}],
                "candidates": ["merlin", "gandalf"],
            } for slug in slugs],
        })
    store.ingest(XRPL, [vote(f"T{n}", ME, "merlin", f"2026-07-02 10:{n:02d}", topic=s, block=50_000 + n)
                        for n, s in enumerate(slugs)], None)
    missions, me = Missions(pool, XRPL), enter(forum, ME, at("2026-07-02 09:00"))
    now = at("2026-07-03 12:00")
    for n in range(30):
        out = missions.read_vote(me, f"T{n}", str(50_000 + n), now)
    # Diez entran hoy y el resto, los días siguientes: nada se pierde.
    assert (key(missions, me, now)["steps"], out["waiting"]) == (10, 20)
    done = key(missions, me, now + 3 * DAY)
    assert done["steps"] == 30 and done["next"] is None


def test_my_votes_says_which_one_is_left_to_read(store, magos, forum):  # noqa: F811
    store.ingest(XRPL, [
        vote("A", PRACTICE, "gandalf", "2026-07-02 10:00", block=11111),
        vote("B", PRACTICE, "gandalf", "2026-07-02 11:00", amount=1_000_000, block=22222),
    ], None)
    client = TestClient(create_app(store, forum=forum))
    token = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}).json()["token"]
    mine = {"Authorization": f"Bearer {token}"}
    path = "/jury-room/account/ledger-reads"

    def entry() -> dict:
        topics = client.get("/jury-room/account/votes", headers=mine).json()["topics"]
        return topics[0]["status"]["by_candidate"][0]

    # Primero el más nuevo; al leerlo queda el otro, y luego ninguno.
    assert (entry()["last_tx"], entry()["unread_tx"], entry()["read_at"]) == ("B", "B", None)
    assert client.post(path, json={"tx": "B", "ledger": "2222"}).status_code == 401
    assert client.post(path, json={"tx": "B", "ledger": "9999"}, headers=mine).json() == {"match": False}
    assert client.post(path, json={"tx": "B", "ledger": "2222"}, headers=mine).json()["match"] is True
    assert entry()["unread_tx"] == "A" and entry()["read_at"]
    assert client.post(path, json={"tx": "A", "ledger": "11,111"}, headers=mine).json()["match"] is True
    assert entry()["unread_tx"] is None
    assert client.post(path, json={"tx": "Z", "ledger": "1111"}, headers=mine).status_code == 404
    # La ruta pública de una wallet no dice nada de esto.
    assert "read_at" not in client.get(f"/topics/most-powerful/wallet/{PRACTICE}").text


def test_deleting_the_account_erases_what_was_read(store, fan, forum):  # noqa: F811
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    missions.read_vote(me, "A", "1111", at("2026-07-02 11:00"))
    assert reads(store.pool) == 1
    forum.delete_account(me, at("2026-07-03 00:00"))
    assert reads(store.pool) == 0


def test_a_testnet_restart_keeps_the_form_it_had(store, fan):
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    missions.read_vote(me, "A", "1111", at("2026-07-02 11:00"))
    store.forget_chain()
    assert key(missions, me, at("2026-07-03 00:00"))["stage"] == 1
    # Si solo fue releer la misma red, sus lecturas siguen contando.
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    assert missions.read_vote(me, "A", "1111", at("2026-07-04 00:00"))["again"] is True
