"""La despedida de un ranking archivado (decisión del 15 de diciembre de 2026).

- La cuenta atrás de su tema empieza al archivar, no cuando se recalcula el
  ranking general, y nunca queda en el pasado.
- Un ranking archivado deja de recibir votos desde el instante del archivo.
- Cuando el tema sale, las posiciones y la historia del ranking general se
  recalculan en ese momento, sin esperar al siguiente voto.
"""

import time
from datetime import datetime, timedelta, timezone

from voteranking_indexer import catalog, engine, paradigma
from voteranking_indexer.engine import Rules
from voteranking_indexer.store import Store

from conftest import DAY, HOUR, add_topic, cat, vote
from test_portada import GC, GR, general_vote, portada  # noqa: F401  (portada es un fixture)
from test_rebuild import derived

FAREWELL = timedelta(hours=paradigma.FAREWELL_HOURS)


def _kaiju(conn) -> int:
    return catalog.ranking_id(conn, "kaiju", "most-fearsome")


def _leaves_at(conn):
    return conn.execute(
        "SELECT rc.retired_at FROM ranking_candidates rc JOIN nodes n ON n.id = rc.node_id "
        "JOIN rankings r ON r.id = rc.ranking_id WHERE r.slug = %s AND n.slug = 'cat-kaiju'",
        (GR,),
    ).fetchone()["retired_at"]


def _at(unix: int) -> datetime:
    return datetime.fromtimestamp(unix, timezone.utc)


def test_the_countdown_starts_when_the_ranking_is_archived(store, portada, pool):
    archived = _at(portada - 2 * HOUR)
    with pool.connection() as conn:
        # Sin recalcular el ranking general: la cuenta atrás ya corre.
        assert catalog.archive_ranking(conn, _kaiju(conn), at=archived) == archived
        assert _leaves_at(conn) == archived + FAREWELL
        # Archivar otra vez no la reinicia.
        catalog.archive_ranking(conn, _kaiju(conn), at=archived + timedelta(days=1))
        assert _leaves_at(conn) == archived + FAREWELL
        catalog.sync_general(conn)
        assert _leaves_at(conn) == archived + FAREWELL
    kaiju = next(r for r in store.home()["rows"] if r["candidate"] == cat("kaiju"))
    assert kaiju["leaves_at"] == int((archived + FAREWELL).timestamp())


def test_archiving_from_the_catalog_also_starts_it_at_once(pool, portada):
    with pool.connection() as conn:
        add_topic(conn, "kaiju", "most-fearsome", "¿Qué kaiju es el más temible?", status="archived")
        archived_at = conn.execute("SELECT archived_at FROM rankings WHERE id = %s",
                                   (_kaiju(conn),)).fetchone()["archived_at"]
        assert _leaves_at(conn) == archived_at + FAREWELL
        # Si vuelve antes de que termine, la despedida se cancela en ese momento.
        add_topic(conn, "kaiju", "most-fearsome", "¿Qué kaiju es el más temible?", status="voting")
        assert _leaves_at(conn) is None


def test_a_late_countdown_never_ends_in_the_past(pool, portada):
    """Si el archivo se hizo a mano y nadie calculó la despedida a tiempo, el
    tema sale cuando se calcula, nunca antes: no se le quitan votos que ya contaron."""
    with pool.connection() as conn:
        conn.execute("UPDATE rankings SET status = 'archived' WHERE slug = 'most-fearsome'")
        conn.execute("UPDATE rankings SET archived_at = now() - interval '100 hours' "
                     "WHERE slug = 'most-fearsome'")
    with pool.connection() as conn:
        catalog.sync_general(conn)
        leaves, now = _leaves_at(conn), conn.execute("SELECT now() AS t").fetchone()["t"]
    assert leaves >= now


