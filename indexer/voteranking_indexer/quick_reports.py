"""El reporte de un toque: una señal rápida para el equipo.

Pedido por el fundador el 21 de diciembre de 2026 (punto 29 de la revisión de
la alpha): "botón de reporte ágil, sin respuesta al usuario, con registro de
origen y asociados, como indicador rápido". Sobre el origen eligió "Huella
diaria" (huella.py). docs/REPORTE_RAPIDO.md.

- **Es una señal, no un castigo.** No oculta nada, no suma a los tres reportes
  del foro (forum.report) ni cuenta como falta. Solo aparece en la vista del
  equipo.
- **Cuenta personas, no toques.** Una por cosa mientras nadie la revise.
- **Con la cuenta abierta se guarda la wallet; sin ella, la huella del día.**
  Nunca las dos.
- **Se borra solo** a los `keep_days` días.
- **Apagado** mientras no exista VR_REPORTE_RAPIDO=1: antes de abrir al público
  lo revisa un abogado.

Los números son provisionales, como el resto del paradigma.
"""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta

from psycopg import Connection
from psycopg_pool import ConnectionPool

from .forum import BANNED_SQL, COMMENTS_KIND, Forum, ForumError, _iso, _now
from .huella import DailyPrint, forget_old_salts
from .idiomas import SITE_LANGS
from .measure import clean_path

KINDS = ("ranking", "candidate", "thread", "post", "image")
# Cuántas cosas reportadas, y cuántas wallets de cada una, ve el equipo de una vez.
MAX_TARGETS = 50
MAX_WALLETS_SHOWN = 20
_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")


@dataclass(frozen=True)
class QuickReportRules:
    """Topes provisionales del reporte de un toque."""

    # PROPUESTA para el abogado: cuánto se guarda cada reporte.
    keep_days: int = 30
    per_person_per_day: int = 30
    # Entre todos: que una avalancha no llene la base.
    total_per_day: int = 2000


def purge(conn: Connection, now: datetime, keep_days: int = QuickReportRules.keep_days) -> int:
    """Borra lo vencido. Corre con cada reporte, al abrir la vista y cada hora (store.py)."""
    forget_old_salts(conn, now)
    return conn.execute("DELETE FROM quick_reports WHERE created_at < %s",
                        (now - timedelta(days=keep_days),)).rowcount


