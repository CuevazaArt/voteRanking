"""Obras: obra-literaria-clasica y obra-musical-clasica.

Todas las obras son de dominio público. Los dibujos son escenas propias y evitan los diseños de
películas, musicales o ediciones modernas (por ejemplo, la criatura de Frankenstein sin tornillos
ni cabeza plana).
"""

from __future__ import annotations

import math
import random

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, hoja, girar,
)
from registro import registrar
from figuras_cielo import mezcla, estrella
from figuras_tiempo import _nota

CX, CY = 120.0, 110.0


def _ventana(l: Lienzo, color: str) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)


def rect(l: Lienzo, x0, y0, x1, y1, color) -> None:
    l.poligono([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], color)


def _cielo(l: Lienzo, arriba: str, abajo: str, bandas: int = 6) -> None:
    for i in range(bandas):
        y0 = 24 + i * (172 / bandas)
        rect(l, 20, y0, 220, y0 + 172 / bandas + 1, mezcla(arriba, abajo, i / (bandas - 1)))


def _estrellitas(l: Lienzo, semilla: int, n: int, y_max: float = 120, color: str = PAPEL) -> None:
    az = random.Random(semilla)
    for _ in range(n):
        x, y = az.uniform(36, 204), az.uniform(30, y_max)
        if (x - CX) ** 2 + (y - CY) ** 2 < 80 ** 2:
            l.circulo(x, y, az.uniform(0.8, 1.8), color)


def _pentagrama(l: Lienzo, y0: float, amplitud: float, fase: float, color: str, notas=(), ancho: float = 1.6) -> None:
    """Cinco líneas onduladas de lado a lado y unas corcheas encima."""
    def y(x, k):
        return y0 + k * 6 + amplitud * math.sin(x / 34 + fase)
    for k in range(5):
        l.trazo([(x, y(x, k)) for x in range(24, 220, 8)], color, ancho)
    for x, k, c in notas:
        _nota(l, x, y(x, k), c)


# ------------------------------------------------------------------ literatura

def don_quijote(l: Lienzo) -> None:
    _ventana(l, "#ffb070")
    _cielo(l, "#ff8a6a", "#ffe0a0")
    l.circulo(84, 84, 14, "#fff0c8")
    l.forma([(20, 160), (100, 150), (160, 132), (230, 140), (230, 220), (10, 220)], "#c8925a")
    silueta = "#3a2440"
    # El molino.
    l.poligono([(150, 140), (186, 140), (178, 82), (158, 82)], "#f4e6cc")
    l.poligono([(154, 84), (182, 84), (168, 66)], "#8a3a2a")
    rect(l, 164, 116, 172, 140, "#5a3a2a")
    cx, cy = 168, 88
    for a in (30, 120, 210, 300):
        p = girar((cx + 46, cy), (cx, cy), a)
        l.trazo([(cx, cy), p], "#5a3a2a", 2.4, suave=False)
        p1 = girar((cx + 14, cy - 4), (cx, cy), a)
        p2 = girar((cx + 46, cy - 9), (cx, cy), a)
        p3 = girar((cx + 46, cy), (cx, cy), a)
        p4 = girar((cx + 14, cy), (cx, cy), a)
        l.poligono([p1, p2, p3, p4], "#e8d8b8")
    l.circulo(cx, cy, 3.4, "#5a3a2a")
    # Sancho en su burro, entre el caballero y el molino, mirando.
    l.elipse(130, 152, 9, 5, silueta)
    for x in (124, 136):
        l.trazo([(x, 154), (x, 164)], silueta, 2.2, suave=False)
    l.trazo([(137, 150), (142, 144)], silueta, 3)
    l.poligono([(141, 140), (143, 136), (145, 141)], silueta)
    l.forma([(124, 150), (126, 138), (134, 138), (136, 150)], silueta)
    l.circulo(130, 133, 4.4, silueta)
    # Rocinante: un caballo flaco de perfil, mirando al molino.
    l.forma([(44, 134), (58, 128), (86, 128), (96, 122), (104, 104), (110, 96), (114, 98), (124, 108), (124, 114),
             (116, 114), (108, 120), (102, 138), (96, 144), (58, 146), (46, 142)], silueta)
    l.poligono([(108, 98), (110, 88), (114, 98)], silueta)
    for x0, x1 in ((52, 49), (60, 62), (90, 93), (97, 101)):
        l.trazo([(x0, 140), (x1, 176)], silueta, 3.8, suave=False)
    l.trazo([(45, 134), (36, 148), (38, 162)], silueta, 3.4)
    # El caballero larguirucho con su bacía por yelmo y la lanza.
    l.trazo([(74, 130), (80, 148), (78, 156)], silueta, 4, suave=False)
    l.trazo([(72, 130), (75, 96)], silueta, 7, suave=False)
    l.circulo(76, 89, 6, silueta)
    l.elipse(76, 83, 9, 3, "#c8925a")
    l.trazo([(76, 94), (79, 100)], silueta, 2, suave=False)  # barba
    l.trazo([(75, 104), (88, 112)], silueta, 3.4)
    l.trazo([(58, 120), (162, 86)], "#5a3a2a", 2.6, suave=False)
    l.fuera()


