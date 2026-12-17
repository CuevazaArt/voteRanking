"""Sonidos, estaciones y días: sonido-mas-bonito, mejor-estacion-del-ano, mejor-dia-de-la-semana.

Los días van sin el nombre escrito: una hoja de calendario con la columna del día marcada
(lunes primero), para que sirva igual en los seis idiomas.
"""

from __future__ import annotations

import math

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, girar, hoja,
)
from registro import registrar
from figuras_cielo import mezcla

CX, CY = 120.0, 110.0


def _ventana(l: Lienzo, color: str) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)


def _ondas(l: Lienzo, x: float, y: float, angulo: float, color: str = PAPEL, n: int = 3, r0: float = 8, paso: float = 7,
           abre: float = 70, ancho: float = 3) -> None:
    """Arcos de sonido que salen de (x, y) hacia `angulo`."""
    for i in range(n):
        r = r0 + i * paso
        l.trazo([(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)))
                 for a in range(int(angulo - abre / 2), int(angulo + abre / 2) + 1, 5)], color, ancho)


def _casita(l: Lienzo, x: float, y: float, k: float, pared: str, techo: str, ventana: str) -> None:
    l.poligono([(x - 26 * k, y), (x + 26 * k, y), (x + 26 * k, y - 30 * k), (x - 26 * k, y - 30 * k)], pared)
    l.poligono([(x - 34 * k, y - 28 * k), (x, y - 56 * k), (x + 34 * k, y - 28 * k)], techo)
    l.poligono([(x - 18 * k, y - 22 * k), (x - 4 * k, y - 22 * k), (x - 4 * k, y - 10 * k), (x - 18 * k, y - 10 * k)], ventana)
    l.poligono([(x + 6 * k, y), (x + 18 * k, y), (x + 18 * k, y - 20 * k), (x + 6 * k, y - 20 * k)], mezcla(pared, "#000000", 0.35))


# ------------------------------------------------------------------ sonidos

def lluvia_en_el_techo(l: Lienzo) -> None:
    _ventana(l, "#2d3a6b")
    for x, y, r in ((70, 52, 22), (100, 42, 26), (136, 46, 24), (168, 56, 20)):
        l.circulo(x, y, r, "#5a6694")
    l.forma([(20, 168), (120, 160), (230, 166), (230, 220), (10, 220)], "#2e5a3a")
    for i in range(22):
        x = 40 + (i * 37) % 160
        y = 70 + (i * 53) % 90
        l.trazo([(x, y), (x - 3, y + 9)], CIELO, 2, suave=False)
    _casita(l, 120, 168, 1.2, "#f2d3a2", SANDIA, CEMPASUCHIL)
    # Gotas que rebotan en el techo y el sonido que sale a los lados.
    for x, y in ((100, 118), (120, 104), (140, 118), (110, 112), (132, 110)):
        l.trazo([(x - 5, y - 2), (x - 8, y - 7)], PAPEL, 2, suave=False)
        l.trazo([(x + 5, y - 2), (x + 8, y - 7)], PAPEL, 2, suave=False)
    l.fuera()
    _ondas(l, 76, 140, 180, PAPEL, 3, 8, 7, 60, 3)
    _ondas(l, 164, 140, 0, PAPEL, 3, 8, 7, 60, 3)


def olas_del_mar(l: Lienzo) -> None:
    _ventana(l, "#3f8fe6")
    l.circulo(170, 64, 14, "#ffe0a3")
    l.forma([(20, 120), (80, 112), (140, 118), (230, 110), (230, 220), (10, 220)], "#1f5fb8")
    # La ola que se enrosca.
    l.forma([(30, 176), (60, 140), (96, 112), (130, 108), (150, 122), (140, 136), (124, 130), (110, 140), (120, 170), (150, 190), (40, 200)], TURQUESA)
    l.forma([(114, 116), (132, 112), (146, 122), (138, 130), (126, 124)], "#8ff0e4")
    for x, y, r in ((128, 106, 5), (140, 104, 4), (150, 112, 4), (118, 108, 3)):
        l.circulo(x, y, r, PAPEL)
    l.forma([(20, 186), (90, 176), (160, 184), (230, 172), (230, 220), (10, 220)], "#f2d3a2")
    l.trazo([(40, 180), (90, 172), (150, 180), (200, 170)], PAPEL, 4)
    _ondas(l, 160, 140, -30, PAPEL, 3, 10, 8, 70, 3)
    l.fuera()


