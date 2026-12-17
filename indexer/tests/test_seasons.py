"""Temporadas: voto vigente contra histórico, fotos, historia y miembros nuevos."""

import hashlib
from datetime import datetime, timezone

import psycopg
import pytest

from voteranking_indexer import catalog, engine

from conftest import table, ts, verdicts, vote


def june_and_july(store, read_at=None):
    """Temporada 1 (junio): merlin 2, gandalf 1. Temporada 2 (julio en adelante): gandalf 2."""
    store.ingest("xrpl-testnet", [
        vote("J1", "w1", "merlin", "2026-06-02 10:00"),
        vote("J2", "w2", "merlin", "2026-06-03 10:00"),
        vote("J3", "w3", "gandalf", "2026-06-04 10:00"),
        vote("J4", "w1", "merlin", "2026-06-05 10:00", amount=1000),   # pagado
        vote("J5", "w2", "gandalf", "2026-06-06 10:00", move=True),    # w2 se cambia a gandalf
        vote("K1", "w1", "gandalf", "2026-07-02 10:00"),               # temporada nueva: gratis otra vez
        vote("K2", "w2", "gandalf", "2026-07-03 10:00"),
        vote("K3", "w1", "dumbledore", "2026-07-04 10:00", amount=1000),
    ], None, read_at=read_at)


def test_today_against_alltime(store, magos):
    june_and_july(store)
    # Cada temporada el voto gratis se renueva y el costo vuelve a empezar.
    assert verdicts(store.pool)["K1"] == (True, None, "free")
    assert verdicts(store.pool)["K3"] == (True, None, "paid")
    # Hoy: solo lo vigente de la temporada que corre.
    assert table(store) == [("gandalf", 2), ("dumbledore", 1), ("merlin", 0)]
    # La temporada 1 quedó como terminó: el voto que w2 movió cuenta donde acabó.
    assert table(store, season=1) == [("merlin", 2), ("gandalf", 2), ("dumbledore", 0)]
    # Histórico: la suma de lo vigente de cada temporada.
    assert table(store, view="alltime") == [("gandalf", 4), ("merlin", 2), ("dumbledore", 1)]
    alltime = {r["candidate"]: r for r in store.ranking("wizards", "most-powerful", view="alltime")}
    assert (alltime["gandalf"]["seasons"], alltime["gandalf"]["fans"]) == (2, 3)
    summary = store.rankings()[0]
    assert (summary["votes"], summary["alltime_votes"]) == (3, 7)


def test_season_snapshot_can_be_recomputed_by_anyone(store, magos):
    # Mientras el lector no ha pasado del fin de junio, la temporada 1 no tiene foto.
    june_and_july(store, read_at=datetime(2026, 6, 30, tzinfo=timezone.utc))
    assert store.ranking_info("wizards", "most-powerful")["seasons"][0]["snapshot_hash"] is None
    # Cuando ya leyó más allá del cierre, la foto se toma sola (una sola vez).
    store.ingest("xrpl-testnet", [vote("K4", "w4", "merlin", "2026-07-09 10:00")], None,
                 read_at=datetime(2026, 7, 10, tzinfo=timezone.utc))
    assert store.close_due_seasons(datetime(2026, 7, 10, tzinfo=timezone.utc)) == 0
    info = store.ranking_info("wizards", "most-powerful")
    first, second = info["seasons"]
    expected = "\n".join([
        "voteRanking/foto/v1|wizards|most-powerful|1|2026-06-01T00:00:00+00:00|2026-07-01T00:00:00+00:00",
        "1|merlin|2|1|1|1",       # posición|candidato|votos|gratis|pagados|fans
        "2|gandalf|2|2|0|2",
        "3|dumbledore|0|0|0|0",
    ])
    assert first["snapshot_hash"] == hashlib.sha256(expected.encode()).hexdigest()
    assert first["total_votes"] == 4
    assert second["snapshot_hash"] is None  # la temporada 2 sigue abierta

    # Un voto de junio que se lee tarde entra a su temporada y la foto se rehace.
    store.ingest("xrpl-testnet", [vote("J9", "w9", "dumbledore", "2026-06-20 10:00")], None)
    redone = store.ranking_info("wizards", "most-powerful")["seasons"][0]
    assert redone["snapshot_hash"] != first["snapshot_hash"] and redone["total_votes"] == 5


