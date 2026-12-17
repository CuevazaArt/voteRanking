"""Rankings hermanos por región y el ranking que los agrupa (migración 0011)."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app

from conftest import table, ts, verdicts, vote


def family(conn):
    """fruits/mejor-fruta agrupa a sus hermanos de Japón y de habla hispana."""
    for kind, slug in [("comunidad", "fruits"), ("candidato", "mango"), ("candidato", "strawberry"),
                       ("dimension", "dulzura")]:
        catalog.add_node(conn, kind, slug)
    group = catalog.add_ranking(conn, "fruits", "mejor-fruta", "¿Cuál es la mejor fruta?",
                                status="voting")
    siblings = {}
    for region in ("region-ja", "region-es"):
        lang = region.removeprefix("region-")
        siblings[lang] = catalog.add_ranking(
            conn, "fruits", f"mejor-fruta-{lang}", f"¿Cuál es la mejor fruta? ({lang})",
            status="voting", region=region, group="mejor-fruta")
        catalog.add_season(conn, siblings[lang], 1, "2026-06-01T00:00:00Z")
        for c in ("mango", "strawberry"):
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
            catalog.add_ranking(conn, "fruits", "mejor-fruta-fr", "x", region="region-fr", group="mejor-fruta")
    with pytest.raises(ValueError):
        with pool.connection() as conn:  # un nodo que no es región no sirve de región
            catalog.add_ranking(conn, "fruits", "mejor-fruta-x", "x", region="mango", group="mejor-fruta")


def test_shape_of_a_family(pool):
    with pool.connection() as conn:
        family(conn)
    with pytest.raises(psycopg.errors.UniqueViolation):
        with pool.connection() as conn:  # un solo hermano por región en cada grupo
            catalog.add_ranking(conn, "fruits", "otra-fruta-ja", "x", region="region-ja", group="mejor-fruta")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # un hermano siempre dice de qué región es
            conn.execute(
                "INSERT INTO rankings (community_id, slug, title, anchor_node_id, group_ranking_id) "
                "SELECT community_id, 'sin-region', 'x', anchor_node_id, id FROM rankings WHERE slug = 'mejor-fruta'"
            )
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # no hay grupos de grupos
            catalog.add_ranking(conn, "fruits", "nieta-ko", "x", region="region-ko", group="mejor-fruta-ja")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # regiones y dimensiones no se mezclan
            catalog.add_ranking(conn, "fruits", "dulce-ko", "x", region="region-ko",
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
        catalog.add_ranking(conn, "fruits", "fruta-de-temporada-ko", "x", region="region-ko")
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
        vote("t1", "ana", "mango", "2026-06-02 10:00", community="fruits", ranking="mejor-fruta-ja"),
        vote("t2", "ana", "strawberry", "2026-06-02 11:00", community="fruits", ranking="mejor-fruta-es"),
    ], None)
    v = verdicts(pool)
    assert v["t1"][0] and v["t2"][0], "cada región tiene su propio voto gratis"
    assert table(store, "fruits", "mejor-fruta-ja") == [("mango", 1), ("strawberry", 0)]
    assert table(store, "fruits", "mejor-fruta-es") == [("strawberry", 1), ("mango", 0)]


def test_catalog_file_loads_a_family(pool):
    with pool.connection() as conn:
        for kind, slug in [("comunidad", "fruits")]:
            catalog.add_node(conn, kind, slug)
        catalog.load(conn, {"rankings": [
            {"community": "fruits", "slug": "mejor-fruta", "title": "¿Cuál es la mejor fruta?"},
            {"community": "fruits", "slug": "mejor-fruta-pt", "title": "Qual é a melhor fruta?",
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
    group = api.get("/rankings/fruits/mejor-fruta/info").json()
    assert group["region"] is None and group["group"] is None
    assert [(r["ranking"], r["region"], r["region_name"]) for r in group["regions"]] == [
        ("mejor-fruta-es", "region-es", "Español"), ("mejor-fruta-ja", "region-ja", "日本語")]
    assert group["dimensions"] == [], "las regiones no se cuelan entre las dimensiones"
    ja = api.get("/rankings/fruits/mejor-fruta-ja/info").json()
    assert (ja["region"], ja["region_name"], ja["group"]) == ("region-ja", "日本語", "mejor-fruta")
    assert [r["ranking"] for r in ja["regions"]] == ["mejor-fruta-es"]
    listed = {r["ranking"]: (r["region"], r["group"]) for r in api.get("/rankings").json()}
    assert listed["mejor-fruta-ja"] == ("region-ja", "mejor-fruta")
    assert listed["mejor-fruta"] == (None, None)


# ---- El ranking que agrupa: suma de sus hermanos (decisiones del 16 de diciembre de 2026) ----

from voteranking_indexer import engine, postulado  # noqa: E402


def votes_in_both_regions(store):
    """Ana vota mango en las dos regiones; Beto vota fresa (gratis y pagado) en
    la de habla hispana y mango en Japón."""
    store.ingest("xrpl-testnet", [
        vote("t1", "beto", "strawberry", "2026-06-02 09:00", community="fruits", ranking="mejor-fruta-es"),
        vote("t2", "ana", "mango", "2026-06-02 10:00", community="fruits", ranking="mejor-fruta-ja"),
        vote("t3", "ana", "mango", "2026-06-02 11:00", community="fruits", ranking="mejor-fruta-es"),
        vote("t4", "beto", "strawberry", "2026-06-02 12:00", 1000, community="fruits", ranking="mejor-fruta-es"),
        vote("t5", "beto", "mango", "2026-06-02 14:00", community="fruits", ranking="mejor-fruta-ja"),
    ], None)


def test_the_group_sums_its_siblings_vote_by_vote(pool, store):
    with pool.connection() as conn:
        family(conn)
    assert table(store, "fruits", "mejor-fruta") == [("mango", 0), ("strawberry", 0)], "sin votos, todos en 0"
    votes_in_both_regions(store)
    assert all(ok for ok, _, _ in verdicts(pool).values())
    # Un voto gratis por región (ana tiene dos) y todos suman en el que agrupa.
    assert table(store, "fruits", "mejor-fruta-ja") == [("mango", 2), ("strawberry", 0)]
    assert table(store, "fruits", "mejor-fruta-es") == [("strawberry", 2), ("mango", 1)]
    rows = store.ranking("fruits", "mejor-fruta")
    assert [(r["position"], r["candidate"], r["votes"], r["free_votes"], r["paid_votes"]) for r in rows] == [
        (1, "mango", 3, 3, 0), (2, "strawberry", 2, 1, 1)]
    # De qué región viene cada voto, y los fans se cuentan una sola vez.
    assert rows[0]["regions"] == [
        {"region": "region-es", "ranking": "mejor-fruta-es", "votes": 1},
        {"region": "region-ja", "ranking": "mejor-fruta-ja", "votes": 2}]
    assert [r["fans"] for r in rows] == [2, 1]
    assert rows[0]["first_vote"] == ts("2026-06-02 10:00")
    assert [(r["rank"], r["tied"]) for r in rows] == [(1, False), (2, False)]
    # De siempre: lo mismo mientras solo hay una temporada.
    alltime = store.ranking("fruits", "mejor-fruta", view="alltime")
    assert [(r["position"], r["candidate"], r["votes"], r["fans"]) for r in alltime] == [
        (1, "mango", 3, 2), (2, "strawberry", 2, 1)]
    assert alltime[1]["regions"] == [
        {"region": "region-es", "ranking": "mejor-fruta-es", "votes": 2},
        {"region": "region-ja", "ranking": "mejor-fruta-ja", "votes": 0}]


def test_a_candidate_of_one_region_shows_once_in_the_group(pool, store):
    """Las listas de cada región pueden ser distintas: el que agrupa las une."""
    with pool.connection() as conn:
        _, siblings = family(conn)
        catalog.add_node(conn, "candidato", "yuzu")
        catalog.add_candidate(conn, siblings["ja"], "yuzu", "2026-05-01T00:00:00Z")
    store.ingest("xrpl-testnet", [
        vote("t1", "ana", "yuzu", "2026-06-02 10:00", community="fruits", ranking="mejor-fruta-ja"),
        vote("t2", "beto", "strawberry", "2026-06-02 11:00", community="fruits", ranking="mejor-fruta-es"),
    ], None)
    rows = store.ranking("fruits", "mejor-fruta")
    # Empate a un voto: va primero quien recibió antes su primer voto.
    assert [(r["candidate"], r["votes"], r["rank"], r["tied"]) for r in rows] == [
        ("yuzu", 1, 1, True), ("strawberry", 1, 1, True), ("mango", 0, 3, False)]
    assert rows[0]["regions"] == [{"region": "region-ja", "ranking": "mejor-fruta-ja", "votes": 1}]


def test_the_group_takes_no_votes_of_its_own(pool, store):
    with pool.connection() as conn:
        family(conn)
    store.ingest("xrpl-testnet", [
        vote("t1", "ana", "mango", "2026-06-02 10:00", community="fruits", ranking="mejor-fruta"),
        vote("t2", "ana", "mango", "2026-06-02 11:00", community="fruits", ranking="mejor-fruta-ja"),
    ], None)
    assert verdicts(pool)["t1"] == (False, engine.GROUP_RANKING, None)
    assert verdicts(pool)["t2"][0], "el pago rechazado no gastó el voto gratis de la región"
    assert table(store, "fruits", "mejor-fruta") == [("mango", 1), ("strawberry", 0)]
    before = (verdicts(pool), store.ranking("fruits", "mejor-fruta"))
    store.rebuild()  # reconstruir desde la bitácora da lo mismo
    assert (verdicts(pool), store.ranking("fruits", "mejor-fruta")) == before
    api = TestClient(create_app(store))
    assert api.get("/votes/xrpl-testnet/t1").json()["reason"] == engine.GROUP_RANKING
    status = api.get("/rankings/fruits/mejor-fruta/wallet/ana")
    assert status.status_code == 200 and status.json()["season"] is None


def test_the_group_has_no_seasons_and_old_rankings_do_not_become_groups(pool):
    with pool.connection() as conn:
        group, _ = family(conn)
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # el que agrupa no abre temporadas
            catalog.add_season(conn, group, 1, "2026-06-01T00:00:00Z")
    with pool.connection() as conn:  # un ranking de los de siempre, con su temporada
        old = catalog.add_ranking(conn, "fruits", "fruta-del-ano", "x", status="voting")
        catalog.add_season(conn, old, 1, "2026-06-01T00:00:00Z")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # no se convierte en el que agrupa: la familia se crea nueva
            catalog.add_ranking(conn, "fruits", "fruta-del-ano-ko", "x", region="region-ko", group="fruta-del-ano")


def test_an_archived_sibling_leaves_today_but_stays_in_history(pool, store):
    with pool.connection() as conn:
        _, siblings = family(conn)
    votes_in_both_regions(store)
    with pool.connection() as conn:
        catalog.archive_ranking(conn, siblings["ja"], at="2026-06-03T00:00:00Z")
    assert table(store, "fruits", "mejor-fruta") == [("strawberry", 2), ("mango", 1)]
    assert table(store, "fruits", "mejor-fruta", view="alltime") == [("mango", 3), ("strawberry", 2)]
    info = store.ranking_info("fruits", "mejor-fruta")
    assert [r["ranking"] for r in info["regions"]] == ["mejor-fruta-es"]
    assert info["is_group"], "sigue siendo el que agrupa aunque le quede un hermano"


def test_lists_know_the_group_and_its_sum(pool, store):
    with pool.connection() as conn:
        family(conn)
    votes_in_both_regions(store)
    api = TestClient(create_app(store))
    info = api.get("/rankings/fruits/mejor-fruta/info").json()
    assert info["is_group"] and info["seasons"] == []
    assert not api.get("/rankings/fruits/mejor-fruta-ja/info").json()["is_group"]
    listed = {r["ranking"]: r for r in api.get("/rankings").json()}
    assert (listed["mejor-fruta"]["is_group"], listed["mejor-fruta"]["votes"],
            listed["mejor-fruta"]["alltime_votes"]) == (True, 5, 5)
    assert (listed["mejor-fruta-es"]["is_group"], listed["mejor-fruta-es"]["votes"]) == (False, 3)
    assert listed["mejor-fruta-ja"]["votes"] == 2
    # El buscador dice de qué región es cada hermano, y encuentra por el nombre de la región.
    found = {r["ranking"]: r for r in api.get("/search", params={"q": "mejor fruta"}).json()["rankings"]}
    assert (found["mejor-fruta-ja"]["region"], found["mejor-fruta-ja"]["region_name"],
            found["mejor-fruta-ja"]["group"]) == ("region-ja", "日本語", "mejor-fruta")
    assert found["mejor-fruta"]["is_group"] and found["mejor-fruta"]["region"] is None
    assert [r["ranking"] for r in api.get("/search", params={"q": "español"}).json()["rankings"]] == [
        "mejor-fruta-es"]
    # En tendencia salen los hermanos, donde se vota; el que agrupa no.
    trending = [r["ranking"] for r in store.trends(days=36500)["rankings"]]
    assert "mejor-fruta" not in trending and {"mejor-fruta-es", "mejor-fruta-ja"} <= set(trending)
    # La historia y el radar del que agrupa responden, sin temporadas propias.
    assert api.get("/rankings/fruits/mejor-fruta/history").json() == {"season": None, "changes": []}
    assert api.get("/rankings/fruits/mejor-fruta/radar").status_code == 200


def test_catalog_check_knows_regional_families():
    base = {
        "nodes": [{"kind": "comunidad", "slug": "fruits", "name": "Frutas"},
                  {"kind": "candidato", "slug": "mango", "name": "Mango"},
                  {"kind": "candidato", "slug": "strawberry", "name": "Fresa"},
                  {"kind": "dimension", "slug": "dulzura", "name": "Dulzura"}],
        "rankings": [
            {"community": "fruits", "slug": "mejor-fruta", "title": "¿Cuál es la mejor fruta?"},
            {"community": "fruits", "slug": "mejor-fruta-es", "title": "¿Cuál es la mejor fruta?",
             "region": "region-es", "group": "mejor-fruta", "candidates": ["mango", "strawberry"]},
            {"community": "fruits", "slug": "mejor-fruta-ja", "title": "いちばんの果物は?",
             "region": "region-ja", "group": "mejor-fruta", "candidates": ["mango", "strawberry"]},
        ],
    }
    assert postulado.check(base) == [], "el que agrupa no necesita candidatos"

    def con(cambio):
        import copy
        data = copy.deepcopy(base)
        cambio(data)
        return " | ".join(postulado.check(data))

    assert "no lleva candidatos" in con(lambda d: d["rankings"][0].update(candidates=["mango", "strawberry"]))
    assert "no lleva candidatos" in con(lambda d: d["rankings"][0].update(season_plan={}))
    assert "no existe la región" in con(lambda d: d["rankings"][1].update(region="region-fr"))
    assert "dice de qué región" in con(lambda d: d["rankings"][1].pop("region"))
    assert "ya tiene un hermano de esa región" in con(lambda d: d["rankings"][2].update(region="region-es"))
    assert "no existe el ranking que lo agrupa" in con(lambda d: d["rankings"][1].update(group="otra"))
    assert "va antes que él" in con(lambda d: d["rankings"].append(d["rankings"].pop(0)))
    assert "no se mezclan" in con(lambda d: d["rankings"][1].update(dimension="dulzura", general="mejor-fruta"))
    assert "no tiene región ni es hermano" in con(lambda d: d["rankings"][0].update(region="region-en"))
    # Una región sin grupo sigue siendo válida.
    assert con(lambda d: d["rankings"].append(
        {"community": "fruits", "slug": "fruta-de-temporada-ko", "title": "x", "region": "region-ko",
         "candidates": ["mango", "strawberry"]})) == ""
