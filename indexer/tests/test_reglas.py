"""Cada temporada guarda las reglas del voto con las que se abrió (migración 0010).

Cambiar las variables de entorno (unidad del precio, espera, tope de pagados)
solo cambia las temporadas que se abran después. Una temporada ya abierta, y
sobre todo una cerrada, se juzga siempre igual, también al reconstruir.
"""

from datetime import datetime, timezone

import psycopg
import pytest

from voteranking_indexer import catalog, engine
from voteranking_indexer.engine import COOLDOWN, PAID_CAP, UNDERPAID, Rules
from voteranking_indexer.store import Store

from conftest import DAY, HOUR, table, verdicts, vote
from test_rebuild import derived

AUGUST = datetime(2026, 8, 1, tzinfo=timezone.utc)

OLD = Rules(cost_unit=1000, move_cooldown_seconds=HOUR, max_paid_votes=2)
NEW = Rules(cost_unit=5000, move_cooldown_seconds=DAY, max_paid_votes=10)


def season_rules(pool) -> dict:
    with pool.connection() as conn:
        rows = conn.execute(
            "SELECT number, cost_unit, move_cooldown_seconds, max_paid_votes FROM seasons ORDER BY number"
        ).fetchall()
    return {r["number"]: None if r["cost_unit"] is None
            else (int(r["cost_unit"]), r["move_cooldown_seconds"], r["max_paid_votes"]) for r in rows}


@pytest.fixture
def three_seasons(pool, magos):
    """magos con la temporada 2 cerrada a fin de 2029 y una 3 que abre en 2030."""
    with pool.connection() as conn:
        rid = catalog.ranking_id(conn, "wizards", "most-powerful")
        catalog.add_season(conn, rid, 2, "2026-07-01T00:00:00Z", "2030-01-01T00:00:00Z")
        catalog.add_season(conn, rid, 3, "2030-01-01T00:00:00Z", "2030-04-01T00:00:00Z")
    return rid


def june(store):
    """Temporada 1 (junio de 2026), juzgada con OLD."""
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-06-02 10:00"),
        vote("B", "w1", "gandalf", "2026-06-02 10:10", amount=1000),      # 2.º voto: 1000
        vote("C", "w1", "gandalf", "2026-06-02 10:20", amount=4000),      # 3.º voto: 4000
        vote("D", "w1", "gandalf", "2026-06-02 10:30", amount=9000),      # tope de 2 pagados
        vote("E", "w1", "dumbledore", "2026-06-02 12:00", move=True),     # pasó la hora de espera
        vote("F", "w2", "merlin", "2026-06-03 10:00"),
    ], None)


def test_existing_seasons_take_the_current_rules_when_the_reader_starts(pool, three_seasons):
    """Al migrar, las temporadas que ya empezaron quedan con las reglas del
    entorno; las que aún no empiezan esperan a abrirse."""
    assert season_rules(pool) == {1: None, 2: None, 3: None}
    Store(pool, OLD)
    assert season_rules(pool) == {1: (1000, HOUR, 2), 2: (1000, HOUR, 2), 3: None}


def test_new_rules_and_rebuild_do_not_change_a_closed_season(pool, three_seasons):
    store = Store(pool, OLD)
    june(store)
    assert {tx: v[:2] for tx, v in verdicts(pool).items()} == {
        "A": (True, None), "B": (True, None), "C": (True, None), "D": (False, PAID_CAP),
        "E": (True, None), "F": (True, None),
    }
    store.close_due_seasons(AUGUST)
    before = derived(pool)
    first = table(store, season=1)
    assert before["season_snapshots"]

    # Cambian las variables de entorno (y también las reglas propias del
    # ranking en el catálogo); el lector arranca de nuevo y reconstruye.
    with pool.connection() as conn:
        conn.execute("UPDATE rankings SET cost_unit = 1, move_cooldown_seconds = 7 * 86400")
    again = Store(pool, NEW)
    again.rebuild()
    again.close_due_seasons(AUGUST)
    assert derived(pool) == before
    assert table(again, season=1) == first
    assert season_rules(pool)[1] == (1000, HOUR, 2)
    info = again.ranking_info("wizards", "most-powerful")
    assert info["seasons"][0]["rules"] == {"cost_unit": 1000, "move_cooldown_seconds": HOUR, "max_paid_votes": 2,
                                          "price_scale": None}
    # La temporada que corre hoy también se abrió con las reglas de antes.
    assert (info["cost_unit"], info["move_cooldown_seconds"], info["max_paid_votes"]) == (1000, HOUR, 2)


def test_a_season_that_opens_later_uses_the_new_rules(pool, three_seasons):
    Store(pool, OLD)
    store = Store(pool, NEW)
    assert season_rules(pool)[3] is None
    store.ingest("xrpl-testnet", [
        vote("G", "w1", "merlin", "2030-01-02 10:00"),
        vote("H", "w1", "gandalf", "2030-01-02 10:10", amount=1000),      # antes alcanzaba; ahora cuesta 5000
        vote("I", "w1", "gandalf", "2030-01-02 10:20", amount=5000),
        vote("J", "w1", "dumbledore", "2030-01-02 12:00", move=True),     # la espera ahora es de un día
    ], None)
    assert {tx: v[:2] for tx, v in verdicts(pool).items()} == {
        "G": (True, None), "H": (False, UNDERPAID), "I": (True, None), "J": (False, COOLDOWN),
    }
    assert season_rules(pool) == {1: (1000, HOUR, 2), 2: (1000, HOUR, 2), 3: (5000, DAY, 10)}
    # Reconstruir con las reglas viejas en el entorno tampoco cambia la temporada 3.
    before = derived(pool)
    with pool.connection() as conn:
        engine.rebuild(conn, OLD, datetime.now(timezone.utc))
    assert derived(pool) == before


def test_the_rules_of_an_open_season_cannot_be_rewritten(pool, three_seasons):
    Store(pool, OLD)
    with pytest.raises(psycopg.errors.RestrictViolation):
        with pool.connection() as conn:
            conn.execute("UPDATE seasons SET cost_unit = 1 WHERE number = 1")
    # Ponerle fin a una temporada sí se puede: sus reglas no cambian.
    with pool.connection() as conn:
        catalog.add_season(conn, three_seasons, 3, "2030-01-01T00:00:00Z")
    assert season_rules(pool)[1] == (1000, HOUR, 2)
