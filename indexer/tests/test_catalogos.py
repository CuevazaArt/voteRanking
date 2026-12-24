"""Los catálogos precurados de la alpha y la revisión del postulado tipo.

Las primeras pruebas no necesitan base: revisan los archivos JSON. La última
los carga en un PostgreSQL de verdad para comprobar que la base los acepta.
"""

import copy
import json
from pathlib import Path

import pytest

from voteranking_indexer import catalog, postulado

CATALOGOS = Path(catalog.__file__).parent / "fundacion"
GRAN_RANKING = CATALOGOS / "gran-ranking.json"
ARCHIVOS = sorted(p for p in CATALOGOS.glob("*.json") if p != GRAN_RANKING)


def leer(path: Path) -> dict:
    return json.loads(path.read_text("utf-8"))


def test_hay_dos_catalogos():
    assert [p.name for p in ARCHIVOS] == ["cripto-y-codigo.json", "opinion-general.json"]


@pytest.mark.parametrize("path", ARCHIVOS, ids=lambda p: p.stem)
def test_cada_catalogo_esta_bien(path):
    assert postulado.check(leer(path)) == []


def test_el_gran_ranking_esta_bien():
    assert postulado.check(leer(GRAN_RANKING)) == []


def test_los_catalogos_no_chocan_entre_si_ni_con_el_ejemplo():
    # Los slugs de los nodos son únicos en toda la base: dos catálogos no
    # pueden usar el mismo slug para cosas distintas.
    known = postulado.node_kinds(catalog.example())
    for path in ARCHIVOS:
        data = leer(path)
        assert postulado.check(data, known) == []
        assert not set(postulado.node_kinds(data)) & set(known), path.name
        known.update(postulado.node_kinds(data))


@pytest.mark.parametrize("path", ARCHIVOS, ids=lambda p: p.stem)
def test_reglas_del_reglamento(path):
    data = leer(path)
    for r in data["rankings"]:
        # Catálogo precurado: entra directo a votación, sin deliberación, desde cero.
        assert r["status"] == "voting"
        assert r["ronda_fundadora"] == {"origen": "catalogo-precurado", "curada_por": "staff",
                                        "deliberacion": False, "votos_iniciales": 0}
        assert "season_plan" in r and "joined_at" not in r
        for c in r["candidates"]:
            assert isinstance(c, str), "todos entran juntos, al inicio de la temporada"
    for node in data["nodes"]:
        if node["kind"] == "candidato":
            p = node["attrs"]["postulado"]
            assert p["imagen"]["fuente"] in ("propia", "dominio-publico")


def test_cada_postulado_tiene_lugar_en_el_glosario():
    for path in ARCHIVOS:
        data = leer(path)
        padres = {e["from"] for e in data["edges"] if e["type"] == "pertenece-a"}
        compiten = {c for r in data["rankings"] for c in r["candidates"]}
        for node in data["nodes"]:
            if node["kind"] == "candidato":
                assert node["slug"] in padres, f"{node['slug']} no pertenece a ninguna categoría"
                assert node["slug"] in compiten, f"{node['slug']} no compite en ningún ranking"


