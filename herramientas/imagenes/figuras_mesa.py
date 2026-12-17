"""La mesa: platillo-mas-emblematico (vistos desde arriba) y mejor-postre (vistos de tres cuartos)."""

from __future__ import annotations

import math
import random

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, hoja, girar,
)
from registro import registrar
from figuras_cielo import mezcla

CX, CY = 120.0, 110.0
BLANCO_PLATO = "#fbf6ec"


def _mantel(l: Lienzo, color: str, puntos: str | None = None, rayas: str | None = None) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)
    if rayas:
        for x in range(26, 220, 28):
            l.poligono([(x, 20), (x + 10, 20), (x + 10, 200), (x, 200)], rayas)
    if puntos:
        for fila, y in enumerate(range(30, 200, 18)):
            for x in range(30 + (fila % 2) * 9, 220, 18):
                l.circulo(x, y, 1.8, puntos)


def _plato(l: Lienzo, x=120.0, y=114.0, r=64.0, color=BLANCO_PLATO) -> None:
    l.circulo(x + 3, y + 5, r, mezcla(NOCHE, "#000000", 0.2))
    l.circulo(x, y, r, color)
    l.circulo(x, y, r * 0.8, mezcla(color, "#b8ad98", 0.35))
    l.circulo(x, y, r * 0.76, color)


def _plato_3q(l: Lienzo, x=120.0, y=160.0, rx=74.0, ry=22.0, color=BLANCO_PLATO) -> None:
    l.elipse(x + 2, y + 3, rx, ry, mezcla(NOCHE, "#000000", 0.2))
    l.elipse(x, y, rx, ry, color)
    l.elipse(x, y - 1, rx * 0.74, ry * 0.68, mezcla(color, "#b8ad98", 0.3))
    l.elipse(x, y - 2, rx * 0.7, ry * 0.6, color)


def _regar(l: Lienzo, semilla: int, n: int, cx, cy, r, dibuja) -> None:
    """Llama dibuja(x, y, az) en n puntos al azar (siempre los mismos) dentro de un círculo."""
    az = random.Random(semilla)
    for _ in range(n):
        a = az.uniform(0, 2 * math.pi)
        d = r * math.sqrt(az.random())
        dibuja(cx + d * math.cos(a), cy + d * math.sin(a), az)


def _limon(l: Lienzo, x, y, r, giro=0.0) -> None:
    """Media rueda de limón vista desde arriba."""
    pts = [(x + r * math.cos(math.radians(a + giro)), y + r * math.sin(math.radians(a + giro))) for a in range(0, 181, 12)]
    l.poligono(pts, "#5fae3a")
    pts2 = [(x + r * 0.82 * math.cos(math.radians(a + giro)), y + r * 0.82 * math.sin(math.radians(a + giro))) for a in range(0, 181, 12)]
    l.poligono(pts2, "#d8f08a")
    for a in (30, 75, 120, 160):
        l.trazo([(x, y), (x + r * 0.7 * math.cos(math.radians(a + giro)), y + r * 0.7 * math.sin(math.radians(a + giro)))], "#b8d86a", 1.2, suave=False)


def _cilantro(l: Lienzo, x, y, s=1.0) -> None:
    for dx, dy in ((0, 0), (3, -2), (-3, -2), (0, -4)):
        l.circulo(x + dx * s, y + dy * s, 2.2 * s, "#3a9a3a")


# ------------------------------------------------------------------ platillos

