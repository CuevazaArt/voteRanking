"""La portada: el ranking general de temas y el puntaje de tendencia."""

import time
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog, paradigma
from voteranking_indexer.api import create_app

from conftest import DAY, HOUR, add_topic, cat, load, vote

GC, GR = paradigma.SITE_GALAXY, paradigma.GRAND_RANKING


def general_vote(tx, wallet, topic, at, **kwargs):
    return vote(tx, wallet, topic, at, galaxy=GC, topic=GR, **kwargs)


@pytest.fixture
def portada(pool):
    """Tres temas (magos, kaiju, pilotos), una dimensión que no es tema y el
    ranking general, todos con una temporada que corre hoy."""
    start = (datetime.now(timezone.utc) - timedelta(days=30)).replace(microsecond=0)
    season = [{"number": 1, "starts_at": start.isoformat()}]
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": s, "name": s.capitalize()}
                      for s in (GC, "wizards", "kaiju", "drivers")]
                     + [{"kind": "dimension", "slug": "speed"}]
                     + [{"kind": "candidate", "slug": s, "name": s.capitalize()} for s in
                        ("merlin", "faust", "grendel", "nidhogg", "phaethon", "diomedes")],
            "topics": [
                {"galaxy": GC, "slug": GR, "title": "¿Qué tema te importa más?",
                 "members_from": "categories", "seasons": season},
                {"galaxy": "wizards", "slug": "most-powerful", "title": "¿Qué mago es el más poderoso?",
                 "seasons": season, "candidates": ["merlin", "faust"]},
                {"galaxy": "kaiju", "slug": "most-fearsome", "title": "¿Qué kaiju es el más temible?",
                 "seasons": season, "candidates": ["grendel", "nidhogg"]},
                {"galaxy": "drivers", "slug": "mejor", "title": "¿Quién es el mejor piloto?",
                 "seasons": season, "candidates": ["phaethon", "diomedes"]},
                {"galaxy": "drivers", "slug": "fastest", "title": "¿Quién es el más veloz?",
                 "dimension": "speed", "main": "mejor", "seasons": season,
                 "candidates": ["phaethon", "diomedes"]},
            ],
        })
    return int(time.time())


def test_topics_are_the_general_topics(store, portada, pool):
    # Las dimensiones no son temas, y el ranking general no se cuenta a sí mismo.
    assert sorted(r["candidate"] for r in store.ranking(GR)) == [cat("drivers"), cat("kaiju"), cat("wizards")]
    # Un ranking nuevo entra como tema al volver a sincronizar, desde abajo.
    with pool.connection() as conn:
        catalog.add_node(conn, "galaxy", "dragones", "Dragones")
        add_topic(conn, "dragones", "mas-sabio", "¿Qué dragón es el más sabio?")
        rid = catalog.topic_id(conn, GR)
        assert catalog.sync_categories(conn, rid) == 1
        assert catalog.sync_categories(conn, rid) == 0  # repetir no duplica
        joined = {r["slug"]: r["joined_at"] for r in conn.execute(
            "SELECT n.slug::text AS slug, rc.joined_at FROM topic_candidates rc "
            "JOIN nodes n ON n.id = rc.node_id WHERE rc.topic_id = %s", (rid,)).fetchall()}
    assert joined[cat("dragones")] > joined[cat("wizards")]
    assert store.ranking(GR)[-1]["candidate"] == cat("dragones")