def la_odisea(l: Lienzo) -> None:
    _ventana(l, "#3a3a7a")
    _cielo(l, "#2a2a60", "#8a6ab0")
    l.circulo(170, 64, 10, "#fff0c8")
    mar, mar2 = "#1d4a8a", "#2a6ab8"
    l.forma([(20, 140), (60, 132), (100, 144), (150, 130), (230, 140), (230, 220), (10, 220)], mar)
    # El barco griego.
    l.forma([(52, 140), (70, 152), (170, 152), (190, 132), (196, 118), (186, 128), (176, 140), (64, 140), (56, 130)], "#3a2018")
    l.forma([(70, 146), (170, 146), (168, 150), (72, 150)], CEMPASUCHIL)
    l.circulo(176, 140, 3, PAPEL)  # el ojo pintado en la proa
    l.circulo(176, 140, 1.4, NOCHE)
    l.trazo([(120, 140), (120, 70)], "#3a2018", 3, suave=False)
    l.trazo([(90, 76), (150, 76)], "#3a2018", 2.4, suave=False)
    l.forma([(92, 78), (148, 78), (152, 126), (88, 126)], "#f2e6cc")
    for x in (102, 120, 138):
        l.poligono([(x - 5, 78), (x + 5, 78), (x + 6, 126), (x - 6, 126)], SANDIA)
    for x in range(78, 168, 12):  # remos
        l.trazo([(x, 148), (x - 10, 168)], "#5a3a2a", 2, suave=False)
    for x0, y0 in ((24, 158), (70, 172), (130, 164), (180, 176), (40, 186), (150, 190)):  # olas
        l.forma([(x0, y0), (x0 + 16, y0 - 10), (x0 + 30, y0 - 4), (x0 + 24, y0), (x0 + 40, y0 + 2), (x0 + 10, y0 + 6)], mar2)
        l.trazo([(x0 + 12, y0 - 6), (x0 + 16, y0 - 10), (x0 + 26, y0 - 6)], PAPEL, 2)
    l.fuera()


def divina_comedia(l: Lienzo) -> None:
    _ventana(l, "#1a1236")
    _estrellitas(l, 5, 40, y_max=70)
    # La espiral que baja: anillos de afuera hacia adentro, cada vez más oscuros.
    for i in range(7):
        rx, ry = 82 - i * 11, 30 - i * 3.6
        y = 116 + i * 9
        l.elipse(120, y, rx, ry, mezcla("#c84a3a", "#2a0a1a", i / 6))
        l.elipse(120, y + 4, rx - 7, ry - 3, mezcla("#8a2a2a", "#12060e", i / 6))
    # Dos figuras con túnica caminan por el borde.
    for x, y, color in ((84, 118, "#d81e3a"), (100, 116, "#a8a0b8")):
        l.poligono([(x - 6, y), (x + 6, y), (x + 3, y - 20), (x - 3, y - 20)], color)
        l.circulo(x, y - 24, 4.2, "#f0d8c0")
        l.poligono([(x - 5, y - 26), (x + 5, y - 26), (x, y - 32)], color)
    l.trazo([(100, 104), (110, 98)], "#a8a0b8", 2.4)  # el guía señala hacia abajo
    estrella(l, 156, 46, 6, PAPEL)
    l.fuera()


