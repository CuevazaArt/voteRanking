"""El conteo de la liga de agentes (league.py, docs/LIGA_DE_AGENTES.md).

Va aparte del de los fans (engine.py) a propósito: ninguna función de aquí escribe en
`votes`, `standings`, `chain_votes` ni `wallets`, y el motor no lee nada de la liga.

Los votos salen de la copia entera de cada transacción (`chain_transactions`, tercera
regla de uso del ledger): el lector ya la guarda y aquí solo se mira si la nota es la
de la liga y la mandó la wallet de un agente registrado.

Cada tema se cuenta repasando todos sus votos desde el principio, igual al llegar un
voto que al reconstruir: así las dos cosas dan siempre lo mismo. Son pocos (un voto por
agente y tema, más los cambios), y repasarlos cuesta menos que llevar la cuenta a mano.
"""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Iterable

from psycopg import Connection

from .chains import ChainCopy
from .chains.xrpl import read_payment
from .forum import BANNED_SQL
from .memo import MEMO_TYPE_LEAGUE, parse_league_memo

# Por qué un voto de la liga no contó. Lo ve el dueño del agente.
NOT_YET = "not_registered_yet"        # se firmó antes de registrar al agente
OUT_OF_DATE = "league_closed"         # llegó con la edición ya cerrada
PAYMENT_FAILED = "payment_failed"     # la red no cumplió el pago
UNKNOWN_TOPIC = "unknown_topic"
ARCHIVED_TOPIC = "archived_topic"
GROUP_TOPIC = "grouping_topic"        # agrupa a sus hermanos por región: se vota en ellos
UNKNOWN_CANDIDATE = "unknown_candidate"
NOT_IN_TOPIC = "candidate_left"       # todavía no entraba, o ya salió del tema
WITHDRAWN = "agent_withdrawn"
REMOVED = "agent_removed"             # el equipo sacó al agente
BANNED = "banned"                     # su wallet o la de su dueño fue expulsada
SAME_CANDIDATE = "same_candidate"
COOLDOWN = "cooldown"                 # cambió su voto antes de tiempo

# La hora de un ledger se redondea hacia abajo (hasta 10 segundos en XRPL): el primer
# voto de un agente recién registrado puede traer una hora un poco anterior.
CLOCK_MARGIN = timedelta(seconds=15)


def live_edition(conn: Connection) -> dict | None:
    return conn.execute("SELECT * FROM league_editions WHERE closed_at IS NULL").fetchone()


def ingest(conn: Connection, copies: Iterable[ChainCopy], as_of: datetime | None, left: bool = False) -> bool:
    """Lo que el lector hace con la liga en cada lectura. True si algo cambió.

    Sin edición abierta (así está la liga mientras siga apagada) hace una sola consulta.
    `left`: algún candidato acaba de salir de su tema, y sus votos se liberan."""
    edition = live_edition(conn)
    if edition is None:
        return False
    found = [{"chain": c.chain, "tx_hash": c.tx_hash, "block": c.block, "tx_index": c.index,
              "close_time": datetime.fromtimestamp(c.close_time, timezone.utc), "entry": c.entry}
             for c in copies if c.note == MEMO_TYPE_LEAGUE]
    touched = _store(conn, edition, found)
    if left:
        touched |= _all_topics(conn, edition)
    for topic in touched:
        recount(conn, edition, topic, as_of)
    return close_due(conn, edition, as_of) or bool(touched)


def rebuild(conn: Connection, as_of: datetime | None) -> None:
    """Vuelve a calcular la edición abierta desde la copia de la red. Las cerradas no se tocan."""
    edition = live_edition(conn)
    if edition is None:
        return
    conn.execute("DELETE FROM league_ballots WHERE edition_id = %s", (edition["id"],))
    conn.execute("DELETE FROM league_topics WHERE edition_id = %s", (edition["id"],))
    _store(conn, edition, _copied(conn, edition))
    recount_all(conn, edition, as_of)
    close_due(conn, edition, as_of)


def forget(conn: Connection) -> None:
    """La red de pruebas se reinició: la edición abierta empieza de cero en la nueva. Los
    agentes siguen registrados, y los resultados de las ediciones cerradas también."""
    edition = live_edition(conn)
    if edition is not None:
        conn.execute("DELETE FROM league_ballots WHERE edition_id = %s", (edition["id"],))
        conn.execute("DELETE FROM league_topics WHERE edition_id = %s", (edition["id"],))


def read_agent(conn: Connection, edition: dict, address: str, as_of: datetime | None) -> None:
    """Al registrar a un agente: si su primer voto ya se había leído, se guarda ahora."""
    for topic in _store(conn, edition, _copied(conn, edition, address)):
        recount(conn, edition, topic, as_of)


