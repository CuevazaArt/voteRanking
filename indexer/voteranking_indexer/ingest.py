"""Pasa los votos que leen los adaptadores de cadena al almacén."""

from __future__ import annotations

import logging
import time
from threading import Event
from typing import Callable

from .chains import ChainAdapter, NodeBehind
from .chains.xrpl import parse_entry
from .config import Settings
from .limits import RateLimiter
from .store import Store

log = logging.getLogger(__name__)

# Cuántas vueltas seguidas debe verse la red "atrás" del cursor antes de
# darla por reiniciada. Una sola respuesta rara de un nodo no borra nada.
RESTART_CHECKS = 3
# La dirección pública de una red reparte los pedidos entre varios nodos, y alguno
# va unos bloques detrás del que contestó antes. Hasta aquí es solo eso (unos 15
# segundos en XRPL); una red reiniciada empieza desde números bajos, mucho más atrás.
NODE_LAG_BLOCKS = 5
# Entre dos lecturas de la red pasa siempre al menos esto, aunque alguien espere.
EARLY_GAP_SECONDS = 1.0
# Vueltas adelantadas como máximo por minuto, entre todos los que esperan. Al
# pasarlo se lee al ritmo de siempre (VR_POLL_SECONDS). PROVISIONAL.
EARLY_READS_PER_MINUTE = 30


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

    @property
    def suspicious(self) -> bool:
        """¿Alguna red se vio atrás del cursor y todavía se está comprobando?"""
        return bool(self._seen)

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
        if latest is None or latest >= cursor - NODE_LAG_BLOCKS:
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
        "Resincronizando solo: se archivan los votos leídos, se olvida lo demás y se relee la "
        "cadena desde el inicio, como el comando resync. El catálogo no se toca.",
        chain, latest, cursor,
    )
    log.info("%s: %d votos archivados", chain, store.forget_chain(chain, cursor, latest))


def sync_once(adapter: ChainAdapter, store: Store, watch: RestartWatch | None = None) -> int:
    """Lee los votos nuevos de una cadena desde su último cursor.

    Con `watch`, si la red se reinició, se resincroniza sola (ver RestartWatch).
    """
    chain = adapter.chain_id
    cursor = store.last_block(chain)
    # Lo leído antes de que hubiera copia completa se relee una vez, desde el inicio.
    from_start = cursor is None or not store.whole_copy(chain)
    try:
        votes, copies, new_cursor = adapter.fetch_since(None if from_start else cursor)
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
    # Las entradas al sorteo que trajo la misma lectura (docs/SORTEO.md). Apagado, ninguna.
    take = getattr(adapter, "take_draw_entries", None)
    entries = take() if take is not None else []
    new = store.ingest(chain, votes, new_cursor, copies=copies, from_start=from_start, draw_entries=entries)
    if from_start:
        log.info("%s: copia completa desde el inicio de la red, %d transacciones", chain, len(copies))
    return new


class Bell:
    """El timbre de quien espera un voto recién firmado: adelanta la siguiente lectura.

    La API lo toca cuando preguntan por un pago que el lector aún no ve. Sin él,
    ese voto esperaría la vuelta normal, hasta `poll_seconds` más. No cuenta nada
    por su cuenta: solo hace que la misma lectura de siempre ocurra antes. Entre dos
    lecturas pasa al menos `gap`, y hay un tope por minuto entre todos, para que
    nadie pueda usarlo para saturar al nodo de la red.
    """

    def __init__(self, gap: float = EARLY_GAP_SECONDS, per_minute: int = EARLY_READS_PER_MINUTE) -> None:
        self.gap = gap
        self._rung = Event()
        self._early = RateLimiter(per_minute, 60)

    def ring(self) -> None:
        self._rung.set()

    def wait(self, seconds: float, early: bool = True) -> None:
        """Espera la siguiente vuelta: `seconds`, o menos si alguien toca.

        Con `early` en False se espera completo: la última lectura salió mal o la red
        parece reiniciada, y ahí no hay que apurarse (ver RestartWatch)."""
        until = time.monotonic() + seconds
        if early:
            time.sleep(min(self.gap, seconds))
            # Si tocaron durante la lectura o la pausa, también vale: esa lectura
            # pudo empezar antes de que el pago entrara.
            rung = self._rung.wait(max(0.0, until - time.monotonic()))
            early = rung and self._early.allow("lector")
        if not early:
            time.sleep(max(0.0, until - time.monotonic()))
        self._rung.clear()


def read_round(adapters: list[ChainAdapter], store: Store, watch: RestartWatch) -> bool:
    """Una vuelta por todas las cadenas. False si alguna no se pudo leer bien."""
    ok = True
    for adapter in adapters:
        try:
            n = sync_once(adapter, store, watch)
            if n:
                log.info("%s: %d votos nuevos", adapter.chain_id, n)
        except NodeBehind:  # no es una falla: otro nodo, o el mismo en un momento, sí lo tendrá
            log.info("%s: el nodo que contestó todavía no llega a lo ya leído", adapter.chain_id)
        except Exception:  # se reintenta en la siguiente vuelta
            ok = False
            log.exception("Error leyendo %s", adapter.chain_id)
    return ok and not watch.suspicious


class Settler:
    """Los votos recién leídos que esperan una cuenta: ¿se firmaron para votar y entrar a
    la vez? Se lo pregunta a Xaman (xaman.py, `settle_votes`), pocas veces por voto y con
    pausa entre una y otra: sin votos en espera no hace nada, ni toca la base."""

    TRIES = 4
    GAP_SECONDS = 15.0

    def __init__(self, store: Store, settle: Callable[[list[str]], list[str]] | None) -> None:
        self.store, self.settle = store, settle
        self._tries: dict[str, int] = {}
        self._next = 0.0

    def round(self) -> None:
        waiting = self.store.just_waiting
        if not waiting or time.monotonic() < self._next:
            return
        now, asked = list(waiting), []
        if self.settle is not None:
            try:
                asked = self.settle(now)
            except Exception:  # se reintenta en la siguiente
                log.warning("No se pudo revisar si un voto en espera traía su cuenta", exc_info=True)
        for tx in now:
            self._tries[tx] = self._tries.get(tx, 0) + 1
            if self.settle is None or tx in asked or self._tries[tx] >= self.TRIES:
                waiting.discard(tx)
                self._tries.pop(tx, None)
        self._next = time.monotonic() + self.GAP_SECONDS


def run_forever(settings: Settings, store: Store, bell: Bell | None = None,
                settle: Callable[[list[str]], list[str]] | None = None) -> None:
    adapters = settings.adapters()
    watch, bell = RestartWatch(), bell or Bell()
    for a in adapters:
        log.info("Leyendo votos en %s", a.chain_id)
    settler = Settler(store, settle)
    while True:
        ok = read_round(adapters, store, watch)
        settler.round()
        bell.wait(settings.poll_seconds, early=ok)