def mole(l: Lienzo) -> None:
    _mantel(l, ROSA, puntos=mezcla(ROSA, PAPEL, 0.5))
    _plato(l)
    # Arroz rojo a un lado.
    l.forma([(132, 66), (160, 72), (172, 96), (160, 104), (138, 92)], "#e8a060")
    _regar(l, 3, 55, 152, 86, 15, lambda x, y, az: l.elipse(x, y, 2.4, 1.2, "#fff0d8", az.uniform(0, 180)))
    # Pieza bañada en mole.
    l.forma([(72, 108), (90, 82), (122, 78), (146, 100), (146, 130), (120, 152), (86, 146)], "#4a2016")
    l.forma([(86, 116), (98, 96), (120, 92), (134, 106), (128, 128), (104, 136)], "#6a2e1e")
    l.forma([(98, 112), (110, 102), (122, 106), (116, 118)], "#86402a")
    # Ajonjolí.
    _regar(l, 7, 34, 110, 116, 30, lambda x, y, az: l.elipse(x, y, 2.2, 1.2, "#f4e2b8", az.uniform(0, 180)))
    l.fuera()


def tacos_al_pastor(l: Lienzo) -> None:
    _mantel(l, TURQUESA, rayas=mezcla(TURQUESA, PAPEL, 0.25))
    _plato(l, r=70)
    for (x, y), g in (((90, 92), -20), ((142, 96), 15), ((114, 140), 0)):
        l.elipse(x, y, 30, 24, "#e8c47a", g)
        l.elipse(x, y, 27, 21, "#f6dfa0", g)
        az = random.Random(int(x * 7 + y))
        for _ in range(9):  # carne
            px, py = x + az.uniform(-16, 16), y + az.uniform(-11, 11)
            l.poligono([(px - 4, py - 3), (px + 4, py - 4), (px + 5, py + 3), (px - 3, py + 4)], "#c8462a")
        for _ in range(3):  # piña
            px, py = x + az.uniform(-14, 14), y + az.uniform(-9, 9)
            l.poligono([(px - 4, py + 3), (px + 4, py + 3), (px, py - 4)], CEMPASUCHIL)
        for _ in range(4):  # cebolla
            px, py = x + az.uniform(-14, 14), y + az.uniform(-9, 9)
            l.poligono([(px - 2, py - 2), (px + 2, py - 2), (px + 2, py + 2), (px - 2, py + 2)], PAPEL)
        for _ in range(4):
            _cilantro(l, x + az.uniform(-14, 14), y + az.uniform(-9, 9), 0.8)
    _limon(l, 164, 132, 11, 200)
    _limon(l, 70, 134, 10, 330)
    l.fuera()


def pozole(l: Lienzo) -> None:
    _mantel(l, CEMPASUCHIL, puntos=mezcla(CEMPASUCHIL, PAPEL, 0.45))
    l.circulo(123, 117, 66, mezcla(NOCHE, "#000000", 0.2))
    l.circulo(120, 112, 66, "#b5482a")  # tazón de barro
    l.circulo(120, 112, 58, "#8a3420")
    l.circulo(120, 112, 54, "#d0402a")  # caldo rojo
    l.circulo(108, 98, 18, "#e0563a")
    _regar(l, 11, 22, 120, 112, 44, lambda x, y, az: l.circulo(x, y, 4.2, "#f6eedc"))  # maíz
    for x, y, g in ((96, 90, 20), (140, 86, -30), (136, 132, 60)):  # lechuga
        l.poligono(hoja((x, y), (x + 22 * math.cos(math.radians(g)), y + 22 * math.sin(math.radians(g))), 8), "#9ad46a")
    for x, y in ((112, 122), (130, 108), (100, 112)):  # rábano
        l.circulo(x, y, 6, "#e8325a")
        l.circulo(x, y, 4.4, "#fbeef0")
    _regar(l, 13, 24, 120, 112, 40, lambda x, y, az: l.circulo(x, y, 1.1, "#3a5a2a"))  # orégano
    l.fuera()


