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
"""

from __future__ import annotations

import time
from collections import OrderedDict
from threading import Lock

# Segundos que vale una respuesta guardada. PROVISIONAL (VR_CACHE_SEGUNDOS).
TTL_SECONDS = 60
# Respuestas guardadas como máximo; al pasarlo se olvidan las más viejas.
MAX_ENTRIES = 2000
# Lo que se guarda: lecturas públicas que no dependen de quién pregunta.
CACHEABLE_PREFIXES = ("/topics", "/home", "/trends", "/timeline", "/network", "/search", "/config",
                      "/past-votes", "/fans", "/everyone", "/draws", "/clean-count", "/league")
# Dentro de esas, lo que debe verse al instante.
NEVER = ("/wallet/",)


def cacheable(path: str) -> bool:
    return path.startswith(CACHEABLE_PREFIXES) and not any(part in path for part in NEVER)


class ReadCache:
    def __init__(self, ttl: float = TTL_SECONDS, max_entries: int = MAX_ENTRIES, clock=time.monotonic) -> None:
        self.ttl = ttl
        self.max_entries = max_entries
        self._clock = clock
        self._items: OrderedDict[str, tuple[float, int, bytes, str]] = OrderedDict()
        self._lock = Lock()
        self.hits = 0
        self.misses = 0

    def get(self, key: str, version: int) -> tuple[bytes, str] | None:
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

    def put(self, key: str, version: int, body: bytes, media_type: str) -> None:
        if self.ttl <= 0:
            return
        with self._lock:
            self._items[key] = (self._clock() + self.ttl, version, body, media_type)
            self._items.move_to_end(key)
            while len(self._items) > self.max_entries:
                self._items.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._items.clear()