def test_home(store, portada):
    now = portada
    # Magos: Faust va primero. Pilotos: la dimensión tiene más votos que el
    # general, pero el tema muestra su ranking general.
    store.record_vote(vote("M1", "w1", "faust", now - 3 * DAY))
    store.record_vote(vote("P1", "w1", "phaethon", now - 3 * DAY, galaxy="drivers", topic="mejor"))
    for i in range(3):
        store.record_vote(vote(f"V{i}", f"v{i}", "diomedes", now - 3 * DAY, galaxy="drivers",
                               topic="fastest"))
    # El ranking general: dos fans por magos, uno por pilotos, ninguno por kaiju.
    store.record_vote(general_vote("G1", "w1", cat("wizards"), now - 2 * DAY))
    store.record_vote(general_vote("G2", "w2", cat("wizards"), now - 5 * 60))
    store.record_vote(general_vote("G3", "w3", cat("drivers"), now - 20 * 60))

    home = TestClient(create_app(store)).get("/home?v=2").json()
    assert (home["topic"], home["season"], home["total_votes"]) == (GR, 1, 3)
    assert [(r["candidate"], r["votes"]) for r in home["rows"]] == [(cat("wizards"), 2), (cat("drivers"), 1), (cat("kaiju"), 0)]
    magos, pilotos, kaiju = (r["category"] for r in home["rows"])
    assert (magos["topic"], magos["leader"]) == (
        "most-powerful", {"candidate": "faust", "name": "Faust", "votes": 1})
    assert (pilotos["topic"], pilotos["topics"], pilotos["leader"]["candidate"]) == ("mejor", 2, "phaethon")
    assert (kaiju["topic"], kaiju["leader"]) == ("most-fearsome", None)
    # El pulso: solo el voto de hace 5 minutos cae en los últimos 10.
    assert home["votes_last_10m"] == 1
    assert home["last_vote"] == now - 5 * 60
    assert home["site_last_vote"] == now - 5 * 60


def test_the_archive_counts_the_running_season_like_the_home_page(store, portada, pool):
    """Un mismo conteo en todo el sitio (28 de diciembre de 2026): la temporada que corre cuenta
    los temas abiertos sin el Gran Ranking, con sus dimensiones, y los votos gratis que hoy
    cuentan en ellos. El Gran Ranking se dice aparte. Antes el histórico contaba 5 temas y 4
    votos donde la portada y la galaxia mostraban 4 temas."""
    from voteranking_indexer.pasadas import past_votes

    now = portada
    with pool.connection() as conn:
        conn.execute("UPDATE seasons SET ends_at = now() + interval '40 days'")
    store.record_vote(vote("A1", "w1", "merlin", now - HOUR))
    store.record_vote(vote("A2", "w2", "phaethon", now - HOUR, galaxy="drivers", topic="fastest"))
    store.record_vote(vote("A3", "w2", "grendel", now - HOUR, galaxy="kaiju", topic="most-fearsome"))
    store.record_vote(general_vote("G1", "w1", cat("wizards"), now - HOUR))
    running = past_votes(pool)["running"]
    assert (running["topics"], running["votes"], running["grand_votes"]) == (4, 3, 1)
    # Sin Gran Ranking en esa temporada no hay nada que decir aparte.
    with pool.connection() as conn:
        conn.execute("UPDATE seasons SET ends_at = now() - interval '1 day' WHERE topic_id = %s", (catalog.topic_id(conn, GR),))
    running = past_votes(pool)["running"]
    assert (running["topics"], running["votes"], running["grand_votes"]) == (4, 3, None)


def test_home_without_general_topic(store, pool):
    with pool.connection() as conn:
        load(conn, {"nodes": [{"kind": "galaxy", "slug": "wizards"}],
                    "topics": [{"galaxy": "wizards", "slug": "x", "title": "x"}]})
    assert store.home() == {"galaxy": GC, "topic": None, "rows": []}