def chiles_en_nogada(l: Lienzo) -> None:
    _mantel(l, NOPAL, puntos=mezcla(NOPAL, PAPEL, 0.35))
    _plato(l)
    l.forma([(66, 124), (78, 96), (120, 84), (162, 92), (176, 108), (160, 132), (110, 142)], "#2f7a2a")  # el chile
    l.trazo([(170, 104), (182, 94), (188, 82)], "#6a8a3a", 4)
    l.forma([(76, 120), (90, 98), (122, 92), (156, 100), (154, 124), (116, 134)], "#f8f2e4")  # la nogada
    l.forma([(96, 112), (112, 102), (136, 104), (130, 118), (106, 122)], "#fffaf0")
    _regar(l, 17, 30, 118, 112, 30, lambda x, y, az: l.circulo(x, y, 2.4, "#d0182e"))  # granada
    for x, y, g in ((104, 104, 30), (132, 116, -40), (120, 98, 80)):  # perejil
        for k in range(3):
            l.circulo(x + 3 * math.cos(math.radians(g + k * 120)), y + 3 * math.sin(math.radians(g + k * 120)), 3, "#3a9a3a")
    l.fuera()


def tamales(l: Lienzo) -> None:
    _mantel(l, JACARANDA, puntos=mezcla(JACARANDA, PAPEL, 0.4))
    _plato(l, r=68)
    for g, relleno in ((-30, "#c0392b"), (90, "#3a8a3a"), (210, "#c0392b")):
        base = (120, 114)
        punta = girar((120, 52), base, g)
        l.poligono(hoja(base, punta, 34, panza=0.7), "#e8d08a")  # hoja de maíz
        l.poligono(hoja(base, punta, 28, panza=0.7), "#f2e0a8")
        for k in (-8, 0, 8):
            p0 = girar((120 + k, 104), base, g)
            p1 = girar((120 + k * 0.4, 62), base, g)
            l.trazo([p0, p1], "#d8bc72", 1, suave=False)
        m0, m1 = girar((120, 102), base, g), girar((120, 70), base, g)
        l.trazo([m0, m1], "#fbf0d0", 16)  # masa
        l.trazo([m0, m1], relleno, 5)
    l.circulo(120, 114, 8, "#e8d08a")
    l.fuera()


def paella(l: Lienzo) -> None:
    _mantel(l, SANDIA, rayas=mezcla(SANDIA, PAPEL, 0.2))
    for x in (40, 200):  # asas
        l.elipse(x, 112, 14, 8, "#3a3a44")
    l.circulo(123, 117, 68, mezcla(NOCHE, "#000000", 0.2))
    l.circulo(120, 112, 68, "#3a3a44")
    l.circulo(120, 112, 62, "#e2a83a")  # arroz
    _regar(l, 19, 60, 120, 112, 58, lambda x, y, az: l.elipse(x, y, 2, 1, "#f2c86a", az.uniform(0, 180)))
    for a in range(0, 360, 60):  # camarones
        x, y = 120 + 40 * math.cos(math.radians(a)), 112 + 40 * math.sin(math.radians(a))
        pts = [(x + 9 * math.cos(math.radians(a + t)), y + 9 * math.sin(math.radians(a + t))) for t in range(30, 300, 30)]
        l.trazo(pts, "#ff7a5a", 6)
        l.circulo(*pts[-1], 2, "#d0482a")
    for a in range(30, 360, 60):  # mejillones
        x, y = 120 + 24 * math.cos(math.radians(a)), 112 + 24 * math.sin(math.radians(a))
        l.elipse(x, y, 7, 4.4, "#2a2440", a)
        l.elipse(x, y, 4.6, 2.6, MANDARINA, a)
    _regar(l, 23, 16, 120, 112, 52, lambda x, y, az: l.circulo(x, y, 2.4, "#5fae3a"))  # chícharos
    for a in (100, 220, 340):
        x, y = 120 + 50 * math.cos(math.radians(a)), 112 + 50 * math.sin(math.radians(a))
        l.trazo([(x - 6, y - 3), (x + 6, y + 3)], "#d0182e", 4)
    _limon(l, 120, 112, 12, 0)
    l.fuera()