def risa_de_bebe(l: Lienzo) -> None:
    _ventana(l, "#3b2f6b")
    piel, mejilla = "#f6c49a", "#ff9fa8"
    l.elipse(120, 196, 46, 30, CIELO)  # la ropita
    l.circulo(120, 116, 48, piel)
    l.circulo(74, 116, 9, piel)
    l.circulo(166, 116, 9, piel)
    l.trazo([(116, 70), (122, 62), (130, 66), (126, 72)], "#a0663a", 4)  # el rizo
    for x in (100, 140):  # ojos felices
        l.trazo([(x - 9, 110), (x, 101), (x + 9, 110)], "#3a2418", 4.2)
    for x in (92, 148):
        l.elipse(x, 126, 9, 6, mejilla)
    l.forma([(100, 130), (140, 130), (134, 148), (120, 154), (106, 148)], "#7a2a3a")
    l.forma([(108, 144), (120, 140), (132, 144), (120, 152)], "#ff7a8a")
    l.fuera()
    _ondas(l, 66, 108, 180, CEMPASUCHIL, 3, 12, 8, 60, 3.4)
    _ondas(l, 174, 108, 0, CEMPASUCHIL, 3, 12, 8, 60, 3.4)


def crepitar_del_fuego(l: Lienzo) -> None:
    _ventana(l, "#1d1840")
    for x, y, r in ((60, 60, 1.6), (180, 70, 1.4), (90, 40, 1.2), (160, 44, 1.6), (50, 110, 1.2), (190, 120, 1.4)):
        l.circulo(x, y, r, TENUE)
    l.circulo(120, 150, 70, "#2a1d3a")
    l.forma([(20, 178), (230, 172), (230, 220), (10, 220)], "#120d28")
    l.fuera()
    l.forma([(120, 168), (92, 152), (88, 120), (104, 96), (110, 70), (126, 98), (140, 84), (150, 120), (148, 152)], MANDARINA)
    l.forma([(120, 166), (104, 152), (104, 130), (116, 112), (122, 126), (132, 116), (136, 150)], CEMPASUCHIL)
    l.elipse(120, 154, 9, 12, "#ffe08a")
    for a, b in (((84, 176), (156, 160)), ((84, 160), (156, 176))):
        l.trazo([a, b], "#8a5a2a", 10)
    for x, y in ((140, 70), (100, 60), (152, 56), (118, 46)):
        l.circulo(x, y, 2.6, CEMPASUCHIL)
    _ondas(l, 156, 112, -25, PAPEL, 3, 12, 8, 60, 3)
    _ondas(l, 84, 112, 205, PAPEL, 3, 12, 8, 60, 3)


def _pajarito(l: Lienzo, x: float, y: float, color: str, mira: int = 1) -> None:
    l.elipse(x, y, 12, 9, color)
    l.circulo(x + 9 * mira, y - 7, 7, color)
    l.poligono([(x + 15 * mira, y - 8), (x + 22 * mira, y - 6), (x + 15 * mira, y - 4)], CEMPASUCHIL)
    l.circulo(x + 11 * mira, y - 9, 1.6, NOCHE)
    l.poligono([(x - 10 * mira, y - 2), (x - 22 * mira, y - 8), (x - 20 * mira, y + 2)], mezcla(color, "#000000", 0.25))
    l.elipse(x - 1 * mira, y + 1, 7, 4, mezcla(color, "#ffffff", 0.35), -10 * mira)


def _nota(l: Lienzo, x: float, y: float, color: str) -> None:
    """Una corchea: cabeza, plica y bandera."""
    l.elipse(x, y, 5.4, 4, color, -20)
    l.trazo([(x + 4.6, y - 1), (x + 4.6, y - 20)], color, 2.4, suave=False)
    l.trazo([(x + 4.6, y - 20), (x + 11, y - 14), (x + 10, y - 8)], color, 2.4)


