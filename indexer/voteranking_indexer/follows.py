"""Seguir un tema: volver una semana y decir algo del voto propio (docs/SEGUIR_UN_TEMA.md).

Elegido el 27 de diciembre de 2026. Es la medida con la que crecen las
piezas de las misiones (missions.py) y con la que se ganan los boletos del sorteo
(draws.py): premia volver a un tema, no votar en muchos.

Una semana cuenta para un tema si el fan, de lunes a domingo en UTC, hizo ahí una de
estas cosas:

- votó o movió su voto propio (los Boosts no cuentan);
- tocó "Sigo con…", que no se firma ni cuesta;
- escribió un mensaje que sigue a la vista. Postular un candidato abre su hilo con
  un mensaje, así que también cuenta.

Abrir la página no cuenta. Hacer varias cosas en la misma semana cuenta una vez. Para
las piezas cuentan a lo más `topics_per_week` temas por semana, los primeros.

El toque es privado: `state` y `follow` solo responden a su dueño. Lo único que llega a
ser público es cuántas semanas suma alguien, nunca en qué temas: las de una wallet que
entra a un sorteo (draws.py) y, desde el 28 de diciembre de 2026, las de "Constante" en
el ranking de fans (fans.py), donde solo sale quien lo pidió y no oculta sus votos.

Volver es una sola regla (`active`): con ella cuentan sus semanas la pieza Llenar
(missions.py) y "Constante" en el ranking de fans.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta, timezone
from typing import Iterable, NamedTuple

from psycopg import Connection
from psycopg_pool import ConnectionPool

from .forum import Forum, ForumError

WEEK = timedelta(days=7)
# Lo que se ve de un mensaje: ni oculto, ni borrado, ni plegado, ni en espera.
VISIBLE = (
    "p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.removed_at IS NULL "
    "AND p.folded_at IS NULL AND p.pending_at IS NULL AND t.hidden_at IS NULL"
)


class Follow(NamedTuple):
    """Un tema seguido en una semana, y cuándo fue la primera vez esa semana."""

    at: datetime
    topic: int
    week: date


def week_of(at: datetime) -> date:
    """El lunes de la semana de esa hora, en UTC."""
    day = at.astimezone(timezone.utc).date()
    return day - timedelta(days=day.weekday())


def starts(day: date) -> datetime:
    return datetime.combine(day, time(), timezone.utc)


# El toque guarda solo el día: vale desde que ese día empieza.
_FACTS = (
    "SELECT w.address, v.topic_id, v.cast_at AS at FROM votes v JOIN wallets w ON w.id = v.wallet_id "
    "WHERE w.chain = %(chain)s AND w.address = ANY(%(who)s) AND v.accepted AND v.kind = 'free' AND v.cast_at < %(until)s "
    "UNION ALL "
    "SELECT m.address, f.topic_id, f.day::timestamp AT TIME ZONE 'UTC' FROM fan_follows f JOIN forum_members m ON m.id = f.member_id "
    "WHERE m.chain = %(chain)s AND m.address = ANY(%(who)s) AND f.day::timestamp AT TIME ZONE 'UTC' < %(until)s "
    "UNION ALL "
    "SELECT m.address, t.topic_id, p.created_at FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
    "JOIN forum_members m ON m.id = p.author_id "
    "WHERE m.chain = %(chain)s AND m.address = ANY(%(who)s) AND t.topic_id IS NOT NULL AND p.created_at < %(until)s "
    f"AND {VISIBLE} "
    # Desde su primera falta confirmada, el foro ya no le suma nada (como en las misiones).
    "AND NOT EXISTS (SELECT 1 FROM forum_strikes fs WHERE fs.member_id = m.id AND fs.at <= p.created_at)"
)


def followed(conn: Connection, chain: str, addresses: Iterable[str], until: datetime) -> dict[str, list[Follow]]:
    """Qué temas siguió cada wallet y en qué semanas, antes de `until`, en orden."""
    out: dict[str, dict[tuple[date, int], Follow]] = {a: {} for a in addresses}
    for r in conn.execute(_FACTS, {"chain": chain, "who": list(out), "until": until}).fetchall():
        week = week_of(r["at"])
        mine = out[r["address"]]
        kept = mine.get((week, r["topic_id"]))
        if kept is None or r["at"] < kept.at:
            mine[week, r["topic_id"]] = Follow(r["at"].astimezone(timezone.utc), r["topic_id"], week)
    return {a: sorted(mine.values(), key=lambda f: (f.at, f.topic)) for a, mine in out.items()}


def active(follows: Iterable[Follow], votes: Iterable[datetime], posts: Iterable[datetime]) -> list[datetime]:
    """Cada vez que el fan volvió: votó o movió su voto, dijo "Sigo con…" o escribió, en un
    tema o fuera de uno. Es una sola regla (decisión del 28 de diciembre de 2026): con estas
    horas cuentan sus semanas las misiones (missions.py) y el ranking de fans (fans.py).

    `follows` trae el toque, y de cada tema solo lo primero de la semana; por eso se le suman
    cada voto propio y cada mensaje a la vista, también los de fuera de un tema."""
    return [*(f.at for f in follows), *votes, *posts]


def counted(follows: Iterable[Follow], per_week: int) -> list[Follow]:
    """Los que cuentan para las piezas: los primeros `per_week` temas de cada semana."""
    used: dict[date, int] = {}
    out = []
    for f in follows:
        if used.get(f.week, 0) < per_week:
            used[f.week] = used.get(f.week, 0) + 1
            out.append(f)
    return out


def season_weeks(conn: Connection, chain: str, addresses: list[str], at: datetime) -> dict[str, int]:
    """Cuántas semanas de la temporada en curso siguió cada wallet algún tema, a la hora
    `at`. Con esto se cuentan los boletos del sorteo. No dice en qué temas."""
    found = followed(conn, chain, addresses, at)
    topics = sorted({f.topic for mine in found.values() for f in mine})
    season = {r["topic_id"]: r["starts_at"] for r in conn.execute(
        "SELECT topic_id, max(starts_at) AS starts_at FROM seasons WHERE topic_id = ANY(%(t)s) AND starts_at < %(at)s "
        "AND (ends_at IS NULL OR ends_at >= %(at)s) GROUP BY topic_id", {"t": topics, "at": at}).fetchall()} if topics else {}
    return {a: len({f.week for f in mine if f.topic in season and f.at >= season[f.topic]}) for a, mine in found.items()}


class Follows:
    """El toque "Sigo con…" y lo que cambió en el tema desde la última vez. Solo para su dueño."""

    def __init__(self, pool: ConnectionPool, chain: str, topics_per_week: int) -> None:
        self.pool = pool
        self.chain = chain
        self.topics_per_week = topics_per_week

    def state(self, member: dict | None, topic: str, now: datetime | None = None) -> dict:
        """Lo que enseña la tarjeta de un tema: su favorito, si esta semana ya cuenta,
        cuántos temas lleva y qué cambió desde que lo siguió por última vez."""
        Forum._require(member)
        now = _utc(now)
        with self.pool.connection() as conn:
            row = self._favorite(conn, member, topic, now)
            mine = followed(conn, self.chain, [member["address"]], now + timedelta(microseconds=1))[member["address"]]
            return self._out(conn, member, row, mine, now)

    def follow(self, member: dict | None, topic: str, now: datetime | None = None) -> dict:
        """El fan dice que sigue con su favorito. Se anota una vez por tema y semana, y
        solo si suma: si esa semana ya contaba, o ya lleva sus temas, no se guarda nada."""
        Forum._require(member)
        now = _utc(now)
        with self.pool.connection() as conn:
            # De una en una por fan: dos toques a la vez no son dos temas de más.
            conn.execute("SELECT 1 FROM forum_members WHERE id = %s FOR NO KEY UPDATE", (member["id"],))
            row = self._favorite(conn, member, topic, now)
            if row["candidate"] is None:
                raise ForumError(409, "no_vote_here", "Vote in this topic first: then you can say you're staying with your pick")
            until = now + timedelta(microseconds=1)
            mine = followed(conn, self.chain, [member["address"]], until)[member["address"]]
            before = self._out(conn, member, row, mine, now)
            if before["followed"]:
                return {**before, "added": False}
            if before["counted"] >= self.topics_per_week:
                raise ForumError(409, "week_full", "Your topics for this week already count. A new week starts on Monday, UTC")
            conn.execute("INSERT INTO fan_follows (member_id, topic_id, week, day) VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING",
                         (member["id"], row["topic_id"], week_of(now), now.date()))
            mine = followed(conn, self.chain, [member["address"]], until)[member["address"]]
            # Lo que cambió se sigue enseñando: lo leyó para decidir.
            return {**self._out(conn, member, row, mine, now), "news": before["news"], "added": True}

    def mark(self, member: dict | None, topics: list[dict], now: datetime | None = None) -> dict:
        """Le agrega a cada tema de "Mis votos" si esta semana ya cuenta (`followed`), y
        devuelve cómo va la semana."""
        Forum._require(member)
        now = _utc(now)
        with self.pool.connection() as conn:
            mine = followed(conn, self.chain, [member["address"]], now + timedelta(microseconds=1))[member["address"]]
            slugs = {r["id"]: r["slug"] for r in conn.execute(
                "SELECT id, slug::text AS slug FROM topics WHERE id = ANY(%s)", (list({f.topic for f in mine}),)).fetchall()}
        week = week_of(now)
        now_followed = {slugs[f.topic] for f in mine if f.week == week}
        for t in topics:
            t["followed"] = t["topic"] in now_followed
        return self._week(mine, now)

    def _week(self, mine: list[Follow], now: datetime) -> dict:
        week = week_of(now)
        return {"counted": min(self.topics_per_week, sum(f.week == week for f in mine)), "limit": self.topics_per_week,
                "week_ends_at": _iso(starts(week + WEEK))}

    def _favorite(self, conn: Connection, member: dict, topic: str, now: datetime) -> dict:
        """El tema y el voto propio vigente del fan en él, si tiene."""
        row = conn.execute(
            "SELECT t.id AS topic_id, t.slug::text AS topic, own.season_id, own.candidate_id, n.slug::text AS candidate, n.name "
            "FROM topics t LEFT JOIN LATERAL ("
            "  SELECT v.season_id, v.candidate_id FROM votes v JOIN wallets w ON w.id = v.wallet_id JOIN seasons s ON s.id = v.season_id "
            "  WHERE v.topic_id = t.id AND w.chain = %(chain)s AND w.address = %(address)s AND v.accepted AND v.kind = 'free' "
            "  AND v.replaced_at IS NULL AND v.cast_at <= %(now)s AND s.starts_at <= %(now)s AND (s.ends_at IS NULL OR s.ends_at > %(now)s) "
            "  ORDER BY v.cast_at DESC LIMIT 1) own ON true "
            "LEFT JOIN topic_candidates rc ON rc.id = own.candidate_id AND (rc.retired_at IS NULL OR rc.retired_at > %(now)s) "
            "LEFT JOIN nodes n ON n.id = rc.node_id WHERE t.slug = %(topic)s "
            "AND (t.archived_at IS NULL OR t.archived_at > %(now)s)",
            {"chain": self.chain, "address": member["address"], "topic": topic, "now": now}).fetchone()
        if row is None:
            raise ForumError(404, "not_found", "That topic doesn't exist")
        return row

    def _out(self, conn: Connection, member: dict, row: dict, mine: list[Follow], now: datetime) -> dict:
        here = [f for f in mine if f.topic == row["topic_id"]]
        week = week_of(now)
        before = [f for f in here if f.week < week]
        news = self._news(conn, member, row, before[-1].at, now) if before and row["candidate"] else None
        return {"topic": row["topic"], **self._week(mine, now), "followed": any(f.week == week for f in here), "news": news,
                "favorite": {"candidate": row["candidate"], "name": row["name"]} if row["candidate"] else None}

    @staticmethod
    def _news(conn: Connection, member: dict, row: dict, since: datetime, now: datetime) -> dict:
        """Lo que cambió en el tema desde que el fan lo siguió por última vez: el lugar de
        su favorito, a quién le llegaron más votos y cuántos mensajes nuevos hay. Todo es público."""
        rows = conn.execute(
            "SELECT rc.id, n.slug::text AS candidate, n.name, was.votes AS had, today.votes AS has "
            "FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
            "LEFT JOIN LATERAL (SELECT ph.votes FROM position_history ph WHERE ph.season_id = %(s)s "
            "  AND ph.candidate_id = rc.id AND ph.at <= %(since)s ORDER BY ph.at DESC, ph.id DESC LIMIT 1) was ON true "
            "LEFT JOIN LATERAL (SELECT ph.votes FROM position_history ph WHERE ph.season_id = %(s)s "
            "  AND ph.candidate_id = rc.id AND ph.at <= %(now)s ORDER BY ph.at DESC, ph.id DESC LIMIT 1) today ON true "
            "WHERE rc.topic_id = %(t)s AND (rc.retired_at IS NULL OR rc.retired_at > %(now)s)",
            {"s": row["season_id"], "t": row["topic_id"], "since": since, "now": now}).fetchall()
        favorite = next((r for r in rows if r["id"] == row["candidate_id"]), None)

        def place(which: str) -> int | None:
            """Su lugar como lo enseña el sitio: los empatados comparten el mismo."""
            own = favorite and favorite[which]
            return None if own is None else 1 + sum(r[which] is not None and r[which] > own for r in rows)

        was, today = place("had"), place("has")
        gains = sorted(((int(r["has"] - (r["had"] or 0)), r) for r in rows if r["has"] is not None),
                       key=lambda g: (-g[0], -g[1]["has"], g[1]["candidate"]))
        top = gains[0] if gains and gains[0][0] > 0 else None
        messages = conn.execute(
            "SELECT count(*) AS n FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id WHERE t.topic_id = %s "
            f"AND p.created_at > %s AND p.created_at <= %s AND p.author_id <> %s AND {VISIBLE}",
            (row["topic_id"], since, now, member["id"])).fetchone()["n"]
        return {"since": _iso(since), "messages": messages,
                "place": {"was": was, "is": today} if was and today else None,
                "gained": {"candidate": top[1]["candidate"], "name": top[1]["name"], "votes": top[0]} if top else None}


def _iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _utc(now: datetime | None) -> datetime:
    return (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
