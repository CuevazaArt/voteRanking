"""Pasa los votos que leen los adaptadores de cadena al almacén."""

from __future__ import annotations

import logging
import time

from .chains import ChainAdapter, ChainVote
from .chains.xrpl import parse_entry
from .config import Settings
from .store import Store

log = logging.getLogger(__name__)


def record(vote: ChainVote, store: Store) -> bool:
    return store.record_vote(
        chain=vote.chain,
        tx_hash=vote.tx_hash,
        ledger_index=vote.block,
        close_time=vote.close_time,
        wallet=vote.wallet,
        memo=vote.memo,
        drops=vote.amount,
    )


def handle_entry(
    entry: dict, store: Store, project_account: str, chain_id: str = "xrpl-testnet"
) -> bool | None:
    """Procesa una transacción de XRPL. Devuelve None si no es un voto."""
    vote = parse_entry(entry, project_account, chain_id)
    return None if vote is None else record(vote, store)


def sync_once(adapter: ChainAdapter, store: Store) -> int:
    """Lee los votos nuevos de una cadena desde su último cursor."""
    votes, cursor = adapter.fetch_since(store.last_ledger(adapter.chain_id))
    for vote in votes:
        record(vote, store)
    if cursor:
        store.set_last_ledger(cursor, adapter.chain_id)
    return len(votes)


def run_forever(settings: Settings) -> None:
    adapters = settings.adapters()
    store = Store(settings.db_path, settings.cost_unit_drops)
    for a in adapters:
        log.info("Leyendo votos en %s", a.chain_id)
    while True:
        for adapter in adapters:
            try:
                n = sync_once(adapter, store)
                if n:
                    log.info("%s: %d votos nuevos", adapter.chain_id, n)
            except Exception:  # se reintenta en la siguiente vuelta
                log.exception("Error leyendo %s", adapter.chain_id)
        time.sleep(settings.poll_seconds)
