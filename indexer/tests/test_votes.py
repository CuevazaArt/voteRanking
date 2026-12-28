"""Las reglas del voto: gratis, pagados, mover el gratis y catálogo estricto."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import engine
from voteranking_indexer.api import create_app
from voteranking_indexer.cost import vote_cost_drops
from voteranking_indexer.ingest import handle_entry
from voteranking_indexer.gracias import support_memo
from voteranking_indexer.memo import VoteMemo, build_memo, to_hex

from conftest import table, verdicts, vote

PROJECT = "rProjectAccountXXXXXXXXXXXXXXXXXX"


def payment(hash_, wallet, candidate, drops, ledger=10, index=0):
    memo = build_memo(VoteMemo("most-powerful", candidate))
    return {
        "hash": hash_,
        "ledger_index": ledger,
        "validated": True,
        "close_time_iso": "2026-08-13T03:00:00Z",
        "tx_json": {
            "TransactionType": "Payment",
            "Account": wallet,
            "Destination": PROJECT,
            "DeliverMax": str(drops),
            "Memos": [memo],
        },
        "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": str(drops),
                 "TransactionIndex": index},
    }


def test_quadratic_cost():
    assert [vote_cost_drops(n, 1000) for n in (1, 2, 3, 4)] == [0, 1000, 4000, 9000]


def test_votes_and_topic(store, magos):
    assert handle_entry(payment("A", "rFan1", "merlin", 1), store, PROJECT)  # gratis
    assert not handle_entry(payment("B", "rFan1", "merlin", 500), store, PROJECT)  # no alcanza
    assert handle_entry(payment("C", "rFan1", "merlin", 1000), store, PROJECT)  # 2º voto, pagado
    assert handle_entry(payment("D", "rFan2", "gandalf", 1), store, PROJECT)
    # pago repetido: no cuenta dos veces
    assert not handle_entry(payment("D", "rFan2", "gandalf", 1), store, PROJECT)
    # pago a otra cuenta: no es voto
    other = payment("E", "rFan3", "merlin", 1)
    other["tx_json"]["Destination"] = "rOtra"
    assert handle_entry(other, store, PROJECT) is None

    # Todos los miembros aparecen, también quien aún no tiene votos.
    # El pagado cuenta aparte: el orden sale solo de los gratis.
    assert table(store) == [("merlin", 1), ("gandalf", 1), ("dumbledore", 0)]
    assert store.ranking("most-powerful")[0]["paid_votes"] == 1
    assert verdicts(store.pool)["B"] == (False, engine.UNDERPAID, "paid")

    client = TestClient(create_app(store))
    summary = client.get("/topics").json()
    assert [(r["galaxy"], r["topic"], r["votes"], r["season"]) for r in summary] == [
        ("wizards", "most-powerful", 2, 2)
    ]
    assert len(client.get("/timeline?v=2").json()) == 3
    status = client.get("/topics/most-powerful/wallet/rFan1").json()
    assert (status["votes"], status["next_cost_drops"]) == (2, 4000)
    assert status["free_vote"]["candidate"] == "merlin"
    # Una wallet que no ha votado: su siguiente voto es el gratis.
    fresh = client.get("/topics/most-powerful/wallet/rNadie").json()
    assert (fresh["votes"], fresh["next_cost_drops"], fresh["free_vote"]) == (0, 0, None)
    assert client.get("/topics/no-existe").status_code == 404
    # Lo que la API le dice al mundo va en inglés, como sus vecinos.
    assert client.get("/topics/no-existe").json() == {"detail": "That topic doesn't exist"}
    assert client.get("/health").json()["ok"] is True


def test_a_support_payment_is_never_a_vote(store, magos):
    """Un apoyo voluntario (docs/APOYO.md) llega a la misma cuenta que los votos,
    pero no suma votos, no gasta el voto gratis y no entra en la bitácora."""
    for tx, memo in (("APOYO", support_memo()), ("VACIO", support_memo(None))):  # con su dibujo y sin él
        support = payment(tx, "rFan1", "merlin", 5_000_000)
        support["tx_json"]["Memos"] = [memo]
        assert handle_entry(support, store, PROJECT) is None
    assert {votes for _, votes in table(store)} == {0}
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM chain_votes").fetchone()["n"] == 0
    # El voto gratis de esa wallet sigue intacto después de apoyar.
    assert handle_entry(payment("A", "rFan1", "merlin", 1), store, PROJECT)
    assert verdicts(store.pool) == {"A": (True, None, "free")}


def failed_payment(hash_, wallet, candidate, drops, result="tecUNFUNDED_PAYMENT", ledger=10):
    """Un pago que la red registró pero no se cumplió: sin delivered_amount."""
    entry = payment(hash_, wallet, candidate, drops, ledger)
    entry["meta"] = {"TransactionResult": result, "TransactionIndex": 0}
    return entry


def test_a_failed_payment_gets_a_verdict_but_never_counts(store, magos):
    """Un pago de voto con código tec* recibe veredicto (rechazado, la red lo
    falló) para que la web no se quede esperando, y no cuenta ni gasta nada."""
    assert handle_entry(failed_payment("F1", "rFan1", "merlin", 1), store, PROJECT) is False
    assert verdicts(store.pool) == {"F1": (False, engine.PAYMENT_FAILED, None)}
    with store.pool.connection() as conn:
        row = conn.execute("SELECT amount, tx_result FROM chain_votes WHERE tx_hash = 'F1'").fetchone()
    assert (row["amount"], row["tx_result"]) == (0, "tecUNFUNDED_PAYMENT")  # no entregó nada
    assert {votes for _, votes in table(store)} == {0}

    # El voto gratis de esa wallet sigue intacto: el siguiente pago bueno lo usa.
    assert handle_entry(payment("A", "rFan1", "merlin", 1), store, PROJECT)
    # Un pago pagado que falla tampoco cuenta, aunque dijera pagar de sobra.
    assert handle_entry(failed_payment("F2", "rFan1", "gandalf", 9_000_000, "tecPATH_DRY"), store,
                        PROJECT) is False
    assert table(store) == [("merlin", 1), ("gandalf", 0), ("dumbledore", 0)]

    client = TestClient(create_app(store))
    answer = client.get("/votes/xrpl-testnet/F2?v=2").json()
    assert (answer["found"], answer["accepted"], answer["reason"]) == (True, False, engine.PAYMENT_FAILED)
    assert (answer["paid_drops"], answer["candidate"], answer["position"]) == (0, "gandalf", None)
    status = client.get("/topics/most-powerful/wallet/rFan1").json()
    assert (status["votes"], status["next_cost_drops"]) == (1, 1000)

    # Reconstruir desde la bitácora da los mismos veredictos.
    before = verdicts(store.pool)
    store.rebuild()
    assert verdicts(store.pool) == before == {
        "F1": (False, engine.PAYMENT_FAILED, None),
        "A": (True, None, "free"),
        "F2": (False, engine.PAYMENT_FAILED, None),
    }


def test_only_vote_payments_that_failed_get_a_verdict(store, magos):
    # Un pago fallido sin nota de voto no es voto: no entra en la bitácora.
    no_memo = failed_payment("F1", "rFan1", "merlin", 1)
    no_memo["tx_json"]["Memos"] = []
    assert handle_entry(no_memo, store, PROJECT) is None
    # Tampoco uno a otra cuenta, ni uno sin resultado o con un código que no es tec*.
    other = failed_payment("F2", "rFan1", "merlin", 1)
    other["tx_json"]["Destination"] = "rOtra"
    assert handle_entry(other, store, PROJECT) is None
    assert handle_entry(failed_payment("F3", "rFan1", "merlin", 1, result=None), store, PROJECT) is None
    assert handle_entry(failed_payment("F4", "rFan1", "merlin", 1, result="tefPAST_SEQ"), store,
                        PROJECT) is None
    # Ni uno que todavía no está validado.
    pending = failed_payment("F5", "rFan1", "merlin", 1)
    pending["validated"] = False
    assert handle_entry(pending, store, PROJECT) is None
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM chain_votes").fetchone()["n"] == 0


def test_only_the_catalog_counts(store, magos):
    """Solo cuentan votos por rankings y miembros que ya pasaron por curación."""
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00", topic="no-existe"),
        vote("B", "w1", "saruman", "2026-08-01 10:01"),          # no es miembro del ranking
        vote("C", "w1", "zatanna", "2026-08-01 10:02"),          # existe, pero no compite aquí
        vote("D", "w1", "merlin", "2026-05-20 10:00"),           # antes de la primera temporada
        vote("E", "w1", "merlin", "2026-08-01 10:03"),
    ], None)
    assert verdicts(store.pool) == {
        "A": (False, engine.UNKNOWN_TOPIC, None),
        "B": (False, engine.UNKNOWN_CANDIDATE, None),
        "C": (False, engine.UNKNOWN_CANDIDATE, None),
        "D": (False, engine.NO_SEASON, None),
        "E": (True, None, "free"),
    }
    # Los pagos rechazados quedan en la bitácora: si el catálogo cambia, se pueden volver a juzgar.
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM chain_votes").fetchone()["n"] == 5


def test_moving_the_free_vote(store, magos):
    ingest = lambda *votes: store.ingest("xrpl-testnet", votes, None)  # noqa: E731
    ingest(vote("A", "w1", "merlin", "2026-08-01 10:00"),
           vote("B", "w2", "merlin", "2026-08-01 10:00", index=1),
           vote("C", "w3", "gandalf", "2026-08-01 10:05"))
    assert table(store) == [("merlin", 2), ("gandalf", 1), ("dumbledore", 0)]

    # Pide moverlo antes de la hora de espera: no cuenta y nada cambia.
    ingest(vote("M1", "w1", "gandalf", "2026-08-01 10:30", move=True))
    assert verdicts(store.pool)["M1"] == (False, engine.COOLDOWN, None)
    assert table(store) == [("merlin", 2), ("gandalf", 1), ("dumbledore", 0)]

    # Pasada la espera, el voto se mueve: uno baja y el otro sube lo mismo.
    ingest(vote("M2", "w1", "gandalf", "2026-08-01 11:00", move=True))
    assert verdicts(store.pool)["M2"] == (True, None, "free")
    assert table(store) == [("gandalf", 2), ("merlin", 1), ("dumbledore", 0)]

    # Pedir moverlo a donde ya está no hace nada.
    ingest(vote("M3", "w1", "gandalf", "2026-08-01 13:00", move=True))
    assert verdicts(store.pool)["M3"] == (False, engine.SAME_CANDIDATE, None)

    # La espera corre desde el último cambio, no desde el primer voto.
    ingest(vote("M4", "w1", "dumbledore", "2026-08-01 11:30", move=True))
    assert verdicts(store.pool)["M4"] == (False, engine.COOLDOWN, None)
    ingest(vote("M5", "w1", "dumbledore", "2026-08-01 12:00", move=True))
    assert table(store) == [("merlin", 1), ("gandalf", 1), ("dumbledore", 1)]

    # El voto anterior no se borra: queda en la historia, ya sin vigencia.
    with store.pool.connection() as conn:
        old = conn.execute(
            "SELECT replaced_by_tx, replaced_at IS NOT NULL AS replaced FROM votes WHERE tx_hash = 'A'"
        ).fetchone()
    assert old == {"replaced_by_tx": "M2", "replaced": True}
    timeline = {v["wallet"] + ":" + v["candidate"]: v for v in store.timeline() if v["wallet"] == "w1"}
    assert timeline["w1:merlin"]["in_force"] is False
    assert timeline["w1:dumbledore"]["in_force"] is True and timeline["w1:dumbledore"]["moved"] is True
    status = store.wallet_status("w1", "most-powerful")
    assert status["votes"] == 1 and status["free_vote"]["candidate"] == "dumbledore"


def test_paid_votes_stay_put_and_plain_votes_never_move(store, magos):
    ingest = lambda *votes: store.ingest("xrpl-testnet", votes, None)  # noqa: E731
    ingest(vote("A", "w1", "merlin", "2026-08-01 10:00"))
    # Un segundo voto sin pedir "mover" es un voto pagado, aunque sea por otro candidato.
    ingest(vote("B", "w1", "gandalf", "2026-08-02 10:00", amount=1))
    assert verdicts(store.pool)["B"] == (False, engine.UNDERPAID, "paid")
    ingest(vote("C", "w1", "gandalf", "2026-08-02 10:01", amount=1000))
    assert table(store) == [("merlin", 1), ("gandalf", 0), ("dumbledore", 0)]
    # Mover el gratis no arrastra al pagado, y el costo del siguiente no baja.
    ingest(vote("D", "w1", "dumbledore", "2026-08-03 10:00", move=True))
    assert table(store) == [("dumbledore", 1), ("merlin", 0), ("gandalf", 0)]
    assert {r["candidate"]: r["paid_votes"] for r in store.ranking("most-powerful")} == {"gandalf": 1, "dumbledore": 0, "merlin": 0}
    status = store.wallet_status("w1", "most-powerful")
    assert (status["votes"], status["next_cost_drops"]) == (2, 4000)
    # Si aún no hay voto gratis, un memo de "mover" simplemente lo estrena.
    ingest(vote("E", "w2", "merlin", "2026-08-03 11:00", move=True))
    assert verdicts(store.pool)["E"] == (True, None, "free")


def test_the_database_allows_one_free_vote_in_force(store, magos):
    """Aunque el código fallara, la base no deja dos votos gratis vigentes."""
    store.ingest("xrpl-testnet", [vote("A", "w1", "merlin", "2026-08-01 10:00"),
                                  vote("B", "w1", "gandalf", "2026-08-02 10:00", amount=1000)], None)
    with pytest.raises(psycopg.errors.UniqueViolation):
        with store.pool.connection() as conn:
            conn.execute("UPDATE votes SET kind = 'free', vote_number = 1 WHERE tx_hash = 'B'")


def test_per_topic_rules(store, magos, pool):
    """Un ranking puede traer su propia unidad de costo y su propia espera."""
    with pool.connection() as conn:
        conn.execute("UPDATE topics SET cost_unit = 50, move_cooldown_seconds = 60")
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00"),
        vote("B", "w1", "merlin", "2026-08-01 10:00", amount=50, index=1),
        vote("C", "w1", "gandalf", "2026-08-01 10:02", move=True),
    ], None)
    assert [v[0] for v in verdicts(pool).values()] == [True, True, True]
    assert store.topic_info("most-powerful")["cost_unit"] == 50