def pajaros_al_amanecer(l: Lienzo) -> None:
    _ventana(l, "#ff9a6b")
    l.circulo(CX, CY, 86, "#ff9a6b")
    for r, col in ((80, "#ffb47a"), (60, "#ffc98a"), (40, "#ffe0a3")):
        l.circulo(120, 172, r, col)
    l.circulo(120, 172, 24, "#fff0c8")
    l.forma([(20, 170), (80, 160), (160, 166), (230, 156), (230, 220), (10, 220)], "#7a3a6b")
    l.fuera()
    l.trazo([(40, 120), (100, 112), (160, 116), (206, 104)], "#5a2a3a", 6)
    l.poligono(hoja((150, 116), (172, 132), 10), NOPAL)
    l.poligono(hoja((80, 116), (64, 132), 9), NOPAL)
    _pajarito(l, 96, 100, CIELO, 1)
    _pajarito(l, 150, 98, ROSA, -1)
    for x, y, col in ((112, 70, PAPEL), (132, 58, "#fff0c8"), (154, 72, PAPEL)):
        _nota(l, x, y, col)


def silencio(l: Lienzo) -> None:
    _ventana(l, "#b7a6e6")
    l.circulo(120, 118, 18, "#ffe8c0")
    l.forma([(20, 118), (70, 104), (110, 116), (150, 100), (230, 114), (230, 124), (20, 124)], "#7a6bb0")
    l.poligono([(20, 120), (230, 120), (230, 220), (20, 220)], "#8f86c8")
    l.elipse(120, 126, 16, 4, "#ffe8c0")
    l.elipse(120, 134, 10, 2.4, "#ffe8c0")
    l.fuera()
    l.trazo([(46, 160), (194, 160)], PAPEL, 4.5, suave=False)
    for x in (46, 194):
        l.circulo(x, 160, 4, PAPEL)


def viento_entre_los_arboles(l: Lienzo) -> None:
    _ventana(l, "#5fb4ff")
    l.forma([(20, 170), (120, 160), (230, 170), (230, 220), (10, 220)], "#4a9a4a")
    l.fuera()
    for x, k in ((84, 1.0), (150, 0.8)):
        l.trazo([(x, 172), (x + 6 * k, 140), (x + 18 * k, 110)], "#6b4420", 7 * k)
        for dx, dy, r in ((22, -76, 22), (36, -66, 18), (10, -60, 18), (30, -92, 14)):
            l.elipse(x + dx * k, 172 + dy * k * 1.1, r * k * 1.25, r * k, "#2f8f5f", -20)
        for dx, dy, r in ((26, -82, 9), (12, -66, 8)):
            l.elipse(x + dx * k, 172 + dy * k * 1.1, r * k * 1.3, r * k, "#5edb8b", -20)
    for y, x0 in ((70, 36), (110, 40), (140, 52)):
        l.trazo([(x0, y), (x0 + 40, y - 4), (x0 + 70, y + 2), (x0 + 84, y - 8), (x0 + 76, y - 16), (x0 + 68, y - 10)], PAPEL, 3)
    for x, y, g in ((176, 70, 30), (190, 96, -20), (60, 150, 60)):
        l.poligono(hoja((x, y), (x + 10, y + 6), 5), LIMA)
    _ondas(l, 170, 120, 10, PAPEL, 2, 10, 8, 60, 2.6)


def campanas_a_lo_lejos(l: Lienzo) -> None:
    _ventana(l, "#ffd7a8")
    l.forma([(20, 140), (70, 110), (120, 136), (170, 104), (230, 140), (230, 220), (10, 220)], "#8fbf6a")
    l.forma([(20, 170), (90, 150), (160, 170), (230, 150), (230, 220), (10, 220)], "#5f9a4a")
    # El campanario chiquito al fondo.
    l.poligono([(162, 108), (178, 108), (178, 76), (162, 76)], "#f2e6d0")
    l.poligono([(158, 78), (170, 56), (182, 78)], SANDIA)
    l.elipse(170, 88, 4, 5, CEMPASUCHIL)
    l.poligono([(166, 108), (174, 108), (174, 98), (166, 98)], "#8a5a2a")
    l.fuera()
    for i in range(4):
        r = 18 + i * 14
        l.trazo([(170 + r * math.cos(math.radians(a)), 86 + r * math.sin(math.radians(a))) for a in range(140, 221, 5)],
                mezcla(JACARANDA, "#ffd7a8", 0.15 + i * 0.18), 3.4 - i * 0.4)


