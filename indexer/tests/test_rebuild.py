"""Todo lo calculado se puede borrar y reconstruir desde la bitácora o la cadena."""

import sqlite3
from datetime import datetime, timezone

from voteranking_indexer import catalog
from voteranking_indexer.legacy import import_sqlite

from conftest import table, verdicts, vote
from test_seasons import june_and_july

DERIVED = {
    "votes": "chain, tx_hash",
    "standings": "season_id, candidate_id",
    "position_history": "id",
    "season_snapshots": "season_id",
    "season_snapshot_rows": "season_id, candidate_id",
}


def derived(pool) -> dict:
    with pool.connection() as conn:
        return {name: conn.execute(f"SELECT * FROM {name} ORDER BY {order}").fetchall()
                for name, order in DERIVED.items()}


def test_rebuild_gives_the_same_result(store, magos, pool):
    """Leer voto por voto y reconstruir de golpe dan exactamente lo mismo."""
    june_and_july(store)
    store.ingest("xrpl-testnet", [vote("X", "w5", "merlin", "2026-08-01 10:00", move=True)], None,
                 read_at=datetime(2026, 8, 1, 12, tzinfo=timezone.utc))
    before = derived(pool)
    assert before["season_snapshots"] and len(before["votes"]) == 9
    summary = store.rebuild()
    assert summary == {"votes": 9, "accepted": 9, "seasons_closed": 1}
    assert derived(pool) == before


def test_rebuild_rejudges_after_the_catalog_changes(store, magos, pool):
    """Un voto por alguien que aún no estaba en el catálogo se guarda sin contar;
    si la curación lo admite con fecha anterior, al reconstruir sí cuenta."""
    store.ingest("xrpl-testnet", [vote("A", "w1", "zatanna", "2026-08-02 10:00")], None)
    assert verdicts(pool)["A"][0] is False
    with pool.connection() as conn:
        rid = catalog.ranking_id(conn, "wizards", "most-powerful")
        catalog.add_candidate(conn, rid, "zatanna", "2026-08-01T00:00:00Z")
    store.rebuild()
    assert verdicts(pool)["A"] == (True, None, "free")
    assert table(store)[0] == ("zatanna", 1)


def test_reading_the_chain_again_from_scratch(store, magos, pool):
    """Se puede olvidar todo lo leído y volver a leer la cadena: sale lo mismo."""
    june_and_july(store)
    store.ingest("xrpl-testnet", [], 500)
    before = table(store), table(store, view="alltime")
    store.forget_chain()
    assert store.cursors() == {} and table(store) == [("merlin", 0), ("gandalf", 0), ("dumbledore", 0)]
    june_and_july(store)
    assert (table(store), table(store, view="alltime")) == before


def test_import_from_the_sqlite_prototype(store, magos, tmp_path):
    path = tmp_path / "voteranking.db"
    old = sqlite3.connect(path)
    old.execute(
        "CREATE TABLE votes (chain TEXT, tx_hash TEXT, ledger_index INTEGER, close_time INTEGER, "
        "wallet TEXT, community TEXT, ranking TEXT, candidate TEXT, drops INTEGER, "
        "vote_number INTEGER, accepted INTEGER, PRIMARY KEY (chain, tx_hash))"
    )
    rows = [
        ("xrpl-testnet", "A", 10, 1785578400, "w1", "wizards", "most-powerful", "merlin", 1, 1, 1),
        ("xrpl-testnet", "B", 11, 1785578460, "w1", "wizards", "most-powerful", "merlin", 1000, 2, 1),
        ("xrpl-testnet", "C", 12, 1785578520, "w2", "wizards", "most-powerful", "gandalf", 1, 1, 1),
    ]
    old.executemany("INSERT INTO votes VALUES (?,?,?,?,?,?,?,?,?,?,?)", rows)
    old.commit()
    old.close()
    result = import_sqlite(str(path), store)
    assert (result["read"], result["new"], result["accepted"]) == (3, 3, 3)
    assert table(store) == [("merlin", 2), ("gandalf", 1), ("dumbledore", 0)]
    # Repetir la importación no duplica nada.
    assert import_sqlite(str(path), store)["new"] == 0
