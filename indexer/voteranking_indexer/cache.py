"""Caché corto, en memoria, de las lecturas públicas más pedidas.

Revisión de ataques (hallazgo A3, 19 de diciembre de 2026; el fundador
delegó la decisión técnica): un bot que pida sin parar los rankings, la
portada o la búsqueda despertaría la base de Neon una y otra vez y gastaría
su cuota gratis. Con este caché, la misma pregunta se contesta de memoria
durante unos segundos sin tocar la base.

- Solo lecturas públicas (GET sin sesión): nunca el foro, la wallet de
  alguien ni el veredicto de un voto, que deben verse al instante.
- Se vacía solo cuando cambia algo: el lector cuenta un voto nuevo, se
  recalcula todo o alguien escribe en el lector (catálogo, foro, traducción).
  Así nadie ve una tabla vieja después de votar.
- Vive en memoria porque hay un solo lector; si se reinicia, empieza vacío.

Desde el 30 de diciembre de 2026 (docs/DATOS_EN_RED.md, sección 6):

- La misma pregunta es una sola aunque la web le ponga su marca (`vuelta`, `v`), y si
  llega dos veces a la vez, la segunda espera la respuesta de la primera.
- La red del catálogo (`/network`), que solo cambia si alguien escribe, vale una hora.

Desde el 1 de enero de 2027, debajo de este caché está la memoria de lo público (public_memory.py),
que es la que deja dormir a la base. Este sigue ahorrando el trabajo de traducir y armar la respuesta.
"""

from __future__ import annotations

import asyncio
import time
from collections import OrderedDict
from collections.abc import AsyncIterator, Iterable
from contextlib import asynccontextmanager
from threading import Lock

# Segundos que vale una respuesta guardada. PROVISIONAL (VR_CACHE_SEGUNDOS).
TTL_SECONDS = 60
# Lo que no depende de la hora: solo cambia con una escritura, y una escritura vacía el caché.
# La hora es el tope por si alguien toca el catálogo directamente en la base.
WRITTEN_ONLY_SECONDS = 3600
WRITTEN_ONLY = ("/network",)
# Marcas que la web pone en la dirección para su propia caché (frontend/lib/alDia.ts, lib/api.ts):
# no cambian la respuesta.
WEB_MARKS = frozenset({"vuelta", "v"})
# Respuestas guardadas como máximo; al pasarlo se olvidan las más viejas.
MAX_ENTRIES = 2000
# Lo que se guarda: lecturas públicas que no dependen de quién pregunta.
CACHEABLE_PREFIXES = ("/topics", "/home", "/trends", "/timeline", "/network", "/search", "/config",
                      "/past-votes", "/fans", "/everyone", "/draws", "/clean-count", "/league")
# Dentro de esas, lo que debe verse al instante.
NEVER = ("/wallet/",)


def cacheable(path: str) -> bool:
    return path.startswith(CACHEABLE_PREFIXES) and not any(part in path for part in NEVER)


def key_of(path: str, params: Iterable[tuple[str, str]]) -> str:
    """La pregunta, sin las marcas de la web y sin importar el orden de los datos."""
    return f"{path}?{'&'.join(sorted(f'{k}={v}' for k, v in params if k not in WEB_MARKS))}"


class OneAtATime:
    """Una lectura a la vez por pregunta. Quien llega mientras viene en camino espera su turno
    y encuentra la respuesta guardada: dos visitas a la vez cuestan una sola lectura de la base."""

    def __init__(self) -> None:
        self._turns: dict[str, tuple[asyncio.Lock, int]] = {}

    @asynccontextmanager
    async def turn(self, key: str) -> AsyncIterator[None]:
        lock, waiting = self._turns.get(key, (None, 0))
        lock = lock or asyncio.Lock()
        self._turns[key] = (lock, waiting + 1)
        try:
            async with lock:
                yield
        finally:
            lock, waiting = self._turns[key]
            if waiting <= 1:
                del self._turns[key]
            else:
                self._turns[key] = (lock, waiting - 1)


class ReadCache:
    def __init__(self, ttl: float = TTL_SECONDS, max_entries: int = MAX_ENTRIES, clock=time.monotonic) -> None:
        self.ttl = ttl
        self.max_entries = max_entries
        self._clock = clock
        self._items: OrderedDict[str, tuple[float, object, bytes, str]] = OrderedDict()
        self._lock = Lock()
        self.hits = 0
        self.misses = 0

    def get(self, key: str, version: object) -> tuple[bytes, str] | None:
        if self.ttl <= 0:
            return None
        now = self._clock()
        with self._lock:
            item = self._items.get(key)
            if item is None or item[0] <= now or item[1] != version:
                if item is not None:
                    del self._items[key]
                self.misses += 1
                return None
            self._items.move_to_end(key)
            self.hits += 1
            return item[2], item[3]

    def put(self, key: str, version: object, body: bytes, media_type: str) -> None:
        if self.ttl <= 0:
            return
        path = key.partition("?")[0]
        ttl = max(self.ttl, WRITTEN_ONLY_SECONDS) if path in WRITTEN_ONLY else self.ttl
        with self._lock:
            self._items[key] = (self._clock() + ttl, version, body, media_type)
            self._items.move_to_end(key)
            while len(self._items) > self.max_entries:
                self._items.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._items.clear()
