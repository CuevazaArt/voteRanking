"""La portada: el ranking general de temas y el puntaje de tendencia."""

import time
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog, paradigma
from voteranking_indexer.api import create_app

from conftest import DAY, HOUR, add_topic, cat, load, vote

GC, GR = paradigma.GENERAL_COMMUNITY, paradigma.GENERAL_RANKING


def general_vote(tx, wallet, topic, at, **kwargs):
    return vote(tx, wallet, topic, at, community=GC, ranking=GR, **kwargs)


@pytest.fixture
def portada(pool):
    """Tres temas (magos, kaiju, pilotos), una dimensión que no es tema y el
    ranking general, todos con una temporada que corre hoy."""
    start = (datetime.now(timezone.utc) - timedelta(days=30)).replace(microsecond=0)
    season = [{"number": 1, "starts_at": start.isoformat()}]
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "comunidad", "slug": s, "name": s.capitalize()}
                      for s in (GC, "wizards", "kaiju", "drivers")]
                     + [{"kind": "dimension", "slug": "speed"}]
                     + [{"kind": "candidato", "slug": s, "name": s.capitalize()} for s in
                        ("merlin", "gandalf", "godzilla", "mothra", "senna", "fangio")],
            "rankings": [
                {"community": GC, "slug": GR, "title": "¿Qué tema te importa más?",
                 "members_from": "temas", "seasons": season},
                {"community": "wizards", "slug": "most-powerful", "title": "¿Qué mago es el más poderoso?",
                 "seasons": season, "candidates": ["merlin", "gandalf"]},
                {"community": "kaiju", "slug": "most-fearsome", "title": "¿Qué kaiju es el más temible?",
                 "seasons": season, "candidates": ["godzilla", "mothra"]},
                {"community": "drivers", "slug": "mejor", "title": "¿Quién es el mejor piloto?",
                 "seasons": season, "candidates": ["senna", "fangio"]},
                {"community": "drivers", "slug": "fastest", "title": "¿Quién es el más veloz?",
                 "dimension": "speed", "general": "mejor", "seasons": season,
                 "candidates": ["senna", "fangio"]},
            ],
        })
    return int(time.time())


def test_topics_are_the_general_rankings(store, portada, pool):
    # Las dimensiones no son temas, y el ranking general no se cuenta a sí mismo.
    assert sorted(r["candidate"] for r in store.ranking(GC, GR)) == [cat("drivers"), cat("kaiju"), cat("wizards")]
    # Un ranking nuevo entra como tema al volver a sincronizar, desde abajo.
    with pool.connection() as conn:
        catalog.add_node(conn, "comunidad", "dragones", "Dragones")
        add_topic(conn, "dragones", "mas-sabio", "¿Qué dragón es el más sabio?")
        rid = catalog.ranking_id(conn, GC, GR)
        assert catalog.sync_topics(conn, rid) == 1
        assert catalog.sync_topics(conn, rid) == 0  # repetir no duplica
        joined = {r["slug"]: r["joined_at"] for r in conn.execute(
            "SELECT n.slug::text AS slug, rc.joined_at FROM ranking_candidates rc "
            "JOIN nodes n ON n.id = rc.node_id WHERE rc.ranking_id = %s", (rid,)).fetchall()}
    assert joined[cat("dragones")] > joined[cat("wizards")]
    assert store.ranking(GC, GR)[-1]["candidate"] == cat("dragones")