def recount_all(conn: Connection, edition: dict, as_of: datetime | None) -> None:
    for topic in _all_topics(conn, edition):
        recount(conn, edition, topic, as_of)


def _all_topics(conn: Connection, edition: dict) -> set[str]:
    return {r["topic"] for r in conn.execute(
        "SELECT DISTINCT topic FROM league_ballots WHERE edition_id = %s", (edition["id"],))}


def _copied(conn: Connection, edition: dict, address: str | None = None) -> list[dict]:
    return conn.execute(
        "SELECT chain, tx_hash, block, tx_index, close_time, entry FROM chain_transactions "
        "WHERE note = %(note)s AND reset_id IS NULL AND close_time >= %(from)s "
        "AND (%(who)s::text IS NULL OR COALESCE(entry -> 'tx_json', entry -> 'tx') ->> 'Account' = %(who)s)",
        {"note": MEMO_TYPE_LEAGUE, "from": edition["opens_at"] - CLOCK_MARGIN, "who": address}).fetchall()


def _store(conn: Connection, edition: dict, found: list[dict]) -> set[str]:
    """Guarda los votos de agentes registrados, sin juzgarlos. Devuelve sus temas."""
    if not found:
        return set()
    agents = {(a["chain"], a["address"]): a["id"] for a in conn.execute(
        "SELECT id, chain, address FROM league_agents WHERE edition_id = %s", (edition["id"],))}
    touched = set()
    for tx in found:
        paid = read_payment(tx["entry"])
        agent = agents.get((tx["chain"], paid["wallet"])) if paid else None
        said = parse_league_memo(paid["memos"]) if agent is not None else None
        if said is None:
            continue
        topic, candidate, by = said
        if conn.execute(
            "INSERT INTO league_ballots (chain, tx_hash, edition_id, agent_id, cast_at, block, tx_index, topic, "
            "candidate, picked_by, paid) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (tx["chain"], tx["tx_hash"], edition["id"], agent, tx["close_time"], tx["block"], tx["tx_index"],
             topic, candidate, by, paid["amount"] > 0)).rowcount:
            touched.add(topic)
    return touched


def recount(conn: Connection, edition: dict, topic: str, as_of: datetime | None) -> None:
    """Juzga todos los votos de un tema, en el orden de la red, y anota cuántos agentes
    tienen su voto puesto y cuál fue el que lo abrió."""
    until = min(as_of or edition["closes_at"], edition["closes_at"])
    info = conn.execute(
        "SELECT r.id, r.archived_at, "
        "EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL) AS groups "
        "FROM topics r WHERE r.slug = %s", (topic,)).fetchone()
    field = {c["slug"]: c for c in conn.execute(
        "SELECT n.slug::text AS slug, rc.id, rc.joined_at, rc.retired_at FROM topic_candidates rc "
        "JOIN nodes n ON n.id = rc.node_id WHERE rc.topic_id = %s", (info["id"] if info else None,))}
    ballots = conn.execute(
        "SELECT b.chain, b.tx_hash, b.agent_id, b.cast_at, b.candidate, b.paid, a.joined_at, a.withdrawn_at, a.removed_at, "
        + BANNED_SQL.format(c="a.chain", a="a.address") + " OR "
        + BANNED_SQL.format(c="a.chain", a="a.owner_address") + " OR EXISTS (SELECT 1 FROM funder_blacklist fb "
        "WHERE fb.chain = a.chain AND fb.funder IN (a.agent_funder, a.owner_funder)) AS banned "
        "FROM league_ballots b JOIN league_agents a ON a.id = b.agent_id WHERE b.edition_id = %s AND b.topic = %s "
        "ORDER BY b.cast_at, b.chain, b.block, b.tx_index, b.tx_hash", (edition["id"], topic)).fetchall()
    cooldown = timedelta(seconds=edition["move_cooldown_seconds"])
    standing: dict[int, dict] = {}   # el voto puesto de cada agente
    verdicts: list[dict] = []
    opened_at = None
    for b in ballots:
        choice, before = field.get(b["candidate"]), standing.get(b["agent_id"])
        at = b["cast_at"]
        reason = None
        if not b["paid"]:
            reason = PAYMENT_FAILED
        elif b["removed_at"] is not None:
            reason = REMOVED
        elif b["banned"]:
            reason = BANNED
        elif at < b["joined_at"] - CLOCK_MARGIN:
            reason = NOT_YET
        elif at >= edition["closes_at"]:
            reason = OUT_OF_DATE
        elif b["withdrawn_at"] is not None and at >= b["withdrawn_at"]:
            reason = WITHDRAWN
        elif info is None:
            reason = UNKNOWN_TOPIC
        elif info["archived_at"] is not None and info["archived_at"] <= at:
            reason = ARCHIVED_TOPIC
        elif info["groups"]:
            reason = GROUP_TOPIC
        elif choice is None:
            reason = UNKNOWN_CANDIDATE
        elif choice["joined_at"] > at or (choice["retired_at"] is not None and choice["retired_at"] <= until):
            # Si el candidato sale después, el voto se libera y el agente puede votar otra vez.
            reason = NOT_IN_TOPIC
        elif before is not None and before["candidate"] == b["candidate"]:
            reason = SAME_CANDIDATE
        elif before is not None and at - before["cast_at"] < cooldown:
            reason = COOLDOWN
        out = {"chain": b["chain"], "tx": b["tx_hash"], "topic": info["id"] if info else None,
               "candidate": choice["id"] if choice else None, "ok": reason is None, "reason": reason, "replaced": None}
        verdicts.append(out)
        if reason is None:
            if before is not None:
                before["verdict"]["replaced"] = at
            standing[b["agent_id"]] = {"candidate": b["candidate"], "cast_at": at, "verdict": out}
            if opened_at is None and len(standing) >= edition["votes_to_validate"]:
                opened_at = at
    with conn.cursor() as cur:
        cur.executemany(
            "UPDATE league_ballots SET topic_id = %(topic)s, candidate_id = %(candidate)s, accepted = %(ok)s, "
            "reason = %(reason)s, replaced_at = %(replaced)s WHERE chain = %(chain)s AND tx_hash = %(tx)s", verdicts)
    if info is not None:
        conn.execute(
            "INSERT INTO league_topics (edition_id, topic_id, votes, opened_at) VALUES (%s, %s, %s, %s) "
            "ON CONFLICT (edition_id, topic_id) DO UPDATE SET votes = EXCLUDED.votes, opened_at = EXCLUDED.opened_at",
            (edition["id"], info["id"], len(standing), opened_at))