registrar("sonido-mas-bonito", ["lluvia-en-el-techo", "olas-del-mar", "risa-de-bebe", "crepitar-del-fuego", "pajaros-al-amanecer",
                                "silencio", "viento-entre-los-arboles", "campanas-a-lo-lejos"], {
    "lluvia-en-el-techo": (CEMPASUCHIL, "Lluvia en el techo", "A little house in the rain, with sound waves rising from its roof.", lluvia_en_el_techo),
    "olas-del-mar": (ROSA, "Olas del mar", "A wave curling and breaking on the shore, with sound waves drawn beside it.", olas_del_mar),
    "risa-de-bebe": (TURQUESA, "Risa de bebé", "A baby laughing with closed happy eyes and rosy cheeks, with sound waves on both sides.", risa_de_bebe),
    "crepitar-del-fuego": (JACARANDA, "Crepitar del fuego", "A campfire at night with sparks flying up and sound waves on both sides.", crepitar_del_fuego),
    "pajaros-al-amanecer": (TURQUESA, "Pájaros al amanecer", "Two little birds singing on a branch in front of the rising sun, with sound waves.", pajaros_al_amanecer),
    "silencio": (LIMA, "Silencio", "A calm lake at dawn with the sun's reflection and a single flat sound wave.", silencio),
    "viento-entre-los-arboles": (MANDARINA, "Viento entre los árboles", "Two trees bending in the wind, with swirling gusts and sound waves among the leaves.", viento_entre_los_arboles),
    "campanas-a-lo-lejos": (JACARANDA, "Campanas a lo lejos", "A small bell tower far away in a green valley, with sound waves arriving gently.", campanas_a_lo_lejos),
})


# ------------------------------------------------------------------ estaciones

def primavera(l: Lienzo) -> None:
    _ventana(l, "#8fd0ff")
    l.circulo(170, 62, 12, "#fff0a8")
    l.forma([(20, 150), (100, 136), (170, 146), (230, 132), (230, 220), (10, 220)], "#7fd36a")
    l.trazo([(80, 150), (82, 110), (70, 90)], "#6b4420", 6)
    l.trazo([(82, 118), (98, 98)], "#6b4420", 4)
    for x, y, r in ((66, 82, 16), (86, 76, 18), (102, 92, 14), (74, 100, 12)):
        l.circulo(x, y, r, "#ffb3d4")
    for x, y in ((70, 78), (90, 70), (100, 90), (80, 96)):
        l.circulo(x, y, 3, "#fff4e4")
    for i, (x, y, col) in enumerate(((120, 172, ROSA), (146, 160, CEMPASUCHIL), (168, 178, JACARANDA), (100, 190, SANDIA),
                                      (138, 188, PAPEL), (186, 156, ROSA), (70, 176, CEMPASUCHIL), (158, 198, LIMA))):
        l.trazo([(x, y + 12), (x, y + 4)], "#2f8f5f", 2.4)
        for g in range(0, 360, 72):
            l.circulo(*girar((x, y - 4), (x, y), g + i * 10), 3.6, col)
        l.circulo(x, y, 2.4, CEMPASUCHIL if col != CEMPASUCHIL else MANDARINA)
    l.fuera()


def verano(l: Lienzo) -> None:
    _ventana(l, "#4fc3ff")
    l.circulo(120, 56, 20, "#fff0a8")
    for g in range(0, 360, 30):
        l.trazo([girar((120, 30), (120, 56), g), girar((120, 24), (120, 56), g)], "#fff0a8", 3)
    l.poligono([(20, 128), (230, 128), (230, 160), (20, 160)], "#1f8fd6")
    l.trazo([(30, 140), (70, 138), (110, 142)], "#8fdcff", 2.4)
    l.forma([(20, 154), (120, 146), (230, 156), (230, 220), (10, 220)], "#ffd88a")
    l.fuera()
    l.trazo([(140, 186), (124, 108)], "#8a5a2a", 3.4)
    segmentos = [SANDIA, PAPEL, SANDIA, PAPEL, SANDIA]
    for i, col in enumerate(segmentos):
        a0, a1 = 200 + i * 28, 228 + i * 28
        l.poligono([(124, 108)] + [(124 + 46 * math.cos(math.radians(a)), 118 + 26 * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 4)], col)
    l.elipse(88, 172, 12, 8, CIELO)
    l.elipse(88, 168, 6, 3, "#c8ecff")