def frankenstein(l: Lienzo) -> None:
    _ventana(l, "#c8dcec")
    _cielo(l, "#8aa0c0", "#e4eef6")
    for i, (x, h, c) in enumerate(((50, 70, "#a8c0d8"), (90, 92, "#b8d0e6"), (150, 84, "#a8c0d8"), (196, 66, "#b8d0e6"))):
        l.poligono([(x - 40, 160), (x - 8, 160 - h * 0.7), (x, 160 - h), (x + 10, 160 - h * 0.6), (x + 44, 160)], c)
        l.poligono([(x, 160 - h), (x + 10, 160 - h * 0.6), (x + 44, 160), (x + 4, 160)], mezcla(c, "#5a7090", 0.3))
    l.forma([(20, 156), (230, 150), (230, 220), (10, 220)], "#eef6fb")
    for y in range(166, 200, 7):  # rayado de grabado sobre el hielo
        l.trazo([(30, y), (210, y - 4)], "#c8d8e6", 1.2, suave=False)
    # La figura alta y sola, de espaldas, con abrigo largo y hombros anchos.
    f, f2, piel = "#3a3448", "#2a2436", "#c8d0b0"
    l.elipse(128, 180, 34, 5, "#b8c8d8")
    l.forma([(104, 178), (106, 124), (110, 108), (146, 108), (150, 124), (152, 178)], f)
    l.forma([(128, 110), (146, 108), (150, 124), (152, 178), (130, 178)], f2)
    l.trazo([(108, 114), (98, 140), (96, 152)], f, 9)
    l.trazo([(148, 114), (158, 140), (160, 152)], f2, 9)
    l.circulo(96, 156, 4.4, piel)
    l.circulo(160, 156, 4.4, piel)
    l.circulo(128, 98, 10, piel)
    l.forma([(116, 96), (120, 86), (128, 84), (136, 86), (140, 96), (140, 108), (116, 108)], "#1a1a26")  # pelo largo
    l.trazo([(110, 108), (128, 116), (146, 108)], "#4a4460", 3)  # cuello del abrigo
    for x, y in ((60, 60), (170, 50), (100, 40), (190, 96), (40, 110)):  # nieve
        l.circulo(x, y, 2, PAPEL)
    l.fuera()


def moby_dick(l: Lienzo) -> None:
    _ventana(l, "#7ab0d8")
    _cielo(l, "#4a6a9a", "#a8d0e8")
    mar = "#1d4a7a"
    l.forma([(20, 150), (230, 144), (230, 220), (10, 220)], mar)
    # La ballena blanca saltando.
    blanco, gris = "#f6f4ee", "#c8ccd6"
    l.forma([(56, 152), (64, 116), (86, 80), (114, 62), (134, 64), (128, 84), (110, 112), (96, 150)], blanco)
    l.forma([(96, 150), (110, 112), (128, 84), (134, 64), (140, 72), (126, 112), (116, 152)], gris)
    l.trazo([(112, 70), (130, 80)], "#9aa0ae", 2)  # boca
    l.circulo(106, 80, 2.2, NOCHE)
    for k in range(3):
        l.trazo([(78 + k * 8, 112 - k * 10), (88 + k * 8, 118 - k * 10)], gris, 1.6, suave=False)
    for x, y, r in ((52, 150, 8), (62, 144, 10), (102, 152, 9), (44, 138, 5), (114, 140, 6)):  # espuma
        l.circulo(x, y, r, PAPEL)
    # El bote ballenero con remeros y arpón.
    l.forma([(146, 160), (204, 160), (196, 170), (154, 170)], "#6a3a1e")
    for x in (160, 172, 184):
        l.circulo(x, 152, 3.4, "#2a2030")
        l.trazo([(x, 156), (x - 8, 172)], "#c8945a", 1.6, suave=False)
    l.trazo([(196, 154), (150, 108)], "#3a2a2a", 1.6, suave=False)
    l.poligono([(148, 106), (154, 108), (150, 112)], "#3a2a2a")
    for x0, y0 in ((30, 176), (90, 186), (150, 184), (190, 178)):
        l.trazo([(x0, y0), (x0 + 8, y0 - 4), (x0 + 16, y0)], "#4a7ab8", 2)
    l.fuera()


