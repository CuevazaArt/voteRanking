"""La red: nodos, relaciones con historia y rankings anclados a ella."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app

from conftest import vote


def build(conn):
    for kind, slug in [("comunidad", "drivers"), ("categoria", "formula-1"), ("categoria", "leyendas"),
                       ("candidato", "senna"), ("candidato", "fangio"),
                       ("dimension", "speed"), ("dimension", "consistency")]:
        catalog.add_node(conn, kind, slug)
    catalog.link(conn, "pertenece-a", "formula-1", "drivers")
    # Un nodo puede colgar de varios padres: es una red, no un árbol.
    catalog.link(conn, "pertenece-a", "senna", "formula-1")
    catalog.link(conn, "pertenece-a", "senna", "leyendas")
    catalog.link(conn, "pertenece-a", "senna", "leyendas")  # repetir no duplica
    general = catalog.add_ranking(conn, "drivers", "mejor", "¿Quién es el mejor?", anchor="formula-1")
    catalog.add_ranking(conn, "drivers", "fastest", "¿Quién es el más veloz?", anchor="formula-1",
                        dimension="speed", general="mejor")
    catalog.add_candidate(conn, general, "senna", "2026-06-01T00:00:00Z")
    return general


def test_network_edges(pool, store):
    with pool.connection() as conn:
        build(conn)
        parents = conn.execute(
            "SELECT p.slug::text AS slug FROM edges e JOIN nodes c ON c.id = e.from_node "
            "JOIN nodes p ON p.id = e.to_node WHERE c.slug = 'senna' AND e.valid_to IS NULL ORDER BY 1"
        ).fetchall()
        assert [p["slug"] for p in parents] == ["formula-1", "leyendas"]
    network = TestClient(create_app(store)).get("/network").json()
    names = {n["id"]: n["slug"] for n in network["nodes"] + network["rankings"]}
    edges = {(e["type"], names[e["source"]], names[e["target"]]) for e in network["edges"]}
    assert edges == {
        ("pertenece-a", "formula-1", "drivers"),
        ("pertenece-a", "senna", "formula-1"),
        ("pertenece-a", "senna", "leyendas"),
        ("compite-en", "senna", "mejor"),
        ("se-ancla-en", "mejor", "formula-1"),
        ("se-ancla-en", "fastest", "formula-1"),
        ("mide", "fastest", "speed"),
        ("dimension-de", "fastest", "mejor"),
    }


def test_search_counts_what_competes_inside(pool, store):
    """Defecto M2: una categoría o clase sin rankings propios decía "0 rankings"."""
    with pool.connection() as conn:
        for kind, slug in [("comunidad", "nature"), ("categoria", "flora"), ("clase", "flowers"), ("clase", "ferns"),
                           ("candidato", "rose"), ("candidato", "tulip")]:
            catalog.add_node(conn, kind, slug)
        catalog.link(conn, "pertenece-a", "flora", "nature")
        catalog.link(conn, "pertenece-a", "flowers", "flora")
        catalog.link(conn, "pertenece-a", "ferns", "flora")
        for flower in ("rose", "tulip"):
            catalog.link(conn, "pertenece-a", flower, "flowers")
        flower = catalog.add_ranking(conn, "nature", "flower", "Best flower?", anchor="flora")
        color = catalog.add_ranking(conn, "nature", "color", "Best color?", anchor="flora")
        old = catalog.add_ranking(conn, "nature", "old", "An old one?", anchor="flora")
        for ranking, slug in [(flower, "rose"), (flower, "tulip"), (color, "rose"), (old, "rose")]:
            catalog.add_candidate(conn, ranking, slug, "2026-06-01T00:00:00Z")
        catalog.archive_ranking(conn, old)

    def count(slug):
        return next(n["rankings"] for n in store.search(slug)["nodes"] if n["slug"] == slug)

    # Sin repetir y sin el archivado; la comunidad sigue contando los suyos.
    assert {s: count(s) for s in ("nature", "flora", "flowers", "ferns")} == {
        "nature": 2, "flora": 2, "flowers": 2, "ferns": 0}
    # Una flor que deja la clase deja de sumar ahí.
    with pool.connection() as conn:
        catalog.unlink(conn, "pertenece-a", "rose", "flowers")
    assert count("flowers") == 1


def test_relations_keep_their_history(pool):
    with pool.connection() as conn:
        build(conn)
        catalog.add_node(conn, "categoria", "campeones")
        catalog.link(conn, "pertenece-a", "fangio", "campeones", "2026-06-01T00:00:00Z")
        catalog.unlink(conn, "pertenece-a", "fangio", "campeones", "2026-09-01T00:00:00Z")
        catalog.link(conn, "pertenece-a", "fangio", "campeones", "2026-10-01T00:00:00Z")
        rows = conn.execute(
            "SELECT e.valid_to IS NULL AS current FROM edges e JOIN nodes c ON c.id = e.from_node "
            "JOIN nodes p ON p.id = e.to_node WHERE c.slug = 'fangio' AND p.slug = 'campeones' "
            "ORDER BY e.valid_from"
        ).fetchall()
    assert [r["current"] for r in rows] == [False, True]


def test_no_cycles_in_hierarchies(pool):
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:
            build(conn)
            catalog.link(conn, "pertenece-a", "drivers", "senna")  # senna > formula-1 > pilotos > senna
    with pool.connection() as conn:
        build(conn)
        # Las relaciones que no son jerarquía sí pueden ir en los dos sentidos.
        catalog.link(conn, "relacionado-con", "senna", "fangio")
        catalog.link(conn, "relacionado-con", "fangio", "senna")


def test_slugs_are_permanent_since_their_first_vote(pool, store):
    """Los nombres cortos del tema y del candidato quedan escritos en la cadena con cada voto."""
    senna, topic = ("UPDATE nodes SET slug = 'ayrton' WHERE slug = 'senna'",
                    "UPDATE topics SET slug = 'el-mejor' WHERE slug = 'mejor'")
    with pool.connection() as conn:
        build(conn)
        conn.execute(senna)  # sin votos todavía se pueden corregir
        conn.execute(topic)
        conn.execute("UPDATE nodes SET slug = 'senna' WHERE slug = 'ayrton'")
        conn.execute("UPDATE topics SET slug = 'mejor' WHERE slug = 'el-mejor'")
    store.record_vote(vote("A", "w1", "senna", "2026-06-02 12:00", ranking="mejor"))
    for sql in (senna, topic):
        with pytest.raises(psycopg.errors.RestrictViolation):
            with pool.connection() as conn:
                conn.execute(sql)
    with pool.connection() as conn:
        # El nombre visible sí se puede corregir, y el nombre corto de lo que no va en un voto, también.
        conn.execute("UPDATE nodes SET name = 'Ayrton Senna' WHERE slug = 'senna'")
        conn.execute("UPDATE nodes SET slug = 'motorsport' WHERE slug = 'drivers'")


def test_a_topic_can_move_without_touching_a_vote(pool, store):
    """La nota no nombra la galaxia: un tema con votos puede mudarse y sus votos siguen contando."""
    with pool.connection() as conn:
        topic = build(conn)
        catalog.add_season(conn, topic, 1, "2026-06-01T00:00:00Z")
        for kind, slug in [("comunidad", "sports"), ("categoria", "racing")]:
            catalog.add_node(conn, kind, slug)
        catalog.link(conn, "pertenece-a", "racing", "sports")
    store.record_vote(vote("A", "w1", "senna", "2026-06-02 12:00", ranking="mejor"))
    with pool.connection() as conn:
        conn.execute("UPDATE topics t SET category_id = c.id FROM nodes c WHERE t.slug = 'mejor' AND c.slug = 'racing'")
    store.rebuild()
    assert [(r["candidate"], r["votes"]) for r in store.ranking("sports", "mejor")] == [("senna", 1)]
    verdict = store.vote_verdict("A")
    assert (verdict["accepted"], verdict["community"], verdict["ranking"]) == (True, "sports", "mejor")


def test_a_category_moves_to_another_galaxy_with_its_topics(pool, store):
    """La galaxia de un tema es la de su categoría: mudarla es cambiar un lazo, no los temas."""
    with pool.connection() as conn:
        topic = build(conn)
        catalog.add_season(conn, topic, 1, "2026-06-01T00:00:00Z")
        catalog.add_node(conn, "comunidad", "sports")
    store.record_vote(vote("A", "w1", "senna", "2026-06-02 12:00", ranking="mejor"))
    quit_galaxy = ("UPDATE edges SET valid_to = now() + interval '1 second' WHERE valid_to IS NULL AND from_node = "
                   "(SELECT id FROM nodes WHERE slug = 'formula-1') AND to_node = (SELECT id FROM nodes WHERE slug = 'drivers')")
    with pytest.raises(psycopg.errors.CheckViolation, match="ninguna galaxia"):
        with pool.connection() as conn:  # una categoría con temas no se queda sin galaxia
            conn.execute(quit_galaxy)
    with pool.connection() as conn:
        conn.execute(quit_galaxy)
        catalog.link(conn, "pertenece-a", "formula-1", "sports")
    assert store.ranking("drivers", "mejor") is None
    assert [(r["candidate"], r["votes"]) for r in store.ranking("sports", "mejor")] == [("senna", 1)]


def test_a_short_name_belongs_to_one_topic_in_the_whole_site(pool):
    with pool.connection() as conn:
        build(conn)
        for kind, slug in [("comunidad", "chess"), ("categoria", "openings")]:
            catalog.add_node(conn, kind, slug)
    with pytest.raises(ValueError, match="en otra galaxia"):
        with pool.connection() as conn:
            catalog.add_ranking(conn, "chess", "mejor", "Which one?", anchor="openings")


def test_rankings_hang_from_the_right_kind_of_node(pool):
    with pool.connection() as conn:
        build(conn)
    with pytest.raises(ValueError, match="otra galaxia"):
        with pool.connection() as conn:  # la galaxia es la de su categoría, no otro nodo
            catalog.add_ranking(conn, "formula-1", "otro", "Otro", anchor="formula-1")
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        with pool.connection() as conn:  # una dimensión tiene que ser un nodo "dimension"
            catalog.add_ranking(conn, "drivers", "raro", "Raro", anchor="formula-1",
                                dimension="senna", general="mejor")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # un ranking hermano necesita decir qué dimensión mide
            conn.execute(
                "INSERT INTO topics (slug, title, category_id, main_topic_id) "
                "SELECT 'sin-dimension', 'x', category_id, id FROM topics WHERE slug = 'mejor'"
            )
    with pytest.raises(psycopg.errors.UniqueViolation):
        with pool.connection() as conn:  # un solo ranking por dimensión de un mismo general
            catalog.add_ranking(conn, "drivers", "mas-rapido", "Otro de velocidad", anchor="formula-1",
                                dimension="speed", general="mejor")


def test_example_catalog(pool, store):
    """El catálogo de ejemplo carga, y cargarlo dos veces no duplica nada."""
    with pool.connection() as conn:
        catalog.load(conn, catalog.example())
        first = conn.execute("SELECT (SELECT count(*) FROM nodes) AS nodes, (SELECT count(*) FROM edges) "
                             "AS edges, (SELECT count(*) FROM topic_candidates) AS members").fetchone()
        catalog.load(conn, catalog.example())
        again = conn.execute("SELECT (SELECT count(*) FROM nodes) AS nodes, (SELECT count(*) FROM edges) "
                             "AS edges, (SELECT count(*) FROM topic_candidates) AS members").fetchone()
    assert first == again and first["members"] == 29
    info = store.ranking_info("drivers", "greatest-of-all-time")
    assert [d["dimension"] for d in info["dimensions"]] == ["speed", "consistency"]
    sibling = store.ranking_info("drivers", "fastest")
    assert (sibling["general"], sibling["dimension"]) == ("greatest-of-all-time", "speed")
    assert len(store.rankings()) == 7  # 6 de ejemplo y el ranking general de la portada
    # Las dimensiones son rankings hermanos: se votan igual, con el mismo memo.
    assert [r["candidate"] for r in store.ranking("drivers", "fastest")] == [
        "senna", "schumacher", "hamilton", "fangio"]
