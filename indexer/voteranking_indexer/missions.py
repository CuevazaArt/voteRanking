"""Las misiones coleccionistas: 14 piezas que crecen con lo que hace el fan.

Puntos 9, 14, 15 y 37 de la revisión de la alpha (21 de diciembre de 2026),
con las decisiones del fundador: el avance se calcula fuera de la cadena, de
los votos y del foro; pagar solo acelera y toda pieza se completa sin pagar;
el Jury Room suma avance y nunca votos; al cerrar cada temporada queda un
sello; y lo ganado nunca se quita. docs/MISIONES.md lo explica.

Los números viven todos en `misiones.json`. Aquí está cómo se cuenta:

1. Cada pieza junta **pasos**: hechos con fecha que ya están en la base. No
   hay contadores que mantener, así que cambiar una regla recalcula todo.
1b. El único hecho que se guarda solo para una misión es qué votos suyos fue a
   leer el fan en el ledger (`fan_ledger_reads`, la pieza `read`).
2. Un paso que pasa del tope del día no se pierde: entra al día siguiente
   (`drip`). El tope frena a quien paga mucho de golpe sin castigar a quien
   vota en todo el primer día.
3. Una pieza se abre cuando la anterior de su rama llega a su tercera etapa.
   Lo que el fan hizo antes de abrirla ya cuenta.
3b. Cada pieza tiene su propio número de etapas, de 4 a 9, y la página no dice
   cuántas ni en qué se convierte (palabras del fundador, 22 de diciembre de
   2026: "debe ser secreto ... debe ser misterioso").
3c. Entre una etapa y la siguiente van 5 pasos o más en las piezas que pueden
   sumar uno con cada voto (palabras del fundador, 24 de diciembre de 2026:
   "por lo menos unos 5 votos"). docs/MISIONES.md, "El ritmo".
4. La única memoria de lo ganado son `fan_stages`, las etapas ya vistas, como piso, y
   `fan_seals`, los sellos ya vistos, por si la red de pruebas se reinicia.

Todo es privado: solo su dueño lo lee, con su sesión, así que no revela un
voto oculto (docs/VOTO_OCULTO.md).
"""

from __future__ import annotations

import json
import math
import random
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone
from importlib.resources import files
from typing import Iterable, NamedTuple

from psycopg import Connection
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from .forum import BANNED_SQL, Forum, ForumError
from .paradigma import SITE_GALAXY
from .store import _iso

RULES: dict = json.loads((files("voteranking_indexer") / "misiones.json").read_text(encoding="utf-8"))
# Cuántas etapas caben en una pieza. Cada una tiene las suyas, de 4 a 9: el
# largo de su lista `stages` (fan_stages no guarda más, migración 0030).
MAX_STAGES = 9
# Cuánto descansa la pregunta de la lectura cuando el fan falla: sin ese descanso,
# entre tres números se acierta tocando sin haber leído.
READING_REST = timedelta(minutes=RULES["reading_rest_minutes"])


class Step(NamedTuple):
    """Un hecho que hace crecer una pieza."""

    at: datetime
    weight: int = 1
    topic: int | None = None


class Credit(NamedTuple):
    """Un paso ya contado: cuándo entró y qué ranking lo dio."""

    at: datetime
    topic: int | None


def drip(steps: Iterable[Step], per_day: int, now: datetime) -> tuple[list[Credit], int]:
    """Reparte los pasos a lo más `per_day` por día (UTC). Devuelve los que ya
    entraron y cuántos esperan a los días siguientes."""
    credits: list[Credit] = []
    waiting = used = 0
    day: date | None = None
    today = now.astimezone(timezone.utc).date()
    for step in sorted(steps, key=lambda s: s.at):
        own = step.at.astimezone(timezone.utc).date()
        for _ in range(step.weight):
            if day is None or own > day:
                day, used = own, 0
            elif used >= per_day:
                day, used = day + timedelta(days=1), 0
            used += 1
            if day > today:
                waiting += 1
            else:
                at = step.at if day == own else datetime.combine(day, time(), timezone.utc)
                credits.append(Credit(at, step.topic))
    return credits, waiting


@dataclass
class _Votes:
    """Lo que dicen los votos de un fan, ya leído."""

    votes: list[dict] = field(default_factory=list)
    address: str = ""
    topics: dict[int, dict] = field(default_factory=dict)


