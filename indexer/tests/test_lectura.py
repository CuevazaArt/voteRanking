"""La prueba de lectura (missions.py, docs/MISIONES.md): el fan lee su voto en el
ledger y elige su número entre tres. Contra PostgreSQL de verdad."""

from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import ForumError
from voteranking_indexer.missions import READING_REST, Missions, ledger_choices

from conftest import load, vote
from test_foro import FANS, PRACTICE, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

ME, OTHER = FANS[0], FANS[1]
XRPL = "xrpl-testnet"
DAY = timedelta(days=1)


@pytest.fixture
def cielos(pool, magos):
    """Treinta temas más de la misma galaxia, r00 a r29, en su primera temporada."""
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
    return slugs


@pytest.fixture
def fan(store, magos, forum):  # noqa: F811
    """Las misiones y la sesión de quien lee."""
    return Missions(store.pool, XRPL), enter(forum, ME, at("2026-07-02 09:00"))


def key(missions, me, when) -> dict:
    return next(p for p in missions.shelf(me, when)["pieces"] if p["piece"] == "read")


def reads(pool, table="fan_ledger_reads") -> int:
    with pool.connection() as conn:
        return conn.execute(f"SELECT count(*) AS n FROM {table}").fetchone()["n"]


def test_nothing_in_the_three_numbers_tells_which_one_it_is():
    block, places = 14203517, Counter()
    for n in range(3000):
        numbers = ledger_choices(block, str(n))
        assert numbers == sorted(numbers) and block in numbers
        # Se reconocen de memoria: sus últimas cuatro cifras son distintas.
        assert len({x % 10_000 for x in numbers}) == 3
        places[numbers.index(block)] += 1
    # El verdadero sale tanto al principio como en medio o al final.
    assert all(850 < places[i] < 1150 for i in range(3)), places
    assert ledger_choices(block, "a") == ledger_choices(block, "a") != ledger_choices(block, "b")
    # Con la red recién nacida no salen números que no existen.
    assert all(min(ledger_choices(7, str(n))) == 7 for n in range(50))


def test_reading_a_vote_grows_the_piece_once(store, fan):
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=14203517)], None)
    now = at("2026-07-02 11:00")
    # La pieza ya está abierta con el primer voto, y espera su primera lectura.
    assert (key(missions, me, now)["state"], key(missions, me, now)["stage"]) == ("open", 0)
    asked = missions.ledger_choices(me, "a", now)
    assert asked["wait"] == 0 and len(asked["choices"]) == 3 and 14203517 in asked["choices"]
    # Preguntar otra vez da los mismos: si cambiaran, el que se repite sería el bueno.
    assert missions.ledger_choices(me, "A", now + DAY) == asked
    first = missions.read_vote(me, "a", 14203517, now)
    assert (first["match"], first["grew"], first["stage"], first["again"]) == (True, True, 1, False)
    # Leerlo otra vez acierta, pero no suma ni cambia la fecha. Y uno ya leído no hace descansar a nadie.
    again = missions.read_vote(me, "A", 14203517, now + DAY)
    assert (again["match"], again["grew"], again["again"], again["read_at"]) == (True, False, True, first["read_at"])
    assert missions.read_vote(me, "A", 1, now + DAY) == {"match": False, "wait": 0}
    assert reads(store.pool) == 1 and key(missions, me, now + DAY)["steps"] == 1
    assert reads(store.pool, "fan_ledger_misses") == 0
    # Votar no lee: un voto nuevo no hace crecer esta pieza por sí solo.
    store.ingest(XRPL, [vote("B", ME, "gandalf", "2026-07-03 10:00", amount=1_000_000)], None)
    assert key(missions, me, now + 2 * DAY)["steps"] == 1


