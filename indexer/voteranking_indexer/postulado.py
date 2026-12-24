"""El postulado tipo y la revisión de un catálogo antes de cargarlo.

Un postulado es un candidato del catálogo con su etiqueta completa:

- `name`: el título oficial (lo que se lee primero).
- `description`: el lema, un texto breve y cuidado que es parte de su etiqueta.
- `attrs.postulado`: su imagen representativa, el acento de color de sus
  animaciones y su motivo de sonido (docs/POSTULADO_TIPO.md).

Su lugar en el glosario de la organización no se guarda aquí: son sus
relaciones en la red (pertenece a una categoría, clase o tipo) y los rankings
en los que compite, incluidas sus dimensiones hermanas.

Este módulo no toca la base: revisa un catálogo en JSON y devuelve la lista
de problemas. `seed` lo usa antes de cargar, y `check` lo corre sin base.
Los campos de `attrs.postulado` son todos opcionales: un candidato sin ellos
(como los del catálogo de ejemplo) sigue siendo válido.
"""

from __future__ import annotations

import re

from .paradigma import GENERAL_COMMUNITY, REGIONS

SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
COLOR = re.compile(r"^#[0-9A-Fa-f]{6}$")

NODE_KINDS = {"comunidad", "categoria", "clase", "tipo", "cohorte", "candidato", "dimension"}
# De qué clases de nodo puede colgar un tema: lo mismo que `node_kinds.holds_topics`
# en la base (migración 0034). Otra capa que admita temas se suma en los dos lados.
TOPIC_KINDS = {"categoria"}
EDGE_TYPES = {"pertenece-a": True, "relacionado-con": False}  # True: jerarquía, no admite ciclos
STATUSES = {"nomination", "curation", "voting", "consolidated", "archived"}

ESTADOS = {"borrador", "listo"}
FUENTES_DE_IMAGEN = {"propia", "dominio-publico", "licencia"}
ESTADOS_DE_IMAGEN = {"por-hacer", "lista"}
AVISOS = {
    "marca-por-revisar",       # el nombre puede ser marca de una empresa o fundación
    "cultura-viva",            # tiene valor sagrado o identitario para un pueblo vivo
    "imagen-por-revisar",      # la imagen tiene reglas propias (p. ej., zonas arqueológicas)
    "obra-de-dominio-publico", # confirmar el dominio público antes de usar una imagen de la obra
    "persona-historica",       # nombra a una persona real ya fallecida
}
PRESETS = {"papel-picado", "codigo-que-cae", "chispas", "eslabones", "engranajes",
           "constelacion", "brote", "vapor", "ola", "lluvia-suave"}
TIMBRES = {"sine", "triangle", "square", "sawtooth"}

MAX_TITULO = 48
MAX_LEMA = 140
MIN_CANDIDATOS = 2  # la lista fundadora del foro también pide al menos 2


def _postulado(slug: str, node: dict, problems: list[str]) -> None:
    where = f"postulado {slug}"
    name = node.get("name", "")
    if not 1 <= len(name) <= MAX_TITULO:
        problems.append(f"{where}: el título debe tener entre 1 y {MAX_TITULO} caracteres")
    lema = node.get("description", "")
    if len(lema) > MAX_LEMA:
        problems.append(f"{where}: el lema pasa de {MAX_LEMA} caracteres ({len(lema)})")
    p = (node.get("attrs") or {}).get("postulado")
    if p is None:
        return
    if p.get("v") != 0:
        problems.append(f"{where}: versión del postulado desconocida")
    estado = p.get("estado", "borrador")
    if estado not in ESTADOS:
        problems.append(f"{where}: estado {estado!r} desconocido")
    imagen = p.get("imagen")
    if imagen is not None:
        if not imagen.get("describe"):
            problems.append(f"{where}: la imagen necesita su descripción")
        if imagen.get("fuente") not in FUENTES_DE_IMAGEN:
            problems.append(f"{where}: la fuente de la imagen debe ser {sorted(FUENTES_DE_IMAGEN)}")
        if imagen.get("estado", "por-hacer") not in ESTADOS_DE_IMAGEN:
            problems.append(f"{where}: estado de imagen desconocido")
        if imagen.get("estado") == "lista" and not imagen.get("archivo"):
            problems.append(f"{where}: una imagen lista necesita su archivo")
    acento = (p.get("animacion") or {}).get("acento")
    if acento is not None and not COLOR.match(acento):
        problems.append(f"{where}: el acento debe ser un color #RRGGBB")
    motivo = (p.get("sonido") or {}).get("motivo")
    if motivo is not None and not (
        isinstance(motivo, list) and 1 <= len(motivo) <= 8
        and all(isinstance(n, int) and 1 <= n <= 8 for n in motivo)
    ):
        problems.append(f"{where}: el motivo son de 1 a 8 grados de la escala, del 1 al 8")
    for aviso in p.get("avisos", []):
        if aviso not in AVISOS:
            problems.append(f"{where}: aviso {aviso!r} desconocido")
    if estado == "listo":
        # Listo para mostrarse: textos escritos y nada pendiente de revisar.
        if not lema:
            problems.append(f"{where}: un postulado listo necesita su lema")
        if p.get("textos") == "pendientes":
            problems.append(f"{where}: está listo pero sus textos siguen pendientes")
        if imagen is not None and not imagen.get("alt"):
            problems.append(f"{where}: un postulado listo necesita el texto alternativo de su imagen")
        if p.get("avisos"):
            problems.append(f"{where}: está listo pero tiene avisos sin resolver")


