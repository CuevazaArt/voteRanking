"""Pasa los votos que leen los adaptadores de cadena al almacén."""

from __future__ import annotations

import logging
import time

from .chains import ChainAdapter
from .chains.xrpl import parse_entry
from .config import Settings
from .store import Store

log = logging.getLogger(__name__)

# Cuántas vueltas seguidas debe verse la red "atrás" del cursor antes de
# darla por reiniciada. Una sola respuesta rara de un nodo no borra nada.
RESTART_CHECKS = 3


def handle_entry(
    entry: dict, store: Store, project_account: str, chain_id: str = "xrpl-testnet"
) -> bool | None:
    """Procesa una transacción de XRPL. Devuelve None si no es un voto."""
    vote = parse_entry(entry, project_account, chain_id)
    return None if vote is None else bool(store.record_vote(vote))


class RestartWatch:
    """Nota que una red de prueba se reinició.

    La Testnet y la Devnet de XRPL se reinician de vez en cuando: borran todo
    y sus ledgers vuelven a empezar desde números bajos. El cursor guardado
    queda entonces por delante del último ledger validado y el nodo responde
    con error a cada lectura: el lector se quedaría atascado. Si eso se ve
    `checks` vueltas seguidas, la red se dio por reiniciada.
    """

    def __init__(self, checks: int = RESTART_CHECKS) -> None:
        self.checks = checks
        self._seen: dict[str, int] = {}

    def clear(self, chain: str) -> None:
        self._seen.pop(chain, None)

    def behind(self, adapter: ChainAdapter, cursor: int | None) -> int | None:
        """Si la red quedó atrás del cursor las vueltas necesarias, devuelve su
        último bloque validado; si no (o no se pudo saber), None."""
        chain = adapter.chain_id
        latest_block = getattr(adapter, "latest_block", None)
        if cursor is None or latest_block is None:
            return None
        try:
            latest = latest_block()
        except Exception:  # el nodo no responde: no se sabe, no se cuenta
            log.debug("%s: no se pudo leer el último bloque", chain, exc_info=True)
            return None
        if latest is None or latest >= cursor:
            self.clear(chain)
            return None
        self._seen[chain] = self._seen.get(chain, 0) + 1
        if self._seen[chain] < self.checks:
            log.warning("%s: la red va en el bloque %d, por detrás de lo ya leído (%d). Vuelta %d de %d.",
                        chain, latest, cursor, self._seen[chain], self.checks)
            return None
        self.clear(chain)
        return latest


def resync_after_restart(store: Store, chain: str, cursor: int, latest: int) -> None:
    """Lo mismo que `python -m voteranking_indexer resync`, dejándolo en el log."""
    log.warning(
        "%s: la red se reinició (último ledger validado %d; ya se había leído hasta %d). "
        "Resincronizando solo: se olvida lo leído y se relee la cadena desde el inicio, "
        "como el comando resync. El catálogo no se toca.",
        chain, latest, cursor,
    )
    store.forget_chain()


def sync_once(adapter: ChainAdapter, store: Store, watch: RestartWatch | None = None) -> int:
    """Lee los votos nuevos de una cadena desde su último cursor.

    Con `watch`, si la red se reinició, se resincroniza sola (ver RestartWatch).
    """
    chain = adapter.chain_id
    cursor = store.last_block(chain)
    try:
        votes, new_cursor = adapter.fetch_since(cursor)
    except Exception:
        latest = watch.behind(adapter, cursor) if watch is not None else None
        if latest is None:
            raise
        resync_after_restart(store, chain, cursor, latest)
        return 0
    if watch is not None:
        went_back = cursor is not None and new_cursor is not None and new_cursor < cursor
        if went_back and getattr(adapter, "latest_block", None) is not None:
            # El nodo respondió con ledgers anteriores a lo ya leído: no se
            # mezcla nada de la red nueva con lo de la vieja.
            latest = watch.behind(adapter, cursor)
            if latest is not None:
                resync_after_restart(store, chain, cursor, latest)
            return 0
        watch.clear(chain)
    return store.ingest(chain, votes, new_cursor)


def run_forever(settings: Settings, store: Store) -> None:
    adapters = settings.adapters()
    watch = RestartWatch()
    for a in adapters:
        log.info("Leyendo votos en %s", a.chain_id)
    while True:
        for adapter in adapters:
            try:
                n = sync_once(adapter, store, watch)
                if n:
                    log.info("%s: %d votos nuevos", adapter.chain_id, n)
            except Exception:  # se reintenta en la siguiente vuelta
                log.exception("Error leyendo %s", adapter.chain_id)
        time.sleep(settings.poll_seconds)
