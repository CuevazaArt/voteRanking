"""El orden oficial sale solo de los votos gratis, uno por fan (migración 0120).

Juan, 27 de diciembre de 2026: "Solo los gratis". Pagar se puede y se ve, pero no
mueve lugares, empates, campeones ni ningún otro orden del sitio.
"""

from datetime import datetime, timedelta, timezone

import pytest

from voteranking_indexer import engine
from voteranking_indexer.duels import Duels
from voteranking_indexer.forum import Forum
from voteranking_indexer.missions import Missions
from voteranking_indexer.store import Store

from conftest import load, table, ts, verdicts, vote


def boosts(wallet, candidate, start, n=10, prefix="B"):
    """Los `n` primeros votos pagados de una wallet, cada uno a su precio."""
    at = ts(start)
    return [vote(f"{prefix}{i}", wallet, candidate, at + i * 60, amount=1000 * (i + 1) ** 2) for i in range(n)]


@pytest.fixture
def comprado(store, magos):
    """Un fan da su voto a dumbledore y le paga diez más; dos fans votan por merlin."""
    store.ingest("xrpl-testnet", [
        vote("D", "rica", "dumbledore", "2026-08-01 09:00"), *boosts("rica", "dumbledore", "2026-08-01 09:10"),
        vote("M1", "w1", "merlin", "2026-08-02 10:00"), vote("M2", "w2", "merlin", "2026-08-02 11:00"),
    ], 5)
    assert all(ok for ok, _, _ in verdicts(store.pool).values()), "los diez se aceptan y se cobran igual que antes"
    return store


def test_ten_boosts_do_not_buy_the_first_place(comprado):
    rows = comprado.ranking("most-powerful")
    assert [(r["candidate"], r["rank"], r["votes"], r["paid_votes"], r["fans"]) for r in rows] == [
        ("merlin", 1, 2, 0, 2), ("dumbledore", 2, 1, 10, 1), ("gandalf", 3, 0, 0, 0)]
    alltime = comprado.ranking("most-powerful", view="alltime")
    assert [(r["candidate"], r["votes"], r["paid_votes"], r["fans"], r["seasons"]) for r in alltime][:2] == [
        ("merlin", 2, 0, 2, 1), ("dumbledore", 1, 10, 1, 1)]
    summary = comprado.topics()[0]
    assert (summary["votes"], summary["alltime_votes"]) == (3, 3)
    # El precio sigue subiendo con lo que el candidato ya juntó.
    assert comprado.wallet_status("rica", "most-powerful")["paid_votes"] == 10


def test_boosts_do_not_break_ties(store, magos):
    """Ni por cantidad ni por llegar antes: el pago no da "su primer voto"."""
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "gandalf", "2026-08-01 10:00"),
        vote("B", "w1", "merlin", "2026-08-01 10:05", amount=1000),       # merlin recibe un pagado antes
        vote("C", "w2", "dumbledore", "2026-08-01 11:00"),
        vote("D", "w3", "merlin", "2026-08-01 12:00"),
    ], None)
    rows = store.ranking("most-powerful")
    assert [(r["candidate"], r["votes"], r["rank"], r["tied"]) for r in rows] == [
        ("gandalf", 1, 1, True), ("dumbledore", 1, 1, True), ("merlin", 1, 1, True)]
    # Con cero votos y un pagado tampoco se adelanta a quien está igual.
    store.ingest("xrpl-testnet", [vote("E", "w3", "gandalf", "2026-08-02 12:00", move=True)], None)
    assert table(store) == [("gandalf", 2), ("dumbledore", 1), ("merlin", 0)]


def test_the_history_only_moves_with_votes(comprado):
    changes = [(c["candidate"], c["position"], c["votes"], c["tx_hash"]) for c in comprado.history("most-powerful")["changes"]
               if c["tx_hash"]]
    assert {tx for *_, tx in changes} == {"D", "M1", "M2"}
    assert ("merlin", 1, 2, "M2") in changes and ("dumbledore", 2, 1, "M2") in changes


