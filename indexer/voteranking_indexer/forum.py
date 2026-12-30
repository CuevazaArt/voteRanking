"""El foro y el ciclo de vida de los rankings.

Decisiones del fundador (14 de diciembre de 2026):

1. El foro vive en este servicio y en la misma base que el lector. La web
   solo hace de puente, para que la sesión quede en una cookie del sitio.
2. Se entra firmando un reto con la wallet (auth.py). La sesión dura 30 días
   (12 horas para moderadores y admin desde el 19 de diciembre de 2026).
3. Roles **fan**, **moderador** y **admin**. El admin es la wallet del
   fundador (variable VR_ADMIN_WALLETS) y nombra moderadores. Los fans
   postulan y apoyan; el equipo cura. Los mensajes salen al instante y se
   moderan después: reportar, cola, ocultar sin borrar y un registro público.
   Con 3 reportes un mensaje se oculta hasta que alguien lo revise. Cada
   wallet tiene límites diarios.

Moderación más firme (decisiones del dueño, 15 de diciembre de 2026):

- Para ocultar solo cuentan los reportes de wallets con algo de antigüedad
  (ver REPORTER_MIN_AGE_DAYS). Los de cuentas nuevas se guardan y la
  moderación los ve, pero no suman.
- Solo el admin pausa o quita la pausa a un moderador; un moderador pausa
  fans. Al admin no lo pausa nadie.
- Un moderador en pausa pierde sus poderes de moderación mientras dure.
- Si se oculta el hilo de una postulación, su nombre deja de mostrarse al
  público (en la lista de postulaciones y en el registro); el equipo lo
  sigue viendo.
4. A XRPL solo va la huella de la lista final de cada ronda, que firma el
   fundador desde Xaman con la cuenta del proyecto. Lo escrito en el foro
   nunca va a la cadena.

Escalera de alcance y retiro (19 de diciembre de 2026, revisión de ataques;
migración 0018). Cada quien publica en su nombre; el equipo confirma faltas
("fault") y reduce el alcance de quien incurre en odio: a la 1ª falta el
mensaje se pliega y pierde su tarjeta para compartir; desde la 2ª lo nuevo
que escriba espera aprobación del equipo; a la 3ª ya no escribe en el foro.
Las amenazas, los datos personales y el abuso infantil se retiran al recibir
el aviso ("remove": el texto se borra de verdad) y también cuentan como falta.

Reportes más firmes (misma revisión, hallazgo A1): para ocultar solo cuentan
las wallets con antigüedad Y voto contado, las wallets fondeadas por la misma
cuenta cuentan como una sola, y los reportes ocultan solos a lo sumo
`auto_hide_per_day` mensajes al día; pasado el tope, lo reportado espera en
la cola.

Leer el foro no pide wallet; escribir sí ("solo con wallet hasta alcanzar
madurez"). Los límites y duraciones son provisionales, como el resto del
paradigma, y se ajustan con la experiencia.
"""

from __future__ import annotations

import hashlib
import logging
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Callable, Iterable

from psycopg import Connection, errors
from psycopg_pool import ConnectionPool

from . import account, auth, catalog, ciclo, engine, paradigma
from .idiomas import BASE_LANG, SITE_LANGS
from .limpio import clean_text
from .receipts import ProofError, SignInProof

log = logging.getLogger(__name__)

# Los idiomas del sitio (frontend/lib/i18n). Cada hilo y cada mensaje guarda
# en cuál se escribió, para ofrecer la traducción a quien lee en otro
# (traduccion.py). Si no llega o no es uno de estos, se guarda el idioma base.


def _site_lang(lang: str | None) -> str:
    lang = (lang or "").strip().lower()[:2]
    return lang if lang in SITE_LANGS else BASE_LANG

# Los gustos del miembro `m`, solo para él: no salen en ninguna lectura pública.
# Un tema que se quedó sin rankings no cuenta: si no, ocuparía un lugar sin verse.
_TASTES = ("ARRAY(SELECT tn.slug::text FROM member_tastes mt JOIN nodes tn ON tn.id = mt.node_id "
           "WHERE mt.member_id = {m}.id AND tn.retired_at IS NULL AND EXISTS (SELECT 1 FROM topics tr "
           " JOIN topic_galaxies tg ON tg.topic_id = tr.id WHERE tg.id = tn.id AND tr.status <> 'archived') ORDER BY tn.slug) AS tastes")

ROLES = ("fan", "moderator", "admin")
THREAD_KINDS = ("discussion", "topic_proposal")  # las de postulación nacen al postular
# El hilo de comentarios de un ranking ('comments') nace con su primer
# comentario y no sale en la lista general del foro (docs/COMENTARIOS.md).
COMMENTS_KIND = "comments"
# Un comentario es corto: cabe en una tarjeta para compartir. PROVISIONAL.
COMMENT_MAX = 1000
# Cuántos comentarios trae cada página, como máximo.
COMMENTS_PAGE_MAX = 50
# "agent_orders": le da órdenes al asistente de IA de quien lo lee (docs/AGENTES.md).
REPORT_REASONS = ("spam", "abuse", "off_topic", "illegal", "rights", "agent_orders", "other")
# Cómo dice quien publica que escribió su mensaje (migración 0045). Lo elige él, puede no decir
# nada y no toca ningún conteo: ni votos, ni apoyos, ni puntos, ni la mejor defensa.
WRITTEN = ("ai_assisted", "own_words")
# La escalera de alcance (migración 0018). PROVISIONAL.
LADDER_ACTIONS = ("fault", "remove", "approve")
LADDER_REVIEW = 2  # desde la 2ª falta, lo nuevo espera aprobación
LADDER_OUT = 3     # a la 3ª, ya no escribe en el foro
# Lo que se retira al recibir el aviso, sin esperar: obligación legal en casi todos los países.
REMOVAL_CATEGORIES = ("threat", "personal_data", "child_abuse", "other_illegal")
_ADDRESS = re.compile(r"^r[1-9A-HJ-NP-Za-km-z]{24,34}$")
_SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
# Tope de retos vivos en total: frena a quien pide retos sin parar.
MAX_LIVE_CHALLENGES = 5000
# Retos vivos por wallet. Pedir uno nuevo no borra los anteriores (así nadie
# puede invalidar a propósito el reto que otra persona está firmando); solo
# se descartan los más viejos cuando una wallet pasa de este número.
MAX_LIVE_CHALLENGES_PER_WALLET = 10
# Cuántos apodos se piden de una vez, como máximo.
MAX_IDENTITIES = 60
# Las wallets de la entrada de práctica empiezan así (lib/forum.ts). El
# servidor lo exige para que nadie entre sin firmar con la dirección de otra
# persona.
PRACTICE_PREFIX = "rPractica"
# Bandera de XRPL: la cuenta desactivó su llave maestra.
LSF_DISABLE_MASTER = 0x00100000

# Antigüedad para que un reporte cuente para ocultar solo (PROVISIONAL,
# decisión del dueño del 15 de diciembre de 2026, endurecida el 19 de
# diciembre por el hallazgo A1: tres wallets nuevas que votaban gratis podían
# ocultar cualquier mensaje). Al momento de reportar, la wallet debe cumplir
# las dos:
#   - su miembro del foro existe desde hace al menos REPORTER_MIN_AGE_DAYS, y
#   - tiene al menos REPORTER_MIN_COUNTED_VOTES votos contados por el lector
#     (votes.accepted) emitidos antes del reporte.
# Los reportes de cuentas más nuevas se guardan igual y la moderación los ve
# en la cola, pero no suman al umbral de ocultado automático.
REPORTER_MIN_AGE_DAYS = 7
REPORTER_MIN_COUNTED_VOTES = 1

# ¿La wallet (chain, address) está expulsada por fingir ser muchos, o la
# fondeó una cuenta de la lista negra? (migración 0017, sanciones.py)
BANNED_SQL = (
    "(EXISTS (SELECT 1 FROM wallet_sanctions s WHERE s.chain = {c} AND s.address = {a} "
    "         AND s.banned_at IS NOT NULL) "
    " OR EXISTS (SELECT 1 FROM wallet_funders f JOIN funder_blacklist b "
    "            ON b.chain = f.chain AND b.funder = f.funder WHERE f.chain = {c} AND f.address = {a}))"
)


def same_person_sql(common_funders: Iterable[str] = (), alias: str = "rm") -> str:
    """De qué persona es una wallet: la cuenta que la fondeó, si se sabe. Una
    cuenta de `common_funders` (el faucet de la Testnet, un exchange) fondea a
    miles de fans distintos y no une a nadie."""
    known = ", ".join(f"'{a}'" for a in sorted(common_funders) if a.isalnum())
    skip = f"AND wf.funder NOT IN ({known}) " if known else ""
    return ("COALESCE((SELECT 'f:' || wf.funder FROM wallet_funders wf WHERE wf.chain = " + alias + ".chain "
            "          AND wf.address = " + alias + ".address AND wf.funder IS NOT NULL " + skip + "), "
            "'w:' || " + alias + ".address)")


# Las reacciones a un mensaje (migración 0022). Ninguna es negativa: para lo
# que no va están los reportes.
REACTIONS = ("applause", "good_point", "convinced", "fun")


@dataclass(frozen=True)
class ForumRules:
    """Límites provisionales del foro (por wallet, en 24 horas)."""

    threads_per_day: int = 5
    posts_per_day: int = 40
    proposals_per_day: int = 5
    reports_per_day: int = 20
    # Poner y quitar reacciones: cada cambio cuenta uno.
    reactions_per_day: int = 300
    # Con tantos reportes de wallets distintas (y con antigüedad, ver abajo),
    # el mensaje se oculta solo hasta que un moderador lo revise.
    auto_hide_reports: int = 3
    # Tope de ocultamientos automáticos por día entre todos; pasado el tope,
    # lo reportado espera en la cola sin ocultarse (hallazgo A1).
    auto_hide_per_day: int = 10
    # Qué antigüedad necesita quien reporta para que su reporte sume.
    reporter_min_age_days: int = REPORTER_MIN_AGE_DAYS
    reporter_min_counted_votes: int = REPORTER_MIN_COUNTED_VOTES
    # La lista fundadora de un ranking necesita al menos estos candidatos.
    min_founding_candidates: int = 2
    # El aviso de "te contestaron": de cuántos días atrás, y cuántas de una vez.
    answers_days: int = 14
    answers_shown: int = 20
    # Cuántas personas distintas hacen de un mensaje "la mejor defensa".
    defense_people: int = 3


def league_owner_left(conn: Connection, chain: str, address: str, now: datetime) -> None:
    """El dueño de un agente (league.py) borró su cuenta: se va lo que escribió y su relación
    con el agente. Los votos que el agente ya había dado se quedan, como los de cualquier fan
    que borra la suya, y desde entonces ya no puede votar."""
    conn.execute(
        "UPDATE league_agents SET owner_address = NULL, owner_funder = NULL, name = NULL, name_key = NULL, character = '', "
        "runs_on = '', show_owner = false, withdrawn_at = COALESCE(withdrawn_at, %s) WHERE chain = %s AND owner_address = %s",
        (now, chain, address))


class ForumError(Exception):
    """Algo que la persona pidió no se puede hacer. `status` es el código HTTP."""

    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def _now(now: datetime | None) -> datetime:
    return (now or datetime.now(timezone.utc)).astimezone(timezone.utc)


def _phase(row: dict, plan, now: datetime) -> str:
    """La fase que ve la gente: hasta que el admin cierra la lista, sigue la curación."""
    if row["list_closed_at"] is not None:
        return "closed"
    if plan is None:
        return "upcoming"
    phase = plan.phase(now)
    return "curation" if phase == "closed" else phase


def _iso(value: datetime | None) -> str | None:
    return None if value is None else ciclo.iso(value)


def _text(value: str, field: str, low: int, high: int) -> str:
    value = clean_text(value).strip()
    if not low <= len(value) <= high:
        raise ForumError(422, "bad_length", f"{field} must be between {low} and {high} characters")
    return value


def _written(mark: str | None) -> str | None:
    if mark is not None and mark not in WRITTEN:
        raise ForumError(422, "bad_data", "That mark doesn't exist")
    return mark


