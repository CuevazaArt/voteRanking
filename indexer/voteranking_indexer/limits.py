"""Límite de escrituras por visitante, en memoria.

Decidido por el fundador (15 de diciembre de 2026, revisión general): el
lector limita cuántas escrituras del foro y del contacto acepta de cada
visitante, para que nadie llene los retos de entrada ni los mensajes del día
de golpe. El visitante es la dirección que la web dice que escribe (cabecera
X-VR-Visitante, de confianza solo cuando el puente se identifica con su
llave) o, sin llave, la dirección que se conecta.

Vive en memoria a propósito: hay un solo lector y no debe despertar la base
de Neon por cada petición. Si el lector se reinicia, las cuentas empiezan de
cero, lo cual es aceptable para este freno. Los números son provisionales.
"""

from __future__ import annotations

import time
from collections import deque
from threading import Lock

# Escrituras aceptadas por visitante en la ventana. Provisional.
WRITES_PER_WINDOW = 60
WINDOW_SECONDS = 600
# Retos de entrada por visitante en la ventana: pedir reto no necesita sesión,
# así que va aparte y más corto.
CHALLENGES_PER_WINDOW = 20
# Envíos de medición por visitante en la ventana (cada uno trae hasta 25
# eventos): va aparte para que contar visitas no gaste el cupo del foro.
MEASURES_PER_WINDOW = 40
# Preguntas de cómo va una firma por visitante en la ventana. La web pregunta cada
# 5 segundos mientras la persona firma: 120 en 10 minutos por pestaña. Casi todas se
# contestan de memoria, sin preguntarle a Xaman (xaman_watch.py).
SIGNATURE_CHECKS_PER_WINDOW = 400
# Guardados de la cinta (Ranking Ribbon) por visitante en la ventana: la web
# guarda sola un momento después de cada movimiento, y acomodar varias cintas
# no debe gastar el cupo del foro.
RIBBONS_PER_WINDOW = 200
# Lecturas por visitante en una ventana de READ_WINDOW_SECONDS (revisión de
# ataques, hallazgo A3, 19 de diciembre de 2026). Generoso para una persona
# que navega; corta a un bot que consulta sin parar. La búsqueda va aparte y
# más corta porque no se puede guardar en caché (cada palabra es otra
# pregunta). Se cambian con VR_LECTURAS_POR_MINUTO y VR_BUSQUEDAS_POR_MINUTO
# (0 apaga el límite). PROVISIONAL.
READS_PER_WINDOW = 300
SEARCHES_PER_WINDOW = 40
READ_WINDOW_SECONDS = 60
# Visitantes recordados como máximo; al pasarlo se olvidan los inactivos.
MAX_VISITORS = 20_000


class RateLimiter:
    def __init__(self, limit: int, window: float, clock=time.monotonic) -> None:
        self.limit = limit
        self.window = window
        self._clock = clock
        self._hits: dict[str, deque] = {}
        self._lock = Lock()

    def allow(self, visitor: str) -> bool:
        """Cuenta un intento del visitante y dice si cabe en su ventana."""
        now = self._clock()
        with self._lock:
            hits = self._hits.get(visitor)
            if hits is None:
                if len(self._hits) >= MAX_VISITORS:
                    self._forget_idle(now)
                hits = self._hits[visitor] = deque()
            while hits and hits[0] <= now - self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                return False
            hits.append(now)
            return True

    def _forget_idle(self, now: float) -> None:
        for key in [k for k, h in self._hits.items() if not h or h[-1] <= now - self.window]:
            del self._hits[key]
        if len(self._hits) >= MAX_VISITORS:
            # Todos activos: se suelta el más viejo para no crecer sin fin.
            oldest = min(self._hits, key=lambda k: self._hits[k][-1])
            del self._hits[oldest]