def test_trend_score(store, portada):
    now = portada
    # Kaiju: tres votos de hace tres días. Magos: dos votos de hace una hora.
    # Con la ventana de 7 días kaiju tiene más votos recientes, pero magos
    # está más caliente: lo reciente pesa más.
    for i in range(3):
        store.record_vote(vote(f"K{i}", f"k{i}", "grendel", now - 3 * DAY, galaxy="kaiju",
                               topic="most-fearsome"))
    store.record_vote(vote("M1", "m1", "merlin", now - HOUR))
    store.record_vote(vote("M2", "m2", "merlin", now - HOUR))
    trends = store.trends(days=7)["topics"]
    order = [t["topic"] for t in trends]
    assert order.index("most-powerful") < order.index("most-fearsome")
    assert GR not in order  # el ranking general se muestra aparte
    magos = next(t for t in trends if t["topic"] == "most-powerful")
    kaiju = next(t for t in trends if t["topic"] == "most-fearsome")
    assert (magos["recent_votes"], kaiju["recent_votes"]) == (2, 3)
    # Todos son nuevos (creados hoy): el empujón es el mismo para todos.
    assert all(t["is_new"] for t in trends)
    boost = paradigma.TREND_NEW_BOOST
    # 2 votos y 2 fans de hace una hora: (2 + 2×2) × 0.5^(1/24), más el empujón.
    assert magos["score"] == pytest.approx(6 * 0.5 ** (1 / 24) + boost, abs=0.05)
    assert kaiju["score"] == pytest.approx(9 * 0.5 ** 3 + boost, abs=0.05)
    assert not magos["leader_changed"]


def test_leader_change_bonus(store, portada):
    now = portada
    # Hace dos días Merlín iba primero; hace una hora Faust lo pasó.
    store.record_vote(vote("A", "w1", "merlin", now - 2 * DAY))
    store.record_vote(vote("B", "w2", "faust", now - 2 * HOUR))
    store.record_vote(vote("C", "w3", "faust", now - HOUR))
    magos = next(t for t in store.trends()["topics"] if t["topic"] == "most-powerful")
    assert magos["leader_changed"] is True
    heat = 0.5 ** 2 + 0.5 ** (2 / 24) + 0.5 ** (1 / 24)
    heat += 2 * (0.5 ** 2 + 0.5 ** (2 / 24) + 0.5 ** (1 / 24))
    assert magos["score"] == pytest.approx(heat * 1.5 + paradigma.TREND_NEW_BOOST, abs=0.05)


def _topics(conn) -> dict[str, datetime]:
    rid = catalog.topic_id(conn, GR)
    return {r["slug"]: r["joined_at"] for r in conn.execute(
        "SELECT n.slug::text AS slug, rc.joined_at FROM topic_candidates rc "
        "JOIN nodes n ON n.id = rc.node_id WHERE rc.topic_id = %s", (rid,)).fetchall()}


def _catalogo(galaxy: str, topic: str, candidates: list[str], season: list[dict]) -> dict:
    return {
        "nodes": [{"kind": "galaxy", "slug": galaxy, "name": galaxy.capitalize()}]
                 + [{"kind": "candidate", "slug": c, "name": c.capitalize()} for c in candidates],
        "topics": [{"galaxy": galaxy, "slug": topic, "title": f"¿{topic}?",
                    "seasons": season, "candidates": candidates}],
    }


def test_a_new_catalog_joins_the_general_topic(store, pool):
    start = (datetime.now(timezone.utc) - timedelta(days=30)).replace(microsecond=0)
    season = [{"number": 1, "starts_at": start.isoformat()}]
    with pool.connection() as conn:
        # El catálogo de la portada llega solo, todavía sin temas.
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": GC, "name": "voteRanking"}],
            "topics": [{"galaxy": GC, "slug": GR, "title": "¿Qué tema te importa más?",
                        "members_from": "categories", "seasons": season}],
        })
        assert _topics(conn) == {}
        # Un catálogo aparte, que no trae el ranking general: su tema entra
        # en la lista fundadora, al inicio de la temporada.
        load(conn, _catalogo("languages", "best", ["python", "rust"], season))
        assert _topics(conn) == {cat("languages"): start}
        # El siguiente catálogo entra después, desde abajo; repetir no duplica.
        load(conn, _catalogo("rios", "mas-largo", ["nilo", "amazonas"], season))
        load(conn, _catalogo("languages", "best", ["python", "rust"], season))
        joined = _topics(conn)
    assert sorted(joined) == [cat("languages"), cat("rios")]
    assert joined[cat("rios")] > joined[cat("languages")]
    assert [r["candidate"] for r in store.ranking(GR)] == [cat("languages"), cat("rios")]