def ramen(l: Lienzo) -> None:
    _mantel(l, NOCHE3, puntos=mezcla(NOCHE3, PAPEL, 0.25))
    l.circulo(123, 117, 66, mezcla(NOCHE, "#000000", 0.2))
    l.circulo(120, 112, 66, SANDIA)
    for a in range(0, 360, 30):  # greca del tazón
        l.circulo(120 + 61 * math.cos(math.radians(a)), 112 + 61 * math.sin(math.radians(a)), 2, PAPEL)
    l.circulo(120, 112, 56, "#e8c088")  # caldo
    for k in range(5):  # fideos
        pts = [(80 + t * 4, 118 + k * 6 + 3 * math.sin(t * 0.9 + k)) for t in range(0, 20)]
        l.trazo(pts, "#fbe8b0", 3)
    l.poligono([(66, 86), (92, 70), (104, 96), (78, 112)], "#1f3a2a")  # alga
    for x, y in ((134, 88), (150, 104)):  # chashu
        l.circulo(x, y, 12, "#c8826a")
        l.circulo(x, y, 8, "#e8b49a")
        l.circulo(x, y, 3.4, "#c8826a")
    for x, y in ((118, 82), (98, 100)):  # huevo partido
        l.elipse(x, y, 11, 8, PAPEL, 20)
        l.circulo(x, y, 5, MANDARINA)
    _regar(l, 29, 14, 140, 136, 14, lambda x, y, az: (l.circulo(x, y, 2.8, "#5fbe4a"), l.circulo(x, y, 1.2, "#e8c088")))
    l.trazo([(150, 30), (196, 150)], "#c8945a", 4, suave=False)  # palillos
    l.trazo([(162, 28), (204, 142)], "#c8945a", 4, suave=False)
    l.fuera()


def pizza_napolitana(l: Lienzo) -> None:
    _mantel(l, PAPEL)
    for i in range(0, 8):  # mantel de cuadros
        for j in range(0, 8):
            if (i + j) % 2 == 0:
                l.poligono([(20 + i * 26, 20 + j * 26), (46 + i * 26, 20 + j * 26), (46 + i * 26, 46 + j * 26), (20 + i * 26, 46 + j * 26)], "#e84a4a")
    l.circulo(123, 117, 66, mezcla(NOCHE, "#000000", 0.2))
    l.circulo(120, 112, 66, "#e8a85a")  # cornisa
    for a in range(0, 360, 24):
        l.circulo(120 + 61 * math.cos(math.radians(a + 7)), 112 + 61 * math.sin(math.radians(a + 7)), 2.6, "#6a3a1e")
    l.circulo(120, 112, 54, "#d6342a")
    for x, y, r in ((100, 92, 11), (140, 96, 10), (124, 120, 12), (92, 128, 9), (150, 130, 9), (120, 76, 7)):
        l.circulo(x, y, r, "#fff6e6")
    for x, y, g in ((110, 104, 30), (140, 116, -40), (104, 140, 70), (132, 84, 120)):
        l.poligono(hoja((x, y), (x + 14 * math.cos(math.radians(g)), y + 14 * math.sin(math.radians(g))), 9), "#2f9a3a")
    l.fuera()


def ceviche(l: Lienzo) -> None:
    _mantel(l, CIELO, puntos=mezcla(CIELO, PAPEL, 0.4))
    _plato(l, r=66, color="#e8f4f4")
    l.circulo(120, 112, 46, "#f4eedc")
    _regar(l, 37, 30, 120, 112, 40, lambda x, y, az: l.poligono([(x - 4, y - 3), (x + 4, y - 4), (x + 4, y + 4), (x - 3, y + 4)], "#fffdf6"))
    _regar(l, 41, 10, 120, 112, 38, lambda x, y, az: l.poligono([(x - 3, y - 3), (x + 3, y - 3), (x + 3, y + 3), (x - 3, y + 3)], "#e8402a"))
    def cebolla(x, y, az):
        a = az.uniform(0, 360)
        pts = [(x + 8 * math.cos(math.radians(a + t)), y + 8 * math.sin(math.radians(a + t))) for t in range(0, 140, 20)]
        l.trazo(pts, "#a8327a", 2.4)
    _regar(l, 43, 12, 120, 112, 34, cebolla)
    _regar(l, 47, 8, 120, 112, 34, lambda x, y, az: _cilantro(l, x, y, 0.8))
    _limon(l, 74, 150, 14, 300)
    _limon(l, 166, 76, 12, 120)
    l.fuera()


