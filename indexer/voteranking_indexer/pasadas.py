"""El histórico: todas las votaciones que ya terminaron (docs/HISTORICO.md).

Pedido del fundador (21 de diciembre de 2026, punto 44 de la revisión de la
alpha): "consulta histórica de todas las votaciones previas".

Lee las fotos que el lector ya toma al cerrar cada temporada
(`season_snapshots` y `season_snapshot_rows`, engine.py): el orden final, los
votos, los pagados aparte y la huella. Una temporada sale aquí cuando
tiene su foto, un par de minutos después de su cierre.

Si la red de pruebas se reinicia, esas fotos se borran con lo demás leído de
la cadena. Antes, `engine.keep_results` copia los resultados a `saved_results`
(migración 0027), y la vista `past_results` los sigue enseñando.

Las temporadas se agrupan por la fecha en que empezaron y no por su número:
un ranking que nace a media vida del sitio tiene su temporada 1 cuando los
demás van en la 3.
"""

from __future__ import annotations

from datetime import date

from psycopg import Connection
from psycopg_pool import ConnectionPool

from . import paradigma
from .store import _iso, _mark_ties, _num

# Resultados por página, como máximo.
PAGE_MAX = 60

# Las fotos que cuentan: las de rankings que seguían abiertos cuando empezó la
# temporada. Un ranking archivado conserva en el calendario las temporadas que
# ya no jugó, y sus fotos vacías no son una votación.
_CLOSED = (
    "FROM past_results p JOIN seasons s ON s.id = p.season_id "
    "JOIN topics r ON r.id = s.topic_id JOIN topic_galaxies c ON c.topic_id = r.id "
    "LEFT JOIN nodes rg ON rg.id = r.region_id "
    "WHERE (r.archived_at IS NULL OR r.archived_at > s.starts_at)"
)


def _day(value: str | None) -> date | None:
    try:
        return date.fromisoformat((value or "")[:10])
    except ValueError:
        return None


def past_votes(pool: ConnectionPool, period: str | None = None, galaxy: str | None = None,
               topic: str | None = None, limit: int = 30, offset: int = 0) -> dict:
    """Los resultados finales, por temporada o por tema.

    - `period`: el día en que empezó la temporada ("2026-12-01"). Sin él, la
      última que cerró.
    - `galaxy`: solo los temas de esa galaxia.
    - `topic`: la vida entera de ese tema, todas sus
      temporadas de la más nueva a la más vieja; `period` no aplica.
    """
    limit, offset = max(1, min(limit, PAGE_MAX)), max(0, offset)
    with pool.connection() as conn:
        periods = conn.execute(
            "SELECT (s.starts_at AT TIME ZONE 'UTC')::date AS day, min(s.starts_at) AS starts_at, "
            "       max(s.ends_at) AS ends_at, mode() WITHIN GROUP (ORDER BY s.number) AS number, "
            f"      count(*) AS topics, sum(p.total_votes) AS votes {_CLOSED} "
            "GROUP BY 1 ORDER BY 1 DESC"
        ).fetchall()
        life = bool(topic)
        asked = _day(period)
        chosen = None if life or not periods else (
            asked if asked in {p["day"] for p in periods} else periods[0]["day"])
        where, args = "", {"limit": limit, "offset": offset}
        if life:
            where += " AND r.slug = %(topic)s"
            args["topic"] = topic
        else:
            where += " AND (s.starts_at AT TIME ZONE 'UTC')::date = %(day)s"
            args["day"] = chosen
            if galaxy:
                where += " AND c.slug = %(galaxy)s"
                args["galaxy"] = galaxy
        total = conn.execute(f"SELECT count(*) AS n {_CLOSED}{where}", args).fetchone()["n"]
        results = conn.execute(
            "SELECT s.id AS season_id, c.slug::text AS galaxy, c.name AS galaxy_name, "
            "       r.slug::text AS topic, r.title, r.status, rg.slug::text AS region, rg.name AS region_name, "
            "       s.number AS season, s.starts_at, s.ends_at, p.hash, p.total_votes, p.saved, "
            # Wallets distintas: quien votó por dos candidatos cuenta una vez.
            "       COALESCE(p.fans, (SELECT count(DISTINCT v.wallet_id) FROM votes v WHERE v.season_id = s.id "
            f"          AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL)) AS fans {_CLOSED}{where} "
            "ORDER BY s.starts_at DESC, p.total_votes DESC, c.slug, r.slug LIMIT %(limit)s OFFSET %(offset)s",
            args,
        ).fetchall()
        rows = _final_order(conn, [r["season_id"] for r in results])
        galaxies = conn.execute(
            "SELECT c.slug::text AS galaxy, c.name AS galaxy_name, count(DISTINCT r.id) AS topics "
            f"{_CLOSED} GROUP BY 1, 2 ORDER BY 2"
        ).fetchall()
        # Un mismo conteo en todo el sitio (decisión del 28 de diciembre de 2026): "temas" son
        # los temas abiertos sin el Gran Ranking, que ordena categorías y se cuenta aparte,
        # como en la portada y en la galaxia; "votos" son los gratis que hoy cuentan en ellos.
        free = ("(SELECT COALESCE(sum(v.weight), 0) FROM votes v JOIN seasons x ON x.id = v.season_id "
                "   JOIN topic_galaxies xc ON xc.topic_id = x.topic_id "
                "   WHERE x.starts_at = s.starts_at AND x.ends_at = s.ends_at AND xc.slug {} %(gc)s "
                "   AND v.accepted AND v.kind = 'free' AND v.replaced_at IS NULL)")
        running = conn.execute(
            "SELECT s.number, s.starts_at, s.ends_at, count(*) FILTER (WHERE c.slug <> %(gc)s) AS topics, "
            f"      {free.format('<>')} AS votes, {free.format('=')} AS grand_votes, "
            "       bool_or(c.slug = %(gc)s) AS has_grand "
            "FROM seasons s JOIN topics r ON r.id = s.topic_id JOIN topic_galaxies c ON c.topic_id = r.id "
            "WHERE r.status <> 'archived' AND s.starts_at <= now() AND s.ends_at > now() "
            "GROUP BY s.number, s.starts_at, s.ends_at ORDER BY count(*) DESC, s.ends_at LIMIT 1",
            {"gc": paradigma.SITE_GALAXY},
        ).fetchone()
        archived = _archived(conn)
    for r in results:
        r["rows"] = rows.get(r.pop("season_id"), [])
        r["starts_at"], r["ends_at"] = _iso(r["starts_at"]), _iso(r["ends_at"])
        r["total_votes"] = _num(r["total_votes"])
    return {
        "periods": [{"period": p["day"].isoformat(), "number": p["number"], "starts_at": _iso(p["starts_at"]),
                     "ends_at": _iso(p["ends_at"]), "topics": p["topics"], "votes": _num(p["votes"])}
                    for p in periods],
        "period": chosen.isoformat() if chosen else None,
        "running": running and {
            "number": running["number"], "starts_at": _iso(running["starts_at"]),
            "ends_at": _iso(running["ends_at"]), "topics": running["topics"], "votes": _num(running["votes"]),
            # Los votos del Gran Ranking, aparte. None si esa temporada no lo incluye.
            "grand_votes": _num(running["grand_votes"]) if running["has_grand"] else None},
        "communities": galaxies,
        "results": results, "total": total, "limit": limit, "offset": offset,
        "archived": archived,
    }