def otono(l: Lienzo) -> None:
    _ventana(l, "#ffcf8a")
    for x, r, col in ((60, 34, "#e8743a"), (180, 30, "#d94a3a")):
        l.trazo([(x, 180), (x, 120)], "#5a3418", 7)
        l.circulo(x, 96, r, col)
        l.circulo(x + 10, 86, r * 0.55, mezcla(col, "#ffd27a", 0.4))
    l.forma([(20, 150), (230, 150), (230, 220), (10, 220)], "#c98a4a")
    l.poligono([(106, 150), (134, 150), (176, 220), (64, 220)], "#e8c37a")
    l.fuera()
    hojas = [(80, 160, 20, MANDARINA), (140, 170, -30, SANDIA), (110, 186, 50, CEMPASUCHIL), (160, 190, 10, MANDARINA),
             (92, 196, -40, SANDIA), (130, 156, 80, CEMPASUCHIL), (70, 182, 120, "#d94a3a"), (150, 126, -60, MANDARINA), (100, 120, 30, CEMPASUCHIL)]
    for x, y, g, col in hojas:
        l.poligono(hoja(girar((x - 7, y), (x, y), g), girar((x + 8, y), (x, y), g), 7), col)


def invierno(l: Lienzo) -> None:
    _ventana(l, "#2a2a6b")
    for x, y in ((60, 60), (90, 44), (150, 52), (180, 80), (70, 100), (170, 110), (120, 70), (100, 84)):
        l.destello(x, y, 4)
    l.forma([(20, 150), (80, 130), (150, 146), (230, 128), (230, 220), (10, 220)], "#e6ecff")
    l.forma([(20, 176), (100, 160), (230, 170), (230, 220), (10, 220)], "#ffffff")
    l.fuera()
    _casita(l, 128, 162, 1.1, "#a0663a", "#5a3a6b", "#ffd25a")
    l.poligono([(128, 98), (106, 116), (112, 119), (128, 106), (144, 119), (150, 116)], PAPEL)  # nieve en el techo
    l.trazo([(150, 124), (150, 104)], "#5a3418", 5, suave=False)  # chimenea
    for i, (x, y) in enumerate(((152, 96), (156, 86), (152, 76))):
        l.circulo(x, y, 4 + i, mezcla(TENUE, "#2a2a6b", 0.3 + i * 0.15))
    for x, y in ((70, 150), (178, 146)):
        l.poligono([(x, y - 34), (x - 14, y), (x + 14, y)], "#2f6b4a")
        l.poligono([(x, y - 34), (x - 8, y - 18), (x + 8, y - 18)], PAPEL)


def temporada_de_lluvias(l: Lienzo) -> None:
    _ventana(l, "#5a6694")
    l.forma([(20, 150), (100, 140), (230, 148), (230, 220), (10, 220)], "#2fae55")
    l.forma([(20, 176), (120, 166), (230, 176), (230, 220), (10, 220)], "#1f8a45")
    for x, y, r in ((60, 60, 24), (92, 50, 28), (130, 54, 30), (168, 60, 24), (110, 72, 22), (150, 74, 20), (76, 76, 18)):
        l.circulo(x, y, r, "#3a4270")
    for x, y, r in ((92, 46, 16), (130, 48, 18)):
        l.circulo(x, y, r, "#4a5486")
    for i in range(30):
        x = 30 + (i * 41) % 180
        y = 92 + (i * 29) % 70
        l.trazo([(x, y), (x - 4, y + 11)], "#9fd4ff", 2.2, suave=False)
    for x, y in ((90, 180), (150, 186), (120, 196)):
        l.elipse(x, y, 10, 2.6, "#7fdcff")
    for x in (60, 170, 110):
        l.poligono(hoja((x, 176), (x - 6, 150), 6), "#5edb8b")
        l.poligono(hoja((x + 4, 176), (x + 12, 154), 5), "#5edb8b")
    l.fuera()


registrar("mejor-estacion-del-ano", ["primavera", "verano", "otono", "invierno", "temporada-de-lluvias"], {
    "primavera": (ROSA, "Primavera", "A field of freshly opened flowers under a tree covered in pink blossoms.", primavera),
    "verano": (CEMPASUCHIL, "Verano", "A beach with a high bright sun, a red and white umbrella and a ball on the sand.", verano),
    "otono": (TURQUESA, "Otoño", "A path between orange and red trees, covered in golden and reddish leaves.", otono),
    "invierno": (JACARANDA, "Invierno", "A snowy night landscape with a little house whose window glows warm yellow.", invierno),
    "temporada-de-lluvias": (LIMA, "Temporada de lluvias", "A very green field under dark clouds and steady rain, with puddles.", temporada_de_lluvias),
})