def test_the_verdict_of_a_boost_says_its_own_number(comprado):
    paid = comprado.vote_verdict("B9")
    assert (paid["kind"], paid["candidate_votes"], paid["candidate_boosts"], paid["rank"]) == ("paid", 1, 10, 2)
    own = comprado.vote_verdict("M1")
    assert (own["candidate_votes"], own["candidate_boosts"], own["rank"]) == (2, 0, 1)


def test_the_champion_and_its_fingerprint_ignore_boosts(store, magos):
    """La foto guarda los pagados aparte, y el campeón es el de los fans."""
    votes = [vote("D", "rica", "dumbledore", "2026-06-01 09:00"), *boosts("rica", "dumbledore", "2026-06-01 09:10", 3),
             vote("M1", "w1", "merlin", "2026-06-02 10:00"), vote("M2", "w2", "merlin", "2026-06-02 11:00")]
    store.ingest("xrpl-testnet", votes, None, read_at=datetime(2026, 7, 10, tzinfo=timezone.utc))
    with store.pool.connection() as conn:
        rows = conn.execute("SELECT x.position, n.slug::text, x.votes::int, x.paid_votes::int FROM season_snapshot_rows x "
                            "JOIN topic_candidates rc ON rc.id = x.candidate_id JOIN nodes n ON n.id = rc.node_id "
                            "ORDER BY x.position").fetchall()
        assert conn.execute("SELECT total_votes::int AS n FROM season_snapshots").fetchone()["n"] == 3
    assert [tuple(r.values()) for r in rows] == [(1, "merlin", 2, 0), (2, "dumbledore", 1, 3), (3, "gandalf", 0, 0)]
    photo = store.topic_info("most-powerful")["seasons"][0]["snapshot_hash"]
    store.rebuild()
    store.close_due_seasons(datetime(2026, 7, 10, tzinfo=timezone.utc))
    assert store.topic_info("most-powerful")["seasons"][0]["snapshot_hash"] == photo


def test_no_order_of_the_site_can_be_bought(store, pool):
    """La lista de temas y las tendencias: el tema con más fans va antes que el más pagado."""
    now = datetime.now(timezone.utc).replace(microsecond=0)
    with pool.connection() as conn:
        load(conn, {"nodes": [{"kind": "galaxy", "slug": "g"}, {"kind": "candidate", "slug": "a"}, {"kind": "candidate", "slug": "b"}],
                    "topics": [{"galaxy": "g", "slug": s, "title": s, "status": "consolidated",
                                "joined_at": "2026-05-01T00:00:00Z", "candidates": ["a", "b"],
                                "seasons": [{"number": 1, "starts_at": "2026-06-01T00:00:00Z"}]} for s in ("loved", "paid")]})
    at = int((now - timedelta(minutes=30)).timestamp())
    store.ingest("xrpl-testnet", [
        vote("P", "rica", "a", at, topic="paid"),
        *(vote(f"X{i}", "rica", "a", at + i + 1, amount=1000 * (i + 1) ** 2, topic="paid") for i in range(10)),
        vote("L1", "w1", "a", at, topic="loved"), vote("L2", "w2", "b", at, topic="loved"),
    ], None)
    assert [(t["topic"], t["votes"]) for t in store.topics()] == [("loved", 2), ("paid", 1)]
    assert [(t["topic"], t["recent_votes"], t["recent_fans"], t["votes"]) for t in store.trends()["topics"]] == [
        ("loved", 2, 2, 2), ("paid", 1, 1, 1)]


def test_the_weekly_duel_is_won_with_votes(store, magos, pool):
    forum = Forum(pool)
    row = {"thread_id": None, "opens_at": datetime(2026, 8, 1, tzinfo=timezone.utc)}
    store.ingest("xrpl-testnet", [
        vote("D", "rica", "dumbledore", "2026-08-01 09:00"), *boosts("rica", "dumbledore", "2026-08-01 09:10", 4),
        vote("M1", "w1", "merlin", "2026-08-02 10:00"), vote("M2", "w2", "merlin", "2026-08-02 11:00")], None)
    with pool.connection() as conn:
        ids = {r["slug"]: r["id"] for r in conn.execute(
            "SELECT n.slug::text, rc.id FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id")}
        tally = Duels(pool, forum)._count(conn, {**row, "left_id": ids["merlin"], "right_id": ids["dumbledore"]},
                                          datetime(2026, 8, 8, tzinfo=timezone.utc))
    assert (tally["left"], tally["right"]) == (2, 1)


