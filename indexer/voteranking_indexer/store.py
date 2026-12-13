"""Almacenamiento en SQLite de votos y rankings."""

from __future__ import annotations

import sqlite3
from contextlib import closing

from .cost import vote_cost_drops
from .memo import VoteMemo

SCHEMA = """
CREATE TABLE IF NOT EXISTS votes (
    chain        TEXT NOT NULL,
    tx_hash      TEXT NOT NULL,
    ledger_index INTEGER NOT NULL,
    close_time   INTEGER NOT NULL,
    wallet       TEXT NOT NULL,
    community    TEXT NOT NULL,
    ranking      TEXT NOT NULL,
    candidate    TEXT NOT NULL,
    drops        INTEGER NOT NULL,
    vote_number  INTEGER NOT NULL,
    accepted     INTEGER NOT NULL,
    PRIMARY KEY (chain, tx_hash)
);
CREATE INDEX IF NOT EXISTS votes_ranking ON votes (community, ranking);
CREATE INDEX IF NOT EXISTS votes_wallet ON votes (chain, wallet);
CREATE TABLE IF NOT EXISTS cursors (
    chain        TEXT PRIMARY KEY,
    ledger_index INTEGER NOT NULL
);
"""


class Store:
    def __init__(self, path: str, cost_unit_drops: int) -> None:
        self.conn = sqlite3.connect(path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)
        self.cost_unit_drops = cost_unit_drops

    def last_ledger(self, chain: str = "xrpl-testnet") -> int | None:
        row = self.conn.execute(
            "SELECT ledger_index FROM cursors WHERE chain = ?", (chain,)
        ).fetchone()
        return row["ledger_index"] if row else None

    def cursors(self) -> dict[str, int]:
        rows = self.conn.execute("SELECT chain, ledger_index FROM cursors").fetchall()
        return {r["chain"]: r["ledger_index"] for r in rows}

    def set_last_ledger(self, ledger_index: int, chain: str = "xrpl-testnet") -> None:
        self.conn.execute(
            "INSERT INTO cursors (chain, ledger_index) VALUES (?, ?) "
            "ON CONFLICT(chain) DO UPDATE SET ledger_index = excluded.ledger_index",
            (chain, ledger_index),
        )
        self.conn.commit()

    def record_vote(
        self,
        chain: str,
        tx_hash: str,
        ledger_index: int,
        close_time: int,
        wallet: str,
        memo: VoteMemo,
        drops: int,
    ) -> bool:
        """Guarda un intento de voto. Devuelve True si cuenta en el ranking.

        Un voto cuenta si lo pagado cubre el costo de ese voto.
        Los pagos repetidos (misma cadena y hash) se ignoran.

        Por ahora el conteo es por wallet dentro de su cadena. Cómo evitar que
        una persona use wallets de varias cadenas para votar gratis varias
        veces sigue abierto (ver docs/MULTICADENA.md).
        """
        with closing(self.conn.cursor()) as cur:
            if cur.execute(
                "SELECT 1 FROM votes WHERE chain = ? AND tx_hash = ?",
                (chain, tx_hash),
            ).fetchone():
                return False
            accepted_so_far = cur.execute(
                "SELECT COUNT(*) FROM votes WHERE chain = ? AND wallet = ? "
                "AND community = ? AND ranking = ? AND accepted = 1",
                (chain, wallet, memo.community, memo.ranking),
            ).fetchone()[0]
            vote_number = accepted_so_far + 1
            accepted = drops >= vote_cost_drops(vote_number, self.cost_unit_drops)
            cur.execute(
                "INSERT INTO votes (chain, tx_hash, ledger_index, close_time, wallet, "
                "community, ranking, candidate, drops, vote_number, accepted) "
                "VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (
                    chain,
                    tx_hash,
                    ledger_index,
                    close_time,
                    wallet,
                    memo.community,
                    memo.ranking,
                    memo.candidate,
                    drops,
                    vote_number,
                    int(accepted),
                ),
            )
        self.conn.commit()
        return accepted

    def rankings(self) -> list[dict]:
        rows = self.conn.execute(
            "SELECT community, ranking, COUNT(*) AS votes FROM votes "
            "WHERE accepted = 1 GROUP BY community, ranking ORDER BY votes DESC"
        ).fetchall()
        return [dict(r) for r in rows]

    def ranking(self, community: str, ranking: str) -> list[dict]:
        rows = self.conn.execute(
            "SELECT candidate, COUNT(*) AS votes, COUNT(DISTINCT wallet) AS fans, "
            "MIN(close_time) AS first_vote FROM votes "
            "WHERE community = ? AND ranking = ? AND accepted = 1 "
            "GROUP BY candidate ORDER BY votes DESC, first_vote ASC",
            (community, ranking),
        ).fetchall()
        return [{"position": i + 1, **dict(r)} for i, r in enumerate(rows)]

    def wallet_votes(
        self, wallet: str, community: str, ranking: str, chain: str = "xrpl-testnet"
    ) -> int:
        return self.conn.execute(
            "SELECT COUNT(*) FROM votes WHERE chain = ? AND wallet = ? "
            "AND community = ? AND ranking = ? AND accepted = 1",
            (chain, wallet, community, ranking),
        ).fetchone()[0]

    def timeline(self, limit: int = 200) -> list[dict]:
        rows = self.conn.execute(
            "SELECT close_time, chain, community, ranking, candidate, wallet FROM votes "
            "WHERE accepted = 1 ORDER BY close_time DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]
