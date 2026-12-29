"""Lo que tiene fecha de borrado, borrado a tiempo aunque nadie visite el sitio.

Cada módulo borra lo suyo cuando se usa, pero si nadie reporta ni acepta la
medición, lo vencido se quedaría guardado. El lector llama aquí cuando guarda su
avance (store.py), una vez por hora como mucho: a esa hora la base ya está
despierta y no gasta horas de Neon de más.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

from psycopg_pool import ConnectionPool

from . import clean_signals, practice, proposal_assistant, quick_reports
from .forum import Forum
from .measure import MeasureRules


log = logging.getLogger(__name__)


def sweep(pool: ConnectionPool, now: datetime | None = None) -> None:
    """Aparte de la lectura de votos: si falla, se anota y se intenta a la hora siguiente."""
    now = now or datetime.now(timezone.utc)
    try:
        with pool.connection() as conn:
            quick_reports.purge(conn, now)  # reportes de un toque y sales de la huella diaria
            proposal_assistant.purge(conn, now)
            clean_signals.purge(conn, now)
            practice.purge(conn, now)  # las prácticas de temporadas cerradas
            conn.execute("DELETE FROM league_challenges WHERE expires_at < %s", (now,))
            # Un aviso sobre un agente ya atendido no hace falta más de 30 días.
            conn.execute("DELETE FROM league_reports WHERE resolved_at < %s", (now - timedelta(days=30),))
            Forum.forget_expired(conn, now)  # comprobantes usados y cuentas borradas
            conn.execute("DELETE FROM measure_events WHERE created_at < %s",
                         (now - timedelta(days=MeasureRules.keep_days),))
    except Exception:  # noqa: BLE001 - los votos se siguen leyendo pase lo que pase
        log.exception("No se pudo borrar lo vencido")