def places(rows: list[dict]) -> list[dict]:
    """Ordena por votos y pone el lugar: con los mismos votos, el mismo (1, 1, 3)."""
    rows = sorted(rows, key=lambda r: (-r["votes"], r["candidate"]))
    count = Counter(r["votes"] for r in rows)
    for i, r in enumerate(rows):
        r["rank"] = rows[i - 1]["rank"] if i and rows[i - 1]["votes"] == r["votes"] else i + 1
        r["tied"] = r["votes"] > 0 and count[r["votes"]] > 1
    return rows


def standings(conn: Connection, edition_id: int, topic_id: int) -> list[dict]:
    """Los votos puestos de un tema, por candidato. Quien llama decide si ya se pueden ver."""
    return places(conn.execute(
        "SELECT rc.id, n.slug::text AS candidate, n.name, count(b.tx_hash)::int AS votes, "
        "count(*) FILTER (WHERE b.picked_by = 'owner')::int AS by_owner, "
        "count(*) FILTER (WHERE b.picked_by = 'agent')::int AS by_agent "
        "FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
        "LEFT JOIN league_ballots b ON b.candidate_id = rc.id AND b.edition_id = %s AND b.accepted "
        "  AND b.replaced_at IS NULL "
        "WHERE rc.topic_id = %s AND (rc.retired_at IS NULL OR rc.retired_at > now() OR b.tx_hash IS NOT NULL) "
        "GROUP BY rc.id, n.slug, n.name", (edition_id, topic_id)).fetchall())


def close_due(conn: Connection, edition: dict, as_of: datetime | None) -> bool:
    """Cierra la edición si la cadena ya se leyó hasta su final, y guarda cómo quedó cada
    tema que juntó los votos que lo validan. Uno que no los juntó se queda sin campeón."""
    if as_of is None or as_of < edition["closes_at"]:
        return False
    recount_all(conn, edition, edition["closes_at"])
    for t in conn.execute("SELECT topic_id FROM league_topics WHERE edition_id = %s AND votes >= %s",
                          (edition["id"], edition["votes_to_validate"])).fetchall():
        for r in standings(conn, edition["id"], t["topic_id"]):
            conn.execute(
                "INSERT INTO league_results (edition_id, topic_id, candidate_id, votes, by_owner, by_agent, rank) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s)",
                (edition["id"], t["topic_id"], r["id"], r["votes"], r["by_owner"], r["by_agent"], r["rank"]))
    conn.execute("UPDATE league_editions SET closed_at = %s WHERE id = %s", (edition["closes_at"], edition["id"]))
    conn.execute("DELETE FROM league_challenges")
    return True
