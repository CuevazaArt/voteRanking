"""Clean Count: la señal privada de un fan, y cómo está su cuenta.

Decidido por el fundador el 27 de diciembre de 2026 (docs/CLEAN_COUNT.md):

- Un fan señala lo que vio raro en un **tema**, nunca a una wallet, y escoge de una
  lista: sin texto libre no hay a quién acusar.
- Puede quien lleva 7 días y tiene un voto contado, 3 veces por semana.
- Una señal no cambia ningún voto. El equipo ve cuántas personas avisaron, no
  quiénes: las wallets de un mismo origen cuentan como una.
- Quien avisó lee en Trove en qué acabó. Si acertó, gana el sello Keen Eye: uno por
  temporada, sin puntos, votos ni boletos.
- En la misma página lee cómo está su cuenta. No hay puntaje de confianza: todos
  los votos pesan igual.

Es privado y se borra con la cuenta. Los números son provisionales.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timedelta

from psycopg import Connection, errors
from psycopg_pool import ConnectionPool

from .clean_cases import CleanCases
from .engine import public_reason
from .forum import Forum, ForumError, _iso, _now

KINDS = ("burst", "new_wallets", "asked", "other")


@dataclass(frozen=True)
class SignalRules:
    """Lo que un fan necesita para avisar. Es público: se lo dice la página."""

    min_age_days: int = 7
    min_counted_votes: int = 1
    per_week: int = 3
    # Cuánto se guarda una señal: la temporada y un mes.
    keep_days: int = 120


def purge(conn: Connection, now: datetime, keep_days: int = SignalRules.keep_days) -> int:
    return conn.execute("DELETE FROM clean_signals WHERE created_at < %s", (now - timedelta(days=keep_days),)).rowcount


class CleanSignals:
    def __init__(self, pool: ConnectionPool, forum: Forum, cases: CleanCases, *,
                 rules: SignalRules | None = None) -> None:
        self.pool = pool
        self.forum = forum
        self.cases = cases
        self.rules = rules or SignalRules()

    def _on(self) -> None:
        if not self.cases.enabled:
            raise ForumError(404, "not_found", "Clean Count is off")

    # ================= El fan =================

    def _allowance(self, conn: Connection, member: dict, now: datetime) -> dict:
        """¿Puede avisar, y cuántas le quedan? `since`: desde cuándo podrá, si le faltan días."""
        row = conn.execute(
            "SELECT m.created_at, (SELECT count(*) FROM votes v JOIN wallets w ON w.id = v.wallet_id "
            "   WHERE w.chain = m.chain AND w.address = m.address AND v.accepted) AS votes, "
            "  (SELECT count(*) FROM clean_signals g WHERE g.member_id = m.id AND g.created_at > %s) AS used "
            "FROM forum_members m WHERE m.id = %s", (now - timedelta(days=7), member["id"])).fetchone()
        since = row["created_at"] + timedelta(days=self.rules.min_age_days)
        why = ("age" if since > now else "votes" if row["votes"] < self.rules.min_counted_votes
               else "used" if row["used"] >= self.rules.per_week else None)
        return {"can": why is None, "why": why, "since": _iso(since) if why == "age" else None,
                "left": max(0, self.rules.per_week - row["used"]), "per_week": self.rules.per_week,
                "min_age_days": self.rules.min_age_days}

    def send(self, member: dict | None, topic: str, kind: str, now: datetime | None = None) -> dict:
        now = _now(now)
        self._on()
        member = self.forum._writer(member, now)
        if kind not in KINDS:
            raise ForumError(422, "bad_reason", "Choose a reason from the list")
        with self.pool.connection() as conn:
            row = self.forum._topic_row(conn, topic)
            # Uno tras otro: así el tope no se salta con envíos simultáneos.
            conn.execute("SELECT 1 FROM forum_members WHERE id = %s FOR UPDATE", (member["id"],))
            if conn.execute("SELECT 1 FROM clean_signals WHERE member_id = %s AND topic_id = %s AND status = 'checking'",
                            (member["id"], row["id"])).fetchone():
                raise ForumError(409, "signal_open", "You already told us about this topic. We're checking it.")
            allowed = self._allowance(conn, member, now)
            if not allowed["can"]:
                raise ForumError(*{
                    "age": (403, "signal_new", f"Signals open {self.rules.min_age_days} days after you create your account"),
                    "votes": (403, "signal_votes", "Signals open once you have a counted vote"),
                    "used": (429, "signal_limit", f"You can send {self.rules.per_week} signals a week"),
                }[allowed["why"]])
            try:
                conn.execute("INSERT INTO clean_signals (member_id, topic_id, kind, created_at) VALUES (%s, %s, %s, %s)",
                             (member["id"], row["id"], kind, now))
            except errors.UniqueViolation:  # pragma: no cover - el candado de arriba ya lo evita
                raise ForumError(409, "signal_open", "You already told us about this topic. We're checking it.") from None
        return {"sent": True, "left": allowed["left"] - 1}

    def standing(self, member: dict | None, sanction: dict | None, now: datetime | None = None) -> dict:
        """Cómo está la cuenta de quien pregunta: solo la suya, con su sesión."""
        now = _now(now)
        member = self.forum._require(member)
        if not self.cases.enabled:
            return {"enabled": False}
        with self.pool.connection() as conn:
            votes = conn.execute(
                "SELECT v.accepted, v.kind = 'paid' AS boost, v.reason, count(*) AS n FROM votes v JOIN wallets w ON w.id = v.wallet_id "
                "LEFT JOIN seasons s ON s.id = v.season_id WHERE w.chain = %s AND w.address = %s AND v.replaced_at IS NULL "
                "AND (s.id IS NULL OR (s.starts_at <= %s AND (s.ends_at IS NULL OR s.ends_at > %s))) "
                "GROUP BY 1, 2, 3 ORDER BY n DESC, v.reason", (self.forum.chain, member["address"], now, now)).fetchall()
            # Los dos motivos de un Empujón que no cuenta por la edad se dicen igual que en público;
            # el exacto está en sus votos (store.left_out_boosts).
            left_out: Counter = Counter()
            for v in votes:
                if not v["accepted"]:
                    left_out[public_reason(v["reason"])] += v["n"]
            signals = conn.execute(
                "SELECT t.slug::text AS topic, t.title, g.kind, g.created_at, g.status, g.answered_at, "
                # Si el caso ya es público, el fan puede ir a verlo.
                "  CASE WHEN c.published_at IS NOT NULL AND c.expires_at > %s THEN c.id END AS case_id "
                "FROM clean_signals g JOIN topics t ON t.id = g.topic_id LEFT JOIN clean_cases c ON c.id = g.case_id "
                "WHERE g.member_id = %s ORDER BY g.created_at DESC, g.id DESC LIMIT 30", (now, member["id"])).fetchall()
            return {
                "enabled": True, "sanction": sanction,
                "votes": {"counted": sum(v["n"] for v in votes if v["accepted"] and not v["boost"]),
                          "not_counted": [{"reason": r, "votes": n} for r, n in left_out.most_common()]},
                "allowance": self._allowance(conn, member, now),
                "signals": [{**s, "created_at": _iso(s["created_at"]), "answered_at": _iso(s["answered_at"])} for s in signals],
                "seals": [{"season": s["season"], "earned_at": _iso(s["earned_at"])} for s in conn.execute(
                    "SELECT season, earned_at FROM clean_seals WHERE member_id = %s ORDER BY season_ends_at DESC", (member["id"],))],
            }

    # ================= El equipo =================

    def overview(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Los temas con señales abiertas: cuántas personas y qué vieron. Nunca quiénes."""
        now = _now(now)
        self.forum._require(actor, "moderator", now)
        if not self.cases.enabled:
            return {"enabled": False, "topics": []}
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT t.slug::text AS topic, t.title, count(*) AS signals, "
                f"  count(DISTINCT {self.forum._SAME_PERSON}) AS people, "
                "  min(g.created_at) AS first_at, max(g.created_at) AS last_at, "
                + ", ".join(f"count(*) FILTER (WHERE g.kind = '{k}') AS {k}" for k in KINDS) +
                " FROM clean_signals g JOIN topics t ON t.id = g.topic_id JOIN forum_members rm ON rm.id = g.member_id "
                "WHERE g.status = 'checking' GROUP BY t.id, t.slug, t.title ORDER BY people DESC, last_at DESC LIMIT 50").fetchall()
        return {"enabled": True, "topics": [{
            "topic": r["topic"], "title": r["title"], "people": r["people"], "signals": r["signals"],
            "kinds": {k: r[k] for k in KINDS if r[k]}, "first_at": _iso(r["first_at"]), "last_at": _iso(r["last_at"]),
        } for r in rows]}

    def not_proven(self, actor: dict | None, topic: str, now: datetime | None = None) -> dict:
        """El equipo revisó el tema y no encontró nada: cada quien lo lee en Trove."""
        now = _now(now)
        self.forum._require(actor, "moderator", now)
        self._on()
        with self.pool.connection() as conn:
            n = conn.execute("UPDATE clean_signals SET status = 'not_proven', answered_at = %s WHERE status = 'checking' "
                             "AND topic_id = (SELECT id FROM topics WHERE slug = %s)", (now, topic)).rowcount
        return {"answered": n}
