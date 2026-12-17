"""Migraciones y bitácora de la cadena."""

from datetime import datetime, timezone

import psycopg
import pytest

from voteranking_indexer import db

T0 = datetime(2026, 12, 13, 3, 0, tzinfo=timezone.utc)


def test_migrations_apply_once(pool):
    assert db.migrate(pool) == []  # ya estaban aplicadas: no se repiten
    with pool.connection() as conn:
        versions = [r["version"] for r in conn.execute(
            "SELECT version FROM schema_migrations ORDER BY version")]
    assert versions == [name for name, _ in db.migration_files()]


def test_chain_log_is_append_only(pool):
    with pool.connection() as conn:
        wallet = conn.execute(
            "INSERT INTO wallets (chain, address, first_seen_at) VALUES (%s, %s, %s) RETURNING id",
            ("xrpl-testnet", "rFan1", T0),
        ).fetchone()["id"]
        conn.execute(
            "INSERT INTO chain_votes (chain, tx_hash, block, close_time, wallet_id, amount, "
            "memo_version, community, ranking, candidate, memo) "
            "VALUES ('xrpl-testnet', 'A', 10, %s, %s, 1, 0, 'wizards', 'most-powerful', 'merlin', '{}')",
            (T0, wallet),
        )
    for sql in ("UPDATE chain_votes SET candidate = 'gandalf'", "DELETE FROM chain_votes"):
        with pytest.raises(psycopg.errors.RestrictViolation):
            with pool.connection() as conn:
                conn.execute(sql)
