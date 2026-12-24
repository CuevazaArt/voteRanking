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


@pytest.fixture(autouse=True)
def grown_up_accounts(request, monkeypatch):
    """Las cuentas que abren las pruebas ya contestaron que tienen 18 o más, como
    casi todas las de verdad. Las pruebas de la cuenta misma (test_cuenta.py)
    llevan la marca `new_accounts` y empiezan sin contestar."""
    if request.node.get_closest_marker("new_accounts"):
        return
    from voteranking_indexer.forum import Forum

    original = Forum._open_session

    def open_session(self, conn, address, method, now):
        out = original(self, conn, address, method, now)
        conn.execute("UPDATE forum_members SET age_range = 'adult', age_set_at = %s "
                     "WHERE chain = %s AND address = %s AND age_range IS NULL", (now, self.chain, address))
        return out

    monkeypatch.setattr(Forum, "_open_session", open_session)


# ---- Un catálogo pequeño y fechas fijas para probar las reglas ----

from datetime import datetime, timezone  # noqa: E402

from voteranking_indexer import catalog, paradigma  # noqa: E402
from voteranking_indexer.chains import ChainVote  # noqa: E402
from voteranking_indexer.engine import Rules  # noqa: E402
from voteranking_indexer.memo import VoteMemo  # noqa: E402
from voteranking_indexer.store import Store  # noqa: E402

HOUR = 3600
DAY = 24 * HOUR


def ts(text: str) -> int:
    """'2026-06-01 12:00' (UTC) en segundos Unix."""
    return int(datetime.fromisoformat(text).replace(tzinfo=timezone.utc).timestamp())


# `community` solo ayuda a leer la prueba: la nota nombra el tema y el candidato, no la galaxia.
def vote(tx, wallet, candidate, at, amount=1, *, move=False, ranking="most-powerful",
         community="wizards", chain="xrpl-testnet", block=None, index=0) -> ChainVote:
    when = ts(at) if isinstance(at, str) else at
    memo = VoteMemo(ranking, candidate, move=move)
    return ChainVote(chain, tx, block if block is not None else when // 4, when, wallet, memo, amount, index)


def cat(community: str) -> str:
    """El nombre corto de la categoría de prueba de una galaxia."""
    return f"cat-{community}"


def con_categorias(data: dict) -> dict:
    """El mismo catálogo con una categoría por galaxia, y sus temas colgados de
    ella: la base no acepta un tema sin categoría (migración 0034)."""
    galaxies = [c for c in dict.fromkeys(r["community"] for r in data["rankings"] if not r.get("anchor"))
                if c != paradigma.GENERAL_COMMUNITY]
    names = {n["slug"]: n.get("name") for n in data.get("nodes", [])}
    return {
        **data,
        "nodes": data.get("nodes", []) + [{"kind": "categoria", "slug": cat(c), "name": names.get(c)} for c in galaxies],
        "edges": data.get("edges", []) + [{"type": "pertenece-a", "from": cat(c), "to": c} for c in galaxies],
        "rankings": [{**r, "anchor": r.get("anchor") or cat(r["community"])} if r["community"] in galaxies else r
                     for r in data["rankings"]],
    }


def load(conn, data: dict) -> dict:
    """Carga un catálogo de prueba, con sus categorías puestas."""
    return catalog.load(conn, con_categorias(data))


def add_topic(conn, community: str, slug: str, title: str, **kwargs) -> int:
    """`catalog.add_ranking`, colgado de la categoría de prueba de su galaxia."""
    if kwargs.get("anchor") is None:
        catalog.add_node(conn, "categoria", cat(community))
        catalog.link(conn, "pertenece-a", cat(community), community)
        kwargs["anchor"] = cat(community)
    return catalog.add_ranking(conn, community, slug, title, **kwargs)


@pytest.fixture
def store(pool):
    """Unidad de costo 1000 y una hora de espera para mover el voto gratis."""
    return Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=HOUR), cursor_save_seconds=3600)


@pytest.fixture
def magos(pool):
    """wizards/most-powerful con tres miembros fundadores y dos temporadas:
    la 1 es junio de 2026 (ya cerrada) y la 2 corre desde julio, sin fin."""
    with pool.connection() as conn:
        load(conn, {
            "nodes": [
                {"kind": "comunidad", "slug": "wizards"},
                {"kind": "candidato", "slug": "merlin"},
                {"kind": "candidato", "slug": "gandalf"},
                {"kind": "candidato", "slug": "dumbledore"},
                {"kind": "candidato", "slug": "zatanna"},
            ],
            "rankings": [{
                "community": "wizards", "slug": "most-powerful", "title": "Which wizard is the most powerful?",
                "status": "consolidated", "joined_at": "2026-05-01T00:00:00Z",
                "seasons": [
                    {"number": 1, "starts_at": "2026-06-01T00:00:00Z", "ends_at": "2026-07-01T00:00:00Z"},
                    {"number": 2, "starts_at": "2026-07-01T00:00:00Z"},
                ],
                "candidates": ["merlin", "gandalf", "dumbledore"],
            }],
        })
    return "wizards", "most-powerful"


def verdicts(pool) -> dict:
    """tx -> (¿contó?, motivo, tipo) de cada pago juzgado."""
    with pool.connection() as conn:
        rows = conn.execute("SELECT tx_hash, accepted, reason, kind FROM votes").fetchall()
    return {r["tx_hash"]: (r["accepted"], r["reason"], r["kind"]) for r in rows}


def table(store_, community="wizards", ranking="most-powerful", **kwargs) -> list[tuple]:
    return [(r["candidate"], r["votes"]) for r in store_.ranking(community, ranking, **kwargs)]
