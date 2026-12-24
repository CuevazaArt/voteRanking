"""El explorador: paradigma provisional, buscador, tendencias y radar."""

import time
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog, paradigma
from voteranking_indexer.api import create_app
from voteranking_indexer.store import fold

from conftest import DAY, load, vote

# ---- El paradigma inicial (provisional) ----


def test_quarterly_seasons():
    seasons = paradigma.season_plan()
    assert [(s["number"], s["starts_at"], s["ends_at"]) for s in seasons] == [
        (1, "2026-12-01T00:00:00Z", "2027-03-01T00:00:00Z"),   # hasta el 28 de febrero
        (2, "2027-03-01T00:00:00Z", "2027-06-01T00:00:00Z"),
        (3, "2027-06-01T00:00:00Z", "2027-09-01T00:00:00Z"),
        (4, "2027-09-01T00:00:00Z", "2027-12-01T00:00:00Z"),
    ]
    # Seguidas, sin huecos ni encimes.
    assert all(a["ends_at"] == b["starts_at"] for a, b in zip(seasons, seasons[1:]))
    assert paradigma.season_plan("2027-01-01T00:00:00Z", every_months=1, count=2, first_number=5)[1] == {
        "number": 6, "starts_at": "2027-02-01T00:00:00Z", "ends_at": "2027-03-01T00:00:00Z"}


@pytest.mark.parametrize("start", ["2026-12-15T00:00:00Z", "2026-12-01T06:00:00Z"])
def test_seasons_start_on_the_first_of_a_month(start):
    with pytest.raises(ValueError):
        paradigma.season_plan(start)


def test_paradigm_values():
    assert paradigma.MOVE_COOLDOWN_SECONDS == 7 * DAY
    assert paradigma.NEW_MEMBER_ROUND_DAYS == 14
    assert paradigma.describe(600) == {
        "provisional": True, "season_months": 3, "first_season_starts_at": "2026-12-01T00:00:00Z",
        "move_cooldown_seconds": 600,
        "new_member_round": {"when": "season_start", "proposal_days": 14, "curation_days": 7},
        "cost_formula": "quadratic",
        "max_paid_votes": 10,
        "candidate_price_scale": 50,
        "trend": {"half_life_hours": 24, "fan_weight": 2, "leader_bonus": 0.5, "new_boost": 3,
                  "new_days": 7},
    }


def test_config_shows_the_paradigm(store, monkeypatch):
    monkeypatch.delenv("VR_MOVE_COOLDOWN_SECONDS", raising=False)
    config = TestClient(create_app(store)).get("/config?v=2").json()
    assert config["move_cooldown_seconds"] == 7 * DAY
    assert config["paradigm"]["provisional"] is True
    assert config["paradigm"]["season_months"] == 3


def test_example_catalog_follows_the_paradigm(pool, store):
    with pool.connection() as conn:
        # Una base que ya tenía la temporada 1 abierta, sin fin (como antes).
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": "wizards"}, {"kind": "candidate", "slug": "merlin"}],
            "topics": [{"galaxy": "wizards", "slug": "most-powerful", "title": "x",
                        "seasons": [{"number": 1, "starts_at": "2026-12-01T00:00:00Z"}],
                        "candidates": ["merlin"]}],
        })
        catalog.load(conn, catalog.example())
        catalog.load(conn, catalog.example())  # repetir no duplica
    seasons = store.topic_info("most-powerful")["seasons"]
    assert [(s["number"], s["starts_at"], s["ends_at"]) for s in seasons] == [
        (1, "2026-12-01T00:00:00Z", "2027-03-01T00:00:00Z"),
        (2, "2027-03-01T00:00:00Z", "2027-06-01T00:00:00Z"),
        (3, "2027-06-01T00:00:00Z", "2027-09-01T00:00:00Z"),
        (4, "2027-09-01T00:00:00Z", "2027-12-01T00:00:00Z"),
    ]


# ---- Buscador ----


def test_fold_matches_the_database(pool):
    samples = ["Merlín", "MÁS-poderoso", "Fórmula_1", "Ñandú Çà"]
    with pool.connection() as conn:
        for text in samples:
            db_value = conn.execute("SELECT vr_fold(%s) AS f", (text,)).fetchone()["f"]
            assert " ".join(db_value.split()) == fold(text)
    assert fold("  Merlín  el-Mago ") == "merlin el mago"