class Missions:
    def __init__(self, pool: ConnectionPool, chain: str, rules: dict | None = None,
                 same_person: str = Forum._SAME_PERSON) -> None:
        self.pool = pool
        self.chain = chain
        self.rules = rules or RULES
        self.same_person = same_person

    # ---- Lo público: las reglas, sin nada de nadie ----

    def public_rules(self) -> dict:
        return {k: v for k, v in self.rules.items() if not k.startswith("_")}

    # ---- La estantería de un fan ----

    def shelf(self, member: dict | None, now: datetime | None = None) -> dict:
        """La estantería de quien abrió la sesión."""
        Forum._require(member)
        address = member["address"]
        now = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
        with self.pool.connection() as conn:
            member_id = conn.execute("SELECT id FROM forum_members WHERE chain = %s AND address = %s",
                                     (self.chain, address)).fetchone()["id"]
            if conn.execute("SELECT " + BANNED_SQL.format(c="%(c)s", a="%(a)s") + " AS banned",
                            {"c": self.chain, "a": address}).fetchone()["banned"]:
                # Expulsada por fingir ser muchos: sus votos no cuentan y sus misiones tampoco.
                return {**self._out(conn, {}, {}, now), "stamps": [], "seasons": [], "banned": True}
            found = self._read_votes(conn, address, now)
            steps = self._steps(conn, member_id, found, now)
            floor = self._floor(conn, member_id)
            pieces = self._grow(steps, floor, now)
            self._remember(conn, member_id, pieces, floor)
            stamps, seasons = self._keep(conn, member_id, self._stamps(found), self._seasons(found, steps, floor, now))
            out = self._out(conn, pieces, found.topics, now)
            self._load_topics(conn, found.topics, stamps)
            return {**out, "banned": False, "seasons": sorted(seasons.values(), key=lambda s: s["ends_at"], reverse=True),
                    "stamps": sorted(({**found.topics[r], **s} for r, s in stamps.items() if r in found.topics),
                                     key=lambda s: s["last_vote"], reverse=True)}

    # ---- Lo que se guarda de los sellos ----

    @staticmethod
    def _keep(conn: Connection, member_id: int, stamps: dict[int, dict],
              seasons: dict[str, dict]) -> tuple[dict[int, dict], dict[str, dict]]:
        """Los sellos de hoy más los que ya se vieron. Si la red de pruebas se
        reinicia, sus votos se borran (Store.forget_chain) y el sello se queda.
        Manda el de hoy, salvo el de una temporada cerrada que ahora diga menos."""
        kept: dict[str, dict[str, dict]] = {"topic": {}, "season": {}}
        for r in conn.execute("SELECT kind, key, data FROM fan_seals WHERE member_id = %s", (member_id,)).fetchall():
            kept[r["kind"]][r["key"]] = r["data"]
        topic = {**kept["topic"], **{str(k): s for k, s in stamps.items()}}
        season = dict(kept["season"])
        for key, seal in seasons.items():
            if key not in season or seal["votes"] >= season[key]["votes"]:
                season[key] = seal
        new = [(member_id, kind, key, Jsonb(data)) for kind, all_ in (("topic", topic), ("season", season))
               for key, data in all_.items() if kept[kind].get(key) != data]
        if new:
            with conn.cursor() as cur:
                cur.executemany("INSERT INTO fan_seals (member_id, kind, key, data) VALUES (%s, %s, %s, %s) "
                                "ON CONFLICT (member_id, kind, key) DO UPDATE SET data = excluded.data", new)
        return {int(k): s for k, s in topic.items()}, season

    # ---- Leer ----

    def _read_votes(self, conn: Connection, address: str, now: datetime) -> _Votes:
        """Cada voto que contó, con lo que pasó alrededor: si su candidato tenía
        menos votos que nadie, y si después subió de lugar."""
        rows = conn.execute(
            "SELECT v.cast_at, v.kind, v.season_id, v.candidate_id, v.topic_id, "
            "       v.replaced_at IS NULL OR v.replaced_at > %(now)s AS in_force, "
            "       s.number AS season, s.starts_at, s.ends_at, "
            "       c.id AS galaxy_id, r.slug::text AS topic, r.title, c.slug::text AS galaxy, "
            "       c.name AS galaxy_name, n.slug::text AS candidate, n.name AS candidate_name, "
            # El tema: el ranking general, o él mismo si tiene dimensiones.
            "       CASE WHEN (r.main_topic_id IS NOT NULL AND r.dimension_id IS NOT NULL) OR EXISTS "
            "            (SELECT 1 FROM topics d WHERE d.main_topic_id = r.id AND d.dimension_id IS NOT NULL) THEN true ELSE false END AS bridge, "
            "       COALESCE(low.fewest, false) AS fewest, climb.at AS climbed_at "
            "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
            "JOIN seasons s ON s.id = v.season_id JOIN topics r ON r.id = v.topic_id "
            "JOIN topic_galaxies c ON c.topic_id = r.id "
            "JOIN topic_candidates rc ON rc.id = v.candidate_id JOIN nodes n ON n.id = rc.node_id "
            # La historia de su candidato: el renglón que dejó este voto y el anterior. Un voto
            # pagado no mueve a nadie y no deja renglón (migración 0120): vale su hora.
            "LEFT JOIN LATERAL (SELECT ph.id, ph.at FROM position_history ph "
            "   WHERE ph.season_id = v.season_id AND ph.candidate_id = v.candidate_id "
            "   AND ph.chain = v.chain AND ph.tx_hash = v.tx_hash "
            "   UNION ALL SELECT 9223372036854775807, v.cast_at WHERE v.kind = 'paid' LIMIT 1) own ON true "
            "LEFT JOIN LATERAL (SELECT ph.position, ph.votes FROM position_history ph "
            "   WHERE ph.season_id = v.season_id AND ph.candidate_id = v.candidate_id "
            "   AND (ph.at, ph.id) < (own.at, own.id) ORDER BY ph.at DESC, ph.id DESC LIMIT 1) before ON true "
            # Antes del voto nadie tenía menos, y alguien tenía más.
            "LEFT JOIN LATERAL (SELECT min(o.votes) = before.votes AND max(o.votes) > before.votes AS fewest "
            "   FROM topic_candidates x JOIN LATERAL (SELECT ph.votes FROM position_history ph "
            "      WHERE ph.season_id = v.season_id AND ph.candidate_id = x.id "
            "      AND (ph.at, ph.id) < (own.at, own.id) ORDER BY ph.at DESC, ph.id DESC LIMIT 1) o ON true "
            "   WHERE x.topic_id = v.topic_id AND (x.retired_at IS NULL OR x.retired_at > v.cast_at)) low ON true "
            # La primera vez que quedó más arriba, mientras el voto seguía con él.
            "LEFT JOIN LATERAL (SELECT ph.at FROM position_history ph "
            "   WHERE ph.season_id = v.season_id AND ph.candidate_id = v.candidate_id "
            "   AND (ph.at, ph.id) >= (own.at, own.id) AND ph.position < before.position AND ph.at <= %(now)s "
            "   AND ph.at < COALESCE(v.replaced_at, 'infinity') ORDER BY ph.at, ph.id LIMIT 1) climb ON true "
            "WHERE w.chain = %(chain)s AND w.address = %(address)s AND v.accepted AND v.cast_at <= %(now)s "
            "ORDER BY v.cast_at, v.tx_hash",
            {"chain": self.chain, "address": address, "now": now},
        ).fetchall()
        found = _Votes(votes=rows, address=address)
        for v in rows:
            found.topics[v["topic_id"]] = {
                "galaxy": v["galaxy"], "galaxy_name": v["galaxy_name"],
                "topic": v["topic"], "title": v["title"]}
        return found

    # ---- Los pasos de cada pieza ----

    def _steps(self, conn: Connection, member_id: int, found: _Votes, now: datetime) -> dict[str, list[Step]]:
        votes = found.votes
        posts = self._posts(conn, member_id, now)
        activity = [v["cast_at"] for v in votes] + [p["created_at"] for p in posts]
        steps = {
            "evolve": self._votes_given(votes),
            "arrive": _first(votes, lambda v: v["topic_id"]),
            "complete": self._galaxies_done(conn, votes),
            # El Gran Ranking no abre nada: su comunidad es la del sitio, no una galaxia.
            "open": _first([v for v in votes if v["galaxy"] != SITE_GALAXY], lambda v: v["galaxy_id"]),
            "climb": self._with_boost((v["climbed_at"], v) for v in votes if v["climbed_at"]),
            "repair": self._with_boost((v["cast_at"], v) for v in votes if v["fewest"]),
            "build": _first([v for v in votes if v["bridge"]], lambda v: v["topic_id"]),
            "distill": self._supported(conn, member_id, posts, now),
            "help": self._helped(conn, member_id, now),
            "design": self._approved(conn, member_id, now),
            "fill": _days(activity, lambda t: t.isocalendar()[:2]),
            "cook": self._party_days(conn, activity),
            "read": self._read_on_the_ledger(conn, member_id, found.address, now),
        }
        self._name_topics(conn, found, steps)
        return steps

    def _weight(self, vote: dict) -> int:
        return self.rules["steps_per_boost" if vote["kind"] == "paid" else "steps_per_vote"]

    def _votes_given(self, votes: list[dict]) -> list[Step]:
        """Cada voto. Mover el propio no es otro voto: cuenta una vez por temporada."""
        steps, own = [], set()
        for v in votes:
            if v["kind"] == "free":
                if v["season_id"] in own:
                    continue
                own.add(v["season_id"])
            steps.append(Step(v["cast_at"], self._weight(v), v["topic_id"]))
        return steps

    def _with_boost(self, events: Iterable[tuple[datetime, dict]]) -> list[Step]:
        """Una vez por candidato y temporada. Si además lo empujó, vale lo de un empujón."""
        steps, best = [], {}
        for at, v in sorted(events, key=lambda e: e[0]):
            key = (v["season_id"], v["candidate_id"])
            extra = self._weight(v) - best.get(key, 0)
            if extra > 0:
                best[key] = self._weight(v)
                steps.append(Step(at, extra, v["topic_id"]))
        return steps

    def _galaxies_done(self, conn: Connection, votes: list[dict]) -> list[Step]:
        """Comunidades donde el fan ya votó en todo lo que se votaba en ese
        momento. Un ranking que se abra después no la descompleta."""
        ids = list({v["galaxy_id"] for v in votes})
        windows = conn.execute(
            "SELECT r.id, g.id AS galaxy_id, r.archived_at, s.starts_at, s.ends_at, "
            "       (SELECT min(rc.joined_at) FROM topic_candidates rc WHERE rc.topic_id = r.id) AS born "
            "FROM topics r JOIN topic_galaxies g ON g.topic_id = r.id JOIN seasons s ON s.topic_id = r.id WHERE g.id = ANY(%s) "
            # Los que agrupan a otros no reciben votos.
            "AND NOT EXISTS (SELECT 1 FROM topics h WHERE h.main_topic_id = r.id AND h.region_id IS NOT NULL)",
            (ids,),
        ).fetchall() if ids else []
        voted: dict[int, set[int]] = {}
        done: set[int] = set()
        steps = []
        for v in votes:
            galaxy, at = v["galaxy_id"], v["cast_at"]
            mine = voted.setdefault(galaxy, set())
            mine.add(v["topic_id"])
            if galaxy in done:
                continue
            on = {w["id"] for w in windows
                  if w["galaxy_id"] == galaxy and w["starts_at"] <= at
                  and (w["ends_at"] is None or at < w["ends_at"])
                  and (w["archived_at"] is None or w["archived_at"] > at)
                  and w["born"] is not None and w["born"] <= at}
            # Una comunidad de un solo ranking no es una colección.
            if len(on) > 1 and on <= mine:
                done.add(galaxy)
                steps.append(Step(at, 1, v["topic_id"]))
        return steps

    # ---- La prueba de lectura (docs/MISIONES.md) ----

    def _ledger_votes(self, conn: Connection, member_id: int, address: str) -> list[dict]:
        """Cada pago de un voto suyo que contó, con el número de ledger que lo selló
        y cuándo lo leyó. Mover el voto propio no es otro voto: sus pagos de una
        temporada comparten la primera lectura. Cada Empujón es un voto aparte."""
        return conn.execute(
            "SELECT v.tx_hash, v.topic_id, v.replaced_at IS NULL AS in_force, cv.block, s.number AS season, "
            "       t.slug::text AS topic, n.slug::text AS candidate, x.vote, min(r.read_at) OVER same AS read_at, "
            "       row_number() OVER (same ORDER BY v.cast_at, v.tx_hash) = 1 AS first "
            "FROM votes v JOIN wallets w ON w.id = v.wallet_id "
            "CROSS JOIN LATERAL (SELECT v.season_id || ':' || CASE v.kind WHEN 'free' THEN '' ELSE v.tx_hash END AS vote) x "
            "JOIN chain_votes cv ON cv.chain = v.chain AND cv.tx_hash = v.tx_hash "
            "JOIN seasons s ON s.id = v.season_id JOIN topics t ON t.id = v.topic_id "
            "JOIN topic_candidates tc ON tc.id = v.candidate_id JOIN nodes n ON n.id = tc.node_id "
            "LEFT JOIN fan_ledger_reads r ON r.member_id = %(me)s AND r.chain = v.chain AND r.tx_hash = v.tx_hash "
            "WHERE w.chain = %(chain)s AND w.address = %(address)s AND v.accepted "
            "WINDOW same AS (PARTITION BY x.vote) ORDER BY v.cast_at, v.tx_hash",
            {"me": member_id, "chain": self.chain, "address": address},
        ).fetchall()

    def _read_on_the_ledger(self, conn: Connection, member_id: int, address: str, now: datetime) -> list[Step]:
        """Un paso por cada voto suyo que leyó en el ledger. Uno solo, aunque lo lea otra vez."""
        return [Step(v["read_at"], 1, v["topic_id"]) for v in self._ledger_votes(conn, member_id, address)
                if v["first"] and v["read_at"] is not None and v["read_at"] <= now]

    def mark_reads(self, member: dict | None, topics: list[dict]) -> None:
        """Le agrega a cada candidato de "Mis votos" qué voto suyo le falta leer
        (`unread_tx`) y cuándo leyó el último (`read_at`)."""
        Forum._require(member)
        with self.pool.connection() as conn:
            votes = self._ledger_votes(conn, member["id"], member["address"])
        mine: dict[tuple, list[dict]] = {}
        for v in votes:
            if v["in_force"]:
                mine.setdefault((v["topic"], v["season"], v["candidate"]), []).append(v)
        for t in topics:
            for entry in t["status"]["by_candidate"]:
                here = mine.get((t["topic"], t["season"], entry["candidate"]), [])
                entry["unread_tx"] = next((v["tx_hash"] for v in reversed(here) if v["read_at"] is None), None)
                entry["read_at"] = _iso(max((v["read_at"] for v in here if v["read_at"]), default=None))

    def ledger_choices(self, member: dict | None, tx_hash: str, now: datetime | None = None) -> dict:
        """Los números de ledger entre los que elige el fan el de un voto suyo, o
        cuántos segundos le faltan a la pregunta para volver a abrirse."""
        Forum._require(member)
        now = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
        with self.pool.connection() as conn:
            vote = self._own_vote(conn, member, tx_hash)
            missed = self._last_miss(conn, member["id"])
        wait = _rest_left(missed, now)
        return {"choices": [] if wait else ledger_choices(vote["block"], f"{member['id']}:{vote['tx_hash']}:{missed}"),
                "wait": wait}

    def read_vote(self, member: dict | None, tx_hash: str, ledger: int, now: datetime | None = None) -> dict:
        """El fan elige el número de ledger de un voto suyo. Si es el que selló ese
        pago, queda leído. Si no, no pierde nada, pero la pregunta descansa un rato,
        para todos sus votos: así no conviene tocar al azar."""
        Forum._require(member)
        now = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
        with self.pool.connection() as conn:
            self._own_vote(conn, member, tx_hash)
        before = self._piece(member, "read", now)
        with self.pool.connection() as conn:
            # De una en una por fan: tres respuestas a la vez no son tres intentos.
            conn.execute("SELECT 1 FROM forum_members WHERE id = %s FOR NO KEY UPDATE", (member["id"],))
            vote = self._own_vote(conn, member, tx_hash)
            read, right = vote["read_at"], ledger == vote["block"]
            if read is None:
                wait = _rest_left(self._last_miss(conn, member["id"]), now)
                if wait:
                    # Ni siquiera se mira qué eligió: `match` va vacío.
                    return {"match": None, "wait": wait}
                if right:
                    conn.execute("INSERT INTO fan_ledger_reads (member_id, chain, tx_hash, read_at) VALUES (%s, %s, %s, %s)",
                                 (member["id"], self.chain, vote["tx_hash"], now))
                else:
                    conn.execute("INSERT INTO fan_ledger_misses (member_id, missed_at) VALUES (%s, %s) "
                                 "ON CONFLICT (member_id) DO UPDATE SET missed_at = EXCLUDED.missed_at", (member["id"], now))
                    return {"match": False, "wait": _rest_left(now, now)}
            elif not right:
                return {"match": False, "wait": 0}
        after = self._piece(member, "read", now)
        return {"match": True, "read_at": _iso(read or now), "again": read is not None,
                "grew": after["stage"] > before["stage"], "stage": after["stage"], "waiting": after["waiting"]}

    def _own_vote(self, conn: Connection, member: dict, tx_hash: str) -> dict:
        vote = next((v for v in self._ledger_votes(conn, member["id"], member["address"])
                     if v["tx_hash"].upper() == tx_hash.upper()), None)
        if vote is None:
            raise ForumError(404, "not_found", "That vote isn't one of yours")
        return vote

    @staticmethod
    def _last_miss(conn: Connection, member_id: int) -> datetime | None:
        row = conn.execute("SELECT missed_at FROM fan_ledger_misses WHERE member_id = %s", (member_id,)).fetchone()
        return row["missed_at"].astimezone(timezone.utc) if row else None

    def _piece(self, member: dict, piece: str, now: datetime) -> dict:
        return next(p for p in self.shelf(member, now)["pieces"] if p["piece"] == piece)

    # Lo que se ve de un mensaje: ni oculto, ni borrado, ni plegado, ni en espera.
    _VISIBLE = (
        "p.hidden_at IS NULL AND p.deleted_at IS NULL AND p.removed_at IS NULL "
        "AND p.folded_at IS NULL AND p.pending_at IS NULL AND t.hidden_at IS NULL"
    )

    # A qué mensaje contesta uno. Contestar el que abre la conversación se guarda
    # sin `reply_to` (Forum._answers): también es responderle a quien la abrió.
    _ANSWERED = (
        "COALESCE(p.reply_to, CASE WHEN t.kind <> 'comments' "
        "THEN (SELECT min(f.id) FROM forum_posts f WHERE f.thread_id = t.id) END)"
    )

    def _posts(self, conn: Connection, member_id: int, now: datetime) -> list[dict]:
        return conn.execute(
            "SELECT p.id, p.created_at, t.topic_id FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
            f"WHERE p.author_id = %s AND p.created_at <= %s AND {self._VISIBLE} ORDER BY p.id",
            (member_id, now),
        ).fetchall()

    def _first_strike(self, conn: Connection, member_id: int) -> datetime | None:
        """Desde su primera falta confirmada, el foro ya no le suma pasos."""
        return conn.execute("SELECT min(at) AS at FROM forum_strikes WHERE member_id = %s",
                            (member_id,)).fetchone()["at"]

    def _settled(self, conn: Connection, member_id: int, now: datetime, steps: Iterable[Step]) -> list[Step]:
        strike = self._first_strike(conn, member_id)
        return [s for s in steps if s.at <= now and (strike is None or s.at < strike)]

    @property
    def _wait(self) -> timedelta:
        return timedelta(hours=self.rules["post_wait_hours"])

    def _supported(self, conn: Connection, member_id: int, posts: list[dict], now: datetime) -> list[Step]:
        """Mensajes que siguen a la vista y que apoyaron varias personas
        distintas con voto contado. Una persona cuenta una vez, aunque tenga
        varias wallets del mismo origen."""
        if not posts:
            return []
        need = self.rules["post_supporters"]
        rows = conn.execute(
            "SELECT f.post_id, f.at FROM ("
            "  SELECT fx.post_id, min(fx.created_at) AS at, "
            "         row_number() OVER (PARTITION BY fx.post_id ORDER BY min(fx.created_at)) AS n "
            "  FROM forum_reactions fx JOIN forum_members rm ON rm.id = fx.member_id "
            "  WHERE fx.post_id = ANY(%(posts)s) AND fx.member_id <> %(me)s AND fx.created_at <= %(now)s "
            "  AND EXISTS (SELECT 1 FROM wallets w JOIN votes v ON v.wallet_id = w.id AND v.accepted "
            "              WHERE w.chain = rm.chain AND w.address = rm.address) "
            "  AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address") +
            "  GROUP BY fx.post_id, " + self.same_person +
            ") f WHERE f.n = %(need)s",
            {"posts": [p["id"] for p in posts], "me": member_id, "now": now, "need": need},
        ).fetchall()
        reached = {r["post_id"]: r["at"] for r in rows}
        return self._settled(conn, member_id, now, (
            Step(max(p["created_at"] + self._wait, reached[p["id"]]), 1, p["topic_id"])
            for p in posts if p["id"] in reached))

    def _helped(self, conn: Connection, member_id: int, now: datetime) -> list[Step]:
        """Personas recién llegadas a quienes el fan les respondió. Cada una, una vez."""
        rows = conn.execute(
            "SELECT DISTINCT ON (o.author_id) p.created_at, t.topic_id "
            "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
            f"JOIN forum_posts o ON o.id = {self._ANSWERED} JOIN forum_members a ON a.id = o.author_id "
            "WHERE p.author_id = %(me)s AND o.author_id <> %(me)s "
            f"AND {self._VISIBLE} AND p.created_at <= %(now)s "
            "AND a.created_at > p.created_at - make_interval(days => %(days)s) "
            "ORDER BY o.author_id, p.id",
            {"me": member_id, "now": now, "days": self.rules["newcomer_days"]},
        ).fetchall()
        return self._settled(conn, member_id, now, (
            Step(r["created_at"] + self._wait, 1, r["topic_id"]) for r in rows))

    def _approved(self, conn: Connection, member_id: int, now: datetime) -> list[Step]:
        """Candidatos que postuló y entraron a la lista."""
        rows = conn.execute(
            "SELECT COALESCE(n.decided_at, n.created_at) AS at, rr.topic_id FROM proposals n "
            "JOIN topic_rounds rr ON rr.id = n.round_id WHERE n.proposed_by = %s AND n.status = 'approved'",
            (member_id,),
        ).fetchall()
        return self._settled(conn, member_id, now, (Step(r["at"], 1, r["topic_id"]) for r in rows))

    def _parties(self, conn: Connection) -> list[tuple[datetime, datetime]]:
        """Las fiestas: los primeros y los últimos días de cada temporada."""
        days = timedelta(days=self.rules["party_days"])
        out = []
        for s in conn.execute("SELECT DISTINCT starts_at, ends_at FROM seasons").fetchall():
            out.append((s["starts_at"], s["starts_at"] + days))
            if s["ends_at"] is not None:
                out.append((max(s["starts_at"], s["ends_at"] - days), s["ends_at"]))
        return sorted(out)

    def _party_days(self, conn: Connection, activity: list[datetime]) -> list[Step]:
        parties = self._parties(conn) if activity else []
        return _days([t for t in activity if any(a <= t < b for a, b in parties)], lambda t: t.date())

    def _name_topics(self, conn: Connection, found: _Votes, steps: dict[str, list[Step]]) -> None:
        """Los rankings del foro donde el fan no ha votado también se nombran."""
        missing = {s.topic for some in steps.values() for s in some if s.topic} - set(found.topics)
        self._load_topics(conn, found.topics, missing)

    @staticmethod
    def _load_topics(conn: Connection, into: dict[int, dict], ids: Iterable[int]) -> None:
        ids = [i for i in ids if i not in into]
        if not ids:
            return
        for r in conn.execute(
            "SELECT r.id, c.slug::text AS galaxy, c.name AS galaxy_name, r.slug::text AS topic, r.title "
            "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id WHERE r.id = ANY(%s)", (ids,),
        ).fetchall():
            into[r.pop("id")] = r

    # ---- De pasos a etapas ----

    def _grow(self, steps: dict[str, list[Step]], floor: dict[str, dict[int, dict]], now: datetime) -> dict[str, dict]:
        """La etapa de cada pieza en `now`, siguiendo el árbol desde la raíz."""
        out: dict[str, dict] = {}
        opens = self.rules["opens_at_stage"]
        for piece in self.rules["pieces"]:
            pid, parent = piece["id"], piece["after"]
            credits, waiting = drip((s for s in steps.get(pid, []) if s.at <= now), self.rules["steps_per_day"], now)
            # Una etapa guardada que la pieza ya no tiene (se acortó su lista) no cuenta.
            kept = {n: r for n, r in floor.get(pid, {}).items() if r["at"] <= now and n <= len(piece["stages"])}
            if parent is None:
                opened: datetime | None = datetime.min.replace(tzinfo=timezone.utc)
            else:
                # La raíz abre todas las ramas con el primer voto; las demás, al llegar a su tercera etapa.
                root = out[parent]["branch"] == "root"
                opened = out[parent]["reached"].get(1 if root else opens, {}).get("at")
                if kept and opened is None:
                    opened = min(r["at"] for r in kept.values())
            reached: dict[int, dict] = {}
            if not piece.get("soon") and opened is not None:
                for n, need in enumerate(piece["stages"], start=1):
                    if len(credits) >= need:
                        c = credits[need - 1]
                        reached[n] = {"at": max(c.at, opened), "topic": c.topic}
                for n, r in kept.items():
                    # Lo ya visto manda: ni se quita ni cambia de fecha.
                    reached[n] = r
                top = max(reached, default=0)
                for n in range(1, top):  # una etapa guardada incluye las de abajo
                    reached.setdefault(n, reached[top])
            stage = max(reached, default=0)
            total = max(len(credits), piece["stages"][stage - 1] if stage else 0)
            out[pid] = {"piece": pid, "branch": piece["branch"], "after": parent, "waiting": waiting, "steps": total,
                        "state": "soon" if piece.get("soon") else "open" if opened is not None else "locked",
                        "stage": stage, "reached": dict(sorted(reached.items()))}
        return out

    def _floor(self, conn: Connection, member_id: int) -> dict[str, dict[int, dict]]:
        out: dict[str, dict[int, dict]] = {}
        for r in conn.execute("SELECT piece, stage, reached_at, topic_id FROM fan_stages WHERE member_id = %s",
                              (member_id,)).fetchall():
            out.setdefault(r["piece"], {})[r["stage"]] = {"at": r["reached_at"], "topic": r["topic_id"]}
        return out

    def _remember(self, conn: Connection, member_id: int, pieces: dict[str, dict],
                  floor: dict[str, dict[int, dict]]) -> None:
        new = [(member_id, p["piece"], n, r["at"], r["topic"]) for p in pieces.values()
               for n, r in p["reached"].items() if n not in floor.get(p["piece"], {})]
        if new:
            with conn.cursor() as cur:
                cur.executemany("INSERT INTO fan_stages (member_id, piece, stage, reached_at, topic_id) "
                                "VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING", new)

    # ---- Los sellos ----

    @staticmethod
    def _stamps(found: _Votes) -> dict[int, dict]:
        """Un sello por ranking donde votó, con su favorito de la última vez."""
        out: dict[int, dict] = {}
        for v in found.votes:
            if v["kind"] != "free":
                continue  # Un Boost no es un voto ni cambia de favorito.
            stamp = out.setdefault(v["topic_id"], {"first_vote": _iso(v["cast_at"]), "votes": 0})
            if v["in_force"]:
                stamp["votes"] += 1
                stamp.update(candidate=v["candidate"], name=v["candidate_name"], season=v["season"],
                             last_vote=_iso(v["cast_at"]))
        return out

    def _seasons(self, found: _Votes, steps: dict[str, list[Step]], floor: dict[str, dict[int, dict]],
                 now: datetime) -> dict[str, dict]:
        """Un sello por temporada cerrada donde votó, con la estantería como
        quedó ese día. Se agrupan por fecha de cierre, no por número: un ranking
        nuevo va en su temporada 1 cuando los demás van en la 3."""
        closed: dict[datetime, list[dict]] = {}
        for v in found.votes:
            if v["kind"] == "free" and v["ends_at"] is not None and v["ends_at"] <= now and v["in_force"]:
                closed.setdefault(v["ends_at"], []).append(v)
        out = {}
        for ends_at, votes in closed.items():
            numbers = [v["season"] for v in votes]
            pieces = self._grow(steps, floor, ends_at - timedelta(microseconds=1))
            out[_iso(ends_at)] = {
                "season": max(set(numbers), key=lambda n: (numbers.count(n), n)),
                "closed": ends_at.astimezone(timezone.utc).date().isoformat(), "ends_at": _iso(ends_at),
                "topics": len({v["topic_id"] for v in votes}), "votes": len(votes),
                "shelf": {p["piece"]: p["stage"] for p in pieces.values()},
            }
        return out

    # ---- Lo que sale ----

    def _out(self, conn: Connection, pieces: dict[str, dict], topics: dict[int, dict], now: datetime) -> dict:
        self._load_topics(conn, topics, {r["topic"] for p in pieces.values()
                                         for r in p["reached"].values() if r["topic"]})
        out = []
        for rule in self.rules["pieces"]:
            p = pieces.get(rule["id"])
            if p is None:
                out.append({"piece": rule["id"], "branch": rule["branch"], "after": rule["after"], "steps": 0,
                            "waiting": 0, "stage": 0, "next": None, "reached": [],
                            "state": "soon" if rule.get("soon") else "locked"})
                continue
            following = rule["stages"][p["stage"]] if p["stage"] < len(rule["stages"]) else None
            out.append({
                **p,
                "next": None if following is None or p["state"] != "open" else
                {"stage": p["stage"] + 1, "at": following, "missing": max(0, following - p["steps"])},
                "reached": [{"stage": n, "at": _iso(r["at"]), "topic": topics.get(r["topic"])}
                            for n, r in p["reached"].items()],
            })
        party = next(((a, b) for a, b in self._parties(conn) if b > now), None)
        # El próximo cierre: el que comparten más rankings abiertos.
        closing = conn.execute(
            "SELECT s.ends_at FROM seasons s JOIN topics r ON r.id = s.topic_id WHERE s.starts_at <= %(now)s "
            "AND s.ends_at > %(now)s AND (r.archived_at IS NULL OR r.archived_at > %(now)s) "
            "GROUP BY s.ends_at ORDER BY count(*) DESC, s.ends_at LIMIT 1", {"now": now}).fetchone()
        return {"pieces": out, "season_ends_at": _iso(closing["ends_at"]) if closing else None,
                "party": party and {"starts_at": _iso(party[0]), "ends_at": _iso(party[1]), "on": party[0] <= now}}