def test_an_archived_ranking_takes_no_more_votes(store, portada, pool):
    archived = _at(portada - DAY)
    kaiju_vote = lambda tx, who, at: vote(tx, who, "godzilla", at, community="kaiju", ranking="most-fearsome")  # noqa: E731
    store.record_vote(kaiju_vote("A", "w1", portada - 2 * DAY))
    with pool.connection() as conn:
        catalog.archive_ranking(conn, _kaiju(conn), at=archived)
    store.record_vote(kaiju_vote("B", "w2", portada - HOUR))
    late = store.vote_verdict("B")
    assert (late["accepted"], late["reason"]) == (False, engine.ARCHIVED_RANKING)
    assert store.vote_verdict("A")["accepted"]
    # Reconstruir da lo mismo: el voto de antes del archivo cuenta, el de después no.
    store.rebuild()
    assert store.vote_verdict("A")["accepted"]
    assert store.vote_verdict("B")["reason"] == engine.ARCHIVED_RANKING


def _history(pool) -> list[tuple]:
    with pool.connection() as conn:
        rows = conn.execute(
            "SELECT n.slug, ph.at, ph.position, ph.votes, ph.tx_hash FROM position_history ph "
            "JOIN seasons s ON s.id = ph.season_id JOIN rankings r ON r.id = s.ranking_id "
            "JOIN ranking_candidates rc ON rc.id = ph.candidate_id JOIN nodes n ON n.id = rc.node_id "
            "WHERE r.slug = %s ORDER BY ph.id",
            (GR,),
        ).fetchall()
    return [(r["slug"], r["at"], r["position"], int(r["votes"]), r["tx_hash"]) for r in rows]


def _standings(pool) -> list[tuple]:
    with pool.connection() as conn:
        rows = conn.execute(
            "SELECT n.slug, st.position FROM standings st JOIN seasons s ON s.id = st.season_id "
            "JOIN rankings r ON r.id = s.ranking_id JOIN ranking_candidates rc ON rc.id = st.candidate_id "
            "JOIN nodes n ON n.id = rc.node_id WHERE r.slug = %s ORDER BY st.position",
            (GR,),
        ).fetchall()
    return [(r["slug"], r["position"]) for r in rows]


def test_when_the_topic_leaves_positions_and_history_update_at_once(store, portada, pool):
    now = portada
    store.ingest("xrpl-testnet", [
        general_vote("G1", "w1", cat("kaiju"), now - 5 * DAY),
        general_vote("G2", "w2", cat("kaiju"), now - 5 * DAY + 60),
        general_vote("G3", "w3", cat("wizards"), now - 5 * DAY + 120),
    ], None)
    assert _standings(pool) == [(cat("kaiju"), 1), (cat("wizards"), 2), (cat("drivers"), 3)]
    archived = _at(now - 4 * DAY)
    with pool.connection() as conn:
        catalog.archive_ranking(conn, _kaiju(conn), at=archived)
    leaves = archived + FAREWELL
    assert leaves < _at(now)

    # El lector vuelve a mirar la cadena (sin votos nuevos): la salida se anota sola.
    reader = Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=HOUR), cursor_save_seconds=3600)
    reader.ingest("xrpl-testnet", [], None)
    assert _standings(pool) == [(cat("wizards"), 1), (cat("drivers"), 2)]
    assert _history(pool)[-2:] == [(cat("wizards"), leaves, 1, 1, None), (cat("drivers"), leaves, 2, 0, None)]

    # El siguiente voto solo anota lo que cambió por él.
    reader.ingest("xrpl-testnet", [general_vote("G4", "w4", cat("drivers"), int(time.time()) - HOUR)], None)
    assert _history(pool)[-1][0] == cat("drivers") and _history(pool)[-1][4] == "G4"
    assert all(h[4] in ("G4", None) for h in _history(pool) if h[1] > leaves)

    # Reconstruir de golpe da exactamente lo mismo, en el mismo orden.
    before = derived(pool)
    reader.rebuild()
    assert derived(pool) == before