# ------------------------------------------------------------------ días

def _calendario(l: Lienzo, dia: int, color: str) -> None:
    """Hoja de calendario arriba a la izquierda: 7 columnas, la del día marcada (0 = lunes)."""
    x0, y0, x1, y1 = 60, 50, 140, 130
    l.poligono([(x0 + 4, y0 + 5), (x1 + 4, y0 + 5), (x1 + 4, y1 + 5), (x0 + 4, y1 + 5)], "#0f0b24")
    l.poligono([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], PAPEL)
    l.poligono([(x0, y0), (x1, y0), (x1, y0 + 18), (x0, y0 + 18)], color)
    for x in (x0 + 18, x1 - 18):
        l.trazo([(x, y0 - 6), (x, y0 + 6)], TENUE, 4)
    w = (x1 - x0 - 12) / 7
    for col in range(7):
        x = x0 + 6 + w * col
        marcado = col == dia
        l.poligono([(x + 1.2, y0 + 23), (x + w - 1.2, y0 + 23), (x + w - 1.2, y1 - 5), (x + 1.2, y1 - 5)],
                   color if marcado else "#e4dccb")
    l.circulo(x0 + 6 + w * (dia + 0.5), y0 + 50, w * 0.36, PAPEL)


def _fondo_dia(l: Lienzo, color: str = NOCHE3) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, mezcla(color, "#221b48", 0.72))
    l.fuera()


def lunes(l: Lienzo) -> None:
    _fondo_dia(l, CIELO)
    _calendario(l, 0, CIELO)
    x, y = 160, 156
    for dx in (-18, 18):
        l.circulo(x + dx, y - 24, 9, SANDIA)
    l.trazo([(x - 16, y + 24), (x - 22, y + 32)], TENUE, 4)
    l.trazo([(x + 16, y + 24), (x + 22, y + 32)], TENUE, 4)
    l.circulo(x, y, 28, SANDIA)
    l.circulo(x, y, 22, PAPEL)
    l.trazo([(x, y), (x, y - 15)], NOCHE, 3.4, suave=False)
    l.trazo([(x, y), (x + 10, y + 5)], NOCHE, 3.4, suave=False)
    l.circulo(x, y, 2.6, SANDIA)
    for a in (-60, -120):
        l.trazo([girar((x, y - 38), (x, y), a + 90), girar((x, y - 46), (x, y), a + 90)], CEMPASUCHIL, 3)


def martes(l: Lienzo) -> None:
    _fondo_dia(l, NOPAL)
    _calendario(l, 1, NOPAL)
    l.poligono([(136, 120), (194, 120), (194, 190), (136, 190)], "#f2e6d0")
    for i in range(4):
        y = 134 + i * 15
        l.poligono([(144, y - 5), (154, y - 5), (154, y + 5), (144, y + 5)], PAPEL)
        l.trazo([(160, y), (186, y)], TENUE, 3, suave=False)
        if i < 2:
            l.trazo([(145, y), (149, y + 4), (156, y - 6)], NOPAL, 3, suave=False)
            l.trazo([(158, y), (188, y)], ROSA, 2.4, suave=False)


def miercoles(l: Lienzo) -> None:
    _fondo_dia(l, CEMPASUCHIL)
    _calendario(l, 2, CEMPASUCHIL)
    l.dentro_de(CX, CY, 86)
    l.forma([(108, 200), (150, 140), (166, 132), (204, 200)], "#4a9a4a")
    l.forma([(130, 200), (156, 150), (166, 140), (180, 200)], "#5edb8b")
    l.fuera()
    l.trazo([(162, 136), (162, 106)], PAPEL, 3, suave=False)
    l.poligono([(163, 106), (184, 112), (163, 120)], ROSA)


def jueves(l: Lienzo) -> None:
    _fondo_dia(l, JACARANDA)
    _calendario(l, 3, JACARANDA)
    # Taza.
    l.poligono([(134, 150), (166, 150), (162, 186), (138, 186)], TURQUESA)
    l.trazo([(166, 158), (176, 160), (174, 174), (164, 176)], TURQUESA, 4)
    l.elipse(150, 150, 16, 4, "#6b4420")
    for x in (144, 154):
        l.trazo([(x, 142), (x + 3, 134), (x, 126)], TENUE, 2.4)
    # Reloj.
    l.circulo(182, 128, 15, CEMPASUCHIL)
    l.circulo(182, 128, 11, PAPEL)
    l.trazo([(182, 128), (182, 120)], NOCHE, 2.4, suave=False)
    l.trazo([(182, 128), (188, 131)], NOCHE, 2.4, suave=False)


