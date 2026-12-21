"""La cinta de cada fan (Ranking Ribbon, docs/CINTA.md). PROVISIONAL.

El fundador pidió el 21 de diciembre de 2026 una cinta donde cada quien
acomoda las piezas de un ranking, y dejó provisional qué significa ese orden.
Mientras lo discute a fondo:

- La cinta es solo de su dueño: ninguna lectura pública la enseña, ni sumada.
- No se firma, no se paga y no cuenta como voto. Este módulo no toca el
  conteo ni las reglas del voto.

Las misiones leen de aquí un solo dato: cuántas cintas completas guardó un
miembro (`complete_count`).
"""

from __future__ import annotations

from datetime import datetime

from psycopg import Connection

from .forum import Forum, ForumError, _iso, _now

# Quienes compiten o compitieron en el ranking. La tabla de una temporada sigue
# mostrando a quien salió a la mitad, así que su lugar en la cinta también vale.
_MEMBERS = ("SELECT n.id, n.slug, (rc.retired_at IS NULL OR rc.retired_at > %(now)s) AS competing "
            "FROM ranking_candidates rc JOIN nodes n ON n.id = rc.node_id "
            "WHERE rc.ranking_id = %(ranking)s AND rc.joined_at <= %(now)s")


def complete_count(conn: Connection, member_id: int) -> int:
    """Cuántas cintas completas tiene guardadas un miembro."""
    return conn.execute("SELECT count(*) AS n FROM fan_ribbons WHERE member_id = %s AND complete",
                        (member_id,)).fetchone()["n"]


class Ribbons:
    def __init__(self, forum: Forum) -> None:
        self.forum = forum
        self.pool = forum.pool

    def get(self, member: dict | None, community: str, ranking: str) -> dict:
        """La cinta de quien pregunta. `order` va vacío si no ha guardado ninguna."""
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            row = self.forum._ranking_row(conn, community, ranking)
            saved = conn.execute(
                # Quien salió del ranking sigue en lo guardado hasta el siguiente guardado;
                # la web solo pinta a los que compiten.
                "SELECT f.saved_at, f.complete, array_agg(n.slug::text ORDER BY o.place) AS slugs "
                "FROM fan_ribbons f, unnest(f.nodes) WITH ORDINALITY AS o(node_id, place) "
                "JOIN nodes n ON n.id = o.node_id WHERE f.member_id = %s AND f.ranking_id = %s "
                "GROUP BY f.saved_at, f.complete", (member["id"], row["id"])).fetchone()
        if saved is None:
            return {"order": [], "complete": False, "saved_at": None}
        return {"order": list(saved["slugs"]), "complete": saved["complete"], "saved_at": _iso(saved["saved_at"])}

    def save(self, member: dict | None, community: str, ranking: str, order: list[str],
             now: datetime | None = None) -> dict:
        """Guarda el orden completo, en lugar del anterior. No firma ni cobra nada."""
        now = _now(now)
        member = self.forum._require(member)
        if member.get("age_range") is None and member.get("method") != "practice":
            raise ForumError(403, "age_required", "Tell us your age to use your account")
        with self.pool.connection() as conn:
            row = self.forum._ranking_row(conn, community, ranking)
            members = {r["slug"]: r for r in conn.execute(_MEMBERS, {"ranking": row["id"], "now": now})}
            if not order or len(set(order)) != len(order) or any(slug not in members for slug in order):
                # La lista cambió mientras la persona acomodaba, o viene mal formada.
                raise ForumError(409, "ribbon_changed", "This ranking's candidates changed. Reload the page and try again.")
            complete = {slug for slug, m in members.items() if m["competing"]} <= set(order)
            conn.execute(
                "INSERT INTO fan_ribbons (member_id, ranking_id, nodes, complete, saved_at) VALUES (%s, %s, %s, %s, %s) "
                "ON CONFLICT (member_id, ranking_id) DO UPDATE SET nodes = EXCLUDED.nodes, "
                "complete = EXCLUDED.complete, saved_at = EXCLUDED.saved_at",
                (member["id"], row["id"], [members[slug]["id"] for slug in order], complete, now))
        return {"order": order, "complete": complete, "saved_at": _iso(now)}

    def delete(self, member: dict | None, community: str, ranking: str) -> dict:
        """Borra la cinta de verdad. Se puede siempre."""
        member = self.forum._require(member)
        with self.pool.connection() as conn:
            row = self.forum._ranking_row(conn, community, ranking)
            conn.execute("DELETE FROM fan_ribbons WHERE member_id = %s AND ranking_id = %s", (member["id"], row["id"]))
        return {"order": [], "complete": False, "saved_at": None}
