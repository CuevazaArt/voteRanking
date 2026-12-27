"""Medición propia de la alpha: solo con permiso, sin IP, borrada a los 90 días.

Decidido por Juan el 17 de diciembre de 2026 ("Sí, sigue así" a las
recomendaciones de docs/ALPHA_CERRADA.md): para saber si la alpha cerrada
funciona hace falta contar algo, y se cuenta en casa, en Neon, sin servicios
de terceros.

Las reglas, en orden de importancia (docs/MEDICION.md):

1. **Solo con permiso.** El navegador solo envía eventos después de que la
   persona dice que sí en el aviso del sitio. Si dice que no, o su navegador
   pide no ser rastreado (Global Privacy Control o Do Not Track), no se envía
   nada. El lector no puede comprobar el permiso: lo respeta la web.
2. **Sin IP.** El puente pasa la dirección de quien escribe para el freno por
   visitante (limits.py, en memoria); aquí no llega ni se guarda.
3. **Seudónimo que la persona controla.** Al decir que sí, su navegador
   elige un identificador al azar. Aquí se guarda solo su huella firmada con
   una llave del lector. Si retira el permiso, la web pide borrar todo lo de
   esa huella.
4. **Poco y cerrado.** Una lista fija de eventos, la ruta de la página sin
   "?…" y sin wallets ni huellas de transacciones, el idioma y si llegó por la
   invitación de la alpha. Nada de lo que la persona escribe.
5. **90 días.** Cada envío borra de paso lo que tenga más de 90 días.

Los topes son provisionales, como el resto del paradigma.
"""

from __future__ import annotations

import hashlib
import hmac
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from psycopg_pool import ConnectionPool

from .forum import Forum, ForumError

EVENTS = (
    "page_view", "alpha_welcome", "wallet_connected",
    "vote_open", "vote_signed", "vote_failed", "vote_free", "vote_paid",
    "share", "comment_post", "forum_post", "contact_sent", "ai_panel_open",
)
COHORTS = ("", "alpha")
_VISITOR = re.compile(r"^[0-9a-f]{32}$")
_DETAIL = re.compile(r"^[a-z0-9_-]{0,32}$")
_LANG = re.compile(r"^[a-z]{2}$")
# Direcciones de XRPL (r + base58) y huellas de transacciones (64 hex).
_WALLET = re.compile(r"\br[1-9A-HJ-NP-Za-km-z]{24,34}\b")
_TX = re.compile(r"\b[0-9A-Fa-f]{64}\b")
# El código de un perfil o de un reto (profiles.py): diría a quién visitó cada quien.
_SOCIAL = re.compile(r"/(fan|challenge)/[^/]+")


@dataclass(frozen=True)
class MeasureRules:
    """Topes provisionales de la medición."""

    keep_days: int = 90
    per_batch: int = 25
    per_visitor_per_day: int = 2000
    total_per_day: int = 50_000
    max_path: int = 200


def _now(now: datetime | None) -> datetime:
    return (now or datetime.now(timezone.utc)).astimezone(timezone.utc)


def clean_path(path: str, max_len: int = 200) -> str:
    """La ruta de la página, sin lo que va tras "?" o "#", sin wallets, huellas ni códigos de perfiles y retos."""
    path = (path or "").split("?", 1)[0].split("#", 1)[0].strip()
    if not path.startswith("/"):
        return ""
    path = "".join(ch for ch in path if " " < ch < "\x7f")
    path = _SOCIAL.sub(r"/\1/:code", _TX.sub(":tx", _WALLET.sub(":wallet", path)))
    return path[:max_len]


