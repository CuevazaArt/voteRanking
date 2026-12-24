"""El freno de precio por candidato (cost.py, migración 0016).

Aprobado por el fundador el 19 de diciembre de 2026: el voto pagado cuesta lo
más caro entre el precio por wallet, unidad × (n-1)², y el freno por
candidato, unidad × (1 + P/k)², con P los votos pagados que el candidato ya
juntó en la temporada, vengan de la wallet que vengan.
"""

import psycopg
import pytest

from voteranking_indexer import engine
from voteranking_indexer.cost import candidate_brake_drops, paid_vote_cost_drops, vote_cost_drops
from voteranking_indexer.engine import Rules
from voteranking_indexer.store import Store

from conftest import HOUR, vote, verdicts


def test_brake_follows_the_table_of_the_proposal():
    # Con k = 10 y unidad 1: 0 -> 1, 10 -> 4, 20 -> 9, 50 -> 36, 100 -> 121.
    assert [candidate_brake_drops(p, 1, 10) for p in (0, 10, 20, 50, 100)] == [1, 4, 9, 36, 121]
    # Redondea hacia arriba: nunca cobra menos que la curva.
    assert candidate_brake_drops(1, 1000, 10) == 1210
    assert candidate_brake_drops(3, 1, 10) == 2  # 1.69 -> 2
    # Sin escala no hay freno.
    assert candidate_brake_drops(50, 1000, None) == 0
    assert candidate_brake_drops(50, 1000, 0) == 0


def test_the_default_brake_is_fifty():
    from voteranking_indexer.config import Settings
    from voteranking_indexer.paradigma import PRICE_SCALE

    assert PRICE_SCALE == Settings.price_scale == 50
    # Con unidad 1000: 0 -> 1000, 10 -> 1440, 50 -> 4000, 100 -> 9000, 200 -> 25000.
    assert [candidate_brake_drops(p, 1000, PRICE_SCALE) for p in (0, 10, 50, 100, 200)] == [
        1000, 1440, 4000, 9000, 25000]
    # Cien votos pagados desde cien wallets: "unas 430 unidades" (sin freno, 100).
    assert 425_000 < sum(paid_vote_cost_drops(2, p, 1000, PRICE_SCALE) for p in range(100)) < 435_000


def test_paid_vote_costs_the_dearer_of_both_brakes():
    # El segundo voto de una wallet a un candidato sin pagados: los dos dan 1 unidad.
    assert paid_vote_cost_drops(2, 0, 1000, 10) == 1000
    # El quinto voto de una wallet (16 unidades) a un candidato con 10 pagados (4): manda la wallet.
    assert paid_vote_cost_drops(5, 10, 1000, 10) == vote_cost_drops(5, 1000) == 16000
    # Una wallet nueva (voto 2) a un candidato con 100 pagados: manda el candidato.
    assert paid_vote_cost_drops(2, 100, 1000, 10) == 121000
    with pytest.raises(ValueError):
        paid_vote_cost_drops(1, 0, 1000, 10)


def test_hundred_paid_votes_cost_the_same_with_one_or_many_wallets():
    """El argumento del freno: repartir entre muchas wallets ya no abarata."""
    many = sum(paid_vote_cost_drops(2, p, 1, 10) for p in range(100))  # cien wallets, una vez cada una
    assert 4300 < many < 4500  # "unas 4,400 unidades"
    without_brake = sum(paid_vote_cost_drops(2, p, 1, None) for p in range(100))
    assert without_brake == 100


@pytest.fixture
def braked(pool):
    """Unidad 1000, freno con k = 10 y margen de 2 votos."""
    return Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=HOUR, price_scale=10, price_grace=2),
                 cursor_save_seconds=3600)


def _farm(n: int, start: int = 0, candidate: str = "merlin", amount: int = 1000):
    """n wallets: cada una vota gratis por gandalf y luego paga un voto a `candidate`."""
    out = []
    for i in range(start, start + n):
        out.append(vote(f"F{i}", f"w{i}", "gandalf", 1_784_000_000 + 10 * i))
        out.append(vote(f"P{i}", f"w{i}", candidate, 1_784_000_000 + 10 * i + 5, amount=amount))
    return out


def test_farm_of_wallets_pays_the_candidate_price(braked, pool, magos):
    # Diez wallets pagan cada una 1000 (lo que costaría sin freno) por merlin.
    braked.ingest("xrpl-testnet", _farm(10), None)
    got = verdicts(pool)
    accepted = [i for i in range(10) if got[f"P{i}"][0]]
    # Los precios con P = 0, 1, 2, ...: 1000, 1210, 1440, ... El margen de 2
    # votos deja pasar a los que pagaron el precio de hace dos votos o menos.
    # P=0 cuesta 1000; P=1 (piso P=0) y P=2 (piso P=0) pasan; P=3 piso P=1 = 1210 no.
    assert accepted == [0, 1, 2]
    assert got["P3"] == (False, engine.UNDERPAID, "paid")


