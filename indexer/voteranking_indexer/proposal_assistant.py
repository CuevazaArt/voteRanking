"""El asistente de propuestas dentro del lector: topes, memoria y equipo.

Segunda mitad (la primera, proposal_rules.py, dice qué es cada cosa). Aprobado
por el fundador el 22 de diciembre de 2026; docs/ASISTENTE.md.

- **Orienta, no decide.** Lo verde y lo amarillo siguen el camino de siempre, con
  la curación de una persona. Lo rojo no se publica solo, y siempre se puede
  pedir que lo vea alguien.
- **Nunca estorba.** Si está apagado, sin cupo o el proveedor no contesta, la
  propuesta se publica como antes de que existiera.
- **Apagado** mientras no exista VR_ASISTENTE=1 y una clave.
- **No confía en el navegador.** Lo que se publica se reconoce por su huella.

Los números son PROVISIONALES: los decide el fundador.
"""

from __future__ import annotations

import hashlib
import json
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta

from psycopg import Connection
from psycopg_pool import ConnectionPool

from .forum import Forum, ForumError, _iso, _now, _site_lang, _text
from .proposal_rules import (
    MAX_TEXT, MAX_TITLE, MIN_TEXT, MIN_TITLE, RED, REASONS, RULES_VERSION, Kind, Proposal, Reviewer, review,
)

log = logging.getLogger(__name__)

# Cuántas cosas ve el equipo, y cuántas peticiones suyas ve el fan, de una vez.
MAX_TRAY = 50
MAX_MINE = 5


@dataclass(frozen=True)
class AssistantLimits:
    # Revisiones pagadas por wallet en 24 horas: las 5 postulaciones diarias del
    # foro, con una segunda vuelta para cada una.
    per_member_day: int = 10
    # Entre todos, al mes. Unas 3,000 cuestan alrededor de un dólar con Claude Haiku 5.5.
    per_month: int = 3000
    # Lo que se revisó y nunca se publicó.
    keep_unused_days: int = 30
    # Lo publicado y lo que decidió el equipo.
    keep_days: int = 180


def fingerprint(kind: str, ranking_id: int | None, title: str, text: str) -> str:
    """La huella de una propuesta. Mayúsculas y espacios de más no la cambian."""
    parts = [kind, str(ranking_id or ""), " ".join(title.split()).casefold(), " ".join(text.split()).casefold()]
    return hashlib.sha256(json.dumps(parts, ensure_ascii=False).encode()).hexdigest()


def purge(conn: Connection, now: datetime, limits: AssistantLimits = AssistantLimits()) -> int:
    """Borra lo vencido. Corre con cada revisión y cada hora (housekeeping.py).
    Lo que espera a una persona no vence."""
    conn.execute("DELETE FROM assistant_usage WHERE created_at < %s", (now - timedelta(days=62),))
    return conn.execute(
        "DELETE FROM proposal_checks WHERE (asked_at IS NULL OR decision IS NOT NULL) AND created_at < "
        "CASE WHEN published_at IS NULL AND asked_at IS NULL THEN %s ELSE %s END",
        (now - timedelta(days=limits.keep_unused_days), now - timedelta(days=limits.keep_days)),
    ).rowcount


