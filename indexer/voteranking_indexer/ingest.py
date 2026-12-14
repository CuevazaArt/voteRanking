"""Pasa los votos que leen los adaptadores de cadena al almacén."""

from __future__ import annotations

import logging
import time

from .chains import ChainAdapter
from .chains.xrpl import parse_entry
from .config import Settings
from .store import Store

log = logging.getLogger(__name__)


def handle_entry(
    entry: dict, store: Store, project_account: str, chain_id: str = "xrpl-testnet"
) -> bool | None:
    """Procesa una transacción de XRPL. Devuelve None si no es un voto."""
    vote = parse_entry(entry, project_account, chain_id)
    return None if vote is None else bool(store.record_vote(vote))


def sync_once(adapter: ChainAdapter, store: Store) -> int:
    """Lee los votos nuevos de una cadena desde su último cursor."""
    votes, cursor = adapter.fetch_since(store.last_block(adapter.chain_id))
    return store.ingest(adapter.chain_id, votes, cursor)


def run_forever(settings: Settings, store: Store) -> None:
    adapters = settings.adapters()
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