def test_paying_the_shown_price_always_counts(braked, pool, magos):
    votes = []
    for i in range(12):
        price = paid_vote_cost_drops(2, i, 1000, 10)
        votes.append(vote(f"F{i}", f"w{i}", "gandalf", 1_784_000_000 + 10 * i))
        votes.append(vote(f"P{i}", f"w{i}", "merlin", 1_784_000_000 + 10 * i + 5, amount=price))
    braked.ingest("xrpl-testnet", votes, None)
    got = verdicts(pool)
    assert all(got[f"P{i}"][0] for i in range(12))
    rows = {r["candidate"]: r for r in braked.ranking("wizards", "most-powerful")}
    assert (rows["merlin"]["paid_votes"], rows["merlin"]["free_votes"]) == (12, 0)


def test_crossed_payments_within_the_grace_still_count_and_record_what_was_paid(braked, pool, magos):
    # Tres fans ven el mismo precio (P = 0) y pagan a la vez.
    braked.ingest("xrpl-testnet", _farm(3, amount=1000), None)
    with pool.connection() as conn:
        costs = [conn.execute("SELECT cost FROM votes WHERE tx_hash = %s", (f"P{i}",)).fetchone()["cost"]
                 for i in range(3)]
    assert costs == [1000, 1000, 1000]


def test_wallet_status_quotes_each_candidate(braked, magos):
    braked.ingest("xrpl-testnet", _farm(5, amount=10**9), None)
    status = braked.wallet_status("w0", "wizards", "most-powerful")
    # w0 ya pagó un voto: su siguiente es el número 3 (4 unidades por wallet).
    assert status["next_cost_drops"] == 4000
    assert status["price_scale"] == 10
    by = status["next_cost_by_candidate"]
    assert by["gandalf"] == 4000                               # sin pagados: manda la wallet
    assert by["merlin"] == paid_vote_cost_drops(3, 5, 1000, 10) == 4000  # 2.25 < 4
    # Una wallet que no votó todavía: su siguiente voto es el gratis, en todos.
    fresh = braked.wallet_status("w99", "wizards", "most-powerful")
    assert fresh["next_cost_by_candidate"] == {} or set(fresh["next_cost_by_candidate"].values()) == {0}


def test_season_keeps_its_brake_and_rebuild_judges_the_same(braked, pool, magos):
    braked.ingest("xrpl-testnet", _farm(6), None)
    before = verdicts(pool)
    # Aunque las reglas generales cambien, la temporada juzga con su freno.
    loose = Rules(cost_unit=1000, move_cooldown_seconds=HOUR)
    with pool.connection() as conn:
        engine.rebuild(conn, loose, None)
    assert verdicts(pool) == before
    with pool.connection() as conn:
        row = conn.execute("SELECT price_scale, price_grace FROM seasons WHERE number = 2").fetchone()
        assert (row["price_scale"], row["price_grace"]) == (10, 2)
        with pytest.raises(psycopg.errors.RestrictViolation):
            conn.execute("UPDATE seasons SET price_scale = 20 WHERE number = 2")


def test_info_and_config_show_the_brake(braked, magos):
    from fastapi.testclient import TestClient

    from voteranking_indexer.api import create_app

    braked.ingest("xrpl-testnet", _farm(1), None)
    info = braked.ranking_info("wizards", "most-powerful")
    assert info["price_scale"] == 10
    assert next(s for s in info["seasons"] if s["number"] == 2)["rules"]["price_scale"] == 10
    client = TestClient(create_app(braked))
    assert client.get("/config").json()["paradigm"]["candidate_price_scale"] == 50  # el valor de las que se abran