@pytest.fixture
def example(pool):
    with pool.connection() as conn:
        catalog.load(conn, catalog.example())


def test_search(store, example):
    client = TestClient(create_app(store))
    found = client.get("/search", params={"v": "2", "q": "MERLIN"}).json()
    assert [c["slug"] for c in found["candidates"]] == ["merlin"]
    merlin = found["candidates"][0]
    assert merlin["name"] == "Merlin"
    assert {(r["galaxy"], r["topic"]) for r in merlin["topics"]} == {
        ("wizards", "most-powerful"), ("wizards", "most-charismatic")}
    # Sin acentos ni guiones: "most powerful" encuentra el slug "most-powerful".
    assert [r["topic"] for r in store.search("most powerful")["topics"]] == ["most-powerful"]
    # Por comunidad: el general antes que sus dimensiones.
    assert [r["topic"] for r in store.search("drivers")["topics"]] == [
        "greatest-of-all-time", "fastest", "most-consistent"]
    # Una dimensión se encuentra como nodo y por su ranking.
    carisma = store.search("charisma")
    assert [r["topic"] for r in carisma["topics"]] == ["most-charismatic"]
    assert [(n["slug"], n["kind"], n["topics"]) for n in carisma["nodes"]] == [("charisma", "dimension", 1)]
    # Una clase cuenta los rankings donde compite lo que hay dentro (defecto M2).
    assert {n["slug"]: n["topics"] for q in ("fantasy", "comics") for n in store.search(q)["nodes"]} == {
        "fantasy-literature": 2, "comics": 2}
    # Una categoría es candidata del Gran Ranking.
    formula = store.search("formula 1")["candidates"][0]
    assert (formula["kind"], [r["topic"] for r in formula["topics"]]) == ("category", ["grand-ranking"])
    # Lo que empieza con el texto sale primero.
    assert [c["slug"] for c in store.search("ga")["candidates"]][:2] == ["gamera", "gandalf"]


def test_search_adds_what_the_site_already_found(store, example):
    """La web busca en seis idiomas y con errores de dedo; el lector pone la ficha."""
    client = TestClient(create_app(store))
    network = client.get("/network?v=2").json()
    merlin = next(n["id"] for n in network["nodes"] if n["slug"] == "merlin")
    drivers = next(r["id"] for r in network["topics"] if r["slug"] == "greatest-of-all-time")
    found = client.get("/search", params={"v": "2", "q": "mrlin", "ids": f"{merlin},{drivers}"}).json()
    assert [c["slug"] for c in found["candidates"]] == ["merlin"]
    assert found["candidates"][0]["topics"][0]["position"] >= 1
    assert [r["topic"] for r in found["topics"]] == ["greatest-of-all-time"]
    # Lo pedido va antes que lo que coincide, aunque el límite sea corto.
    found = client.get("/search", params={"v": "2", "q": "ga", "limit": 1, "ids": merlin}).json()
    assert [c["slug"] for c in found["candidates"]] == ["merlin"]
    # Lo que no es un id no rompe nada ni trae nada.
    for raro in ("node:", "node:x", "topic:9999999999999999999999", "otra:1", "node:²", ",,", "node:999999"):
        found = client.get("/search", params={"v": "2", "q": "zzz-no-existe", "ids": raro})
        assert found.status_code == 200 and found.json()["candidates"] == [] and found.json()["topics"] == []


def test_fold_keeps_japanese_and_korean_letters():
    assert fold("  Más-Poderoso ÑANDÚ ") == "mas poderoso nandu"
    # "ガンダルフ" no es "カンタルフ", y una sílaba coreana sigue siendo una.
    assert fold("ガンダルフ") == "ガンダルフ"
    assert fold("고양이") == "고양이"


@pytest.mark.parametrize("query", ["", "   ", "%", "_", "zzz-no-existe"])
def test_search_without_results(store, example, query):
    found = store.search(query)
    assert (found["topics"], found["candidates"], found["nodes"]) == ([], [], [])


# ---- Tendencias ----


