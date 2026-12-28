"""La red: nodos, relaciones con historia y rankings anclados a ella."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app

from conftest import vote


def build(conn):
    for kind, slug in [("galaxy", "drivers"), ("category", "great-chariot-races"), ("category", "leyendas"),
                       ("candidate", "phaethon"), ("candidate", "diomedes"),
                       ("dimension", "speed"), ("dimension", "consistency")]:
        catalog.add_node(conn, kind, slug)
    catalog.link(conn, "belongs-to", "great-chariot-races", "drivers")
    # Un nodo puede colgar de varios padres: es una red, no un árbol.
    catalog.link(conn, "belongs-to", "phaethon", "great-chariot-races")
    catalog.link(conn, "belongs-to", "phaethon", "leyendas")
    catalog.link(conn, "belongs-to", "phaethon", "leyendas")  # repetir no duplica
    general = catalog.add_topic(conn, "mejor", "¿Quién es el mejor?", category="great-chariot-races")
    catalog.add_topic(conn, "fastest", "¿Quién es el más veloz?", category="great-chariot-races",
                      dimension="speed", main="mejor")
    catalog.add_candidate(conn, general, "phaethon", "2026-06-01T00:00:00Z")
    return general


def test_network_edges(pool, store):
    with pool.connection() as conn:
        build(conn)
        parents = conn.execute(
            "SELECT p.slug::text AS slug FROM edges e JOIN nodes c ON c.id = e.from_node "
            "JOIN nodes p ON p.id = e.to_node WHERE c.slug = 'phaethon' AND e.valid_to IS NULL ORDER BY 1"
        ).fetchall()
        assert [p["slug"] for p in parents] == ["great-chariot-races", "leyendas"]
    network = TestClient(create_app(store)).get("/network?v=2").json()
    names = {n["id"]: n["slug"] for n in network["nodes"] + network["topics"]}
    edges = {(e["type"], names[e["source"]], names[e["target"]]) for e in network["edges"]}
    assert edges == {
        ("belongs-to", "great-chariot-races", "drivers"),
        ("belongs-to", "phaethon", "great-chariot-races"),
        ("belongs-to", "phaethon", "leyendas"),
        ("competes-in", "phaethon", "mejor"),
        ("topic-of", "mejor", "great-chariot-races"),
        ("topic-of", "fastest", "great-chariot-races"),
        ("measures", "fastest", "speed"),
        ("dimension-of", "fastest", "mejor"),
    }


def test_search_counts_what_competes_inside(pool, store):
    """Defecto M2: una categoría o clase sin rankings propios decía "0 rankings"."""
    with pool.connection() as conn:
        for kind, slug in [("galaxy", "nature"), ("category", "flora"), ("class", "flowers"), ("class", "ferns"),
                           ("candidate", "rose"), ("candidate", "tulip")]:
            catalog.add_node(conn, kind, slug)
        catalog.link(conn, "belongs-to", "flora", "nature")
        catalog.link(conn, "belongs-to", "flowers", "flora")
        catalog.link(conn, "belongs-to", "ferns", "flora")
        for flower in ("rose", "tulip"):
            catalog.link(conn, "belongs-to", flower, "flowers")
        flower = catalog.add_topic(conn, "flower", "Best flower?", category="flora")
        color = catalog.add_topic(conn, "color", "Best color?", category="flora")
        old = catalog.add_topic(conn, "old", "An old one?", category="flora")
        for topic, slug in [(flower, "rose"), (flower, "tulip"), (color, "rose"), (old, "rose")]:
            catalog.add_candidate(conn, topic, slug, "2026-06-01T00:00:00Z")
        catalog.archive_topic(conn, old)

    def count(slug):
        return next(n["topics"] for n in store.search(slug)["nodes"] if n["slug"] == slug)

    # Sin repetir y sin el archivado; la comunidad sigue contando los suyos.
    assert {s: count(s) for s in ("nature", "flora", "flowers", "ferns")} == {
        "nature": 2, "flora": 2, "flowers": 2, "ferns": 0}
    # Una flor que deja la clase deja de sumar ahí.
    with pool.connection() as conn:
        catalog.unlink(conn, "belongs-to", "rose", "flowers")
    assert count("flowers") == 1


def test_relations_keep_their_history(pool):
    with pool.connection() as conn:
        build(conn)
        catalog.add_node(conn, "category", "campeones")
        catalog.link(conn, "belongs-to", "diomedes", "campeones", "2026-06-01T00:00:00Z")
        catalog.unlink(conn, "belongs-to", "diomedes", "campeones", "2026-09-01T00:00:00Z")
        catalog.link(conn, "belongs-to", "diomedes", "campeones", "2026-10-01T00:00:00Z")
        rows = conn.execute(
            "SELECT e.valid_to IS NULL AS current FROM edges e JOIN nodes c ON c.id = e.from_node "
            "JOIN nodes p ON p.id = e.to_node WHERE c.slug = 'diomedes' AND p.slug = 'campeones' "
            "ORDER BY e.valid_from"
        ).fetchall()
    assert [r["current"] for r in rows] == [False, True]


def test_no_cycles_in_hierarchies(pool):
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:
            build(conn)
            catalog.link(conn, "belongs-to", "drivers", "phaethon")  # phaethon > great-chariot-races > pilotos > phaethon
    with pool.connection() as conn:
        build(conn)
        # Las relaciones que no son jerarquía sí pueden ir en los dos sentidos.
        catalog.link(conn, "connected-to", "phaethon", "diomedes")
        catalog.link(conn, "connected-to", "diomedes", "phaethon")


def test_slugs_are_permanent_since_their_first_vote(pool, store):
    """Los nombres cortos del tema y del candidato quedan escritos en la cadena con cada voto."""
    phaethon, topic = ("UPDATE nodes SET slug = 'ayrton' WHERE slug = 'phaethon'",
                    "UPDATE topics SET slug = 'el-mejor' WHERE slug = 'mejor'")
    with pool.connection() as conn:
        build(conn)
        conn.execute(phaethon)  # sin votos todavía se pueden corregir
        conn.execute(topic)
        conn.execute("UPDATE nodes SET slug = 'phaethon' WHERE slug = 'ayrton'")
        conn.execute("UPDATE topics SET slug = 'mejor' WHERE slug = 'el-mejor'")
    store.record_vote(vote("A", "w1", "phaethon", "2026-06-02 12:00", topic="mejor"))
    for sql in (phaethon, topic):
        with pytest.raises(psycopg.errors.RestrictViolation):
            with pool.connection() as conn:
                conn.execute(sql)
    with pool.connection() as conn:
        # El nombre visible sí se puede corregir, y el nombre corto de lo que no va en un voto, también.
        conn.execute("UPDATE nodes SET name = 'Ayrton Phaethon' WHERE slug = 'phaethon'")
        conn.execute("UPDATE nodes SET slug = 'motorsport' WHERE slug = 'drivers'")


def test_a_topic_can_move_without_touching_a_vote(pool, store):
    """La nota no nombra la galaxia: un tema con votos puede mudarse y sus votos siguen contando."""
    with pool.connection() as conn:
        topic = build(conn)
        catalog.add_season(conn, topic, 1, "2026-06-01T00:00:00Z")
        for kind, slug in [("galaxy", "sports"), ("category", "racing")]:
            catalog.add_node(conn, kind, slug)
        catalog.link(conn, "belongs-to", "racing", "sports")
    store.record_vote(vote("A", "w1", "phaethon", "2026-06-02 12:00", topic="mejor"))
    with pool.connection() as conn:
        conn.execute("UPDATE topics t SET category_id = c.id FROM nodes c WHERE t.slug = 'mejor' AND c.slug = 'racing'")
    store.rebuild()
    assert [(r["candidate"], r["votes"]) for r in store.ranking("mejor")] == [("phaethon", 1)]
    verdict = store.vote_verdict("A")
    assert (verdict["accepted"], verdict["galaxy"], verdict["topic"]) == (True, "sports", "mejor")


def test_a_category_moves_to_another_galaxy_with_its_topics(pool, store):
    """La galaxia de un tema es la de su categoría: mudarla es cambiar un lazo, no los temas."""
    with pool.connection() as conn:
        topic = build(conn)
        catalog.add_season(conn, topic, 1, "2026-06-01T00:00:00Z")
        catalog.add_node(conn, "galaxy", "sports")
    store.record_vote(vote("A", "w1", "phaethon", "2026-06-02 12:00", topic="mejor"))
    quit_galaxy = ("UPDATE edges SET valid_to = now() + interval '1 second' WHERE valid_to IS NULL AND from_node = "
                   "(SELECT id FROM nodes WHERE slug = 'great-chariot-races') AND to_node = (SELECT id FROM nodes WHERE slug = 'drivers')")
    with pytest.raises(psycopg.errors.CheckViolation, match="ninguna galaxia"):
        with pool.connection() as conn:  # una categoría con temas no se queda sin galaxia
            conn.execute(quit_galaxy)
    with pool.connection() as conn:
        conn.execute(quit_galaxy)
        catalog.link(conn, "belongs-to", "great-chariot-races", "sports")
    assert store.topic_info("mejor")["galaxy"] == "sports"
    assert [(r["candidate"], r["votes"]) for r in store.ranking("mejor")] == [("phaethon", 1)]


def test_a_short_name_belongs_to_one_topic_in_the_whole_site(pool):
    with pool.connection() as conn:
        build(conn)
        for kind, slug in [("galaxy", "chess"), ("category", "openings")]:
            catalog.add_node(conn, kind, slug)
        catalog.link(conn, "belongs-to", "openings", "chess")
    with pytest.raises(ValueError, match="ya vive en otra galaxia"):
        with pool.connection() as conn:
            catalog.add_topic(conn, "mejor", "Which one?", category="openings")


def test_topics_hang_from_the_right_kind_of_node(pool):
    with pool.connection() as conn:
        build(conn)
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        with pool.connection() as conn:  # una dimensión tiene que ser un nodo "dimension"
            catalog.add_topic(conn, "raro", "Raro", category="great-chariot-races",
                              dimension="phaethon", main="mejor")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # un ranking hermano necesita decir qué dimensión mide
            conn.execute(
                "INSERT INTO topics (slug, title, category_id, main_topic_id) "
                "SELECT 'sin-dimension', 'x', category_id, id FROM topics WHERE slug = 'mejor'"
            )
    with pytest.raises(psycopg.errors.UniqueViolation):
        with pool.connection() as conn:  # un solo ranking por dimensión de un mismo general
            catalog.add_topic(conn, "mas-rapido", "Otro de velocidad", category="great-chariot-races",
                              dimension="speed", main="mejor")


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
    info = store.topic_info("greatest-of-all-time")
    assert [d["dimension"] for d in info["dimensions"]] == ["speed", "consistency"]
    sibling = store.topic_info("fastest")
    assert (sibling["main"], sibling["dimension"]) == ("greatest-of-all-time", "speed")
    assert len(store.topics()) == 7  # 6 de ejemplo y el ranking general de la portada
    # Las dimensiones son rankings hermanos: se votan igual, con el mismo memo.
    assert [r["candidate"] for r in store.ranking("fastest")] == [
        "phaethon", "pelops", "helios", "diomedes"]
