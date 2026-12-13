"""Conexión a PostgreSQL y migraciones.

Las migraciones son archivos SQL numerados en `migrations/`. Se aplican en
orden, una sola vez cada una, y quedan anotadas en `schema_migrations`.
El lector es el único dueño del esquema: las aplica al arrancar.
"""

from __future__ import annotations

import logging
import re
from importlib.resources import files

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

log = logging.getLogger(__name__)

_MIGRATIONS = files("voteranking_indexer") / "migrations"
_LOCK_KEY = 0x766F7465  # "vote": evita que dos procesos migren a la vez
_SCHEMA_NAME = re.compile(r"^[a-z_][a-z0-9_]{0,62}$")


def open_pool(url: str, schema: str | None = None, max_size: int = 5) -> ConnectionPool:
    """Abre un grupo de conexiones.

    Las conexiones se abren solo cuando hacen falta y se cierran tras dos
    minutos sin uso. Así, cuando no hay votos ni visitas, la base de Neon
    puede dormirse y no gasta horas de cómputo.

    `schema` sirve para las pruebas: cada una trabaja en un esquema aparte.
    """
    if not url:
        raise SystemExit("Falta DATABASE_URL (ver .env.example y docs/GUIA_CUENTAS.md)")
    # Sin sentencias preparadas: la cadena de conexión de Neon pasa por un
    # repartidor de conexiones (pooler) y con él no siempre funcionan.
    kwargs: dict = {"row_factory": dict_row, "prepare_threshold": None}
    if schema:
        if not _SCHEMA_NAME.match(schema):
            raise ValueError(f"Nombre de esquema no válido: {schema!r}")
        kwargs["options"] = f"-c search_path={schema},public"
    pool = ConnectionPool(
        url,
        kwargs=kwargs,
        min_size=0,
        max_size=max_size,
        max_idle=120,
        check=ConnectionPool.check_connection,
        open=False,
    )
    pool.open()
    return pool


def migration_files() -> list[tuple[str, str]]:
    """Nombre y contenido de cada migración, en orden."""
    found = [p for p in _MIGRATIONS.iterdir() if p.name.endswith(".sql")]
    return [(p.name, p.read_text(encoding="utf-8")) for p in sorted(found, key=lambda p: p.name)]


def migrate(pool: ConnectionPool) -> list[str]:
    """Aplica las migraciones que falten. Devuelve los nombres de las aplicadas."""
    done: list[str] = []
    with pool.connection() as conn:  # una sola transacción: o entra todo o nada
        conn.execute("SELECT pg_advisory_xact_lock(%s)", (_LOCK_KEY,))
        conn.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations ("
            "version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
        )
        applied = {r["version"] for r in conn.execute("SELECT version FROM schema_migrations")}
        for name, sql in migration_files():
            if name in applied:
                continue
            conn.execute(sql)  # type: ignore[arg-type]
            conn.execute("INSERT INTO schema_migrations (version) VALUES (%s)", (name,))
            done.append(name)
    for name in done:
        log.info("Migración aplicada: %s", name)
    return done
