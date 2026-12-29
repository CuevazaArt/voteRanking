"""Los votos de práctica, por wallet (docs/PRACTICA.md). APAGADO sin VR_PRACTICA.

Elegido el 28 de diciembre de 2026: la práctica va ligada a la wallet del fan y lo sigue
entre aparatos. Se guarda una por cuenta, tema y temporada, con la sesión abierta. No se
firma, no se paga y no es un voto: este módulo no toca `votes` ni `chain_votes`, y nada del
conteo, las misiones, el ranking de fans o el sorteo lee su tabla.

Solo responde a su dueño. No tiene la espera de siete días: practicar es probar, y cambiar
de candidato aquí no mueve ningún lugar.

No es `Forum.practice_login`, la entrada sin firma que solo existe en desarrollo.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from psycopg import Connection

from .forum import Forum, ForumError, _iso, _now

if TYPE_CHECKING:  # housekeeping.py carga este módulo antes de que profiles.py pueda cargarse
    from .profiles import Social

# La temporada que corre de un tema que se puede votar.
_OPEN = "s.starts_at <= %(now)s AND (s.ends_at IS NULL OR s.ends_at > %(now)s) AND (t.archived_at IS NULL OR t.archived_at > %(now)s)"
_COMPETES = "rc.joined_at <= %(now)s AND (rc.retired_at IS NULL OR rc.retired_at > %(now)s)"


def purge(conn: Connection, now: datetime) -> None:
    """La práctica de una temporada que ya cerró no sirve de nada: se borra."""
    conn.execute("DELETE FROM practice_votes p USING seasons s WHERE s.id = p.season_id AND s.ends_at <= %s", (now,))


class Practice:
    """`switch`: el mismo interruptor del perfil y los retos. "" apagado, "1" para todos, o una
    lista de wallets para probarlo antes."""

    def __init__(self, forum: Forum, switch: Social) -> None:
        self.forum = forum
        self.pool = forum.pool
        self.switch = switch

    def wants(self, address: str | None) -> bool:
        return self.switch.wants(address)

    def _owner(self, member: dict | None) -> dict:
        self.switch.check()
        member = self.forum._require(member)
        if not self.wants(member["address"]):
            raise ForumError(404, "not_found", "That page doesn't exist")
        return member

    def votes(self, member: dict | None, now: datetime | None = None) -> dict:
        """Las prácticas de quien pregunta en las temporadas que corren, la más reciente primero."""
        member = self._owner(member)
        with self.pool.connection() as conn:
            return self._votes(conn, member, _now(now))

    def save(self, member: dict | None, topic: str, candidate: str, now: datetime | None = None) -> dict:
        """Guarda la práctica en un tema, en lugar de la anterior. No firma ni cobra nada."""
        now = _now(now)
        member = self._owner(member)
        if member.get("age_range") is None and member.get("method") != "practice":
            raise ForumError(403, "age_required", "Tell us your age to use your account")
        with self.pool.connection() as conn:
            self.forum._topic_row(conn, topic)
            found = conn.execute(
                "SELECT s.id AS season_id, rc.id AS candidate_id FROM topics t JOIN seasons s ON s.topic_id = t.id "
                "LEFT JOIN (topic_candidates rc JOIN nodes n ON n.id = rc.node_id) "
                f"  ON rc.topic_id = t.id AND n.slug = %(candidate)s AND {_COMPETES} "
                f"WHERE t.slug = %(topic)s AND {_OPEN}",
                {"topic": topic, "candidate": candidate, "now": now}).fetchone()
            if found is None:
                raise ForumError(409, "season_over", "This topic isn't open for voting right now")
            if found["candidate_id"] is None:
                raise ForumError(404, "not_found", "That candidate isn't in this topic")
            conn.execute(
                "INSERT INTO practice_votes (member_id, season_id, candidate_id, saved_at) VALUES (%s, %s, %s, %s) "
                "ON CONFLICT (member_id, season_id) DO UPDATE SET candidate_id = EXCLUDED.candidate_id, saved_at = EXCLUDED.saved_at",
                (member["id"], found["season_id"], found["candidate_id"], now))
            return self._votes(conn, member, now)

    def delete(self, member: dict | None, topic: str, now: datetime | None = None) -> dict:
        """Borra la práctica de un tema, de verdad. Si no había, no pasa nada."""
        member = self._owner(member)
        with self.pool.connection() as conn:
            row = self.forum._topic_row(conn, topic)
            conn.execute("DELETE FROM practice_votes p USING seasons s WHERE s.id = p.season_id AND p.member_id = %s AND s.topic_id = %s",
                         (member["id"], row["id"]))
            return self._votes(conn, member, _now(now))

    @staticmethod
    def _votes(conn: Connection, member: dict, now: datetime) -> dict:
        rows = conn.execute(
            "SELECT g.slug::text AS galaxy, g.name AS galaxy_name, t.slug::text AS topic, t.title, s.number AS season, "
            "       s.ends_at AS season_ends_at, n.slug::text AS candidate, n.name "
            "FROM practice_votes p JOIN seasons s ON s.id = p.season_id JOIN topics t ON t.id = s.topic_id "
            "JOIN topic_galaxies g ON g.topic_id = t.id JOIN topic_candidates rc ON rc.id = p.candidate_id JOIN nodes n ON n.id = rc.node_id "
            f"WHERE p.member_id = %(member)s AND {_OPEN} AND {_COMPETES} ORDER BY p.saved_at DESC, t.slug",
            {"member": member["id"], "now": now}).fetchall()
        return {"votes": [{**r, "season_ends_at": _iso(r["season_ends_at"])} for r in rows]}