def los_miserables(l: Lienzo) -> None:
    _ventana(l, "#f0a870")
    _cielo(l, "#8a5a7a", "#f8c890")
    casa = "#4a3050"
    for x0, x1, top in ((20, 60, 70), (60, 96, 58), (144, 180, 62), (180, 220, 76)):
        rect(l, x0, top, x1, 170, casa)
        l.poligono([(x0, top), (x1, top), ((x0 + x1) / 2, top - 12)], casa)
        for wy in range(top + 10, 160, 18):
            for wx in range(x0 + 6, x1 - 8, 12):
                rect(l, wx, wy, wx + 6, wy + 9, "#f8d890")
    for x, y, r in ((110, 70, 16), (128, 58, 14), (100, 52, 11)):  # humo
        l.circulo(x, y, r, mezcla(PAPEL, "#8a5a7a", 0.4))
    # La barricada: muebles, rueda y barriles amontonados.
    b = "#2a1a26"
    l.forma([(30, 196), (44, 150), (70, 136), (96, 122), (130, 118), (164, 132), (196, 152), (210, 196)], b)
    l.circulo(76, 150, 14, b)
    l.circulo(76, 150, 10, "#4a3040")
    for a in range(0, 180, 45):
        l.trazo([girar((66, 150), (76, 150), a), girar((86, 150), (76, 150), a)], b, 2, suave=False)
    rect(l, 140, 132, 160, 152, "#3a2632")
    l.trazo([(110, 120), (100, 96), (106, 90)], b, 3)  # silla de patas al aire
    l.trazo([(124, 120), (122, 64)], "#2a1a26", 2.4, suave=False)  # asta
    l.forma([(124, 64), (152, 62), (146, 72), (156, 82), (124, 82)], "#d81e3a")  # bandera
    l.fuera()


def orgullo_y_prejuicio(l: Lienzo) -> None:
    _ventana(l, "#e8889a")
    rect(l, 20, 150, 220, 200, "#c86a7a")
    for x in (52, 188):  # ventanales
        l.forma([(x - 18, 140), (x - 18, 70), (x, 54), (x + 18, 70), (x + 18, 140)], "#f8c8d0")
        l.trazo([(x, 58), (x, 140)], "#e8889a", 2, suave=False)
        l.trazo([(x - 18, 96), (x + 18, 96)], "#e8889a", 2, suave=False)
    # Candil.
    l.trazo([(120, 24), (120, 44)], CEMPASUCHIL, 2, suave=False)
    l.elipse(120, 48, 20, 5, CEMPASUCHIL)
    for dx in (-16, -8, 0, 8, 16):
        l.circulo(120 + dx, 42, 2.4, "#fff0c0")
    s = "#fbf0e4"  # pareja recortada en papel claro
    # Ella: talle alto y falda larga.
    l.circulo(96, 86, 7, s)
    l.forma([(90, 98), (102, 98), (104, 106)], s)
    l.forma([(90, 104), (104, 104), (112, 156), (80, 156)], s)
    l.trazo([(102, 104), (112, 112)], s, 3)
    l.forma([(90, 82), (96, 76), (102, 82), (98, 80)], s)
    # Él: frac con faldones y botas.
    l.circulo(144, 82, 7, s)
    l.forma([(136, 94), (152, 94), (152, 122), (156, 136), (146, 126), (136, 126)], s)
    l.trazo([(140, 124), (140, 156)], s, 5, suave=False)
    l.trazo([(148, 124), (150, 156)], s, 5, suave=False)
    l.trazo([(136, 100), (124, 112)], s, 3)
    l.fuera()


def popol_vuh(l: Lienzo) -> None:
    _ventana(l, "#2a6a5a")
    # Grecas escalonadas alrededor, de inspiración maya (diseño propio).
    for a in range(0, 360, 30):
        cx, cy = 120 + 70 * math.cos(math.radians(a)), 110 + 70 * math.sin(math.radians(a))
        pts = [(-6, 6), (-6, -2), (-2, -2), (-2, -6), (6, -6), (6, 2), (2, 2), (2, 6)]
        l.poligono([girar((cx + x * 1.4, cy + y * 1.4), (cx, cy), a) for x, y in pts], CEMPASUCHIL if a % 60 else TURQUESA)
    l.circulo(120, 110, 54, "#3a8a6a")
    for a in range(0, 360, 20):
        l.circulo(120 + 50 * math.cos(math.radians(a)), 110 + 50 * math.sin(math.radians(a)), 2.4, "#a8e0c0")
    # La mazorca al centro, con sus hojas.
    for g in (-24, 24):
        l.poligono(hoja((120, 156), girar((120, 76), (120, 156), g), 22), "#5fae3a")
    l.forma([(108, 146), (104, 110), (110, 76), (120, 64), (130, 76), (136, 110), (132, 146)], CEMPASUCHIL)
    for fila in range(9):
        y = 74 + fila * 8
        mitad = 9 if 1 < fila < 8 else 6
        for x in range(int(120 - mitad), int(120 + mitad) + 1, 6):
            l.circulo(x, y, 2.6, "#ffd87a")
    l.poligono(hoja((120, 156), (104, 96), 14), "#3a9a3a")
    l.poligono(hoja((120, 156), (138, 100), 12), "#2f8a3a")
    l.fuera()


