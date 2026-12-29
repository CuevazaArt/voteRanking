"""El formulario de contacto: recibir mensajes con folio y frenar el abuso.

Decisión del 15 de diciembre de 2026: un formulario en la web en vez de un correo
público, con frenos para el spam y las bromas, que entrega un folio en pantalla y
pide solo lo necesario. A quien escribe no se le manda ningún correo. Quien
administra puede recibir un aviso, sin datos de nadie (contact_notice.py).

Qué frena el abuso, sin servicios de terceros ni rastreadores:

1. Un **boleto** firmado por este servidor, que se pide al abrir el
   formulario. Sirve una sola vez, vence a las dos horas y no vale si se usa
   antes de unos segundos: nadie escribe un asunto serio tan rápido.
2. Un **campo trampa** que las personas no ven; quien lo llena no pasa.
3. **Límites por día**: por visitante, por correo y en total.
4. El mensaje pide un **motivo**, un nombre, un correo con forma de correo,
   un mínimo de detalle y confirmar que el asunto es real. Un mensaje
   idéntico a otro reciente no se guarda dos veces.

Lo que manda quien administra, con su sesión abierta, es una **prueba**: queda
marcado, no pide confirmar que el asunto es real y no gasta los topes de los
demás; tiene el suyo. Decisión del 29 de diciembre de 2026.

Todos los números son provisionales, como el resto del paradigma, y se
ajustan con la experiencia. Los mensajes solo los lee el admin
(docs/CONTACTO.md).
"""

from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from psycopg import errors
from psycopg_pool import ConnectionPool

from .forum import Forum, ForumError
from .huella import DailyPrint
from .limpio import clean_text

REASONS = ("privacy", "takedown", "press", "support", "other")
# Los motivos con valor legal tienen su propio cupo diario (ContactRules.legal_per_day).
LEGAL_REASONS = ("privacy", "takedown")
STATUSES = ("new", "attended", "discarded")
# Letras del folio: sin I, L, O ni U, que se confunden al dictarlas o copiarlas.
_FOLIO_LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
_EMAIL = re.compile(r"^[^@\s]{1,64}@[^@\s.]+(\.[^@\s.]+)+$")
# Japonés, coreano y chino dicen lo mismo con menos caracteres.
_DENSE = re.compile(r"[぀-ヿ㐀-鿿가-힯]")


@dataclass(frozen=True)
class ContactRules:
    """Límites provisionales del formulario de contacto."""

    # Segundos mínimos entre pedir el boleto y enviar el mensaje.
    min_seconds: int = 8
    ticket_hours: int = 2
    # Envíos aceptados en 24 horas.
    per_visitor_per_day: int = 3
    per_email_per_day: int = 3
    total_per_day: int = 200
    # Cupo aparte para los avisos de retiro y de privacidad, que tienen valor
    # legal: llenar el tope general con otros motivos no debe bloquearlos
    # (revisión de ataques, hallazgo M2, 19 de diciembre de 2026).
    legal_per_day: int = 100
    # Las pruebas de quien administra: tope aparte, para que no gasten el de nadie.
    tests_per_day: int = 10
    # Detalle mínimo del mensaje, en caracteres.
    min_detail: int = 40


def _now(now: datetime | None) -> datetime:
    return (now or datetime.now(timezone.utc)).astimezone(timezone.utc)


def _iso(value: datetime | None) -> str | None:
    return None if value is None else value.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _clean(value: str) -> str:
    """Sin espacios en los extremos ni nada que no se vea (limpio.py)."""
    return clean_text(value).strip()


def detail(text: str) -> int:
    """Cuánto detalle trae un texto: sus caracteres, y los de escrituras densas valen más."""
    text = "".join(text.split())
    dense = len(_DENSE.findall(text))
    return int(len(text) - dense + dense * 2.5)


