"""Lo que la web necesita para el voto: el veredicto de un pago y cómo va una wallet."""

from fastapi.testclient import TestClient

from voteranking_indexer import engine
from voteranking_indexer.api import create_app
from voteranking_indexer.engine import Rules
from voteranking_indexer.store import Store

from conftest import HOUR, table, vote


def test_verdict_of_a_vote_that_counted(store, magos):
    store.ingest("xrpl-testnet", [
        vote("AA11", "w1", "gandalf", "2026-08-01 10:00"),
        vote("BB22", "w2", "gandalf", "2026-08-01 10:05"),
    ], None)
    verdict = store.vote_verdict("BB22")
    assert (verdict["accepted"], verdict["reason"], verdict["kind"]) == (True, None, "free")
    assert (verdict["community"], verdict["ranking"], verdict["candidate"]) == ("wizards", "most-powerful", "gandalf")
    assert (verdict["wallet"], verdict["season"], verdict["vote_number"]) == ("w2", 2, 1)
    # Cómo quedó su candidato: primero, con los dos votos.
    assert (verdict["position"], verdict["candidate_votes"]) == (1, 2)
    assert verdict["moved"] is False and verdict["moved_from"] is None


def test_tied_candidates_share_the_place_shown(store, magos):
    """Con los mismos votos, el mismo lugar: el veredicto y la búsqueda dicen 1º
    a los dos, aunque el orden único (position) ponga a uno segundo."""
    store.ingest("xrpl-testnet", [
        vote("AA11", "w1", "merlin", "2026-08-01 10:00"),
        vote("BB22", "w2", "gandalf", "2026-08-01 10:05"),
    ], None)
    first, second = store.vote_verdict("AA11"), store.vote_verdict("BB22")
    assert {first["position"], second["position"]} == {1, 2}
    assert (first["rank"], second["rank"]) == (1, 1)
    places = {slug: store.search(slug)["candidates"][0]["rankings"][0]
              for slug in ("merlin", "gandalf", "dumbledore")}
    assert {s: (p["rank"], p["votes"]) for s, p in places.items()} == {
        "merlin": (1, 1), "gandalf": (1, 1), "dumbledore": (3, 0)}


def test_verdict_explains_why_a_payment_did_not_count(store, magos):
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00"),
        vote("B", "w1", "gandalf", "2026-08-01 10:10", move=True),     # antes de la hora de espera
        vote("C", "w1", "merlin", "2026-08-01 10:20", amount=500),     # no alcanza para el voto 2
        vote("D", "w1", "saruman", "2026-08-01 10:30"),                # no compite
    ], None)
    assert store.vote_verdict("B")["reason"] == engine.COOLDOWN
    underpaid = store.vote_verdict("C")
    assert (underpaid["accepted"], underpaid["reason"], underpaid["kind"]) == (False, engine.UNDERPAID, "paid")
    assert (underpaid["cost_drops"], underpaid["paid_drops"]) == (1000, 500)
    # Un pago que no contó no presume posición.
    assert underpaid["position"] is None and underpaid["candidate_votes"] is None
    assert underpaid["rank"] is None
    assert store.vote_verdict("D")["reason"] == engine.UNKNOWN_CANDIDATE


def test_verdict_of_a_moved_vote_says_where_it_came_from(store, magos):
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00"),
        vote("B", "w1", "dumbledore", "2026-08-01 12:00", move=True),
    ], None)
    moved = store.vote_verdict("B")
    assert (moved["accepted"], moved["kind"], moved["moved"], moved["moved_from"]) == (True, "free", True, "merlin")
    assert (moved["position"], moved["candidate_votes"]) == (1, 1)


def test_verdict_endpoint(store, magos):
    client = TestClient(create_app(store))
    # Antes de que el lector lea el pago, no hay veredicto: la web sigue esperando.
    assert client.get("/votes/xrpl-testnet/ABCDEF").json() == {"found": False}
    store.ingest("xrpl-testnet", [vote("ABCDEF", "w1", "merlin", "2026-08-01 10:00")], None)
    # El hash se compara sin distinguir mayúsculas, como lo muestran las wallets.
    found = client.get("/votes/xrpl-testnet/abcdef").json()
    assert (found["found"], found["accepted"], found["candidate"]) == (True, True, "merlin")
    # En otra cadena ese pago no existe.
    assert client.get("/votes/otra-cadena/ABCDEF").json() == {"found": False}


