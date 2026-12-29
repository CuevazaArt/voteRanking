"""Pruebas de la herramienta que dibuja las imágenes propias.

Corren sin instalar nada:

    python -m unittest discover -s herramientas/imagenes -v
"""

from __future__ import annotations

import re
import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import categorias  # noqa: E402
import dibujar  # noqa: E402
import lienzo  # noqa: E402

SVG = "{http://www.w3.org/2000/svg}"
PERMITIDAS = {"svg", "title", "defs", "clipPath", "g", "path", "circle", "ellipse", "polygon"}


class Imagenes(unittest.TestCase):
    def test_los_archivos_son_lo_que_la_herramienta_dibuja(self):
        """Nadie editó un SVG a mano ni olvidó volver a correr la herramienta."""
        for slug in dibujar.IMAGENES:
            hoja, color, titulo = dibujar.dibujar(slug)
            archivo = dibujar.DESTINO / f"{slug}.svg"
            self.assertTrue(archivo.exists(), f"falta {archivo.name}: corre herramientas/imagenes/dibujar.py")
            self.assertEqual(archivo.read_text(encoding="utf-8"), hoja.svg(color, titulo), archivo.name)

    def test_no_hay_archivos_de_mas(self):
        en_disco = {ruta.stem for ruta in dibujar.DESTINO.glob("*")}
        self.assertEqual(en_disco, set(dibujar.IMAGENES))

    def test_las_categorias_son_lo_que_la_herramienta_dibuja(self):
        """Los dibujos del Gran Ranking salen de categorias.py, y no hay archivos de más."""
        self.assertEqual({ruta.stem for ruta in categorias.DESTINO.glob("*")}, set(categorias.CATEGORIAS))
        for slug in categorias.CATEGORIAS:
            texto = categorias.svg(slug)
            ET.fromstring(texto)
            self.assertEqual((categorias.DESTINO / f"{slug}.svg").read_text(encoding="utf-8"), texto, slug)

    def test_dibujar_dos_veces_da_lo_mismo(self):
        for slug in dibujar.IMAGENES:
            uno, color, titulo = dibujar.dibujar(slug)
            dos, _, _ = dibujar.dibujar(slug)
            self.assertEqual(uno.svg(color, titulo), dos.svg(color, titulo), slug)

    def test_cada_imagen_es_un_svg_sencillo_y_cerrado(self):
        for slug in dibujar.IMAGENES:
            hoja, color, titulo = dibujar.dibujar(slug)
            texto = hoja.svg(color, titulo)
            raiz = ET.fromstring(texto)
            self.assertEqual(raiz.tag, SVG + "svg")
            self.assertEqual(raiz.get("viewBox"), "0 0 240 240")
            self.assertEqual(raiz.find(SVG + "title").text, titulo)
            for pieza in raiz.iter():
                self.assertIn(pieza.tag.replace(SVG, ""), PERMITIDAS, f"{slug}: <{pieza.tag}>")
                for atributo in pieza.attrib:
                    self.assertFalse(atributo.startswith("on") or atributo.endswith("href"), f"{slug}: {atributo}")
            # Lo único que se nombra con url() es un recorte del propio archivo.
            for destino in re.findall(r"url\(([^)]*)\)", texto):
                self.assertTrue(destino.startswith("#"), f"{slug}: url({destino})")
            self.assertNotRegex(texto, r"\b(nan|inf)\b")

    def test_cada_imagen_lleva_la_hoja_de_papel_y_una_figura(self):
        camino = lienzo.camino_de_la_hoja()
        for slug in dibujar.IMAGENES:
            hoja, color, titulo = dibujar.dibujar(slug)
            texto = hoja.svg(color, titulo)
            self.assertIn(camino, texto, slug)
            self.assertRegex(color, r"^#[0-9a-f]{6}$")
            # Además del fondo y la hoja, la figura pone al menos tres piezas.
            piezas = len(re.findall(r"<(path|circle|ellipse|polygon)\b", texto))
            self.assertGreaterEqual(piezas, 5, slug)

    def test_los_nombres_de_archivo_son_slugs(self):
        for slug in dibujar.IMAGENES:
            self.assertRegex(slug, r"^[a-z0-9]+(-[a-z0-9]+)*$")


class Piezas(unittest.TestCase):
    def test_girar_y_espejo(self):
        x, y = lienzo.girar((10, 0), (0, 0), 90)
        self.assertAlmostEqual(x, 0, places=6)
        self.assertAlmostEqual(y, 10, places=6)
        vuelta = lienzo.girar(lienzo.girar((3, 4), (1, 2), 37), (1, 2), -37)
        self.assertAlmostEqual(vuelta[0], 3, places=6)
        self.assertAlmostEqual(vuelta[1], 4, places=6)
        self.assertEqual(lienzo.espejo([(100, 5), (120, 7)]), [(140, 5), (120, 7)])

    def test_la_hoja_cabe_en_su_caja(self):
        numeros = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", lienzo.camino_de_la_hoja())]
        self.assertTrue(all(0 <= n <= 240 for n in numeros))


if __name__ == "__main__":
    unittest.main()
