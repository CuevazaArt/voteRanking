"""Trae los votos de un archivo SQLite del prototipo anterior.

El prototipo guardaba los votos en SQLite. Aquí se copian a la bitácora de
PostgreSQL tal como se leyeron de la cadena; después se recalcula todo con
las reglas actuales. Si no tienes un archivo viejo que conservar, no hace
falta: basta con volver a leer la Testnet (`resync`).
"""

from __future__ import annotations

import sqlite3

from .chains import ChainVote
from .memo import VoteMemo
from .store import Store


def import_sqlite(path: str, store: Store) -> dict:
    source = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    source.row_factory = sqlite3.Row
    try:
        rows = source.execute(
            "SELECT chain, tx_hash, ledger_index, close_time, wallet, community, ranking, "
            "candidate, drops FROM votes ORDER BY close_time, ledger_index, tx_hash"
        ).fetchall()
    finally:
        source.close()
    by_chain: dict[str, list[ChainVote]] = {}
    for r in rows:
        by_chain.setdefault(r["chain"], []).append(ChainVote(
            chain=r["chain"], tx_hash=r["tx_hash"], block=r["ledger_index"],
            close_time=r["close_time"], wallet=r["wallet"],
            memo=VoteMemo(r["community"], r["ranking"], r["candidate"]), amount=r["drops"],
        ))
    new = sum(store.ingest(chain, votes, None) for chain, votes in by_chain.items())
    # Los votos viejos pueden intercalarse con los ya guardados: se repasa todo en orden.
    return {"read": len(rows), "new": new, **store.rebuild()}