@pytest.fixture
def live(pool):
    """Dos rankings con una temporada que corre hoy (empezó hace 30 días)."""
    start = (datetime.now(timezone.utc) - timedelta(days=30)).replace(microsecond=0)
    season = [{"number": 1, "starts_at": start.isoformat()}]
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": "wizards", "name": "Magos"},
                      {"kind": "galaxy", "slug": "kaiju", "name": "Kaiju"}]
                     + [{"kind": "candidate", "slug": s} for s in
                        ("merlin", "gandalf", "dumbledore", "godzilla", "mothra")],
            "topics": [
                {"galaxy": "wizards", "slug": "most-powerful", "title": "¿Qué mago es el más poderoso?",
                 "seasons": season, "candidates": ["merlin", "gandalf", "dumbledore"]},
                {"galaxy": "kaiju", "slug": "most-fearsome", "title": "¿Qué kaiju es el más temible?",
                 "seasons": season, "candidates": ["godzilla", "mothra"]},
            ],
        })
    return int(time.time())


def test_trends(store, live):
    now = live
    # Hace 10 días Merlín toma la punta en magos; kaiju tiene más votos viejos.
    store.record_vote(vote("A", "w1", "merlin", now - 10 * DAY))
    for i, wallet in enumerate(("k1", "k2", "k3")):
        store.record_vote(vote(f"K{i}", wallet, "godzilla", now - 20 * DAY, galaxy="kaiju",
                               topic="most-fearsome"))
    # En la última semana Dumbledore sube del 3º al 1º.
    store.record_vote(vote("B", "w2", "dumbledore", now - 2 * DAY))
    store.record_vote(vote("C", "w3", "dumbledore", now - 1 * DAY))
    trends = TestClient(create_app(store)).get("/trends", params={"v": "2", "days": 7}).json()
    first, second = trends["topics"]
    assert (first["topic"], first["recent_votes"], first["recent_fans"], first["votes"]) == (
        "most-powerful", 2, 2, 3)
    assert [(p["candidate"], p["votes"]) for p in first["podium"]] == [
        ("dumbledore", 2), ("merlin", 1), ("gandalf", 0)]
    assert first["mover"] == {"candidate": "dumbledore", "name": "Dumbledore", "from": 3, "to": 1, "gain": 2}
    assert first["season"] == 1 and first["galaxy_name"] == "Magos"
    # Kaiju no tuvo votos esta semana: queda detrás y sin nadie que suba.
    assert (second["topic"], second["recent_votes"], second["votes"], second["mover"]) == (
        "most-fearsome", 0, 3, None)
    # Con un mes de ventana los dos suman 3 votos recientes y 3 en la temporada:
    # desempata el voto más reciente, que es de magos.
    month = store.trends(days=30)["topics"]
    assert [(r["topic"], r["recent_votes"]) for r in month[:2]] == [
        ("most-powerful", 3), ("most-fearsome", 3)]
    assert len(store.trends(limit=1)["topics"]) == 1


def test_trends_without_votes(store, example):
    trends = store.trends()
    assert len(trends["topics"]) == 6
    assert all(r["recent_votes"] == 0 and r["mover"] is None for r in trends["topics"])


# ---- Radar por dimensiones ----


def test_radar(store, example):
    at = "2026-12-05 12:00"
    store.record_vote(vote("A", "w1", "senna", at, galaxy="drivers", topic="greatest-of-all-time"))
    store.record_vote(vote("B", "w2", "fangio", at, galaxy="drivers", topic="greatest-of-all-time"))
    store.record_vote(vote("C", "w1", "senna", at, galaxy="drivers", topic="fastest"))
    client = TestClient(create_app(store))
    radar = client.get("/topics/greatest-of-all-time/radar", params={"view": "alltime"}).json()
    assert [(a["topic"], a["label"], a["total"]) for a in radar["axes"]] == [
        ("greatest-of-all-time", "Main", 2), ("fastest", "Speed", 1),
        ("most-consistent", "Consistency", 0)]
    values = {c["candidate"]: c["values"] for c in radar["candidates"]}
    assert values["senna"] == [50.0, 100.0, 0]
    assert values["fangio"] == [50.0, 0.0, 0]
    # Desde una dimensión se ve la misma familia, con el general primero.
    sibling = store.radar("fastest", "alltime")
    assert [a["topic"] for a in sibling["axes"]] == ["greatest-of-all-time", "fastest", "most-consistent"]
    assert sibling["candidates"][0]["candidate"] == "senna"
    assert client.get("/topics/no-existe/radar").status_code == 404