def primero_sueno(l: Lienzo) -> None:
    _ventana(l, "#3a2a5a")
    # La ventana arqueada de la celda, con la noche afuera.
    l.forma([(60, 120), (60, 56), (90, 34), (120, 56), (120, 120)], "#0f0c2a")
    _estrellitas(l, 9, 18, y_max=118)
    l.circulo(100, 62, 9, "#fff0c8")
    l.circulo(104, 59, 8, "#0f0c2a")
    l.trazo([(90, 36), (90, 120)], "#3a2a5a", 3, suave=False)
    l.trazo([(60, 80), (120, 80)], "#3a2a5a", 3, suave=False)
    # El escritorio: libros, vela, tintero y pluma.
    rect(l, 20, 140, 220, 200, "#6a3a2a")
    rect(l, 20, 140, 220, 146, "#8a5a3a")
    for i, (h, c) in enumerate(((14, SANDIA), (10, TURQUESA), (12, CEMPASUCHIL))):
        y = 140 - sum((14, 10, 12)[:i + 1])
        rect(l, 50 + i * 3, y, 104 + i * 3, y + h, c)
        rect(l, 50 + i * 3, y + 2, 54 + i * 3, y + h - 2, PAPEL)
    rect(l, 150, 112, 160, 140, "#f8ecd0")  # vela
    l.forma([(151, 112), (155, 98), (159, 112)], CEMPASUCHIL)
    l.elipse(170, 136, 10, 4, "#1a1a2a")  # tintero
    rect(l, 162, 124, 178, 136, "#2a2a3a")
    l.trazo([(172, 126), (196, 80)], PAPEL, 2, suave=False)  # pluma
    l.poligono(hoja((180, 110), (198, 76), 9), "#f4f0e8")
    l.poligono([(120, 146), (170, 148), (166, 158), (118, 156)], "#f6ecd8")  # hoja escrita
    for y in (150, 153):
        l.trazo([(124, y), (160, y + 1)], "#8a7a6a", 1, suave=False)
    l.fuera()


# ------------------------------------------------------------------ música

def las_cuatro_estaciones(l: Lienzo) -> None:
    _ventana(l, "#fbe8c8")
    _pentagrama(l, 52, 8, 0, "#c8a880", [(60, 1, NOCHE3), (90, 3, NOCHE3), (170, 2, NOCHE3)])
    # Las cuatro estaciones en las esquinas.
    for x, y in ((56, 102), (64, 96), (50, 96)):
        l.circulo(x, y, 5, "#ff9ac0")
    l.circulo(186, 98, 9, CEMPASUCHIL)
    for a in range(0, 360, 45):
        l.trazo([girar((186, 84), (186, 98), a), girar((186, 80), (186, 98), a)], CEMPASUCHIL, 2.4, suave=False)
    l.poligono(hoja((52, 160), (74, 142), 12), MANDARINA)
    for a in range(0, 180, 60):
        l.trazo([girar((176, 150), (186, 150), a), girar((196, 150), (186, 150), a)], "#7ab0e8", 2.6, suave=False)
    # El violín, en diagonal.
    cuerpo = "#b8642a"
    c = (120, 130)
    def g(p):
        return girar(p, c, -30)
    l.elipse(*g((120, 148)), 26, 20, cuerpo, -30)
    l.elipse(*g((120, 116)), 21, 16, cuerpo, -30)
    l.elipse(*g((120, 132)), 16, 10, cuerpo, -30)
    for dx in (-8, 8):
        l.trazo([g((120 + dx, 124)), g((120 + dx * 0.6, 132)), g((120 + dx, 142))], "#3a1a0a", 2)
    l.trazo([g((120, 100)), g((120, 62))], "#2a1a12", 6, suave=False)  # mástil
    l.circulo(*g((120, 58)), 5, "#2a1a12")
    for dx in (-3, -1, 1, 3):
        l.trazo([g((120 + dx * 0.8, 158)), g((120 + dx * 0.5, 64))], "#f4e6cc", 0.8, suave=False)
    l.trazo([g((96, 108)), g((150, 166))], "#5a3a2a", 2, suave=False)  # arco
    l.fuera()


