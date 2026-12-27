"""Los retos entre fans: "yo voté por esto, ¿y tú?" (docs/RETOS_Y_PERFIL.md). APAGADO sin VR_SOCIAL.

Quien ya votó crea un enlace y lo reparte por donde quiera. Quien lo abre elige y vota
como siempre, con su propia firma; si después toca "enviar mi respuesta", quien lo retó
ve si coincidieron. Cómo se cuida:

1. **Sin mensajes.** No se escribe nada: un tema y un candidato, leído del voto propio.
   El servidor nunca le cree a la página por quién votó nadie.
2. **El voto oculto manda.** Con los votos ocultos, retar o contestar pide un sí aparte
   (`show_anyway`) después de leer qué se verá. Ocultarlos borra lo que ya había.
3. **30 días.** Vencido, deja de leerse al instante y se borra con sus respuestas (Forum.forget_expired).
4. **Las respuestas son de quien retó.** La página del reto no dice cuántos contestaron ni quiénes.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from psycopg import Connection, errors

from .forum import Forum, ForumError, _now
from .profiles import PRESENT, Profiles, avatar_seed, grown_up, is_code, new_code
from .store import _iso


@dataclass(frozen=True)
class ChallengeRules:
    """PROVISIONAL: números de partida. Los 30 días sí son decisión de Juan."""

    days: int = 30
    per_day: int = 10
    answers_per_day: int = 40
    # Cuántas respuestas trae cada reto en la lista de su dueño.
    answers_shown: int = 100


# El reto `c` de un miembro `m` que se puede leer: vigente, de alguien presente, sobre algo que
# sigue en el sitio, y con los votos a la vista o con su sí expreso.
_LIVE = ("c.expires_at > %(now)s AND r.status <> 'archived' AND (rc.retired_at IS NULL OR rc.retired_at > %(now)s) "
         f"AND (NOT m.votes_hidden OR c.shown_anyway) AND m.chain = %(chain)s AND {PRESENT}")
_FROM = ("FROM fan_challenges c JOIN forum_members m ON m.id = c.member_id JOIN topics r ON r.id = c.topic_id "
         "JOIN topic_candidates rc ON rc.id = c.candidate_id JOIN nodes n ON n.id = rc.node_id ")
_COLS = ("c.id, c.code, c.member_id, c.topic_id, c.candidate_id, c.created_at, c.expires_at, "
         "r.slug::text AS topic, r.title, n.slug::text AS candidate, n.name, m.address, m.nickname ")


class Challenges:
    def __init__(self, profiles: Profiles, rules: ChallengeRules | None = None) -> None:
        self.profiles = profiles
        self.forum = profiles.forum
        self.pool = profiles.pool
        self.chain = profiles.chain
        self.social = profiles.social
        self.rules = rules or ChallengeRules()

    # ---- Quien reta ----

    def create(self, member: dict | None, topic: str, show_anyway: bool = False, now: datetime | None = None) -> dict:
        """Un reto con su voto propio de hoy en ese tema. Pedirlo otra vez devuelve el mismo enlace."""
        now = _now(now)
        member = self.social.owner(self.forum, member, now)
        with self.pool.connection() as conn:
            hidden = self._hidden(conn, member, show_anyway)
            vote = self._own_vote(conn, member, topic)
            conn.execute("DELETE FROM fan_challenges WHERE member_id = %s AND expires_at <= %s", (member["id"], now))
            found = self._find(conn, member["id"], vote)
            if found is None:
                self.forum._limit(conn, "SELECT count(*) AS n FROM fan_challenges WHERE member_id = %s AND created_at > %s",
                                  member["id"], now, self.rules.per_day, "challenges")
                for _ in range(5):
                    try:
                        with conn.transaction():
                            conn.execute(
                                "INSERT INTO fan_challenges (code, member_id, topic_id, candidate_id, created_at, expires_at, shown_anyway) "
                                "VALUES (%s, %s, %s, %s, %s, %s, %s) ON CONFLICT (member_id, topic_id, candidate_id) DO NOTHING",
                                (new_code(), member["id"], vote["topic_id"], vote["candidate_id"], now,
                                 now + timedelta(days=self.rules.days), hidden))
                        break
                    except errors.UniqueViolation:  # el código ya era de otro reto
                        continue
                found = self._find(conn, member["id"], vote)
        return found

    @staticmethod
    def _find(conn: Connection, member_id: int, vote: dict) -> dict | None:
        row = conn.execute(f"SELECT {_COLS} {_FROM} WHERE c.member_id = %s AND c.topic_id = %s AND c.candidate_id = %s",
                           (member_id, vote["topic_id"], vote["candidate_id"])).fetchone()
        return row and _challenge_out(row)

    def mine(self, member: dict | None, now: datetime | None = None) -> dict:
        """Sus retos vigentes, cada uno con lo que le contestaron. `answers_at` es la respuesta
        más nueva: con ella la web sabe si hay algo sin ver."""
        self.social.check()
        now = _now(now)
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            rows = conn.execute(f"SELECT {_COLS} {_FROM} WHERE c.member_id = %(me)s AND {_LIVE} ORDER BY c.id DESC",
                                {"me": member["id"], "now": now, "chain": self.chain}).fetchall()
            answers = conn.execute(
                "SELECT * FROM (SELECT a.challenge_id, a.answered_at, m.address, m.nickname, a.candidate_id, "
                "  n.slug::text AS candidate, n.name, "
                "  row_number() OVER (PARTITION BY a.challenge_id ORDER BY a.answered_at DESC, a.member_id) AS place "
                "  FROM fan_challenge_answers a JOIN forum_members m ON m.id = a.member_id "
                "  JOIN topic_candidates rc ON rc.id = a.candidate_id JOIN nodes n ON n.id = rc.node_id "
                f"  WHERE a.challenge_id = ANY(%s) AND (NOT m.votes_hidden OR a.shown_anyway) AND {PRESENT}) x "
                "WHERE x.place <= %s ORDER BY x.answered_at DESC",
                ([r["id"] for r in rows], self.rules.answers_shown)).fetchall() if rows else []
        out = []
        for r in rows:
            got = [a for a in answers if a["challenge_id"] == r["id"]]
            out.append({**_challenge_out(r), "answers": [{
                "nickname": a["nickname"], "avatar": avatar_seed(a["address"]), "address": a["address"],
                "candidate": a["candidate"], "name": a["name"], "together": a["candidate_id"] == r["candidate_id"],
                "at": _iso(a["answered_at"])} for a in got]})
        return {"available": self.social.wants(member["address"]) and member.get("age_range") == "adult",
                "challenges": out, "answers_at": _iso(answers[0]["answered_at"]) if answers else None}

    def cancel(self, member: dict | None, code: str) -> None:
        self.social.check()
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM fan_challenges WHERE code = %s AND member_id = %s", (code, member["id"]))

    # ---- Quien abre el enlace ----

    def read(self, code: str, viewer: dict | None = None, now: datetime | None = None) -> dict:
        now = _now(now)
        with self.pool.connection() as conn:
            row = self._live(conn, code, now)
            answer = viewer and conn.execute(
                "SELECT a.candidate_id, n.slug::text AS candidate, n.name FROM fan_challenge_answers a "
                "JOIN topic_candidates rc ON rc.id = a.candidate_id JOIN nodes n ON n.id = rc.node_id "
                "WHERE a.challenge_id = %s AND a.member_id = %s", (row["id"], viewer["id"])).fetchone()
        return {**_challenge_out(row), "nickname": row["nickname"], "avatar": avatar_seed(row["address"]),
                "address": row["address"], "mine": viewer is not None and viewer["id"] == row["member_id"],
                # Lo que mandó quien pregunta, si ya contestó. De los demás no se dice nada.
                "answer": answer and {"candidate": answer["candidate"], "name": answer["name"],
                                      "together": answer["candidate_id"] == row["candidate_id"]}}

    def answer(self, member: dict | None, code: str, show_anyway: bool = False, now: datetime | None = None) -> dict:
        """Le manda a quien retó por quién votó quien contesta. Solo al tocar el botón."""
        self.social.check()
        now = _now(now)
        member = self.forum._writer(member, now)
        grown_up(member)
        with self.pool.connection() as conn:
            row = self._live(conn, code, now)
            if row["member_id"] == member["id"]:
                raise ForumError(409, "own_challenge", "This is your own challenge")
            vote = self._own_vote(conn, member, row["topic"])
            hidden = self._hidden(conn, member, show_anyway)
            self.forum._limit(conn, "SELECT count(*) AS n FROM fan_challenge_answers WHERE member_id = %s AND answered_at > %s",
                              member["id"], now, self.rules.answers_per_day, "answers to challenges")
            conn.execute(
                "INSERT INTO fan_challenge_answers (challenge_id, member_id, candidate_id, answered_at, shown_anyway) "
                "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (challenge_id, member_id) DO UPDATE SET "
                "candidate_id = excluded.candidate_id, answered_at = excluded.answered_at, shown_anyway = excluded.shown_anyway",
                (row["id"], member["id"], vote["candidate_id"], now, hidden))
        return self.read(code, member, now)

    def take_back(self, member: dict | None, code: str) -> None:
        """Quita la respuesta que mandó. Se puede siempre."""
        self.social.check()
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            conn.execute("DELETE FROM fan_challenge_answers a USING fan_challenges c WHERE c.id = a.challenge_id "
                         "AND c.code = %s AND a.member_id = %s", (code, member["id"]))

    # ---- Por dentro ----

    def _live(self, conn: Connection, code: str, now: datetime) -> dict:
        self.social.check()
        row = conn.execute(f"SELECT {_COLS} {_FROM} WHERE c.code = %(code)s AND {_LIVE}",
                           {"code": code, "now": now, "chain": self.chain}).fetchone() if is_code(code) else None
        if row is None or not self.social.wants(row["address"]):
            raise ForumError(404, "not_found", "That challenge doesn't exist or already ended")
        return row

    @staticmethod
    def _hidden(conn: Connection, member: dict, show_anyway: bool) -> bool:
        """¿Tiene los votos ocultos? Si los tiene, hace falta su sí expreso. La fila queda tomada
        hasta guardar: si los oculta a la vez, ese borrado llega después y alcanza a este reto."""
        hidden = conn.execute("SELECT votes_hidden FROM forum_members WHERE id = %s FOR SHARE",
                              (member["id"],)).fetchone()["votes_hidden"]
        if hidden and not show_anyway:
            raise ForumError(409, "votes_hidden", "Your votes are hidden on voteRanking. This would show who you voted for in this topic.")
        return hidden

    def _own_vote(self, conn: Connection, member: dict, topic: str) -> dict:
        """Su voto propio de esta temporada en un tema, como lo contó el lector."""
        row = conn.execute(
            "SELECT v.topic_id, v.candidate_id FROM votes v JOIN wallets w ON w.id = v.wallet_id "
            "JOIN seasons s ON s.id = v.season_id JOIN topics r ON r.id = v.topic_id "
            "WHERE w.chain = %s AND w.address = %s AND r.slug = %s AND r.status <> 'archived' "
            "AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL "
            "AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now()) LIMIT 1",
            (self.chain, member["address"], topic)).fetchone()
        if row is None:
            raise ForumError(409, "no_vote", "Vote in this topic first. If you just did, wait until it counts.")
        return row


def _challenge_out(row: dict) -> dict:
    return {"code": row["code"], "topic": row["topic"], "title": row["title"], "candidate": row["candidate"],
            "name": row["name"], "created_at": _iso(row["created_at"]), "expires_at": _iso(row["expires_at"])}