def test_migration_gives_the_brake_to_seasons_already_open():
    """En producción, la temporada 1 ya fijó sus reglas: la migración 0016 le da
    k = 10 y margen 2, y desde ahí vuelven a ser permanentes."""
    import uuid

    from voteranking_indexer import catalog, db

    from conftest import _test_url

    url = _test_url()
    schema = f"vr_test_{uuid.uuid4().hex[:12]}"
    admin = db.open_pool(url, max_size=1)
    with admin.connection() as conn:
        conn.execute(f"CREATE SCHEMA {schema}")
    pool = db.open_pool(url, schema=schema)
    try:
        with pool.connection() as conn:
            for name, sql in db.migration_files():
                if name.startswith("0016"):
                    break
                conn.execute(sql)
            catalog.load(conn, {
                "nodes": [{"kind": "comunidad", "slug": "c"}, {"kind": "candidato", "slug": "a"},
                          {"kind": "candidato", "slug": "b"}],
                "rankings": [{"community": "c", "slug": "r", "title": "R", "status": "consolidated",
                              "joined_at": "2026-05-01T00:00:00Z",
                              "seasons": [{"number": 1, "starts_at": "2026-06-01T00:00:00Z",
                                           "ends_at": "2099-01-01T00:00:00Z"},
                                          {"number": 2, "starts_at": "2099-01-01T00:00:00Z"}],
                              "candidates": ["a", "b"]}],
            })
            conn.execute("UPDATE seasons SET cost_unit = 1000, move_cooldown_seconds = 60, max_paid_votes = 10, "
                         "rules_fixed_at = now() WHERE number = 1")
            conn.execute(next(sql for name, sql in db.migration_files() if name.startswith("0016")))
            rows = {r["number"]: (r["price_scale"], r["price_grace"]) for r in conn.execute(
                "SELECT number, price_scale, price_grace FROM seasons")}
            assert rows == {1: (10, 2), 2: (None, None)}
            with pytest.raises(psycopg.errors.RestrictViolation):
                conn.execute("UPDATE seasons SET price_grace = 0 WHERE number = 1")
    finally:
        pool.close()
        with admin.connection() as conn:
            conn.execute(f"DROP SCHEMA {schema} CASCADE")
        admin.close()


def _run_0032(conn):
    from voteranking_indexer import db

    conn.execute(next(sql for name, sql in db.migration_files() if name.startswith("0032")))


def _scales(conn) -> dict:
    return {r["number"]: r["price_scale"] for r in conn.execute("SELECT number, price_scale FROM seasons")}


def test_migration_0032_moves_the_open_season_to_fifty_and_locks_it_again(braked, pool, magos):
    """El caso de producción: temporada abierta con k = 10 y un solo voto pagado."""
    braked.ingest("xrpl-testnet", _farm(1), None)
    before = verdicts(pool)
    assert before["P0"][0]
    with pool.connection() as conn:
        paid = conn.execute("SELECT * FROM votes WHERE tx_hash = 'P0'").fetchone()
        assert _scales(conn)[2] == 10
        _run_0032(conn)
    with pool.connection() as conn:
        assert _scales(conn)[2] == 50
        # El margen y las demás reglas no se mueven.
        row = conn.execute("SELECT cost_unit, max_paid_votes, price_grace FROM seasons WHERE number = 2").fetchone()
        assert (int(row["cost_unit"]), row["max_paid_votes"], row["price_grace"]) == (1000, 10, 2)
    # El candado quedó puesto.
    with pool.connection() as conn:
        with pytest.raises(psycopg.errors.RestrictViolation):
            conn.execute("UPDATE seasons SET price_scale = 10 WHERE number = 2")
        conn.rollback()
    # Recalcular desde la bitácora deja el voto pagado idéntico, con su costo.
    with pool.connection() as conn:
        engine.rebuild(conn, Rules(cost_unit=1000, move_cooldown_seconds=HOUR), None)
    assert verdicts(pool) == before
    with pool.connection() as conn:
        assert conn.execute("SELECT * FROM votes WHERE tx_hash = 'P0'").fetchone() == paid
    # Y desde ahora se cotiza con 50: con 1 pagado, 1041 en vez de 1210.
    assert braked.ranking_info("wizards", "most-powerful")["price_scale"] == 50
    braked.ingest("xrpl-testnet", [vote("F9", "w9", "gandalf", 1_784_001_000)], None)
    assert braked.wallet_status("w9", "wizards", "most-powerful")["next_cost_by_candidate"]["merlin"] == 1041


def test_migration_0032_leaves_other_seasons_alone(pool, magos):
    """Ni las cerradas, ni las que no tienen el 10, ni las que aún no fijan reglas."""
    with pool.connection() as conn:
        numbers = sorted(_scales(conn))
        fix = ("UPDATE seasons SET cost_unit = 1000, move_cooldown_seconds = 60, max_paid_votes = 10, "
               "price_scale = %s, price_grace = 2, rules_fixed_at = now() WHERE number = %s")
        closed = conn.execute("SELECT number FROM seasons WHERE ends_at <= now() ORDER BY number LIMIT 1").fetchone()
        assert closed, "el catálogo de pruebas debe traer una temporada cerrada"
        conn.execute(fix, (10, closed["number"]))
        no_brake = next(n for n in numbers if n != closed["number"])
        conn.execute(fix, (None, no_brake))
        before = _scales(conn)
        _run_0032(conn)
        assert _scales(conn) == before