def test_la_revision_detecta_problemas():
    base = {
        "nodes": [
            {"kind": "comunidad", "slug": "c"},
            {"kind": "categoria", "slug": "k", "name": "K"},
            {"kind": "candidato", "slug": "a", "name": "A"},
            {"kind": "candidato", "slug": "b", "name": "B"},
            {"kind": "dimension", "slug": "d", "name": "D"},
        ],
        "edges": [{"type": "pertenece-a", "from": "k", "to": "c"}],
        "rankings": [{"community": "c", "slug": "r", "title": "¿R?", "anchor": "k", "candidates": ["a", "b"]}],
    }
    assert postulado.check(base) == []

    def con(cambio):
        data = copy.deepcopy(base)
        cambio(data)
        return " | ".join(postulado.check(data))

    assert "al menos 2" in con(lambda d: d["rankings"][0].update(candidates=["a"]))
    assert "no es un candidato" in con(lambda d: d["rankings"][0].update(candidates=["a", "x"]))
    assert "slug" in con(lambda d: d["nodes"].append({"kind": "candidato", "slug": "Con Mayúsculas"}))
    assert "ciclo" in con(lambda d: d["edges"].extend([
        {"type": "pertenece-a", "from": "a", "to": "b"}, {"type": "pertenece-a", "from": "b", "to": "a"}]))
    assert "lema pasa" in con(lambda d: d["nodes"][2].update(description="x" * 141))
    assert "ranking general" in con(lambda d: d["rankings"].append(
        {"community": "c", "slug": "r2", "title": "¿R2?", "anchor": "k", "candidates": ["a", "b"],
         "dimension": "d", "general": "no-existe"}))
    # Todo tema cuelga de una categoría de su propia galaxia.
    assert "le falta su categoría" in con(lambda d: d["rankings"][0].pop("anchor"))
    assert "no existe su categoría 'x'" in con(lambda d: d["rankings"][0].update(anchor="x"))
    assert "es comunidad, y un tema cuelga" in con(lambda d: d["rankings"][0].update(anchor="c"))
    assert "no pertenece a 'c'" in con(lambda d: d["edges"].clear())
    assert "timbre" in con(lambda d: d["rankings"][0].update(presentacion={"sonido": {"timbre": "kazoo"}}))

    def listo_sin_textos(d):
        d["nodes"][2]["attrs"] = {"postulado": {"v": 0, "estado": "listo", "textos": "pendientes",
                                                "imagen": {"describe": "x", "fuente": "propia", "alt": ""}}}
    problemas = con(listo_sin_textos)
    assert "necesita su lema" in problemas
    assert "textos siguen pendientes" in problemas
    assert "texto alternativo" in problemas
    assert "ya existe como comunidad" in " | ".join(postulado.check(base, {"a": "comunidad"}))


def test_los_catalogos_se_cargan_en_la_base(pool):
    with pool.connection() as conn:
        for path in ARCHIVOS:
            catalog.load(conn, leer(path))
            catalog.load(conn, leer(path))  # repetir no duplica
        total = conn.execute("SELECT count(*) AS n FROM topics").fetchone()["n"]
        assert total == sum(len(leer(p)["rankings"]) for p in ARCHIVOS)
        miembros = conn.execute(
            "SELECT count(*) AS n FROM topic_candidates rc JOIN topics r ON r.id = rc.topic_id "
            "JOIN topic_galaxies c ON c.topic_id = r.id WHERE c.slug = 'languages' AND r.slug = 'best-programming-language'"
        ).fetchone()["n"]
        assert miembros == 18
        # La etiqueta del postulado se guarda con historia, no en el nodo.
        attrs = conn.execute("SELECT attrs FROM nodes WHERE slug = 'axolotl'").fetchone()["attrs"]
        assert "postulado" not in attrs
        etiqueta = catalog.current_card(conn, "axolotl")
        assert etiqueta["image"]["estado"] == "por-hacer"
        assert etiqueta["status"] == "draft" and etiqueta["source"] == "catalogo"
        # Cargar dos veces no inventa versiones.
        versiones = conn.execute("SELECT count(*) AS n FROM candidate_cards").fetchone()["n"]
        assert versiones == sum(
            1 for p in ARCHIVOS for n in leer(p)["nodes"] if "postulado" in (n.get("attrs") or {}))
        presentacion = conn.execute(
            "SELECT p.attrs FROM topic_presentations p JOIN topics r ON r.id = p.topic_id "
            "WHERE r.slug = 'best-programming-language' AND p.valid_to IS NULL").fetchone()["attrs"]
        assert presentacion["animacion"]["preset"] == "codigo-que-cae"
        # Las dimensiones son rankings hermanos de su general.
        hermanos = conn.execute(
            "SELECT count(*) AS n FROM topics d JOIN topics g ON g.id = d.main_topic_id AND d.dimension_id IS NOT NULL "
            "WHERE g.slug = 'best-programming-language'"
        ).fetchone()["n"]
        assert hermanos == 4
        # Nadie tiene votos: todo postulado empieza en cero.
        assert conn.execute("SELECT count(*) AS n FROM votes").fetchone()["n"] == 0