def novena_sinfonia(l: Lienzo) -> None:
    _ventana(l, "#ffcf6a")
    for a in range(-170, -9, 16):  # rayos de alegría
        l.poligono([(120, 150), girar((120, 40), (120, 150), a + 90), girar((120, 40), (120, 150), a + 98)], "#ffe08a")
    _pentagrama(l, 44, 6, 1, "#c88a2a", [(70, 2, NOCHE3), (110, 0, NOCHE3), (150, 3, NOCHE3), (184, 1, NOCHE3)])
    colores = [JACARANDA, SANDIA, TURQUESA, NOPAL]
    for fila, (y, n, r) in enumerate(((122, 6, 9), (146, 7, 10), (172, 6, 11))):
        ancho = 150 - fila * 4
        for k in range(n):
            x = 120 - ancho / 2 + (k + 0.5) * ancho / n
            col = colores[(k + fila) % 4]
            l.forma([(x - r - 4, y + 30), (x - r, y + 8), (x + r, y + 8), (x + r + 4, y + 30)], col)
            l.circulo(x, y, r, "#3a2440")
            l.elipse(x, y + 3, r * 0.32, r * 0.42, "#ff9a8a")  # boca abierta, cantando
    l.fuera()


def sonata_claro_de_luna(l: Lienzo) -> None:
    _ventana(l, "#1d2050")
    _estrellitas(l, 13, 26, y_max=100)
    l.circulo(156, 62, 22, "#fff4d0")
    l.circulo(150, 56, 5, "#f0e4b8")
    _pentagrama(l, 82, 10, 2, mezcla(PAPEL, "#1d2050", 0.55), [(56, 2, "#fff4d0"), (96, 0, "#fff4d0")], 1.2)
    rect(l, 20, 160, 220, 200, "#2a2a60")
    # Piano de cola de perfil, con la tapa abierta.
    negro, brillo = "#0c0a1a", "#3a3a6a"
    l.forma([(52, 146), (52, 124), (120, 122), (166, 116), (188, 126), (186, 146)], negro)
    l.poligono([(56, 124), (174, 80), (178, 86), (70, 124)], negro)  # tapa
    l.trazo([(120, 122), (130, 96)], brillo, 1.6, suave=False)
    rect(l, 52, 140, 96, 146, PAPEL)  # teclado
    for x in range(54, 96, 5):
        rect(l, x, 140, x + 2, 143, negro)
    for x in (60, 172):
        rect(l, x, 146, x + 6, 176, negro)
    rect(l, 112, 146, 118, 172, negro)
    l.trazo([(60, 124), (186, 124)], brillo, 1.4)
    l.fuera()


def la_flauta_magica(l: Lienzo) -> None:
    _ventana(l, "#1a1440")
    _estrellitas(l, 17, 40, y_max=196)
    for x, y, r in ((60, 60, 5), (180, 150, 4), (70, 160, 3.4), (186, 70, 3)):
        estrella(l, x, y, r, PAPEL)
    l.circulo(150, 64, 18, "#fff0c0")  # luna creciente
    l.circulo(160, 58, 16, "#1a1440")
    _pentagrama(l, 92, 12, 3.4, mezcla(PAPEL, "#1a1440", 0.5), [(60, 3, CEMPASUCHIL), (100, 1, ROSA), (170, 2, TURQUESA)], 1.2)
    # La flauta, en diagonal.
    p0, p1 = (52, 176), (190, 82)
    l.trazo([p0, p1], "#c8cce0", 9, suave=False)
    l.trazo([(p0[0] + 2, p0[1] - 3), (p1[0] + 2, p1[1] - 3)], "#f0f2fa", 2.4, suave=False)
    for t in (0.35, 0.45, 0.55, 0.65, 0.75):
        x, y = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
        l.circulo(x, y, 3, "#8a90b0")
    l.elipse(p1[0] - 12, p1[1] + 8, 4, 2.4, "#2a2a40", -34)
    for x, y in ((196, 70), (206, 58)):  # brillitos mágicos que salen
        l.destello(x, y, 4, CEMPASUCHIL)
    l.fuera()


