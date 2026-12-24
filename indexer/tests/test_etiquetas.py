"""La etiqueta de cada postulado, con historia (migración 0006)."""

import psycopg
import pytest

from voteranking_indexer import catalog

from conftest import add_topic

POSTULADO = {
    "v": 0, "estado": "borrador", "textos": "pendientes",
    "imagen": {"describe": "Un ajolote sonriente", "alt": "", "fuente": "propia", "estado": "por-hacer"},
    "animacion": {"acento": "#13A3C9"},
    "sonido": {"motivo": [3, 5, 8]},
    "avisos": ["cultura-viva"],
}


def nodo(conn, attrs=None):
    catalog.add_node(conn, "comunidad", "nature")
    return catalog.add_node(conn, "candidato", "axolotl", "Ajolote", "", attrs)


def test_el_postulado_del_catalogo_se_vuelve_etiqueta(pool):
    with pool.connection() as conn:
        node_id = nodo(conn, {"postulado": POSTULADO, "otra": 1})
        etiqueta = catalog.current_label(conn, node_id)
        assert etiqueta["title"] == "Ajolote" and etiqueta["motto"] == ""
        assert etiqueta["sound"] == {"motivo": [3, 5, 8]}
        assert etiqueta["notices"] == ["cultura-viva"]
        assert etiqueta["meta"] == {"v": 0, "textos": "pendientes"}
        assert etiqueta["status"] == "draft"
        attrs = conn.execute("SELECT attrs FROM nodes WHERE id = %s", (node_id,)).fetchone()["attrs"]
        assert attrs == {"otra": 1}
        nodo(conn, {"postulado": POSTULADO, "otra": 1})  # repetir no crea otra versión
        assert conn.execute("SELECT count(*) AS n FROM candidate_labels").fetchone()["n"] == 1


def test_cada_cambio_es_una_version_nueva(pool):
    with pool.connection() as conn:
        node_id = nodo(conn, {"postulado": POSTULADO})
        primera = catalog.current_label(conn, node_id)["id"]
        segunda = catalog.set_label(
            conn, "axolotl",
            {"title": "El ajolote", "motto": "Sonríe en el lodo y vuelve a crecer.",
             "image": POSTULADO["imagen"], "status": "ready"},
            source="staff", reason="Textos oficiales")
        assert segunda != primera
        filas = conn.execute(
            "SELECT id, title, valid_to, source FROM candidate_labels WHERE node_id = %s ORDER BY id",
            (node_id,)).fetchall()
        assert [f["title"] for f in filas] == ["Ajolote", "El ajolote"]
        assert filas[0]["valid_to"] is not None and filas[1]["valid_to"] is None
        assert filas[1]["source"] == "staff"
        # El título visible del nodo sigue a la etiqueta; el slug no cambia.
        assert conn.execute("SELECT name FROM nodes WHERE id = %s", (node_id,)).fetchone()["name"] == "El ajolote"
        catalog.retire_label(conn, "axolotl")
        assert catalog.current_label(conn, "axolotl") is None


def test_la_historia_no_se_reescribe(pool):
    with pool.connection() as conn:
        nodo(conn, {"postulado": POSTULADO})
    for sql in ("UPDATE candidate_labels SET title = 'Otro'", "DELETE FROM candidate_labels"):
        with pytest.raises(psycopg.errors.RestrictViolation):
            with pool.connection() as conn:
                conn.execute(sql)


def test_una_etiqueta_lista_no_tiene_avisos_ni_lema_vacio(pool):
    with pytest.raises(psycopg.errors.CheckViolation):
        with pool.connection() as conn:
            nodo(conn, {"postulado": {**POSTULADO, "estado": "listo"}})


def test_la_presentacion_del_ranking_tiene_historia(pool):
    with pool.connection() as conn:
        nodo(conn)
        rid = add_topic(conn, "nature", "animal", "¿Cuál es el animal más asombroso?")
        primera = catalog.set_presentation(conn, rid, {"animacion": {"preset": "brote"}})
        assert catalog.set_presentation(conn, rid, {"animacion": {"preset": "brote"}}) == primera
        catalog.set_presentation(conn, rid, {"animacion": {"preset": "ola"}})
        vigentes = conn.execute(
            "SELECT attrs FROM ranking_presentations WHERE ranking_id = %s AND valid_to IS NULL", (rid,)
        ).fetchall()
        assert [v["attrs"]["animacion"]["preset"] for v in vigentes] == ["ola"]
