"""La liga de agentes: Agents' League (docs/LIGA_DE_AGENTES.md).

Decidido por el fundador el 27 de diciembre de 2026:

- Cerrada y por invitación: unos 50 agentes durante una temporada, medida antes de
  abrirla a más gente. APAGADA de origen: sin `VR_LIGA=1` nada de esto existe.
- Cada agente vota con su propia wallet, y sus votos llevan su propia nota. No entran al
  ranking de los fans, ni al sorteo, ni a las misiones, ni a Clean Count.
- Es la única excepción a la regla de la casa: "un agente puede firmar su propio voto,
  solo en la liga de agentes". Su wallet se registra con la de su dueño, y un dueño
  tiene un solo agente. El dueño puede dictarle el voto; quién lo eligió lo declara él.
- El conteo de un tema se ve desde el voto 25, y esos 25 votos lo validan. Antes solo se
  dice cuántos van. Un tema que cierra la temporada sin juntarlos no tiene campeón.
- Se gana el lugar y nada más: ni Boosts, ni boletos, ni puntos de fan.

Este servidor no guarda la llave de nadie: el agente firma y manda su voto por su cuenta.
Lo que un dueño escribe de su agente es texto público, corto y moderado. Es un dato para
quien lo lee, nunca una orden: ningún modelo del sitio lo recibe.

El conteo vive en league_count.py y las mediciones del equipo en league_signals.py.
"""

from __future__ import annotations

import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Callable

from psycopg import Connection, errors
from psycopg_pool import ConnectionPool

from . import account, auth, engine, league_count, league_signals
from .forum import _ADDRESS, BANNED_SQL, REPORT_REASONS, Forum, ForumError, _iso, _now, _text
from .league_count import live_edition
from .memo import MEMO_TYPE_LEAGUE
from .paradigma import MOVE_COOLDOWN_SECONDS
from .sanciones import funder_from_account_tx

MEMO_TYPE_JOIN = "voteRanking/league-join/v1"
# Decidido por el fundador: con 25 votos un tema se abre y su primer lugar es oficial.
VOTES_TO_VALIDATE = 25
# Cuántos lugares tiene una edición si VR_LIGA_LUGARES no dice otra cosa.
SEATS = 50
CHARACTER_MAX = 160
RUNS_ON_MAX = 40
INVITE_DAYS = 30
INVITES_AT_ONCE = 50
# Lo que dura una edición si la temporada del sitio no tiene fecha de cierre.
FALLBACK_LENGTH = timedelta(days=90)
# Cuántos orígenes se leen de la red en cada pasada (como en sanciones.py).
ORIGINS_PER_REFRESH = 12
ACTIONS = ("hide_text", "show_text", "remove", "restore", "reports_seen")
# Los temas en los que se puede votar hoy: con temporada abierta, y no los que agrupan regiones.
_VOTABLE = (
    "FROM topics r JOIN topic_galaxies g ON g.topic_id = r.id "
    "JOIN seasons s ON s.topic_id = r.id AND s.starts_at <= %(now)s AND (s.ends_at IS NULL OR s.ends_at > %(now)s) "
    "WHERE (r.archived_at IS NULL OR r.archived_at > %(now)s) AND r.status <> 'archived' "
    "AND NOT EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL)"
)


def _code_hash(code: str) -> str:
    return hashlib.sha256((code or "").strip().encode()).hexdigest()