def el_cascanueces(l: Lienzo) -> None:
    _ventana(l, "#2a5a8a")
    for x, y, r in ((50, 60, 4), (186, 80, 5), (64, 140, 3.4), (176, 150, 4), (90, 40, 3), (160, 40, 3)):
        for a in range(0, 180, 60):
            l.trazo([girar((x - r, y), (x, y), a), girar((x + r, y), (x, y), a)], PAPEL, 1.6, suave=False)
    rect(l, 20, 176, 220, 200, "#eef6fb")
    # Cascanueces de madera, al estilo de los juguetes tradicionales.
    rect(l, 100, 160, 140, 178, "#3a8a4a")  # base
    for x in (106, 124):
        rect(l, x, 128, x + 10, 160, "#1a1a2a")  # piernas/botas
    rect(l, 100, 92, 140, 130, "#d81e3a")  # casaca
    rect(l, 100, 124, 140, 130, "#1a1a2a")  # cinturón
    rect(l, 116, 124, 124, 130, CEMPASUCHIL)
    for y in (100, 108, 116):
        l.circulo(120, y, 2, CEMPASUCHIL)
    rect(l, 92, 94, 100, 124, "#d81e3a")
    rect(l, 140, 94, 148, 124, "#d81e3a")
    rect(l, 104, 62, 136, 92, "#f6d6b8")  # cabeza
    rect(l, 104, 80, 136, 92, PAPEL)  # barba
    rect(l, 110, 82, 130, 86, "#1a1a2a")  # la boca para romper nueces
    l.circulo(113, 70, 2.4, NOCHE)
    l.circulo(127, 70, 2.4, NOCHE)
    l.circulo(112, 76, 2.4, "#f48aa0")
    l.circulo(128, 76, 2.4, "#f48aa0")
    rect(l, 102, 30, 138, 62, "#1a1a2a")  # gorro alto
    rect(l, 102, 54, 138, 60, CEMPASUCHIL)
    l.circulo(120, 30, 4, CEMPASUCHIL)
    l.fuera()


def suites_para_violonchelo(l: Lienzo) -> None:
    _ventana(l, "#3a3050")
    l.poligono([(20, 150), (220, 150), (220, 200), (20, 200)], "#6a4a3a")  # piso
    for k in range(6):
        l.trazo([(120 + (k - 2.5) * 20, 150), (120 + (k - 2.5) * 70, 200)], "#5a3a2a", 1.4, suave=False)
    # Ventana alta y su luz sobre el piso.
    l.forma([(96, 140), (96, 50), (120, 32), (144, 50), (144, 140)], "#c8c0e0")
    l.trazo([(120, 34), (120, 140)], "#3a3050", 2.4, suave=False)
    l.poligono([(96, 150), (144, 150), (176, 200), (64, 200)], "#8a6a5a")
    # La silla y el violonchelo solo.
    rect(l, 140, 126, 168, 132, "#2a1a14")
    for x in (142, 164):
        rect(l, x, 132, x + 3, 160, "#2a1a14")
    rect(l, 162, 96, 166, 128, "#2a1a14")
    cuerpo = "#b8642a"
    l.elipse(104, 150, 22, 18, cuerpo)
    l.elipse(104, 116, 17, 14, cuerpo)
    l.elipse(104, 133, 13, 8, cuerpo)
    for dx in (-7, 7):
        l.trazo([(104 + dx, 124), (104 + dx * 0.6, 133), (104 + dx, 142)], "#3a1a0a", 2)
    l.trazo([(104, 102), (104, 60)], "#2a1a12", 5, suave=False)
    l.circulo(104, 56, 4.4, "#2a1a12")
    l.trazo([(104, 168), (100, 180)], "#2a1a12", 2, suave=False)  # la pica
    for dx in (-2.4, -0.8, 0.8, 2.4):
        l.trazo([(104 + dx, 160), (104 + dx * 0.6, 62)], "#f4e6cc", 0.8, suave=False)
    l.fuera()


def sobre_las_olas(l: Lienzo) -> None:
    _ventana(l, "#ffb8a0")
    _cielo(l, "#c86a9a", "#ffd0a0")
    _pentagrama(l, 56, 9, 0.6, mezcla(PAPEL, "#c86a9a", 0.3), [(70, 1, PAPEL), (120, 3, PAPEL), (166, 0, PAPEL)], 1.4)
    for i, (y, c) in enumerate(((150, "#4a8ad8"), (166, "#3a6ac0"), (182, "#2a4a9a"))):  # olas que son pentagrama
        l.forma([(20, y + 4)] + [(x, y + 6 * math.sin(x / 16 + i)) for x in range(20, 224, 8)] + [(230, 220), (10, 220)], c)
    # La pareja que baila un vals.
    s = "#3a2440"
    l.circulo(108, 92, 6.4, s)
    l.circulo(130, 88, 6.4, s)
    l.forma([(102, 100), (114, 100), (118, 112), (130, 146), (92, 146)], ROSA)  # vestido que gira
    l.forma([(124, 98), (136, 98), (138, 126), (126, 126)], s)
    l.trazo([(128, 126), (126, 148)], s, 4, suave=False)
    l.trazo([(134, 126), (138, 148)], s, 4, suave=False)
    l.trazo([(112, 102), (126, 104)], s, 3)
    l.trazo([(136, 100), (142, 88), (116, 86)], s, 3)
    l.fuera()