def cuscus(l: Lienzo) -> None:
    _mantel(l, MANDARINA, rayas=mezcla(MANDARINA, PAPEL, 0.25))
    _plato(l, r=70, color="#c86a3a")
    l.circulo(120, 112, 52, "#f0c860")
    _regar(l, 53, 90, 120, 112, 50, lambda x, y, az: l.circulo(x, y, 1.3, "#d8a840"))
    for a in range(0, 360, 45):  # zanahoria
        p0 = (120 + 14 * math.cos(math.radians(a)), 112 + 14 * math.sin(math.radians(a)))
        p1 = (120 + 46 * math.cos(math.radians(a)), 112 + 46 * math.sin(math.radians(a)))
        l.trazo([p0, p1], "#f0782a", 6)
    for a in range(22, 360, 45):  # calabacita
        x, y = 120 + 34 * math.cos(math.radians(a)), 112 + 34 * math.sin(math.radians(a))
        l.circulo(x, y, 6.4, "#3a8a3a")
        l.circulo(x, y, 4.4, "#d8e8a0")
    _regar(l, 59, 14, 120, 112, 44, lambda x, y, az: l.circulo(x, y, 3, "#e8c48a"))  # garbanzos
    l.circulo(120, 112, 10, "#e88a3a")  # calabaza al centro
    l.fuera()


# ------------------------------------------------------------------ postres

def _mesa_postre(l: Lienzo, pared: str, mesa: str) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, pared)
    l.forma([(20, 132), (230, 132), (230, 220), (10, 220)], mesa)


def flan(l: Lienzo) -> None:
    _mesa_postre(l, "#ffd0a8", "#e88a5a")
    _plato_3q(l, y=162)
    l.elipse(120, 160, 56, 13, "#b0561a")  # caramelo en el plato
    l.forma([(80, 156), (86, 96), (154, 96), (160, 156), (120, 166)], "#f4c44a")
    l.forma([(138, 100), (154, 96), (160, 156), (140, 162)], "#e2aa30")
    l.elipse(120, 96, 34, 9, "#9a4614")  # cara de arriba con caramelo
    for x, largo in ((92, 22), (106, 14), (126, 26), (146, 16)):  # escurridos
        l.trazo([(x, 98), (x + (2 if x > 120 else -1), 98 + largo)], "#a84e16", 5)
    l.elipse(108, 94, 12, 2.6, "#c8742a")
    l.fuera()


def churros(l: Lienzo) -> None:
    _mesa_postre(l, "#c8e8ff", "#5a8ad8")
    _plato_3q(l, x=110, y=160, rx=70)
    for x0, y0, x1, y1 in [(54, 156, 156, 130), (60, 166, 164, 142), (70, 150, 150, 112), (64, 162, 170, 158)]:
        l.trazo([(x0, y0), (x1, y1)], "#c8782a", 13)
        l.trazo([(x0, y0), (x1, y1)], "#e09a40", 9)
        n = 9
        for k in range(1, n):
            t = k / n
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            l.trazo([(x - 1, y - 4), (x + 1, y + 4)], "#b8682a", 1.4, suave=False)
    _regar(l, 71, 36, 110, 146, 40, lambda x, y, az: l.circulo(x, y, 1.2, PAPEL))
    # Taza de chocolate.
    l.elipse(178, 150, 24, 7, mezcla(NOCHE, "#000000", 0.2))
    l.forma([(158, 108), (198, 108), (194, 146), (162, 146)], PAPEL)
    l.trazo([(198, 116), (208, 122), (196, 134)], PAPEL, 4)
    l.elipse(178, 108, 20, 6, "#5a2a14")
    for x in (170, 182):
        l.trazo([(x, 98), (x + 4, 90), (x, 82), (x + 4, 74)], mezcla(PAPEL, "#c8e8ff", 0.4), 2.4)
    l.fuera()