def test_without_general_topic_loading_changes_nothing(pool):
    season = [{"number": 1, "starts_at": "2026-12-01T00:00:00Z"}]
    with pool.connection() as conn:
        load(conn, _catalogo("languages", "best", ["python", "rust"], season))
        assert catalog.sync_grand_ranking(conn) == 0
        assert conn.execute("SELECT count(*) AS n FROM topics").fetchone()["n"] == 1


def test_a_forum_topic_joins_when_its_voting_opens(pool, portada):
    from voteranking_indexer.forum import Forum

    admin_wallet = "rFundadorAdminXXXXXXXXXXXXXXX"
    fan_wallets = ["rFanUnoXXXXXXXXXXXXXXXXXXXXX", "rFanDosXXXXXXXXXXXXXXXXXXXXX"]
    forum = Forum(pool, admin_wallets=(admin_wallet,), practice_login=True)
    t0 = (datetime.now(timezone.utc) - timedelta(days=22)).replace(microsecond=0)

    def enter(wallet: str, now: datetime) -> dict:
        with pool.connection() as conn:
            session = forum._open_session(conn, wallet, "wallet", now)
        return forum.session(session["token"], now)

    admin = enter(admin_wallet, t0)
    fans = [enter(w, t0) for w in fan_wallets]
    forum.create_topic(admin, cat("dragones"), "most-dreaded", "¿Cuál es el dragón más temido?",
                       galaxy="dragones", now=t0)
    # Mientras recibe postulaciones y se cura, todavía no es tema de la portada.
    with pool.connection() as conn:
        assert cat("dragones") not in _topics(conn)
        assert catalog.sync_grand_ranking(conn) == 0
    scylla = forum.propose(fans[0], "most-dreaded", "Scylla", "El monstruo del estrecho", now=t0)
    hydra = forum.propose(fans[1], "most-dreaded", "Hydra", "El más grande", now=t0)
    t1 = t0 + timedelta(days=15)
    forum.decide(admin, scylla["id"], "approve", "Cumple las reglas", slug="scylla", now=t1)
    forum.decide(admin, hydra["id"], "approve", "Cumple las reglas", slug="hydra", now=t1)
    with pool.connection() as conn:
        assert cat("dragones") not in _topics(conn)
    # Al cerrar la lista fundadora abre su votación y entra, desde abajo.
    t2 = t0 + timedelta(days=22)
    forum.close_round(admin, "most-dreaded", t2)
    with pool.connection() as conn:
        joined = _topics(conn)
    assert joined[cat("dragones")] == t2
    assert joined[cat("dragones")] > joined[cat("wizards")]


def test_tied_topics_share_the_place(store, portada):
    now = portada
    # Todos en 0 votos: empatados en el primer lugar, aunque el orden siga.
    rows = store.ranking(GR)
    assert [(r["candidate"], r["position"], r["rank"], r["tied"]) for r in rows] == [
        (cat("wizards"), 1, 1, True), (cat("kaiju"), 2, 1, True), (cat("drivers"), 3, 1, True)]
    store.record_vote(general_vote("T1", "w1", cat("drivers"), now - HOUR))
    rows = store.ranking(GR)
    assert [(r["candidate"], r["rank"], r["tied"]) for r in rows] == [
        (cat("drivers"), 1, False), (cat("wizards"), 2, True), (cat("kaiju"), 2, True)]
    home = store.home()
    assert [r["rank"] for r in home["rows"]] == [1, 2, 2]