def _final_order(conn: Connection, season_ids: list[int]) -> dict[int, list[dict]]:
    """El orden final guardado de cada temporada, con los lugares compartidos."""
    if not season_ids:
        return {}
    out: dict[int, list[dict]] = {}
    for row in conn.execute(
        "SELECT x.season_id, x.position, n.slug::text AS candidate, n.name, x.votes, x.free_votes, "
        "       x.paid_votes, x.fans FROM past_results p JOIN ("
        "  SELECT false AS saved, f.* FROM season_snapshot_rows f WHERE f.season_id = ANY(%(ids)s) "
        "  UNION ALL SELECT true, g.* FROM saved_result_rows g WHERE g.season_id = ANY(%(ids)s)"
        ") x ON x.season_id = p.season_id AND x.saved = p.saved "
        "JOIN topic_candidates rc ON rc.id = x.candidate_id JOIN nodes n ON n.id = rc.node_id "
        "ORDER BY x.season_id, x.position",
        {"ids": season_ids},
    ).fetchall():
        for key in ("votes", "free_votes", "paid_votes"):
            row[key] = _num(row[key])
        out.setdefault(row.pop("season_id"), []).append(row)
    for rows in out.values():
        _mark_ties(rows)
    return out


def _archived(conn: Connection) -> list[dict]:
    """Los rankings que ya se despidieron, con quién quedó arriba de siempre."""
    rows = conn.execute(
        "SELECT r.id, c.slug::text AS galaxy, c.name AS galaxy_name, r.slug::text AS topic, r.title, "
        "       r.archived_at, rg.slug::text AS region, rg.name AS region_name "
        "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id LEFT JOIN nodes rg ON rg.id = r.region_id "
        "WHERE r.status = 'archived' ORDER BY r.archived_at DESC, c.slug, r.slug LIMIT 200"
    ).fetchall()
    standing = {r["topic_id"]: r for r in conn.execute(
        "SELECT DISTINCT ON (a.topic_id) a.topic_id, n.slug::text AS candidate, n.name, a.votes, "
        "       sum(a.votes) OVER (PARTITION BY a.topic_id) AS total "
        "FROM alltime_standings a JOIN nodes n ON n.id = a.node_id WHERE a.topic_id = ANY(%s) "
        "ORDER BY a.topic_id, a.position",
        ([r["id"] for r in rows],),
    ).fetchall()} if rows else {}
    # Los que se despidieron en una red que ya se reinició: lo que se guardó.
    for kept in conn.execute(
        "SELECT g.topic_id, n.slug::text AS candidate, n.name, g.votes, g.total_votes AS total "
        "FROM saved_farewells g JOIN topic_candidates rc ON rc.id = g.candidate_id "
        "JOIN nodes n ON n.id = rc.node_id WHERE g.topic_id = ANY(%s)",
        ([r["id"] for r in rows],),
    ).fetchall():
        if not (standing.get(kept["topic_id"]) or {}).get("total"):
            standing[kept["topic_id"]] = kept
    for r in rows:
        top = standing.get(r.pop("id"))
        r["archived_at"] = _iso(r["archived_at"])
        r["votes"] = _num(top["total"]) if top else 0
        r["leader"] = {"candidate": top["candidate"], "name": top["name"], "votes": _num(top["votes"])} \
            if top and top["votes"] > 0 else None
    return rows