class QuickReports:
    def __init__(self, pool: ConnectionPool, forum: Forum, *, secret: str, enabled: bool = False,
                 rules: QuickReportRules | None = None, common_funders: tuple[str, ...] = ()) -> None:
        if not secret:
            raise ValueError("El reporte de un toque necesita una llave para firmar las huellas")
        self.pool = pool
        self.forum = forum
        self.enabled = enabled
        self.rules = rules or QuickReportRules()
        # El grifo y los exchanges fondean a muchos fans reales: no unen a nadie.
        self.common_funders = frozenset(common_funders)
        self._print = DailyPrint(secret, "reporte")

    # ================= Reportar =================

    def send(self, member: dict | None, kind: str, target_id: int | None = None, *, community: str = "",
             ranking: str = "", candidate: str = "", page: str = "", lang: str = "",
             visitor: str | None = None, now: datetime | None = None) -> dict:
        """Guarda un reporte. Contesta lo mismo si ya lo había hecho."""
        now = _now(now)
        if not self.enabled:
            raise ForumError(404, "not_found", "Quick reports are off")
        if member is not None and Forum._paused(member, now):
            # La pausa dice que mientras dure no se puede reportar.
            raise ForumError(403, "muted", f"Your wallet is paused until {_iso(member['muted_until'])}")
        with self.pool.connection() as conn:
            purge(conn, now, self.rules.keep_days)
            if kind in ("ranking", "candidate"):
                target_id = self._by_slug(conn, kind, community, ranking, candidate)
            target = self._target(conn, kind, target_id) if target_id is not None else None
            if target is None or target.get("gone"):
                raise ForumError(404, "not_found", "That no longer exists")
            if member is not None and target.get("author") == member["address"]:
                raise ForumError(409, "own_content", "You can't report something you wrote")
            # Un número tras otro: así los topes no se saltan con envíos simultáneos.
            conn.execute("SELECT pg_advisory_xact_lock(%s)", (0x72657075,))  # "repu"
            who = ("member_id", member["id"]) if member is not None else (
                "visitor_hash", self._print.today(conn, visitor or "directo", now))
            count = conn.execute(
                f"SELECT count(*) AS total, count(*) FILTER (WHERE {who[0]} = %s) AS mine "
                "FROM quick_reports WHERE created_at > %s", (who[1], now - timedelta(days=1)),
            ).fetchone()
            if count["mine"] >= self.rules.per_person_per_day or count["total"] >= self.rules.total_per_day:
                raise ForumError(429, "rate_limited", "Too many reports for today. Come back tomorrow.")
            conn.execute(
                f"INSERT INTO quick_reports (target_kind, target_id, page, lang, {who[0]}, created_at) "
                "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
                (kind, target_id, clean_path(page), lang if lang in SITE_LANGS else "", who[1], now),
            )
        return {"sent": True}

    @staticmethod
    def _by_slug(conn: Connection, kind: str, community: str, ranking: str, candidate: str) -> int | None:
        if not all(_SLUG.match(s) for s in (community, ranking, *([candidate] if kind == "candidate" else []))):
            return None
        if kind == "ranking":
            row = conn.execute("SELECT r.id FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id "
                               "WHERE c.slug = %s AND r.slug = %s", (community, ranking)).fetchone()
        else:
            row = conn.execute(
                "SELECT rc.id FROM topic_candidates rc JOIN topics r ON r.id = rc.topic_id "
                "JOIN topic_galaxies c ON c.topic_id = r.id JOIN nodes n ON n.id = rc.node_id "
                "WHERE c.slug = %s AND r.slug = %s AND n.slug = %s", (community, ranking, candidate)).fetchone()
        return row["id"] if row else None

    # ================= Qué es lo reportado =================

    def _target(self, conn: Connection, kind: str, target_id: int) -> dict | None:
        """Qué es y de quién. `gone`: ya lo retiraron. None: nunca existió."""
        if kind == "ranking":
            return conn.execute(
                "SELECT r.title, c.slug::text AS community, r.slug::text AS ranking, NULL AS author "
                "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id WHERE r.id = %s", (target_id,)).fetchone()
        if kind == "candidate":
            # El autor de un candidato es quien lo postuló, si llegó por una ronda.
            return conn.execute(
                "SELECT COALESCE(n.name, n.slug::text) AS title, c.slug::text AS community, r.slug::text AS ranking, "
                "r.title AS ranking_title, n.slug::text AS candidate, "
                "(SELECT m.address FROM proposals nm JOIN forum_members m ON m.id = nm.proposed_by "
                " WHERE nm.round_id = rc.round_id AND nm.status = 'approved' "
                " AND (nm.node_id = rc.node_id OR nm.slug = n.slug) ORDER BY nm.id LIMIT 1) AS author "
                "FROM topic_candidates rc JOIN topics r ON r.id = rc.topic_id "
                "JOIN topic_galaxies c ON c.topic_id = r.id JOIN nodes n ON n.id = rc.node_id WHERE rc.id = %s",
                (target_id,)).fetchone()
        if kind == "post":
            return conn.execute(
                "SELECT t.title, left(p.body, 280) AS excerpt, p.thread_id, m.address AS author, "
                "p.hidden_at IS NOT NULL AS hidden, p.deleted_at IS NOT NULL AS gone "
                "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
                "JOIN forum_members m ON m.id = p.author_id WHERE p.id = %s", (target_id,)).fetchone()
        if kind == "thread":
            # Los comentarios de un ranking se reportan uno por uno, nunca la sección.
            return conn.execute(
                "SELECT t.title, t.id AS thread_id, m.address AS author, t.hidden_at IS NOT NULL AS hidden "
                "FROM forum_threads t JOIN forum_members m ON m.id = t.author_id WHERE t.id = %s AND t.kind <> %s",
                (target_id, COMMENTS_KIND)).fetchone()
        if kind == "image":
            # El fan art de un mensaje (images.py). Lo que espera revisión no se
            # reporta: nadie más lo ve. La foto de avatar se reporta con su mensaje.
            return conn.execute(
                "SELECT t.title, i.alt AS excerpt, p.thread_id, i.post_id, m.address AS author, "
                "i.status <> 'published' AS gone FROM fan_images i JOIN forum_posts p ON p.id = i.post_id "
                "JOIN forum_threads t ON t.id = p.thread_id LEFT JOIN forum_members m ON m.id = i.member_id "
                "WHERE i.id = %s", (target_id,)).fetchone()
        return None

    # ================= La vista del equipo =================

    def overview(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Lo reportado y sin revisar, con sus asociados. Lo de las últimas 24 horas primero."""
        now = _now(now)
        self.forum._require(actor, "moderator", now)
        day, hour = now - timedelta(days=1), now - timedelta(hours=1)
        with self.pool.connection() as conn:
            purge(conn, now, self.rules.keep_days)
            rows = conn.execute(
                "SELECT target_kind AS kind, target_id AS id, count(member_id) AS wallets, "
                "count(visitor_hash) AS signed_out, count(*) FILTER (WHERE created_at > %(day)s) AS last_day, "
                "count(*) FILTER (WHERE created_at > %(hour)s) AS last_hour, "
                "min(created_at) AS first_at, max(created_at) AS last_at FROM quick_reports "
                "WHERE reviewed_at IS NULL GROUP BY target_kind, target_id "
                "ORDER BY last_day DESC, count(*) DESC, max(created_at) DESC LIMIT %(max)s",
                {"day": day, "hour": hour, "max": MAX_TARGETS},
            ).fetchall()
            total = conn.execute(
                "SELECT count(DISTINCT (target_kind, target_id)) AS targets, "
                "count(DISTINCT COALESCE('m' || member_id, visitor_hash)) FILTER (WHERE created_at > %s) AS last_day "
                "FROM quick_reports WHERE reviewed_at IS NULL", (day,)).fetchone()
            people, langs, pages = self._details(conn, rows)
            out = []
            for r in rows:
                key = (r["kind"], r["id"])
                target = self._target(conn, *key)
                if target is None:
                    continue
                out.append({
                    "kind": r["kind"], "id": r["id"], **{k: v for k, v in target.items() if v is not None},
                    "people": r["wallets"] + r["signed_out"], "signed_out": r["signed_out"],
                    "last_day": r["last_day"], "last_hour": r["last_hour"],
                    "first_at": _iso(r["first_at"]), "last_at": _iso(r["last_at"]),
                    "langs": langs[key], "pages": pages[key],
                    **self._associates(conn, target.get("author"), people[key]),
                    "formal_reports": conn.execute(
                        "SELECT count(*) AS n FROM forum_reports WHERE target_kind = %s AND target_id = %s "
                        "AND resolved_at IS NULL", key).fetchone()["n"],
                })
            by_author = Counter(t["author"] for t in out if t.get("author"))
            for t in out:
                # Otras cosas del mismo autor que también tienen señales abiertas.
                t["same_author"] = by_author[t["author"]] - 1 if t.get("author") else 0
        return {"enabled": self.enabled, "keep_days": self.rules.keep_days,
                "targets_total": total["targets"], "people_last_day": total["last_day"], "targets": out}

    def _details(self, conn: Connection, rows: list[dict]):
        """Las wallets, los idiomas y las páginas de cada cosa reportada."""
        people: dict[tuple, list[dict]] = defaultdict(list)
        langs: dict[tuple, dict] = defaultdict(dict)
        pages: dict[tuple, list[str]] = defaultdict(list)
        where = ("FROM quick_reports q JOIN unnest(%s::text[], %s::bigint[]) AS w(kind, id) "
                 "ON w.kind = q.target_kind AND w.id = q.target_id ")
        args = ([r["kind"] for r in rows], [r["id"] for r in rows])
        for p in conn.execute(
                "SELECT q.target_kind, q.target_id, m.address, m.created_at, f.funder, f.checked_at IS NOT NULL AS checked, "
                + BANNED_SQL.format(c="m.chain", a="m.address") + " AS sanctioned " + where +
                "JOIN forum_members m ON m.id = q.member_id "
                "LEFT JOIN wallet_funders f ON f.chain = m.chain AND f.address = m.address "
                "WHERE q.reviewed_at IS NULL ORDER BY q.id", args):
            people[p["target_kind"], p["target_id"]].append(p)
        for g in conn.execute("SELECT q.target_kind, q.target_id, q.lang, count(*) AS n " + where +
                              "WHERE q.reviewed_at IS NULL AND q.lang <> '' "
                              "GROUP BY 1, 2, 3 ORDER BY n DESC, q.lang", args):
            langs[g["target_kind"], g["target_id"]][g["lang"]] = g["n"]
        for g in conn.execute("SELECT q.target_kind, q.target_id, q.page, count(*) AS n " + where +
                              "WHERE q.reviewed_at IS NULL AND q.page <> '' "
                              "GROUP BY 1, 2, 3 ORDER BY n DESC, q.page", args):
            if len(pages[g["target_kind"], g["target_id"]]) < 3:
                pages[g["target_kind"], g["target_id"]].append(g["page"])
        return people, langs, pages

    def _associates(self, conn: Connection, author: str | None, people: list[dict]) -> dict:
        """Quién reporta y con quién comparte origen de fondos: distingue un
        problema de verdad de un ataque en grupo."""
        origins = Counter(p["funder"] for p in people if p["funder"] and p["funder"] not in self.common_funders)
        author_funder = conn.execute("SELECT funder FROM wallet_funders WHERE chain = %s AND address = %s",
                                     (self.forum.chain, author)).fetchone() if author else None
        funder = author_funder["funder"] if author_funder else None
        return {
            "wallets": [{"address": p["address"], "since": _iso(p["created_at"]), "sanctioned": p["sanctioned"]}
                        for p in people[:MAX_WALLETS_SHOWN]],
            "wallets_total": len(people),
            # Grupos de dos o más que reportan lo mismo con el mismo origen.
            "origins": [{"funder": f, "wallets": n} for f, n in origins.most_common() if n > 1],
            # De cuántas todavía no se leyó el origen en la cadena (Granjas de wallets).
            "origins_unread": sum(not p["checked"] for p in people),
            # Cuántas comparten origen con quien escribió lo reportado.
            "with_author_origin": origins[funder] if funder and funder not in self.common_funders else 0,
        }

    def review(self, actor: dict | None, kind: str, target_id: int, now: datetime | None = None) -> dict:
        """El equipo ya lo vio: sale de la vista. Lo que llegue después abre una señal nueva."""
        now = _now(now)
        actor = self.forum._require(actor, "moderator", now)
        if kind not in KINDS:
            raise ForumError(422, "bad_target", "That can't be reported")
        with self.pool.connection() as conn:
            n = conn.execute(
                "UPDATE quick_reports SET reviewed_at = %s, reviewed_by = %s "
                "WHERE target_kind = %s AND target_id = %s AND reviewed_at IS NULL",
                (now, actor["id"], kind, target_id)).rowcount
        return {"reviewed": n}