def arroz_con_leche(l: Lienzo) -> None:
    _mesa_postre(l, "#ffe8b0", "#b07a4a")
    l.elipse(120, 170, 64, 10, mezcla(NOCHE, "#000000", 0.2))
    l.forma([(60, 116), (180, 116), (172, 146), (146, 168), (94, 168), (68, 146)], TURQUESA)  # tazón
    l.forma([(150, 116), (180, 116), (172, 146), (146, 168), (140, 160)], mezcla(TURQUESA, NOCHE, 0.25))
    for a in range(70, 180, 26):
        l.circulo(60 + a * 0.66, 140, 2.4, PAPEL)
    l.elipse(120, 116, 60, 14, "#fbf3e0")
    l.elipse(120, 116, 52, 10, "#fff9ee")
    _regar(l, 73, 40, 120, 116, 46, lambda x, y, az: l.elipse(x, 116 + (y - 116) * 0.22, 1.4, 1, "#b8723a"))
    for x, y in ((100, 114), (134, 118), (118, 120)):
        l.elipse(x, y, 3, 2, "#5a2a3a")
    l.trazo([(96, 106), (148, 120)], "#9a5a2a", 6, suave=False)  # canela en raja
    l.trazo([(98, 104), (150, 118)], "#b8723a", 2, suave=False)
    l.fuera()


def pastel_de_tres_leches(l: Lienzo) -> None:
    _mesa_postre(l, "#ffd6e6", "#c84a7a")
    _plato_3q(l, y=162)
    l.elipse(120, 160, 58, 12, "#fff4dc")  # leche en el plato
    # Rebanada en cuña.
    l.poligono([(72, 150), (150, 166), (176, 136), (176, 100), (150, 126), (72, 110)], "#f6d690")
    l.poligono([(150, 126), (176, 100), (176, 136), (150, 166)], "#e8c070")
    for y in (124, 138):
        l.trazo([(72, y), (150, y + 16)], "#fff4dc", 3, suave=False)
    l.poligono([(72, 110), (150, 126), (176, 100), (100, 86)], PAPEL)  # crema
    l.poligono([(72, 110), (150, 126), (150, 120), (72, 104)], "#f4ece0")
    for x, y in ((92, 98), (112, 100), (132, 104), (152, 102)):
        l.circulo(x, y - 4, 6, PAPEL)
    l.circulo(128, 92, 7, "#d81e3a")  # fresa
    l.poligono([(124, 86), (128, 80), (132, 86)], "#3a9a3a")
    l.fuera()


def pan_de_muerto(l: Lienzo) -> None:
    _mesa_postre(l, "#ffd28a", "#7a4a8a")
    _plato_3q(l, y=162)
    domo = [(120 + 60 * math.cos(math.radians(t)), 154 + 50 * math.sin(math.radians(t))) for t in range(180, 361, 10)]
    l.poligono(domo, "#c8702a")
    luz = [(120 + 46 * math.cos(math.radians(t)), 150 + 40 * math.sin(math.radians(t))) for t in range(190, 300, 10)] + [(120, 150)]
    l.poligono(luz, "#d8843a")
    hueso = "#f0aa5a"
    for x0, x1 in ((66, 120), (174, 120)):  # dos huesitos que cruzan el domo
        pts = [(x0 + (x1 - x0) * t, 154 - 48 * math.sqrt(max(0.0, 1 - ((x0 + (x1 - x0) * t - 120) / 60) ** 2))) for t in (0.05, 0.35, 0.65, 0.95)]
        l.trazo(pts, hueso, 8)
        for q in pts[1:3]:
            l.circulo(q[0], q[1], 6, hueso)
    l.trazo([(120, 150), (120, 108)], hueso, 8)
    l.circulo(120, 128, 6, hueso)
    l.circulo(120, 100, 10, hueso)  # la bolita
    l.circulo(117, 97, 3.6, "#f8c888")
    _regar(l, 79, 50, 120, 128, 46, lambda x, y, az: l.circulo(x, y, 1.3, "#fff2d0") if (x - 120) ** 2 / 3600 + (y - 154) ** 2 / 2500 < 0.9 and y < 152 else None)
    l.fuera()