def test_an_old_base_is_recounted_once_when_the_reader_starts(comprado, magos):
    """Lo guardado con la regla de antes (posiciones e historia) se rehace solo al arrancar."""
    pool, before = comprado.pool, _saved(comprado.pool)
    assert ("merlin", 1, 2) in before["standings"]
    with pool.connection() as conn:  # como lo dejaba la regla de antes
        assert not engine.stale_order(conn)
        conn.execute("UPDATE standings SET position = 1, votes = 11 WHERE votes = 1")
        conn.execute("UPDATE position_history SET votes = votes + 10 WHERE votes = 1")
        assert engine.stale_order(conn)
    Store(pool, comprado.rules)
    assert _saved(pool) == before


def test_reading_and_rebuilding_agree(comprado):
    before = _saved(comprado.pool)
    comprado.rebuild()
    assert _saved(comprado.pool) == before


def test_a_boost_still_feeds_its_missions(store, magos, pool):
    """Las piezas de Trove no cambian aquí: un pagado sigue sumando en Escalar y Reparar,
    aunque ya no sea él quien sube al candidato."""
    store.ingest("xrpl-testnet", [
        vote("A", "w1", "merlin", "2026-08-01 10:00"), vote("B", "w2", "merlin", "2026-08-01 10:05"),
        vote("C", "me", "merlin", "2026-08-01 10:10"),
        vote("D", "me", "dumbledore", "2026-08-01 11:00", amount=1000),    # el último, en cero
        vote("E", "w3", "dumbledore", "2026-08-01 12:00"),                 # con este voto pasa a gandalf
    ], None)
    with pool.connection() as conn:
        mine = {v["kind"]: v for v in Missions(pool, "xrpl-testnet")._read_votes(conn, "me", datetime(2026, 9, 1, tzinfo=timezone.utc)).votes}
    assert mine["paid"]["fewest"] is True
    assert mine["paid"]["climbed_at"] == datetime(2026, 8, 1, 12, tzinfo=timezone.utc)
    assert mine["free"]["climbed_at"] is None


def test_the_seals_of_trove_count_votes_not_boosts(store, magos, pool):
    """El sello de una temporada dice cuántos votos dio, y el del tema, quién es su favorito."""
    store.ingest("xrpl-testnet", [
        vote("A", "me", "merlin", "2026-06-01 10:00"), vote("B", "me", "dumbledore", "2026-06-01 11:00", amount=1000),
        vote("C", "me", "dumbledore", "2026-06-01 12:00", amount=4000)], None)
    missions, now = Missions(pool, "xrpl-testnet"), datetime(2026, 7, 10, tzinfo=timezone.utc)
    with pool.connection() as conn:
        found = missions._read_votes(conn, "me", now)
    assert len(found.votes) == 3
    [seal] = missions._seasons(found, {}, {}, now).values()
    [stamp] = missions._stamps(found).values()
    assert (seal["votes"], seal["topics"]) == (1, 1)
    assert (stamp["votes"], stamp["candidate"]) == (1, "merlin")


def _saved(pool) -> dict:
    with pool.connection() as conn:
        return {
            "standings": [tuple(r.values()) for r in conn.execute(
                "SELECT n.slug::text, st.position, st.votes::int FROM standings st JOIN topic_candidates rc ON rc.id = st.candidate_id "
                "JOIN nodes n ON n.id = rc.node_id ORDER BY st.season_id, st.position")],
            "history": [tuple(r.values()) for r in conn.execute(
                "SELECT season_id, candidate_id, at, position, votes::int, tx_hash FROM position_history ORDER BY id")],
        }
