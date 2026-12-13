"""Las pruebas corren contra un PostgreSQL de verdad, no contra un sustituto.

Se necesita la variable TEST_DATABASE_URL apuntando a una base vacía de
pruebas (en GitHub la pone el flujo de pruebas; en tu equipo, ver
indexer/README.md). Cada prueba trabaja en un esquema propio que se borra
al terminar, así que nunca toca datos reales.
"""

from __future__ import annotations

import os
import uuid

import pytest

from voteranking_indexer import db


def _test_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL", "")
    if not url:
        if os.environ.get("CI"):
            raise RuntimeError("Falta TEST_DATABASE_URL en las pruebas automáticas")
        pytest.skip("Falta TEST_DATABASE_URL: esta prueba necesita PostgreSQL")
    return url


@pytest.fixture
def pool():
    """Un esquema nuevo, con todas las migraciones aplicadas."""
    url = _test_url()
    schema = f"vr_test_{uuid.uuid4().hex[:12]}"
    admin = db.open_pool(url, max_size=1)
    with admin.connection() as conn:
        conn.execute(f"CREATE SCHEMA {schema}")
    pool = db.open_pool(url, schema=schema)
    try:
        db.migrate(pool)
        yield pool
    finally:
        pool.close()
        with admin.connection() as conn:
            conn.execute(f"DROP SCHEMA {schema} CASCADE")
        admin.close()
