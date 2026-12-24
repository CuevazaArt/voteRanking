"""El postulado tipo y la revisión de un catálogo antes de cargarlo.

Un postulado es un candidato del catálogo con su etiqueta completa:

- `name`: el título oficial (lo que se lee primero).
- `description`: el lema, un texto breve y cuidado que es parte de su etiqueta.
- `attrs.postulado`: su imagen representativa, el acento de color de sus
  animaciones y su motivo de sonido (docs/POSTULADO_TIPO.md).

Su lugar en el glosario de la organización no se guarda aquí: son sus
relaciones en la red (pertenece a una categoría, clase o tipo) y los temas
en los que compite, incluidas sus dimensiones hermanas.

Este módulo no toca la base: revisa un catálogo en JSON y devuelve la lista
de problemas. `seed` lo usa antes de cargar, y `check` lo corre sin base.
Los campos de `attrs.postulado` son todos opcionales: un candidato sin ellos
(como los del catálogo de ejemplo) sigue siendo válido.
"""

from __future__ import annotations

import re

from .paradigma import GRAND_RANKING, REGIONS

SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
COLOR = re.compile(r"^#[0-9A-Fa-f]{6}$")

NODE_KINDS = {"galaxy", "category", "class", "type", "cohort", "candidate", "dimension"}
# De qué clases de nodo puede colgar un tema: lo mismo que `node_kinds.holds_topics`
# en la base (migración 0034). Otra capa que admita temas se suma en los dos lados.
TOPIC_KINDS = {"category"}
EDGE_TYPES = {"belongs-to": True, "connected-to": False}  # True: jerarquía, no admite ciclos
STATUSES = {"proposal", "curation", "voting", "consolidated", "archived"}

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


def _categoria(where: str, category: str | None, kind_of: dict[str, str],
               edges: list[dict], problems: list[str]) -> None:
    """Todo tema cuelga de una categoría, y esa categoría vive en una galaxia."""
    if not category:
        problems.append(f"{where}: le falta su categoría (category)")
    elif category not in kind_of:
        problems.append(f"{where}: no existe su categoría {category!r}")
    elif kind_of[category] not in TOPIC_KINDS:
        problems.append(f"{where}: {category!r} es {kind_of[category]}, y un tema cuelga de una categoría")
    elif not any(e.get("type") == "belongs-to" and e.get("from") == category and kind_of.get(e.get("to")) == "galaxy"
                 for e in edges):
        problems.append(f"{where}: su categoría {category!r} no está en ninguna galaxia")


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
        if node.get("kind") == "candidate":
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

    # Los temas principales que agrupan a sus hermanos por región.
    groups = {r["main"] for r in data.get("topics", []) if r.get("main") and r.get("region")}
    topics: dict[str, dict] = {}
    for r in data.get("topics", []):
        slug = r.get("slug", "")
        where = f"tema {slug}"
        if not SLUG.match(slug):
            problems.append(f"{where}: slug inválido")
        if slug in topics:
            problems.append(f"{where}: está repetido")
        topics[slug] = r
        if slug != GRAND_RANKING:  # el Gran Ranking ordena categorías: no cuelga de una
            _categoria(where, r.get("category"), kind_of, edges, problems)
        if not r.get("title"):
            problems.append(f"{where}: falta su título")
        if r.get("status", "proposal") not in STATUSES:
            problems.append(f"{where}: etapa {r.get('status')!r} desconocida")
        cands = [c if isinstance(c, str) else c.get("node") for c in r.get("candidates", [])]
        if slug in groups:
            # El que agrupa a sus hermanos por región suma sus votos: no lleva
            # candidatos ni temporadas propias (docs/REGIONES.md).
            if cands or r.get("seasons") or "season_plan" in r or r.get("members_from"):
                problems.append(f"{where}: agrupa a sus hermanos por región, "
                                "así que no lleva candidatos ni temporadas propias")
        elif len(cands) < MIN_CANDIDATOS and r.get("members_from") != "categories":  # el Gran Ranking se llena solo
            problems.append(f"{where}: necesita al menos {MIN_CANDIDATOS} candidatos")
        if len(set(cands)) != len(cands):
            problems.append(f"{where}: tiene candidatos repetidos")
        for c in cands:
            if kind_of.get(c) != "candidate":
                problems.append(f"{where}: {c!r} no es un candidato del catálogo")
        _presentacion(where, r.get("presentacion") or {}, problems)

    # Las familias: un hermano dice su tema principal y su dimensión o su región.
    order = {slug: i for i, slug in enumerate(topics)}
    seen: set[tuple[str, str]] = set()
    for slug, r in topics.items():
        where = f"tema {slug}"
        main, dimension, region = r.get("main"), r.get("dimension"), r.get("region")
        if dimension and region:
            problems.append(f"{where}: las regiones y las dimensiones no se mezclan")
        if dimension and kind_of.get(dimension) != "dimension":
            problems.append(f"{where}: {dimension!r} no es una dimensión")
        if region and region not in REGIONS and kind_of.get(region) != "region":
            problems.append(f"{where}: no existe la región {region!r}")
        if slug in groups and (main or region or dimension):
            problems.append(f"{where}: agrupa a otros por región, así que no es hermano de otro")
        if not main:
            if dimension:
                problems.append(f"{where}: una dimensión necesita su tema principal")
            continue
        if not dimension and not region:
            problems.append(f"{where}: un hermano dice su dimensión o su región")
        head = topics.get(main)
        if head is None:
            problems.append(f"{where}: no existe su tema principal {main!r}")
            continue
        if head.get("main"):
            problems.append(f"{where}: su tema principal es a su vez hermano de otro")
        if order[main] > order[slug]:
            problems.append(f"{where}: su tema principal va antes que él en el archivo")
        if (main, dimension or region or "") in seen:
            problems.append(f"{where}: su tema principal ya tiene un hermano de esa dimensión o región")
        seen.add((main, dimension or region or ""))
    return problems


def node_kinds(data: dict) -> dict[str, str]:
    """Los nodos de un catálogo, como slug -> clase (para revisar varios juntos)."""
    return {n["slug"]: n["kind"] for n in data.get("nodes", []) if "slug" in n and "kind" in n}