def test_a_miss_takes_nothing_but_the_question_rests(store, fan, cielos):
    missions, me = fan
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-07-02 10:00", block=14203517),
        vote("B", ME, "gandalf", "2026-07-02 10:30", topic="r00", block=14203999),
        vote("C", ME, "gandalf", "2026-07-02 10:40", topic="r01", block=14204200),
    ], None)
    now, rest = at("2026-07-02 11:00"), int(READING_REST.total_seconds())
    missions.read_vote(me, "A", 14203517, now)
    before = missions.ledger_choices(me, "B", now)["choices"]
    wrong = next(n for n in before if n != 14203999)
    # No dice cuál era, y lo ganado se queda.
    assert missions.read_vote(me, "B", wrong, now) == {"match": False, "wait": rest}
    assert (key(missions, me, now)["steps"], key(missions, me, now)["stage"]) == (1, 1)
    # Mientras descansa no hay números ni respuesta, en ninguno de sus votos, ni con el bueno.
    later = now + READING_REST / 2
    for tx, block in (("B", 14203999), ("C", 14204200)):
        assert missions.ledger_choices(me, tx, later) == {"choices": [], "wait": rest // 2}
        assert missions.read_vote(me, tx, block, later) == {"match": None, "wait": rest // 2}
    # Probar suerte mientras tanto no alarga la espera. Al volver, los otros dos números son nuevos.
    done = now + READING_REST
    after = missions.ledger_choices(me, "B", done)
    assert after["wait"] == 0 and 14203999 in after["choices"] and after["choices"] != before
    assert missions.read_vote(me, "B", 14203999, done)["match"] is True
    assert key(missions, me, done)["steps"] == 2
    # De los fallos queda una sola fila, con cuándo fue el último.
    missions.read_vote(me, "C", 1, done)
    assert reads(store.pool, "fan_ledger_misses") == 1


def test_three_answers_at_once_are_one_try(store, fan):
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=14203517)], None)
    now = at("2026-07-02 11:00")
    numbers = missions.ledger_choices(me, "A", now)["choices"]
    with ThreadPoolExecutor(3) as at_once:
        got = [r["match"] for r in at_once.map(lambda n: missions.read_vote(me, "A", n, now), numbers)]
    # O acertó a la primera (y los otros dos ya no cuentan), o falló y nadie miró los demás.
    assert got.count(False) == 1 or got.count(True) == 1
    assert reads(store.pool) + reads(store.pool, "fan_ledger_misses") == 1


def test_moving_the_vote_is_not_another_reading_and_a_boost_is_not_read(store, fan):
    missions, me = fan
    now = at("2026-07-11 11:00")
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    missions.read_vote(me, "A", 11111, at("2026-07-02 11:00"))
    store.ingest(XRPL, [
        vote("B", ME, "dumbledore", "2026-07-10 10:00", move=True, block=22222),
        vote("C", ME, "dumbledore", "2026-07-10 11:00", amount=1_000_000, block=33333),
    ], None)
    # Su voto ya está leído, aunque ahora viva en otro pago.
    assert missions.read_vote(me, "B", 22222, now)["again"] is True
    assert key(missions, me, now)["steps"] == 1
    # Los Boosts ya no suman en ninguna pieza: no se leen.
    with pytest.raises(ForumError) as err:
        missions.read_vote(me, "C", 33333, now)
    assert code(err) == "not_found" and key(missions, me, now)["steps"] == 1


def test_only_your_own_counted_votes(store, fan):
    missions, me = fan
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111),
        vote("O", OTHER, "merlin", "2026-07-02 10:00", block=22222),
        vote("X", ME, "nadie-con-este-nombre", "2026-07-02 10:30", block=33333),  # no contó
    ], None)
    for tx, number in (("O", 22222), ("X", 33333), ("Z", 11111)):
        with pytest.raises(ForumError) as err:
            missions.read_vote(me, tx, number, at("2026-07-02 11:00"))
        assert code(err) == "not_found"
        with pytest.raises(ForumError) as err:
            missions.ledger_choices(me, tx, at("2026-07-02 11:00"))
        assert code(err) == "not_found"
    with pytest.raises(ForumError) as err:
        missions.read_vote(None, "A", 11111)
    assert code(err) == "login_required"
    assert reads(store.pool) == reads(store.pool, "fan_ledger_misses") == 0


