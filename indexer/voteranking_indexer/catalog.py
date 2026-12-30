"""El catálogo: la red de nodos y relaciones, los rankings, sus miembros y
sus temporadas.

El catálogo se puede cargar desde un archivo JSON (ver
`catalogo_ejemplo.json` y el comando `seed`). Las postulaciones curadas en el
foro (forum.py) escriben aquí con estas mismas funciones.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from importlib.resources import files

from psycopg import Connection
from psycopg.types.json import Jsonb

from . import paradigma
from .idiomas import BASE_LANG, SITE_LANGS


_FOUND_LOCK = 0x766F7466  # el candado de `found`


def _when(value: str | datetime | None) -> datetime | None:
    if value is None or isinstance(value, datetime):
        return value
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def _node_id(conn: Connection, slug: str) -> int:
    row = conn.execute("SELECT id FROM nodes WHERE slug = %s", (slug,)).fetchone()
    if row is None:
        raise LookupError(f"No existe el nodo {slug!r}")
    return row["id"]


def topic_id(conn: Connection, slug: str) -> int:
    row = conn.execute(
        "SELECT id FROM topics WHERE slug = %s", (slug,)
    ).fetchone()
    if row is None:
        raise LookupError(f"No existe el tema {slug}")
    return row["id"]


# Las regiones de los rankings hermanos (migración 0011): paradigma.REGIONS.
REGIONS = paradigma.REGIONS


def region_id(conn: Connection, slug: str) -> int:
    """El nodo de una región; se crea la primera vez que un ranking la usa.

    Solo se aceptan las regiones conocidas (REGIONS) o un nodo que ya sea de
    la clase `region`, para que un error de dedo no invente una región.
    """
    row = conn.execute("SELECT id, kind FROM nodes WHERE slug = %s", (slug,)).fetchone()
    if row is not None:
        if row["kind"] != "region":
            raise ValueError(f"El nodo {slug!r} no es una región")
        return row["id"]
    if slug not in REGIONS:
        raise LookupError(f"No existe la región {slug!r}")
    return add_node(conn, "region", slug, REGIONS[slug])


def add_node(conn: Connection, kind: str, slug: str, name: str | None = None,
             description: str = "", attrs: dict | None = None, lang: str = BASE_LANG) -> int:
    """Crea un nodo, o actualiza su nombre y descripción si ya existe.

    Si `attrs` trae un postulado, su etiqueta se guarda con historia en
    `candidate_cards` (ver `set_card`) y no se repite en el nodo.

    `lang` es el idioma en que están escritos el nombre y la descripción
    (migración 0013: el inglés es la base, los demás idiomas se traducen).
    """
    attrs = dict(attrs or {})
    postulado = attrs.pop("postulado", None)
    node_id = conn.execute(
        "INSERT INTO nodes (kind, slug, name, description, attrs, lang) VALUES (%s, %s, %s, %s, %s, %s) "
        "ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, "
        "attrs = EXCLUDED.attrs, lang = EXCLUDED.lang RETURNING id",
        (kind, slug, name or slug.replace("-", " ").capitalize(), description, Jsonb(attrs), lang),
    ).fetchone()["id"]
    if postulado is not None:
        set_card(conn, node_id, label_from_postulado(name or slug, description, postulado))
    return node_id


# ---- Etiquetas con historia (migración 0006, docs/POSTULADO_TIPO.md) ----

_LABEL_FIELDS = ("title", "motto", "image", "animation", "sound", "notices", "meta", "status")


def label_from_postulado(title: str, motto: str, postulado: dict) -> dict:
    """Traduce el postulado de un catálogo (attrs.postulado) a una etiqueta."""
    meta = {k: v for k, v in postulado.items()
            if k not in ("imagen", "animacion", "sonido", "avisos", "estado")}
    return {
        "title": title,
        "motto": motto,
        "image": postulado.get("imagen", {}),
        "animation": postulado.get("animacion", {}),
        "sound": postulado.get("sonido", {}),
        "notices": list(postulado.get("avisos", [])),
        "meta": meta,
        "status": "ready" if postulado.get("estado") == "listo" else "draft",
    }


def current_card(conn: Connection, node: int | str) -> dict | None:
    """La etiqueta vigente de un postulado, por id o por slug."""
    node_id = node if isinstance(node, int) else _node_id(conn, node)
    return conn.execute(
        "SELECT * FROM candidate_cards WHERE node_id = %s AND valid_to IS NULL", (node_id,)
    ).fetchone()


def set_card(conn: Connection, node: int | str, label: dict, *, source: str = "catalogo",
             proposed_by: int | None = None, decided_by: int | None = None,
             reason: str = "", at: str | datetime | None = None) -> int:
    """Guarda una etiqueta como versión nueva y cierra la anterior.

    Si la etiqueta es igual a la vigente no cambia nada, así que cargar el
    mismo catálogo dos veces no inventa historia. El título visible del nodo
    sigue a la etiqueta. Las horas salen del reloj y no del inicio de la
    transacción, para que dos versiones seguidas no compartan la misma hora.
    """
    node_id = node if isinstance(node, int) else _node_id(conn, node)
    new = {
        "title": label["title"], "motto": label.get("motto", ""),
        "image": label.get("image", {}), "animation": label.get("animation", {}),
        "sound": label.get("sound", {}), "notices": list(label.get("notices", [])),
        "meta": label.get("meta", {}), "status": label.get("status", "draft"),
    }
    current = current_card(conn, node_id)
    if current is not None:
        if all(current[f] == new[f] for f in _LABEL_FIELDS):
            return current["id"]
        conn.execute(
            "UPDATE candidate_cards SET valid_to = COALESCE(%s, clock_timestamp()) WHERE id = %s",
            (_when(at), current["id"]),
        )
    label_id = conn.execute(
        "INSERT INTO candidate_cards (node_id, title, motto, image, animation, sound, notices, "
        "meta, status, source, proposed_by, decided_by, reason, valid_from) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, COALESCE(%s, clock_timestamp())) RETURNING id",
        (node_id, new["title"], new["motto"], *(Jsonb(new[f]) for f in ("image", "animation", "sound")),
         new["notices"], Jsonb(new["meta"]), new["status"], source, proposed_by, decided_by,
         reason, _when(at)),
    ).fetchone()["id"]
    conn.execute("UPDATE nodes SET name = %s WHERE id = %s", (new["title"], node_id))
    return label_id


def retire_card(conn: Connection, node: int | str, at: str | datetime | None = None) -> None:
    """Cierra la etiqueta vigente sin poner otra (p. ej., por un pedido de retiro)."""
    node_id = node if isinstance(node, int) else _node_id(conn, node)
    conn.execute(
        "UPDATE candidate_cards SET valid_to = COALESCE(%s, clock_timestamp()) "
        "WHERE node_id = %s AND valid_to IS NULL",
        (_when(at), node_id),
    )


def set_presentation(conn: Connection, topic: int, attrs: dict, *, source: str = "catalogo",
                     decided_by: int | None = None, reason: str = "",
                     at: str | datetime | None = None) -> int:
    """Guarda la presentación de un ranking (preset y timbre) con historia."""
    current = conn.execute(
        "SELECT id, attrs FROM topic_presentations WHERE topic_id = %s AND valid_to IS NULL",
        (topic,),
    ).fetchone()
    if current is not None:
        if current["attrs"] == attrs:
            return current["id"]
        conn.execute(
            "UPDATE topic_presentations SET valid_to = COALESCE(%s, clock_timestamp()) WHERE id = %s",
            (_when(at), current["id"]),
        )
    return conn.execute(
        "INSERT INTO topic_presentations (topic_id, attrs, source, decided_by, reason, valid_from) "
        "VALUES (%s, %s, %s, %s, %s, COALESCE(%s, clock_timestamp())) RETURNING id",
        (topic, Jsonb(attrs), source, decided_by, reason, _when(at)),
    ).fetchone()["id"]


def link(conn: Connection, type_: str, from_slug: str, to_slug: str,
         since: str | datetime | None = None) -> None:
    """Relaciona dos nodos. Si la relación ya está vigente, no hace nada."""
    conn.execute(
        "INSERT INTO edges (type, from_node, to_node, valid_from) "
        "VALUES (%s, %s, %s, COALESCE(%s, clock_timestamp())) "
        "ON CONFLICT (type, from_node, to_node) WHERE valid_to IS NULL DO NOTHING",
        (type_, _node_id(conn, from_slug), _node_id(conn, to_slug), _when(since)),
    )


def unlink(conn: Connection, type_: str, from_slug: str, to_slug: str,
           at: str | datetime | None = None) -> None:
    """Termina una relación. No se borra: queda en la historia con su fecha de fin."""
    conn.execute(
        "UPDATE edges SET valid_to = COALESCE(%s, clock_timestamp()) "
        "WHERE type = %s AND from_node = %s AND to_node = %s AND valid_to IS NULL",
        (_when(at), type_, _node_id(conn, from_slug), _node_id(conn, to_slug)),
    )


def add_topic(conn: Connection, slug: str, title: str, *,
              category: str | None = None, main: str | None = None,
              dimension: str | None = None, region: str | None = None, status: str = "proposal",
              description: str = "", move_cooldown_seconds: int | None = None,
              cost_unit: int | None = None, lang: str = BASE_LANG) -> int:
    """Crea un tema, o actualiza su título, descripción y etapa si ya existe.

    `category` es la categoría de la que cuelga, y es obligatoria (migración
    0034). Solo el Gran Ranking va sin ella, porque ordena categorías. La
    galaxia del tema es la de su categoría: no se dice aparte.

    `main` es el tema principal de su familia. Un hermano lleva además
    `dimension` (la mirada) o `region` (por ejemplo `region-ja`), nunca las dos.

    Si el tema se archiva (o deja de estarlo), la cuenta atrás de su categoría
    en el Gran Ranking empieza (o se cancela) en ese mismo momento.
    """
    if category is None and slug != paradigma.GRAND_RANKING:
        raise ValueError(f"El tema {slug} necesita su categoría")
    if dimension and region:
        raise ValueError(f"El tema {slug} es una dimensión o es de una región, no las dos cosas")
    before = conn.execute("SELECT status FROM topics WHERE slug = %s", (slug,)).fetchone()
    row = conn.execute(
        "INSERT INTO topics (slug, title, description, category_id, dimension_id, region_id, "
        "main_topic_id, status, move_cooldown_seconds, cost_unit, lang) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s) "
        "ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, "
        "description = EXCLUDED.description, status = EXCLUDED.status, lang = EXCLUDED.lang "
        "RETURNING id",
        (
            slug, title, description, _node_id(conn, category) if category else None,
            _node_id(conn, dimension) if dimension else None,
            region_id(conn, region) if region else None,
            topic_id(conn, main) if main else None,
            status, move_cooldown_seconds, cost_unit, lang,
        ),
    ).fetchone()
    rid = row["id"]
    lives_in = conn.execute("SELECT id, slug::text FROM topic_galaxies WHERE topic_id = %s", (rid,)).fetchone()
    if lives_in is None:
        raise ValueError(f"La categoría de {slug!r} no está en ninguna galaxia")
    # El nombre corto es único en todo el sitio (migración 0035): si ese tema ya
    # vive en otra galaxia que la de su categoría, son dos temas que chocan.
    if category and conn.execute(
            "SELECT 1 FROM edges WHERE type = 'belongs-to' AND valid_to IS NULL AND to_node = %s "
            "AND from_node = (SELECT id FROM nodes WHERE slug = %s)", (lives_in["id"], category)).fetchone() is None:
        raise ValueError(f"El tema {slug!r} ya vive en otra galaxia: {lives_in['slug']!r}, no en la de {category!r}")
    if (before is None and status == "archived") or (
            before is not None and (before["status"] == "archived") != (status == "archived")):
        _farewell_grand_ranking(conn)
    return rid


def archive_topic(conn: Connection, topic: int, at: str | datetime | None = None) -> datetime:
    """Archiva un ranking y empieza en ese instante la cuenta atrás de su tema.

    El instante del archivo queda en `archived_at` (por omisión, ahora) y la
    despedida se calcula desde ahí (paradigma.FAREWELL_HOURS). Archivar dos
    veces no reinicia la cuenta atrás. Devuelve el instante del archivo.
    Desde ese momento el ranking ya no recibe votos (engine.py).
    """
    row = conn.execute(
        "UPDATE topics SET status = 'archived', "
        "  archived_at = CASE WHEN status = 'archived' AND archived_at IS NOT NULL THEN archived_at "
        "                     ELSE COALESCE(%s, now()) END "
        "WHERE id = %s RETURNING archived_at",
        (_when(at), topic),
    ).fetchone()
    if row is None:
        raise LookupError(f"No existe el tema {topic}")
    _farewell_grand_ranking(conn, at)
    return row["archived_at"]


def _grand_ranking_id(conn: Connection) -> int | None:
    row = conn.execute("SELECT id FROM topics WHERE slug = %s", (paradigma.GRAND_RANKING,)).fetchone()
    return None if row is None else row["id"]


def _farewell_grand_ranking(conn: Connection, at: str | datetime | None = None) -> int:
    """Pone o cancela las cuentas atrás del Gran Ranking, si existe."""
    grand = _grand_ranking_id(conn)
    return 0 if grand is None else farewell_categories(conn, grand, at=at)


def add_round(conn: Connection, topic: int, number: int,
              opens_at: str | datetime | None = None,
              closes_at: str | datetime | None = None) -> int:
    """Anota una ronda de postulación ya decidida (la 1 es la lista fundadora).

    Desde el catálogo, una ronda llega con su lista ya cerrada: se marca
    cerrada en `closes_at`. Las rondas que se postulan y curan en el foro se
    abren con forum.py.
    """
    return conn.execute(
        "INSERT INTO topic_rounds (topic_id, number, opens_at, closes_at, list_closed_at) "
        "VALUES (%s, %s, %s, %s, COALESCE(%s, %s, now())) "
        "ON CONFLICT (topic_id, number) DO UPDATE SET opens_at = EXCLUDED.opens_at, "
        "closes_at = EXCLUDED.closes_at RETURNING id",
        (topic, number, _when(opens_at), _when(closes_at), _when(closes_at), _when(opens_at)),
    ).fetchone()["id"]


def add_candidate(conn: Connection, topic: int, node: str,
                  joined_at: str | datetime, round_id: int | None = None) -> None:
    """Hace a un nodo miembro de un ranking. Si ya lo era, no cambia nada:
    su fecha de entrada es parte de la historia."""
    conn.execute(
        "INSERT INTO topic_candidates (topic_id, node_id, round_id, joined_at) "
        "VALUES (%s, %s, %s, %s) ON CONFLICT (topic_id, node_id) DO NOTHING",
        (topic, _node_id(conn, node), round_id, _when(joined_at)),
    )


def season_now(conn: Connection, now: datetime) -> dict:
    """La temporada que corre: la que comparten más temas abiertos. Si ninguno
    tiene fecha de cierre, la del calendario (paradigma.py)."""
    row = conn.execute(
        "SELECT s.number, s.starts_at, s.ends_at FROM seasons s JOIN topics t ON t.id = s.topic_id "
        "WHERE s.starts_at <= %(now)s AND s.ends_at > %(now)s AND (t.archived_at IS NULL OR t.archived_at > %(now)s) "
        "GROUP BY s.number, s.starts_at, s.ends_at ORDER BY count(*) DESC, s.ends_at LIMIT 1", {"now": now}).fetchone()
    if row is not None:
        return row
    starts, number = paradigma._parse(paradigma.FIRST_SEASON_STARTS_AT), 1
    while (ends := paradigma.add_months(starts, paradigma.SEASON_MONTHS)) <= now:
        starts, number = ends, number + 1
    return {"number": number, "starts_at": starts, "ends_at": ends}


def add_season(conn: Connection, topic: int, number: int,
               starts_at: str | datetime, ends_at: str | datetime | None = None) -> int:
    """Crea una temporada. Si ya existe, solo se le puede poner fecha de fin."""
    return conn.execute(
        "INSERT INTO seasons (topic_id, number, starts_at, ends_at) VALUES (%s, %s, %s, %s) "
        "ON CONFLICT (topic_id, number) DO UPDATE SET ends_at = COALESCE(seasons.ends_at, EXCLUDED.ends_at) "
        "RETURNING id",
        (topic, number, _when(starts_at), _when(ends_at)),
    ).fetchone()["id"]


def sync_categories(conn: Connection, topic: int,
                    founding_at: str | datetime | None = None,
                    at: str | datetime | None = None) -> int:
    """Hace candidatos de un ranking de temas (el Gran Ranking de la
    portada) a las categorías de las que cuelgan los demás temas.

    Entra la categoría de un tema que no es dimensión y no está archivado. Un ranking creado en
    el foro cuenta hasta que abre su votación, al cerrar su lista fundadora. Si el ranking aún no
    tiene miembros, los temas entran juntos en `founding_at` (la lista
    fundadora); si ya tiene, los temas nuevos entran en `at` (por omisión,
    ahora), desde abajo. Devuelve cuántos temas entraron.
    """
    if conn.execute("SELECT 1 FROM topics WHERE id = %s", (topic,)).fetchone() is None:
        raise LookupError(f"No existe el tema {topic}")
    has_members = conn.execute(
        "SELECT 1 FROM topic_candidates WHERE topic_id = %s LIMIT 1", (topic,)
    ).fetchone() is not None
    joined = _when(at) if has_members else _when(founding_at)
    added = conn.execute(
        "INSERT INTO topic_candidates (topic_id, node_id, joined_at) "
        "SELECT %s, t.category_id, COALESCE(%s, now()) FROM ("
        "  SELECT category_id, min(topics.created_at) AS first FROM topics "
        # Solo categorías (node_kinds.holds_topics): una base vieja puede tener temas colgados de su galaxia.
        "  JOIN nodes a ON a.id = category_id JOIN node_kinds k ON k.slug = a.kind AND k.holds_topics "
        "  WHERE (main_topic_id IS NULL OR region_id IS NOT NULL) AND status <> 'archived' "
        # Un ranking del foro espera a que abra su votación (cierre de su lista fundadora).
        "    AND NOT (status IN ('proposal', 'curation') "
        "             AND EXISTS (SELECT 1 FROM topic_rounds rr WHERE rr.topic_id = topics.id)) "
        "  GROUP BY category_id) t "
        "ORDER BY t.first, t.category_id "
        "ON CONFLICT (topic_id, node_id) DO NOTHING",
        (topic, joined),
    )
    return added.rowcount


def sync_grand_ranking(conn: Connection, at: str | datetime | None = None) -> int:
    """Suma al Gran Ranking los temas que le falten.

    Se llama cada vez que se carga un catálogo o un ranking del foro abre su
    votación, para que un tema nuevo aparezca en la portada sin volver a
    cargar el catálogo de ejemplo. Si el Gran Ranking todavía no existe,
    no hace nada. Si aún no tiene miembros, la lista fundadora entra al
    inicio de su primera temporada. Devuelve cuántos temas entraron.
    """
    row = conn.execute(
        "SELECT r.id, (SELECT min(s.starts_at) FROM seasons s WHERE s.topic_id = r.id) AS first "
        "FROM topics r WHERE r.slug = %s", (paradigma.GRAND_RANKING,),
    ).fetchone()
    if row is None:
        return 0
    added = sync_categories(conn, row["id"], founding_at=row["first"], at=at)
    farewell_categories(conn, row["id"], at=at)
    return added


def farewell_categories(conn: Connection, topic: int, hours: float | None = None,
                        at: str | datetime | None = None) -> int:
    """Pone la cuenta atrás de despedida a las categorías cuyos temas se archivaron.

    Una categoría se despide cuando todos sus temas están archivados. Sale solo `hours` horas
    después del último archivo (paradigma.FAREWELL_HOURS): ese momento queda
    en `retired_at`. Se calcula al archivar (`archive_topic`, `add_topic`),
    así que normalmente queda en el futuro; si por algo se calculara tarde, el
    tema sale en ese momento y nunca en el pasado, para no quitarle votos que
    ya contaron. Si uno de sus rankings vuelve antes de que termine la
    cuenta atrás, la despedida se cancela. Un tema que ya salió no vuelve
    solo; eso lo decide el staff. Devuelve cuántas despedidas empezaron.
    """
    hours = paradigma.FAREWELL_HOURS if hours is None else hours
    if conn.execute("SELECT 1 FROM topics WHERE id = %s", (topic,)).fetchone() is None:
        raise LookupError(f"No existe el tema {topic}")
    params = {"topic": topic, "at": _when(at),
              "seconds": max(0.0, float(hours)) * 3600}
    categories = (
        "SELECT category_id, bool_and(status = 'archived') AS archived, max(archived_at) AS archived_at "
        "FROM topics WHERE category_id IS NOT NULL AND (main_topic_id IS NULL OR region_id IS NOT NULL) "
        "GROUP BY category_id"
    )
    # Vuelve un ranking antes de que el tema salga: se queda.
    conn.execute(
        f"UPDATE topic_candidates rc SET retired_at = NULL FROM ({categories}) t "
        "WHERE rc.topic_id = %(topic)s AND rc.node_id = t.category_id AND NOT t.archived "
        "  AND rc.retired_at > COALESCE(%(at)s, now())",
        params,
    )
    started = conn.execute(
        f"UPDATE topic_candidates rc SET retired_at = GREATEST("
        "    COALESCE(t.archived_at, COALESCE(%(at)s, now())) + make_interval(secs => %(seconds)s), "
        "    COALESCE(%(at)s, now()), rc.joined_at + interval '1 second') "
        f"FROM ({categories}) t "
        "WHERE rc.topic_id = %(topic)s AND rc.node_id = t.category_id AND t.archived "
        "  AND rc.retired_at IS NULL",
        params,
    )
    return started.rowcount


def catalog_lang(data: dict) -> str:
    """El idioma en que está escrito un catálogo: su campo `lang`, o el inglés."""
    lang = str(data.get("lang") or BASE_LANG).strip().lower()
    if lang not in SITE_LANGS:
        raise ValueError(f"El catálogo dice estar en {lang!r}, que no es un idioma del sitio")
    return lang


def load(conn: Connection, data: dict) -> dict:
    """Carga un catálogo completo. Se puede repetir sin duplicar nada.

    Sus textos se guardan con el idioma del catálogo (`lang`, inglés si no lo
    dice); los demás idiomas salen de la tabla de traducciones.
    """
    lang = catalog_lang(data)
    for kind in data.get("node_kinds", []):
        conn.execute(
            "INSERT INTO node_kinds (slug, name, description) VALUES (%s, %s, %s) "
            "ON CONFLICT (slug) DO NOTHING",
            (kind["slug"], kind["name"], kind.get("description", "")),
        )
    for edge_type in data.get("edge_types", []):
        conn.execute(
            "INSERT INTO edge_types (slug, name, inverse_name, acyclic, description) "
            "VALUES (%s, %s, %s, %s, %s) ON CONFLICT (slug) DO NOTHING",
            (edge_type["slug"], edge_type["name"], edge_type["inverse_name"],
             edge_type.get("acyclic", False), edge_type.get("description", "")),
        )
    for node in data.get("nodes", []):
        add_node(conn, node["kind"], node["slug"], node.get("name"),
                 node.get("description", ""), node.get("attrs"), lang)
    for edge in data.get("edges", []):
        link(conn, edge["type"], edge["from"], edge["to"], edge.get("since"))
    of_categories: list[tuple[int, str | None]] = []
    for r in data.get("topics", []):
        rid = add_topic(
            conn, r["slug"], r["title"], category=r.get("category"),
            main=r.get("main"), dimension=r.get("dimension"), region=r.get("region"),
            status=r.get("status", "proposal"), description=r.get("description", ""),
            move_cooldown_seconds=r.get("move_cooldown_seconds"), cost_unit=r.get("cost_unit"),
            lang=lang,
        )
        if "presentacion" in r:
            set_presentation(conn, rid, r["presentacion"])
        seasons = list(r.get("seasons", []))
        if "season_plan" in r:
            # El paradigma provisional (paradigma.py): temporadas trimestrales
            # generadas, en vez de escribirlas una por una.
            plan = r["season_plan"] or {}
            seasons += paradigma.season_plan(
                plan.get("first_starts_at", paradigma.FIRST_SEASON_STARTS_AT),
                plan.get("every_months", paradigma.SEASON_MONTHS),
                plan.get("count", paradigma.SEASONS_AHEAD),
                plan.get("first_number", len(seasons) + 1),
            )
        for season in seasons:
            add_season(conn, rid, season["number"], season["starts_at"], season.get("ends_at"))
        default_joined = r.get("joined_at") or (seasons[0]["starts_at"] if seasons else None)
        for candidate in r.get("candidates", []):
            if isinstance(candidate, str):
                candidate = {"node": candidate}
            joined = candidate.get("joined_at") or default_joined
            if joined is None:
                raise ValueError(f"Falta joined_at para {candidate['node']} en {r['slug']}")
            add_candidate(conn, rid, candidate["node"], joined)
        if r.get("members_from") == "categories":
            of_categories.append((rid, default_joined))
    # Los rankings de temas se llenan al final, cuando ya existen todos los demás.
    for rid, founding_at in of_categories:
        sync_categories(conn, rid, founding_at)
    # Y el Gran Ranking recibe los temas de este catálogo,
    # aunque el catálogo no lo traiga (docs/PORTADA.md, sección 1).
    sync_grand_ranking(conn)
    return {key: len(data.get(key, [])) for key in ("nodes", "edges", "topics")}


_PACKAGE = files("voteranking_indexer")
_FOUNDING = _PACKAGE / "fundacion"


def _read(path) -> dict:
    return json.loads(path.read_text("utf-8"))


def example() -> dict:
    """El catálogo de ejemplo que viene con el lector, con el Gran Ranking de verdad."""
    data, grand = _read(_PACKAGE / "catalogo_ejemplo.json"), _read(_FOUNDING / "gran-ranking.json")
    return {**data, "nodes": grand["nodes"] + data["nodes"], "topics": data["topics"] + grand["topics"]}


def founding() -> list[dict]:
    """Los catálogos con los que nace el sitio: el Gran Ranking y los dos precurados."""
    return [_read(_FOUNDING / f"{name}.json") for name in ("gran-ranking", "cripto-y-codigo", "opinion-general")]


def founding_translations() -> list[dict]:
    """Los textos de esos catálogos en los demás idiomas, un archivo por idioma."""
    return [_read(_FOUNDING / "traducciones" / f"{lang}.json") for lang in SITE_LANGS if lang != BASE_LANG]


def found(conn: Connection) -> dict | None:
    """Llena una base vacía con el catálogo fundador y sus traducciones.

    Corre al arrancar el lector. Si la base ya tiene algo en la red, no toca
    nada: desde ahí el catálogo cambia con `seed` o desde el foro. Todo entra
    en una transacción, y un candado evita que dos lectores la llenen a la vez.
    """
    from .traduccion import entries_of, load_entries

    conn.execute("SELECT pg_advisory_xact_lock(%s)", (_FOUND_LOCK,))
    if conn.execute("SELECT EXISTS (SELECT 1 FROM nodes) AS full").fetchone()["full"]:
        return None
    totals = {"nodes": 0, "edges": 0, "topics": 0, "translations": 0}
    for data in founding():
        for key, count in load(conn, data).items():
            totals[key] += count
    for data in founding_translations():
        entries, model = entries_of(data)
        totals["translations"] += load_entries(conn, entries, model)[0]
    return totals