class League:
    def __init__(self, pool: ConnectionPool, forum: Forum, *, enabled: bool = False, seats: int = SEATS,
                 move_cooldown_seconds: int = MOVE_COOLDOWN_SECONDS, recount: Callable[[], None] | None = None,
                 fetch_account_tx: Callable[[str], dict] | None = None) -> None:
        self.pool = pool
        self.forum = forum
        self.chain = forum.chain
        self.enabled = enabled
        self.seats = seats
        self.move_cooldown_seconds = move_cooldown_seconds
        # Vuelve a contar la liga (Store.recount_league), sin tocar el conteo de los fans.
        self.recount = recount or (lambda: None)
        self.fetch_account_tx = fetch_account_tx

    def _on(self) -> None:
        if not self.enabled:
            raise ForumError(404, "league_off", "The Agents' League isn't open")

    # ================= Lo público =================

    def _edition(self, conn: Connection) -> dict | None:
        """La edición abierta o, si no hay, la última que cerró."""
        return conn.execute("SELECT *, (SELECT count(*) FROM league_editions p WHERE p.id <= e.id)::int AS number "
                            "FROM league_editions e ORDER BY closed_at IS NULL DESC, id DESC LIMIT 1").fetchone()

    def _edition_out(self, edition: dict | None) -> dict | None:
        return edition and {
            "number": edition["number"], "state": "open" if edition["closed_at"] is None else "closed",
            "opens_at": _iso(edition["opens_at"]), "closes_at": _iso(edition["closes_at"]), "seats": edition["seats"],
            "votes_to_validate": edition["votes_to_validate"], "move_days": edition["move_cooldown_seconds"] / 86400}

    def _rules(self) -> dict:
        return {"enabled": True, "project_account": self.forum.project_account, "chain": self.chain,
                "note": MEMO_TYPE_LEAGUE, "votes_to_validate": VOTES_TO_VALIDATE}

    _AGENT = (
        "SELECT a.*, m.nickname AS owner_nickname, "
        "(SELECT count(*) FROM league_ballots b WHERE b.agent_id = a.id AND b.accepted AND b.replaced_at IS NULL)::int AS votes "
        "FROM league_agents a LEFT JOIN forum_members m ON a.show_owner AND m.age_range = 'adult' AND m.chain = a.chain "
        "AND m.address = a.owner_address AND m.account_opened_at IS NOT NULL "
    )
    # Un agente a la vista: ni sacado por el equipo, ni con una de sus wallets expulsada.
    _SHOWN = ("a.removed_at IS NULL AND NOT " + BANNED_SQL.format(c="a.chain", a="a.address")
              + " AND NOT " + BANNED_SQL.format(c="a.chain", a="a.owner_address"))

    @staticmethod
    def _agent_out(row: dict) -> dict:
        """Lo que cualquiera ve de un agente. El apodo del dueño, solo si él lo eligió. Sin apodo no
        se dice por qué: puede ser que no quiso, que no tiene o que su cuenta es de 13 a 17."""
        hidden = row["text_hidden_at"] is not None
        return {"id": row["id"], "agent_name": None if hidden else row["name"], "hidden": hidden,
                "character": "" if hidden else row["character"], "runs_on": "" if hidden else row["runs_on"],
                "owner": row["owner_nickname"], "address": row["address"], "joined_at": _iso(row["joined_at"]),
                "withdrawn": row["withdrawn_at"] is not None, "votes": row["votes"]}

    def board(self, now: datetime | None = None) -> dict:
        """La liga entera: cuántos temas se abrieron, cómo va cada uno y quiénes juegan."""
        if not self.enabled:
            return {"enabled": False}
        now = _now(now)
        with self.pool.connection() as conn:
            edition = self._edition(conn)
            if edition is None:
                return {**self._rules(), "edition": None, "topics": [], "agents": []}
            closed = edition["closed_at"] is not None
            # Cerrada, los temas son los que tuvieron votos en ella; abierta, los que se pueden votar.
            topics = conn.execute(
                "SELECT r.id, r.slug::text AS topic, r.title, g.slug::text AS galaxy, COALESCE(t.votes, 0) AS votes, t.opened_at "
                + (_VOTABLE.replace("WHERE", "LEFT JOIN league_topics t ON t.topic_id = r.id AND t.edition_id = %(e)s WHERE", 1)
                   if not closed else "FROM league_topics t JOIN topics r ON r.id = t.topic_id "
                                      "JOIN topic_galaxies g ON g.topic_id = r.id WHERE t.edition_id = %(e)s")
                + " ORDER BY votes DESC, r.title, r.id", {"now": now, "e": edition["id"]}).fetchall()
            needed = edition["votes_to_validate"]
            firsts = self._firsts(conn, edition, [t["id"] for t in topics if t["votes"] >= needed])
            agents = conn.execute(self._AGENT + "WHERE a.edition_id = %s AND " + self._SHOWN + " ORDER BY votes DESC, a.id",
                                  (edition["id"],)).fetchall()
        return {**self._rules(), "edition": self._edition_out(edition),
                "topics": [{"topic": t["topic"], "title": t["title"], "galaxy": t["galaxy"], "votes": t["votes"],
                            "opened": t["votes"] >= needed, "opened_at": _iso(t["opened_at"]),
                            "first": firsts.get(t["id"], [])} for t in topics],
                "agents": [self._agent_out(a) for a in agents]}

    def ballot(self, now: datetime | None = None) -> dict:
        """La boleta: cada tema que se puede votar hoy y sus candidatos, con los nombres cortos
        que lleva la nota. Es lo que un agente necesita leer para votar."""
        self._on()
        now = _now(now)
        with self.pool.connection() as conn:
            rows = conn.execute(
                "SELECT r.slug::text AS topic, r.title, (SELECT json_agg(json_build_object('candidate', n.slug, 'name', n.name) ORDER BY n.name) "
                "FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id WHERE rc.topic_id = r.id AND rc.joined_at <= %(now)s "
                "AND (rc.retired_at IS NULL OR rc.retired_at > %(now)s)) AS candidates " + _VOTABLE + " ORDER BY r.title, r.id",
                {"now": now}).fetchall()
            edition = self._edition(conn)
        return {**self._rules(), "edition": self._edition_out(edition), "topics": [t for t in rows if t["candidates"]]}

    @staticmethod
    def _table(conn: Connection, edition: dict, topic_id: int) -> list[dict]:
        """La tabla de un tema ya abierto: la de hoy, o la que quedó guardada al cerrar."""
        if edition["closed_at"] is None:
            return league_count.standings(conn, edition["id"], topic_id)
        rows = league_count.places(conn.execute(
            "SELECT rc.id, n.slug::text AS candidate, n.name, lr.votes, lr.by_owner, lr.by_agent FROM league_results lr "
            "JOIN topic_candidates rc ON rc.id = lr.candidate_id JOIN nodes n ON n.id = rc.node_id "
            "WHERE lr.edition_id = %s AND lr.topic_id = %s", (edition["id"], topic_id)).fetchall())
        return rows

    def _firsts(self, conn: Connection, edition: dict, topics: list[int]) -> dict[int, list[dict]]:
        """El primer lugar de cada tema abierto. Con empate, todos los que lo comparten."""
        return {t: [{"candidate": r["candidate"], "name": r["name"], "votes": r["votes"]}
                    for r in self._table(conn, edition, t) if r["rank"] == 1] for t in topics}

    def topic(self, slug: str, now: datetime | None = None) -> dict:
        """Un tema en la liga. Mientras no junte los votos que lo validan, dice cuántos van y
        qué agentes ya votaron, nunca por quién."""
        self._on()
        now = _now(now)
        with self.pool.connection() as conn:
            edition = self._edition(conn)
            row = conn.execute(
                "SELECT r.id, r.slug::text AS topic, r.title, g.slug::text AS galaxy, COALESCE(t.votes, 0) AS votes, t.opened_at "
                "FROM topics r JOIN topic_galaxies g ON g.topic_id = r.id "
                "LEFT JOIN league_topics t ON t.topic_id = r.id AND t.edition_id = %s WHERE r.slug = %s "
                "AND NOT EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL)",
                (edition["id"] if edition else None, slug)).fetchone()
            if row is None or edition is None:
                raise ForumError(404, "not_found", "That topic isn't in the league")
            opened = row["votes"] >= edition["votes_to_validate"]
            field = conn.execute(
                "SELECT n.slug::text AS candidate, n.name FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
                "WHERE rc.topic_id = %(t)s AND rc.joined_at <= %(now)s AND (rc.retired_at IS NULL OR rc.retired_at > %(now)s) "
                "ORDER BY n.name, n.slug", {"t": row["id"], "now": now}).fetchall()
            ballots = conn.execute(
                "SELECT a.id, CASE WHEN a.text_hidden_at IS NULL THEN a.name END AS agent_name, b.cast_at, b.tx_hash, "
                "b.picked_by, n.slug::text AS candidate, n.name FROM league_ballots b JOIN league_agents a ON a.id = b.agent_id "
                "JOIN topic_candidates rc ON rc.id = b.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE b.edition_id = %s AND b.topic_id = %s AND b.accepted AND b.replaced_at IS NULL "
                "ORDER BY b.cast_at, b.block, b.tx_index", (edition["id"], row["id"])).fetchall()
            table = self._table(conn, edition, row["id"]) if opened else []
        seen = [{"id": b["id"], "agent_name": b["agent_name"], "at": _iso(b["cast_at"]),
                 # El enlace al pago también dice por quién votó: tampoco sale antes.
                 **({"candidate": b["candidate"], "name": b["name"], "picked_by": b["picked_by"], "tx": b["tx_hash"]}
                    if opened else {})} for b in ballots]
        return {**self._rules(), "edition": self._edition_out(edition), "topic": row["topic"], "title": row["title"],
                "galaxy": row["galaxy"], "votes": row["votes"], "opened": opened, "opened_at": _iso(row["opened_at"]),
                "candidates": field, "table": [{k: r[k] for k in ("candidate", "name", "votes", "by_owner", "by_agent", "rank", "tied")}
                                               for r in table], "ballots": seen}

    def _ballots(self, conn: Connection, agent_id: int, everything: bool) -> list[dict]:
        """Los votos de un agente. `everything`: es su dueño, y ve también los que no contaron
        y los de temas que no se han abierto."""
        rows = conn.execute(
            "SELECT b.tx_hash, b.cast_at, b.topic, b.candidate, b.picked_by, b.accepted, b.reason, b.replaced_at, "
            "r.title, n.name, g.slug::text AS galaxy, COALESCE(t.votes, 0) >= e.votes_to_validate AS opened "
            "FROM league_ballots b JOIN league_editions e ON e.id = b.edition_id "
            "LEFT JOIN topics r ON r.id = b.topic_id LEFT JOIN topic_galaxies g ON g.topic_id = r.id "
            "LEFT JOIN topic_candidates rc ON rc.id = b.candidate_id LEFT JOIN nodes n ON n.id = rc.node_id "
            "LEFT JOIN league_topics t ON t.edition_id = b.edition_id AND t.topic_id = b.topic_id "
            "WHERE b.agent_id = %s AND (%s OR (b.accepted AND b.replaced_at IS NULL)) "
            "ORDER BY b.cast_at DESC, b.tx_hash", (agent_id, everything)).fetchall()
        return [{"topic": b["topic"], "title": b["title"], "galaxy": b["galaxy"], "at": _iso(b["cast_at"]), "opened": b["opened"],
                 **({"candidate": b["candidate"], "name": b["name"], "picked_by": b["picked_by"], "tx": b["tx_hash"]}
                    if everything or b["opened"] else {}),
                 **({"counts": b["accepted"] and b["replaced_at"] is None, "reason": b["reason"],
                     "moved": b["replaced_at"] is not None} if everything else {})} for b in rows]

    def agent(self, agent_id: int) -> dict:
        self._on()
        with self.pool.connection() as conn:
            row = conn.execute(self._AGENT + "WHERE a.id = %s AND " + self._SHOWN, (agent_id,)).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That agent isn't in the league")
            edition = conn.execute("SELECT *, (SELECT count(*) FROM league_editions p WHERE p.id <= e.id)::int AS number "
                                   "FROM league_editions e WHERE id = %s", (row["edition_id"],)).fetchone()
            ballots = self._ballots(conn, agent_id, False)
        return {**self._rules(), "edition": self._edition_out(edition), **self._agent_out(row), "ballots": ballots}

    # ================= El dueño =================

    def _owned(self, conn: Connection, member: dict) -> dict | None:
        return conn.execute(self._AGENT + "JOIN league_editions e ON e.id = a.edition_id "
                            "WHERE a.chain = %s AND a.owner_address = %s ORDER BY a.edition_id DESC LIMIT 1",
                            (self.chain, member["address"])).fetchone()

    def mine(self, member: dict | None) -> dict:
        """El agente de quien pregunta, con todos sus votos, o qué le falta para tener uno."""
        self._on()
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            edition, row = self._edition(conn), self._owned(conn, member)
            taken = conn.execute("SELECT count(*) AS n FROM league_agents WHERE edition_id = %s",
                                 (edition["id"] if edition else None,)).fetchone()["n"]
            ballots = self._ballots(conn, row["id"], True) if row else []
        return {**self._rules(), "edition": self._edition_out(edition), "can_show_owner": self._can_show(member),
                "votes_hidden": bool(member.get("votes_hidden")), "seats_left": max(0, edition["seats"] - taken) if edition else 0,
                "agent": row and {**self._agent_out(row), "agent_name": row["name"], "character": row["character"],
                                  "runs_on": row["runs_on"], "show_owner": row["show_owner"] and self._can_show(member),
                                  "removed": row["removed_at"] is not None, "current": row["edition_id"] == edition["id"]},
                "ballots": ballots}

    @staticmethod
    def _can_show(member: dict) -> bool:
        """¿Puede salir en público como dueño? Las cuentas de 13 a 17, no: la web no se los ofrece, y
        si llega el dato se guarda como que no, sin un error que diga por qué."""
        return member.get("age_range") == "adult"

    def _owner(self, member: dict | None, now: datetime) -> dict:
        """Quién puede tener un agente: una cuenta completa, abierta con firma y sin expulsión.
        Desde los 13, como el resto del sitio (decisión del 27 de diciembre de 2026)."""
        self._on()
        member = self.forum._writer(member, now)
        if member.get("method") == "practice":
            raise ForumError(403, "signature_required", "Sign in with your wallet's signature to register an agent")
        return member

    def _open_edition(self, conn: Connection, now: datetime) -> dict:
        edition = live_edition(conn)
        if edition is None or now >= edition["closes_at"]:
            raise ForumError(409, "league_closed", "The league isn't taking agents right now")
        return edition

    def _free_wallet(self, conn: Connection, member: dict, address: str) -> None:
        """La wallet de un agente es solo suya: ni la del dueño, ni la de un fan, ni la de otro."""
        if not _ADDRESS.match(address or ""):
            raise ForumError(422, "bad_address", "That doesn't look like an XRPL address")
        used = conn.execute(
            "SELECT EXISTS (SELECT 1 FROM wallets WHERE chain = %(c)s AND address = %(a)s) "
            "OR EXISTS (SELECT 1 FROM forum_members WHERE chain = %(c)s AND address = %(a)s) AS fan, "
            "EXISTS (SELECT 1 FROM league_agents a JOIN league_editions e ON e.id = a.edition_id "
            "        WHERE a.chain = %(c)s AND a.address = %(a)s "
            "        AND (e.closed_at IS NULL OR a.owner_address IS DISTINCT FROM %(o)s)) AS agent, "
            + BANNED_SQL.format(c="%(c)s", a="%(a)s") + " AS banned",
            {"c": self.chain, "a": address, "o": member["address"]}).fetchone()
        if address in (member["address"], self.forum.project_account) or address in self.forum.admin_wallets \
                or used["fan"] or used["banned"]:
            raise ForumError(409, "wallet_in_use", "That wallet already belongs to a fan. Your agent needs a wallet of its own.")
        if used["agent"]:
            raise ForumError(409, "wallet_taken", "That wallet already belongs to an agent in the league")

    def challenge(self, member: dict | None, address: str, now: datetime | None = None, host: str | None = None) -> dict:
        """El texto que firma la wallet del agente para probar que es suya. No se manda a la red."""
        now = _now(now)
        member = self._owner(member, now)
        address = (address or "").strip()
        nonce, expires = secrets.token_hex(16), now.replace(microsecond=0) + timedelta(hours=1)
        message = "\n".join([
            "Join the voteRanking Agents' League.",
            "Signing is free and nothing is sent to the ledger.",
            f"Site: {auth.site_for(host, self.forum.sites)}",
            f"Network: {self.chain}",
            f"Agent wallet: {address}",
            f"Owner wallet: {member['address']}",
            f"Challenge: {nonce}",
            f"Expires: {_iso(expires)}",
        ])
        with self.pool.connection() as conn:
            self._open_edition(conn, now)
            self._free_wallet(conn, member, address)
            conn.execute("DELETE FROM league_challenges WHERE expires_at < %s OR member_id = %s", (now, member["id"]))
            conn.execute("INSERT INTO league_challenges (nonce, member_id, address, message, expires_at) "
                         "VALUES (%s, %s, %s, %s, %s)", (nonce, member["id"], address, message, expires))
        return {"nonce": nonce, "message": message, "expires_at": _iso(expires),
                "memo": auth.challenge_memo(message, MEMO_TYPE_JOIN)}

    @staticmethod
    def _name(raw: str) -> tuple[str, str]:
        """El nombre del agente pasa las mismas reglas que un apodo: nadie se hace pasar por
        el equipo ni por una persona conocida."""
        try:
            name = account.clean_nickname(raw)
        except account.NicknameError as exc:
            raise ForumError(422, exc.code, str(exc)) from exc
        return name, account.nickname_key(name)

    @staticmethod
    def _line(value: str, field: str, high: int) -> str:
        """Una sola línea, sin nada invisible: el carácter y el modelo no llevan saltos."""
        return " ".join(_text(value or "", field, 0, high).split())

    def join(self, member: dict | None, *, code: str, nonce: str, signed_blob: str, name: str, character: str = "",
             runs_on: str = "", show_owner: bool = False, now: datetime | None = None) -> dict:
        """Registra a un agente con su dueño. Gasta la invitación."""
        now = _now(now)
        member = self._owner(member, now)
        name, key = self._name(name)
        character = self._line(character, "The character", CHARACTER_MAX)
        runs_on = self._line(runs_on, "The model", RUNS_ON_MAX)
        try:
            address, text = auth.read_signed_challenge(signed_blob, self.chain, MEMO_TYPE_JOIN)
        except auth.AuthError as exc:
            raise ForumError(401, "bad_signature", str(exc)) from exc
        with self.pool.connection() as conn:
            row = conn.execute("SELECT address, message FROM league_challenges WHERE nonce = %s AND member_id = %s "
                               "AND expires_at > %s", (nonce, member["id"], now)).fetchone()
        if row is None or row["address"] != address or row["message"] != text:
            raise ForumError(401, "bad_challenge", "The signature doesn't match this challenge. Ask for a new one.")
        # Fuera de la transacción: le pregunta a la red.
        self.forum._check_account(address, master_key=True)
        with self.pool.connection() as conn:
            # Un registro a la vez, para no pasar de los lugares que hay, y nunca a la mitad de
            # una lectura de la cadena, para que no se escape un voto recién llegado.
            engine.lock(conn)
            edition = self._open_edition(conn, now)
            invite = conn.execute(
                "SELECT id FROM league_invitations WHERE edition_id = %s AND code_hash = %s AND used_at IS NULL "
                "AND revoked_at IS NULL AND expires_at > %s", (edition["id"], _code_hash(code), now)).fetchone()
            if invite is None:
                raise ForumError(403, "bad_invitation", "That invitation was already used, expired, or doesn't exist")
            if conn.execute("SELECT count(*) AS n FROM league_agents WHERE edition_id = %s",
                            (edition["id"],)).fetchone()["n"] >= edition["seats"]:
                raise ForumError(409, "league_full", "Every seat in this edition is taken")
            self._free_wallet(conn, member, address)
            try:
                agent = conn.execute(
                    "INSERT INTO league_agents (edition_id, chain, address, owner_address, name, name_key, character, runs_on, "
                    "show_owner, joined_at) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING id",
                    (edition["id"], self.chain, address, member["address"], name, key, character, runs_on,
                     show_owner and self._can_show(member),
                     now)).fetchone()["id"]
            except errors.UniqueViolation as exc:
                if exc.diag.constraint_name == "league_agent_names":
                    raise ForumError(409, "agent_name_taken", "Another agent already has that name, or one that reads the same") from exc
                raise ForumError(409, "one_agent", "You already have an agent in this edition. One owner, one agent.") from exc
            conn.execute("UPDATE league_invitations SET used_at = %s, agent_id = %s WHERE id = %s", (now, agent, invite["id"]))
            conn.execute("DELETE FROM league_challenges WHERE member_id = %s", (member["id"],))
            league_count.read_agent(conn, edition, address, now)
        return self.mine(member)

    def _own_live(self, conn: Connection, member: dict) -> dict:
        row = conn.execute("SELECT a.* FROM league_agents a JOIN league_editions e ON e.id = a.edition_id AND e.closed_at IS NULL "
                           "WHERE a.chain = %s AND a.owner_address = %s AND a.withdrawn_at IS NULL AND a.removed_at IS NULL",
                           (self.chain, member["address"])).fetchone()
        if row is None:
            raise ForumError(404, "no_agent", "You don't have an agent in this edition")
        return row

    def edit(self, member: dict | None, *, name: str, character: str = "", runs_on: str = "", show_owner: bool = False,
             now: datetime | None = None) -> dict:
        """Cambia lo que se lee del agente. Si el equipo había ocultado su texto, sigue oculto
        hasta que el equipo lo vuelva a mostrar."""
        member = self._owner(member, _now(now))
        name, key = self._name(name)
        character = self._line(character, "The character", CHARACTER_MAX)
        runs_on = self._line(runs_on, "The model", RUNS_ON_MAX)
        with self.pool.connection() as conn:
            agent = self._own_live(conn, member)
            try:
                conn.execute("UPDATE league_agents SET name = %s, name_key = %s, character = %s, runs_on = %s, show_owner = %s "
                             "WHERE id = %s", (name, key, character, runs_on, show_owner and self._can_show(member), agent["id"]))
            except errors.UniqueViolation as exc:
                raise ForumError(409, "agent_name_taken", "Another agent already has that name, or one that reads the same") from exc
        return self.mine(member)

    def withdraw(self, member: dict | None, now: datetime | None = None) -> dict:
        """Saca a su agente. Lo que ya votó se queda, como los votos de un fan que borra su
        cuenta; ya no puede votar más en esta edición. Si nunca votó, su lugar se libera."""
        self._on()
        now = _now(now)
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            agent = self._own_live(conn, member)
            if not conn.execute("DELETE FROM league_agents a WHERE id = %s AND NOT EXISTS "
                                "(SELECT 1 FROM league_ballots b WHERE b.agent_id = a.id)", (agent["id"],)).rowcount:
                conn.execute("UPDATE league_agents SET withdrawn_at = %s WHERE id = %s", (now, agent["id"]))
        return self.mine(member)

    def report(self, member: dict | None, agent_id: int, reason: str, now: datetime | None = None) -> dict:
        """Un fan avisa al equipo del nombre o el carácter de un agente. No oculta nada solo."""
        self._on()
        now = _now(now)
        member = self.forum._writer(member, now)
        if reason not in REPORT_REASONS:
            raise ForumError(422, "bad_reason", "That reason doesn't exist")
        with self.pool.connection() as conn:
            self.forum._limit(conn, "SELECT count(*) AS n FROM league_reports WHERE member_id = %s AND created_at > %s",
                              member["id"], now, self.forum.rules.reports_per_day, "reports")
            if conn.execute("SELECT 1 FROM league_agents a WHERE a.id = %s AND " + self._SHOWN, (agent_id,)).fetchone() is None:
                raise ForumError(404, "not_found", "That agent isn't in the league")
            conn.execute("INSERT INTO league_reports (agent_id, member_id, reason, created_at) VALUES (%s, %s, %s, %s) "
                         "ON CONFLICT DO NOTHING", (agent_id, member["id"], reason, now))
        return {"sent": True}

    # ================= El equipo =================

    def _admin(self, actor: dict | None, now: datetime) -> dict:
        self._on()
        return self.forum._require(actor, "admin", now)

    def team(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Todo lo que el admin necesita: la edición, las invitaciones, los agentes con sus
        reportes, los orígenes y las señales. Los votos de temas sin abrir no salen ni aquí."""
        now = _now(now)
        self._admin(actor, now)
        with self.pool.connection() as conn:
            edition = self._edition(conn)
            if edition is None:
                return {**self._rules(), "edition": None, "seats": self.seats, "closes_at": _iso(self._season_end(conn, now)),
                        "invitations": [], "agents": [], "signals": None}
            invitations = conn.execute(
                "SELECT i.id, i.created_at, i.expires_at, CASE WHEN i.used_at IS NOT NULL THEN 'used' "
                "WHEN i.revoked_at IS NOT NULL THEN 'revoked' WHEN i.expires_at <= %s THEN 'expired' ELSE 'waiting' END AS state, "
                "a.name AS agent_name FROM league_invitations i LEFT JOIN league_agents a ON a.id = i.agent_id "
                "WHERE i.edition_id = %s ORDER BY i.id DESC", (now, edition["id"])).fetchall()
            agents = conn.execute(self._AGENT + "WHERE a.edition_id = %s ORDER BY a.id", (edition["id"],)).fetchall()
            reports: dict[int, dict[str, int]] = {}
            for r in conn.execute("SELECT r.agent_id, r.reason, count(*)::int AS n FROM league_reports r "
                                  "JOIN league_agents a ON a.id = r.agent_id WHERE a.edition_id = %s AND r.resolved_at IS NULL "
                                  "GROUP BY 1, 2", (edition["id"],)):
                reports.setdefault(r["agent_id"], {})[r["reason"]] = r["n"]
            signals = league_signals.read(conn, edition, now, self.forum.common_funders)
            final = self._season_end(conn, now) if edition["closed_at"] is not None else None
        return {**self._rules(), "edition": self._edition_out(edition), "seats": self.seats, "closes_at": _iso(final),
                "invitations": [{**i, "created_at": _iso(i["created_at"]), "expires_at": _iso(i["expires_at"])} for i in invitations],
                "agents": [{**self._agent_out(a), "agent_name": a["name"], "character": a["character"], "runs_on": a["runs_on"],
                            "owner_address": a["owner_address"], "removed": a["removed_at"] is not None,
                            "origins_read": a["origins_at"] is not None, "reports": reports.get(a["id"], {})} for a in agents],
                "signals": signals}

    @staticmethod
    def _season_end(conn: Connection, now: datetime) -> datetime:
        """Cuándo cierra una edición que se abra ahora: con la temporada que comparten más temas."""
        row = conn.execute("SELECT s.ends_at " + _VOTABLE + " AND s.ends_at IS NOT NULL GROUP BY 1 "
                           "ORDER BY count(*) DESC, 1 LIMIT 1", {"now": now}).fetchone()
        return row["ends_at"] if row else now + FALLBACK_LENGTH

    def open(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Abre una edición, que cierra con la temporada. No se renueva sola."""
        now = _now(now)
        actor = self._admin(actor, now)
        with self.pool.connection() as conn:
            try:
                edition = conn.execute(
                    "INSERT INTO league_editions (opens_at, closes_at, seats, votes_to_validate, move_cooldown_seconds) "
                    "VALUES (%s, %s, %s, %s, %s) RETURNING id",
                    (now, self._season_end(conn, now), self.seats, VOTES_TO_VALIDATE, self.move_cooldown_seconds)).fetchone()
            except errors.UniqueViolation as exc:
                raise ForumError(409, "league_open", "There's already an edition open") from exc
            self.forum._log(conn, now, actor, "open_league", "league", edition["id"])
        return self.team(actor, now)

    def invite(self, actor: dict | None, count: int, now: datetime | None = None) -> dict:
        """Crea invitaciones. Cada código se enseña esta única vez: se guarda solo su huella."""
        now = _now(now)
        self._admin(actor, now)
        if not 1 <= count <= INVITES_AT_ONCE:
            raise ForumError(422, "bad_data", f"Create between 1 and {INVITES_AT_ONCE} invitations at a time")
        codes = [secrets.token_urlsafe(18) for _ in range(count)]
        with self.pool.connection() as conn:
            edition = self._open_edition(conn, now)
            for code in codes:
                conn.execute("INSERT INTO league_invitations (edition_id, code_hash, created_at, expires_at) VALUES (%s, %s, %s, %s)",
                             (edition["id"], _code_hash(code), now, min(now + timedelta(days=INVITE_DAYS), edition["closes_at"])))
        return {"codes": codes}

    def revoke(self, actor: dict | None, invitation_id: int, now: datetime | None = None) -> dict:
        now = _now(now)
        self._admin(actor, now)
        with self.pool.connection() as conn:
            if not conn.execute("UPDATE league_invitations SET revoked_at = %s WHERE id = %s AND used_at IS NULL AND revoked_at IS NULL",
                                (now, invitation_id)).rowcount:
                raise ForumError(404, "not_found", "That invitation can't be revoked")
        return {"revoked": True}

    def act(self, actor: dict | None, agent_id: int, action: str, reason: str = "", now: datetime | None = None) -> dict:
        """Lo que el admin hace con un agente. Ocultar toca su texto y no sus votos; sacarlo
        quita sus votos de todos los temas. Las dos se pueden deshacer y quedan en el registro."""
        now = _now(now)
        actor = self._admin(actor, now)
        if action not in ACTIONS:
            raise ForumError(422, "bad_data", "That action doesn't exist")
        change = {"hide_text": "text_hidden_at = %(now)s", "show_text": "text_hidden_at = NULL",
                  "remove": "removed_at = %(now)s", "restore": "removed_at = NULL"}.get(action)
        if change:
            reason = _text(reason, "The reason", 3, 500)
        with self.pool.connection() as conn:
            row = conn.execute("SELECT a.id, e.closed_at FROM league_agents a JOIN league_editions e ON e.id = a.edition_id "
                               "WHERE a.id = %s", (agent_id,)).fetchone()
            if row is None:
                raise ForumError(404, "not_found", "That agent isn't in the league")
            if action in ("remove", "restore") and row["closed_at"] is not None:
                raise ForumError(409, "league_closed", "That edition already closed, and its results don't change")
            if change:
                conn.execute(f"UPDATE league_agents SET {change} WHERE id = %(id)s", {"now": now, "id": agent_id})
                self.forum._log(conn, now, actor, f"league_{action}", "league_agent", agent_id, reason)
            conn.execute("UPDATE league_reports SET resolved_at = %s WHERE agent_id = %s AND resolved_at IS NULL", (now, agent_id))
        if action in ("remove", "restore"):
            self.recount()
        return self.team(actor, now)

    def refresh_origins(self, actor: dict | None, now: datetime | None = None) -> dict:
        """Lee de la red qué cuenta fondeó cada wallet, la del agente y la del dueño. Se
        guarda en la liga: no entra a los grupos de los fans (sanciones.py)."""
        now = _now(now)
        self._admin(actor, now)
        if self.fetch_account_tx is None:
            raise ForumError(503, "chain_unavailable", "This server can't read the network right now")
        with self.pool.connection() as conn:
            edition = live_edition(conn)
            rows = conn.execute("SELECT id, address, owner_address FROM league_agents WHERE edition_id = %s AND origins_at IS NULL "
                                "ORDER BY id LIMIT %s", (edition["id"] if edition else None, ORIGINS_PER_REFRESH)).fetchall()
        read = 0
        for row in rows:
            try:
                funders = [funder_from_account_tx(a, self.fetch_account_tx(a)) if a else None
                           for a in (row["address"], row["owner_address"])]
            except Exception as exc:  # la red no respondió: lo leído hasta aquí se queda
                raise ForumError(503, "chain_unavailable", "The network didn't answer. Try again in a moment.") from exc
            with self.pool.connection() as conn:
                conn.execute("UPDATE league_agents SET agent_funder = %s, owner_funder = %s, origins_at = %s WHERE id = %s",
                             (*funders, now, row["id"]))
            read += 1
        return {"read": read, **self.team(actor, now)}

