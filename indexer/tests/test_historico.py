"""El histórico de votaciones terminadas (pasadas.py, docs/HISTORICO.md), contra PostgreSQL de verdad."""

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app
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
    api = TestClient(create_app(store=pasado))
    got = api.get("/past-votes", params={"period": "2026-07-01", "lang": "es"})
    assert got.status_code == 200 and got.json()["results"][0]["title"] == "¿Qué dragón es el más fiero?"
    # Es una lectura pública: la segunda vez sale de memoria.
    assert api.get("/past-votes", params={"period": "2026-07-01", "lang": "es"}).headers["X-VR-Cache"] == "hit"


# ---- Un reinicio de la red de pruebas ----

LATER = datetime(2026, 8, 6, tzinfo=timezone.utc)


def same_but_saved(before: dict) -> dict:
    return {**before, "results": [{**r, "saved": True} for r in before["results"]]}


def test_the_results_survive_a_network_restart(pasado):
    """Decisión de Juan (21 dic 2026): los resultados se guardan aparte."""
    june, july = past_votes(pasado.pool, "2026-06-01"), past_votes(pasado.pool, "2026-07-01")
    life = past_votes(pasado.pool, community="dragons", ranking="fiercest")
    assert not any(r["saved"] for r in june["results"] + july["results"])
    pasado.forget_chain()
    assert past_votes(pasado.pool, "2026-06-01") == same_but_saved(june)
    # El lector relee la red nueva, que está vacía: cierra otra vez todo, en cero.
    pasado.close_due_seasons(LATER)
    with pasado.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM season_snapshots WHERE total_votes = 0").fetchone()["n"] >= 4
    for _ in range(2):  # y un segundo reinicio tampoco lo borra
        assert past_votes(pasado.pool, "2026-06-01") == same_but_saved(june)
        assert past_votes(pasado.pool, "2026-07-01") == same_but_saved(july)
        assert past_votes(pasado.pool, community="dragons", ranking="fiercest") == same_but_saved(life)
        pasado.forget_chain()
        pasado.close_due_seasons(LATER)
    # La página del ranking enseña la misma huella que El Archivo.
    seasons = pasado.ranking_info("wizards", "most-powerful")["seasons"]
    assert seasons[0]["snapshot_hash"] == june["results"][0]["hash"] and seasons[0]["total_votes"] == 3


def test_reading_the_same_network_again_goes_back_to_its_own_results(pasado):
    """`resync` sin reinicio: la red vuelve a dar los votos y su foto manda."""
    before = past_votes(pasado.pool, "2026-07-01")
    pasado.forget_chain()
    pasado.ingest("xrpl-testnet", [
        vote("D3", "w3", "smaug", "2026-07-05 10:00", ranking="fiercest", community="dragons")], None, read_at=LATER)
    after = past_votes(pasado.pool, "2026-07-01")
    assert [(r["saved"], r["rows"][0]["candidate"]) for r in after["results"]] == [(False, "smaug")]
    # Lo que ya no volvió sigue guardado, y olvidar otra vez guarda lo más nuevo.
    assert all(r["saved"] for r in past_votes(pasado.pool, "2026-06-01")["results"])
    pasado.forget_chain()
    again = past_votes(pasado.pool, "2026-07-01")["results"][0]
    assert again["saved"] and again["rows"][0]["candidate"] == "smaug" and len(again["rows"]) == 2
    assert again["hash"] != before["results"][0]["hash"]


def test_what_is_saved_names_no_wallet(pasado):
    pasado.forget_chain()
    with pasado.pool.connection() as conn:
        columns = {r["column_name"] for r in conn.execute(
            "SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() "
            "AND table_name LIKE 'saved\\_%%'").fetchall()}
    assert columns and not any("wallet" in c or "address" in c or "tx" in c for c in columns)
