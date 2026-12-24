"""Todo tema cuelga de una categoría (migración 0034, decisión de Juan del 24 de diciembre de 2026)."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog, db, paradigma
from voteranking_indexer.api import create_app
from voteranking_indexer.forum import ForumError

from conftest import vote
from test_foro import ADMIN, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

GC, GR = paradigma.GENERAL_COMMUNITY, paradigma.GENERAL_RANKING
NOW = "2027-01-04 12:00"


def science(conn) -> None:
    """La galaxia Science con su categoría Astronomy, una clase, una cohorte y el Gran Ranking."""
    for kind, slug in [("comunidad", GC), ("comunidad", "science"), ("categoria", "astronomy"),
                       ("clase", "planets"), ("cohorte", "ancient-sights"), ("candidato", "saturn"), ("candidato", "sirius")]:
        catalog.add_node(conn, kind, slug)
    for child, parent in [("astronomy", "science"), ("planets", "astronomy"), ("ancient-sights", "astronomy"),
                          ("saturn", "planets"), ("sirius", "ancient-sights")]:
        catalog.link(conn, "pertenece-a", child, parent)
    catalog.add_ranking(conn, GC, GR, "Which category matters most to you?", status="voting")


def test_the_database_wants_a_category(pool):
    with pool.connection() as conn:
        science(conn)
    with pytest.raises(ValueError, match="necesita su categoría"):
        with pool.connection() as conn:
            catalog.add_ranking(conn, "science", "planet", "Which planet?")
    for wrong in ("science", "planets", "ancient-sights", "saturn"):
        with pytest.raises(psycopg.errors.CheckViolation, match="necesita una categoría"):
            with pool.connection() as conn:
                catalog.add_ranking(conn, "science", "planet", "Which planet?", anchor=wrong)
    with pool.connection() as conn:
        rid = catalog.add_ranking(conn, "science", "planet", "Which planet?", anchor="astronomy")
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:  # tampoco se puede descolgar después
            conn.execute("UPDATE topics SET category_id = NULL WHERE id = %s", (rid,))


def test_another_layer_can_hold_topics_later(pool):
    """La plataforma puede crecer: permitir otra capa es cambiar una fila."""
    with pool.connection() as conn:
        science(conn)
        catalog.link(conn, "pertenece-a", "planets", "science")
        conn.execute("UPDATE node_kinds SET holds_topics = true WHERE slug = 'clase'")
        assert catalog.add_ranking(conn, "science", "planet", "Which planet?", anchor="planets")


def test_the_grand_ranking_takes_only_categories(pool):
    with pool.connection() as conn:
        science(conn)
        grand = catalog.topic_id(conn, GC, GR)
        catalog.add_candidate(conn, grand, "astronomy", "2026-12-01T00:00:00Z")
    for wrong in ("science", "planets", "saturn"):
        with pytest.raises(psycopg.errors.CheckViolation, match="solo compiten categorías"):
            with pool.connection() as conn:
                catalog.add_candidate(conn, grand, wrong, "2026-12-01T00:00:00Z")


def test_an_old_database_keeps_what_it_had(pool):
    """Una base de antes puede tener un tema colgado de su galaxia: sigue ahí, y no entra al Gran Ranking."""
    with pool.connection() as conn:
        science(conn)
        conn.execute("SET CONSTRAINTS ALL IMMEDIATE")
        conn.execute("ALTER TABLE topics DISABLE TRIGGER topics_hang_from_a_category")
        conn.execute("INSERT INTO topics (slug, title, category_id, status) "
                     "SELECT 'old', 'An old one?', id, 'voting' FROM nodes WHERE slug = 'science'")
        conn.execute("ALTER TABLE topics ENABLE TRIGGER topics_hang_from_a_category")
        assert catalog.sync_general(conn) == 0
        conn.execute("UPDATE topics SET status = 'archived' WHERE slug = 'old'")
    db.migrate(pool)  # volver a pasar las migraciones no cambia nada


def test_the_map_hides_what_is_not_for_fans(pool, store):
    with pool.connection() as conn:
        science(conn)
        planet = catalog.add_ranking(conn, "science", "planet", "Which planet?", anchor="astronomy", status="voting")
        for slug in ("saturn", "sirius"):
            catalog.add_candidate(conn, planet, slug, "2026-12-01T00:00:00Z")
        catalog.sync_general(conn)
    api = TestClient(create_app(store))
    network = api.get("/network").json()
    # Ni la cohorte ni la comunidad del sitio, que no es una galaxia.
    assert {n["slug"] for n in network["nodes"]} == {"science", "astronomy", "planets", "saturn", "sirius"}
    names = {n["id"]: n["slug"] for n in network["nodes"] + network["rankings"]}
    assert all(e["source"] in names and e["target"] in names for e in network["edges"])
    assert ("compite-en", "astronomy", GR) in {
        (e["type"], names[e["source"]], names[e["target"]]) for e in network["edges"]}
    for hidden in ("ancient", "voteranking"):
        assert api.get("/search", params={"q": hidden}).json()["nodes"] == []


# ---- El formulario del equipo ----

def test_a_topic_enters_the_galaxy_of_its_category(pool, forum):  # noqa: F811
    t0 = at(NOW)
    admin = enter(forum, ADMIN, t0)
    with pool.connection() as conn:
        science(conn)
    cycle = forum.create_ranking(admin, "astronomy", "best-moon", "Which is the best moon?", now=t0)
    assert (cycle["ranking"]["community"], cycle["ranking"]["slug"]) == ("science", "best-moon")
    assert forum.log()[0]["details"]["category"] == "astronomy"
    with pytest.raises(ForumError) as twice:
        forum.create_ranking(admin, "astronomy", "best-moon", "Which is the best moon?", now=t0)
    assert code(twice) == "exists"
    for args, expected in [
        (("science",), "bad_category"), (("planets",), "bad_category"), (("Bad Slug",), "bad_slug"),
        (("oceans",), "galaxy_needed"),
    ]:
        with pytest.raises(ForumError) as bad:
            forum.create_ranking(admin, *args, "x", "Which one is it?", now=t0)
        assert code(bad) == expected
    for category, galaxy, expected in [
        ("astronomy", "nature", "other_galaxy"), ("oceans", "astronomy", "bad_galaxy"),
        ("oceans", GC, "bad_galaxy"), ("oceans", "oceans", "bad_galaxy"), ("oceans", "Bad Slug", "bad_slug"),
    ]:
        with pytest.raises(ForumError) as bad:
            forum.create_ranking(admin, category, "x", "Which one is it?", galaxy=galaxy, now=t0)
        assert code(bad) == expected


def test_a_new_category_is_born_inside_its_galaxy(pool, forum):  # noqa: F811
    t0 = at(NOW)
    admin = enter(forum, ADMIN, t0)
    with pool.connection() as conn:
        science(conn)
    forum.create_ranking(admin, "oceans", "deepest-sea", "Which sea is the deepest?", category_name="Oceans",
                         galaxy="science", now=t0)
    forum.create_ranking(admin, "tea", "best-tea", "Which tea is the best?", galaxy="drinks",
                         galaxy_name="Drinks and cups", now=t0)
    with pool.connection() as conn:
        rows = conn.execute(
            "SELECT c.name AS category, g.name AS galaxy FROM edges e JOIN nodes c ON c.id = e.from_node "
            "JOIN nodes g ON g.id = e.to_node WHERE c.slug IN ('oceans', 'tea') ORDER BY 1").fetchall()
    assert [(r["category"], r["galaxy"]) for r in rows] == [("Oceans", "Science"), ("Tea", "Drinks and cups")]


def test_the_open_mission_does_not_count_the_grand_ranking(pool, store, forum):  # noqa: F811
    from voteranking_indexer.missions import Missions

    with pool.connection() as conn:
        science(conn)
        planet = catalog.add_ranking(conn, "science", "planet", "Which planet?", anchor="astronomy", status="voting")
        catalog.add_season(conn, planet, 1, "2026-06-01T00:00:00Z")
        catalog.add_candidate(conn, planet, "saturn", "2026-06-01T00:00:00Z")
        grand = catalog.topic_id(conn, GC, GR)
        catalog.add_season(conn, grand, 1, "2026-06-01T00:00:00Z")
        catalog.sync_general(conn)
    store.record_vote(vote("A", ADMIN, "saturn", "2026-06-02 12:00", community="science", ranking="planet"))
    store.record_vote(vote("B", ADMIN, "astronomy", "2026-06-02 13:00", community=GC, ranking=GR))
    missions = Missions(pool, "xrpl-testnet")
    with pool.connection() as conn:
        found = missions._read_votes(conn, ADMIN, at("2026-06-03 00:00"))
        steps = missions._steps(conn, 0, found, at("2026-06-03 00:00"))
    assert len(steps["arrive"]) == 2 and len(steps["open"]) == 1