def _rest_left(missed: datetime | None, now: datetime) -> int:
    """Los segundos que le faltan a la pregunta para volver a abrirse; 0, ya está abierta."""
    return 0 if missed is None else max(0, math.ceil((missed + READING_REST - now).total_seconds()))


def ledger_choices(block: int, seed: str) -> list[int]:
    """El número de ledger de un voto entre otros dos, de menor a mayor.

    Nada en los números dice cuál es: el lugar del verdadero sale al azar, y las
    distancias entre ellos también. Son los mismos cada vez que se pregunta (con
    otros nuevos, el que se repite sería el bueno) y cambian después de un fallo.
    Sus últimas cuatro cifras nunca coinciden, para reconocerlo de memoria."""
    rng = random.Random(seed)
    first, second = rng.randrange(300, 4900), rng.randrange(300, 4900)
    # Al nacer una red no caben números antes del verdadero.
    start = rng.choice([s for s in (block, block - first, block - first - second) if s > 0])
    return [start, start + first, start + first + second]


def _first(votes: list[dict], key) -> list[Step]:
    """Un paso por cada cosa distinta, la primera vez."""
    seen, steps = set(), []
    for v in votes:
        if key(v) not in seen:
            seen.add(key(v))
            steps.append(Step(v["cast_at"], 1, v["topic_id"]))
    return steps


def _days(times: list[datetime], key) -> list[Step]:
    """Un paso por cada día o semana distintos."""
    first: dict = {}
    for t in sorted(t.astimezone(timezone.utc) for t in times):
        first.setdefault(key(t), t)
    return [Step(t) for t in first.values()]
