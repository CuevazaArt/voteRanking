"""El histórico de votaciones terminadas (pasadas.py, docs/HISTORICO.md), contra PostgreSQL de verdad."""

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.pasadas import past_votes

from conftest import vote


@pytest.fixture
def pasado(store, magos):
    """magos: junio cerrado (merlin 2, gandalf 1) y julio sin fin. Más dos
    dragones: uno con junio y julio cerrados, y otro archivado el 20 de junio."""
    dragon = {"community": "dragons", "status": "consolidated", "joined_at": "2026-05-01T00:00:00Z",
              "candidates": ["smaug", "fafnir"]}
    with store.pool.connection() as conn:
        catalog.load(conn, {
            "nodes": [{"kind": "comunidad", "slug": "dragons", "name": "Dragons"},
                      {"kind": "candidato", "slug": "smaug", "name": "Smaug"},
                      {"kind": "candidato", "slug": "fafnir", "name": "Fafnir"}],
            "rankings": [
                {**dragon, "slug": "fiercest", "title": "Which dragon is the fiercest?", "seasons": [
                    {"number": 1, "starts_at": "2026-06-01T00:00:00Z", "ends_at": "2026-07-01T00:00:00Z"},
                    {"number": 2, "starts_at": "2026-07-01T00:00:00Z", "ends_at": "2026-08-01T00:00:00Z"}]},
                {**dragon, "slug": "oldest", "title": "Which dragon is the oldest?", "seasons": [
                    {"number": 1, "starts_at": "2026-06-01T00:00:00Z", "ends_at": "2026-07-01T00:00:00Z"},
                    {"number": 2, "starts_at": "2026-07-01T00:00:00Z", "ends_at": "2026-08-01T00:00:00Z"}]},
            ],
        })
        oldest = conn.execute("SELECT id FROM rankings WHERE slug = 'oldest'").fetchone()["id"]
        catalog.archive_ranking(conn, oldest, "2026-06-20T00:00:00Z")
    store.ingest("xrpl-testnet", [
        vote("J1", "w1", "merlin", "2026-06-02 10:00"),
        vote("J2", "w1", "merlin", "2026-06-02 11:00", amount=1000),
        vote("J3", "w2", "gandalf", "2026-06-03 10:00"),
        vote("D1", "w1", "smaug", "2026-06-04 10:00", ranking="fiercest", community="dragons"),
        vote("D2", "w2", "fafnir", "2026-06-04 11:00", ranking="fiercest", community="dragons"),
        vote("O1", "w3", "fafnir", "2026-06-05 10:00", ranking="oldest", community="dragons"),
        vote("D3", "w3", "fafnir", "2026-07-05 10:00", ranking="fiercest", community="dragons"),
        vote("K1", "w1", "gandalf", "2026-07-06 10:00"),
    ], None, read_at=datetime(2026, 8, 5, tzinfo=timezone.utc))
    return store


def test_nothing_has_ended_yet(store, magos):
    """Como producción hoy: temporadas abiertas y ninguna foto."""
    with store.pool.connection() as conn:
        conn.execute("UPDATE seasons SET ends_at = now() + interval '40 days' WHERE number = 2")
    empty = past_votes(store.pool)
    assert empty["periods"] == [] and empty["results"] == [] and empty["archived"] == []
    assert empty["period"] is None and empty["total"] == 0
    # La página puede decir cuándo sale el primer resultado.
    assert empty["running"]["number"] == 2 and empty["running"]["rankings"] == 1


def test_a_season_keeps_every_final_order(pasado):
    out = past_votes(pasado.pool, "2026-06-01")
    assert [(p["period"], p["rankings"], p["votes"]) for p in out["periods"]] == [
        ("2026-07-01", 1, 1), ("2026-06-01", 3, 6)]
    # De más a menos votos; con los mismos, por nombre corto.
    assert [(r["ranking"], r["total_votes"], r["fans"]) for r in out["results"]] == [
        ("most-powerful", 3, 2), ("fiercest", 2, 2), ("oldest", 1, 1)]
    top = out["results"][0]
    assert top["season"] == 1 and top["ends_at"] == "2026-07-01T00:00:00Z" and len(top["hash"]) == 64
    assert [(r["position"], r["candidate"], r["votes"], r["free_votes"], r["paid_votes"], r["fans"])
            for r in top["rows"]] == [
        (1, "merlin", 2, 1, 1, 1), (2, "gandalf", 1, 1, 0, 1), (3, "dumbledore", 0, 0, 0, 0)]
    # Un empate comparte lugar.
    assert [(r["candidate"], r["rank"], r["tied"]) for r in out["results"][1]["rows"]] == [
        ("smaug", 1, True), ("fafnir", 1, True)]
    # Los votos de julio no tocan lo que pasó en junio, y sin pedir nada sale la última.
    assert past_votes(pasado.pool)["period"] == "2026-07-01"
    assert past_votes(pasado.pool, "no-es-fecha")["period"] == "2026-07-01"


def test_the_whole_life_of_a_ranking(pasado):
    life = past_votes(pasado.pool, "2026-06-01", "dragons", "fiercest")
    assert life["period"] is None and life["total"] == 2
    assert [(r["season"], r["rows"][0]["candidate"]) for r in life["results"]] == [(2, "fafnir"), (1, "smaug")]
    assert past_votes(pasado.pool, community="dragons", ranking="no-such")["results"] == []


def test_archived_rankings_can_be_reached(pasado):
    out = past_votes(pasado.pool, "2026-07-01")
    # Se despidió en junio: su temporada de julio nunca se jugó y no sale como votación.
    assert [r["ranking"] for r in out["results"]] == ["fiercest"]
    assert [(a["ranking"], a["votes"], a["leader"]["candidate"]) for a in out["archived"]] == [("oldest", 1, "fafnir")]
    assert out["archived"][0]["archived_at"] == "2026-06-20T00:00:00Z"


def test_filters_and_pages(pasado):
    dragons = past_votes(pasado.pool, "2026-06-01", "dragons")
    assert dragons["total"] == 2 and {r["community"] for r in dragons["results"]} == {"dragons"}
    assert [(c["community"], c["rankings"]) for c in dragons["communities"]] == [("dragons", 2), ("wizards", 1)]
    seen = [past_votes(pasado.pool, "2026-06-01", limit=1, offset=n)["results"][0]["ranking"] for n in range(3)]
    assert seen == ["most-powerful", "fiercest", "oldest"]
    assert past_votes(pasado.pool, "2026-06-01", limit=0, offset=-5)["limit"] == 1


def test_the_api_serves_it_translated(pasado):
    with pasado.pool.connection() as conn:
        conn.execute("INSERT INTO translations (scope, source_hash, source_text, source_lang, lang, text, origin, status) "
                     "VALUES ('catalog', encode(sha256('Which dragon is the fiercest?'), 'hex'), "
                     "'Which dragon is the fiercest?', 'en', 'es', '¿Qué dragón es el más fiero?', 'machine', 'draft')")
    api = TestClient(create_app(store=pasado, settings=Settings()))
    got = api.get("/past-votes", params={"period": "2026-07-01", "lang": "es"})
    assert got.status_code == 200 and got.json()["results"][0]["title"] == "¿Qué dragón es el más fiero?"
    # Es una lectura pública: la segunda vez sale de memoria.
    assert api.get("/past-votes", params={"period": "2026-07-01", "lang": "es"}).headers["X-VR-Cache"] == "hit"