def _presentacion(where: str, pres: dict, problems: list[str]) -> None:
    preset = (pres.get("animacion") or {}).get("preset")
    if preset is not None and preset not in PRESETS:
        problems.append(f"{where}: animación {preset!r} desconocida")
    timbre = (pres.get("sonido") or {}).get("timbre")
    if timbre is not None and timbre not in TIMBRES:
        problems.append(f"{where}: timbre {timbre!r} desconocido")


def _categoria(where: str, community: str, anchor: str | None, kind_of: dict[str, str],
               edges: list[dict], problems: list[str]) -> None:
    """Todo tema cuelga de una categoría, y esa categoría vive en su galaxia."""
    if not anchor:
        problems.append(f"{where}: le falta su categoría (anchor)")
    elif anchor not in kind_of:
        problems.append(f"{where}: no existe su categoría {anchor!r}")
    elif kind_of[anchor] not in TOPIC_KINDS:
        problems.append(f"{where}: {anchor!r} es {kind_of[anchor]}, y un tema cuelga de una categoría")
    elif not any(e.get("type") == "pertenece-a" and e.get("from") == anchor and e.get("to") == community
                 for e in edges):
        problems.append(f"{where}: su categoría {anchor!r} no pertenece a {community!r}")


def _cycles(edges: list[dict], type_: str) -> list[str]:
    graph: dict[str, list[str]] = {}
    for e in edges:
        if e.get("type") == type_:
            graph.setdefault(e["from"], []).append(e["to"])
    found, state = [], {}

    def visit(node: str, path: list[str]) -> None:
        state[node] = 1
        for nxt in graph.get(node, []):
            if state.get(nxt) == 1:
                found.append(" → ".join(path + [node, nxt]))
            elif nxt not in state:
                visit(nxt, path + [node])
        state[node] = 2

    for node in list(graph):
        if node not in state:
            visit(node, [])
    return found


