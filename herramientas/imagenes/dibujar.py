"""Dibuja las imágenes propias de los postulados, en estilo de papel picado.

Uso (desde la raíz del repo):

    python herramientas/imagenes/dibujar.py            # escribe los SVG de la web
    python herramientas/imagenes/dibujar.py --vista vista.png   # además, una lámina PNG para revisar (necesita Pillow)

Cada figura es una función que pone piezas en un Lienzo (lienzo.py). Son
dibujos originales del proyecto (fuente "propia" en docs/POSTULADO_TIPO.md):
nada de logotipos, personajes, fotos ni personas reales. El texto alternativo
de cada una vive en frontend/lib/imagenes.ts.

Para sumar una imagen: escribe su función, regístrala en IMAGENES, corre este
archivo y añade su entrada en frontend/lib/imagenes.ts.
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lienzo import (  # noqa: E402
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, arco, espejo, girar, hoja,
)

RAIZ = Path(__file__).resolve().parents[2]
DESTINO = RAIZ / "frontend" / "public" / "candidates"

CX, CY = 120.0, 110.0


def _estrellas(l: Lienzo, lugares) -> None:
    for x, y, r in lugares:
        l.destello(x, y, r)


# ---------------------------------------------------------------- planetas

def planeta_mercurio(l: Lienzo) -> None:
    l.circulo(CX, CY, 50, TENUE)
    l.dentro_de(CX, CY, 50)
    l.circulo(150, 138, 44, "#a99bd0")  # la sombra del lado de la noche
    for x, y, r in ((100, 92, 11), (134, 84, 6), (128, 118, 14), (96, 130, 7), (150, 112, 5), (112, 150, 6)):
        l.circulo(x, y, r, "#8f80bd")
        l.circulo(x - r * 0.18, y - r * 0.18, r * 0.72, "#b5a8d8")
    l.fuera()
    _estrellas(l, ((62, 70, 6), (182, 62, 5), (176, 168, 6)))


def venus(l: Lienzo) -> None:
    l.circulo(CX, CY, 56, CEMPASUCHIL)
    l.dentro_de(CX, CY, 56)
    for y, ancho, sube in ((78, 9, -8), (100, 12, 6), (124, 10, -6), (146, 9, 8)):
        l.trazo([(56, y + sube), (92, y - sube), (130, y + sube * 0.6), (186, y - sube)], "#ffe0a3", ancho)
    l.trazo([(60, 112), (100, 116), (140, 108), (182, 114)], MANDARINA, 5)
    l.fuera()
    _estrellas(l, ((58, 58, 6), (186, 160, 6)))


def tierra(l: Lienzo) -> None:
    l.circulo(CX, CY, 60, CIELO)
    l.dentro_de(CX, CY, 60)
    l.forma([(70, 70), (96, 60), (112, 74), (104, 92), (112, 112), (98, 134), (84, 118), (72, 98)], NOPAL)
    l.forma([(132, 96), (156, 90), (176, 104), (172, 132), (150, 150), (136, 134), (140, 116)], LIMA)
    l.forma([(96, 150), (118, 152), (124, 170), (104, 176)], NOPAL)
    l.elipse(CX, 52, 30, 8, PAPEL)
    l.elipse(CX, 170, 26, 6, PAPEL)
    l.trazo([(120, 76), (146, 72), (166, 80)], PAPEL, 6)
    l.trazo([(66, 142), (84, 148)], PAPEL, 6)
    l.fuera()
    _estrellas(l, ((54, 56, 5), (190, 150, 6)))
    l.circulo(186, 58, 9, PAPEL)  # la Luna


def marte(l: Lienzo) -> None:
    l.circulo(CX, CY, 56, SANDIA)
    l.dentro_de(CX, CY, 56)
    l.forma([(74, 96), (100, 86), (128, 96), (150, 90), (164, 106), (140, 118), (112, 112), (88, 120)], "#d9506a")
    l.forma([(98, 140), (124, 132), (146, 142), (130, 156), (106, 154)], "#d9506a")
    l.elipse(CX, 58, 26, 9, PAPEL)
    l.circulo(150, 132, 5, "#ffa08f")
    l.circulo(92, 104, 4, "#ffa08f")
    l.fuera()
    _estrellas(l, ((60, 160, 6), (184, 60, 6)))
    l.circulo(64, 62, 4, TENUE)  # sus dos lunas
    l.circulo(190, 150, 3, TENUE)


def jupiter(l: Lienzo) -> None:
    l.circulo(CX, CY, 62, "#ffe0a3")
    l.dentro_de(CX, CY, 62)
    for y, alto, color in ((62, 12, MANDARINA), (84, 8, CEMPASUCHIL), (104, 14, "#ffc98a"), (126, 16, MANDARINA), (150, 10, CEMPASUCHIL), (166, 8, MANDARINA)):
        l.trazo([(50, y + 2), (96, y - 2), (144, y + 2), (190, y - 2)], color, alto)
    l.elipse(142, 128, 15, 9, ROSA)  # la Gran Mancha Roja
    l.elipse(142, 128, 8, 4, "#ff8fc2")
    l.fuera()
    _estrellas(l, ((50, 52, 5),))


def saturno(l: Lienzo) -> None:
    giro = -16
    l.trazo(arco(CX, CY, 78, 19, 180, 360, giro), PAPEL, 9, suave=False)  # el anillo, por detrás
    l.trazo(arco(CX, CY, 66, 13, 180, 360, giro), ROSA, 4, suave=False)
    l.circulo(CX, CY, 44, CEMPASUCHIL)
    l.dentro_de(CX, CY, 44)
    l.trazo([(70, 96), (120, 90), (170, 96)], MANDARINA, 9)
    l.trazo([(70, 128), (120, 134), (170, 128)], "#ffe0a3", 8)
    l.fuera()
    l.trazo(arco(CX, CY, 78, 19, 0, 180, giro), PAPEL, 9, suave=False)  # el anillo, por delante
    l.trazo(arco(CX, CY, 66, 13, 0, 180, giro), ROSA, 4, suave=False)
    _estrellas(l, ((66, 56, 6), (176, 172, 6), (184, 66, 4)))


def urano(l: Lienzo) -> None:
    giro = 78
    l.trazo(arco(CX, CY, 76, 15, 180, 360, giro), PAPEL, 4, suave=False)
    l.circulo(CX, CY, 50, "#9ff0e6")
    l.dentro_de(CX, CY, 50)
    l.circulo(104, 96, 40, "#c4f7f0")
    l.fuera()
    l.trazo(arco(CX, CY, 76, 15, 0, 180, giro), PAPEL, 4, suave=False)
    _estrellas(l, ((60, 150, 6), (186, 76, 6)))


def neptuno(l: Lienzo) -> None:
    l.circulo(CX, CY, 54, "#4f8cff")
    l.dentro_de(CX, CY, 54)
    l.trazo([(62, 86), (100, 80), (140, 88), (178, 82)], CIELO, 12)
    l.trazo([(62, 140), (104, 146), (146, 138), (180, 144)], CIELO, 9)
    l.elipse(102, 116, 15, 9, "#2f55c9", -10)  # la Gran Mancha Oscura
    l.trazo([(118, 102), (140, 100), (156, 106)], PAPEL, 4)
    l.trazo([(90, 132), (106, 134)], PAPEL, 3)
    l.fuera()
    _estrellas(l, ((58, 58, 6), (184, 158, 6), (186, 70, 4)))


def pluton(l: Lienzo) -> None:
    l.circulo(CX, CY, 44, "#e9c9a6")
    l.dentro_de(CX, CY, 44)
    l.circulo(86, 84, 26, "#c99a78")
    # El corazón claro de su superficie.
    l.forma([(124, 150), (98, 124), (96, 106), (108, 98), (124, 108), (140, 98), (152, 106), (150, 124)], PAPEL)
    l.fuera()
    _estrellas(l, ((60, 62, 6), (182, 66, 5), (174, 164, 7), (66, 158, 4)))


# ---------------------------------------------------------------- animales

def pulpo(l: Lienzo) -> None:
    oscuro = "#e0408c"
    brazos = [
        [(144, 112), (170, 118), (186, 138), (178, 158), (164, 152)],
        [(140, 120), (158, 140), (168, 164), (154, 180), (144, 168)],
        [(132, 126), (142, 150), (140, 174), (126, 186)],
        [(124, 128), (126, 150), (120, 168)],
    ]
    for brazo in brazos:
        l.trazo(brazo, ROSA, 11)
        l.trazo(espejo(brazo), ROSA, 11)
    l.elipse(CX, 92, 38, 42, ROSA)
    l.dentro_de(CX, 92, 60)
    l.elipse(104, 70, 9, 5, "#ff8fc2", -30)
    l.fuera()
    for x in (104, 136):
        l.circulo(x, 104, 8, PAPEL)
        l.circulo(x + (1.5 if x < CX else -1.5), 105, 4, NOCHE)
    l.trazo([(112, 120), (120, 124), (128, 120)], oscuro, 3)
    for x, y in ((62, 66), (182, 84), (70, 150)):  # burbujas
        l.circulo(x, y, 5, TURQUESA)
        l.circulo(x, y, 2.6, NOCHE)


def mariposa_monarca(l: Lienzo) -> None:
    arriba = [(124, 104), (140, 70), (176, 52), (198, 70), (188, 100), (158, 114), (128, 114)]
    abajo = [(126, 114), (160, 116), (184, 136), (176, 164), (150, 170), (132, 146)]
    for ala in (arriba, abajo):
        for puntos in (ala, espejo(ala)):
            l.forma(puntos, MANDARINA)
    venas = [[(126, 108), (176, 60)], [(126, 110), (192, 86)], [(128, 114), (180, 104)],
             [(128, 118), (178, 144)], [(128, 120), (156, 164)]]
    for vena in venas:
        l.trazo(vena, NOCHE, 3, suave=False)
        l.trazo(espejo(vena), NOCHE, 3, suave=False)
    orilla_arriba = [(150, 62), (176, 52), (198, 70), (190, 98)]
    orilla_abajo = [(180, 130), (178, 162), (152, 170)]
    for orilla in (orilla_arriba, orilla_abajo):
        for puntos in (orilla, espejo(orilla)):
            l.trazo(puntos, NOCHE, 9)
    lunares = [(160, 58), (176, 53), (190, 61), (197, 74), (193, 89), (182, 136), (181, 150), (173, 163), (160, 169)]
    for x, y in lunares:
        l.circulo(x, y, 2.4, PAPEL)
        l.circulo(240 - x, y, 2.4, PAPEL)
    l.elipse(CX, 116, 5.5, 30, TENUE)
    l.circulo(CX, 84, 6, TENUE)
    for antena in ([(118, 80), (110, 62), (100, 54)],):
        l.trazo(antena, TENUE, 2.5)
        l.trazo(espejo(antena), TENUE, 2.5)
    l.circulo(100, 54, 3, TENUE)
    l.circulo(140, 54, 3, TENUE)


def ajolote(l: Lienzo) -> None:
    piel = "#ffa9cf"
    branquia = "#ff4f9a"
    ramas = [[(160, 96), (184, 78), (192, 62)], [(164, 108), (192, 104), (204, 96)], [(160, 120), (184, 130), (196, 142)]]
    for rama in ramas:
        l.trazo(rama, branquia, 9)
        l.trazo(espejo(rama), branquia, 9)
    l.elipse(CX, 158, 26, 24, piel)  # el cuerpo
    for brazo in ([(142, 160), (158, 170), (164, 180)],):
        l.trazo(brazo, piel, 8)
        l.trazo(espejo(brazo), piel, 8)
    l.elipse(CX, 110, 50, 36, piel)  # la cabeza
    for x in (96, 144):
        l.circulo(x, 104, 5.5, NOCHE)
        l.circulo(x - 1.6, 102.4, 1.7, PAPEL)
    l.trazo([(102, 122), (120, 131), (138, 122)], NOCHE, 3.5)
    l.elipse(84, 118, 7, 4, "#ff8fc2")
    l.elipse(156, 118, 7, 4, "#ff8fc2")
    for x, y in ((66, 170), (176, 56)):
        l.circulo(x, y, 4, TURQUESA)
        l.circulo(x, y, 2, NOCHE)


def ballena_azul(l: Lienzo) -> None:
    cuerpo = [(42, 112), (54, 90), (88, 78), (128, 82), (160, 98), (180, 100), (194, 80), (202, 96), (196, 108),
              (204, 124), (188, 120), (174, 116), (148, 132), (104, 142), (62, 136)]
    l.forma(cuerpo, CIELO)
    l.forma([(50, 122), (80, 128), (116, 130), (146, 124), (148, 132), (104, 142), (62, 136)], "#c8e6ff")  # la panza clara
    l.forma([(98, 130), (112, 152), (124, 136)], "#3f8fe6")  # la aleta
    l.circulo(66, 104, 4, NOCHE)
    l.circulo(64.8, 102.8, 1.3, PAPEL)
    for chorro in ([(84, 74), (80, 60), (70, 52)], [(88, 74), (92, 58), (102, 50)]):
        l.trazo(chorro, PAPEL, 4)
    l.circulo(86, 46, 3, PAPEL)
    for y, corrido in ((166, 0), (180, 14)):
        l.trazo([(60 + corrido, y), (76 + corrido, y - 5), (92 + corrido, y), (108 + corrido, y - 5), (124 + corrido, y),
                 (140 + corrido, y - 5), (156 + corrido, y)], TURQUESA, 4)


def colibri(l: Lienzo) -> None:
    # De perfil, mirando a la izquierda, con el pico hacia una flor.
    l.poligono(hoja((150, 118), (196, 150), 22), NOPAL)  # la cola
    l.poligono(hoja((140, 100), (176, 50), 26), TURQUESA)  # el ala de atrás
    l.forma([(96, 96), (112, 84), (136, 90), (156, 110), (158, 128), (140, 136), (116, 128), (100, 112)], NOPAL)  # cuerpo
    l.forma([(104, 110), (122, 112), (136, 126), (120, 128), (106, 120)], ROSA)  # la garganta
    l.poligono(hoja((132, 100), (150, 42), 24), LIMA)  # el ala de adelante
    l.circulo(104, 96, 12, NOPAL)  # la cabeza
    l.circulo(101, 94, 3, NOCHE)
    l.circulo(100.2, 93.2, 1, PAPEL)
    l.trazo([(94, 98), (60, 106)], PAPEL, 3, suave=False)  # el pico
    # La flor.
    for grados in range(0, 360, 72):
        l.circulo(*girar((52, 118), (52, 130), grados), 7, CEMPASUCHIL)
    l.circulo(52, 130, 5, MANDARINA)
    l.trazo([(52, 142), (56, 162), (52, 182)], LIMA, 4)


# ------------------------------------------------------------------ flores

def girasol(l: Lienzo) -> None:
    for i in range(16):
        l.poligono(hoja(girar((CX, CY - 24), (CX, CY), i * 22.5 + 11.25), girar((CX, CY - 66), (CX, CY), i * 22.5 + 11.25), 17), MANDARINA)
    for i in range(16):
        l.poligono(hoja(girar((CX, CY - 22), (CX, CY), i * 22.5), girar((CX, CY - 72), (CX, CY), i * 22.5), 18), CEMPASUCHIL)
    l.circulo(CX, CY, 30, SOMBRA)
    l.circulo(CX, CY, 21, "#7a4a12")
    for anillo, cuantos, r in ((25.5, 18, 2.2), (15, 10, 2.2), (6, 5, 2)):
        for i in range(cuantos):
            l.circulo(*girar((CX, CY - anillo), (CX, CY), i * 360 / cuantos), r, CEMPASUCHIL)


def dalia(l: Lienzo) -> None:
    capas = ((14, 34, 74, 20, "#ff3f93", 0), (12, 22, 56, 19, ROSA, 15), (10, 12, 40, 16, "#ff8fc2", 0), (8, 4, 24, 12, "#ffc2de", 22.5))
    for cuantos, desde, hasta, ancho, color, corrido in capas:
        for i in range(cuantos):
            grados = i * 360 / cuantos + corrido
            l.poligono(hoja(girar((CX, CY - desde), (CX, CY), grados), girar((CX, CY - hasta), (CX, CY), grados), ancho, panza=0.6), color)
    l.circulo(CX, CY, 7, CEMPASUCHIL)


def flor_de_loto(l: Lienzo) -> None:
    base = (CX, 150)
    for grados, largo, ancho, color in ((-72, 62, 30, "#ff3f93"), (72, 62, 30, "#ff3f93"), (-44, 74, 32, ROSA), (44, 74, 32, ROSA),
                                        (-20, 84, 32, "#ff8fc2"), (20, 84, 32, "#ff8fc2"), (0, 90, 34, "#ffc2de")):
        l.poligono(hoja(base, girar((CX, 150 - largo), base, grados), ancho, panza=0.7), color)
    l.elipse(CX, 160, 62, 12, NOPAL)  # la hoja sobre el agua
    l.elipse(CX, 158, 40, 6, LIMA)
    for y, corrido in ((178, -8), (188, 8)):
        l.trazo([(76 + corrido, y), (98 + corrido, y - 4), (120 + corrido, y), (142 + corrido, y - 4), (164 + corrido, y)], TURQUESA, 3.5)
    _estrellas(l, ((62, 66, 5), (180, 60, 6)))


# ------------------------------------------------------------------ frutas

def sandia(l: Lienzo) -> None:
    cx, cy = CX, 84
    for r, color in ((70, NOPAL), (62, PAPEL), (56, "#ff5a6e")):
        l.poligono(arco(cx, cy, r, r, 0, 180, pasos=48), color)
    for x, y, grados in ((92, 100, 20), (120, 98, 0), (148, 100, -20), (104, 120, 12), (136, 120, -12), (120, 128, 0)):
        l.poligono(hoja(girar((x, y - 5), (x, y), grados), girar((x, y + 5), (x, y), grados), 6), NOCHE)
    # Una rebanada más, al lado.
    punta = (120, 190)
    l.poligono([punta, (96, 158), (144, 158)], "#ff5a6e")
    l.trazo([(96, 158), (144, 158)], NOPAL, 6, suave=False)
    l.circulo(120, 172, 2.4, NOCHE)


def fresa(l: Lienzo) -> None:
    l.forma([(120, 178), (92, 146), (80, 110), (92, 88), (120, 84), (148, 88), (160, 110), (148, 146)], "#ff4d6d")
    for x, y in ((104, 108), (136, 108), (120, 122), (98, 130), (142, 130), (110, 146), (130, 146), (120, 162), (120, 100)):
        l.poligono(hoja((x, y - 4), (x, y + 4), 5), PAPEL)
    for grados in (-70, -35, 0, 35, 70):
        l.poligono(hoja((CX, 88), girar((CX, 60), (CX, 88), grados), 16), NOPAL)
    l.trazo([(CX, 80), (122, 62), (130, 50)], LIMA, 5)


def aguacate(l: Lienzo) -> None:
    pera = [(120, 44), (140, 58), (150, 92), (164, 130), (152, 166), (120, 180), (88, 166), (76, 130), (90, 92), (100, 58)]
    l.forma(pera, "#2f8f55")
    adentro = [(CX + (x - CX) * 0.82, 116 + (y - 116) * 0.84) for x, y in pera]
    l.forma(adentro, "#d7ef7e")
    l.forma([(CX + (x - CX) * 0.66, 118 + (y - 118) * 0.7) for x, y in pera], "#eef8a8")
    l.circulo(CX, 136, 23, SOMBRA)
    l.circulo(CX, 136, 18, "#c98416")
    l.elipse(113, 129, 6, 3.5, "#e6a53a", -35)


IMAGENES = {
    # slug del postulado: (color de la hoja, título que se guarda en el archivo, figura)
    "mercury-planet": (LIMA, "Mercurio", planeta_mercurio),
    "venus": (ROSA, "Venus", venus),
    "earth": (CEMPASUCHIL, "La Tierra", tierra),
    "mars": (TURQUESA, "Marte", marte),
    "jupiter": (JACARANDA, "Júpiter", jupiter),
    "saturn": (TURQUESA, "Saturno", saturno),
    "uranus": (ROSA, "Urano", urano),
    "neptune": (LIMA, "Neptuno", neptuno),
    "pluto": (JACARANDA, "Plutón", pluton),
    "octopus": (TURQUESA, "Pulpo", pulpo),
    "monarch-butterfly": (LIMA, "Mariposa monarca", mariposa_monarca),
    "axolotl": (JACARANDA, "Ajolote", ajolote),
    "blue-whale": (CEMPASUCHIL, "Ballena azul", ballena_azul),
    "hummingbird": (ROSA, "Colibrí", colibri),
    "sunflower": (TURQUESA, "Girasol", girasol),
    "dahlia": (LIMA, "Dalia", dalia),
    "lotus-flower": (CEMPASUCHIL, "Flor de loto", flor_de_loto),
    "watermelon": (JACARANDA, "Sandía", sandia),
    "strawberry": (TURQUESA, "Fresa", fresa),
    "avocado": (ROSA, "Aguacate", aguacate),
}

# Los dibujos de los candidatos fundadores, del banco de contenido (candidatos.py).
import candidatos  # noqa: E402

for _slug in candidatos.PUBLICADAS:
    _f = candidatos.FIGURAS[_slug]
    IMAGENES[_slug] = (_f["color"], _f["titulo"], _f["figura"])


def dibujar(slug: str) -> tuple[Lienzo, str, str]:
    color, titulo, figura = IMAGENES[slug]
    lienzo = Lienzo()
    figura(lienzo)
    return lienzo, color, titulo


def lamina(ruta: Path, lado: int = 240, columnas: int = 5) -> None:
    """Una lámina con todas las imágenes sobre el fondo de noche, para revisarlas."""
    from PIL import Image

    slugs = list(IMAGENES)
    filas = math.ceil(len(slugs) / columnas)
    margen = 12
    hoja_ = Image.new("RGBA", (columnas * (lado + margen) + margen, filas * (lado + margen) + margen),
                      (0x25, 0x1D, 0x45, 255))
    for i, slug in enumerate(slugs):
        lienzo, color, _ = dibujar(slug)
        imagen = lienzo.png(color, lado)
        hoja_.alpha_composite(imagen, (margen + (i % columnas) * (lado + margen), margen + (i // columnas) * (lado + margen)))
    hoja_.convert("RGB").save(ruta)


def main() -> None:
    opciones = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    opciones.add_argument("--vista", type=Path, help="guarda además una lámina PNG con todas las imágenes")
    opciones.add_argument("--solo-vista", action="store_true", help="no escribe los SVG")
    args = opciones.parse_args()
    if not args.solo_vista:
        DESTINO.mkdir(parents=True, exist_ok=True)
        for slug in IMAGENES:
            lienzo, color, titulo = dibujar(slug)
            (DESTINO / f"{slug}.svg").write_text(lienzo.svg(color, titulo), encoding="utf-8")
        print(f"{len(IMAGENES)} imágenes en {DESTINO.relative_to(RAIZ)}")
    if args.vista:
        lamina(args.vista)
        print(f"Lámina en {args.vista}")


if __name__ == "__main__":
    main()