def test_home(store, portada):
    now = portada
    # Magos: Gandalf va primero. Pilotos: la dimensión tiene más votos que el
    # general, pero el tema muestra su ranking general.
    store.record_vote(vote("M1", "w1", "gandalf", now - 3 * DAY))
    store.record_vote(vote("P1", "w1", "senna", now - 3 * DAY, community="drivers", ranking="mejor"))
    for i in range(3):
        store.record_vote(vote(f"V{i}", f"v{i}", "fangio", now - 3 * DAY, community="drivers",
                               ranking="fastest"))
    # El ranking general: dos fans por magos, uno por pilotos, ninguno por kaiju.
    store.record_vote(general_vote("G1", "w1", cat("wizards"), now - 2 * DAY))
    store.record_vote(general_vote("G2", "w2", cat("wizards"), now - 5 * 60))
    store.record_vote(general_vote("G3", "w3", cat("drivers"), now - 20 * 60))

    home = TestClient(create_app(store)).get("/home").json()
    assert (home["ranking"], home["season"], home["total_votes"]) == (GR, 1, 3)
    assert [(r["candidate"], r["votes"]) for r in home["rows"]] == [(cat("wizards"), 2), (cat("drivers"), 1), (cat("kaiju"), 0)]
    magos, pilotos, kaiju = (r["topic"] for r in home["rows"])
    assert (magos["ranking"], magos["leader"]) == (
        "most-powerful", {"candidate": "gandalf", "name": "Gandalf", "votes": 1})
    assert (pilotos["ranking"], pilotos["rankings"], pilotos["leader"]["candidate"]) == ("mejor", 2, "senna")
    assert (kaiju["ranking"], kaiju["leader"]) == ("most-fearsome", None)
    # El pulso: solo el voto de hace 5 minutos cae en los últimos 10.
    assert home["votes_last_10m"] == 1
    assert home["last_vote"] == now - 5 * 60
    assert home["site_last_vote"] == now - 5 * 60


def test_home_without_general_ranking(store, pool):
    with pool.connection() as conn:
        load(conn, {"nodes": [{"kind": "comunidad", "slug": "wizards"}],
                    "rankings": [{"community": "wizards", "slug": "x", "title": "x"}]})
    assert store.home() == {"community": GC, "ranking": None, "rows": []}


def test_trend_score(store, portada):
    now = portada
    # Kaiju: tres votos de hace tres días. Magos: dos votos de hace una hora.
    # Con la ventana de 7 días kaiju tiene más votos recientes, pero magos
    # está más caliente: lo reciente pesa más.
    for i in range(3):
        store.record_vote(vote(f"K{i}", f"k{i}", "godzilla", now - 3 * DAY, community="kaiju",
                               ranking="most-fearsome"))
    store.record_vote(vote("M1", "m1", "merlin", now - HOUR))
    store.record_vote(vote("M2", "m2", "merlin", now - HOUR))
    trends = store.trends(days=7)["rankings"]
    order = [t["ranking"] for t in trends]
    assert order.index("most-powerful") < order.index("most-fearsome")
    assert GR not in order  # el ranking general se muestra aparte
    magos = next(t for t in trends if t["ranking"] == "most-powerful")
    kaiju = next(t for t in trends if t["ranking"] == "most-fearsome")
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
    # Hace dos días Merlín iba primero; hace una hora Gandalf lo pasó.
    store.record_vote(vote("A", "w1", "merlin", now - 2 * DAY))
    store.record_vote(vote("B", "w2", "gandalf", now - 2 * HOUR))
    store.record_vote(vote("C", "w3", "gandalf", now - HOUR))
    magos = next(t for t in store.trends()["rankings"] if t["ranking"] == "most-powerful")
    assert magos["leader_changed"] is True
    heat = 0.5 ** 2 + 0.5 ** (2 / 24) + 0.5 ** (1 / 24)
    heat += 2 * (0.5 ** 2 + 0.5 ** (2 / 24) + 0.5 ** (1 / 24))
    assert magos["score"] == pytest.approx(heat * 1.5 + paradigma.TREND_NEW_BOOST, abs=0.05)


def _topics(conn) -> dict[str, datetime]:
    rid = catalog.ranking_id(conn, GC, GR)
    return {r["slug"]: r["joined_at"] for r in conn.execute(
        "SELECT n.slug::text AS slug, rc.joined_at FROM ranking_candidates rc "
        "JOIN nodes n ON n.id = rc.node_id WHERE rc.ranking_id = %s", (rid,)).fetchall()}