class Forum:
    def __init__(self, pool: ConnectionPool, *, chain: str = "xrpl-testnet",
                 admin_wallets: tuple[str, ...] = (), practice_login: bool = False,
                 project_account: str = "", rules: ForumRules | None = None,
                 vote_rules: engine.Rules | None = None,
                 fetch_tx: Callable[[str], dict] | None = None,
                 fetch_account: Callable[[str], dict] | None = None,
                 sites: tuple[str, ...] = auth.SITE_DOMAINS, sign_in_proof: SignInProof | None = None,
                 common_funders: Iterable[str] = ()) -> None:
        self.pool = pool
        self.chain = chain
        self.admin_wallets = frozenset(admin_wallets)
        self.practice_login_enabled = practice_login
        self.project_account = project_account
        self.rules = rules or ForumRules()
        self.vote_rules = vote_rules
        # La temporada que corre y cuándo se leyó (_age_due).
        self._season: tuple[dict | None, datetime] = (None, datetime.min.replace(tzinfo=timezone.utc))
        # Lee una transacción de la cadena por su hash (para comprobar huellas).
        self.fetch_tx = fetch_tx
        # Lee una cuenta de la cadena (para saber si su llave maestra sigue activa).
        self.fetch_account = fetch_account
        # Los sitios que pueden nombrarse en lo que firma la wallet (auth.py).
        self.sites = sites
        # El faucet y los exchanges: fondean a mucha gente y no la hacen una sola
        # persona al contar apoyos. En los reportes sí siguen contando como una
        # (_REPORTER_KEY): ahí el cuidado es que nadie oculte mensajes en grupo.
        self.common_funders = frozenset(common_funders)
        # Con Clean Count encendido (sanciones.py lo pone), el público no lee qué wallets se
        # expulsaron: ni en el registro ni en la marca de sus mensajes (docs/CLEAN_COUNT.md).
        self.veil_banned = False
        strict, self._SAME_PERSON = Forum._SAME_PERSON, same_person_sql(self.common_funders)
        self._THREAD_GLANCE = Forum._THREAD_GLANCE.replace(strict, self._SAME_PERSON)
        # Avisa que una wallet abrió su cuenta con una firma: sus votos en espera
        # empiezan a contar (Store.open_account). Lo pone create_app.
        self.on_account_opened: Callable[[str], object] | None = None
        # Quien revisa la firma única (receipts.py). Sin él, solo la firma directa.
        self.sign_in_proof = sign_in_proof

    # ================= Sesión =================

    def challenge(self, address: str, now: datetime | None = None, host: str | None = None) -> dict:
        """Un reto para que la wallet lo firme. `host` es el sitio donde está la persona."""
        if not _ADDRESS.match(address or ""):
            raise ForumError(422, "bad_address", "That doesn't look like an XRPL address")
        ch = auth.new_challenge(address, _now(now), site=auth.site_for(host, self.sites), chain=self.chain)
        with self.pool.connection() as conn:
            # Limpieza de paso: los retos vencidos ya no sirven.
            conn.execute("DELETE FROM auth_challenges WHERE expires_at < %s", (_now(now) - timedelta(days=1),))
            # Varios retos vivos por wallet; se descartan los más viejos de más.
            conn.execute(
                "DELETE FROM auth_challenges WHERE nonce IN ("
                " SELECT nonce FROM auth_challenges WHERE chain = %s AND address = %s AND used_at IS NULL"
                " ORDER BY created_at DESC, nonce OFFSET %s)",
                (self.chain, address, MAX_LIVE_CHALLENGES_PER_WALLET - 1),
            )
            self._room_for_challenge(conn, _now(now))
            conn.execute(
                "INSERT INTO auth_challenges (nonce, chain, address, message, created_at, expires_at) "
                "VALUES (%s, %s, %s, %s, %s, %s)",
                (ch.nonce, self.chain, address, ch.message, _now(now), ch.expires_at),
            )
        return {
            "nonce": ch.nonce, "message": ch.message, "expires_at": _iso(ch.expires_at),
            "memo": auth.challenge_memo(ch.message),
        }

    @staticmethod
    def _room_for_challenge(conn: Connection, now: datetime) -> None:
        Forum._forget_closed(conn, now)  # limpieza de paso
        live = conn.execute("SELECT count(*) AS n FROM auth_challenges WHERE used_at IS NULL AND expires_at > %s",
                            (now,)).fetchone()["n"]
        if live >= MAX_LIVE_CHALLENGES:
            raise ForumError(429, "busy", "Too many sign-ins are in progress. Try again in a few minutes.")

    def start_sign_in(self, now: datetime | None = None) -> dict:
        """El primer paso de la firma única: un número de un solo uso. Todavía no
        se sabe qué wallet va a firmar."""
        if self.sign_in_proof is None:
            raise ForumError(404, "single_off", "Signing in with one signature isn't set up on this server")
        return self.new_sign_in_nonce(now)

    def new_sign_in_nonce(self, now: datetime | None = None) -> dict:
        """El número de un solo uso, venga después un comprobante o una solicitud
        firmada que creó este servidor (xaman.py)."""
        now = _now(now)
        nonce, expires = auth.new_nonce(), now + auth.CHALLENGE_TTL
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM auth_challenges WHERE expires_at < %s", (now - timedelta(days=1),))
            self._room_for_challenge(conn, now)
            conn.execute(
                "INSERT INTO auth_challenges (nonce, chain, message, created_at, expires_at, method) "
                "VALUES (%s, %s, '', %s, %s, 'receipt')", (nonce, self.chain, now, expires))
        return {"nonce": nonce, "expires_at": _iso(expires)}

    def finish_sign_in(self, nonce: str, proof: str, now: datetime | None = None) -> dict:
        """Revisa el comprobante de la firma única y abre la sesión."""
        if self.sign_in_proof is None:
            raise ForumError(404, "single_off", "Signing in with one signature isn't set up on this server")
        now = _now(now)
        gone = ForumError(401, "bad_challenge", "The challenge expired or was already used. Try again.")
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT created_at FROM auth_challenges WHERE nonce = %s AND method = 'receipt' "
                "AND used_at IS NULL AND expires_at > %s AND chain = %s", (nonce, now, self.chain)).fetchone()
        if row is None:
            raise gone
        # Fuera de la base: revisar puede pedirle a Xaman sus llaves públicas.
        try:
            proven = self.sign_in_proof.check(proof, nonce=nonce, issued_after=row["created_at"], now=now)
        except ProofError as exc:
            raise ForumError(exc.status, exc.code, str(exc)) from exc
        return self.open_signed(nonce, proven.address, proven.proof_hash, now)

    def open_signed(self, nonce: str, address: str, proof_hash: str, now: datetime | None = None, *,
                    voting: str | None = None) -> dict:
        """Abre la sesión de quien ya se comprobó que firmó. El número y la firma
        sirven una sola vez.

        `voting`: entró votando con esa misma firma (xaman.py), y es el rango de edad que
        contestó antes. Solo se guarda si la cuenta no tenía uno: `first_time` lo dice."""
        now = _now(now)
        gone = ForumError(401, "bad_challenge", "The challenge expired or was already used. Try again.")
        self._check_account(address)
        with self.pool.connection() as conn:
            try:
                used = conn.execute(
                    "UPDATE auth_challenges SET used_at = %s, proof_hash = %s WHERE nonce = %s AND method = 'receipt' "
                    "AND used_at IS NULL AND expires_at > %s AND chain = %s RETURNING nonce",
                    (now, proof_hash, nonce, now, self.chain)).fetchone()
            except errors.UniqueViolation as exc:
                raise gone from exc
            if used is None:
                raise gone
            if voting is not None and self._is_team(conn, address):
                raise ForumError(403, "team_sign_in", "Your vote is on its way. Team accounts sign in separately, "
                                                      "with Connect.")
            # Si el lector ya le abrió la cuenta (open_voted), esta es igual su primera entrada.
            first = voting is not None and conn.execute(
                "SELECT NOT EXISTS (SELECT 1 FROM forum_sessions s JOIN forum_members m ON m.id = s.member_id "
                "WHERE m.chain = %s AND m.address = %s) AS first", (self.chain, address)).fetchone()["first"]
            out = self._open_session(conn, address, "receipt", now)
            if voting is not None:
                answered = self._answer_age(conn, address, voting, now)
                if answered is not None:
                    out["member"]["age"], out["member"]["age_due"] = voting, False
                    first = first or answered
                if first:
                    out["first_time"] = True
        self._account_opened(address)
        return out

    def _answer_age(self, conn: Connection, address: str, age: str, now: datetime) -> bool | None:
        """El rango de edad que se contestó al votar. Vale si la cuenta no tenía uno (True), o si el
        suyo es de otra temporada y este no lo contradice (False). Si no vale, None: manda el que tenía."""
        row = conn.execute("SELECT age_range, age_set_at FROM forum_members WHERE chain = %s AND address = %s FOR UPDATE",
                           (self.chain, address)).fetchone()
        before = row and row["age_range"]
        if row is None or (before is not None and (
                account.age_goes_down(before, age) or not self._age_due(row, now, conn))):
            return None
        conn.execute("UPDATE forum_members SET age_range = %s, age_set_at = %s WHERE chain = %s AND address = %s",
                     (age, now, self.chain, address))
        return before is None

    def _age_due(self, member: dict, now: datetime, conn: Connection | None = None) -> bool:
        """¿Contestó su edad en otra temporada? Se pregunta una vez en cada una (docs/CUENTA.md, sección 6).
        Mientras no contesta vale lo que había dicho. A la wallet de práctica no se le pregunta."""
        since = member.get("age_set_at")
        if member.get("age_range") is None or since is None or member.get("method") == "practice":
            return False
        season, read_at = self._season
        # La temporada cambia cada tres meses: se lee cada diez minutos, no en cada visita.
        if season is None or not (read_at <= now < read_at + timedelta(minutes=10) and season["starts_at"] <= now < season["ends_at"]):
            if conn is None:
                with self.pool.connection() as own:
                    season = catalog.season_now(own, now)
            else:
                season = catalog.season_now(conn, now)
            self._season = (season, now)
        return since < season["starts_at"]

    def open_voted(self, address: str, age: str, now: datetime | None = None) -> bool:
        """Abre la cuenta de quien firmó para votar y entrar y no volvió al navegador
        (xaman.py). Solo la cuenta, no la sesión: esa la recoge quien tiene el número."""
        now = _now(now)
        with self.pool.connection() as conn:
            if self._is_team(conn, address):
                return False
            self._open_account(conn, address, now, signed=True)
            self._answer_age(conn, address, age, now)
        self._account_opened(address)
        return True

    def _account_opened(self, address: str) -> None:
        """Si falla no se pierde nada: el lector lo vuelve a mirar cuando llegan votos."""
        if self.on_account_opened is None:
            return
        try:
            self.on_account_opened(address)
        except Exception:
            log.warning("No se pudieron contar los votos en espera de una cuenta nueva", exc_info=True)

    def _is_team(self, conn: Connection, address: str) -> bool:
        """¿Esta wallet modera? Su sesión no se abre con la firma de un voto: un enlace para
        votar se aprueba con menos cuidado que uno para entrar."""
        return address in self.admin_wallets or conn.execute(
            "SELECT 1 FROM forum_members WHERE chain = %s AND address = %s AND role IN ('moderator', 'admin')",
            (self.chain, address)).fetchone() is not None

    def verify(self, nonce: str, signed_blob: str, now: datetime | None = None, host: str | None = None) -> dict:
        """Revisa el reto firmado y abre una sesión, solo en el sitio que nombra."""
        now = _now(now)
        try:
            address, text = auth.read_signed_challenge(signed_blob, self.chain)
        except auth.AuthError as exc:
            raise ForumError(401, "bad_signature", str(exc)) from exc
        with self.pool.connection() as conn:
            row = conn.execute(
                "UPDATE auth_challenges SET used_at = %s WHERE nonce = %s AND method = 'wallet' AND used_at IS NULL "
                "AND expires_at > %s AND chain = %s RETURNING address, message",
                (now, nonce, now, self.chain),
            ).fetchone()
            if row is None:
                raise ForumError(401, "bad_challenge", "The challenge expired or was already used. Try again.")
            if row["address"] != address or row["message"] != text:
                raise ForumError(401, "bad_challenge", "The signature doesn't match this challenge")
            if not auth.challenge_is_for(text, auth.site_for(host, self.sites), self.chain):
                raise ForumError(401, "bad_challenge", "The signature was made for another site")
            self._check_account(address, master_key=True)
            out = self._open_session(conn, address, "wallet", now)
        self._account_opened(address)
        return out

    def _check_account(self, address: str, master_key: bool = False) -> None:
        """La cuenta debe existir en la red. Con la firma directa, que usa la llave
        maestra, tampoco debe tenerla desactivada."""
        if self.fetch_account is None:
            return
        try:
            result = self.fetch_account(address)
        except Exception as exc:  # la red de XRPL no respondió
            raise ForumError(503, "chain_unavailable", "I couldn't check your account on XRPL. Try again in a moment.") from exc
        data = result.get("account_data") if isinstance(result, dict) else None
        if not data:
            raise ForumError(401, "no_account", "That account doesn't exist on XRPL yet. Activate it with test XRP.")
        if master_key and int(data.get("Flags", 0)) & LSF_DISABLE_MASTER:
            raise ForumError(401, "master_disabled",
                             "That account turned off its master key; for now you can only sign in with it")

    def practice_login(self, address: str, now: datetime | None = None) -> dict:
        """Entrar sin firma. Solo para desarrollo (VR_FORUM_PRACTICE=1)."""
        if not self.practice_login_enabled:
            raise ForumError(403, "practice_disabled", "Practice sign-in is turned off on this server")
        if not _ADDRESS.match(address or ""):
            raise ForumError(422, "bad_address", "That doesn't look like an XRPL address")
        if address in self.admin_wallets:
            raise ForumError(403, "signature_required", "The admin always signs in with their wallet's signature")
        if not address.startswith(PRACTICE_PREFIX):
            raise ForumError(403, "signature_required",
                             "Without a signature you can only sign in with a practice wallet")
        with self.pool.connection() as conn:
            return self._open_session(conn, address, "practice", _now(now))

    def _open_account(self, conn: Connection, address: str, now: datetime, *, signed: bool) -> dict:
        """La cuenta de una wallet, nueva o la que ya tenía. Solo con una firma a mano
        queda abierta para que cuenten sus votos: la práctica no firma nada."""
        role = "admin" if address in self.admin_wallets else "fan"
        if role != "admin" and conn.execute(
                "SELECT " + BANNED_SQL.format(c="%(c)s", a="%(a)s") + " AS banned",
                {"c": self.chain, "a": address}).fetchone()["banned"]:
            raise ForumError(403, "banned", "This wallet was banned for pretending to be many people. "
                                            "If you think it's a mistake, write to us through the contact form.")
        if conn.execute("SELECT 1 FROM league_agents WHERE chain = %s AND address = %s LIMIT 1",
                        (self.chain, address)).fetchone():
            # La wallet de un agente vota en su liga y nunca en el ranking de los fans (league.py).
            raise ForumError(403, "agent_wallet", "This wallet belongs to an agent in the Agents' League. "
                                                  "To vote as a fan, use your own.")
        member = conn.execute(
            "INSERT INTO forum_members (chain, address, role, created_at, last_seen_at, account_opened_at) "
            "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (chain, address) DO UPDATE SET "
            # Volver después de borrar la cuenta abre una nueva.
            "last_seen_at = EXCLUDED.last_seen_at, closed_at = NULL, "
            "account_opened_at = COALESCE(forum_members.account_opened_at, EXCLUDED.account_opened_at), "
            # La lista de admins manda: quien está en ella es admin; quien
            # salió de ella deja de serlo (los moderadores se quedan).
            "role = CASE WHEN EXCLUDED.role = 'admin' THEN 'admin' "
            "            WHEN forum_members.role = 'admin' THEN 'fan' ELSE forum_members.role END "
            "RETURNING id, address, role, muted_until, nickname, nickname_custom, age_range, votes_hidden, "
            f"age_set_at, language, {_TASTES.format(m='forum_members')}",
            (self.chain, address, role, now, now, now if signed else None),
        ).fetchone()
        if member["nickname"] is None:
            member["nickname"] = account.assign_nickname(conn, member["id"], now)
        return member

    def _open_session(self, conn: Connection, address: str, method: str, now: datetime) -> dict:
        member = self._open_account(conn, address, now, signed=method != "practice")
        token, digest = auth.new_token()
        # Equipo: 12 horas; fans: 30 días (auth.TEAM_SESSION_TTL).
        expires = now + (auth.TEAM_SESSION_TTL if member["role"] in ("moderator", "admin") else auth.SESSION_TTL)
        conn.execute(
            "INSERT INTO forum_sessions (token_hash, member_id, created_at, expires_at, method) "
            "VALUES (%s, %s, %s, %s, %s)",
            (digest, member["id"], now, expires, method),
        )
        return {"token": token, "expires_at": _iso(expires), "member": {
            **self._own_out(member, method), "age_due": self._age_due({**member, "method": method}, now, conn)}}

    @staticmethod
    def _member_out(row: dict, method: str | None = None) -> dict:
        out = {"address": row["address"], "role": row["role"], "muted_until": _iso(row.get("muted_until"))}
        if method:
            out["practice"] = method == "practice"
        return out

    @staticmethod
    def _own_out(row: dict, method: str | None) -> dict:
        """Lo que la propia persona ve de su cuenta. El rango de edad nunca sale en otro lado."""
        return {**Forum._member_out(row, method), "nickname": row.get("nickname"),
                "nickname_custom": bool(row.get("nickname_custom")), "age": row.get("age_range"),
                "votes_hidden": bool(row.get("votes_hidden")),
                # ¿Quiso salir en el ranking de fans? (fans.py)
                "fan_ranking": row.get("fan_ranking_at") is not None,
                "tastes": list(row.get("tastes") or ()), "language": row.get("language")}

    def session(self, token: str | None, now: datetime | None = None) -> dict | None:
        """El miembro de una sesión vigente, o None."""
        if not token:
            return None
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT m.id, m.address, m.role, m.muted_until, m.review_required_at, m.forum_banned_at, "
                "m.nickname, m.nickname_custom, m.nickname_set_at, m.age_range, m.age_set_at, m.votes_hidden, m.language, "
                "m.fan_ranking_at, "
                f"{_TASTES.format(m='m')}, "
                "s.method FROM forum_sessions s "
                "JOIN forum_members m ON m.id = s.member_id WHERE s.token_hash = %s "
                "AND s.revoked_at IS NULL AND s.expires_at > %s AND m.chain = %s",
                (auth.token_hash(token), _now(now), self.chain),
            ).fetchone()
        if row is None:
            return None
        member = dict(row)
        if member["nickname"] is None:
            # Entró antes de que hubiera apodos (migración 0019).
            with self.pool.connection() as conn:
                member["nickname"] = account.assign_nickname(conn, member["id"], _now(now))
            member["nickname_custom"], member["nickname_set_at"] = False, _now(now)
        if member["method"] == "practice":
            # Sin firma no hay poderes de equipo, y con la práctica apagada no hay sesión.
            if not self.practice_login_enabled:
                return None
            member["role"] = "fan"
        elif member["role"] == "admin" and member["address"] not in self.admin_wallets:
            # Salió de la lista de admins: sus sesiones abiertas dejan de ser
            # de admin al instante, no hasta que vuelva a entrar.
            member["role"] = "fan"
            with self.pool.connection() as conn:
                conn.execute("UPDATE forum_members SET role = 'fan' WHERE id = %s AND role = 'admin'",
                             (member["id"],))
        if member["role"] == "moderator" and self._paused(member, _now(now)):
            # Un moderador en pausa no modera (ni ve lo oculto) mientras dure:
            # en esta sesión cuenta como fan. En el equipo sigue siendo moderador.
            member["role"] = "fan"
            member["paused_role"] = "moderator"
        return member

    def logout(self, token: str | None, now: datetime | None = None) -> None:
        if not token:
            return
        with self.pool.connection() as conn:
            conn.execute("UPDATE forum_sessions SET revoked_at = %s WHERE token_hash = %s AND revoked_at IS NULL",
                         (_now(now), auth.token_hash(token)))

    def me(self, member: dict, now: datetime | None = None) -> dict:
        out = self._own_out(member, member.get("method"))
        out["age_due"] = self._age_due(member, _now(now))
        # La escalera de alcance (migración 0018): qué le toca a esta wallet.
        out["review_required"] = member.get("review_required_at") is not None
        out["forum_banned"] = member.get("forum_banned_at") is not None
        return out

    # ================= La cuenta: apodo y edad (account.py) =================

    def account_rules(self) -> dict:
        """Lo que la web necesita saber de las cuentas de este servidor."""
        return {"single_signature": self.sign_in_proof is not None, "pay_permit": True,
                # La lista de votos de cada quien solo la ve su dueño, con sesión.
                "owner_votes": True,
                # Guarda la cinta de cada fan (cintas.py).
                "ribbons": True,
                # Tiene el ranking de fans (fans.py).
                "fan_ranking": True,
                # Guarda cómo dice cada quien que escribió, y recibe el reporte de órdenes a un asistente.
                "written": True,
                # Cuántos gustos caben; con esto la web sabe que puede ofrecerlos.
                "max_tastes": account.MAX_TASTES}

    def set_age(self, member: dict | None, years: int, now: datetime | None = None, *, season: bool = False) -> dict | None:
        """Guarda el rango de edad, nunca la edad. Con menos de 13 no hay cuenta:
        se cierra la sesión y no queda anotado por qué. Devuelve None en ese caso.

        Con `season` es la pregunta de cada temporada: una respuesta menor que la que ya
        había no se guarda y se avisa, porque casi siempre es un número mal escrito. Sin
        `season` es la corrección de siempre, a los 30 días de la última respuesta."""
        now = _now(now)
        member = self._require(member)
        if not 1 <= years <= account.MAX_AGE:
            raise ForumError(422, "bad_age", "Write your age in years, using numbers")
        current, since = member.get("age_range"), member.get("age_set_at")
        chosen = account.age_range(years)
        if season and account.age_goes_down(current, chosen):
            raise ForumError(409, "age_lower", "This wallet answered an older age before. Check the number.")
        due = self._age_due(member, now)
        # Quien cumplió años de una temporada a otra lo dice sin esperar.
        birthday = due and not account.age_goes_down(current, chosen)
        if current is not None and chosen != current and not birthday and now < since + account.AGE_AGAIN:
            raise ForumError(409, "age_set", "You already answered this. You can change it 30 days after answering.")
        if chosen is None:
            self._close_account(member, now)
            return None
        if chosen != current or due:
            with self.pool.connection() as conn:
                conn.execute("UPDATE forum_members SET age_range = %s, age_set_at = %s WHERE id = %s",
                             (chosen, now, member["id"]))
                if chosen != "adult":  # el perfil y los retos son de 18 en adelante (profiles.py)
                    self._forget_social(conn, member["id"], close=True)
            if current is None:  # sus votos pagados directos esperaban esta respuesta (engine.py, regla 10)
                self._account_opened(member["address"])
        return self.me({**member, "age_range": chosen, "age_set_at": now if chosen != current or due else since}, now)

    def _close_account(self, member: dict, now: datetime, keep_age: bool = False) -> None:
        """Quita la cuenta: sesiones, apodo, gustos, idioma, reacciones, cintas, votos de práctica,
        etapas, sellos, votos leídos y temas seguidos de las misiones, revisiones del asistente, ranking de fans, voto oculto y lo
        que escribió de su agente en la liga. Los
        votos que ya contaban siguen contando; los que firme sin volver a abrirla esperan (engine.py). Si la wallet ya había
        escrito algo, o el equipo la frenó, su fila se queda (los
        mensajes y la moderación la necesitan) pero sin nada de eso.

        Con `keep_age` el rango de edad se queda hasta cumplir 30 días de
        contestado: si no, borrar la cuenta serviría para contestar otra edad."""
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM forum_sessions WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM fan_ribbons WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM member_tastes WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM forum_reactions WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM fan_stages WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM fan_seals WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM fan_ledger_reads WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM fan_ledger_misses WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM fan_follows WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM practice_votes WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM quick_reports WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM proposal_checks WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM clean_signals WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM clean_seals WHERE member_id = %s", (member["id"],))
            conn.execute("DELETE FROM league_reports WHERE member_id = %s", (member["id"],))
            league_owner_left(conn, self.chain, member["address"], now)
            conn.execute("UPDATE assistant_usage SET member_id = NULL WHERE member_id = %s", (member["id"],))
            conn.execute("UPDATE forum_members SET nickname = NULL, nickname_key = NULL, nickname_custom = false, "
                         "nickname_set_at = NULL, votes_hidden = false, language = NULL, "
                         # El cargo se va con la cuenta: si vuelve, el admin decide si lo nombra otra vez.
                         "role = CASE WHEN role = 'moderator' THEN 'fan' ELSE role END, "
                         "fan_ranking_at = NULL, account_opened_at = NULL, closed_at = %s "
                         "WHERE id = %s", (now, member["id"]))
            self._forget_social(conn, member["id"], close=True)
            if not keep_age:
                conn.execute("UPDATE forum_members SET age_range = NULL, age_set_at = NULL WHERE id = %s",
                             (member["id"],))
            self._forget_closed(conn, now)

    @staticmethod
    def _forget_social(conn: Connection, member_id: int, *, close: bool) -> None:
        """Quita lo que otros fans veían de esta persona (docs/RETOS_Y_PERFIL.md): sus retos y las
        respuestas que mandó. Con `close` se va también su perfil; sin él se apagan las partes que
        salen de los votos. Va después de tocar su fila en forum_members: quien esté creando un
        reto a la vez la tiene tomada, y así este borrado lo alcanza."""
        conn.execute("DELETE FROM fan_challenges WHERE member_id = %s", (member_id,))
        conn.execute("DELETE FROM fan_challenge_answers WHERE member_id = %s", (member_id,))
        if close:
            conn.execute("DELETE FROM fan_profiles WHERE member_id = %s", (member_id,))
        else:
            conn.execute("UPDATE fan_profiles SET seasons = false, shelf = false, votes = false WHERE member_id = %s", (member_id,))

    @staticmethod
    def _forget_closed(conn: Connection, now: datetime) -> None:
        """Lo que queda de las cuentas borradas: el rango de edad se va a los 30
        días de contestado, y la fila entera si nada más la necesita."""
        gone = conn.execute(
            "UPDATE forum_members SET age_range = NULL, age_set_at = NULL "
            "WHERE closed_at IS NOT NULL AND (age_set_at IS NULL OR age_set_at <= %s) "
            "RETURNING id", (now - account.AGE_AGAIN,)).fetchall()
        for row in gone:
            try:
                with conn.transaction():
                    deleted = conn.execute(
                        "DELETE FROM forum_members WHERE id = %s AND role = 'fan' AND muted_until IS NULL "
                        "AND review_required_at IS NULL AND forum_banned_at IS NULL RETURNING id", (row["id"],)).fetchone()
            except errors.ForeignKeyViolation:
                deleted = None
            if deleted is None:  # se queda por sus mensajes: ya no hay nada más que revisar
                conn.execute("UPDATE forum_members SET closed_at = NULL WHERE id = %s", (row["id"],))

    @staticmethod
    def forget_expired(conn: Connection, now: datetime) -> None:
        """Lo que caduca aunque nadie vuelva a entrar (housekeeping.py): los retos
        con la huella de su comprobante, y lo que queda de las cuentas borradas.
        El aviso de privacidad promete esos plazos."""
        conn.execute("DELETE FROM auth_challenges WHERE expires_at < %s", (now - timedelta(days=1),))
        # Los retos entre fans cumplieron sus 30 días: se van con sus respuestas (challenges.py).
        conn.execute("DELETE FROM fan_challenges WHERE expires_at <= %s", (now,))
        Forum._forget_closed(conn, now)

    def delete_account(self, member: dict | None, now: datetime | None = None) -> None:
        """La persona borra su cuenta (docs/CUENTA.md). Sus votos se quedan: están
        en XRPL. Sus mensajes también, sin apodo; se retiran uno por uno."""
        self._close_account(self._require(member), _now(now), keep_age=True)

    # ---- Gustos e idioma ----

    def taste_options(self) -> list[dict]:
        """Los temas que se pueden elegir: las comunidades con algún ranking abierto."""
        with self.pool.connection() as conn:
            return conn.execute(
                "SELECT c.slug::text AS slug, c.name FROM nodes c WHERE c.retired_at IS NULL AND c.slug <> %s "
                "AND EXISTS (SELECT 1 FROM topics r JOIN topic_galaxies g ON g.topic_id = r.id WHERE g.id = c.id AND r.status <> 'archived') "
                "ORDER BY c.name, c.slug", (paradigma.SITE_GALAXY,)).fetchall()

    def set_tastes(self, member: dict | None, tastes: list[str]) -> dict:
        """Guarda hasta tres gustos, los que la persona eligió. Una lista vacía los borra."""
        member = self._require(member)
        wanted = list(dict.fromkeys(tastes))
        if len(wanted) > account.MAX_TASTES:
            raise ForumError(422, "too_many_tastes", f"Choose up to {account.MAX_TASTES} topics")
        if not set(wanted) <= {o["slug"] for o in self.taste_options()}:
            raise ForumError(422, "bad_taste", "One of those topics isn't in the catalog anymore")
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM member_tastes WHERE member_id = %s", (member["id"],))
            conn.execute("INSERT INTO member_tastes (member_id, node_id) "
                         "SELECT %s, id FROM nodes WHERE slug = ANY(%s) AND retired_at IS NULL AND EXISTS "
                         "(SELECT 1 FROM topic_galaxies g WHERE g.id = nodes.id)", (member["id"], wanted))
        return self.me({**member, "tastes": sorted(wanted)})

    def set_language(self, member: dict | None, lang: str | None) -> dict:
        """Recuerda el idioma en que la persona usa el sitio, o lo borra con None."""
        member = self._require(member)
        code = None if lang is None else lang.strip().lower()
        if code is not None and code not in SITE_LANGS:
            raise ForumError(422, "bad_lang", "That language isn't on the site")
        with self.pool.connection() as conn:
            conn.execute("UPDATE forum_members SET language = %s WHERE id = %s", (code, member["id"]))
        return self.me({**member, "language": code})

    def set_nickname(self, member: dict | None, raw: str, now: datetime | None = None) -> dict:
        now = _now(now)
        member = self._require(member)
        try:
            name = account.clean_nickname(raw)
        except account.NicknameError as exc:
            raise ForumError(422, exc.code, str(exc)) from exc
        if name == member.get("nickname"):
            return self.me(member)
        since = member.get("nickname_set_at")
        if member.get("nickname_custom") and since is not None and now < since + account.NICKNAME_AGAIN:
            raise ForumError(429, "nickname_soon", "You can change your nickname once a day. You can delete it anytime.")
        with self.pool.connection() as conn:
            try:
                conn.execute(
                    "UPDATE forum_members SET nickname = %s, nickname_key = %s, nickname_custom = true, "
                    "nickname_set_at = %s WHERE id = %s",
                    (name, account.nickname_key(name), now, member["id"]))
            except errors.UniqueViolation as exc:
                raise ForumError(409, "nickname_taken", "Someone already has that nickname, or one that reads the same") from exc
        return self.me({**member, "nickname": name, "nickname_custom": True})

    def delete_nickname(self, member: dict | None, now: datetime | None = None) -> dict:
        """Borra el apodo de verdad y pone otro al azar. Se puede siempre."""
        now = _now(now)
        member = self._require(member)
        with self.pool.connection() as conn:
            name = account.assign_nickname(conn, member["id"], now)
        return self.me({**member, "nickname": name, "nickname_custom": False})

    def set_votes_hidden(self, member: dict | None, hidden: bool) -> dict:
        """Prende o apaga "Hidden on voteRanking" para toda la cuenta: los votos de
        antes y los que vengan (docs/VOTO_OCULTO.md). Prenderlo saca a la persona
        del ranking de fans, borra sus retos y apaga lo que su perfil saca de los votos.
        Apagarlo no regresa nada de eso: volver es decisión suya."""
        member = self._require(member)
        with self.pool.connection() as conn:
            conn.execute("UPDATE forum_members SET votes_hidden = %(on)s, "
                         "fan_ranking_at = CASE WHEN %(on)s THEN NULL ELSE fan_ranking_at END WHERE id = %(id)s",
                         {"on": hidden, "id": member["id"]})
            if hidden:
                self._forget_social(conn, member["id"], close=False)
        return self.me({**member, "votes_hidden": hidden,
                        "fan_ranking_at": None if hidden else member.get("fan_ranking_at")})

    def reset_nickname(self, actor: dict | None, address: str, reason: str, now: datetime | None = None) -> dict:
        """El equipo cambia por uno al azar un apodo ofensivo o que suplanta a alguien.
        El apodo quitado no se copia al registro público."""
        now = _now(now)
        actor = self._require(actor, "moderator", now)
        reason = _text(reason, "The reason", 3, 500)
        with self.pool.connection() as conn:
            target = conn.execute("SELECT id, role FROM forum_members WHERE chain = %s AND address = %s FOR UPDATE",
                                  (self.chain, address)).fetchone()
            if target is None:
                raise ForumError(404, "not_found", "That wallet isn't in the forum")
            if target["role"] != "fan" and actor["role"] != "admin":
                raise ForumError(403, "admin_only", "Only the admin can do that to someone on the team")
            name = account.assign_nickname(conn, target["id"], now)
            self._log(conn, now, actor, "nickname_reset", "member", target["id"], reason, {"address": address})
        return {"address": address, "nickname": name}

    def identities(self, addresses: list[str]) -> dict[str, dict]:
        """Lo público de varias cuentas: el apodo y, si lo guardaron, el idioma. Los
        gustos nunca. Las wallets sin cuenta no salen."""
        wanted = list(dict.fromkeys(a for a in addresses if _ADDRESS.match(a)))[:MAX_IDENTITIES]
        if not wanted:
            return {}
        with self.pool.connection() as conn:
            rows = conn.execute("SELECT address, nickname, language FROM forum_members WHERE chain = %s "
                                "AND address = ANY(%s) AND nickname IS NOT NULL", (self.chain, wanted)).fetchall()
        return {r["address"]: {"nickname": r["nickname"], "language": r["language"]} for r in rows}

    def payment_permit(self, member: dict | None, address: str) -> dict:
        """¿Puede pagar esta cuenta? La web lo pregunta justo antes de cada pago.
        Un pago directo en XRPL no pasa por aquí (account.py)."""
        member = self._require(member)
        if member["address"] != address:
            raise ForumError(409, "wrong_wallet", "You're signed in with another wallet. Sign out and connect this one.")
        if member.get("age_range") is None:
            raise ForumError(403, "age_required", "Tell us your age to use your account")
        if member["age_range"] != "adult":
            raise ForumError(403, "pay_age", "Payments aren't available for this account. Your vote still counts.")
        return {"ok": True}

    # ================= Permisos y límites =================

    @staticmethod
    def _paused(member: dict, now: datetime) -> bool:
        muted = member.get("muted_until")
        return muted is not None and muted > now

    @staticmethod
    def _require(member: dict | None, role: str = "fan", now: datetime | None = None) -> dict:
        if member is None:
            raise ForumError(401, "login_required", "Sign in with your wallet to do this")
        if role != "fan" and (member.get("paused_role") == "moderator"
                              or (member["role"] == "moderator" and Forum._paused(member, _now(now)))):
            # Un moderador en pausa pierde sus poderes mientras dure la pausa.
            raise ForumError(403, "muted", f"Your wallet is paused until {ciclo.iso(member['muted_until'])}: "
                                           "while it lasts you can't moderate")
        if ROLES.index(member["role"]) < ROLES.index(role):
            who = "a moderator" if role == "moderator" else "the admin"
            raise ForumError(403, "forbidden", f"Only {who} can do this")
        return member

    def _writer(self, member: dict | None, now: datetime) -> dict:
        member = self._require(member)
        # Sin contestar la edad la cuenta no está completa (account.py). La
        # entrada de práctica solo existe en desarrollo y no la necesita.
        if member.get("age_range") is None and member.get("method") != "practice":
            raise ForumError(403, "age_required", "Tell us your age to use your account")
        muted = member.get("muted_until")
        if muted is not None and muted > now:
            raise ForumError(403, "muted", f"Your wallet is paused until {ciclo.iso(muted)}")
        if member.get("forum_banned_at") is not None and member["role"] != "admin":
            raise ForumError(403, "forum_banned", "After three confirmed faults this wallet can no longer write in the forum")
        if member["role"] != "admin":
            with self.pool.connection() as conn:
                banned = conn.execute("SELECT " + BANNED_SQL.format(c="%(c)s", a="%(a)s") + " AS banned",
                                      {"c": self.chain, "a": member["address"]}).fetchone()["banned"]
            if banned:
                raise ForumError(403, "banned", "This wallet was banned for pretending to be many people")
        return member

    def _starter(self, member: dict | None, now: datetime) -> dict:
        """Quien abre un hilo o una postulación: con revisión previa, no puede."""
        member = self._writer(member, now)
        if member.get("review_required_at") is not None and member["role"] == "fan":
            raise ForumError(403, "under_review",
                             "Your new posts wait for the team's approval, so you can't start threads for now")
        return member

    def _pending(self, member: dict, now: datetime) -> datetime | None:
        """Si lo que escribe espera aprobación (desde la 2ª falta), desde cuándo."""
        return now if member.get("review_required_at") is not None and member["role"] == "fan" else None

    def _limit(self, conn: Connection, sql: str, member_id: int, now: datetime, limit: int, what: str) -> None:
        # De una en una por persona: con varios pedidos a la vez, todos contaban antes de que ninguno guardara.
        conn.execute("SELECT 1 FROM forum_members WHERE id = %s FOR NO KEY UPDATE", (member_id,))
        count = conn.execute(sql, (member_id, now - timedelta(days=1))).fetchone()["n"]
        if count >= limit:
            raise ForumError(429, "rate_limited", f"You've reached the limit of {limit} {what} per day. Come back tomorrow.")

    def _log(self, conn: Connection, now: datetime, actor: dict | None, action: str, target_kind: str,
             target_id: int | None, reason: str = "", details: dict | None = None) -> None:
        from psycopg.types.json import Jsonb

        conn.execute(
            "INSERT INTO moderation_log (at, actor_id, action, target_kind, target_id, reason, details) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (now, actor["id"] if actor else None, action, target_kind, target_id, reason[:500],
             Jsonb(details or {})),
        )

    # ================= Miembros =================

    def set_role(self, actor: dict | None, address: str, role: str, reason: str = "",
                 now: datetime | None = None) -> dict:
        """El admin nombra o quita moderadores."""
        now = _now(now)
        self._require(actor, "admin", now)
        if role not in ("fan", "moderator"):
            raise ForumError(422, "bad_role", "You can only appoint a moderator or switch back to fan")
        if not _ADDRESS.match(address or ""):
            raise ForumError(422, "bad_address", "That doesn't look like an XRPL address")
        if address in self.admin_wallets:
            raise ForumError(409, "is_admin", "That wallet is an admin by configuration")
        with self.pool.connection() as conn:
            row = conn.execute(
                "INSERT INTO forum_members (chain, address, role, created_at, last_seen_at) "
                "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (chain, address) DO UPDATE SET role = EXCLUDED.role "
                "RETURNING id, address, role, muted_until",
                (self.chain, address, role, now, now),
            ).fetchone()
            if role == "moderator":
                # Las sesiones que tenía como fan duran 30 días y pudo abrirlas la firma de un
                # voto: para moderar entra otra vez, con la sesión corta del equipo.
                conn.execute("DELETE FROM forum_sessions WHERE member_id = %s", (row["id"],))
            self._log(conn, now, actor, "set_role", "member", row["id"], reason, {"address": address, "role": role})
        return self._member_out(row)

    def mute(self, actor: dict | None, address: str, until: datetime | None, reason: str,
             now: datetime | None = None) -> dict:
        """Pone en pausa (o quita la pausa) a una wallet.

        Un moderador pausa fans. A un moderador solo lo pausa (o despausa) el
        admin. Al admin no lo pausa nadie. Cada pausa queda en el registro.
        """
        now = _now(now)
        actor = self._require(actor, "moderator", now)
        reason = _text(reason, "The reason", 3, 500)
        if address in self.admin_wallets:
            raise ForumError(403, "is_admin", "The admin can't be paused")
        with self.pool.connection() as conn:
            target = conn.execute(
                "SELECT id, role FROM forum_members WHERE chain = %s AND address = %s FOR UPDATE",
                (self.chain, address),
            ).fetchone()
            if target is None:
                raise ForumError(404, "not_found", "That wallet isn't in the forum")
            if target["role"] == "admin":
                raise ForumError(403, "is_admin", "The admin can't be paused")
            if target["role"] == "moderator" and actor["role"] != "admin":
                raise ForumError(403, "admin_only", "Only the admin can pause or unpause a moderator")
            row = conn.execute(
                "UPDATE forum_members SET muted_until = %s WHERE id = %s RETURNING id, address, role, muted_until",
                (until, target["id"]),
            ).fetchone()
            self._log(conn, now, actor, "mute" if until else "unmute", "member", row["id"], reason,
                      {"address": address, "until": _iso(until)})
        return self._member_out(row)

    def members(self, actor: dict | None) -> list[dict]:
        """El equipo: admins y moderadores."""
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT address, role, muted_until FROM forum_members WHERE chain = %s "
                "AND role IN ('moderator', 'admin') ORDER BY role, address",
                (self.chain,),
            ).fetchall()
        return [self._member_out(r) for r in rows]

    # ================= Hilos y mensajes =================

    # Quién cuenta como una misma persona al reportar y al reaccionar: las wallets fondeadas por la misma
    # cuenta (sanciones.py) son una sola; si no se sabe el origen, cada una.
    _SAME_PERSON = same_person_sql()

    _THREAD_COLS = (
        "t.id, t.kind, t.topic_id, t.title, t.created_at, t.last_post_at, t.post_count, t.hidden_at, t.hidden_reason, "
        "t.locked_at, t.lang, m.address AS author, m.role AS author_role, c.slug AS galaxy, r.slug AS topic, "
        "r.title AS topic_title, c.name AS galaxy_name, n.id AS proposal_id, n.status AS proposal_status"
    )
    # Lo que deja ver de un vistazo de qué va cada hilo, solo en la lista: cómo
    # empieza, cuánta gente conversa y cuánto se movió en el día.
    _THREAD_GLANCE = (
        "(SELECT CASE WHEN p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.folded_at IS NULL "
        "        AND p.pending_at IS NULL THEN left(p.body, 280) ELSE '' END "
        " FROM forum_posts p WHERE p.thread_id = t.id ORDER BY p.id LIMIT 1) AS excerpt, "
        "(SELECT count(DISTINCT p.author_id) FROM forum_posts p WHERE p.thread_id = t.id "
        " AND p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.pending_at IS NULL) AS people, "
        "(SELECT count(*) FROM forum_posts p WHERE p.thread_id = t.id AND p.created_at > %s "
        " AND p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.pending_at IS NULL) AS posts_today, "
        # Cuánta gente apoyó algo de este hilo.
        "(SELECT count(DISTINCT " + _SAME_PERSON + ") FROM forum_reactions fx "
        " JOIN forum_posts p ON p.id = fx.post_id JOIN forum_members rm ON rm.id = fx.member_id "
        " WHERE p.thread_id = t.id AND p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.pending_at IS NULL "
        " AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address") + ") AS support"
    )
    # Lo que cualquiera puede leer ahora mismo.
    _PUBLIC = "{p}.hidden_at IS NULL AND {p}.deleted_at IS NULL AND {p}.pending_at IS NULL AND {p}.folded_at IS NULL"
    # ¿Espera el mensaje `p` a que otra persona le conteste? En un comentario de
    # ranking cuenta su rama; en un hilo, todo lo que se escribió después.
    _UNANSWERED = (
        "NOT EXISTS (SELECT 1 FROM forum_posts a WHERE a.thread_id = p.thread_id AND a.author_id <> p.author_id "
        " AND (t.kind <> 'comments' OR a.branch_id = p.id) AND " + _PUBLIC.format(p="a") + ")"
    )
    # Hilos que esperan su primera respuesta: nadie más que su autor ha escrito.
    _THREAD_WAITING = (
        "(t.hidden_at IS NULL AND t.locked_at IS NULL AND EXISTS (SELECT 1 FROM forum_posts p WHERE p.thread_id = t.id "
        " AND " + _PUBLIC.format(p="p") + " AND " + _UNANSWERED +
        " AND CASE WHEN t.kind = 'comments' THEN p.branch_id IS NULL "
        "     ELSE p.id = (SELECT min(f.id) FROM forum_posts f WHERE f.thread_id = t.id) END))"
    )
    # El candidato que va arriba hoy en su ranking: su dibujo representa al hilo.
    _THREAD_FACE = (
        "(SELECT fn.slug::text FROM topic_candidates rc JOIN nodes fn ON fn.id = rc.node_id "
        " LEFT JOIN seasons fs ON fs.topic_id = rc.topic_id AND fs.starts_at <= now() "
        "      AND (fs.ends_at IS NULL OR fs.ends_at > now()) "
        " LEFT JOIN standings st ON st.season_id = fs.id AND st.candidate_id = rc.id "
        " WHERE rc.topic_id = t.topic_id AND rc.retired_at IS NULL "
        " ORDER BY st.position NULLS LAST, rc.joined_at, rc.id LIMIT 1) AS face"
    )
    # Cómo se puede ordenar la lista. El desempate por id deja las páginas firmes.
    THREAD_SORTS = {
        "active": "t.last_post_at DESC, t.id DESC",
        "new": "t.created_at DESC, t.id DESC",
        "replies": "t.post_count DESC, t.last_post_at DESC, t.id DESC",
        "support": "support DESC, t.last_post_at DESC, t.id DESC",
    }
    _THREAD_FROM = (
        "FROM forum_threads t JOIN forum_members m ON m.id = t.author_id "
        "LEFT JOIN topics r ON r.id = t.topic_id LEFT JOIN topic_galaxies c ON c.topic_id = r.id "
        "LEFT JOIN proposals n ON n.thread_id = t.id"
    )

    @staticmethod
    def _is_mod(viewer: dict | None) -> bool:
        return viewer is not None and viewer["role"] in ("moderator", "admin")

    def _thread_out(self, row: dict, viewer: dict | None) -> dict:
        hidden = row["hidden_at"] is not None
        out = {
            "id": row["id"], "kind": row["kind"], "lang": row["lang"],
            "title": row["title"] if not hidden or self._is_mod(viewer) else "Thread hidden by moderators",
            "author": row["author"], "author_role": row["author_role"],
            "created_at": _iso(row["created_at"]), "last_post_at": _iso(row["last_post_at"]),
            "post_count": row["post_count"], "hidden": hidden, "locked": row["locked_at"] is not None,
            "topic": None if row["topic"] is None else {
                "galaxy": row["galaxy"], "galaxy_name": row["galaxy_name"],
                "slug": row["topic"], "title": row["topic_title"]},
            "proposal": None if row["proposal_id"] is None else {
                "id": row["proposal_id"], "status": row["proposal_status"]},
        }
        if hidden and self._is_mod(viewer):
            out["hidden_reason"] = row["hidden_reason"]
        if "excerpt" in row:
            out.update(excerpt="" if hidden else row["excerpt"] or "", people=row["people"],
                       posts_today=row["posts_today"], support=row["support"])
        if "face" in row:
            out["face"] = row["face"]
        if "waiting" in row:
            # En los comentarios de un ranking, cuál se enseña en su tarjeta; lo
            # que espera respuesta es ese comentario, no el ranking entero.
            out["comment"] = row["comment_id"]
            out["waiting"] = row["waiting"] if row["comment_id"] is None else row["comment_waits"]
        return out

    def threads(self, viewer: dict | None = None, kind: str | None = None,
                galaxy: str | None = None, topic: str | None = None,
                limit: int = 30, before_id: int | None = None, sort: str = "active", offset: int = 0,
                now: datetime | None = None, comments: bool = False, waiting: bool = False) -> list[dict]:
        """La lista de hilos, por actividad si no se pide otro orden. Los
        ocultos solo los ven los moderadores. Con `topic`, los de
        ese tema; con `galaxy`, los de todos los temas de esa galaxia. Las páginas van con
        `offset`; `before_id` sigue para quien ya lo usaba.

        Con `comments`, los comentarios de cada ranking salen también, en una
        sola tarjeta por ranking con el más nuevo (o, con `waiting`, el más viejo
        que nadie ha contestado). Los de un ranking archivado no: ya no se
        comenta en él. Con `waiting`, solo lo que espera su primera respuesta."""
        where, args = ["TRUE"], []
        if not self._is_mod(viewer):
            where.append("t.hidden_at IS NULL")
        if kind:
            where.append("t.kind = %s")
            args.append(kind)
        elif not comments:
            where.append("t.kind <> 'comments'")
        where.append("(t.kind <> 'comments' OR (shown.id IS NOT NULL AND r.status <> 'archived'))")
        if waiting:
            where.append(self._THREAD_WAITING)
        if topic:
            where.append("r.slug = %s")
            args.append(topic)
        elif galaxy:
            where.append("c.slug = %s")
            args.append(galaxy)
        if before_id:
            where.append("t.id < %s")
            args.append(before_id)
        with self.pool.connection() as conn:
            pick = f"p.branch_id IS NULL AND {self._UNANSWERED} ORDER BY p.id" if waiting else "TRUE ORDER BY p.id DESC"
            rows = conn.execute(
                f"SELECT {self._THREAD_COLS}, {self._THREAD_GLANCE}, {self._THREAD_FACE}, "
                f"{self._THREAD_WAITING} AS waiting, shown.id AS comment_id, shown.body AS comment_body, shown.lang AS comment_lang, "
                f"shown.waits AS comment_waits {self._THREAD_FROM} "
                "LEFT JOIN LATERAL (SELECT p.id, left(p.body, 280) AS body, p.lang, "
                f" (t.locked_at IS NULL AND t.hidden_at IS NULL AND p.branch_id IS NULL AND {self._UNANSWERED}) AS waits FROM forum_posts p "
                f" WHERE t.kind = 'comments' AND p.thread_id = t.id AND {self._PUBLIC.format(p='p')} "
                f" AND {pick} LIMIT 1) shown ON TRUE "
                f"WHERE {' AND '.join(where)} "
                f"ORDER BY {self.THREAD_SORTS.get(sort, self.THREAD_SORTS['active'])} LIMIT %s OFFSET %s",
                (_now(now) - timedelta(days=1), *args, max(1, min(limit, 100)), max(0, offset)),
            ).fetchall()
        for r in rows:
            if r["comment_id"] is not None:
                r["excerpt"], r["lang"] = r["comment_body"], r["comment_lang"]
        return [self._thread_out(r, viewer) for r in rows]

    def shared_thread(self, thread_id: int) -> dict:
        """Un hilo para su tarjeta al compartirlo: el título, cómo empieza y su ranking.

        Solo si el mensaje que lo abre está a la vista de todos: oculto,
        retirado, en espera o plegado por una falta, no tiene tarjeta. Los
        comentarios de un ranking tienen la suya, uno por uno."""
        with self.pool.connection() as conn:
            row = conn.execute(
                f"SELECT {self._THREAD_COLS}, {self._THREAD_FACE}, left(op.body, 400) AS opening {self._THREAD_FROM} "
                "JOIN forum_posts op ON op.id = (SELECT min(f.id) FROM forum_posts f WHERE f.thread_id = t.id) "
                f"WHERE t.id = %s AND t.kind <> 'comments' AND t.hidden_at IS NULL AND {self._PUBLIC.format(p='op')}",
                (thread_id,)).fetchone()
        if row is None:
            raise ForumError(404, "not_found", "That thread doesn't exist or isn't public")
        out = self._thread_out(row, None)
        return {**{k: out[k] for k in ("id", "kind", "lang", "title", "author", "topic", "face")}, "body": row["opening"]}

    def thread(self, thread_id: int, viewer: dict | None = None) -> dict:
        with self.pool.connection() as conn:
            row = conn.execute(f"SELECT {self._THREAD_COLS}, {self._THREAD_FACE} {self._THREAD_FROM} WHERE t.id = %s",
                               (thread_id,)).fetchone()
            if row is None or (row["hidden_at"] is not None and not self._is_mod(viewer)):
                raise ForumError(404, "not_found", "That thread doesn't exist or was hidden")
            posts = conn.execute(
                f"SELECT {self._COMMENT_COLS} FROM forum_posts p JOIN forum_members m ON m.id = p.author_id "
                f"WHERE p.thread_id = %s AND {self._VISIBLE} ORDER BY p.id",
                (thread_id, *self._visible_args(viewer)),
            ).fetchall()
            self._add_reactions(conn, posts, viewer)
            candidates = self._candidates(conn, row["topic_id"], posts)
        out = self._thread_out(row, viewer)
        # De quiénes se puede ser favorito aquí; vacío si el hilo no es de un ranking.
        out["candidates"] = candidates
        # Un mensaje de hilo se muestra igual que un comentario de ranking.
        out["posts"] = [self._comment_out(p, viewer) for p in posts]
        return out

    def _topic_row(self, conn: Connection, topic: str) -> dict:
        row = conn.execute(
            "SELECT r.id, r.slug, r.title, r.status, r.category_id, c.slug AS galaxy, a.slug AS category "
            "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id LEFT JOIN nodes a ON a.id = r.category_id WHERE r.slug = %s",
            (topic,),
        ).fetchone()
        if row is None:
            raise ForumError(404, "not_found", "That topic doesn't exist")
        return row

    def _insert_thread(self, conn: Connection, member: dict, kind: str, title: str, body: str,
                       topic_id: int | None, now: datetime, lang: str = BASE_LANG,
                       backs: int | None = None, written: str | None = None) -> int:
        tid = conn.execute(
            "INSERT INTO forum_threads (kind, topic_id, title, author_id, created_at, last_post_at, post_count, lang) "
            "VALUES (%s, %s, %s, %s, %s, %s, 1, %s) RETURNING id",
            (kind, topic_id, title, member["id"], now, now, lang),
        ).fetchone()["id"]
        conn.execute(
            "INSERT INTO forum_posts (thread_id, author_id, body, created_at, lang, backs_id, written) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s)",
            (tid, member["id"], body, now, lang, backs, written),
        )
        return tid

    def create_thread(self, member: dict | None, kind: str, title: str, body: str,
                      topic: str | None = None, now: datetime | None = None,
                      lang: str | None = None, backs: str | None = None, written: str | None = None) -> dict:
        now = _now(now)
        member = self._starter(member, now)
        if kind not in THREAD_KINDS:
            raise ForumError(422, "bad_kind", "That thread type doesn't exist")
        written = _written(written)
        title = _text(title, "The title", 3, 140)
        body = _text(body, "The post", 1, 5000)
        with self.pool.connection() as conn:
            self._limit(conn, "SELECT count(*) AS n FROM forum_threads WHERE author_id = %s AND created_at > %s "
                        "AND kind <> 'comments'",
                        member["id"], now, self.rules.threads_per_day, "new threads")
            topic_id = self._topic_row(conn, topic)["id"] if topic else None
            tid = self._insert_thread(conn, member, kind, title, body, topic_id, now, _site_lang(lang),
                                      self._favorite(conn, topic_id, backs), written)
        return self.thread(tid, member)

    # ================= El favorito y las reacciones (migración 0022) =================

    @staticmethod
    def _candidates(conn: Connection, topic_id: int | None, posts: list[dict]) -> list[dict]:
        """Los candidatos de un ranking, para elegir favorito y para nombrar el de
        cada mensaje, en el orden del ranking de hoy: así la web los pinta con los
        mismos colores que en su página. Uno ya retirado va al final, y solo si
        alguien lo defendió antes."""
        if topic_id is None:
            return []
        named = [p["backs"] for p in posts if p["backs"]]
        rows = conn.execute(
            "SELECT n.slug::text AS candidate, n.name, rc.retired_at IS NOT NULL AS retired "
            "FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
            "LEFT JOIN seasons s ON s.topic_id = rc.topic_id AND s.starts_at <= now() "
            "     AND (s.ends_at IS NULL OR s.ends_at > now()) "
            "LEFT JOIN standings st ON st.season_id = s.id AND st.candidate_id = rc.id "
            "WHERE rc.topic_id = %s AND (rc.retired_at IS NULL OR n.slug = ANY(%s)) "
            "ORDER BY rc.retired_at IS NOT NULL, st.position NULLS LAST, rc.joined_at, rc.id",
            (topic_id, named),
        ).fetchall()
        return [dict(r) for r in rows]

    @staticmethod
    def _favorite(conn: Connection, topic_id: int | None, slug: str | None) -> int | None:
        """El favorito que la persona eligió al escribir. Nunca se deduce de sus votos."""
        if not slug:
            return None
        row = conn.execute(
            "SELECT rc.id FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
            "WHERE rc.topic_id = %s AND n.slug = %s AND rc.retired_at IS NULL",
            (topic_id, slug),
        ).fetchone() if topic_id is not None else None
        if row is None:
            raise ForumError(409, "bad_favorite", "That candidate isn't in this topic anymore")
        return row["id"]

    def _add_reactions(self, conn: Connection, posts: list[dict], viewer: dict | None) -> None:
        """Cuántas reacciones de cada tipo tiene cada mensaje y cuáles son mías.
        Nunca se dice de quién son las demás."""
        found = conn.execute(
            f"SELECT fx.post_id, fx.kind, count(DISTINCT {self._SAME_PERSON}) AS n, "
            "bool_or(fx.member_id = %s) AS mine "
            "FROM forum_reactions fx JOIN forum_members rm ON rm.id = fx.member_id "
            "WHERE fx.post_id = ANY(%s) AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address") +
            " GROUP BY GROUPING SETS ((fx.post_id, fx.kind), (fx.post_id))",
            (viewer["id"] if viewer else -1, [p["id"] for p in posts]),
        ).fetchall() if posts else []
        by_post: dict[int, dict] = {}
        for f in found:
            of = by_post.setdefault(f["post_id"], {"reactions": {}, "reacted": [], "support": 0})
            if f["kind"] is None:
                of["support"] = f["n"]
            else:
                of["reactions"][f["kind"]] = f["n"]
                if f["mine"]:
                    of["reacted"].append(f["kind"])
        for p in posts:
            p.update(by_post.get(p["id"], {"reactions": {}, "reacted": [], "support": 0}))

    def react(self, member: dict | None, post_id: int, kind: str, on: bool = True,
              now: datetime | None = None) -> dict:
        """Pone o quita una reacción: una de cada tipo por persona y mensaje."""
        now = _now(now)
        member = self._writer(member, now)
        if kind not in REACTIONS:
            raise ForumError(422, "bad_reaction", "That reaction doesn't exist")
        with self.pool.connection() as conn:
            p = conn.execute(
                "SELECT p.id, p.author_id, t.locked_at, t.kind, r.status FROM forum_posts p "
                "JOIN forum_threads t ON t.id = p.thread_id LEFT JOIN topics r ON r.id = t.topic_id "
                "WHERE p.id = %s AND p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.pending_at IS NULL "
                "AND t.hidden_at IS NULL", (post_id,)).fetchone()
            if p is None:
                raise ForumError(404, "not_found", "That no longer exists")
            if p["author_id"] == member["id"]:
                raise ForumError(409, "own_post", "Reactions are for what other people write")
            if p["locked_at"] is not None:
                raise ForumError(409, "locked", "This thread is closed to replies")
            if p["kind"] == COMMENTS_KIND and p["status"] == "archived":
                raise ForumError(409, "archived", "This topic said goodbye and no longer takes comments")
            used = conn.execute(
                "INSERT INTO forum_reaction_quota AS q (member_id, day, used) VALUES (%s, %s, 1) "
                "ON CONFLICT (member_id) DO UPDATE SET day = EXCLUDED.day, "
                "used = CASE WHEN q.day = EXCLUDED.day THEN q.used + 1 ELSE 1 END RETURNING used",
                (member["id"], now.date())).fetchone()["used"]
            if used > self.rules.reactions_per_day:
                raise ForumError(429, "rate_limited", f"You've reached the limit of {self.rules.reactions_per_day} "
                                                      "reactions per day. Come back tomorrow.")
            if on:
                conn.execute("INSERT INTO forum_reactions (post_id, member_id, kind, created_at) "
                             "VALUES (%s, %s, %s, %s) ON CONFLICT DO NOTHING", (post_id, member["id"], kind, now))
            else:
                conn.execute("DELETE FROM forum_reactions WHERE post_id = %s AND member_id = %s AND kind = %s",
                             (post_id, member["id"], kind))
            out = {"id": post_id}
            self._add_reactions(conn, [out], member)
        return out

    @staticmethod
    def _answers(conn: Connection, thread_id: int, reply_to: int | None) -> tuple[int | None, int | None]:
        """A qué mensaje contesta y de qué rama es (migración 0020).

        Solo se contesta un mensaje público del mismo hilo: contestar uno
        oculto, retirado o en espera diría que existe a quien no lo ve.
        """
        if reply_to is None:
            return None, None
        parent = conn.execute(
            "SELECT p.id, p.branch_id, t.kind <> 'comments' AND p.id = (SELECT min(f.id) FROM forum_posts f "
            "  WHERE f.thread_id = p.thread_id) AS opens "
            "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
            "WHERE p.id = %s AND p.thread_id = %s AND p.hidden_at IS NULL "
            "AND p.deleted_at IS NULL AND p.pending_at IS NULL",
            (reply_to, thread_id),
        ).fetchone()
        if parent is None:
            raise ForumError(409, "bad_reply", "That post can't be replied to anymore")
        if parent["opens"]:
            # Contestar al mensaje que abre el hilo es contestar al hilo: si no,
            # la conversación entera quedaría en una sola rama.
            return None, None
        return parent["id"], parent["branch_id"] or parent["id"]

    def reply(self, member: dict | None, thread_id: int, body: str, now: datetime | None = None,
              lang: str | None = None, reply_to: int | None = None, backs: str | None = None,
              written: str | None = None) -> dict:
        now = _now(now)
        member = self._writer(member, now)
        body, written = _text(body, "The post", 1, 5000), _written(written)
        with self.pool.connection() as conn:
            t = conn.execute("SELECT hidden_at, locked_at, topic_id FROM forum_threads WHERE id = %s FOR UPDATE",
                             (thread_id,)).fetchone()
            if t is None or t["hidden_at"] is not None:
                raise ForumError(404, "not_found", "That thread doesn't exist or was hidden")
            if t["locked_at"] is not None:
                raise ForumError(409, "locked", "This thread is closed to replies")
            self._limit(conn, "SELECT count(*) AS n FROM forum_posts WHERE author_id = %s AND created_at > %s",
                        member["id"], now, self.rules.posts_per_day, "posts")
            pending = self._pending(member, now)
            parent, branch = self._answers(conn, thread_id, reply_to)
            post_id = conn.execute(
                "INSERT INTO forum_posts (thread_id, author_id, body, created_at, lang, pending_at, "
                "reply_to, branch_id, backs_id, written) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
                (thread_id, member["id"], body, now, _site_lang(lang), pending, parent, branch,
                 self._favorite(conn, t["topic_id"], backs), written),
            ).fetchone()["id"]
            if pending is None:
                conn.execute("UPDATE forum_threads SET last_post_at = %s, post_count = post_count + 1 WHERE id = %s",
                             (now, thread_id))
        return {"id": post_id, "thread_id": thread_id, "pending": pending is not None}

    def delete_own_post(self, member: dict | None, post_id: int, now: datetime | None = None) -> None:
        """El autor retira su mensaje: el texto se borra de verdad."""
        now = _now(now)
        member = self._require(member)
        with self.pool.connection() as conn:
            old = conn.execute("SELECT body FROM forum_posts WHERE id = %s AND author_id = %s FOR UPDATE",
                               (post_id, member["id"])).fetchone() or {"body": ""}
            row = conn.execute(
                "UPDATE forum_posts SET body = '', backs_id = NULL, written = NULL, deleted_at = %s WHERE id = %s AND author_id = %s "
                "AND deleted_at IS NULL RETURNING id, thread_id",
                (now, post_id, member["id"]),
            ).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That post isn't yours or was already removed")
            conn.execute("DELETE FROM forum_reactions WHERE post_id = %s", (post_id,))
            # Retirar es de verdad: también se borran sus traducciones guardadas
            # (la huella es la de traduccion.fingerprint).
            if old["body"]:
                conn.execute("DELETE FROM translations WHERE scope = 'forum' AND source_hash = %s "
                             "AND NOT EXISTS (SELECT 1 FROM forum_posts WHERE body = %s AND deleted_at IS NULL)",
                             (hashlib.sha256(old["body"].encode("utf-8")).hexdigest(), old["body"]))
            self._forget_title(conn, row["thread_id"], post_id, "Conversation removed by its author")

    def _forget_title(self, conn: Connection, thread_id: int, post_id: int, instead: str) -> None:
        """El título lo escribió quien abrió el hilo: si se retira el mensaje que lo abre, se va con él, con
        su traducción. Lo que contestaron los demás se queda. El de una postulación es el nombre del candidato."""
        old = conn.execute(
            "SELECT title FROM forum_threads WHERE id = %s AND kind IN ('discussion', 'topic_proposal') "
            "AND %s = (SELECT min(id) FROM forum_posts WHERE thread_id = %s) FOR UPDATE",
            (thread_id, post_id, thread_id)).fetchone()
        if old is None:
            return
        conn.execute("UPDATE forum_threads SET title = %s, lang = 'en' WHERE id = %s", (instead, thread_id))
        conn.execute("DELETE FROM translations WHERE scope = 'forum' AND source_hash = %s "
                     "AND NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = %s)",
                     (hashlib.sha256(old["title"].encode("utf-8")).hexdigest(), old["title"]))

    def answers_to(self, member: dict | None, now: datetime | None = None) -> list[dict]:
        """Lo que otras personas le contestaron: a un mensaje suyo, o al hilo que
        abrió. Del más nuevo al más viejo.

        Solo lo que cualquiera puede leer hoy. El lector no apunta qué ya vio
        cada quien: eso se queda en su navegador (docs/FORO_Y_CICLO.md, sección 12)."""
        now = _now(now)
        member = self._require(member)
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT p.id, p.thread_id, p.created_at, p.lang, left(p.body, 280) AS excerpt, m.address AS author, "
                "t.kind, t.title, p.reply_to IS NOT NULL AS to_post, "
                "c.slug AS galaxy, r.slug AS topic, r.title AS topic_title "
                "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id JOIN forum_members m ON m.id = p.author_id "
                "LEFT JOIN forum_posts mine ON mine.id = p.reply_to "
                "LEFT JOIN topics r ON r.id = t.topic_id LEFT JOIN topic_galaxies c ON c.topic_id = r.id "
                "WHERE p.author_id <> %(me)s AND p.created_at > %(since)s AND t.hidden_at IS NULL "
                f"AND {self._PUBLIC.format(p='p')} AND NOT " + BANNED_SQL.format(c="m.chain", a="m.address") + " "
                # Al hilo se le contesta sin `reply_to`; en los comentarios de un
                # ranking, quien escribió el primero no abrió nada.
                "AND (mine.author_id = %(me)s OR (p.reply_to IS NULL AND t.author_id = %(me)s AND t.kind <> 'comments')) "
                "ORDER BY p.id DESC LIMIT %(limit)s",
                {"me": member["id"], "since": now - timedelta(days=self.rules.answers_days),
                 "limit": self.rules.answers_shown},
            ).fetchall()
        return [{
            "id": r["id"], "thread_id": r["thread_id"], "kind": r["kind"], "title": r["title"], "lang": r["lang"],
            "created_at": _iso(r["created_at"]), "author": r["author"], "excerpt": r["excerpt"],
            "to": "post" if r["to_post"] else "thread",
            "topic": ({"galaxy": r["galaxy"], "slug": r["topic"], "title": r["topic_title"]}
                      if r["topic"] else None),
        } for r in rows]

    def best_defenses(self, topic: str, now: datetime | None = None) -> list[dict]:
        """El mensaje más apoyado que defiende a cada candidato de un ranking, en
        sus comentarios o en sus hilos. Uno por candidato, como mucho.

        Hace falta que lo apoyen `defense_people` personas distintas: ni quien lo
        escribió con otra wallet, ni una wallet expulsada. Defender lo elige quien
        escribe; nunca sale de sus votos. Con el mismo apoyo gana el más viejo."""
        person, author = self._SAME_PERSON, self._SAME_PERSON.replace("rm.", "m.")
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            if r["status"] == "archived":
                return []
            rows = conn.execute(
                "SELECT DISTINCT ON (p.backs_id) n.slug::text AS candidate, p.id, p.thread_id, t.kind, p.lang, "
                "p.created_at, left(p.body, 280) AS excerpt, m.address AS author, p.written, s.people "
                "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id JOIN forum_members m ON m.id = p.author_id "
                "JOIN topic_candidates rc ON rc.id = p.backs_id JOIN nodes n ON n.id = rc.node_id "
                f"JOIN LATERAL (SELECT count(DISTINCT {person}) AS people FROM forum_reactions fx "
                "  JOIN forum_members rm ON rm.id = fx.member_id "
                f"  WHERE fx.post_id = p.id AND {person} <> {author} "
                "  AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address") + ") s ON s.people >= %s "
                "WHERE t.topic_id = %s AND t.hidden_at IS NULL AND (rc.retired_at IS NULL OR rc.retired_at > %s) "
                f"AND {self._PUBLIC.format(p='p')} AND NOT " + BANNED_SQL.format(c="m.chain", a="m.address") + " "
                "ORDER BY p.backs_id, s.people DESC, p.id",
                (self.rules.defense_people, r["id"], _now(now)),
            ).fetchall()
        return [{
            "candidate": x["candidate"], "id": x["id"], "thread_id": x["thread_id"], "kind": x["kind"], "lang": x["lang"],
            "created_at": _iso(x["created_at"]), "author": x["author"], "excerpt": x["excerpt"], "written": x["written"], "support": x["people"],
        } for x in rows]

    # ================= Comentarios en cada ranking =================
    # Son los mensajes del hilo 'comments' de cada ranking (migración 0014,
    # docs/COMENTARIOS.md). Todo lo del foro les aplica: reportes, ocultar,
    # registro, límites diarios (cuentan como mensajes), retirar y traducir.

    _COMMENT_COLS = (
        "p.id, p.body, p.lang, p.created_at, p.edited_at, p.hidden_at, p.hidden_reason, p.deleted_at, "
        "p.folded_at, p.pending_at, p.removed_at, p.reply_to, p.branch_id, p.written, "
        "(SELECT bn.slug::text FROM topic_candidates bc JOIN nodes bn ON bn.id = bc.node_id "
        " WHERE bc.id = p.backs_id) AS backs, "
        "m.address AS author, m.role AS author_role, "
        "(SELECT count(*) FROM forum_reports fr WHERE fr.target_kind = 'post' AND fr.target_id = p.id "
        " AND fr.resolved_at IS NULL) AS open_reports, "
        + BANNED_SQL.format(c="m.chain", a="m.address") + " AS author_sanctioned"
    )

    # Lo que espera aprobación solo lo ven su autor y el equipo.
    _VISIBLE = "(p.pending_at IS NULL OR %s OR p.author_id = %s)"

    def _visible_args(self, viewer: dict | None) -> tuple:
        return (self._is_mod(viewer), viewer["id"] if viewer else -1)

    def _comment_out(self, p: dict, viewer: dict | None) -> dict:
        mod = self._is_mod(viewer)
        hidden = p["hidden_at"] is not None
        out = {
            "id": p["id"], "author": p["author"], "author_role": p["author_role"], "lang": p["lang"],
            "created_at": _iso(p["created_at"]), "edited_at": _iso(p["edited_at"]),
            # A qué mensaje contesta y el primero de su rama; vacíos si no contesta a ninguno.
            "reply_to": p["reply_to"], "branch": p["branch_id"],
            # El favorito que defiende, si eligió uno, y las reacciones. Lo que
            # no se puede leer tampoco enseña a quién defendía ni cuánto gustó.
            "backs": None if hidden and not mod else p["backs"],
            # Cómo dijo su autor que lo escribió, si dijo algo: "ai_assisted" u "own_words".
            "written": None if hidden and not mod else p["written"],
            "reactions": {} if hidden else p["reactions"], "reacted": [] if hidden else p["reacted"],
            "support": 0 if hidden else p["support"],
            "hidden": hidden, "deleted": p["deleted_at"] is not None,
            "body": "" if (hidden and not mod) else p["body"],
            "mine": viewer is not None and viewer["address"] == p["author"],
            # Marca pública: el autor fue expulsado por fingir ser muchos. Con Clean Count, solo del equipo.
            "author_sanctioned": bool(p.get("author_sanctioned")) and (mod or not self.veil_banned),
            # Escalera de alcance: plegado por una falta (se abre a pedido y no
            # se comparte), en espera de aprobación (solo lo ven su autor y el
            # equipo) o retirado por el equipo (amenaza, datos personales…).
            "folded": p.get("folded_at") is not None,
            "pending": p.get("pending_at") is not None,
            "removed": p.get("removed_at") is not None,
        }
        if mod:
            out["open_reports"] = p["open_reports"]
            if hidden:
                out["hidden_reason"] = p["hidden_reason"]
        return out

    @staticmethod
    def _comments_thread(conn: Connection, topic_id: int) -> dict | None:
        return conn.execute(
            "SELECT id, hidden_at, locked_at, post_count FROM forum_threads WHERE topic_id = %s AND kind = 'comments'",
            (topic_id,),
        ).fetchone()

    @staticmethod
    def _defended(conn: Connection, topic_id: int, member_id: int) -> list[str]:
        """A quiénes de este tema ya defendió esta persona, en un comentario o en un hilo.

        Con esto la web no le vuelve a pedir una razón que ya dio. Lo que ella misma retiró no cuenta.
        """
        return [x["slug"] for x in conn.execute(
            "SELECT DISTINCT n.slug::text AS slug FROM forum_posts p JOIN topic_candidates c ON c.id = p.backs_id "
            "JOIN nodes n ON n.id = c.node_id WHERE c.topic_id = %s AND p.author_id = %s AND p.deleted_at IS NULL "
            "ORDER BY slug", (topic_id, member_id))]

    def comments(self, topic: str, viewer: dict | None = None,
                 limit: int = 20, before_id: int | None = None, include: int | None = None) -> dict:
        """Los comentarios de un ranking, del más nuevo al más viejo.

        Leer no pide wallet. Un comentario oculto sigue en su lugar con un
        aviso (el equipo lo ve completo); uno retirado por su autor queda como
        marca vacía. Si el equipo ocultó o cerró la sección entera, se dice.

        Las páginas cuentan comentarios que no contestan a otro; cada uno llega
        con todas sus respuestas, para que una conversación nunca salga partida.

        `include` es un comentario al que alguien llega por su enlace: si no cae
        en la página, su conversación viene además, y `included` dice cuál es.
        """
        limit = max(1, min(limit, COMMENTS_PAGE_MAX))
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            t = self._comments_thread(conn, r["id"])
            out = {"topic": {"galaxy": r["galaxy"], "slug": r["slug"], "title": r["title"]},
                   "thread_id": None, "hidden": False, "locked": False,
                   "open": r["status"] != "archived", "count": 0, "comments": [], "more": False,
                   # La web ofrece "Responder" solo si el lector sabe guardarlo.
                   "replies": True, "max_length": COMMENT_MAX,
                   "candidates": self._candidates(conn, r["id"], [])}
            if viewer:
                # Aquí caben todos los suyos, aunque ya no salgan en esta página.
                out["defended"] = self._defended(conn, r["id"], viewer["id"])
            if t is None:
                return out
            hidden = t["hidden_at"] is not None
            out.update(thread_id=t["id"], hidden=hidden, locked=t["locked_at"] is not None)
            if hidden and not self._is_mod(viewer):
                return out
            out["count"] = conn.execute(
                "SELECT count(*) AS n FROM forum_posts WHERE thread_id = %s AND deleted_at IS NULL AND hidden_at IS NULL "
                "AND pending_at IS NULL",
                (t["id"],),
            ).fetchone()["n"]
            where, args = f"p.thread_id = %s AND {self._VISIBLE}", [t["id"], *self._visible_args(viewer)]
            page = " AND p.id < %s" if before_id else ""
            rows = conn.execute(
                f"SELECT {self._COMMENT_COLS} FROM forum_posts p JOIN forum_members m ON m.id = p.author_id "
                f"WHERE {where} AND p.branch_id IS NULL{page} ORDER BY p.id DESC LIMIT %s",
                (*args, *([before_id] if before_id else []), limit + 1),
            ).fetchall()
            out["more"] = len(rows) > limit
            rows = rows[:limit]
            if include:
                extra = conn.execute(
                    f"SELECT {self._COMMENT_COLS} FROM forum_posts p JOIN forum_members m ON m.id = p.author_id "
                    f"WHERE {where} AND p.id = (SELECT COALESCE(x.branch_id, x.id) FROM forum_posts x "
                    "WHERE x.id = %s AND x.thread_id = p.thread_id)", (*args, include)).fetchone()
                if extra is not None and extra["id"] not in {p["id"] for p in rows}:
                    rows.append(extra)
                    out["included"] = extra["id"]
            rows += conn.execute(
                f"SELECT {self._COMMENT_COLS} FROM forum_posts p JOIN forum_members m ON m.id = p.author_id "
                f"WHERE {where} AND p.branch_id = ANY(%s) ORDER BY p.id DESC",
                (*args, [p["id"] for p in rows]),
            ).fetchall() if rows else []
            self._add_reactions(conn, rows, viewer)
            out["candidates"] = self._candidates(conn, r["id"], rows)
        out["comments"] = [self._comment_out(p, viewer) for p in sorted(rows, key=lambda p: -p["id"])]
        return out

    def comment(self, member: dict | None, topic: str, body: str,
                now: datetime | None = None, lang: str | None = None, reply_to: int | None = None,
                backs: str | None = None, written: str | None = None) -> dict:
        """Publica un comentario en un ranking, o la respuesta a uno (`reply_to`).
        Sale al instante y se modera después."""
        now = _now(now)
        member = self._writer(member, now)
        body, written = _text(body, "The comment", 1, COMMENT_MAX), _written(written)
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            if r["status"] == "archived":
                raise ForumError(409, "archived", "This topic said goodbye and no longer takes comments")
            self._limit(conn, "SELECT count(*) AS n FROM forum_posts WHERE author_id = %s AND created_at > %s",
                        member["id"], now, self.rules.posts_per_day, "posts")
            # El hilo nace con el primer comentario. Si dos llegan a la vez,
            # el índice único deja uno solo y el segundo usa ese.
            conn.execute(
                "INSERT INTO forum_threads (kind, topic_id, title, author_id, created_at, last_post_at, post_count, lang) "
                "VALUES ('comments', %s, %s, %s, %s, %s, 0, %s) "
                "ON CONFLICT (topic_id) WHERE kind = 'comments' DO NOTHING",
                (r["id"], f"Comments: {r['title']}"[:140], member["id"], now, now, BASE_LANG),
            )
            t = conn.execute(
                "SELECT id, hidden_at, locked_at FROM forum_threads WHERE topic_id = %s AND kind = 'comments' FOR UPDATE",
                (r["id"],),
            ).fetchone()
            if t["hidden_at"] is not None:
                raise ForumError(409, "comments_hidden", "The team hid the comments on this topic")
            if t["locked_at"] is not None:
                raise ForumError(409, "locked", "Comments on this topic are closed")
            pending = self._pending(member, now)
            parent, branch = self._answers(conn, t["id"], reply_to)
            row = conn.execute(
                "INSERT INTO forum_posts (thread_id, author_id, body, created_at, lang, pending_at, "
                "reply_to, branch_id, backs_id, written) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
                (t["id"], member["id"], body, now, _site_lang(lang), pending, parent, branch,
                 self._favorite(conn, r["id"], backs), written),
            ).fetchone()
            if pending is None:
                conn.execute("UPDATE forum_threads SET last_post_at = %s, post_count = post_count + 1 WHERE id = %s",
                             (now, t["id"]))
            p = conn.execute(
                f"SELECT {self._COMMENT_COLS} FROM forum_posts p JOIN forum_members m ON m.id = p.author_id "
                "WHERE p.id = %s", (row["id"],),
            ).fetchone()
            self._add_reactions(conn, [p], member)
        return self._comment_out(p, member)

    def shared_comment(self, post_id: int) -> dict:
        """Un comentario para su página y su imagen de compartir.

        Solo lo que el público puede ver: si el comentario, o la sección de
        comentarios, está oculto o fue retirado, no existe para compartir.
        """
        with self.pool.connection() as conn:
            row = conn.execute(
                "SELECT p.id, p.body, p.lang, p.created_at, p.written, m.address AS author, m.role AS author_role, "
                "r.slug AS topic, r.title AS topic_title, c.slug AS galaxy "
                "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
                "JOIN forum_members m ON m.id = p.author_id JOIN topics r ON r.id = t.topic_id "
                "JOIN topic_galaxies c ON c.topic_id = r.id "
                "WHERE p.id = %s AND t.kind = 'comments' AND t.hidden_at IS NULL "
                # Plegado por una falta o en espera de aprobación: no tiene tarjeta para compartir.
                "AND p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.folded_at IS NULL AND p.pending_at IS NULL",
                (post_id,),
            ).fetchone()
        if row is None:
            raise ForumError(404, "not_found", "That comment doesn't exist or isn't public")
        return {
            "id": row["id"], "body": row["body"], "lang": row["lang"], "created_at": _iso(row["created_at"]),
            "author": row["author"], "author_role": row["author_role"], "written": row["written"],
            "topic": {"galaxy": row["galaxy"], "slug": row["topic"], "title": row["topic_title"]},
        }

    # ================= Moderación =================

    # ¿El reporte `fr` de la wallet `rm` cuenta para ocultar solo? Se mira al
    # momento de reportar: el miembro ya tenía la antigüedad mínima o ya tenía
    # votos contados por el lector (ver REPORTER_MIN_AGE_DAYS, provisional).
    _SENIOR_REPORT = (
        "(rm.created_at <= fr.created_at - %(min_age_days)s * interval '1 day' "
        " AND (SELECT count(*) FROM votes v JOIN wallets w ON w.id = v.wallet_id "
        "     WHERE w.chain = rm.chain AND w.address = rm.address AND v.accepted "
        "     AND v.cast_at <= fr.created_at) >= %(min_votes)s)"
    )
    _REPORTER_KEY = _SAME_PERSON

    def _senior_args(self) -> dict:
        return {"min_age_days": self.rules.reporter_min_age_days,
                "min_votes": self.rules.reporter_min_counted_votes}

    def report(self, member: dict | None, target_kind: str, target_id: int, reason: str,
               note: str = "", now: datetime | None = None) -> dict:
        now = _now(now)
        member = self._writer(member, now)
        if target_kind not in ("post", "thread"):
            raise ForumError(422, "bad_target", "Only posts or threads can be reported")
        if reason not in REPORT_REASONS:
            raise ForumError(422, "bad_reason", "Choose a reason from the list")
        note = clean_text(note).strip()[:500]
        table = "forum_posts" if target_kind == "post" else "forum_threads"
        with self.pool.connection() as conn:
            target = conn.execute(f"SELECT id, author_id, hidden_at FROM {table} WHERE id = %s FOR UPDATE",
                                  (target_id,)).fetchone()
            if target is not None and target_kind == "thread" and conn.execute(
                    "SELECT kind FROM forum_threads WHERE id = %s", (target_id,)).fetchone()["kind"] == COMMENTS_KIND:
                # Se reporta cada comentario, nunca todos juntos: tres reportes
                # no deben poder callar los comentarios de un ranking entero.
                raise ForumError(422, "bad_target", "Report the comment itself, not the whole comments section")
            if target is None:
                raise ForumError(404, "not_found", "That no longer exists")
            if target["author_id"] == member["id"]:
                raise ForumError(409, "own_content", "You can't report something you wrote")
            self._limit(conn, "SELECT count(*) AS n FROM forum_reports WHERE reporter_id = %s AND created_at > %s",
                        member["id"], now, self.rules.reports_per_day, "reports")
            try:
                with conn.transaction():
                    conn.execute(
                        "INSERT INTO forum_reports (target_kind, target_id, reporter_id, reason, note, created_at) "
                        "VALUES (%s, %s, %s, %s, %s, %s)",
                        (target_kind, target_id, member["id"], reason, note, now),
                    )
            except errors.UniqueViolation:
                return {"reported": True, "already": True, "hidden": target["hidden_at"] is not None}
            counts = conn.execute(
                f"SELECT count(*) AS n, count(DISTINCT {self._REPORTER_KEY}) FILTER (WHERE {self._SENIOR_REPORT}) "
                "AS counting "
                "FROM forum_reports fr JOIN forum_members rm ON rm.id = fr.reporter_id "
                "WHERE fr.target_kind = %(kind)s AND fr.target_id = %(id)s AND fr.resolved_at IS NULL",
                {"kind": target_kind, "id": target_id, **self._senior_args()},
            ).fetchone()
            hidden = target["hidden_at"] is not None
            # Solo suman los reportes de wallets con antigüedad (REPORTER_MIN_AGE_DAYS).
            today = conn.execute(
                "SELECT count(*) AS n FROM moderation_log WHERE action = 'auto_hide' AND at > %s",
                (now - timedelta(days=1),),
            ).fetchone()["n"]
            if not hidden and counts["counting"] >= self.rules.auto_hide_reports \
                    and today < self.rules.auto_hide_per_day:
                conn.execute(f"UPDATE {table} SET hidden_at = %s, hidden_reason = %s WHERE id = %s",
                             (now, "Hidden after reports, waiting for review", target_id))
                self._log(conn, now, None, "auto_hide", target_kind, target_id,
                          f"{counts['counting']} reports from different wallets that aren't new",
                          {"reports": counts["n"], "counting": counts["counting"]})
                hidden = True
        return {"reported": True, "already": False, "hidden": hidden}

    def queue(self, actor: dict | None, now: datetime | None = None) -> list[dict]:
        """Lo reportado y sin resolver, lo más reportado primero."""
        self._require(actor, "moderator", now)
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT fr.target_kind, fr.target_id, count(*) AS reports, "
                f"count(DISTINCT {self._REPORTER_KEY}) FILTER (WHERE {self._SENIOR_REPORT}) AS counting, "
                "array_agg(DISTINCT fr.reason ORDER BY fr.reason) AS reasons, "
                "array_remove(array_agg(NULLIF(fr.note, '') ORDER BY fr.id), NULL) AS notes, "
                "min(fr.created_at) AS first_at FROM forum_reports fr "
                "JOIN forum_members rm ON rm.id = fr.reporter_id WHERE fr.resolved_at IS NULL "
                "GROUP BY fr.target_kind, fr.target_id ORDER BY count(*) DESC, min(fr.created_at)",
                self._senior_args(),
            ).fetchall()
            out = []
            for r in rows:
                if r["target_kind"] == "post":
                    t = conn.execute(
                        "SELECT p.body, p.hidden_at, p.thread_id, th.title, m.address AS author "
                        "FROM forum_posts p JOIN forum_threads th ON th.id = p.thread_id "
                        "JOIN forum_members m ON m.id = p.author_id WHERE p.id = %s",
                        (r["target_id"],),
                    ).fetchone()
                else:
                    t = conn.execute(
                        "SELECT th.title AS body, th.hidden_at, th.id AS thread_id, th.title, m.address AS author "
                        "FROM forum_threads th JOIN forum_members m ON m.id = th.author_id WHERE th.id = %s",
                        (r["target_id"],),
                    ).fetchone()
                if t is None:
                    continue
                out.append({
                    "target_kind": r["target_kind"], "target_id": r["target_id"], "reports": r["reports"],
                    # Los reportes de cuentas nuevas se ven aquí, pero no suman para ocultar.
                    "counting_reports": r["counting"],
                    "reasons": list(r["reasons"]), "notes": list(r["notes"])[:5],
                    "first_at": _iso(r["first_at"]), "hidden": t["hidden_at"] is not None,
                    "thread_id": t["thread_id"], "thread_title": t["title"], "author": t["author"],
                    "excerpt": (t["body"] or "")[:280],
                })
        return out

    def moderate(self, actor: dict | None, target_kind: str, target_id: int, action: str,
                 reason: str, now: datetime | None = None, category: str = "") -> dict:
        """hide, restore (de un mensaje o hilo), lock y unlock (de un hilo).
        Resuelve los reportes abiertos de ese mensaje o hilo.

        La escalera de alcance (migración 0018), solo para mensajes:
        - fault: una falta confirmada (odio). Pliega el mensaje y sube un
          escalón a su autor.
        - remove: retiro al recibir el aviso (amenaza, datos personales, abuso
          infantil u otro contenido ilegal). Borra el texto de verdad y cuenta
          como falta.
        - approve: aprueba un mensaje que esperaba revisión.
        """
        now = _now(now)
        actor = self._require(actor, "moderator", now)
        reason = _text(reason, "The reason", 3, 500)
        if action in LADDER_ACTIONS:
            if target_kind != "post":
                raise ForumError(422, "bad_action", "That action is only for posts")
            return self._ladder(actor, target_id, action, reason, category, now)
        table = {"post": "forum_posts", "thread": "forum_threads"}.get(target_kind)
        if table is None:
            raise ForumError(422, "bad_target", "Only posts or threads can be moderated")
        sets = {
            "hide": ("hidden_at = %(now)s, hidden_reason = %(reason)s", "hidden"),
            "restore": ("hidden_at = NULL, hidden_reason = NULL", "kept"),
            "lock": ("locked_at = %(now)s", None),
            "unlock": ("locked_at = NULL", None),
        }
        if action not in sets or (action in ("lock", "unlock") and target_kind != "thread"):
            raise ForumError(422, "bad_action", "That action doesn't exist for this")
        assignment, resolution = sets[action]
        if action == "restore" and target_kind == "post":
            # Restaurar también despliega (la falta queda contada).
            assignment += ", folded_at = NULL"
        with self.pool.connection() as conn:
            row = conn.execute(f"UPDATE {table} SET {assignment} WHERE id = %(id)s RETURNING id",
                               {"now": now, "reason": reason, "id": target_id}).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That no longer exists")
            if resolution:
                self._resolve(conn, target_kind, target_id, actor, resolution, now)
            self._log(conn, now, actor, action, target_kind, target_id, reason)
        return {"ok": True}

    @staticmethod
    def _resolve(conn: Connection, target_kind: str, target_id: int, actor: dict, resolution: str,
                 now: datetime) -> None:
        conn.execute(
            "UPDATE forum_reports SET resolved_at = %s, resolved_by = %s, resolution = %s "
            "WHERE target_kind = %s AND target_id = %s AND resolved_at IS NULL",
            (now, actor["id"], resolution, target_kind, target_id),
        )

    def _ladder(self, actor: dict, post_id: int, action: str, reason: str, category: str,
                now: datetime) -> dict:
        with self.pool.connection() as conn:
            post = conn.execute(
                "SELECT p.id, p.thread_id, p.author_id, p.body, p.pending_at, p.deleted_at, m.role, m.address "
                "FROM forum_posts p JOIN forum_members m ON m.id = p.author_id WHERE p.id = %s FOR UPDATE OF p",
                (post_id,),
            ).fetchone()
            if post is None:
                raise ForumError(404, "not_found", "That no longer exists")
            if action == "approve":
                if post["pending_at"] is None or post["deleted_at"] is not None:  # quien lo escribió pudo retirarlo mientras esperaba
                    raise ForumError(409, "not_pending", "That post isn't waiting for approval")
                conn.execute("UPDATE forum_posts SET pending_at = NULL WHERE id = %s", (post_id,))
                conn.execute("UPDATE forum_threads SET last_post_at = GREATEST(last_post_at, %s), "
                             "post_count = post_count + 1 WHERE id = %s", (now, post["thread_id"]))
                self._log(conn, now, actor, "approve", "post", post_id, reason)
                return {"ok": True}
            if post["role"] != "fan":
                raise ForumError(403, "team_member", "Faults are for fans; talk to the admin about a team member")
            if action == "remove":
                if category not in REMOVAL_CATEGORIES:
                    raise ForumError(422, "bad_category", "Choose why it's removed")
                old_body = post["body"]
                conn.execute(
                    "UPDATE forum_posts SET body = '', backs_id = NULL, written = NULL, removed_at = %s, deleted_at = COALESCE(deleted_at, %s), "
                    "hidden_reason = %s WHERE id = %s",
                    (now, now, reason, post_id),
                )
                conn.execute("DELETE FROM forum_reactions WHERE post_id = %s", (post_id,))
                if old_body:
                    conn.execute("DELETE FROM translations WHERE scope = 'forum' AND source_hash = %s",
                                 (hashlib.sha256(old_body.encode("utf-8")).hexdigest(),))
                self._forget_title(conn, post["thread_id"], post_id, "Conversation removed by moderators")
                self._resolve(conn, "post", post_id, actor, "hidden", now)
                kind = "removed"
            else:
                conn.execute("UPDATE forum_posts SET folded_at = COALESCE(folded_at, %s) WHERE id = %s",
                             (now, post_id))
                self._resolve(conn, "post", post_id, actor, "hidden", now)
                kind = "fault"
            counted = conn.execute(
                "INSERT INTO forum_strikes (member_id, post_id, kind, category, at, by_id) "
                "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (post_id) DO NOTHING RETURNING id",
                (post["author_id"], post_id, kind, category[:40], now, actor["id"]),
            ).fetchone() is not None
            strikes = conn.execute("SELECT count(*) AS n FROM forum_strikes WHERE member_id = %s",
                                   (post["author_id"],)).fetchone()["n"]
            step = "folded"
            if strikes >= LADDER_REVIEW:
                conn.execute("UPDATE forum_members SET review_required_at = COALESCE(review_required_at, %s) "
                             "WHERE id = %s", (now, post["author_id"]))
                step = "review_required"
            if strikes >= LADDER_OUT:
                conn.execute("UPDATE forum_members SET forum_banned_at = COALESCE(forum_banned_at, %s) "
                             "WHERE id = %s", (now, post["author_id"]))
                step = "forum_banned"
            self._log(conn, now, actor, action, "post", post_id, reason,
                      {"strikes": strikes, "step": step, "category": category[:40], "address": post["address"]})
        return {"ok": True, "strikes": strikes, "step": step, "counted": counted}

    def keep(self, actor: dict | None, target_kind: str, target_id: int, reason: str,
             now: datetime | None = None) -> dict:
        """Revisado y se queda: cierra los reportes sin ocultar (y lo muestra si estaba oculto)."""
        return self.moderate(actor, target_kind, target_id, "restore", reason, now)

    def log(self, limit: int = 50, before_id: int | None = None, viewer: dict | None = None) -> list[dict]:
        """El registro público de moderación. Nunca dice quién reportó.

        Si el hilo de una postulación está oculto, sus entradas no muestran el
        nombre al público (la entrada sigue ahí; el equipo ve todo).

        De una advertencia por fingir ser muchos, el público lee cuántas wallets
        la recibieron y nada más: aún no hay nada probado (_only_warned). Con Clean
        Count no lee ni eso: si el grupo lo deja, no se publica nada."""
        mod = self._is_mod(viewer)
        private = [] if mod else ["one_vote_group", *(["warn_wallets"] if self.veil_banned else [])]
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT l.id, l.at, l.action, l.target_kind, l.target_id, l.reason, l.details, "
                "m.address AS actor, m.role AS actor_role, (ft.hidden_at IS NOT NULL) AS veiled "
                "FROM moderation_log l LEFT JOIN forum_members m ON m.id = l.actor_id "
                "LEFT JOIN proposals n ON l.target_kind IN ('proposal', 'nomination') AND n.id = l.target_id "
                "LEFT JOIN forum_threads ft ON ft.id = n.thread_id "
                "WHERE (%s::bigint IS NULL OR l.id < %s) AND NOT (l.action = ANY(%s)) "
                "AND NOT (%s AND l.action = 'lift_sanction' AND l.details ->> 'was' IS DISTINCT FROM 'banned') "
                "ORDER BY l.id DESC LIMIT %s",
                (before_id, before_id, private, self.veil_banned and not mod, max(1, min(limit, 200))),
            ).fetchall()

        def veil(r: dict) -> bool:
            return bool(r["veiled"]) and not mod

        def told(r: dict) -> tuple[str, dict]:
            if not mod and self._only_warned(r["action"], r["details"]):
                # Ni direcciones, ni quién las fondeó, ni el caso, ni el motivo
                # (texto libre del equipo, que puede nombrarlas).
                return "", {"wallets": len(r["details"].get("addresses") or [None])}
            if veil(r):
                # El motivo de una decisión suele nombrar la postulación: también se vela.
                return "", {**{k: v for k, v in r["details"].items() if k not in ("name", "slug")}, "hidden": True}
            return r["reason"], r["details"]

        out = []
        for r in rows:
            reason, details = told(r)
            out.append({
                "id": r["id"], "at": _iso(r["at"]), "action": r["action"], "target_kind": r["target_kind"],
                "target_id": r["target_id"], "reason": reason, "details": details,
                "actor": r["actor"], "actor_role": r["actor_role"],
            })
        return out

    def _only_warned(self, action: str, details: dict) -> bool:
        """Si la entrada habla de wallets advertidas y no expulsadas (sanciones.py).

        La advertencia la lee solo su wallet; la expulsión sí lleva marca pública.
        Al quitar una sanción, `was` dice cuál era: sin ese dato se calla. Con Clean
        Count también se velan las expulsiones: un caso se publica sin direcciones
        (docs/CLEAN_COUNT.md)."""
        if self.veil_banned and action in ("ban_wallets", "lift_sanction", "unlist_funder"):
            return True
        return action == "warn_wallets" or (action == "lift_sanction" and details.get("was") != "banned")

    # ================= Ciclo de vida =================

    @staticmethod
    def _rounds(conn: Connection, topic_id: int) -> list[dict]:
        return conn.execute(
            "SELECT id, number, opens_at, proposals_close_at, closes_at, list_closed_at, list_hash, "
            "list_text, list_chain, list_tx_hash, list_verified_at FROM topic_rounds "
            "WHERE topic_id = %s ORDER BY number",
            (topic_id,),
        ).fetchall()

    @staticmethod
    def _plan(row: dict) -> ciclo.RoundPlan | None:
        if row["opens_at"] is None or row["closes_at"] is None:
            return None
        return ciclo.round_from_row(row)

    def _ensure_new_member_round(self, conn: Connection, topic_id: int, now: datetime) -> None:
        """Abre la ronda de miembros nuevos de la temporada que corre, si toca.

        Paradigma provisional: una ronda al inicio de cada temporada desde la
        segunda. Se abre "tarde" (en la primera visita o postulación), así el
        lector no tiene que despertar la base solo para esto. Una ronda cuya
        curación ya terminó sin que nadie la abriera no se crea.
        """
        rounds = self._rounds(conn, topic_id)
        if any(r["list_closed_at"] is None for r in rounds):
            return
        # En el Gran Ranking compiten las comunidades, y las pone el equipo: abrir ahí una ronda invitaba a
        # postular lo que después no se puede aceptar.
        if conn.execute("SELECT 1 FROM topics WHERE id = %s AND slug = %s", (topic_id, paradigma.GRAND_RANKING)).fetchone():
            return
        season = conn.execute(
            "SELECT number, starts_at FROM seasons WHERE topic_id = %s AND starts_at <= %s "
            "AND (ends_at IS NULL OR ends_at > %s)",
            (topic_id, now, now),
        ).fetchone()
        if season is None or season["number"] < 2:
            return
        if any(r["opens_at"] is not None and r["opens_at"] >= season["starts_at"] for r in rounds):
            return
        number = max((r["number"] for r in rounds), default=1) + 1
        plan = ciclo.plan_round(number, season["starts_at"])
        if now >= plan.closes_at:
            return
        conn.execute(
            "INSERT INTO topic_rounds (topic_id, number, opens_at, proposals_close_at, closes_at) "
            "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (topic_id, number, plan.opens_at, plan.proposals_close_at, plan.closes_at),
        )

    def _open_round_row(self, conn: Connection, topic_id: int) -> dict | None:
        return conn.execute(
            "SELECT id, number, opens_at, proposals_close_at, closes_at, list_closed_at FROM topic_rounds "
            "WHERE topic_id = %s AND list_closed_at IS NULL FOR UPDATE",
            (topic_id,),
        ).fetchone()

    def cycle(self, topic: str, viewer: dict | None = None,
              now: datetime | None = None) -> dict:
        """Dónde va el ciclo de un ranking: rondas, fases y postulaciones."""
        now = _now(now)
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            self._ensure_new_member_round(conn, r["id"], now)
            rounds = self._rounds(conn, r["id"])
            seasons = conn.execute(
                "SELECT number, starts_at, ends_at FROM seasons WHERE topic_id = %s ORDER BY number",
                (r["id"],),
            ).fetchall()
            plans = [p for p in (self._plan(row) for row in rounds) if p is not None]
            # Un ranking cargado del catálogo no tiene ronda 1 escrita: su
            # lista fundadora ya está cerrada.
            stage = ciclo.stage(plans, [dict(s) for s in seasons], now)
            if r["status"] == "archived":
                stage = "archived"
            current = next((row for row in rounds if row["list_closed_at"] is None), None)
            noms = []
            if current is not None:
                noms = conn.execute(
                    "SELECT n.id, n.name, n.slug, n.status, n.thread_id, n.created_at, n.decision_reason, "
                    "n.merged_into, m.address AS proposed_by, nd.slug AS node, "
                    "(ft.hidden_at IS NOT NULL) AS hidden, "
                    "(SELECT count(*) FROM proposal_supports s WHERE s.proposal_id = n.id) AS supports, "
                    "EXISTS (SELECT 1 FROM proposal_supports s WHERE s.proposal_id = n.id "
                    "        AND s.member_id = %s) AS supported "
                    "FROM proposals n JOIN forum_members m ON m.id = n.proposed_by "
                    "JOIN forum_threads ft ON ft.id = n.thread_id "
                    "LEFT JOIN nodes nd ON nd.id = n.node_id WHERE n.round_id = %s "
                    "ORDER BY (n.status = 'approved') DESC, supports DESC, n.id",
                    (viewer["id"] if viewer else None, current["id"]),
                ).fetchall()
            next_season = next((s for s in seasons if s["starts_at"] > now), None)

        def round_out(row: dict) -> dict:
            plan = self._plan(row)
            return {
                "number": row["number"], "kind": "founding" if row["number"] == 1 else "new_members",
                "phase": _phase(row, plan, now),
                "opens_at": _iso(row["opens_at"]),
                "proposals_close_at": _iso(plan.proposals_close_at if plan else row["proposals_close_at"]),
                "closes_at": _iso(row["closes_at"]), "list_closed_at": _iso(row["list_closed_at"]),
                "list_hash": row["list_hash"], "list_text": row["list_text"], "list_tx_hash": row["list_tx_hash"],
                "list_verified": row["list_verified_at"] is not None,
                # El memo exacto que lleva la transacción de la huella.
                "list_memo": (ciclo.list_memo_hex(r["slug"], row["number"], row["list_hash"])
                              if row["list_hash"] else None),
            }

        return {
            "topic": {"galaxy": r["galaxy"], "slug": r["slug"], "title": r["title"], "stage": stage},
            "rounds": [round_out(row) for row in rounds],
            "current_round": None if current is None else round_out(current),
            "proposals": [self._proposal_out(n, viewer) for n in noms],
            "next_new_member_round_at": _iso(next_season["starts_at"]) if next_season else None,
            "rules": {"proposal_days": paradigma.NEW_MEMBER_ROUND_DAYS,
                      "curation_days": paradigma.CURATION_DAYS, "provisional": True},
        }

    def _proposal_out(self, n: dict, viewer: dict | None) -> dict:
        """Una postulación de la lista. Si su hilo está oculto, el público no
        ve su nombre (ni lo que lo delata: nombre corto y motivo); el equipo sí."""
        veiled = n["hidden"] and not self._is_mod(viewer)
        return {
            "id": n["id"], "name": "" if veiled else n["name"],
            "slug": None if veiled else (n["slug"] or n["node"]), "status": n["status"],
            "thread_id": n["thread_id"], "created_at": _iso(n["created_at"]),
            "proposed_by": n["proposed_by"], "supports": n["supports"], "supported": n["supported"],
            "reason": None if veiled else n["decision_reason"], "merged_into": n["merged_into"],
            "hidden": n["hidden"],
        }

    def create_topic(self, actor: dict | None, category: str, slug: str, title: str,
                     description: str = "", category_name: str | None = None,
                     galaxy: str | None = None, galaxy_name: str | None = None,
                     opens_at: datetime | None = None, now: datetime | None = None,
                     proposal_days: int = paradigma.NEW_MEMBER_ROUND_DAYS,
                     curation_days: int = paradigma.CURATION_DAYS, lang: str | None = None) -> dict:
        """El admin crea un tema y abre su ronda fundadora de postulación.

        Todo tema cuelga de una categoría (migración 0034). Si `category` ya
        existe, el tema entra en su galaxia. Si es nueva, `galaxy` dice en cuál
        nace, y una galaxia que no existe también se crea aquí.

        `lang` es el idioma en que se escribieron la pregunta y los nombres
        nuevos (el de la página; inglés si no llega).

        Los fans proponen temas nuevos en hilos de tipo "propuesta"; por
        ahora solo el admin los crea (gobierno centralizado al inicio).
        """
        now = _now(now)
        actor = self._require(actor, "admin", now)
        galaxy = galaxy or None
        for value, what in ((category, "category"), (galaxy, "galaxy"), (slug, "topic")):
            if not _SLUG.match(value or "") and not (what == "galaxy" and value is None):
                raise ForumError(422, "bad_slug", f"The short name of the {what} takes only lowercase letters, numbers and hyphens")
        title = _text(title, "The question", 3, 140)
        with self.pool.connection() as conn:
            galaxy = self._galaxy_of(conn, category, galaxy, category_name, galaxy_name, _site_lang(lang))
            # El nombre corto es único en todo el sitio: la nota del voto no dice la galaxia.
            if conn.execute("SELECT 1 FROM topics WHERE slug = %s", (slug,)).fetchone():
                raise ForumError(409, "exists", "That topic already exists")
            rid = catalog.add_topic(conn, slug, title, category=category,
                                    description=clean_text(description).strip()[:2000],
                                    status="proposal", lang=_site_lang(lang))
            plan = ciclo.plan_round(1, opens_at or now, proposal_days, curation_days)
            conn.execute(
                "INSERT INTO topic_rounds (topic_id, number, opens_at, proposals_close_at, closes_at) "
                "VALUES (%s, 1, %s, %s, %s)",
                (rid, plan.opens_at, plan.proposals_close_at, plan.closes_at),
            )
            self._log(conn, now, actor, "topic_created", "topic", rid, "",
                      {"galaxy": galaxy, "category": category, "slug": slug, "round": plan.as_dict()})
        return self.cycle(slug, actor, now)

    @staticmethod
    def _galaxy_of(conn: Connection, category: str, galaxy: str | None, category_name: str | None,
                   galaxy_name: str | None, lang: str) -> str:
        """La galaxia donde vive la categoría de un tema nuevo. Si la categoría
        no existe, la crea ahí (y a la galaxia también, si hace falta)."""
        node = conn.execute(
            "SELECT n.id, k.holds_topics FROM nodes n JOIN node_kinds k ON k.slug = n.kind WHERE n.slug = %s",
            (category,)).fetchone()
        if node is not None:
            if not node["holds_topics"]:
                raise ForumError(409, "bad_category", "That short name is already something else in the network, not a category")
            homes = [r["slug"] for r in conn.execute(
                "SELECT g.slug::text AS slug FROM edges e JOIN nodes g ON g.id = e.to_node "
                "WHERE e.from_node = %s AND e.type = 'belongs-to' AND e.valid_to IS NULL AND g.kind = 'galaxy' "
                "ORDER BY e.valid_from, g.id", (node["id"],))]
            if galaxy is not None and homes and galaxy not in homes:
                raise ForumError(409, "other_galaxy", f"That category already lives in the galaxy {homes[0]}")
            if homes:
                return galaxy or homes[0]
        if galaxy is None:
            raise ForumError(422, "galaxy_needed", "A new category needs the galaxy it belongs to")
        home = conn.execute("SELECT kind::text AS kind FROM nodes WHERE slug = %s", (galaxy,)).fetchone()
        if galaxy == category or (home is not None and home["kind"] != "galaxy") or galaxy == paradigma.SITE_GALAXY:
            raise ForumError(409, "bad_galaxy", "That short name is already something else in the network, not a galaxy")
        if home is None:
            catalog.add_node(conn, "galaxy", galaxy, galaxy_name or None, lang=lang)
        if node is None:
            catalog.add_node(conn, "category", category, category_name or None, lang=lang)
        catalog.link(conn, "belongs-to", category, galaxy)
        return galaxy

    def open_round(self, actor: dict | None, topic: str,
                   opens_at: datetime | None = None, now: datetime | None = None,
                   proposal_days: int = paradigma.NEW_MEMBER_ROUND_DAYS,
                   curation_days: int = paradigma.CURATION_DAYS) -> dict:
        """El admin abre a mano una ronda de miembros nuevos (fuera del calendario)."""
        now = _now(now)
        actor = self._require(actor, "admin", now)
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            if conn.execute("SELECT 1 FROM topics WHERE main_topic_id = %s AND region_id IS NOT NULL LIMIT 1", (r["id"],)).fetchone():
                # El que agrupa regiones no tiene miembros propios: suma los de sus hermanos.
                raise ForumError(409, "grouping_topic",
                                 "This topic groups its sibling topics by region: rounds open in them")
            if self._open_round_row(conn, r["id"]) is not None:
                raise ForumError(409, "round_open", "This topic already has an open round")
            number = conn.execute("SELECT COALESCE(max(number), 1) + 1 AS n FROM topic_rounds WHERE topic_id = %s",
                                  (r["id"],)).fetchone()["n"]
            plan = ciclo.plan_round(number, opens_at or now, proposal_days, curation_days)
            conn.execute(
                "INSERT INTO topic_rounds (topic_id, number, opens_at, proposals_close_at, closes_at) "
                "VALUES (%s, %s, %s, %s, %s)",
                (r["id"], number, plan.opens_at, plan.proposals_close_at, plan.closes_at),
            )
            self._log(conn, now, actor, "round_opened", "topic", r["id"], "", plan.as_dict())
        return self.cycle(topic, actor, now)

    def propose(self, member: dict | None, topic: str, name: str,
                description: str, now: datetime | None = None, lang: str | None = None,
                written: str | None = None) -> dict:
        """Un fan postula un candidato. Abre su hilo de discusión."""
        now, written = _now(now), _written(written)
        member = self._starter(member, now)
        name = _text(name, "The name", 1, 80)
        description = _text(description, "Why you propose it", 10, 2000)
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            self._ensure_new_member_round(conn, r["id"], now)
            rnd = self._open_round_row(conn, r["id"])
            plan = None if rnd is None else self._plan(rnd)
            if plan is None or plan.phase(now) != ciclo.PROPOSALS:
                raise ForumError(409, "not_taking_proposals", "This topic isn't taking proposals right now")
            self._limit(conn, "SELECT count(*) AS n FROM proposals WHERE proposed_by = %s AND created_at > %s",
                        member["id"], now, self.rules.proposals_per_day, "proposals")
            already = conn.execute(
                "SELECT n.id FROM proposals n WHERE n.round_id = %s AND vr_fold(n.name) = vr_fold(%s) "
                "AND n.status IN ('pending', 'approved')",
                (rnd["id"], name),
            ).fetchone()
            if already:
                raise ForumError(409, "duplicate", "It's already proposed in this round: support it in its thread")
            member_already = conn.execute(
                "SELECT 1 FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
                "WHERE rc.topic_id = %s AND rc.retired_at IS NULL AND vr_fold(n.name) = vr_fold(%s)",
                (r["id"], name),
            ).fetchone()
            if member_already:
                raise ForumError(409, "already_member", "It already competes in this topic")
            tid = self._insert_thread(conn, member, "proposal", f"Proposal: {name}", description, r["id"], now,
                                      _site_lang(lang), written=written)
            try:
                nid = conn.execute(
                    "INSERT INTO proposals (round_id, thread_id, name, proposed_by, created_at) "
                    "VALUES (%s, %s, %s, %s, %s) RETURNING id",
                    (rnd["id"], tid, name, member["id"], now),
                ).fetchone()["id"]
            except errors.UniqueViolation as exc:  # alguien la postuló al mismo tiempo
                raise ForumError(409, "duplicate", "Someone already proposed that name in this round") from exc
            # Quien postula, apoya.
            conn.execute("INSERT INTO proposal_supports (proposal_id, member_id, created_at) VALUES (%s, %s, %s)",
                         (nid, member["id"], now))
        return {"id": nid, "thread_id": tid}

    def _proposal(self, conn: Connection, proposal_id: int) -> dict:
        row = conn.execute(
            "SELECT n.*, rr.topic_id, rr.opens_at, rr.proposals_close_at, rr.closes_at, rr.list_closed_at, "
            "rr.number AS round_number FROM proposals n JOIN topic_rounds rr ON rr.id = n.round_id "
            "WHERE n.id = %s FOR UPDATE OF n",
            (proposal_id,),
        ).fetchone()
        if row is None:
            raise ForumError(404, "not_found", "That proposal doesn't exist")
        return row

    def support(self, member: dict | None, proposal_id: int, on: bool = True,
                now: datetime | None = None) -> dict:
        """Apoyar (o dejar de apoyar) una postulación mientras su ronda sigue abierta."""
        now = _now(now)
        member = self._writer(member, now)
        with self.pool.connection() as conn:
            n = self._proposal(conn, proposal_id)
            if n["list_closed_at"] is not None or n["status"] not in ("pending", "approved"):
                raise ForumError(409, "closed", "This proposal no longer takes support")
            if on:
                conn.execute("INSERT INTO proposal_supports (proposal_id, member_id, created_at) "
                             "VALUES (%s, %s, %s) ON CONFLICT DO NOTHING", (proposal_id, member["id"], now))
            else:
                conn.execute("DELETE FROM proposal_supports WHERE proposal_id = %s AND member_id = %s",
                             (proposal_id, member["id"]))
            count = conn.execute("SELECT count(*) AS n FROM proposal_supports WHERE proposal_id = %s",
                                 (proposal_id,)).fetchone()["n"]
        return {"supports": count, "supported": on}

    def withdraw(self, member: dict | None, proposal_id: int, now: datetime | None = None) -> dict:
        now = _now(now)
        member = self._require(member)
        with self.pool.connection() as conn:
            n = self._proposal(conn, proposal_id)
            if n["proposed_by"] != member["id"]:
                raise ForumError(403, "forbidden", "Only whoever proposed it can withdraw it")
            if n["status"] != "pending" or n["list_closed_at"] is not None:
                raise ForumError(409, "decided", "This proposal has already been decided")
            conn.execute("UPDATE proposals SET status = 'withdrawn', decided_at = %s WHERE id = %s",
                         (now, proposal_id))
        return {"status": "withdrawn"}

    def decide(self, actor: dict | None, proposal_id: int, decision: str, reason: str,
               slug: str | None = None, merge_into: int | None = None,
               now: datetime | None = None) -> dict:
        """El equipo cura: aprueba, junta con otra postulación o rechaza, siempre con motivo."""
        now = _now(now)
        actor = self._require(actor, "moderator", now)
        reason = _text(reason, "The reason", 3, 500)
        if decision not in ("approve", "reject", "merge"):
            raise ForumError(422, "bad_decision", "The decisions are approve, merge or reject")
        with self.pool.connection() as conn:
            n = self._proposal(conn, proposal_id)
            if n["list_closed_at"] is not None:
                raise ForumError(409, "closed", "That round's list is already closed")
            if n["status"] in ("withdrawn", "merged"):
                raise ForumError(409, "decided", "That proposal was withdrawn or already merged with another")
            if n["opens_at"] is not None and now < n["opens_at"]:
                raise ForumError(409, "not_open", "The round isn't open yet")
            update = {"status": None, "slug": n["slug"], "node_id": n["node_id"], "merged_into": None}
            if decision == "approve":
                slug = (slug or n["slug"] or "").strip()
                if not _SLUG.match(slug):
                    raise ForumError(422, "bad_slug", "Choose a short name with lowercase letters, numbers and hyphens")
                node = conn.execute("SELECT id, kind FROM nodes WHERE slug = %s", (slug,)).fetchone()
                if node is not None and node["kind"] != "candidate":
                    raise ForumError(409, "bad_slug", "That short name is already something else in the network")
                if node is not None and conn.execute(
                    "SELECT 1 FROM topic_candidates WHERE topic_id = %s AND node_id = %s",
                    (n["topic_id"], node["id"]),
                ).fetchone():
                    raise ForumError(409, "already_member", "That candidate already competes in this topic")
                taken = conn.execute(
                    "SELECT 1 FROM proposals n2 LEFT JOIN nodes x ON x.id = n2.node_id "
                    "WHERE n2.round_id = %s AND n2.id <> %s AND n2.status = 'approved' "
                    "AND COALESCE(n2.slug, x.slug) = %s",
                    (n["round_id"], proposal_id, slug),
                ).fetchone()
                if taken:
                    raise ForumError(409, "duplicate", "Another approved proposal already uses that short name")
                update.update(status="approved", slug=slug, node_id=node["id"] if node else None)
            elif decision == "merge":
                target = conn.execute(
                    "SELECT id, status, round_id FROM proposals WHERE id = %s", (merge_into,)
                ).fetchone() if merge_into else None
                if (target is None or target["round_id"] != n["round_id"] or target["id"] == proposal_id
                        or target["status"] not in ("pending", "approved")):
                    raise ForumError(422, "bad_merge", "Choose another active proposal from the same round")
                conn.execute(
                    "INSERT INTO proposal_supports (proposal_id, member_id, created_at) "
                    "SELECT %s, member_id, created_at FROM proposal_supports WHERE proposal_id = %s "
                    "ON CONFLICT DO NOTHING",
                    (target["id"], proposal_id),
                )
                update.update(status="merged", merged_into=target["id"])
            else:
                update["status"] = "rejected"
            try:
                conn.execute(
                    "UPDATE proposals SET status = %s, slug = %s, node_id = %s, merged_into = %s, "
                    "decided_by = %s, decided_at = %s, decision_reason = %s WHERE id = %s",
                    (update["status"], update["slug"], update["node_id"], update["merged_into"],
                     actor["id"], now, reason, proposal_id),
                )
            except errors.UniqueViolation as exc:
                raise ForumError(409, "duplicate", "There's already another active proposal with that name") from exc
            self._log(conn, now, actor, f"proposal_{update['status']}", "proposal", proposal_id, reason,
                      {"name": n["name"], "slug": update["slug"], "merged_into": update["merged_into"]})
        return {"id": proposal_id, "status": update["status"], "slug": update["slug"]}

    def close_round(self, actor: dict | None, topic: str,
                    now: datetime | None = None) -> dict:
        """Cierra la lista final de la ronda abierta cuando termina la curación.

        Los aprobados entran al ranking en ese momento, desde abajo. Se
        calcula la huella de la lista para publicarla en XRPL. Si es la ronda
        fundadora, empieza la primera temporada y el ranking pasa a votación.
        """
        now = _now(now)
        actor = self._require(actor, "admin", now)
        with self.pool.connection() as conn:
            engine.lock(conn)  # cambia quién compite: nada de votos a la vez
            r = self._topic_row(conn, topic)
            rnd = self._open_round_row(conn, r["id"])
            plan = None if rnd is None else self._plan(rnd)
            if plan is None:
                raise ForumError(409, "no_round", "There's no open round")
            if now < plan.closes_at:
                raise ForumError(409, "curating", f"Curation ends on {ciclo.iso(plan.closes_at)}")
            pending = conn.execute("SELECT count(*) AS n FROM proposals WHERE round_id = %s AND status = 'pending'",
                                   (rnd["id"],)).fetchone()["n"]
            if pending:
                raise ForumError(409, "pending", f"{pending} nominations are still to be decided")
            approved = conn.execute(
                "SELECT n.id, n.name, n.slug, x.slug AS node_slug, t.body AS description, t.lang FROM proposals n "
                "LEFT JOIN nodes x ON x.id = n.node_id "
                "JOIN LATERAL (SELECT body, lang FROM forum_posts p WHERE p.thread_id = n.thread_id "
                "              ORDER BY p.id LIMIT 1) t ON TRUE "
                "WHERE n.round_id = %s AND n.status = 'approved' ORDER BY n.id",
                (rnd["id"],),
            ).fetchall()
            if rnd["number"] == 1 and len(approved) < self.rules.min_founding_candidates:
                raise ForumError(409, "too_few",
                                 f"The founding list needs at least {self.rules.min_founding_candidates} approved candidates")
            slugs = []
            for a in approved:
                slug = a["node_slug"] or a["slug"]
                if a["node_slug"] is None:
                    # El nombre corto se revisó al aprobar, pero alguien pudo usarlo después.
                    node = conn.execute("SELECT kind FROM nodes WHERE slug = %s", (slug,)).fetchone()
                    if node is not None and node["kind"] != "candidate":
                        raise ForumError(409, "bad_slug",
                                         f"The short name {slug} is already something else in the network; change it before closing")
                    if node is None:
                        # Descripción corta desde la postulación; se puede editar después.
                        catalog.add_node(conn, "candidate", slug, a["name"], (a["description"] or "")[:500],
                                         lang=_site_lang(a["lang"]))
                if conn.execute(
                    "SELECT 1 FROM topic_candidates rc JOIN nodes x ON x.id = rc.node_id "
                    "WHERE rc.topic_id = %s AND x.slug = %s", (r["id"], slug),
                ).fetchone():
                    raise ForumError(409, "already_member", f"{a['name']} already competes in this ranking; reject it before closing")
                catalog.link(conn, "belongs-to", slug, r["category"], now)
                catalog.add_candidate(conn, r["id"], slug, now, rnd["id"])
                slugs.append(slug)
            digest = ciclo.list_hash(r["slug"], rnd["number"], now, slugs)
            text = ciclo.list_text(r["slug"], rnd["number"], now, slugs)
            conn.execute(
                "UPDATE topic_rounds SET list_closed_at = %s, list_hash = %s, list_text = %s, list_chain = %s "
                "WHERE id = %s",
                (now, digest, text, self.chain, rnd["id"]),
            )
            if rnd["number"] == 1:
                first = ciclo.first_season_after(now)
                catalog.add_season(conn, r["id"], 1, first["starts_at"], first["ends_at"])
                for s in paradigma.season_plan(first["ends_at"], count=paradigma.SEASONS_AHEAD, first_number=2):
                    catalog.add_season(conn, r["id"], s["number"], s["starts_at"], s["ends_at"])
                conn.execute("UPDATE topics SET status = 'voting' WHERE id = %s", (r["id"],))
                # Abre su votación: su categoría entra al Gran Ranking.
                catalog.sync_grand_ranking(conn, at=now)
            else:
                # Los nuevos entran desde abajo: se anota en la historia de la temporada.
                season = conn.execute(
                    "SELECT id, topic_id, starts_at, ends_at FROM seasons WHERE topic_id = %s "
                    "AND starts_at <= %s AND (ends_at IS NULL OR ends_at > %s)",
                    (r["id"], now, now),
                ).fetchone()
                if season is not None:
                    engine.catch_up(conn, season, now)
            self._log(conn, now, actor, "round_closed", "topic", r["id"], "",
                      {"round": rnd["number"], "hash": digest, "candidates": slugs})
        return {
            "round": rnd["number"], "hash": digest, "text": text, "candidates": slugs,
            "memo": ciclo.list_memo_hex(r["slug"], rnd["number"], digest),
            "project_account": self.project_account,
        }

    def list_memo(self, actor: dict | None, topic: str, number: int) -> dict:
        """La nota que publica la huella de una lista ya cerrada. Solo para el admin."""
        self._require(actor, "admin")
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            rnd = conn.execute("SELECT list_hash FROM topic_rounds WHERE topic_id = %s AND number = %s",
                               (r["id"], number)).fetchone()
        if rnd is None or rnd["list_hash"] is None:
            raise ForumError(409, "not_closed", "That round doesn't have a final list yet")
        return ciclo.list_memo_hex(r["slug"], number, rnd["list_hash"])

    def anchor(self, actor: dict | None, topic: str, number: int, tx_hash: str,
               now: datetime | None = None) -> dict:
        """Anota y comprueba la transacción que publicó la huella de una lista."""
        now = _now(now)
        actor = self._require(actor, "admin", now)
        tx_hash = (tx_hash or "").strip().upper()
        if not re.fullmatch(r"[0-9A-F]{64}", tx_hash):
            raise ForumError(422, "bad_tx", "That doesn't look like an XRPL transaction ID")
        if self.fetch_tx is None or not self.project_account:
            raise ForumError(503, "no_chain", "This server can't read the ledger right now")
        with self.pool.connection() as conn:
            r = self._topic_row(conn, topic)
            rnd = conn.execute(
                "SELECT id, list_hash, list_closed_at FROM topic_rounds WHERE topic_id = %s AND number = %s",
                (r["id"], number),
            ).fetchone()
            if rnd is None or rnd["list_hash"] is None:
                raise ForumError(409, "not_closed", "That round doesn't have a final list yet")
        try:
            result = self.fetch_tx(tx_hash)
        except Exception as exc:
            raise ForumError(503, "no_chain", "The chain couldn't be read; try again in a moment") from exc
        problem = ciclo.check_anchor(result, self.project_account, topic, number, rnd["list_hash"])
        if problem:
            raise ForumError(422, "bad_anchor", problem)
        with self.pool.connection() as conn:
            conn.execute("UPDATE topic_rounds SET list_tx_hash = %s, list_verified_at = %s WHERE id = %s",
                         (tx_hash, now, rnd["id"]))
            self._log(conn, now, actor, "list_anchored", "topic", r["id"], "",
                      {"round": number, "tx": tx_hash, "hash": rnd["list_hash"]})
        return {"round": number, "tx_hash": tx_hash, "verified": True}