def test_a_missing_vote_says_how_far_the_chain_was_read(store, magos):
    """Con eso la web sabe si un pago todavía puede entrar o ya venció."""
    client = TestClient(create_app(store))
    store.ingest("xrpl-testnet", [], 742_900)
    assert client.get("/votes/xrpl-testnet/ABCDEF").json() == {"found": False, "read_until": 742_900}
    assert client.get("/votes/otra-cadena/ABCDEF").json() == {"found": False}
    store.ingest("xrpl-testnet", [vote("ABCDEF", "w1", "merlin", "2026-08-01 10:00")], 742_901)
    found = client.get("/votes/xrpl-testnet/ABCDEF").json()
    assert found["found"] and "read_until" not in found


def test_the_reading_point_is_taken_before_looking_for_the_vote(store, magos, monkeypatch):
    """Si un voto entra entre las dos preguntas, no se puede dar por perdido."""
    client = TestClient(create_app(store))
    store.ingest("xrpl-testnet", [], 100)
    buscar = store.vote_verdict

    def entra_despues(tx, chain):
        nada = buscar(tx, chain)
        store.ingest("xrpl-testnet", [vote("ABCDEF", "w1", "merlin", "2026-08-01 10:00")], 200)
        return nada

    monkeypatch.setattr(store, "vote_verdict", entra_despues)
    assert client.get("/votes/xrpl-testnet/ABCDEF").json() == {"found": False, "read_until": 100}


def test_wallet_status_says_where_each_vote_is(store, magos):
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00"),
        vote("B", "w1", "gandalf", "2026-08-01 10:10", amount=1000),
        vote("C", "w1", "gandalf", "2026-08-01 10:20", amount=4000),
        vote("D", "w1", "dumbledore", "2026-08-01 12:00", move=True),
    ], None)
    status = store.wallet_status("w1", "wizards", "most-powerful")
    assert (status["votes"], status["paid_votes"], status["next_cost_drops"]) == (3, 2, 9000)
    assert status["by_candidate"] == [
        {"candidate": "gandalf", "votes": 2, "free": False, "last_tx": "C"},  # el más reciente de los dos
        {"candidate": "dumbledore", "votes": 1, "free": True, "last_tx": "D"},
    ]
    assert status["free_vote"]["candidate"] == "dumbledore"
    assert status["free_vote"]["can_move_at"] - status["free_vote"]["cast_at"] == status["move_cooldown_seconds"]
    assert (status["cost_unit"], status["max_paid_votes"]) == (1000, 10)
    # Sin votos: nada que mostrar y el siguiente es el gratis.
    fresh = store.wallet_status("nadie", "wizards", "most-powerful")
    assert (fresh["votes"], fresh["paid_votes"], fresh["by_candidate"], fresh["free_vote"]) == (0, 0, [], None)


def test_paid_votes_stop_at_the_cap(pool, magos):
    """Propuesta "media": el precio sube con cada voto y hay un tope por temporada."""
    store = Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=HOUR, max_paid_votes=2),
                  cursor_save_seconds=3600)
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00"),
        vote("B", "w1", "gandalf", "2026-08-01 10:10", amount=1000),
        vote("C", "w1", "gandalf", "2026-08-01 10:20", amount=4000),
        vote("D", "w1", "gandalf", "2026-08-01 10:30", amount=9_000_000),  # ni pagando de más
        vote("E", "w1", "dumbledore", "2026-08-01 12:00", move=True),       # el gratis se sigue moviendo
        vote("F", "w2", "gandalf", "2026-08-01 12:10"),                     # el tope es por wallet
    ], None)
    capped = store.vote_verdict("D")
    assert (capped["accepted"], capped["reason"], capped["kind"]) == (False, engine.PAID_CAP, "paid")
    assert store.vote_verdict("E")["accepted"] and store.vote_verdict("F")["accepted"]
    assert table(store) == [("gandalf", 3), ("dumbledore", 1), ("merlin", 0)]
    status = store.wallet_status("w1", "wizards", "most-powerful")
    assert (status["paid_votes"], status["max_paid_votes"]) == (2, 2)
    assert store.ranking_info("wizards", "most-powerful")["max_paid_votes"] == 2


def test_the_cap_is_ten_by_default():
    assert Rules(1000, HOUR).max_paid_votes == 10