def _catalogo(community: str, ranking: str, candidates: list[str], season: list[dict]) -> dict:
    return {
        "nodes": [{"kind": "comunidad", "slug": community, "name": community.capitalize()}]
                 + [{"kind": "candidato", "slug": c, "name": c.capitalize()} for c in candidates],
        "rankings": [{"community": community, "slug": ranking, "title": f"¿{ranking}?",
                      "seasons": season, "candidates": candidates}],
    }


def test_a_new_catalog_joins_the_general_ranking(store, pool):
    start = (datetime.now(timezone.utc) - timedelta(days=30)).replace(microsecond=0)
    season = [{"number": 1, "starts_at": start.isoformat()}]
    with pool.connection() as conn:
        # El catálogo de la portada llega solo, todavía sin temas.
        load(conn, {
            "nodes": [{"kind": "comunidad", "slug": GC, "name": "voteRanking"}],
            "rankings": [{"community": GC, "slug": GR, "title": "¿Qué tema te importa más?",
                          "members_from": "temas", "seasons": season}],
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
    assert [r["candidate"] for r in store.ranking(GC, GR)] == [cat("languages"), cat("rios")]


def test_without_general_ranking_loading_changes_nothing(pool):
    season = [{"number": 1, "starts_at": "2026-12-01T00:00:00Z"}]
    with pool.connection() as conn:
        load(conn, _catalogo("languages", "best", ["python", "rust"], season))
        assert catalog.sync_general(conn) == 0
        assert conn.execute("SELECT count(*) AS n FROM rankings").fetchone()["n"] == 1


def test_a_forum_ranking_joins_when_its_voting_opens(pool, portada):
    from voteranking_indexer.forum import Forum

    admin_wallet = "rFundadorJuanAdminXXXXXXXXXXX"
    fan_wallets = ["rFanUnoXXXXXXXXXXXXXXXXXXXXX", "rFanDosXXXXXXXXXXXXXXXXXXXXX"]
    forum = Forum(pool, admin_wallets=(admin_wallet,), practice_login=True)
    t0 = (datetime.now(timezone.utc) - timedelta(days=22)).replace(microsecond=0)

    def enter(wallet: str, now: datetime) -> dict:
        with pool.connection() as conn:
            session = forum._open_session(conn, wallet, "wallet", now)
        return forum.session(session["token"], now)

    admin = enter(admin_wallet, t0)
    fans = [enter(w, t0) for w in fan_wallets]
    forum.create_ranking(admin, cat("dragones"), "most-dreaded", "¿Cuál es el dragón más temido?",
                         galaxy="dragones", now=t0)
    # Mientras recibe postulaciones y se cura, todavía no es tema de la portada.
    with pool.connection() as conn:
        assert cat("dragones") not in _topics(conn)
        assert catalog.sync_general(conn) == 0
    smaug = forum.nominate(fans[0], "dragones", "most-dreaded", "Smaug", "El dragón de El Hobbit", now=t0)
    drogon = forum.nominate(fans[1], "dragones", "most-dreaded", "Drogon", "El más grande", now=t0)
    t1 = t0 + timedelta(days=15)
    forum.decide(admin, smaug["id"], "approve", "Cumple las reglas", slug="smaug", now=t1)
    forum.decide(admin, drogon["id"], "approve", "Cumple las reglas", slug="drogon", now=t1)
    with pool.connection() as conn:
        assert cat("dragones") not in _topics(conn)
    # Al cerrar la lista fundadora abre su votación y entra, desde abajo.
    t2 = t0 + timedelta(days=22)
    forum.close_round(admin, "dragones", "most-dreaded", t2)
    with pool.connection() as conn:
        joined = _topics(conn)
    assert joined[cat("dragones")] == t2
    assert joined[cat("dragones")] > joined[cat("wizards")]


def test_tied_topics_share_the_place(store, portada):
    now = portada
    # Todos en 0 votos: empatados en el primer lugar, aunque el orden siga.
    rows = store.ranking(GC, GR)
    assert [(r["candidate"], r["position"], r["rank"], r["tied"]) for r in rows] == [
        (cat("wizards"), 1, 1, True), (cat("kaiju"), 2, 1, True), (cat("drivers"), 3, 1, True)]
    store.record_vote(general_vote("T1", "w1", cat("drivers"), now - HOUR))
    rows = store.ranking(GC, GR)
    assert [(r["candidate"], r["rank"], r["tied"]) for r in rows] == [
        (cat("drivers"), 1, False), (cat("wizards"), 2, True), (cat("kaiju"), 2, True)]
    home = store.home()
    assert [r["rank"] for r in home["rows"]] == [1, 2, 2]


def _archive_kaiju(conn, season, status="archived"):
    load(conn, {"rankings": [{
        "community": "kaiju", "slug": "most-fearsome", "title": "¿Qué kaiju es el más temible?",
        "status": status, "seasons": season, "candidates": ["godzilla", "mothra"]}]})


def _season(conn):
    row = conn.execute(
        "SELECT s.starts_at FROM seasons s JOIN rankings r ON r.id = s.ranking_id "
        "JOIN nodes c ON c.id = r.community_id WHERE c.slug = 'kaiju' ORDER BY s.number LIMIT 1").fetchone()
    return [{"number": 1, "starts_at": row["starts_at"].isoformat()}]


def test_an_archived_topic_says_goodbye_after_a_countdown(store, portada, pool):
    now = portada
    store.record_vote(general_vote("K1", "w1", cat("kaiju"), now - DAY))
    with pool.connection() as conn:
        _archive_kaiju(conn, _season(conn))
        archived_at = conn.execute(
            "SELECT archived_at FROM rankings WHERE slug = 'most-fearsome'").fetchone()["archived_at"]
    assert archived_at is not None
    # Mientras corre la cuenta atrás sigue en la portada, con su ranking.
    home = store.home()
    kaiju = next(r for r in home["rows"] if r["candidate"] == cat("kaiju"))
    leaves = int((archived_at + timedelta(hours=paradigma.FAREWELL_HOURS)).timestamp())
    assert kaiju["leaves_at"] == leaves
    assert kaiju["topic"]["ranking"] == "most-fearsome"
    assert home["farewell_hours"] == paradigma.FAREWELL_HOURS
    assert home["departed"] == []
    assert all(r["leaves_at"] is None for r in home["rows"] if r["candidate"] != cat("kaiju"))
    # Volver a cargar no reinicia la cuenta atrás.
    with pool.connection() as conn:
        _archive_kaiju(conn, _season(conn))
    assert next(r for r in store.home()["rows"] if r["candidate"] == cat("kaiju"))["leaves_at"] == leaves

    # Termina la cuenta atrás: sale sola del ranking general y queda en la despedida.
    with pool.connection() as conn:
        conn.execute("UPDATE ranking_candidates SET retired_at = now() - interval '1 hour' "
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
        assert conn.execute("SELECT archived_at FROM rankings WHERE slug = 'most-fearsome'"
                            ).fetchone()["archived_at"] is None
    kaiju = next(r for r in store.home()["rows"] if r["candidate"] == cat("kaiju"))
    assert kaiju["leaves_at"] is None


def test_the_countdown_length_is_configurable(store, portada, pool):
    with pool.connection() as conn:
        conn.execute("UPDATE rankings SET status = 'archived' WHERE slug = 'most-fearsome'")
        rid = catalog.ranking_id(conn, GC, GR)
        assert catalog.farewell_topics(conn, rid, hours=0) == 1
        assert catalog.farewell_topics(conn, rid, hours=0) == 0  # repetir no cambia nada
    assert [r["candidate"] for r in store.ranking(GC, GR)] == [cat("wizards"), cat("drivers")]