class Measure:
    def __init__(self, pool: ConnectionPool, *, secret: str, rules: MeasureRules | None = None) -> None:
        if not secret:
            raise ValueError("La medición necesita una llave para firmar las huellas")
        self.pool = pool
        self._secret = secret.encode()
        self.rules = rules or MeasureRules()

    def _hash(self, visitor: str) -> str:
        if not _VISITOR.match(visitor or ""):
            raise ForumError(422, "bad_visitor", "That measurement id isn't valid")
        return hmac.new(self._secret, f"medicion:{visitor}".encode(), hashlib.sha256).hexdigest()[:32]

    def record(self, *, visitor: str, events: list[dict], lang: str = "", cohort: str = "",
               now: datetime | None = None) -> dict:
        """Guarda los eventos de un envío. Devuelve cuántos se guardaron."""
        now = _now(now)
        visitor_hash = self._hash(visitor)
        if cohort not in COHORTS:
            raise ForumError(422, "bad_cohort", "That group doesn't exist")
        lang = lang if _LANG.match(lang or "") else ""
        if not isinstance(events, list) or not events:
            raise ForumError(422, "no_events", "There's nothing to save")
        if len(events) > self.rules.per_batch:
            raise ForumError(422, "too_many", f"Send at most {self.rules.per_batch} events at a time")
        rows = []
        for event in events:
            name = (event or {}).get("name")
            if name not in EVENTS:
                raise ForumError(422, "bad_event", "That event isn't on the list")
            detail = str(event.get("detail") or "")
            if not _DETAIL.match(detail):
                raise ForumError(422, "bad_detail", "That event detail isn't valid")
            rows.append((name, clean_path(str(event.get("path") or ""), self.rules.max_path), detail,
                         lang, cohort, visitor_hash, now))
        since = now - timedelta(days=1)
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM measure_events WHERE created_at < %s",
                         (now - timedelta(days=self.rules.keep_days),))
            row = conn.execute(
                "SELECT count(*) AS total, count(*) FILTER (WHERE visitor_hash = %s) AS visitor "
                "FROM measure_events WHERE created_at > %s",
                (visitor_hash, since),
            ).fetchone()
            room = min(self.rules.per_visitor_per_day - row["visitor"], self.rules.total_per_day - row["total"])
            if room <= 0:
                # Sin error para la persona: la medición nunca estorba al sitio.
                return {"saved": 0, "full": True}
            rows = rows[:room]
            with conn.cursor() as cur:
                cur.executemany(
                    "INSERT INTO measure_events (name, path, detail, lang, cohort, visitor_hash, created_at) "
                    "VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    rows,
                )
        return {"saved": len(rows), "full": False}

    def forget(self, *, visitor: str) -> dict:
        """Borra todo lo de un visitante que retiró su permiso."""
        visitor_hash = self._hash(visitor)
        with self.pool.connection() as conn:
            cur = conn.execute("DELETE FROM measure_events WHERE visitor_hash = %s", (visitor_hash,))
            return {"deleted": cur.rowcount}

    def summary(self, actor: dict | None, days: int = 30, now: datetime | None = None) -> dict:
        """Resumen para el admin: visitantes y eventos por día, por grupo y páginas más vistas."""
        Forum._require(actor, "admin")
        now = _now(now)
        days = max(1, min(days, self.rules.keep_days))
        since = now - timedelta(days=days)
        with self.pool.connection() as conn:
            per_day = conn.execute(
                "SELECT to_char(date_trunc('day', created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day, "
                "count(DISTINCT visitor_hash) AS visitors, count(*) AS events, "
                "count(DISTINCT visitor_hash) FILTER (WHERE cohort = 'alpha') AS alpha_visitors "
                "FROM measure_events WHERE created_at > %s GROUP BY 1 ORDER BY 1",
                (since,),
            ).fetchall()
            by_name = {r["name"]: {"events": r["events"], "visitors": r["visitors"]} for r in conn.execute(
                "SELECT name, count(*) AS events, count(DISTINCT visitor_hash) AS visitors "
                "FROM measure_events WHERE created_at > %s GROUP BY name",
                (since,),
            )}
            pages = conn.execute(
                "SELECT path, count(*) AS views, count(DISTINCT visitor_hash) AS visitors "
                "FROM measure_events WHERE created_at > %s AND name = 'page_view' "
                "GROUP BY path ORDER BY views DESC, path LIMIT 20",
                (since,),
            ).fetchall()
            # Cuántos volvieron otro día: visitantes vistos en dos días distintos o más.
            back = conn.execute(
                "SELECT count(*) AS n FROM (SELECT visitor_hash FROM measure_events WHERE created_at > %s "
                "GROUP BY visitor_hash HAVING count(DISTINCT date_trunc('day', created_at AT TIME ZONE 'UTC')) > 1) v",
                (since,),
            ).fetchone()
            totals = conn.execute(
                "SELECT count(DISTINCT visitor_hash) AS visitors, "
                "count(DISTINCT visitor_hash) FILTER (WHERE cohort = 'alpha') AS alpha_visitors "
                "FROM measure_events WHERE created_at > %s",
                (since,),
            ).fetchone()
            # El panel de IA (docs/PANEL_DE_IA.md): de quienes votaron, cuántos lo abrieron.
            panel = conn.execute(
                "SELECT count(*) AS voters, count(*) FILTER (WHERE opened) AS opened FROM ("
                "  SELECT bool_or(name = 'ai_panel_open') AS opened FROM measure_events WHERE created_at > %s "
                "  GROUP BY visitor_hash HAVING bool_or(name IN ('vote_free', 'vote_paid'))) v",
                (since,),
            ).fetchone()
        return {
            "days": days,
            "ai_panel": {"voters": panel["voters"], "opened": panel["opened"]},
            "visitors": totals["visitors"],
            "alpha_visitors": totals["alpha_visitors"],
            "returning_visitors": back["n"],
            "per_day": per_day,
            "events": {name: by_name.get(name, {"events": 0, "visitors": 0}) for name in EVENTS},
            "top_pages": pages,
        }