def viernes(l: Lienzo) -> None:
    _fondo_dia(l, ROSA)
    _calendario(l, 4, ROSA)
    for i, col in enumerate((CEMPASUCHIL, TURQUESA, LIMA, JACARANDA, ROSA)):
        x0 = 140 + i * 11
        pts = [(x0 + 7 * math.sin(t * 0.9 + i), 128 + t * 7) for t in range(10)]
        l.trazo(pts, col, 3.4)
    for x, y, col in ((150, 120, CEMPASUCHIL), (186, 150, TURQUESA), (160, 190, ROSA), (196, 120, LIMA), (130, 170, PAPEL)):
        l.poligono([(x, y - 3), (x + 4, y), (x, y + 3), (x - 4, y)], col)


def sabado(l: Lienzo) -> None:
    _fondo_dia(l, MANDARINA)
    _calendario(l, 5, MANDARINA)
    # Bicicleta.
    for x in (138, 180):
        l.trazo([(x + 13 * math.cos(math.radians(a)), 168 + 13 * math.sin(math.radians(a))) for a in range(0, 361, 10)], PAPEL, 3, suave=False)
        l.circulo(x, 168, 2.4, PAPEL)
    l.trazo([(138, 168), (156, 168), (168, 148), (150, 148), (138, 168)], SANDIA, 3.4, suave=False)
    l.trazo([(156, 168), (148, 144)], SANDIA, 3.4, suave=False)
    l.trazo([(168, 148), (180, 168)], SANDIA, 3.4, suave=False)
    l.trazo([(168, 148), (166, 140), (174, 138)], SANDIA, 3, suave=False)
    l.trazo([(144, 143), (152, 143)], NOCHE3, 4, suave=False)
    # Pelota.
    l.circulo(112, 176, 13, CEMPASUCHIL)
    l.trazo([(100, 172), (112, 176), (124, 172)], SOMBRA, 2.2)
    l.trazo([(112, 163), (112, 189)], SOMBRA, 2.2, suave=False)


def domingo(l: Lienzo) -> None:
    _fondo_dia(l, LIMA)
    _calendario(l, 6, LIMA)
    l.dentro_de(CX, CY, 86)
    l.poligono([(100, 160), (210, 160), (210, 200), (100, 200)], "#c08a4a")
    l.poligono([(100, 156), (210, 156), (210, 164), (100, 164)], "#e0b070")
    l.fuera()
    l.elipse(150, 152, 22, 7, PAPEL)
    l.elipse(146, 150, 8, 5, "#fff8ec")
    l.circulo(146, 150, 3.4, CEMPASUCHIL)
    l.elipse(158, 151, 6, 4, "#fff8ec")
    l.circulo(158, 151, 2.6, CEMPASUCHIL)
    l.poligono([(178, 132), (192, 132), (190, 152), (180, 152)], ROSA)
    l.trazo([(192, 138), (198, 140), (196, 148), (191, 148)], ROSA, 2.6)
    l.forma([(114, 154), (118, 142), (132, 140), (136, 152)], "#e8a95a")  # pan dulce
    l.trazo([(118, 146), (132, 145)], "#fff0c8", 1.8)


registrar("mejor-dia-de-la-semana", ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"], {
    "lunes": (TURQUESA, "Lunes", "A calendar page with the first day of the week marked, beside a red alarm clock.", lunes),
    "martes": (JACARANDA, "Martes", "A calendar page with the second day of the week marked, beside a to-do list half crossed out.", martes),
    "miercoles": (ROSA, "Miércoles", "A calendar page with the middle day of the week marked, beside a hill with a flag at the top.", miercoles),
    "jueves": (LIMA, "Jueves", "A calendar page with the fourth day of the week marked, beside a steaming cup and a clock.", jueves),
    "viernes": (TURQUESA, "Viernes", "A calendar page with the fifth day of the week marked, beside colorful streamers and confetti.", viernes),
    "sabado": (CEMPASUCHIL, "Sábado", "A calendar page with the sixth day of the week marked, beside a ball and a bicycle.", sabado),
    "domingo": (JACARANDA, "Domingo", "A calendar page with the last day of the week marked, beside a table set for breakfast.", domingo),
})