def check(data: dict, known_nodes: dict[str, str] | None = None) -> list[str]:
    """Revisa un catálogo y devuelve sus problemas (vacía si está bien).

    `known_nodes` (slug -> clase) son nodos que ya existen en la base o en
    otro catálogo: se pueden usar sin declararlos de nuevo, pero un nodo no
    puede cambiar de clase.
    """
    problems: list[str] = []
    kinds = NODE_KINDS | {k["slug"] for k in data.get("node_kinds", [])}
    edge_types = dict(EDGE_TYPES)
    edge_types.update({t["slug"]: t.get("acyclic", False) for t in data.get("edge_types", [])})
    known = dict(known_nodes or {})

    nodes: dict[str, dict] = {}
    for node in data.get("nodes", []):
        slug = node.get("slug", "")
        if not SLUG.match(slug):
            problems.append(f"nodo {slug!r}: el slug solo lleva minúsculas, números y guiones")
            continue
        if slug in nodes:
            problems.append(f"nodo {slug}: está repetido")
        if node.get("kind") not in kinds:
            problems.append(f"nodo {slug}: clase {node.get('kind')!r} desconocida")
        if slug in known and known[slug] != node.get("kind"):
            problems.append(f"nodo {slug}: ya existe como {known[slug]}, no como {node.get('kind')}")
        nodes[slug] = node
        if node.get("kind") == "candidato":
            _postulado(slug, node, problems)
    kind_of = {**known, **{s: n.get("kind") for s, n in nodes.items()}}

    edges = data.get("edges", [])
    for e in edges:
        label = f"relación {e.get('type')} {e.get('from')} → {e.get('to')}"
        if e.get("type") not in edge_types:
            problems.append(f"{label}: tipo desconocido")
        for end in ("from", "to"):
            if e.get(end) not in kind_of:
                problems.append(f"{label}: no existe el nodo {e.get(end)!r}")
        if e.get("from") == e.get("to"):
            problems.append(f"{label}: un nodo no se relaciona consigo mismo")
    for type_, acyclic in edge_types.items():
        if acyclic:
            for cycle in _cycles(edges, type_):
                problems.append(f"relaciones {type_}: forman un ciclo ({cycle})")

    # Los rankings que agrupan a sus hermanos por región (los nombra `group`).
    groups = {(r.get("community", ""), r["group"]) for r in data.get("rankings", []) if r.get("group")}
    rankings: dict[tuple[str, str], dict] = {}
    for r in data.get("rankings", []):
        key = (r.get("community", ""), r.get("slug", ""))
        where = f"ranking {key[0]}/{key[1]}"
        if not SLUG.match(key[1]):
            problems.append(f"{where}: slug inválido")
        if key in rankings:
            problems.append(f"{where}: está repetido")
        elif any(key[1] == slug for _, slug in rankings):
            problems.append(f"{where}: otra galaxia ya tiene un tema con ese nombre corto")
        rankings[key] = r
        if kind_of.get(key[0]) != "comunidad":
            problems.append(f"{where}: {key[0]!r} no es una comunidad del catálogo")
        if key[0] != GENERAL_COMMUNITY:  # el Gran Ranking ordena categorías: no cuelga de una
            _categoria(where, key[0], r.get("anchor"), kind_of, edges, problems)
        if not r.get("title"):
            problems.append(f"{where}: falta su título")
        if r.get("status", "nomination") not in STATUSES:
            problems.append(f"{where}: etapa {r.get('status')!r} desconocida")
        cands = [c if isinstance(c, str) else c.get("node") for c in r.get("candidates", [])]
        if key in groups:
            # El que agrupa a sus hermanos por región suma sus votos: no lleva
            # candidatos ni temporadas propias (docs/REGIONES.md).
            if cands or r.get("seasons") or "season_plan" in r or r.get("members_from"):
                problems.append(f"{where}: agrupa a sus hermanos por región, "
                                "así que no lleva candidatos ni temporadas propias")
        elif len(cands) < MIN_CANDIDATOS and r.get("members_from") != "temas":  # el Gran Ranking se llena solo
            problems.append(f"{where}: necesita al menos {MIN_CANDIDATOS} candidatos")
        if len(set(cands)) != len(cands):
            problems.append(f"{where}: tiene candidatos repetidos")
        for c in cands:
            if kind_of.get(c) != "candidato":
                problems.append(f"{where}: {c!r} no es un candidato del catálogo")
        _presentacion(where, r.get("presentacion") or {}, problems)

    seen_dims: set[tuple[str, str, str]] = set()
    for (community, slug), r in rankings.items():
        if not r.get("general"):
            if r.get("dimension"):
                problems.append(f"ranking {community}/{slug}: una dimensión necesita su ranking general")
            continue
        where = f"ranking {community}/{slug}"
        if kind_of.get(r.get("dimension")) != "dimension":
            problems.append(f"{where}: {r.get('dimension')!r} no es una dimensión")
        general = rankings.get((community, r["general"]))
        if general is None:
            problems.append(f"{where}: no existe su ranking general {r['general']!r} en la misma comunidad")
        elif general.get("general"):
            problems.append(f"{where}: su ranking general es a su vez una dimensión")
        dim_key = (community, r["general"], r.get("dimension", ""))
        if dim_key in seen_dims:
            problems.append(f"{where}: su ranking general ya tiene esa dimensión")
        seen_dims.add(dim_key)

    # Rankings hermanos por región (migración 0011, docs/REGIONES.md).
    order = {key: i for i, key in enumerate(rankings)}
    seen_regions: set[tuple[str, str, str]] = set()
    for (community, slug), r in rankings.items():
        region, group_slug = r.get("region"), r.get("group")
        where = f"ranking {community}/{slug}"
        if region is None and group_slug is None:
            continue
        if region is None:
            problems.append(f"{where}: un hermano por región dice de qué región es")
        elif region not in REGIONS and kind_of.get(region) != "region":
            problems.append(f"{where}: no existe la región {region!r}")
        if r.get("dimension") or r.get("general"):
            problems.append(f"{where}: las regiones y las dimensiones no se mezclan")
        if (community, slug) in groups:
            problems.append(f"{where}: agrupa a otros, así que no tiene región ni es hermano de otro")
        if group_slug is None:
            continue
        group = rankings.get((community, group_slug))
        if group is None:
            problems.append(f"{where}: no existe el ranking que lo agrupa, {group_slug!r}, en la misma comunidad")
            continue
        if group.get("dimension") or group.get("general"):
            problems.append(f"{where}: el ranking que lo agrupa es una dimensión")
        if order[(community, group_slug)] > order[(community, slug)]:
            problems.append(f"{where}: el ranking que lo agrupa va antes que él en el archivo")
        region_key = (community, group_slug, region or "")
        if region_key in seen_regions:
            problems.append(f"{where}: el ranking que lo agrupa ya tiene un hermano de esa región")
        seen_regions.add(region_key)
    return problems


def node_kinds(data: dict) -> dict[str, str]:
    """Los nodos de un catálogo, como slug -> clase (para revisar varios juntos)."""
    return {n["slug"]: n["kind"] for n in data.get("nodes", []) if "slug" in n and "kind" in n}
