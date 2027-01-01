"""Lo público, en la memoria del lector: la base duerme hasta que alguien vote o cambie algo.

Decisión del 1 de enero de 2027 (docs/DATOS_EN_RED.md, sección 6). Después de arreglar el tráfico,
las visitas a las páginas públicas seguían despertando la base cada pocos minutos, y sus horas
gratis no alcanzaban para el mes.

Qué se guarda: lo que lee cualquiera sin sesión, tal como salió de la base y sin traducir. Así los
seis idiomas de una página cuestan una sola lectura. Lo de cada persona, el veredicto de un pago y
todo lo que llega con sesión sigue yendo a la base.

Hasta cuándo vale:

- Hasta que alguien escriba: un voto contado o una escritura en el sitio lo descarta todo en ese
  momento (`version`). Por eso un voto nunca se ve tarde.
- Hasta la siguiente fecha del catálogo: una temporada que abre o cierra, un candidato que entra o
  sale, una ronda o un duelo. Se pregunta a la base cuál es (`_NEXT_CHANGE`).
- Hasta la siguiente vuelta de la hora: el lector despierta la base una vez por hora para guardar su
  avance (store.py), y ahí se lee todo otra vez. Es el tope de lo que depende del reloj, como las
  tendencias, y de un cambio hecho a mano en la base.
- Un minuto, como antes, para la portada mientras el Gran Ranking tenga votos de los últimos diez
  minutos (los cuenta para la fiesta), y para todo mientras el servidor acaba de arrancar: al
  publicar, el anterior todavía puede estar atendiendo.

`Keeper` lee por adelantado, con la base todavía despierta, lo que se descartó. Sin eso, la primera
visita a cada página la despertaría otra vez.

Solo funciona donde el lector de la cadena y la API son el mismo proceso (`serve`): otro proceso no
se enteraría de un voto. En los demás comandos está apagada. VR_MEMORIA_SEGUNDOS=0 la apaga.
"""

from __future__ import annotations

import logging
import pickle
import time
from collections import OrderedDict
from collections.abc import Callable, Iterable, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from threading import Event, Lock

import psycopg
from psycopg_pool import ConnectionPool, PoolTimeout

log = logging.getLogger(__name__)

# Lo que vale algo cuando todavía puede estar cambiando: lo mismo que el caché de siempre (cache.py).
SHORT_SECONDS = 60
# Al publicar, el servidor anterior sigue atendiendo un momento y aquí no se sabe lo que escriben en él.
SETTLING_SECONDS = 180
# Margen sobre la vuelta de la hora, por si se retrasa. Si no llega, lo guardado vence solo.
LATE = 1.25
# Memoria que puede ocupar, y cuántas preguntas. Al pasarlo se olvidan las más viejas.
MAX_BYTES = 48 * 1024 * 1024
MAX_ENTRIES = 3000

# La próxima fecha del catálogo en la que cambia algo que se lee, en segundos desde ahora según la base.
_NEXT_CHANGE = """
SELECT extract(epoch FROM min(at) - now())::float AS seconds FROM (
  SELECT starts_at AS at FROM seasons UNION ALL SELECT ends_at FROM seasons
  UNION ALL SELECT joined_at FROM topic_candidates UNION ALL SELECT retired_at FROM topic_candidates
  UNION ALL SELECT opens_at FROM topic_rounds UNION ALL SELECT closes_at FROM topic_rounds
  UNION ALL SELECT opens_at FROM weekly_duels UNION ALL SELECT closes_at FROM weekly_duels
  UNION ALL SELECT archived_at FROM topics UNION ALL SELECT retired_at FROM nodes
) dates WHERE at > now()
"""


@dataclass
class _Kept:
    body: bytes
    mark: tuple  # con qué versión se leyó
    until: float
    read: Callable
    args: tuple
    options: dict
    asked_at: float  # cuándo lo pidió alguien por última vez


