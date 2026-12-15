"""Rankings hermanos por región y el ranking que los agrupa (migración 0011)."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app

from conftest import table, verdicts, vote


def family(conn):
    """frutas/mejor-fruta agrupa a sus hermanos de Japón y de habla hispana."""
    for kind, slug in [("comunidad", "frutas"), ("candidato", "mango"), ("candidato", "fresa"),
                       ("dimension", "dulzura")]:
        catalog.add_node(conn, kind, slug)
    group = catalog.add_ranking(conn, "frutas", "mejor-fruta", "¿Cuál es la mejor fruta?",
                                status="voting")
    siblings = {}
    for region in ("region-ja", "region-es"):
        lang = region.removeprefix("region-")
        siblings[lang] = catalog.add_ranking(
            conn, "frutas", f"mejor-fruta-{lang}", f"¿Cuál es la mejor fruta? ({lang})",
            status="voting", region=region, group="mejor-fruta")
        catalog.add_season(conn, siblings[lang], 1, "2026-06-01T00:00:00Z")
        for c in ("mango", "fresa"):
            catalog.add_candidate(conn, siblings[lang], c, "2026-05-01T00:00:00Z")
    return group, siblings


def test_region_node_is_made_once_and_only_for_known_regions(pool):
    with pool.connection() as conn:
        family(conn)
        rows = conn.execute(
            "SELECT slug::text AS slug, name, kind::text AS kind FROM nodes WHERE kind = 'region' ORDER BY slug"
        ).fetchall()
        assert [(r["slug"], r["name"]) for r in rows] == [("region-es", "Español"), ("region-ja", "日本語")]
        # Repetir el catálogo no duplica la región.
        family(conn)
        assert conn.execute("SELECT count(*) AS n FROM nodes WHERE kind = 'region'").fetchone()["n"] == 2
    with pytest.raises(LookupError):
        with pool.connection() as conn:  # un error de dedo no inventa una región
            catalog.add_ranking(conn, "frutas", "mejor-fruta-fr", "x", region="region-fr", group="mejor-fruta")
    with pytest.raises(ValueError):
        with pool.connection() as conn:  # un nodo que no es región no sirve de región
            catalog.add_ranking(conn, "frutas", "mejor-fruta-x", "x", region="mango", group="mejor-fruta")


def test_shape_of_a_family(pool):
    with pool.connection() as conn:
        family(conn)
    with pytest.raises(psycopg.errors.UniqueViolation):
        with pool.connection() as conn:  # un solo hermano por región en cada grupo
            catalog.add_ranking(conn, "frutas", "otra-fruta-ja", "x", region="region-ja", group="mejor-fruta")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # un hermano siempre dice de qué región es
            conn.execute(
                "INSERT INTO rankings (community_id, slug, title, anchor_node_id, group_ranking_id) "
                "SELECT community_id, 'sin-region', 'x', anchor_node_id, id FROM rankings WHERE slug = 'mejor-fruta'"
            )
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # no hay grupos de grupos
            catalog.add_ranking(conn, "frutas", "nieta-ko", "x", region="region-ko", group="mejor-fruta-ja")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # regiones y dimensiones no se mezclan
            catalog.add_ranking(conn, "frutas", "dulce-ko", "x", region="region-ko",
                                dimension="dulzura", general="mejor-fruta")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # el que agrupa a otros no se vuelve regional
            conn.execute(
                "UPDATE rankings SET region_id = (SELECT id FROM nodes WHERE slug = 'region-ja') "
                "WHERE slug = 'mejor-fruta'"
            )
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # el que agrupa vive en la misma comunidad
            catalog.add_node(conn, "comunidad", "verduras")
            catalog.add_ranking(conn, "verduras", "mejor-verdura", "x")
            conn.execute(
                "INSERT INTO rankings (community_id, slug, title, anchor_node_id, region_id, group_ranking_id) "
                "SELECT c.id, 'mejor-verdura-ja', 'x', c.id, (SELECT id FROM nodes WHERE slug = 'region-ja'), "
                "       (SELECT id FROM rankings WHERE slug = 'mejor-fruta') "
                "FROM nodes c WHERE c.slug = 'verduras'"
            )


def test_a_ranking_can_have_a_region_without_a_group(pool):
    """Un ranking puede ser de una región aunque nadie lo agrupe todavía."""
    with pool.connection() as conn:
        family(conn)
        catalog.add_ranking(conn, "frutas", "fruta-de-temporada-ko", "x", region="region-ko")
        row = conn.execute(
            "SELECT n.slug::text AS region, r.group_ranking_id FROM rankings r JOIN nodes n ON n.id = r.region_id "
            "WHERE r.slug = 'fruta-de-temporada-ko'"
        ).fetchone()
    assert row["region"] == "region-ko" and row["group_ranking_id"] is None


def test_a_vote_in_a_regional_sibling_counts_like_any_other(pool, store):
    """El memo no cambia: votar en una región es votar en su ranking."""
    with pool.connection() as conn:
        family(conn)
    store.ingest("xrpl-testnet", [
        vote("t1", "ana", "mango", "2026-06-02 10:00", community="frutas", ranking="mejor-fruta-ja"),
        vote("t2", "ana", "fresa", "2026-06-02 11:00", community="frutas", ranking="mejor-fruta-es"),
    ], None)
    v = verdicts(pool)
    assert v["t1"][0] and v["t2"][0], "cada región tiene su propio voto gratis"
    assert table(store, "frutas", "mejor-fruta-ja") == [("mango", 1), ("fresa", 0)]
    assert table(store, "frutas", "mejor-fruta-es") == [("fresa", 1), ("mango", 0)]


def test_catalog_file_loads_a_family(pool):
    with pool.connection() as conn:
        for kind, slug in [("comunidad", "frutas")]:
            catalog.add_node(conn, kind, slug)
        catalog.load(conn, {"rankings": [
            {"community": "frutas", "slug": "mejor-fruta", "title": "¿Cuál es la mejor fruta?"},
            {"community": "frutas", "slug": "mejor-fruta-pt", "title": "Qual é a melhor fruta?",
             "region": "region-pt", "group": "mejor-fruta"},
        ]})
        row = conn.execute(
            "SELECT n.slug::text AS region, g.slug::text AS grupo FROM rankings r "
            "JOIN nodes n ON n.id = r.region_id JOIN rankings g ON g.id = r.group_ranking_id "
            "WHERE r.slug = 'mejor-fruta-pt'"
        ).fetchone()
    assert (row["region"], row["grupo"]) == ("region-pt", "mejor-fruta")


def test_network_shows_regions_and_siblings(pool, store):
    with pool.connection() as conn:
        family(conn)
    network = TestClient(create_app(store)).get("/network").json()
    names = {n["id"]: n["slug"] for n in network["nodes"] + network["rankings"]}
    edges = {(e["type"], names[e["source"]], names[e["target"]]) for e in network["edges"]}
    assert ("de-region", "mejor-fruta-ja", "region-ja") in edges
    assert ("hermano-en", "mejor-fruta-ja", "mejor-fruta") in edges
    assert ("hermano-en", "mejor-fruta-es", "mejor-fruta") in edges
    assert not any(t == "de-region" and s == "mejor-fruta" for t, s, _ in edges)


def test_info_tells_region_group_and_siblings(pool, store):
    with pool.connection() as conn:
        family(conn)
    api = TestClient(create_app(store))
    group = api.get("/rankings/frutas/mejor-fruta/info").json()
    assert group["region"] is None and group["group"] is None
    assert [(r["ranking"], r["region"], r["region_name"]) for r in group["regions"]] == [
        ("mejor-fruta-es", "region-es", "Español"), ("mejor-fruta-ja", "region-ja", "日本語")]
    assert group["dimensions"] == [], "las regiones no se cuelan entre las dimensiones"
    ja = api.get("/rankings/frutas/mejor-fruta-ja/info").json()
    assert (ja["region"], ja["region_name"], ja["group"]) == ("region-ja", "日本語", "mejor-fruta")
    assert [r["ranking"] for r in ja["regions"]] == ["mejor-fruta-es"]
    listed = {r["ranking"]: (r["region"], r["group"]) for r in api.get("/rankings").json()}
    assert listed["mejor-fruta-ja"] == ("region-ja", "mejor-fruta")
    assert listed["mejor-fruta"] == (None, None)
