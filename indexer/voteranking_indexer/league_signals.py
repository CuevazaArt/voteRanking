"""Lo que se mide de la liga de agentes, para el equipo (docs/LIGA_DE_AGENTES.md).

El fundador adoptó cinco señales para seguir o parar, y pidió telemetría: cuánto
participan, cuántos votos se dictan, cuánto tarda un tema en juntar los votos que lo
validan y si los agentes siguen al que va ganando.

Aquí no se mide a ninguna persona: todo sale de votos que ya son públicos en la red, de
conteos y de la medición con permiso que el sitio ya tenía (measure.py). Lo que pasa en
un tema que no se ha abierto solo entra sumado con lo demás, nunca por separado.

Los dos avisos sobre trampas (mismo origen, votos demasiado parecidos) enseñan datos y
no dan veredicto. Desde dónde es demasiado lo decide el equipo, y ese número no se
escribe aquí, que es público.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta
from itertools import combinations
from math import sqrt
from statistics import median
from typing import Iterable

from psycopg import Connection

INTEREST_DAYS = 30
PAIRS_SHOWN = 5


def _tops(votes: Counter) -> set:
    """Quién va primero. Con empate, todos los que lo comparten."""
    best = max(votes.values(), default=0)
    return {c for c, n in votes.items() if n == best} if best else set()


def read(conn: Connection, edition: dict, now: datetime, common_funders: Iterable[str] = ()) -> dict:
    agents = conn.execute("SELECT id, address, owner_address, agent_funder, owner_funder, origins_at FROM league_agents "
                          "WHERE edition_id = %s AND removed_at IS NULL ORDER BY id", (edition["id"],)).fetchall()
    ballots = conn.execute(
        "SELECT b.agent_id, b.topic_id, b.candidate_id, b.picked_by, b.cast_at, b.replaced_at, t.opened_at "
        "FROM league_ballots b JOIN league_topics t ON t.edition_id = b.edition_id AND t.topic_id = b.topic_id "
        "WHERE b.edition_id = %s AND b.accepted ORDER BY b.cast_at, b.block, b.tx_index, b.tx_hash", (edition["id"],)).fetchall()
    standing = [b for b in ballots if b["replaced_at"] is None]
    by_topic: dict[int, list[dict]] = defaultdict(list)
    for b in ballots:
        if b["opened_at"] is not None:
            by_topic[b["topic_id"]].append(b)
    voters = Counter(b["agent_id"] for b in standing)
    return {
        "owners": len(agents),
        "participation": {"voted": len(voters), "topics_per_agent": round(median(voters.values()), 1) if voters else 0,
                          "last_week": len({b["agent_id"] for b in ballots if b["cast_at"] > now - timedelta(days=7)}),
                          "moves": len(ballots) - len(standing)},
        "picked_by": {k: sum(b["picked_by"] == (k if k != "unsaid" else None) for b in standing) for k in ("owner", "agent", "unsaid")},
        "opening": _opening(edition, by_topic),
        "following": _following(by_topic),
        "same_first": _same_first(conn, by_topic),
        "origins": _origins(agents, frozenset(common_funders)),
        "alike": _alike(by_topic),
        "team": _team_work(conn, edition, now),
        "interest": _interest(conn, now),
    }


def _opening(edition: dict, by_topic: dict[int, list[dict]]) -> dict:
    """Cuántos días tardó cada tema en juntar los votos que lo validan."""
    days = sorted((v[0]["opened_at"] - edition["opens_at"]).total_seconds() / 86400 for v in by_topic.values())
    return {"topics": len(days), **{k: round(f(days), 1) if days else None for k, f in
                                    (("fastest", min), ("middle", median), ("slowest", max))}}


def _following(by_topic: dict[int, list[dict]]) -> dict:
    """De los votos que llegaron con el conteo ya a la vista, cuántos fueron para quien iba
    ganando, y cuántos se esperarían si siguieran repartidos como los que lo abrieron."""
    seen = to_leader = 0
    expected = 0.0
    for votes in by_topic.values():
        current: dict[int, int] = {}
        sealed = Counter(b["candidate_id"] for b in _at_opening(votes).values())
        for b in votes:
            if b["cast_at"] > b["opened_at"]:
                leaders = _tops(Counter(current.values()))
                seen += 1
                to_leader += b["candidate_id"] in leaders
                expected += sum(sealed[c] for c in leaders) / sealed.total()
            current[b["agent_id"]] = b["candidate_id"]
    return {"votes": seen, "to_leader": to_leader, "expected": round(expected, 1)}


def _at_opening(votes: list[dict]) -> dict[int, dict]:
    """El voto que tenía puesto cada agente en el momento de abrirse el tema."""
    return {b["agent_id"]: b for b in votes if b["cast_at"] <= b["opened_at"]}


def _same_first(conn: Connection, by_topic: dict[int, list[dict]]) -> dict:
    """En cuántos temas abiertos la liga dice lo mismo que los fans y que el panel de IA. Con
    el panel se mira también por separado lo que eligió cada agente y lo que dictó su dueño."""
    topics = list(by_topic)
    fans: dict[int, Counter] = defaultdict(Counter)
    for r in conn.execute(
        "SELECT v.topic_id, v.candidate_id, sum(v.weight)::float AS n FROM votes v JOIN seasons s ON s.id = v.season_id "
        "WHERE v.accepted AND v.replaced_at IS NULL AND v.topic_id = ANY(%s) AND s.starts_at <= now() "
        "AND (s.ends_at IS NULL OR s.ends_at > now()) GROUP BY 1, 2", (topics,)):
        fans[r["topic_id"]][r["candidate_id"]] = r["n"]
    panel: dict[int, Counter] = defaultdict(Counter)
    # El panel llega en otro cambio: si su tabla todavía no existe, no se compara.
    if conn.execute("SELECT to_regclass('ai_panel_asks') IS NOT NULL AS there").fetchone()["there"]:
        for r in conn.execute(
            "SELECT topic_id, candidate_id, count(*)::int AS n FROM ai_panel_asks a WHERE state = 'picked' AND topic_id = ANY(%s) "
            "AND round = (SELECT max(round) FROM ai_panel_asks l WHERE l.topic_id = a.topic_id AND l.season_id = a.season_id "
            "             AND l.state = 'picked') "
            "AND season_id = (SELECT max(season_id) FROM ai_panel_asks l WHERE l.topic_id = a.topic_id AND l.state = 'picked') "
            "GROUP BY 1, 2", (topics,)):
            panel[r["topic_id"]][r["candidate_id"]] = r["n"]
    out = {}
    for name, other, picked in (("fans", fans, None), ("panel", panel, None), ("panel_agent", panel, "agent"), ("panel_owner", panel, "owner")):
        compared = same = 0
        for topic, votes in by_topic.items():
            ours = _tops(Counter(b["candidate_id"] for b in votes if b["replaced_at"] is None and (picked is None or b["picked_by"] == picked)))
            theirs = _tops(other.get(topic, Counter()))
            if ours and theirs:
                compared += 1
                same += bool(ours & theirs)
        out[name] = {"topics": compared, "same": same}
    return out


def _origins(agents: list[dict], common: frozenset[str]) -> dict:
    """Agentes unidos por el dinero: la misma cuenta fondeó a sus wallets o a las de sus
    dueños, o la wallet de uno fondeó a la de otro. Se enseñan todos, desde dos."""
    parent: dict = {}

    def root(x):
        while parent.setdefault(x, x) != x:
            x = parent[x]
        return x

    for a in agents:
        for wallet in (a["address"], a["owner_address"], a["agent_funder"], a["owner_funder"]):
            if wallet and wallet not in common:
                parent[root(wallet)] = root(a["id"])
    groups: dict = defaultdict(list)
    for a in agents:
        groups[root(a["id"])].append(a["id"])
    shared = sorted((g for g in groups.values() if len(g) > 1), key=len, reverse=True)
    return {"read": sum(a["origins_at"] is not None for a in agents), "groups": shared}


def _alike(by_topic: dict[int, list[dict]]) -> list[dict]:
    """Las parejas de agentes que más coinciden al abrir los temas, comparadas con lo que
    coincidirían dos cualesquiera. Mira solo los votos sellados: a esos nadie los pudo copiar
    del conteo, así que parecerse mucho ahí dice más que parecerse después."""
    together: dict[tuple[int, int], list[tuple[bool, float]]] = defaultdict(list)
    for votes in by_topic.values():
        picks = {agent: b["candidate_id"] for agent, b in _at_opening(votes).items()}
        share = Counter(picks.values())
        chance = sum((n / len(picks)) ** 2 for n in share.values())
        for a, b in combinations(sorted(picks), 2):
            together[a, b].append((picks[a] == picks[b], chance))
    rows = []
    for (a, b), seen in together.items():
        same, expected = sum(s for s, _ in seen), sum(c for _, c in seen)
        spread = sqrt(sum(c * (1 - c) for _, c in seen))
        if same > expected and spread:
            rows.append({"agents": [a, b], "topics": len(seen), "same": same, "expected": round(expected, 1),
                         "_far": (same - expected) / spread})
    rows.sort(key=lambda r: (-r["_far"], r["agents"]))
    return [{k: v for k, v in r.items() if k != "_far"} for r in rows[:PAIRS_SHOWN]]


def _team_work(conn: Connection, edition: dict, now: datetime) -> dict:
    """Cuántas decisiones tomó el equipo y cuántos avisos esperan. Las horas no se pueden medir aquí."""
    week = now - timedelta(days=7)
    return {"actions_week": conn.execute("SELECT count(*) AS n FROM moderation_log WHERE target_kind = 'league_agent' AND at > %s",
                                         (week,)).fetchone()["n"],
            **conn.execute("SELECT count(*) FILTER (WHERE r.created_at > %s)::int AS reports_week, "
                           "count(*) FILTER (WHERE r.resolved_at IS NULL)::int AS reports_open FROM league_reports r "
                           "JOIN league_agents a ON a.id = r.agent_id WHERE a.edition_id = %s", (week, edition["id"])).fetchone()}


def _interest(conn: Connection, now: datetime) -> dict:
    """De los visitantes que dieron permiso, cuántos entraron a la liga y cuántos abrieron el
    panel de IA (si ya existe), entre quienes vieron la página de un tema."""
    row = conn.execute(
        "SELECT count(DISTINCT visitor_hash)::int AS visitors, "
        "count(DISTINCT visitor_hash) FILTER (WHERE name = 'page_view' AND path ~ '^/[a-z]{2}/agents-league(/|$)')::int AS league, "
        "count(DISTINCT visitor_hash) FILTER (WHERE name = 'ai_panel_open')::int AS panel, "
        "count(DISTINCT visitor_hash) FILTER (WHERE name = 'page_view' AND path ~ '^/[a-z]{2}/topic/')::int AS topics "
        "FROM measure_events WHERE created_at > %s", (now - timedelta(days=INTEREST_DAYS),)).fetchone()
    return {"days": INTEREST_DAYS, **row}