class PublicMemory:
    """`memory(store.ranking, tema, "today")`: lo guardado si todavía vale; si no, lo lee y lo guarda.

    `version` sube con cada cambio. `moving` dice de qué lecturas, y según lo que traigan, no conviene
    guardar más de un minuto. Quien llama puede modificar lo que recibe: siempre es una copia.
    """

    def __init__(self, pool: ConnectionPool | None, seconds: float, version: Callable[[], tuple],
                 moving: dict[Callable, Callable[[object], bool]] | None = None, clock: Callable[[], float] = time.monotonic,
                 max_bytes: int = MAX_BYTES, max_entries: int = MAX_ENTRIES) -> None:
        self.pool = pool
        self.seconds = seconds
        self._version = version
        self._moving = {read.__qualname__: still for read, still in (moving or {}).items()}
        self._clock = clock
        self._max_bytes, self._max_entries = max_bytes, max_entries
        self._lock = Lock()
        self._turns: dict[tuple, tuple[Lock, int]] = {}
        self._items: OrderedDict[tuple, _Kept] = OrderedDict()
        self._bytes = 0
        self._started = clock()
        self._seen = version()
        self._changed_at = clock()
        # Sube cuando hay que leer todo otra vez aunque nadie haya escrito: la hora o una fecha del catálogo.
        self.round = 0
        self._deadline: tuple[tuple, float] | None = None
        self.hits = self.reads = 0

    @property
    def on(self) -> bool:
        return self.seconds > 0 and self.pool is not None

    # ---- Leer ----

    def __call__(self, read: Callable, *args, **options):
        return self._answer(read, args, options, asked=True)

    def _answer(self, read: Callable, args: tuple, options: dict, asked: bool):
        if not self.on:
            return read(*args, **options)
        key = (read.__qualname__, args, tuple(sorted(options.items())))
        # Dos visitas a la vez cuestan una sola lectura: la segunda espera a la primera.
        with self._turn(key):
            kept = self._get(key, asked)
            if kept is not None:
                return pickle.loads(kept)
            # La versión va antes que la lectura: si alguien escribe a la mitad, lo leído no se usa.
            mark = self.mark()
            deadline = self._deadline_for(mark)
            value = read(*args, **options)
            self.reads += 1
            self._put(key, mark, deadline, value, read, args, options, asked)
            return value

    def mark(self) -> tuple:
        """Con qué versión se lee ahora. De paso anota cuándo cambió por última vez."""
        with self._lock:
            version = self._version()
            if version != self._seen:
                self._seen, self._changed_at = version, self._clock()
            if self._deadline is not None and self._deadline[1] <= self._clock():
                self.round += 1  # pasó una fecha del catálogo
                self._deadline = None
            return (version, self.round)

    def _get(self, key: tuple, asked: bool) -> bytes | None:
        mark, now = self.mark(), self._clock()
        with self._lock:
            kept = self._items.get(key)
            if kept is None:
                return None
            if asked:
                kept.asked_at = now
                self._items.move_to_end(key)
            if kept.mark != mark or kept.until <= now:
                return None
            self.hits += asked
            return kept.body

    def _deadline_for(self, mark: tuple) -> float:
        """Cuándo llega la próxima fecha del catálogo. Se pregunta una vez por versión."""
        with self._lock:
            if self._deadline is not None and self._deadline[0] == mark:
                return self._deadline[1]
        now = self._clock()
        with self.pool.connection() as conn:
            seconds = conn.execute(_NEXT_CHANGE).fetchone()["seconds"]
        at = float("inf") if seconds is None else now + seconds
        with self._lock:
            self._deadline = (mark, at)
        return at

    def _put(self, key: tuple, mark: tuple, deadline: float, value, read, args, options, asked: bool) -> None:
        body, now = pickle.dumps(value, pickle.HIGHEST_PROTOCOL), self._clock()
        moving = key[0] in self._moving and self._moving[key[0]](value)
        with self._lock:
            settling = now - self._started < SETTLING_SECONDS
            lasts = min(SHORT_SECONDS, self.seconds) if settling or moving else self.seconds * LATE
            before = self._items.pop(key, None)
            if before is not None:
                self._bytes -= len(before.body)
            asked_at = now if asked else before.asked_at if before is not None else float("-inf")
            self._items[key] = _Kept(body, mark, min(now + lasts, deadline), read, args, options, asked_at)
            self._bytes += len(body)
            while self._items and (self._bytes > self._max_bytes or len(self._items) > self._max_entries):
                self._bytes -= len(self._items.popitem(last=False)[1].body)

    @contextmanager
    def _turn(self, key: tuple) -> Iterator[None]:
        with self._lock:
            lock, waiting = self._turns.get(key) or (Lock(), 0)
            self._turns[key] = (lock, waiting + 1)
        try:
            with lock:
                yield
        finally:
            with self._lock:
                lock, waiting = self._turns.pop(key)
                if waiting > 1:
                    self._turns[key] = (lock, waiting - 1)

    # ---- Leer por adelantado ----

    def renew(self) -> None:
        """Lo guardado deja de valer, aunque nadie haya escrito."""
        with self._lock:
            self.round += 1

    def quiet_for(self) -> float:
        """Cuántos segundos lleva sin cambiar nada."""
        self.mark()
        return self._clock() - self._changed_at

    def age(self) -> float:
        return self._clock() - self._started

    def asked_since(self, seconds: float) -> list[tuple]:
        """Lo que alguien pidió hace poco: (lectura, datos, opciones), de lo más reciente a lo más viejo."""
        with self._lock:
            since = self._clock() - seconds
            return [(k.read, k.args, k.options) for k in reversed(self._items.values()) if k.asked_at >= since]

    def fill(self, questions: Iterable[tuple], stop: Callable[[], bool] = lambda: False) -> int | None:
        """Lee lo que falte de la lista. None si algo cambió a la mitad: ya no tiene caso seguir."""
        mark, before = self.mark(), self.reads
        for read, args, options in questions:
            if stop() or self.mark() != mark:
                return None
            try:
                self._answer(read, tuple(args), options, asked=False)
            except (psycopg.OperationalError, PoolTimeout):
                raise  # la base no contesta: no tiene caso seguir
            except Exception:  # noqa: BLE001 - lo pidieron antes y ya no está
                log.debug("No se leyó por adelantado: %s", read.__qualname__, exc_info=True)
        return self.reads - before


