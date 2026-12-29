"""El ranking de fans: el lugar que se gana cada fan (docs/RANKING_DE_FANS.md).

Punto 5 de la revisión de la alpha. Lo decidido por el fundador el 21 de
diciembre de 2026: opcional para cada fan, no cuenta el dinero y no da más
peso al voto. Las tres medidas y sus números son de partida:

- **Visionario:** le dio su voto a alguien antes de que llegaran los demás, y
  después subió.
- **Constante:** semanas distintas en las que volvió. Desde el 28 de diciembre de 2026
  es la misma regla que en las misiones (`follows.active`): un voto propio, un
  "Sigo con…" o un mensaje a la vista.
- **Buen jurado:** mensajes que otros apoyaron y recién llegados a quienes ayudó.

Cómo se cuida lo decidido:

1. **Sin dinero.** Un voto pagado no entra en ninguna cuenta, ni el propio ni
   el de los demás: el lugar de cada candidato se vuelve a contar aquí solo con
   el voto propio de cada persona. Pagar no mueve nada de esta tabla.
2. **Sin peso.** Nada de aquí se guarda ni lo lee el conteo de votos.
3. **Solo quien quiso.** `forum_members.fan_ranking_at`, vacío de origen.
   Ocultar los votos lo vacía, y la base no deja que las dos cosas convivan.
4. **Una persona, una vez.** Las wallets del mismo origen cuentan como una, y
   nadie se da puntos a sí mismo con otra wallet.
5. **El toque no se enseña.** De "Sigo con…" solo sale una semana más en la suma:
   la tabla nunca dice en qué tema fue (docs/SEGUIR_UN_TEMA.md).

Todo se calcula al preguntar, de lo que ya está en la base.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Iterable, Literal

from psycopg import Connection

from .follows import active, followed, week_of
from .forum import BANNED_SQL, Forum, ForumError, _now, same_person_sql
from .missions import RULES as MISSION_RULES, Missions
from .store import _iso

MEASURES = ("visionary", "steady", "juror")
By = Literal["overall", "visionary", "steady", "juror"]
Period = Literal["season", "all"]


@dataclass(frozen=True)
class FanRules:
    """PROVISIONAL: números de partida, sin medir. Cada cosa vale un punto."""

    # Cuántas personas más deben llegar después para que haber llegado antes cuente.
    followers: int = 3
    # Puntos de buen jurado que caben en un día (UTC).
    juror_per_day: int = 3
    # Lo mismo que piden las misiones, para no tener dos reglas del Jury Room.
    post_wait_hours: int = MISSION_RULES["post_wait_hours"]
    post_supporters: int = MISSION_RULES["post_supporters"]
    newcomer_days: int = MISSION_RULES["newcomer_days"]
    # Lugares que se publican.
    shown: int = 100


@dataclass
class _Tally:
    """Los puntos de un fan."""

    visionary: int = 0
    steady: int = 0
    juror: int = 0
    # Dónde fue visionario. Solo lo ve su dueño.
    hits: list[dict] = field(default_factory=list)

    @property
    def overall(self) -> int:
        return self.visionary + self.steady + self.juror


class Fans:
    def __init__(self, forum: Forum, rules: FanRules | None = None) -> None:
        self.forum = forum
        self.pool = forum.pool
        self.chain = forum.chain
        self.rules = rules or FanRules()

    # ---- Lo público ----

    def board(self, by: By = "overall", period: Period = "season", now: datetime | None = None) -> dict:
        """La tabla: solo quien quiso estar, con su apodo y sus puntos."""
        now = _now(now)
        with self.pool.connection() as conn:
            season = self._season(conn, now)
            since = season if period == "season" else None
            people = self._listed(conn)
            points = self._points(conn, people, since, now)
        rows = _places([{
            "address": p["address"], "nickname": p["nickname"],
            "points": getattr(t := points[p["id"]], by), **{m: getattr(t, m) for m in MEASURES},
        } for p in people])
        return {"by": by, "period": "season" if since else "all", "season": _season_out(season),
                "total": len(rows), "rows": rows[:self.rules.shown], "rules": asdict(self.rules)}

    # ---- Lo que ve cada quien de sí mismo ----

    def mine(self, member: dict | None, period: Period = "season", now: datetime | None = None) -> dict:
        """Los puntos de quien pregunta, esté o no en la tabla, y su lugar. Si no
        está, es el lugar que tendría: así decide sabiendo qué se vería."""
        now = _now(now)
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            me = conn.execute(
                "SELECT m.id, m.address, m.nickname, m.votes_hidden, m.fan_ranking_at, "
                + BANNED_SQL.format(c="m.chain", a="m.address") + " AS banned FROM forum_members m WHERE m.id = %s",
                (member["id"],)).fetchone()
            season = self._season(conn, now)
            since = season if period == "season" else None
            listed = self._listed(conn)
            others = [p for p in listed if p["id"] != me["id"]]
            points = {} if me["banned"] else self._points(conn, [*others, me], since, now)
        own = points.get(me["id"], _Tally())
        places = {}
        for by in ("overall", *MEASURES):
            mine = getattr(own, by)
            above = sum(getattr(t, by) > mine for i, t in points.items() if i != me["id"])
            level = sum(getattr(t, by) == mine for i, t in points.items() if i != me["id"])
            places[by] = {"points": mine, "place": above + 1 if mine else None, "tied": bool(mine and level)}
        return {"joined": any(p["id"] == me["id"] for p in listed), "votes_hidden": me["votes_hidden"],
                "banned": me["banned"], "period": "season" if since else "all", "season": _season_out(season),
                "measures": places, "hits": own.hits}

    def show(self, member: dict | None, on: bool, now: datetime | None = None) -> dict:
        """Entra al ranking o se sale. Salirse se puede siempre."""
        now = _now(now)
        member = self.forum._require(member)
        if on:
            member = self.forum._writer(member, now)
            if member.get("votes_hidden"):
                raise ForumError(409, "votes_hidden", "Your votes are hidden on voteRanking, so you can't be in the fan ranking. "
                                                      "Show them again first.")
        with self.pool.connection() as conn:
            saved = conn.execute(
                "UPDATE forum_members SET fan_ranking_at = CASE WHEN %(on)s AND NOT votes_hidden "
                "THEN COALESCE(fan_ranking_at, %(now)s) END WHERE id = %(id)s RETURNING fan_ranking_at",
                {"on": on, "now": now, "id": member["id"]}).fetchone()
        return self.forum.me({**member, "fan_ranking_at": saved["fan_ranking_at"]})

    # ---- Leer ----

    def _listed(self, conn: Connection) -> list[dict]:
        """Quienes salen. El voto oculto se vuelve a mirar aquí, aunque la base ya lo impide."""
        return conn.execute(
            "SELECT m.id, m.address, m.nickname FROM forum_members m WHERE m.chain = %s "
            "AND m.fan_ranking_at IS NOT NULL AND NOT m.votes_hidden AND m.nickname IS NOT NULL "
            "AND m.forum_banned_at IS NULL AND NOT " + BANNED_SQL.format(c="m.chain", a="m.address") +
            " ORDER BY m.id", (self.chain,)).fetchall()

    @staticmethod
    def _season(conn: Connection, now: datetime) -> dict | None:
        """La temporada en curso: la que comparten más rankings abiertos."""
        return conn.execute(
            "SELECT s.starts_at, s.ends_at, mode() WITHIN GROUP (ORDER BY s.number) AS number "
            "FROM seasons s JOIN topics r ON r.id = s.topic_id WHERE s.starts_at <= %(now)s "
            "AND (s.ends_at IS NULL OR s.ends_at > %(now)s) AND (r.archived_at IS NULL OR r.archived_at > %(now)s) "
            "GROUP BY s.starts_at, s.ends_at ORDER BY count(*) DESC, s.starts_at LIMIT 1", {"now": now}).fetchone()

    def _points(self, conn: Connection, people: list[dict], season: dict | None, now: datetime) -> dict[int, _Tally]:
        out = {p["id"]: _Tally() for p in people}
        if not people:
            return out
        start = season["starts_at"] if season else datetime.min.replace(tzinfo=timezone.utc)
        ids = {p["address"]: p["id"] for p in people}
        origin = self._origins(conn)
        votes = self._votes(conn, list(ids), now)
        # Visionario: cada ranking por su lado.
        by_season: dict[int, list[dict]] = defaultdict(list)
        for v in votes:
            by_season[v["season_id"]].append(v)
        fields = self._fields(conn, list({v["topic_id"] for v in votes}), now)
        for season_votes in by_season.values():
            for hit in early_votes(season_votes, fields[season_votes[0]["topic_id"]], set(ids), origin,
                                   self.rules.followers):
                if hit["at"] >= start:
                    tally = out[ids[hit.pop("address")]]
                    tally.visionary += 1
                    tally.hits.append({**hit, "at": _iso(hit["at"])})
        # Constante: semanas (de lunes a domingo, UTC) en que el fan volvió. Es la regla de las
        # misiones (follows.active): un voto propio, un "Sigo con…" o un mensaje a la vista.
        posts = self._posts(conn, list(out), now)
        cast: dict[str, list[datetime]] = defaultdict(list)
        wrote: dict[int, list[datetime]] = defaultdict(list)
        for v in votes:
            if v["address"] in ids:
                cast[v["address"]].append(v["cast_at"])
        for p in posts:
            wrote[p["author_id"]].append(p["created_at"])
        follows = followed(conn, self.chain, list(ids), now + timedelta(microseconds=1))
        for address, member_id in ids.items():
            back = active(follows[address], cast[address], wrote[member_id])
            out[member_id].steady = len({week_of(at) for at in back if at >= start})
        # Buen jurado, con tope por día.
        days: Counter = Counter()
        for member_id, at in [*self._supported(conn, posts, now), *self._helped(conn, list(out), now)]:
            if start <= at <= now:
                days[member_id, at.astimezone(timezone.utc).date()] += 1
        for (member_id, _day), n in days.items():
            out[member_id].juror += min(n, self.rules.juror_per_day)
        for tally in out.values():
            tally.hits.sort(key=lambda h: h["at"], reverse=True)
        return out

    def _origins(self, conn: Connection) -> dict[str, str]:
        """De qué persona es cada wallet, cuando se sabe quién la fondeó. Las
        cuentas que fondean a muchos fans reales (el faucet) no dicen nada."""
        return {r["address"]: r["funder"] for r in conn.execute(
            "SELECT address, funder FROM wallet_funders WHERE chain = %s AND funder IS NOT NULL "
            "AND NOT (funder = ANY(%s))", (self.chain, list(self.forum.common_funders))).fetchall()}

    def _votes(self, conn: Connection, addresses: list[str], now: datetime) -> list[dict]:
        """El voto propio de cada persona en las temporadas donde votó alguno de
        estos fans. Los pagados no se leen."""
        return conn.execute(
            "SELECT w.address, v.season_id, v.topic_id, v.candidate_id, v.cast_at, v.tx_hash, "
            "       CASE WHEN v.replaced_at <= %(now)s THEN v.replaced_at END AS replaced_at, "
            "       c.slug::text AS galaxy, r.slug::text AS topic, r.title, n.slug::text AS candidate, n.name "
            "FROM votes v JOIN wallets w ON w.id = v.wallet_id JOIN topics r ON r.id = v.topic_id "
            "JOIN topic_galaxies c ON c.topic_id = r.id JOIN topic_candidates rc ON rc.id = v.candidate_id "
            "JOIN nodes n ON n.id = rc.node_id "
            "WHERE v.accepted AND v.kind = 'free' AND w.chain = %(chain)s AND v.cast_at <= %(now)s "
            "AND v.season_id IN (SELECT mv.season_id FROM votes mv JOIN wallets mw ON mw.id = mv.wallet_id "
            "     WHERE mv.accepted AND mv.kind = 'free' AND mw.chain = %(chain)s AND mw.address = ANY(%(mine)s)) "
            "ORDER BY v.cast_at, v.tx_hash",
            {"chain": self.chain, "now": now, "mine": addresses}).fetchall()

    @staticmethod
    def _fields(conn: Connection, topics: list[int], now: datetime) -> dict[int, dict[int, datetime]]:
        """Quienes compiten hoy en cada ranking, y desde cuándo."""
        out: dict[int, dict[int, datetime]] = {r: {} for r in topics}
        for c in conn.execute(
            "SELECT id, topic_id, joined_at FROM topic_candidates WHERE topic_id = ANY(%s) AND joined_at <= %s "
            "AND (retired_at IS NULL OR retired_at > %s)", (topics, now, now)).fetchall():
            out[c["topic_id"]][c["id"]] = c["joined_at"]
        return out

    # Desde su primera falta confirmada, el foro ya no le suma nada (como en las misiones).
    _CLEAN = ("NOT EXISTS (SELECT 1 FROM forum_strikes fs WHERE fs.member_id = p.author_id AND fs.at <= {at})")
    # Cuenta como apoyo o como recién llegado quien ya votó y no está expulsado.
    _REAL = ("EXISTS (SELECT 1 FROM wallets w JOIN votes v ON v.wallet_id = w.id AND v.accepted "
             "WHERE w.chain = rm.chain AND w.address = rm.address) AND NOT " + BANNED_SQL.format(c="rm.chain", a="rm.address"))

    def _person(self, alias: str) -> str:
        return same_person_sql(self.forum.common_funders, alias)

    def _posts(self, conn: Connection, members: list[int], now: datetime) -> list[dict]:
        return conn.execute(
            "SELECT p.id, p.author_id, p.created_at FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
            f"WHERE p.author_id = ANY(%s) AND p.created_at <= %s AND {Missions._VISIBLE} "
            f"AND {self._CLEAN.format(at='p.created_at')}", (members, now)).fetchall()

    def _supported(self, conn: Connection, posts: list[dict], now: datetime) -> Iterable[tuple[int, datetime]]:
        """Mensajes que siguen a la vista y que apoyaron varias personas distintas."""
        return [(r["author_id"], r["at"]) for r in conn.execute(
            "SELECT p.author_id, GREATEST(f.at, p.created_at + make_interval(hours => %(wait)s)) AS at FROM ("
            "  SELECT fx.post_id, min(fx.created_at) AS at, "
            "         row_number() OVER (PARTITION BY fx.post_id ORDER BY min(fx.created_at)) AS n "
            "  FROM forum_reactions fx JOIN forum_members rm ON rm.id = fx.member_id "
            "  JOIN forum_posts own ON own.id = fx.post_id JOIN forum_members am ON am.id = own.author_id "
            f"  WHERE fx.post_id = ANY(%(posts)s) AND fx.created_at <= %(now)s AND {self._REAL} "
            f"  AND {self._person('rm')} <> {self._person('am')} "
            f"  GROUP BY fx.post_id, {self._person('rm')}"
            ") f JOIN forum_posts p ON p.id = f.post_id WHERE f.n = %(need)s "
            f"AND {self._CLEAN.format(at='GREATEST(f.at, p.created_at + make_interval(hours => %(wait)s))')}",
            {"posts": [p["id"] for p in posts], "now": now, "need": self.rules.post_supporters,
             "wait": self.rules.post_wait_hours}).fetchall()] if posts else []

    def _helped(self, conn: Connection, members: list[int], now: datetime) -> Iterable[tuple[int, datetime]]:
        """Recién llegados a quienes les respondió. Cada persona, una vez."""
        return [(r["author_id"], r["at"]) for r in conn.execute(
            "SELECT p.author_id, min(p.created_at) + make_interval(hours => %(wait)s) AS at "
            "FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id "
            "JOIN forum_members am ON am.id = p.author_id "
            f"JOIN forum_posts o ON o.id = {Missions._ANSWERED} JOIN forum_members rm ON rm.id = o.author_id "
            f"WHERE p.author_id = ANY(%(who)s) AND p.created_at <= %(now)s AND {Missions._VISIBLE} "
            f"AND {self._CLEAN.format(at='p.created_at + make_interval(hours => %(wait)s)')} AND {self._REAL} "
            f"AND {self._person('rm')} <> {self._person('am')} "
            "AND rm.created_at > p.created_at - make_interval(days => %(days)s) "
            f"GROUP BY p.author_id, {self._person('rm')}",
            {"who": members, "now": now, "wait": self.rules.post_wait_hours,
             "days": self.rules.newcomer_days}).fetchall()]


def early_votes(votes: list[dict], field_: dict[int, datetime], fans: set[str], origin: dict[str, str],
                followers: int) -> list[dict]:
    """Los votos con los que un fan se adelantó, en un ranking y una temporada.

    Cuenta el voto propio que sigue puesto, si después llegaron por lo menos
    `followers` personas más y el candidato quedó más arriba de donde estaba.
    Las dos veces se mira su lugar **sin contar al fan**, así nadie sube a su
    favorito con su propio voto, y con una persona por origen."""
    person = lambda address: origin.get(address, address)  # noqa: E731
    standing = [v for v in votes if v["replaced_at"] is None]

    def level_or_ahead(active: Iterable[dict], me: str, rivals: set[int], candidate: int) -> int:
        """Cuántos van a la par o por delante de él, contándolo."""
        backers: dict[int, set[str]] = defaultdict(set)
        for v in active:
            if (who := person(v["address"])) != me:
                backers[v["candidate_id"]].add(who)
        return sum(len(backers[c]) >= len(backers[candidate]) for c in rivals)

    out = []
    for i, v in enumerate(votes):
        if v["address"] not in fans or v["replaced_at"] is not None or v["candidate_id"] not in field_:
            continue
        me = person(v["address"])
        order = (v["cast_at"], v["tx_hash"])
        after = {person(o["address"]) for o in standing
                 if o["candidate_id"] == v["candidate_id"] and (o["cast_at"], o["tx_hash"]) > order} - {me}
        if len(after) < followers:
            continue
        rivals = {c for c, joined in field_.items() if joined <= v["cast_at"]} | {v["candidate_id"]}
        before = [o for o in votes[:i] if o["replaced_at"] is None or o["replaced_at"] > v["cast_at"]]
        if level_or_ahead(standing, me, rivals, v["candidate_id"]) < level_or_ahead(before, me, rivals, v["candidate_id"]):
            out.append({"address": v["address"], "at": v["cast_at"], "followers": len(after),
                        **{k: v[k] for k in ("galaxy", "topic", "title", "candidate", "name")}})
    return out


def _places(rows: list[dict]) -> list[dict]:
    """Ordena por puntos, con el mismo lugar para los empates (1, 1, 3), como en
    todo el sitio. Entre empatados va primero el apodo, por orden alfabético:
    no quiere decir nada. Quien no tiene puntos todavía no sale."""
    rows = sorted((r for r in rows if r["points"] > 0), key=lambda r: (-r["points"], r["nickname"].casefold()))
    count = Counter(r["points"] for r in rows)
    place = 0
    for i, r in enumerate(rows):
        if i == 0 or rows[i - 1]["points"] != r["points"]:
            place = i + 1
        r["place"], r["tied"] = place, count[r["points"]] > 1
    return rows


def _season_out(season: dict | None) -> dict | None:
    return season and {"number": season["number"], "starts_at": _iso(season["starts_at"]), "ends_at": _iso(season["ends_at"])}