def baklava(l: Lienzo) -> None:
    _mesa_postre(l, "#c8f0e0", "#3a8a7a")
    _plato_3q(l, y=162, rx=78)
    for x, y in ((90, 150), (150, 150), (120, 138), (120, 162), (76, 132), (164, 132)):
        top = [(x - 18, y - 12), (x, y - 20), (x + 18, y - 12), (x, y - 4)]
        l.poligono([(x - 18, y - 12), (x, y - 4), (x + 18, y - 12), (x + 18, y), (x, y + 8), (x - 18, y)], "#e2a03a")
        for k in (3, 6, 9):
            l.trazo([(x - 18, y - 12 + k), (x, y - 4 + k), (x + 18, y - 12 + k)], "#f6c86a", 1.4, suave=False)
        l.poligono(top, "#f0b84a")
        l.poligono([(x - 10, y - 12), (x, y - 17), (x + 10, y - 12), (x, y - 7)], "#7ab84a")  # pistache
    l.fuera()


def tiramisu(l: Lienzo) -> None:
    _mesa_postre(l, "#f0dcc8", "#6a4a3a")
    _plato_3q(l, y=164)
    # Porción cuadrada vista de lado y de arriba.
    capas = ["#6a3a1e", "#fbf1dc", "#7a4426", "#fbf1dc"]
    y = 160
    for i, c in enumerate(capas):
        alto = 12 if i % 2 == 0 else 10
        l.poligono([(80, y), (140, y + 6), (140, y - alto + 6), (80, y - alto)], c)
        l.poligono([(140, y + 6), (164, y - 6), (164, y - 6 - alto), (140, y + 6 - alto)], mezcla(c, NOCHE, 0.2))
        y -= alto
    l.poligono([(80, y), (140, y + 6), (164, y - 6), (104, y - 12)], "#5a2e18")  # cacao
    _regar(l, 83, 30, 122, y - 3, 24, lambda x, yy, az: l.circulo(x, y - 3 + (yy - y + 3) * 0.3, 1, "#8a5030"))
    l.trazo([(176, 170), (196, 120)], "#c8c8d6", 4, suave=False)  # cucharita
    l.elipse(198, 114, 6, 9, "#c8c8d6", 22)
    l.fuera()


def helado(l: Lienzo) -> None:
    _mesa_postre(l, "#d8c8ff", "#e85a9a")
    l.elipse(120, 176, 30, 6, mezcla(NOCHE, "#000000", 0.2))
    l.forma([(100, 176), (140, 176), (126, 166), (114, 166)], "#e8f4ff")  # copa
    l.trazo([(120, 166), (120, 138)], "#e8f4ff", 6, suave=False)
    l.forma([(76, 120), (164, 120), (150, 140), (90, 140)], "#e8f4ff")
    for x, y, c, c2 in ((96, 108, "#ff8ab0", "#ffb8d0"), (144, 108, "#8a5a3a", "#a8784a"), (120, 86, "#8ae0b8", "#b8f0d4")):
        l.circulo(x, y, 22, c)
        l.circulo(x - 7, y - 7, 8, c2)
        l.forma([(x - 22, y + 8), (x - 12, y + 16), (x, y + 12), (x + 12, y + 17), (x + 22, y + 8)], c)
    l.poligono([(146, 92), (176, 56), (184, 62), (154, 98)], "#e8b45a")  # barquillo
    for k in range(4):
        l.trazo([(152 + k * 7, 86 - k * 8), (158 + k * 7, 92 - k * 8)], "#c8903a", 1.4, suave=False)
    l.circulo(120, 62, 7, "#d81e3a")  # cereza
    l.trazo([(120, 56), (126, 44)], "#3a6a2a", 2)
    for x, y, c in ((88, 92, CEMPASUCHIL), (132, 74, ROSA), (110, 96, TURQUESA), (150, 100, PAPEL), (104, 78, LIMA)):
        l.poligono([(x - 3, y - 1), (x + 3, y - 2), (x + 3, y + 1), (x - 3, y + 2)], c)  # chispas
    l.fuera()