def test_position_history(store, magos):
    june_and_july(store)
    history = store.history("wizards", "most-powerful", season=1)
    changes = [(c["candidate"], c["position"], c["votes"], c["tx_hash"]) for c in history["changes"]]
    assert changes == [
        # Inicio de la temporada: los fundadores, en orden de entrada.
        ("merlin", 1, 0, None), ("gandalf", 2, 0, None), ("dumbledore", 3, 0, None),
        ("merlin", 1, 1, "J1"),
        ("merlin", 1, 2, "J2"),
        ("gandalf", 2, 1, "J3"),
        ("merlin", 1, 3, "J4"),
        # w2 mueve su voto: merlin baja a 2 votos y gandalf sube a 2. Empatan;
        # entraron juntos al ranking, así que gana quien recibió antes su primer voto.
        ("merlin", 1, 2, "J5"), ("gandalf", 2, 2, "J5"),
    ]
    assert history["changes"][0]["at"] == ts("2026-06-01 00:00")
    assert store.history("wizards", "most-powerful")["season"] == 2


def test_new_member_starts_at_the_bottom(store, magos, pool):
    """Una ronda nueva suma a zatanna a media temporada: entra al final."""
    with pool.connection() as conn:
        rid = catalog.ranking_id(conn, "wizards", "most-powerful")
        round_id = catalog.add_round(conn, rid, 2, "2026-07-10T00:00:00Z", "2026-07-20T00:00:00Z")
        catalog.add_candidate(conn, rid, "zatanna", "2026-08-01T00:00:00Z", round_id)
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "gandalf", "2026-07-05 10:00"),
        vote("B", "w2", "zatanna", "2026-07-20 10:00"),    # aún no era miembro
        vote("C", "w3", "zatanna", "2026-08-02 10:00"),
        vote("D", "w4", "zatanna", "2026-08-03 10:00"),
    ], None)
    assert verdicts(pool)["B"] == (False, engine.NOT_YET_MEMBER, None)
    assert table(store) == [("zatanna", 2), ("gandalf", 1), ("merlin", 0), ("dumbledore", 0)]
    changes = [(c["candidate"], c["position"], c["votes"], c["at"])
               for c in store.history("wizards", "most-powerful")["changes"]]
    # Su historia empieza el día que entró, en el último lugar.
    assert ("zatanna", 4, 0, ts("2026-08-01 00:00")) in changes
    assert changes.index(("zatanna", 4, 0, ts("2026-08-01 00:00"))) < changes.index(
        ("zatanna", 2, 1, ts("2026-08-02 10:00")))
    # En el histórico, con cero votos, también queda detrás de los fundadores.
    assert [r["candidate"] for r in store.ranking("wizards", "most-powerful", season=1)] == [
        "merlin", "gandalf", "dumbledore"]


def test_seasons_cannot_overlap(magos, pool):
    with pytest.raises(psycopg.errors.ExclusionViolation):
        with pool.connection() as conn:
            rid = catalog.ranking_id(conn, "wizards", "most-powerful")
            catalog.add_season(conn, rid, 3, "2026-06-15T00:00:00Z", "2026-06-20T00:00:00Z")
    # Una temporada abierta se puede cerrar poniéndole fecha de fin, y entonces cabe la siguiente.
    with pool.connection() as conn:
        rid = catalog.ranking_id(conn, "wizards", "most-powerful")
        catalog.add_season(conn, rid, 2, "2026-07-01T00:00:00Z", "2027-01-01T00:00:00Z")
        catalog.add_season(conn, rid, 3, "2027-01-01T00:00:00Z")
