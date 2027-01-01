"""El duelo de la semana (docs/FORO_Y_CICLO.md, sección 12).

Dos candidatos de un mismo ranking, siete días y una conversación fijada arriba
del Jury Room. Al terminar dice qué pasó.

- **No es otra votación.** Cuenta los votos gratis que cada uno recibe en su
  ranking durante la semana y siguen ahí al cerrar. Los pagados no deciden nada.
- **Solo totales.** Nunca dice quién votó, ni por quién: hay quien lo ocultó.
- **Lo elige el admin** mientras dure la alfa.
- **Abre tarde a propósito:** la conversación nace con la primera visita de la
  semana, así el lector no despierta la base solo para esto. Si el ranking se
  archivó o uno de los dos se retiró antes de abrir, no abre.

Los números son provisionales, como el resto del paradigma.
"""

from __future__ import annotations

from datetime import datetime, time, timedelta, timezone

from psycopg import Connection, errors
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from .forum import BANNED_SQL, Forum, ForumError, _iso, _now, _site_lang, _text

DAYS = 7
# Con cuánta anticipación se puede preparar uno.
MAX_AHEAD = timedelta(days=60)
# Cuánto se sigue enseñando cómo terminó el último.
SHOW_RESULT = timedelta(days=7)
# Los votos de última hora pueden tardar en llegar desde la cadena: la cuenta
# final se guarda pasado este rato.
SETTLE_AFTER = timedelta(hours=1)


def next_monday(now: datetime) -> datetime:
    """El lunes que viene a las 00:00 UTC."""
    day = now.astimezone(timezone.utc).date()
    return datetime.combine(day + timedelta(days=7 - day.weekday()), time(), timezone.utc)