AVISO_POPOL = ("El Popol Vuh es texto sagrado del pueblo k'iche'; las grecas son diseño propio de inspiración maya, "
               "sin copiar glifos ni piezas. Revisar con abogado y, de ser posible, con alguien de la cultura.")

registrar("obra-literaria-clasica", ["don-quijote", "la-odisea", "divina-comedia", "frankenstein", "moby-dick", "los-miserables",
                                     "orgullo-y-prejuicio", "popol-vuh", "primero-sueno"], {
    "don-quijote": (TURQUESA, "Don Quijote", "A thin knight on a thin horse charging a windmill with his lance at sunset, while his squire watches on a donkey.", don_quijote),
    "la-odisea": (CEMPASUCHIL, "La Odisea", "A Greek ship with a striped sail, an eye painted on its bow and a row of oars on a rough sea at dusk.", la_odisea),
    "divina-comedia": (ROSA, "La Divina Comedia", "Two robed figures walking down a spiral of rings that grows darker toward the bottom, under a single star.", divina_comedia),
    "frankenstein": (JACARANDA, "Frankenstein", "A tall, lonely figure in a long coat, seen from behind, standing in a landscape of ice.", frankenstein),
    "moby-dick": (CEMPASUCHIL, "Moby Dick", "A white whale leaping out of the sea beside a small whaleboat with rowers and a harpoon.", moby_dick),
    "los-miserables": (TURQUESA, "Los Miserables", "A barricade of furniture and a cartwheel in a Paris street at dusk, with a red flag on top.", los_miserables),
    "orgullo-y-prejuicio": (LIMA, "Orgullo y prejuicio", "A couple in period clothes cut out in pale paper, facing each other in a ballroom under a chandelier.", orgullo_y_prejuicio),
    "popol-vuh": (ROSA, "Popol Vuh", "A golden ear of corn at the center, surrounded by a ring of stepped patterns inspired by ancient Maya art.", popol_vuh, AVISO_POPOL),
    "primero-sueno": (CEMPASUCHIL, "Primero sueño", "A night sky seen through the arched window of a cell, above a desk with books, a candle, an inkwell and a quill.", primero_sueno),
})

registrar("obra-musical-clasica", ["las-cuatro-estaciones", "novena-sinfonia", "sonata-claro-de-luna", "la-flauta-magica",
                                   "el-cascanueces", "suites-para-violonchelo", "sobre-las-olas"], {
    "las-cuatro-estaciones": (TURQUESA, "Las cuatro estaciones", "A violin over a wavy musical staff, with a blossom, a sun, an autumn leaf and a snowflake around it.", las_cuatro_estaciones),
    "novena-sinfonia": (JACARANDA, "Novena sinfonía", "Three rows of singing silhouettes with open mouths under a musical staff and rays of light.", novena_sinfonia),
    "sonata-claro-de-luna": (CEMPASUCHIL, "Sonata «Claro de luna»", "A grand piano with its lid open under a full moon, with a faint musical staff across the night sky.", sonata_claro_de_luna),
    "la-flauta-magica": (ROSA, "La flauta mágica", "A silver flute across a starry night with a crescent moon, colored notes and sparkles coming out of it.", la_flauta_magica),
    "el-cascanueces": (LIMA, "El cascanueces", "A wooden nutcracker soldier with a red coat and a tall black hat, surrounded by snowflakes.", el_cascanueces),
    "suites-para-violonchelo": (TURQUESA, "Suites para violonchelo", "A lone cello beside an empty chair in a quiet hall, lit by a tall arched window.", suites_para_violonchelo),
    "sobre-las-olas": (CEMPASUCHIL, "Sobre las olas", "A couple dancing a waltz in front of waves that sway like a musical staff, at sunset.", sobre_las_olas),
})