registrar("platillo-mas-emblematico", ["mole", "tacos-al-pastor", "pozole", "chiles-en-nogada", "tamales", "paella", "ramen",
                                       "pizza-napolitana", "ceviche", "cuscus"], {
    "mole": (TURQUESA, "Mole", "A plate of dark mole with sesame seeds and red rice, seen from above.", mole),
    "tacos-al-pastor": (CEMPASUCHIL, "Tacos al pastor", "Three tacos al pastor with pineapple, onion and cilantro, with lime halves, seen from above.", tacos_al_pastor),
    "pozole": (JACARANDA, "Pozole", "A clay bowl of red pozole with hominy, lettuce, radish and oregano, seen from above.", pozole),
    "chiles-en-nogada": (ROSA, "Chiles en nogada", "A green chile covered in white walnut sauce with red pomegranate seeds and parsley, seen from above.", chiles_en_nogada),
    "tamales": (LIMA, "Tamales", "Three tamales opened on their corn husks, with red and green fillings, seen from above.", tamales),
    "paella": (TURQUESA, "Paella", "A paella in its wide pan with shrimp, mussels, peas and lemon, seen from above.", paella),
    "ramen": (CEMPASUCHIL, "Ramen", "A bowl of ramen with noodles, halved eggs, sliced pork, scallions and seaweed, with chopsticks, seen from above.", ramen),
    "pizza-napolitana": (TURQUESA, "Pizza napolitana", "A Neapolitan pizza with a puffy charred crust, tomato, mozzarella and basil on a checkered cloth, seen from above.", pizza_napolitana),
    "ceviche": (ROSA, "Ceviche", "A plate of ceviche with white fish, red onion, tomato and cilantro, with lime halves, seen from above.", ceviche),
    "cuscus": (JACARANDA, "Cuscús", "A large clay plate of couscous with carrot, zucchini and chickpeas arranged like a star, seen from above.", cuscus),
})

registrar("mejor-postre", ["flan", "churros", "arroz-con-leche", "pastel-de-tres-leches", "pan-de-muerto", "baklava", "tiramisu", "helado"], {
    "flan": (TURQUESA, "Flan", "A golden flan with caramel dripping down its sides onto the plate.", flan),
    "churros": (CEMPASUCHIL, "Churros", "Sugar-dusted churros on a plate beside a steaming cup of hot chocolate.", churros),
    "arroz-con-leche": (ROSA, "Arroz con leche", "A bowl of rice pudding sprinkled with cinnamon, with a cinnamon stick and raisins.", arroz_con_leche),
    "pastel-de-tres-leches": (LIMA, "Pastel de tres leches", "A moist slice of tres leches cake with whipped cream and a strawberry, in a little pool of milk.", pastel_de_tres_leches),
    "pan-de-muerto": (CEMPASUCHIL, "Pan de muerto", "A round pan de muerto with crossed dough bones and a ball on top, dusted with sugar.", pan_de_muerto),
    "baklava": (ROSA, "Baklava", "Diamond-shaped pieces of golden layered baklava topped with green pistachio.", baklava),
    "tiramisu": (TURQUESA, "Tiramisú", "A square serving of tiramisu with coffee and cream layers dusted with cocoa, with a spoon.", tiramisu),
    "helado": (CEMPASUCHIL, "Helado", "Three scoops of pink, mint and chocolate ice cream in a glass cup with a wafer and a cherry.", helado),
})