def _archive_kaiju(conn, season, status="archived"):
    load(conn, {"topics": [{
        "galaxy": "kaiju", "slug": "most-fearsome", "title": "¿Qué kaiju es el más temible?",
        "status": status, "seasons": season, "candidates": ["grendel", "nidhogg"]}]})


def _season(conn):
    row = conn.execute(
        "SELECT s.starts_at FROM seasons s JOIN topics r ON r.id = s.topic_id "
        "JOIN topic_galaxies c ON c.topic_id = r.id WHERE c.slug = 'kaiju' ORDER BY s.number LIMIT 1").fetchone()
    return [{"number": 1, "starts_at": row["starts_at"].isoformat()}]


def test_an_archived_topic_says_goodbye_after_a_countdown(store, portada, pool):
    now = portada
    store.record_vote(general_vote("K1", "w1", cat("kaiju"), now - DAY))
    with pool.connection() as conn:
        _archive_kaiju(conn, _season(conn))
        archived_at = conn.execute(
            "SELECT archived_at FROM topics WHERE slug = 'most-fearsome'").fetchone()["archived_at"]
    assert archived_at is not None
    # Mientras corre la cuenta atrás sigue en la portada, con su ranking.
    home = store.home()
    kaiju = next(r for r in home["rows"] if r["candidate"] == cat("kaiju"))
    leaves = int((archived_at + timedelta(hours=paradigma.FAREWELL_HOURS)).timestamp())
    assert kaiju["leaves_at"] == leaves
    assert kaiju["category"]["topic"] == "most-fearsome"
    assert home["farewell_hours"] == paradigma.FAREWELL_HOURS
    assert home["departed"] == []
    assert all(r["leaves_at"] is None for r in home["rows"] if r["candidate"] != cat("kaiju"))
    # Volver a cargar no reinicia la cuenta atrás.
    with pool.connection() as conn:
        _archive_kaiju(conn, _season(conn))
    assert next(r for r in store.home()["rows"] if r["candidate"] == cat("kaiju"))["leaves_at"] == leaves

    # Termina la cuenta atrás: sale sola del ranking general y queda en la despedida.
    with pool.connection() as conn:
        conn.execute("UPDATE topic_candidates SET retired_at = now() - interval '1 hour' "
                     "WHERE retired_at IS NOT NULL")
    home = store.home()
    assert [r["candidate"] for r in home["rows"]] == [cat("wizards"), cat("drivers")]
    assert [r["rank"] for r in home["rows"]] == [1, 1]
    assert [(d["candidate"], d["last_position"], d["votes"]) for d in home["departed"]] == [(cat("kaiju"), 1, 1)]
    # Ya no se le puede votar.
    store.record_vote(general_vote("K2", "w2", cat("kaiju"), int(time.time())))
    assert store.vote_verdict("K2")["reason"] == "retired_candidate"


def test_a_topic_that_comes_back_keeps_its_place(store, portada, pool):
    with pool.connection() as conn:
        season = _season(conn)
        _archive_kaiju(conn, season)
        # El ranking vuelve antes de que termine la cuenta atrás: no se despide.
        _archive_kaiju(conn, season, status="voting")
        assert conn.execute("SELECT archived_at FROM topics WHERE slug = 'most-fearsome'"
                            ).fetchone()["archived_at"] is None
    kaiju = next(r for r in store.home()["rows"] if r["candidate"] == cat("kaiju"))
    assert kaiju["leaves_at"] is None


def test_the_countdown_length_is_configurable(store, portada, pool):
    with pool.connection() as conn:
        conn.execute("UPDATE topics SET status = 'archived' WHERE slug = 'most-fearsome'")
        rid = catalog.topic_id(conn, GR)
        assert catalog.farewell_categories(conn, rid, hours=0) == 1
        assert catalog.farewell_categories(conn, rid, hours=0) == 0  # repetir no cambia nada
    assert [r["candidate"] for r in store.ranking(GR)] == [cat("wizards"), cat("drivers")]