# Cuánto espera sin cambios para leer por adelantado. La base se duerme a los cinco minutos.
QUIET_SECONDS = 90
# Entre una lectura completa y otra pasa al menos esto: con votos seguidos no se lee todo por cada uno.
GAP_SECONDS = 240
# Lo que alguien pidió en este tiempo se vuelve a leer en cada vuelta.
RECENT_SECONDS = 24 * 3600
# Y como mucho, tantas preguntas.
RECENT_MAX = 400
# Si la base no contesta, se espera esto antes de intentar otra vez.
RETRY_SECONDS = 300


class Keeper:
    """Vuelve a llenar la memoria con la base despierta: al arrancar, tras un cambio y cada hora."""

    def __init__(self, memory: PublicMemory, seeds: Callable[[], Iterable[tuple]],
                 beats: Callable[[], int] = lambda: 0, on_beat: Callable[[], None] = lambda: None,
                 clock: Callable[[], float] = time.monotonic) -> None:
        self.memory, self.seeds = memory, seeds
        self.beats, self.on_beat = beats, on_beat
        self._clock = clock
        self._beat = None  # la primera vez también cuenta: las traducciones se bajan al arrancar
        self._done: tuple | None = None
        self._last = float("-inf")
        self._not_before = float("-inf")
        self.stopping = Event()

    def step(self) -> int | None:
        """Una mirada, que no toca la base si no hace falta. Devuelve cuántas lecturas hizo, o None."""
        now = self._clock()
        if now < self._not_before or self.memory.age() < SETTLING_SECONDS:
            return None
        hour = self.beats() != self._beat
        if hour:
            # El lector acaba de guardar su avance: la base está despierta, es el momento.
            self._beat = self.beats()
            self.memory.renew()
            self.on_beat()
        mark = self.memory.mark()
        if mark == self._done or not hour and (self.memory.quiet_for() < QUIET_SECONDS or now - self._last < GAP_SECONDS):
            return None
        read = self.memory.fill(self._questions(), self.stopping.is_set)
        if read is not None:
            self._done, self._last = mark, now
        return read

    def _questions(self) -> Iterator[tuple]:
        yield from self.seeds()
        yield from self.memory.asked_since(RECENT_SECONDS)[:RECENT_MAX]

    def run(self, every: float = 15.0) -> None:
        while not self.stopping.wait(every):
            try:
                read = self.step()
                if read:
                    log.info("Lo público está en memoria: %d lecturas", read)
            except Exception:  # noqa: BLE001 - sin esto las páginas siguen, leyendo de la base
                self._not_before = self._clock() + RETRY_SECONDS
                log.warning("No se pudo leer lo público por adelantado", exc_info=True)