class ProposalAssistant:
    def __init__(self, pool: ConnectionPool, forum: Forum, reviewer: Reviewer | None = None,
                 limits: AssistantLimits = AssistantLimits()) -> None:
        self.pool = pool
        self.forum = forum
        self.reviewer = reviewer
        self.limits = limits

    @property
    def enabled(self) -> bool:
        return self.reviewer is not None

    # ================= El fan =================

    def check(self, member: dict | None, kind: Kind, title: str, text: str, community: str | None = None,
              ranking: str | None = None, lang: str | None = None, now: datetime | None = None) -> dict:
        """Revisa una propuesta antes de publicarla y contesta una luz."""
        now = _now(now)
        # Primero lo que no cuesta: quien no puede publicar tampoco gasta una revisión.
        member = self.forum._starter(member, now)
        if self.reviewer is None:
            raise ForumError(503, "assistant_off", "The proposal assistant is off")
        title = _text(title, "The title", MIN_TITLE[kind], MAX_TITLE[kind])
        text = _text(text, "The post", MIN_TEXT[kind], MAX_TEXT[kind])
        lang = _site_lang(lang)
        with self.pool.connection() as conn:
            purge(conn, now, self.limits)
            place = self._place(conn, kind, community, ranking)
            ranking_id, question = (place["id"], place["title"]) if place else (None, "")
            digest = fingerprint(kind, ranking_id, title, text)
            # Lo mismo, con las mismas reglas y el mismo modelo, no se paga dos veces.
            known = conn.execute(
                "SELECT suggested_title, suggested_body, suggested_hash, light, reason, note FROM proposal_checks "
                "WHERE text_hash = %s AND rules = %s AND model = %s ORDER BY id DESC LIMIT 1",
                (digest, RULES_VERSION, self.reviewer.model),
            ).fetchone()
            mine = conn.execute(
                "SELECT * FROM proposal_checks WHERE member_id = %s AND text_hash = %s AND rules = %s AND model = %s "
                "AND published_at IS NULL ORDER BY id DESC LIMIT 1",
                (member["id"], digest, RULES_VERSION, self.reviewer.model),
            ).fetchone()
            if mine is not None:
                return self._answer(mine)
            ticket = None if known else self._reserve(conn, member["id"], now)
        if known is None:
            # Sin ninguna conexión tomada: el proveedor puede tardar segundos.
            try:
                verdict = review(self.reviewer, Proposal(kind, title, text, lang, question))
            except Exception:  # noqa: BLE001 - lo que falle afuera no detiene una propuesta
                log.exception("No se pudo revisar una propuesta")
                with self.pool.connection() as conn:
                    conn.execute("DELETE FROM assistant_usage WHERE id = %s", (ticket,))
                raise ForumError(502, "assistant_busy", "The proposal assistant isn't responding right now") from None
            known = {
                "suggested_title": verdict.title, "suggested_body": verdict.text,
                "suggested_hash": None if verdict.title is None else fingerprint(kind, ranking_id, verdict.title, verdict.text),
                "light": verdict.light, "reason": verdict.reason, "note": verdict.note,
            }
        with self.pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO proposal_checks (created_at, member_id, kind, ranking_id, lang, title, body, text_hash, "
                " suggested_title, suggested_body, suggested_hash, light, reason, note, model, rules) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING *",
                (now, member["id"], kind, ranking_id, lang, title, text, digest, known["suggested_title"],
                 known["suggested_body"], known["suggested_hash"], known["light"], known["reason"], known["note"],
                 self.reviewer.model, RULES_VERSION),
            ).fetchone()
        return self._answer(row)

    def _place(self, conn: Connection, kind: Kind, community: str | None, ranking: str | None) -> dict | None:
        if kind == "ranking":
            return None
        return self.forum._ranking_row(conn, community or "", ranking or "")

    def _reserve(self, conn: Connection, member_id: int, now: datetime) -> int:
        """Aparta una revisión, o dice que no hay cupo. Un número tras otro, para
        que muchos envíos a la vez no salten los topes."""
        conn.execute("SELECT pg_advisory_xact_lock(%s)", (0x61736973,))  # "asis"
        used = conn.execute(
            "SELECT count(*) FILTER (WHERE created_at >= %s) AS month, "
            "count(*) FILTER (WHERE member_id = %s AND created_at > %s) AS mine FROM assistant_usage",
            (_month(now), member_id, now - timedelta(days=1)),
        ).fetchone()
        if used["mine"] >= self.limits.per_member_day or used["month"] >= self.limits.per_month:
            raise ForumError(429, "assistant_busy", "The proposal assistant has no reviews left for now")
        return conn.execute("INSERT INTO assistant_usage (created_at, member_id) VALUES (%s, %s) RETURNING id",
                            (now, member_id)).fetchone()["id"]

    @staticmethod
    def _answer(row: dict) -> dict:
        """Lo que ve el fan: nunca la nota del equipo ni el modelo."""
        return {
            "id": row["id"], "light": row["light"], "reason": row["reason"],
            "suggestion": None if row["suggested_title"] is None else {
                "title": row["suggested_title"], "text": row["suggested_body"]},
            "review": ProposalAssistant._review_state(row),
        }

    @staticmethod
    def _review_state(row: dict) -> str | None:
        return None if row["asked_at"] is None else row["decision"] or "waiting"

    def ask_person(self, member: dict | None, check_id: int, now: datetime | None = None) -> dict:
        """El fan pide que una persona vea lo que salió en rojo."""
        now = _now(now)
        member = self.forum._starter(member, now)
        with self.pool.connection() as conn:
            row = conn.execute("SELECT * FROM proposal_checks WHERE id = %s AND member_id = %s FOR UPDATE",
                               (check_id, member["id"])).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That proposal no longer exists")
            if row["light"] != RED:
                raise ForumError(409, "bad_action", "That proposal can be posted without asking")
            if row["asked_at"] is None:
                row = conn.execute("UPDATE proposal_checks SET asked_at = %s WHERE id = %s RETURNING *",
                                   (now, check_id)).fetchone()
        return self._answer(row)

    def mine(self, member: dict | None) -> list[dict]:
        """Lo que quien pregunta pidió que viera una persona, y qué contestó. Solo suyo."""
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT * FROM proposal_checks WHERE member_id = %s AND asked_at IS NOT NULL ORDER BY asked_at DESC, id DESC LIMIT %s",
                (member["id"], MAX_MINE)).fetchall()
        return [{"id": r["id"], "kind": r["kind"], "title": r["title"], "review": self._review_state(r),
                 "reason": r["decision_reason"], "thread_id": r["thread_id"], "asked_at": _iso(r["asked_at"])} for r in rows]

    # ================= Al publicar =================

    def before_publishing(self, member: dict | None, kind: Kind, title: str, text: str, community: str | None = None,
                          ranking: str | None = None) -> int | None:
        """La revisión de lo que se va a publicar, si la hubo. Lo rojo se detiene
        aquí, aunque el navegador no lo haga. Lo que nunca se revisó pasa."""
        if not self.enabled or member is None:
            return None
        with self.pool.connection() as conn:
            place = self._place(conn, kind, community, ranking)
            digest = fingerprint(kind, place["id"] if place else None, title or "", text or "")
            row = conn.execute(
                "SELECT id, light, text_hash = %s AS as_written FROM proposal_checks WHERE member_id = %s AND published_at IS NULL "
                "AND (text_hash = %s OR suggested_hash = %s) ORDER BY id DESC LIMIT 1",
                (digest, member["id"], digest, digest)).fetchone()
        if row is None:
            return None
        if row["light"] == RED and row["as_written"]:
            raise ForumError(409, "needs_person", "This proposal needs a person on the team to look at it first")
        return row["id"]

    def published(self, check_id: int | None, thread_id: int, title: str, text: str, now: datetime | None = None) -> None:
        """Une la revisión con el hilo que nació de ella, para la nota del equipo."""
        if check_id is None:
            return
        with self.pool.connection() as conn:
            row = conn.execute("SELECT kind, ranking_id, text_hash FROM proposal_checks WHERE id = %s", (check_id,)).fetchone()
            if row is None:
                return
            changed = fingerprint(row["kind"], row["ranking_id"], title, text) != row["text_hash"]
            conn.execute("UPDATE proposal_checks SET published_at = %s, thread_id = %s, used_suggestion = %s WHERE id = %s",
                         (_now(now), thread_id, changed, check_id))

    # ================= El equipo =================

    _TRAY = ("SELECT p.*, m.address AS author, c.slug::text AS community, r.slug::text AS ranking, r.title AS question "
             "FROM proposal_checks p JOIN forum_members m ON m.id = p.member_id "
             "LEFT JOIN rankings r ON r.id = p.ranking_id LEFT JOIN nodes c ON c.id = r.community_id ")

    def tray(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Lo que espera a una persona, y las notas de lo amarillo que ya se publicó."""
        now = _now(now)
        self.forum._require(actor, "moderator", now)
        with self.pool.connection() as conn:
            waiting = conn.execute(self._TRAY + "WHERE p.asked_at IS NOT NULL AND p.decision IS NULL "
                                   "ORDER BY p.asked_at LIMIT %s", (MAX_TRAY,)).fetchall()
            # Una nota deja de hacer falta cuando el equipo ya decidió la postulación.
            notes = conn.execute(
                self._TRAY + "LEFT JOIN nominations n ON n.thread_id = p.thread_id "
                "WHERE p.published_at IS NOT NULL AND p.seen_at IS NULL AND p.light <> 'green' AND p.decision IS NULL "
                "AND (n.id IS NULL OR n.status = 'pending') ORDER BY p.published_at DESC LIMIT %s", (MAX_TRAY,)).fetchall()
            used = conn.execute("SELECT count(*) AS n FROM assistant_usage WHERE created_at >= %s", (_month(now),)).fetchone()["n"]
        return {"enabled": self.enabled, "model": self.reviewer.model if self.reviewer else None,
                "month_used": used, "month_limit": self.limits.per_month,
                "waiting": [self._item(r) for r in waiting], "notes": [self._item(r) for r in notes]}

    @staticmethod
    def _item(r: dict) -> dict:
        used = r["used_suggestion"]
        return {
            "id": r["id"], "kind": r["kind"], "lang": r["lang"], "author": r["author"],
            "title": r["suggested_title"] if used else r["title"], "text": r["suggested_body"] if used else r["body"],
            # Lo que había escrito, si aceptó la versión corregida.
            "original": {"title": r["title"], "text": r["body"]} if used else None,
            "light": r["light"], "reason": r["reason"], "note": r["note"],
            "mark": REASONS[r["reason"]].mark if r["reason"] in REASONS else None,
            "ranking": None if r["ranking"] is None else {
                "community": r["community"], "slug": r["ranking"], "title": r["question"]},
            "thread_id": r["thread_id"], "at": _iso(r["asked_at"] or r["published_at"]),
        }

    def decide(self, actor: dict | None, check_id: int, decision: str, reason: str = "",
               now: datetime | None = None) -> dict:
        """approve la publica a nombre de quien la escribió, que es lo que pidió;
        decline no, y le dice por qué; seen quita una nota de la vista."""
        now = _now(now)
        actor = self.forum._require(actor, "moderator", now)
        if decision not in ("approve", "decline", "seen"):
            raise ForumError(422, "bad_decision", "The decisions are approve, decline or seen")
        with self.pool.connection() as conn:
            row = conn.execute("SELECT * FROM proposal_checks WHERE id = %s", (check_id,)).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That proposal no longer exists")
            if decision == "seen":
                if row["published_at"] is None:
                    raise ForumError(409, "bad_action", "That proposal is waiting for a decision")
                conn.execute("UPDATE proposal_checks SET seen_at = %s, seen_by = %s WHERE id = %s AND seen_at IS NULL",
                             (now, actor["id"], check_id))
                return {"id": check_id, "seen": True}
        reason = _text(reason, "The reason", 3, 500)
        verdict = "approved" if decision == "approve" else "declined"
        # Se aparta antes de publicar: dos personas del equipo no la publican dos veces.
        with self.pool.connection() as conn:
            taken = conn.execute(
                "UPDATE proposal_checks SET decision = %s, decision_reason = %s, seen_at = %s, seen_by = %s "
                "WHERE id = %s AND asked_at IS NOT NULL AND decision IS NULL RETURNING id",
                (verdict, reason, now, actor["id"], check_id)).fetchone()
        if taken is None:
            raise ForumError(409, "decided", "That proposal has already been decided")
        thread_id = None
        if decision == "approve":
            try:
                thread_id = self._publish_for(row, now)
            except Exception:
                # No se pudo (la ronda cerró, ya está postulado…): vuelve a esperar.
                with self.pool.connection() as conn:
                    conn.execute("UPDATE proposal_checks SET decision = NULL, decision_reason = NULL, seen_at = NULL, "
                                 "seen_by = NULL WHERE id = %s", (check_id,))
                raise
        with self.pool.connection() as conn:
            if thread_id is not None:
                conn.execute("UPDATE proposal_checks SET published_at = %s, thread_id = %s WHERE id = %s",
                             (now, thread_id, check_id))
            # El registro es público: dice que se decidió, no qué se proponía.
            self.forum._log(conn, now, actor, f"proposal_{verdict}", "proposal", check_id, reason)
        return {"id": check_id, "review": verdict, "thread_id": thread_id}

    def _publish_for(self, row: dict, now: datetime) -> int:
        with self.pool.connection() as conn:
            member = conn.execute("SELECT m.*, 'wallet' AS method FROM forum_members m WHERE m.id = %s",
                                  (row["member_id"],)).fetchone()
            place = None if row["ranking_id"] is None else conn.execute(
                "SELECT c.slug::text AS community, r.slug::text AS ranking FROM rankings r JOIN nodes c ON c.id = r.community_id "
                "WHERE r.id = %s", (row["ranking_id"],)).fetchone()
        if row["kind"] == "candidate":
            return self.forum.nominate(dict(member), place["community"], place["ranking"], row["title"], row["body"],
                                       now, lang=row["lang"])["thread_id"]
        return self.forum.create_thread(dict(member), "ranking_proposal", row["title"], row["body"], now=now,
                                        lang=row["lang"])["id"]


def _month(now: datetime) -> datetime:
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