class Duels:
    _ROW = (
        "SELECT d.id, d.topic_id, d.left_id, d.right_id, d.title, d.body, d.lang, d.opens_at, d.closes_at, "
        "d.created_by, d.cancelled_at, d.thread_id, d.result, t.hidden_at, "
        "r.slug AS topic, r.title AS topic_title, r.status, c.slug AS galaxy, "
        "ln.slug::text AS left_slug, ln.name AS left_name, rn.slug::text AS right_slug, rn.name AS right_name, "
        "(r.status = 'archived' OR lc.retired_at <= %(now)s OR rc.retired_at <= %(now)s) IS TRUE AS gone "
        "FROM weekly_duels d JOIN topics r ON r.id = d.topic_id JOIN topic_galaxies c ON c.topic_id = r.id "
        "JOIN topic_candidates lc ON lc.id = d.left_id JOIN nodes ln ON ln.id = lc.node_id "
        "JOIN topic_candidates rc ON rc.id = d.right_id JOIN nodes rn ON rn.id = rc.node_id "
        "LEFT JOIN forum_threads t ON t.id = d.thread_id "
    )

    def __init__(self, pool: ConnectionPool, forum: Forum) -> None:
        self.pool = pool
        self.forum = forum
        # Cuántos abrió este servidor. El duelo abre su conversación cuando alguien lo lee a su hora, y
        # con ella cambian las listas del Jury Room (public_memory.py).
        self.opened = 0

    # ================= Leer =================

    def board(self, now: datetime | None = None) -> dict:
        """El duelo que corre y cómo terminó el último, para la portada."""
        now = _now(now)
        with self.pool.connection() as conn:
            current = conn.execute(
                self._ROW + "WHERE d.cancelled_at IS NULL AND d.opens_at <= %(now)s AND d.closes_at > %(now)s",
                {"now": now}).fetchone()
            opens = current is not None and current["thread_id"] is None
            if opens:
                current = self._open(conn, current, now)
            last = conn.execute(
                self._ROW + "WHERE d.cancelled_at IS NULL AND d.closes_at <= %(now)s AND d.closes_at > %(since)s "
                "AND d.thread_id IS NOT NULL AND t.hidden_at IS NULL ORDER BY d.closes_at DESC LIMIT 1",
                {"now": now, "since": now - SHOW_RESULT}).fetchone()
            if current is not None and current["hidden_at"] is not None:
                current = None
            out = {"current": self._out(conn, current, now) if current else None,
                   "last": self._out(conn, last, now) if last else None}
        # Ya guardado, y solo si de verdad abrió: uno que no puede abrir se lee así cada vez.
        self.opened += opens and out["current"] is not None
        return out

    def of_thread(self, thread_id: int, now: datetime | None = None) -> dict | None:
        """El duelo del que es esta conversación, si es de uno."""
        now = _now(now)
        with self.pool.connection() as conn:
            row = conn.execute(self._ROW + "WHERE d.cancelled_at IS NULL AND d.thread_id = %(id)s",
                               {"now": now, "id": thread_id}).fetchone()
            return self._out(conn, row, now) if row else None

    def planned(self, actor: dict | None, now: datetime | None = None) -> list[dict]:
        """El que corre y los que vienen, para quien los prepara."""
        now = _now(now)
        self.forum._require(actor, "admin", now)
        with self.pool.connection() as conn:
            rows = conn.execute(self._ROW + "WHERE d.cancelled_at IS NULL AND d.closes_at > %(now)s ORDER BY d.opens_at",
                                {"now": now}).fetchall()
            # `gone`: el ranking se archivó o uno de los dos se retiró. Así no abre.
            return [{**self._out(conn, r, now), "gone": r["gone"]} for r in rows]

    # ================= Preparar =================

    def plan(self, actor: dict | None, topic: str, left: str, right: str, title: str, body: str,
             opens_at: datetime | None = None, lang: str | None = None, now: datetime | None = None) -> dict:
        now = _now(now)
        actor = self.forum._require(actor, "admin", now)
        title = _text(title, "The title", 3, 140)
        body = _text(body, "The post", 1, 5000)
        opens_at = opens_at or next_monday(now)
        if opens_at.tzinfo is None:
            opens_at = opens_at.replace(tzinfo=timezone.utc)
        if opens_at > now + MAX_AHEAD or opens_at < now - timedelta(days=1):
            raise ForumError(422, "bad_duel_date", f"A duel opens between today and {MAX_AHEAD.days} days from now")
        opens_at = max(opens_at, now)
        if left == right:
            raise ForumError(422, "duel_same", "A duel needs two different candidates")
        with self.pool.connection() as conn:
            r = self.forum._topic_row(conn, topic)
            if conn.execute("SELECT 1 FROM topics WHERE main_topic_id = %s AND region_id IS NOT NULL LIMIT 1", (r["id"],)).fetchone():
                raise ForumError(409, "grouping_topic", "This topic adds up its regions: pick one of them")
            if r["status"] not in ("voting", "consolidated"):
                raise ForumError(409, "duel_not_voting", "That topic isn't voting right now")
            sides = [self.forum._favorite(conn, r["id"], slug) for slug in (left, right)]
            if None in sides:
                raise ForumError(422, "duel_same", "A duel needs two different candidates")
            try:
                with conn.transaction():
                    did = conn.execute(
                        "INSERT INTO weekly_duels (topic_id, left_id, right_id, title, body, lang, opens_at, closes_at, "
                        "created_by, created_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
                        (r["id"], *sides, title, body, _site_lang(lang), opens_at, opens_at + timedelta(days=DAYS),
                         actor["id"], now)).fetchone()["id"]
            except errors.ExclusionViolation:
                raise ForumError(409, "duel_taken", "There's already a duel in those days") from None
            self.forum._log(conn, now, actor, "duel_planned", "topic", r["id"], "",
                            {"galaxy": r["galaxy"], "slug": topic, "left": left, "right": right,
                             "opens_at": _iso(opens_at)})
            row = conn.execute(self._ROW + "WHERE d.id = %(id)s", {"now": now, "id": did}).fetchone()
            return self._out(conn, row, now)

    def cancel(self, actor: dict | None, duel_id: int, reason: str, now: datetime | None = None) -> None:
        """Lo quita de la portada. Si ya había conversación, se queda como una más."""
        now = _now(now)
        actor = self.forum._require(actor, "admin", now)
        reason = _text(reason, "The reason", 3, 500)
        with self.pool.connection() as conn:
            row = conn.execute(self._ROW + "WHERE d.id = %(id)s AND d.cancelled_at IS NULL FOR UPDATE OF d",
                               {"now": now, "id": duel_id}).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That duel doesn't exist or was called off")
            if row["closes_at"] <= now:
                raise ForumError(409, "duel_over", "That duel already ended")
            conn.execute("UPDATE weekly_duels SET cancelled_at = %s WHERE id = %s", (now, duel_id))
            self.forum._log(conn, now, actor, "duel_cancelled", "topic", row["topic_id"], reason,
                            {"galaxy": row["galaxy"], "slug": row["topic"],
                             "left": row["left_slug"], "right": row["right_slug"]})

    # ================= Por dentro =================

    def _open(self, conn: Connection, row: dict, now: datetime) -> dict | None:
        """Nace su conversación, a nombre de quien lo preparó."""
        if row["gone"]:
            return None
        # Dos visitas a la vez: la segunda espera aquí y encuentra el hilo ya hecho.
        locked = conn.execute("SELECT thread_id FROM weekly_duels WHERE id = %s FOR UPDATE", (row["id"],)).fetchone()
        if locked["thread_id"] is None:
            tid = self.forum._insert_thread(conn, {"id": row["created_by"]}, "discussion", row["title"], row["body"],
                                            row["topic_id"], now, row["lang"])
            conn.execute("UPDATE weekly_duels SET thread_id = %s WHERE id = %s", (tid, row["id"]))
        return conn.execute(self._ROW + "WHERE d.id = %(id)s", {"now": now, "id": row["id"]}).fetchone()

    def _count(self, conn: Connection, row: dict, at: datetime) -> dict:
        """Los votos que cada uno recibió en la semana y seguían ahí en `at`, y
        cuánta gente conversó. Totales, sin nombres."""
        votes = conn.execute(
            "SELECT COALESCE(sum(weight) FILTER (WHERE candidate_id = %(l)s), 0)::float8 AS left, "
            "       COALESCE(sum(weight) FILTER (WHERE candidate_id = %(r)s), 0)::float8 AS right "
            "FROM votes WHERE accepted AND kind = 'free' AND candidate_id IN (%(l)s, %(r)s) "
            "AND cast_at >= %(from)s AND cast_at < %(at)s AND (replaced_at IS NULL OR replaced_at >= %(at)s)",
            {"l": row["left_id"], "r": row["right_id"], "from": row["opens_at"], "at": at}).fetchone()
        people = conn.execute(
            f"SELECT count(DISTINCT {self.forum._SAME_PERSON}) AS n FROM forum_posts p "
            "JOIN forum_members rm ON rm.id = p.author_id "
            f"WHERE p.thread_id = %s AND p.created_at < %s AND {self.forum._PUBLIC.format(p='p')} "
            "AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address"), (row["thread_id"], at)).fetchone()["n"]
        return {"left": votes["left"], "right": votes["right"], "people": people}

    def _out(self, conn: Connection, row: dict, now: datetime) -> dict:
        over = row["closes_at"] <= now
        phase = "closed" if over else "open" if row["opens_at"] <= now else "planned"
        tally = row["result"] or self._count(conn, row, min(now, row["closes_at"]))
        if over and row["result"] is None and now >= row["closes_at"] + SETTLE_AFTER:
            conn.execute("UPDATE weekly_duels SET result = %s WHERE id = %s AND result IS NULL", (Jsonb(tally), row["id"]))
        sides = [
            {"candidate": row[f"{side}_slug"], "name": row[f"{side}_name"],
             "votes": int(tally[side]) if float(tally[side]).is_integer() else tally[side]}
            for side in ("left", "right")
        ]
        ahead = tally["left"] - tally["right"]
        return {
            "id": row["id"], "title": row["title"], "lang": row["lang"], "phase": phase, "thread_id": row["thread_id"],
            "opens_at": _iso(row["opens_at"]), "closes_at": _iso(row["closes_at"]),
            "topic": {"galaxy": row["galaxy"], "slug": row["topic"], "title": row["topic_title"]},
            "sides": sides, "people": tally["people"],
            # Quién va arriba (o ganó, si ya cerró); vacío si van iguales.
            "ahead": None if not ahead else sides[0 if ahead > 0 else 1]["candidate"],
        }