def test_the_piece_can_be_finished_with_ten_votes(store, pool, cielos, forum):  # noqa: F811
    store.ingest(XRPL, [vote(f"T{n}", ME, "merlin", f"2026-07-02 10:{n:02d}", topic=s, block=50_000 + n)
                        for n, s in enumerate(cielos)], None)
    missions, me = Missions(pool, XRPL), enter(forum, ME, at("2026-07-02 09:00"))
    now = at("2026-07-03 12:00")
    for n in range(30):
        out = missions.read_vote(me, f"T{n}", 50_000 + n, now)
    # Diez entran hoy y el resto, los días siguientes: nada se pierde. Ya ganó todas sus
    # formas, pero la pieza cambia una vez por semana.
    assert (key(missions, me, now)["steps"], out["waiting"], out["stage"], out["ready"]) == (10, 20, 1, True)
    assert key(missions, me, now + 7 * DAY)["stage"] == 2
    done = key(missions, me, now + 35 * DAY)
    assert done["steps"] == 30 and done["next"] is None and not done["ready"]


def test_my_votes_says_which_one_is_left_to_read(store, cielos, forum):  # noqa: F811
    store.ingest(XRPL, [
        vote("A", PRACTICE, "gandalf", "2026-07-02 10:00", block=11111),
        vote("P", PRACTICE, "gandalf", "2026-07-02 11:00", amount=1_000_000, block=22222),
        vote("B", PRACTICE, "gandalf", "2026-07-02 11:30", topic="r00", block=22223),
    ], None)
    client = TestClient(create_app(store, forum=forum))
    token = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}).json()["token"]
    mine = {"Authorization": f"Bearer {token}"}
    path = "/jury-room/account/ledger-reads"

    def entry(topic: str = "most-powerful") -> dict:
        topics = client.get("/jury-room/account/votes", headers=mine).json()["topics"]
        return next(t for t in topics if t["topic"] == topic)["status"]["by_candidate"][0]

    # Lo que se lee es su voto propio, aunque lo último que mandó ahí sea un Boost.
    assert (entry()["last_tx"], entry()["unread_tx"], entry()["read_at"]) == ("P", "A", None)
    assert client.post(path, json={"tx": "B", "ledger": 22223}).status_code == 401
    assert client.get(path, params={"tx": "B"}).status_code == 401
    asked = client.get(path, params={"tx": "B"}, headers=mine).json()
    assert 22223 in asked["choices"] and asked["wait"] == 0
    assert client.post(path, json={"tx": "B", "ledger": 22223}, headers=mine).json()["match"] is True
    assert entry("r00")["unread_tx"] is None and entry("r00")["read_at"] and entry()["unread_tx"] == "A"
    assert client.post(path, json={"tx": "A", "ledger": 11111}, headers=mine).json()["match"] is True
    assert entry()["unread_tx"] is None
    assert client.post(path, json={"tx": "Z", "ledger": 1111}, headers=mine).status_code == 404
    assert client.get(path, params={"tx": "Z"}, headers=mine).status_code == 404
    # Un fallo también se dice por aquí, y la pregunta queda cerrada.
    store.ingest(XRPL, [vote("D", PRACTICE, "gandalf", "2026-07-02 12:00", topic="r01", block=33333)], None)
    missed = client.post(path, json={"tx": "D", "ledger": 1}, headers=mine).json()
    assert missed["match"] is False and missed["wait"] > 3500
    assert client.get(path, params={"tx": "D"}, headers=mine).json()["choices"] == []
    # La ruta pública de una wallet no dice nada de esto.
    assert "read_at" not in client.get(f"/topics/most-powerful/wallet/{PRACTICE}").text


def test_deleting_the_account_erases_what_was_read(store, fan, forum, cielos):  # noqa: F811
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    missions.read_vote(me, "A", 11111, at("2026-07-02 11:00"))
    store.ingest(XRPL, [vote("B", ME, "gandalf", "2026-07-02 11:30", topic="r00", block=22222)], None)
    missions.read_vote(me, "B", 1, at("2026-07-02 12:00"))
    assert reads(store.pool) == reads(store.pool, "fan_ledger_misses") == 1
    forum.delete_account(me, at("2026-07-03 00:00"))
    assert reads(store.pool) == reads(store.pool, "fan_ledger_misses") == 0


def test_a_testnet_restart_keeps_the_form_it_had(store, fan):
    missions, me = fan
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    missions.read_vote(me, "A", 11111, at("2026-07-02 11:00"))
    store.forget_chain()
    assert key(missions, me, at("2026-07-03 00:00"))["stage"] == 1
    # Si solo fue releer la misma red, sus lecturas siguen contando.
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00", block=11111)], None)
    assert missions.read_vote(me, "A", 11111, at("2026-07-04 00:00"))["again"] is True