class Contact:
    def __init__(self, pool: ConnectionPool, *, secret: str, rules: ContactRules | None = None) -> None:
        if not secret:
            raise ValueError("El formulario de contacto necesita una llave para firmar sus boletos")
        self.pool = pool
        self._secret = secret.encode()
        self._print = DailyPrint(secret, "visitante")
        self.rules = rules or ContactRules()

    # ================= Boleto =================

    def _sign(self, text: str) -> str:
        return hmac.new(self._secret, text.encode(), hashlib.sha256).hexdigest()[:32]

    def ticket(self, now: datetime | None = None) -> dict:
        """Un boleto para enviar un mensaje. No guarda nada: va firmado."""
        now = _now(now)
        base = f"v1.{int(now.timestamp())}.{secrets.token_hex(8)}"
        return {
            "ticket": f"{base}.{self._sign(base)}",
            "min_seconds": self.rules.min_seconds,
            "expires_at": _iso(now + timedelta(hours=self.rules.ticket_hours)),
        }

    def _read_ticket(self, ticket: str, now: datetime) -> str:
        """Revisa el boleto y devuelve su identificador."""
        parts = (ticket or "").split(".")
        bad = ForumError(410, "bad_ticket", "The form expired. Open it again and resend.")
        if len(parts) != 4 or parts[0] != "v1" or not parts[1].isdigit():
            raise bad
        base = ".".join(parts[:3])
        if not hmac.compare_digest(self._sign(base), parts[3]):
            raise bad
        age = now.timestamp() - int(parts[1])
        if age > self.rules.ticket_hours * 3600:
            raise bad
        if age < self.rules.min_seconds:
            raise ForumError(425, "too_fast", "That was very fast. Check your message and send it in a few seconds.")
        return parts[2]

    # ================= Enviar =================

    def send(self, *, ticket: str, reason: str, name: str, email: str, body: str, confirmed: bool,
             content_ref: str = "", lang: str = "", trap: str = "", visitor: str | None = None,
             test: bool = False, now: datetime | None = None) -> dict:
        """Guarda un mensaje y devuelve su folio.

        `test`: lo manda quien administra. Lo dice su sesión (api.py), nunca el formulario."""
        now = _now(now)
        if (trap or "").strip():
            raise ForumError(422, "trap", "We couldn't receive the message. Reload the page and try again.")
        if reason not in REASONS:
            raise ForumError(422, "bad_reason", "Choose the reason for your message")
        name, email, body, content_ref = _clean(name), _clean(email).lower(), _clean(body), _clean(content_ref)
        if not 2 <= len(name) <= 80:
            raise ForumError(422, "bad_name", "Write your name (between 2 and 80 characters)")
        if len(email) > 254 or not _EMAIL.match(email):
            raise ForumError(422, "bad_email", "That doesn't look like an email address. Check it.")
        if reason == "takedown" and not 5 <= len(content_ref) <= 500:
            raise ForumError(422, "bad_content", "Say which content you want removed: its link, or the topic and the candidate")
        if reason != "takedown":
            content_ref = ""
        if len(body) > 4000:
            raise ForumError(422, "too_long", "The message is too long (4,000 characters at most)")
        if detail(body) < self.rules.min_detail or len(set(body.lower())) < 8:
            raise ForumError(422, "too_short", "Tell us a bit more: the message needs more detail")
        if not confirmed and not test:
            raise ForumError(422, "not_confirmed", "Confirm that your message is true to send it")
        ticket_id = self._read_ticket(ticket, now)
        lang = lang if re.fullmatch(r"[a-z]{2}", lang or "") else ""
        body_hash = hashlib.sha256(" ".join(body.lower().split()).encode()).hexdigest()
        since = now - timedelta(days=1)
        with self.pool.connection() as conn:
            # Uno a la vez: así los límites no se saltan con envíos simultáneos.
            conn.execute("SELECT pg_advisory_xact_lock(%s)", (0x636F6E74,))  # "cont"
            conn.execute("DELETE FROM contact_tickets WHERE used_at < %s", (since,))
            # La huella de hoy y la de ayer: cambia cada día y no sirve para seguir a nadie (huella.py).
            hashes = self._print.last_day(conn, visitor or "directo", now)
            row = conn.execute(
                "SELECT count(*) FILTER (WHERE reason NOT IN ('takedown', 'privacy')) AS total, "
                "count(*) FILTER (WHERE reason IN ('takedown', 'privacy')) AS legal, "
                "count(*) FILTER (WHERE visitor_hash = ANY(%s)) AS visitor, "
                "count(*) FILTER (WHERE email = %s) AS email, "
                "max(folio) FILTER (WHERE body_hash = %s) AS same "
                "FROM contact_messages WHERE created_at > %s AND NOT is_test",
                (hashes, email, body_hash, since),
            ).fetchone()
            if test:
                # Una prueba se puede repetir igual, y su único tope es el suyo.
                tests = conn.execute("SELECT count(*) AS n FROM contact_messages WHERE created_at > %s AND is_test",
                                     (since,)).fetchone()["n"]
                if tests >= self.rules.tests_per_day:
                    raise ForumError(429, "rate_limited", "You've reached the daily message limit. Come back tomorrow.")
            elif row["same"]:
                raise ForumError(409, "duplicate", "We already received that message. There's no need to send it again.")
            elif row["visitor"] >= self.rules.per_visitor_per_day or row["email"] >= self.rules.per_email_per_day:
                raise ForumError(429, "rate_limited", "You've reached the daily message limit. Come back tomorrow.")
            legal = reason in LEGAL_REASONS
            if not test and ((row["legal"] >= self.rules.legal_per_day) if legal
                             else (row["total"] >= self.rules.total_per_day)):
                raise ForumError(429, "contact_full", "Too many messages arrived today. Try again tomorrow.")
            try:
                with conn.transaction():
                    conn.execute("INSERT INTO contact_tickets (id, used_at) VALUES (%s, %s)", (ticket_id, now))
            except errors.UniqueViolation:
                raise ForumError(410, "bad_ticket", "The form expired. Open it again and resend.") from None
            folio = self._new_folio(conn)
            conn.execute(
                "INSERT INTO contact_messages (folio, reason, name, email, content_ref, body, lang, "
                "visitor_hash, body_hash, is_test, created_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                (folio, reason, name, email, content_ref, body, lang, hashes[0], body_hash, test, now),
            )
        return {"folio": folio, "reason": reason, "received_at": _iso(now), "test": test}

    @staticmethod
    def _new_folio(conn) -> str:
        for _ in range(20):
            code = "".join(secrets.choice(_FOLIO_LETTERS) for _ in range(8))
            folio = f"VR-{code[:4]}-{code[4:]}"
            if conn.execute("SELECT 1 FROM contact_messages WHERE folio = %s", (folio,)).fetchone() is None:
                return folio
        raise ForumError(503, "busy", "We couldn't issue a reference number. Try again in a moment.")

    # ================= Bandeja (solo admin) =================

    def inbox(self, actor: dict | None, status: str | None = None, before: int | None = None,
              limit: int = 30) -> dict:
        """Los mensajes recibidos, del más nuevo al más viejo."""
        Forum._require(actor, "admin")
        if status is not None and status not in STATUSES:
            raise ForumError(422, "bad_status", "That status doesn't exist")
        limit = max(1, min(limit, 100))
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT id, folio, reason, status, name, email, content_ref, body, lang, is_test AS test, created_at, status_at "
                "FROM contact_messages WHERE (%s::text IS NULL OR status = %s) AND (%s::bigint IS NULL OR id < %s) "
                "ORDER BY id DESC LIMIT %s",
                (status, status, before, before, limit),
            ).fetchall()
            counts = {r["status"]: r["n"] for r in conn.execute(
                "SELECT status, count(*) AS n FROM contact_messages GROUP BY status")}
        return {
            "messages": [{**r, "created_at": _iso(r["created_at"]), "status_at": _iso(r["status_at"])} for r in rows],
            "counts": {s: counts.get(s, 0) for s in STATUSES},
        }

    def set_status(self, actor: dict | None, message_id: int, status: str, now: datetime | None = None) -> dict:
        """El admin marca un mensaje como atendido, descartado o nuevo otra vez."""
        actor = Forum._require(actor, "admin")
        if status not in STATUSES:
            raise ForumError(422, "bad_status", "That status doesn't exist")
        with self.pool.connection() as conn:
            row = conn.execute(
                "UPDATE contact_messages SET status = %s, status_at = %s, status_by = %s WHERE id = %s "
                "RETURNING id, folio, status, status_at",
                (status, _now(now), actor["id"], message_id),
            ).fetchone()
        if row is None:
            raise ForumError(404, "not_found", "That message doesn't exist")
        return {**row, "status_at": _iso(row["status_at"])}
