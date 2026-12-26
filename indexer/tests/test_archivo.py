"""El archivo de votos: lo leído de una red que se reinició no se pierde.

Tercera regla de uso del ledger (docs/DATOS_EN_RED.md, sección 1 bis). La red
falsa que se reinicia es la de test_reinicio.py.
"""

import psycopg
import pytest

from voteranking_indexer import engine
from voteranking_indexer.ingest import RestartWatch, sync_once

from conftest import table, verdicts, vote
from test_reinicio import FakeNode, adapter_on, chain_rows
from test_votes import payment

XRPL = "xrpl-testnet"


def archive(store) -> dict[str, dict]:
    """tx -> cada voto archivado, con su wallet, su temporada y la red de la que salió."""
    with store.pool.connection() as conn:
        rows = conn.execute(
            "SELECT a.*, w.address, s.number AS season, n.slug::text AS counted_for, r.read_to, r.network_block, "
            "       r.chain AS reset_chain FROM archived_votes a JOIN chain_resets r ON r.id = a.reset_id "
            "JOIN wallets w ON w.id = a.wallet_id LEFT JOIN seasons s ON s.id = a.season_id "
            "LEFT JOIN topic_candidates tc ON tc.id = a.candidate_id LEFT JOIN nodes n ON n.id = tc.node_id"
        ).fetchall()
    return {r["tx_hash"]: r for r in rows}


def resets(store) -> list[tuple]:
    with store.pool.connection() as conn:
        return [(r["chain"], r["read_to"], r["network_block"], r["votes"]) for r in conn.execute(
            "SELECT * FROM chain_resets ORDER BY id").fetchall()]


def test_a_testnet_restart_archives_the_open_season(store, magos):
    """El recorrido entero: la red se reinicia, los votos quedan aparte y se cuenta de cero."""
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100),
                           payment("B", "rFan2", "gandalf", 1, ledger=200),
                           payment("X", "rFan3", "sauron", 1, ledger=300)])
    adapter, watch = adapter_on(node), RestartWatch(checks=2)
    sync_once(adapter, store, watch)
    judged = verdicts(store.pool)
    assert judged["A"][0] and not judged["X"][0]
    assert archive(store) == {} and resets(store) == []

    node.reset(50, [payment("C", "rFan1", "dumbledore", 1, ledger=20)])
    with pytest.raises(RuntimeError):
        sync_once(adapter, store, watch)
    assert archive(store) == {}  # todavía no es seguro que sea un reinicio
    assert sync_once(adapter, store, watch) == 0

    kept = archive(store)
    assert resets(store) == [(XRPL, 1000, 50, 3)]
    # Cada pago, con su nota, su wallet y el veredicto que tenía; también el que no contó.
    assert {tx: (r["accepted"], r["reason"], r["kind"]) for tx, r in kept.items()} == judged
    a = kept["A"]
    assert (a["address"], a["block"], int(a["amount"]), a["tx_result"], a["season"], a["counted_for"]) == (
        "rFan1", 100, 1, "tesSUCCESS", 2, "merlin")
    assert a["memo"] == {"t": "most-powerful", "c": "merlin"}
    assert kept["X"]["candidate"] == "sauron" and kept["X"]["counted_for"] is None

    # El conteo empieza de cero y la wallet de antes estrena su voto gratis.
    assert table(store) == [("merlin", 0), ("gandalf", 0), ("dumbledore", 0)]
    assert sync_once(adapter, store, watch) == 1
    assert table(store) == [("dumbledore", 1), ("merlin", 0), ("gandalf", 0)]
    assert set(archive(store)) == {"A", "B", "X"}  # la red nueva sigue en la bitácora


def test_a_second_restart_adds_to_the_archive(store, magos):
    store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-07-02 10:00")], 900)
    assert store.forget_chain(XRPL, 900, 10) == 1
    store.ingest(XRPL, [vote("B", "w1", "gandalf", "2026-08-02 10:00")], 700)
    assert store.forget_chain(XRPL, 700, 5) == 1
    assert store.forget_chain(XRPL, 60, 5) == 0  # una red en la que nadie llegó a votar
    kept = archive(store)
    assert {tx: (r["read_to"], r["counted_for"]) for tx, r in kept.items()} == {
        "A": (900, "merlin"), "B": (700, "gandalf")}
    assert [r[3] for r in resets(store)] == [1, 1, 0]


def test_resync_by_hand_never_archives_a_vote_twice(store, magos):
    """`resync` sin reinicio: la red vuelve a dar los mismos votos. El archivo guarda
    cada pago una vez, con el veredicto más nuevo."""
    first = vote("A", "w1", "merlin", "2026-07-02 10:00")
    store.ingest(XRPL, [first], 900)
    store.forget_chain()
    assert archive(store)["A"]["replaced_by_tx"] is None
    store.ingest(XRPL, [first, vote("B", "w1", "gandalf", "2026-07-03 10:00", move=True)], 950)
    assert table(store)[0] == ("gandalf", 1)
    store.forget_chain()
    kept = archive(store)
    assert set(kept) == {"A", "B"}
    assert kept["A"]["replaced_by_tx"] == "B" and kept["B"]["moved_from_tx"] == "A"
    assert resets(store) == [(None, None, None, 1), (None, None, None, 2)]


def test_nothing_is_forgotten_if_the_archive_fails(store, magos, monkeypatch):
    store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-07-02 10:00")], 900)

    def broken(*args):
        raise RuntimeError("no se pudo archivar")

    monkeypatch.setattr(engine, "archive_votes", broken)
    with pytest.raises(RuntimeError):
        store.forget_chain(XRPL, 900, 10)
    assert chain_rows(store) == 1 and store.cursors() == {XRPL: 900}
    assert table(store)[0] == ("merlin", 1)


@pytest.mark.parametrize("sql", [
    "DELETE FROM archived_votes",
    "TRUNCATE archived_votes",
    "UPDATE archived_votes SET candidate = 'gandalf'",
    "UPDATE archived_votes SET amount = 5",
])
def test_the_archive_is_not_erased_or_edited(store, magos, sql):
    store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-07-02 10:00")], 900)
    store.forget_chain()
    with pytest.raises(psycopg.errors.RestrictViolation):
        with store.pool.connection() as conn:
            conn.execute(sql)
    assert archive(store)["A"]["candidate"] == "merlin"


def test_every_column_of_a_vote_has_its_place_in_the_archive(store, magos):
    """Si mañana la bitácora o el veredicto guardan algo más, el archivo también."""
    store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-07-02 10:00")], 900)
    with store.pool.connection() as conn:
        before = {**conn.execute("SELECT * FROM chain_votes").fetchone(), **conn.execute("SELECT * FROM votes").fetchone()}
    assert before.pop("cast_at") == before["close_time"]  # la misma hora, con dos nombres
    store.forget_chain()
    with store.pool.connection() as conn:
        kept = conn.execute("SELECT * FROM archived_votes").fetchone()
    kept.pop("reset_id")
    assert kept == before
