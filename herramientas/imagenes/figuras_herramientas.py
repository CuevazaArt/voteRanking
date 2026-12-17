"""Herramientas del oficio: mejor-editor, mejor-sistema-operativo, mejor-control-de-versiones y
tabuladores-o-espacios.

Metáforas propias, sin logos ni mascotas: ni pingüino, ni diablito, ni pez globo, ni manzana, ni ventana de
cuatro colores, ni conejo, ni el rombo de ramas de un programa de versiones.
"""

from __future__ import annotations

import math
import random

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, TURQUESA,
    Lienzo, hoja, girar,
)
from registro import registrar
from figuras_cielo import mezcla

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


def _mano(l: Lienzo, x: float, y: float, color: str, giro: float = 0, k: float = 1) -> None:
    """Mano vista desde arriba, con los dedos hacia arriba."""
    l.elipse(x, y, 11 * k, 9 * k, color, giro)
    for i, dx in enumerate((-7, -2.4, 2.4, 7)):
        largo = (10, 12, 12, 9)[i] * k
        p0 = girar((x + dx * k, y - 4 * k), (x, y), giro)
        p1 = girar((x + dx * k, y - 4 * k - largo), (x, y), giro)
        l.trazo([p0, p1], color, 4.6 * k)
    l.trazo([girar((x - 10 * k, y + 2 * k), (x, y), giro), girar((x - 17 * k, y - 6 * k), (x, y), giro)], color, 4.6 * k)


def _teclado(l: Lienzo, x0, y0, x1, y1, cuerpo: str, tecla: str) -> None:
    rect(l, x0, y0, x1, y1, cuerpo)
    filas = 4
    alto = (y1 - y0 - 8) / filas
    for f in range(filas):
        y = y0 + 4 + f * alto
        x = x0 + 4 + f * 3
        while x + 10 < x1 - 4:
            rect(l, x, y + 1, x + 10, y + alto - 1.4, tecla)
            x += 13


# ------------------------------------------------------------------ editores

def vim(l: Lienzo) -> None:
    _ventana(l, "#3a3466")
    rect(l, 20, 120, 220, 210, "#5a4a3a")
    # Muy al fondo, un ratón olvidado, cubierto de polvo y telarañas.
    l.trazo([(160, 82), (150, 60), (136, 44)], "#8a8a98", 2)
    l.elipse(166, 98, 16, 22, "#a8a8b6", -12)
    l.trazo([(162, 78), (166, 96)], "#7a7a88", 1.6, suave=False)
    for r in (8, 14, 20):  # telaraña en la esquina del ratón
        l.trazo([(150 + r * math.cos(math.radians(a)), 80 + r * math.sin(math.radians(a))) for a in range(-10, 101, 22)],
                "#d8d8e8", 0.9)
    for a in range(-10, 101, 22):
        l.trazo([(150, 80), (150 + 22 * math.cos(math.radians(a)), 80 + 22 * math.sin(math.radians(a)))], "#d8d8e8", 0.9, suave=False)
    az = random.Random(2)
    for _ in range(22):
        l.circulo(166 + az.uniform(-13, 13), 98 + az.uniform(-18, 18), 1.1, "#e4e4ec")
    # El teclado y las dos manos trabajando.
    _teclado(l, 30, 128, 170, 188, "#2a2a3a", "#4a4a66")
    _mano(l, 70, 168, "#e8b48a", -8, 1.2)
    _mano(l, 130, 168, "#e8b48a", 8, 1.2)
    l.fuera()


def neovim(l: Lienzo) -> None:
    _ventana(l, "#8a5a3a")
    for x in range(20, 220, 16):  # tablones de madera
        rect(l, x, 24, x + 15, 150, "#9a6a44" if (x // 16) % 2 else "#a8764c")
    rect(l, 20, 150, 220, 210, "#6a4028")
    rect(l, 30, 140, 210, 152, "#5a3420")
    # Herramientas viejas colgadas en la pared.
    l.forma([(44, 86), (92, 86), (92, 104), (54, 104)], "#c8ccd8")  # serrucho
    for x in range(56, 92, 5):
        l.poligono([(x, 104), (x + 5, 104), (x + 2.5, 108)], "#c8ccd8")
    l.forma([(92, 82), (106, 82), (108, 104), (92, 108)], "#7a4a2a")
    l.trazo([(124, 80), (124, 124)], "#7a4a2a", 5, suave=False)  # martillo
    rect(l, 114, 74, 136, 84, "#6a7080")
    for i, x in enumerate((150, 160, 170)):  # formones
        l.trazo([(x, 78), (x, 100)], "#8a5a2a", 5, suave=False)
        l.trazo([(x, 100), (x, 118 + i * 3)], "#c8ccd8", 3, suave=False)
    l.trazo([(196, 80), (184, 122)], "#8a5a2a", 4, suave=False)  # compás de carpintero
    l.trazo([(196, 80), (206, 122)], "#8a5a2a", 4, suave=False)
    # Lámparas modernas colgando, con luz fría.
    for x in (78, 160):
        l.trazo([(x, 24), (x, 48)], "#1a1a22", 1.4, suave=False)
        l.circulo(x, 62, 16, mezcla("#bff4ff", "#a8764c", 0.55))
        l.forma([(x - 12, 58), (x - 8, 48), (x + 8, 48), (x + 12, 58)], "#1a1a22")
        l.elipse(x, 59, 10, 3, "#e8ffff")
    l.elipse(78, 150, 40, 6, mezcla("#bff4ff", "#6a4028", 0.6))
    l.elipse(160, 150, 40, 6, mezcla("#bff4ff", "#6a4028", 0.6))
    # Un cepillo de carpintero sobre el banco.
    l.forma([(96, 140), (100, 128), (142, 128), (146, 140)], "#c8945a")
    l.trazo([(128, 128), (136, 116)], "#3a2a1e", 6)
    l.fuera()

def emacs(l: Lienzo) -> None:
    _ventana(l, "#c8e0f4")
    # El escritorio, que se despliega hasta volverse ciudad.
    madera, madera2 = "#a8784a", "#8a5a32"
    l.poligono([(30, 150), (210, 150), (200, 190), (40, 190)], madera2)
    l.poligono([(24, 140), (216, 140), (210, 152), (30, 152)], madera)
    for x0, x1 in ((44, 92), (148, 196)):  # cajones abiertos, con edificios adentro
        rect(l, x0, 156, x1, 172, "#b88a5a")
        rect(l, (x0 + x1) / 2 - 6, 162, (x0 + x1) / 2 + 6, 165, CEMPASUCHIL)
    az = random.Random(6)
    colores = [SANDIA, TURQUESA, CEMPASUCHIL, JACARANDA, LIMA, CIELO, MANDARINA]
    x = 32
    while x < 206:
        w = az.uniform(10, 18)
        h = az.uniform(20, 82) * (1 - abs(x - 120) / 160)
        col = az.choice(colores)
        rect(l, x, 140 - h, x + w, 140, col)
        for wy in range(int(140 - h + 5), 136, 8):
            rect(l, x + 3, wy, x + w - 3, wy + 3, mezcla(col, PAPEL, 0.6))
        x += w + 2
    l.circulo(120, 44, 4, CEMPASUCHIL)  # la torre más alta tiene su lucecita
    l.trazo([(120, 48), (120, 60)], NOCHE3, 1.4, suave=False)
    l.fuera()


def nano(l: Lienzo) -> None:
    _ventana(l, "#f4d8a8")
    # Libretita de bolsillo con lápiz corto sujeto por una liga.
    l.poligono([(70, 168), (74, 52), (164, 56), (166, 172)], "#c84a3a")
    l.poligono([(70, 168), (74, 52), (80, 52), (76, 168)], "#a83a2e")
    l.poligono([(84, 160), (86, 62), (156, 66), (156, 164)], "#fff8e8")
    for i in range(8):
        y = 76 + i * 10
        l.trazo([(92, y), (150, y + 0.6)], "#c8d8e8", 1.2, suave=False)
    l.trazo([(70, 118), (166, 120)], "#2a2a34", 4, suave=False)  # la liga
    # El lápiz corto, bajo la liga.
    l.trazo([(98, 136), (150, 100)], CEMPASUCHIL, 9, suave=False)
    l.poligono([(150, 100), (160, 90), (154, 106)], "#f4d8b0")
    l.poligono([(156, 95), (160, 90), (158, 98)], "#3a3a44")
    l.trazo([(94, 139), (100, 135)], "#e87a8a", 9, suave=False)
    l.trazo([(100, 135), (104, 132)], "#b8bcc8", 9, suave=False)
    l.fuera()


def helix(l: Lienzo) -> None:
    _ventana(l, "#1a1440")
    # Escalera de caracol vista desde arriba: peldaños como rebanadas que giran hacia el centro.
    for i in range(36):
        a0 = i * 20
        r0 = 84 - i * 1.9
        r1 = r0 - 22
        if r1 < 8:
            break
        p = [girar((120 + r0, 110), (120, 110), a0), girar((120 + r0, 110), (120, 110), a0 + 18),
             girar((120 + r1, 110), (120, 110), a0 + 18), girar((120 + r1, 110), (120, 110), a0)]
        t = i / 36
        l.poligono(p, mezcla(mezcla(JACARANDA, CIELO, t), "#1a1440", 0.15 + t * 0.4))
        l.trazo([p[0], p[3]], mezcla("#e8f4ff", "#1a1440", t * 0.5), 1.6, suave=False)
    l.circulo(120, 110, 10, "#0c0a24")
    l.circulo(120, 110, 4, "#e8f4ff")
    l.fuera()


def ed(l: Lienzo) -> None:
    _ventana(l, "#2a2a34")
    # Una terminal casi vacía.
    rect(l, 34, 44, 206, 168, "#0c1410")
    rect(l, 34, 44, 206, 56, "#3a3a46")
    for i, col in enumerate((SANDIA, CEMPASUCHIL, LIMA)):
        l.circulo(43 + i * 9, 50, 2.6, col)
    verde = "#7aff9a"
    # Solo un signo de interrogación, grande, y el cursor.
    l.trazo([(80, 88), (84, 76), (96, 70), (108, 74), (112, 86), (106, 98), (98, 104), (98, 120)], verde, 7)
    l.circulo(98, 136, 4.6, verde)
    rect(l, 120, 124, 134, 142, mezcla(verde, "#0c1410", 0.25))
    rect(l, 34, 168, 206, 176, "#3a3a46")
    l.fuera()


def vs_code(l: Lienzo) -> None:
    _ventana(l, "#ffe0b0")
    rect(l, 20, 140, 220, 210, "#d8b890")
    for x in range(20, 220, 20):  # adoquines
        for y in range(146, 210, 12):
            rect(l, x + (6 if (y // 12) % 2 else 0), y, x + 16 + (6 if (y // 12) % 2 else 0), y + 9, "#c8a87e")
    # Puestos de mercado con toldos de colores, cada uno con una herramienta distinta.
    puestos = [(30, 74, SANDIA), (78, 122, TURQUESA), (126, 170, JACARANDA), (174, 218, CEMPASUCHIL)]
    for i, (x0, x1, col) in enumerate(puestos):
        rect(l, x0 + 3, 92, x0 + 6, 140, "#7a4a2a")
        rect(l, x1 - 6, 92, x1 - 3, 140, "#7a4a2a")
        for k in range(4):
            w = (x1 - x0) / 4
            l.poligono([(x0 + k * w, 80), (x0 + (k + 1) * w, 80), (x0 + (k + 1) * w, 94), (x0 + k * w, 94)],
                       col if k % 2 == 0 else PAPEL)
            l.circulo(x0 + k * w + w / 2, 94, w / 2, col if k % 2 == 0 else PAPEL)
        rect(l, x0 + 2, 118, x1 - 2, 128, "#a8744a")
        cx = (x0 + x1) / 2
        if i == 0:  # martillo
            l.trazo([(cx - 8, 116), (cx + 6, 102)], "#7a4a2a", 3, suave=False)
            rect(l, cx + 2, 96, cx + 14, 104, "#6a7080")
        elif i == 1:  # llave
            l.trazo([(cx - 8, 116), (cx + 6, 102)], "#9aa0b0", 4, suave=False)
            l.circulo(cx + 8, 100, 5, "#9aa0b0")
            l.circulo(cx + 9, 99, 2, PAPEL)
        elif i == 2:  # pincel
            l.trazo([(cx - 8, 116), (cx + 4, 104)], "#c8945a", 3, suave=False)
            l.poligono(hoja((cx + 4, 104), (cx + 12, 96), 5), SANDIA)
        else:  # regla y escuadra
            l.poligono([(cx - 10, 116), (cx + 10, 116), (cx - 10, 98)], "#f4d06a")
    for x, col in ((60, "#3a2440"), (150, "#5a3a5a"), (104, "#2a3a5a")):  # gente paseando
        l.circulo(x, 150, 5, col)
        l.forma([(x - 6, 176), (x - 5, 158), (x + 5, 158), (x + 6, 176)], col)
    l.fuera()


# ------------------------------------------------------------------ sistemas operativos

def linux(l: Lienzo) -> None:
    _ventana(l, "#bfe6d8")
    _cielo(l, "#9ad4e8", "#e8f6e4")
    l.forma([(20, 120), (80, 104), (150, 112), (230, 100), (230, 220), (10, 220)], "#6ab45a")
    l.forma([(20, 150), (90, 140), (170, 148), (230, 138), (230, 220), (10, 220)], "#4a9a4a")
    az = random.Random(31)
    # Un bosque de árboles distintos.
    arboles = [(42, 118, 0), (66, 112, 1), (102, 110, 2), (138, 112, 0), (172, 108, 1), (198, 106, 2)]
    for x, y, tipo in arboles:
        rect(l, x - 2, y - 4, x + 2, y + 8, "#7a4a2a")
        if tipo == 0:
            l.poligono([(x - 12, y), (x + 12, y), (x, y - 30)], "#2f7a3a")
        elif tipo == 1:
            l.circulo(x, y - 14, 13, "#5aa83a")
        else:
            l.elipse(x, y - 16, 8, 16, "#3a8a5a")
    # Muchas manos de tonos distintos plantando arbolitos.
    tonos = ["#f2c9a0", "#c88a5a", "#8a5a3a", "#e8b48a", "#5a3a2a"]
    for i, (x, y) in enumerate(((50, 170), (96, 162), (140, 172), (184, 164))):
        l.elipse(x, y + 6, 12, 4, "#5a3a22")
        l.trazo([(x, y + 4), (x, y - 12)], "#5a8a2a", 2.4, suave=False)
        l.poligono(hoja((x, y - 6), (x - 10, y - 14), 6), "#7ad04a")
        l.poligono(hoja((x, y - 10), (x + 10, y - 18), 6), "#6ac04a")
        _mano(l, x + 14, y + 6, tonos[i], 40 if i % 2 else -40, 0.6)
    l.fuera()


def freebsd(l: Lienzo) -> None:
    _ventana(l, "#c8dcec")
    rect(l, 20, 170, 220, 210, "#7aa85a")
    # Casa de piedra sólida.
    piedra, piedra2 = "#b8b0a0", "#9a9284"
    rect(l, 40, 86, 200, 172, piedra)
    az = random.Random(12)
    for fila in range(7):
        y = 88 + fila * 12
        x = 40 + (8 if fila % 2 else 0)
        while x < 200:
            w = az.uniform(14, 24)
            rect(l, x + 1, y + 1, min(x + w, 199), y + 11, az.choice([piedra, piedra2, "#c8c0b0"]))
            x += w
    l.poligono([(30, 88), (210, 88), (120, 40)], "#7a4a3a")
    # Ventana grande con una biblioteca ordenada a la vista.
    rect(l, 64, 104, 176, 156, "#5a3a2a")
    rect(l, 68, 108, 172, 152, "#ffe6b0")
    for fila, y in enumerate((108, 124, 140)):
        x = 70
        colores = [SANDIA, TURQUESA, CEMPASUCHIL, JACARANDA, NOPAL, CIELO]
        k = 0
        while x < 168:
            w = 4 + (k * 7 + fila) % 4
            rect(l, x, y + 2, x + w, y + 14, colores[(k + fila) % 6])
            x += w + 1
            k += 1
        rect(l, 68, y + 14, 172, y + 16, "#8a5a3a")
    l.trazo([(120, 104), (120, 156)], "#5a3a2a", 3, suave=False)
    rect(l, 108, 160, 132, 172, "#5a3a2a")
    l.fuera()


def openbsd(l: Lienzo) -> None:
    _ventana(l, "#7aa8d8")
    _cielo(l, "#5a7ab8", "#c8e0f0")
    l.forma([(20, 170), (60, 166), (100, 176), (160, 168), (230, 176), (230, 220), (10, 220)], "#2a5a8a")
    # El acantilado.
    roca, roca2 = "#6a6070", "#4a4252"
    l.poligono([(70, 220), (80, 120), (100, 108), (170, 106), (186, 124), (200, 220)], roca)
    l.poligono([(170, 106), (186, 124), (200, 220), (176, 220)], roca2)
    # Fortaleza pequeña con una sola puerta pesada.
    muro = "#a8a0a8"
    rect(l, 96, 66, 176, 108, muro)
    for x in range(96, 176, 12):
        rect(l, x, 58, x + 7, 66, muro)
    rect(l, 120, 42, 152, 108, "#b8b0b8")
    for x in range(120, 152, 10):
        rect(l, x, 34, x + 6, 42, "#b8b0b8")
    l.forma([(126, 108), (126, 84), (136, 76), (146, 84), (146, 108)], "#3a2a1e")
    for y in (88, 98):
        l.trazo([(127, y), (145, y)], "#8a8a94", 2, suave=False)
    l.circulo(141, 96, 1.8, CEMPASUCHIL)
    rect(l, 132, 52, 140, 62, "#3a3048")
    l.fuera()


def macos(l: Lienzo) -> None:
    _ventana(l, "#d8ecf6")
    _cielo(l, "#a8d0ec", "#f0f8fc")
    # Cimientos de piedra antigua.
    piedra = ["#b8a888", "#a8987a", "#c8b898"]
    for fila in range(3):
        y = 150 + fila * 14
        x = 30 - fila * 6
        k = 0
        while x < 214:
            w = 22 + (k * 7) % 12
            rect(l, x + 1, y + 1, x + w, y + 13, piedra[(k + fila) % 3])
            x += w
            k += 1
    # Edificio de vidrio y aluminio encima.
    alu, vidrio, vidrio2 = "#c8ccd4", "#9ad0ec", "#bfe4f6"
    rect(l, 60, 52, 180, 150, alu)
    for col in range(5):
        for fila in range(6):
            x, y = 64 + col * 23.2, 56 + fila * 15.6
            rect(l, x, y, x + 20, y + 12.6, vidrio if (col + fila) % 3 else vidrio2)
    l.poligono([(64, 56), (90, 56), (64, 120)], "#e4f4fc")  # reflejo
    rect(l, 56, 48, 184, 52, "#a8acb6")
    l.fuera()


def windows(l: Lienzo) -> None:
    _ventana(l, "#3a3a6a")
    rect(l, 20, 24, 220, 70, "#4a4a7a")
    for x in range(30, 220, 24):  # luces del techo
        rect(l, x, 30, x + 14, 33, "#e8e8f8")
    rect(l, 20, 70, 220, 210, "#8a8aa8")
    # Filas y filas de escritorios en perspectiva, cada uno con su lámpara encendida.
    for fila in range(6):
        y = 74 + fila * fila * 3.6 + fila * 6
        k = 0.35 + fila * 0.16
        paso = 34 * k
        n = int(200 / paso) + 2
        for i in range(n):
            x = 120 + (i - n / 2) * paso
            w, h = 26 * k, 8 * k
            rect(l, x - w / 2, y, x + w / 2, y + h, "#c8a87a")
            rect(l, x - w / 2, y + h, x - w / 2 + 2 * k, y + h + 10 * k, "#6a5a4a")
            l.circulo(x + w * 0.3, y - 6 * k, 5 * k, mezcla("#fff0a0", "#3a3a6a", 0.4))
            l.circulo(x + w * 0.3, y - 6 * k, 2.6 * k, "#fff4c0")
            rect(l, x - 6 * k, y - 10 * k, x + 4 * k, y, "#4a5a8a")
    l.fuera()


def plan_9(l: Lienzo) -> None:
    _ventana(l, "#f4c8d8")
    _cielo(l, "#c8a8e8", "#ffe0d0")
    l.circulo(172, 66, 10, "#fff4e0")
    rect(l, 20, 150, 220, 210, "#a8b8d8")
    # Ciudad futurista elegante y casi vacía, a lo lejos: torres finas con aguja.
    torres = [(52, 98, 7), (70, 72, 6), (88, 108, 9), (106, 56, 7), (124, 90, 10), (144, 74, 6), (162, 102, 8), (182, 86, 6)]
    for i, (x, top, w) in enumerate(torres):
        claro, sombra = ("#f4eefa", "#d0c4e8") if i % 2 else ("#e8def6", "#c4b4e0")
        l.poligono([(x - w, 150), (x - w * 0.5, top), (x, top - 6), (x, 150)], claro)
        l.poligono([(x, 150), (x, top - 6), (x + w * 0.5, top), (x + w, 150)], sombra)
        l.trazo([(x, top - 6), (x, top - 18)], "#b8a8d8", 1.2, suave=False)
        for y in range(int(top + 10), 146, 12):
            l.trazo([(x - w * 0.3, y), (x + w * 0.3, y)], "#b8acd8", 1, suave=False)
    l.trazo([(46, 122), (196, 118)], "#c8bce4", 2, suave=False)  # un puente fino
    l.elipse(120, 154, 94, 6, "#c8d0e8")
    for x in (88, 162):  # dos únicas lucecitas
        l.circulo(x, 132, 2, CEMPASUCHIL)
    l.fuera()


def git(l: Lienzo) -> None:
    _ventana(l, "#e8f4d8")
    rect(l, 20, 176, 220, 210, "#8ab45a")
    tronco = "#7a4a2a"
    # Un árbol cuyas ramas se separan y se vuelven a juntar.
    l.trazo([(120, 180), (120, 140)], tronco, 12, suave=False)
    l.trazo([(120, 144), (90, 112), (84, 80), (100, 52), (120, 40)], tronco, 7)
    l.trazo([(120, 144), (150, 110), (156, 80), (140, 52), (120, 40)], tronco, 7)
    l.trazo([(90, 112), (60, 92), (54, 64)], tronco, 5)
    l.trazo([(60, 92), (84, 80)], tronco, 4)
    l.trazo([(150, 110), (182, 94), (186, 64)], tronco, 5)
    l.trazo([(182, 94), (156, 80)], tronco, 4)
    l.trazo([(84, 80), (120, 70), (156, 80)], tronco, 4)
    for (x, y), col in (((120, 40), CEMPASUCHIL), ((54, 64), SANDIA), ((186, 64), TURQUESA), ((84, 80), JACARANDA),
                        ((156, 80), LIMA), ((120, 70), ROSA), ((60, 92), CIELO), ((182, 94), MANDARINA)):
        l.circulo(x, y, 8, col)
        l.circulo(x - 2, y - 2, 2.6, mezcla(col, PAPEL, 0.6))
    l.fuera()


def mercurial(l: Lienzo) -> None:
    _ventana(l, "#e8e0f0")
    rect(l, 20, 150, 220, 210, "#7a5a4a")
    rect(l, 20, 150, 220, 155, "#94705c")
    # Bitácora abierta.
    l.poligono([(100, 166), (104, 112), (154, 116), (152, 172)], "#f4ead0")
    l.poligono([(152, 172), (154, 116), (204, 110), (206, 166)], "#faf2dc")
    for i in range(6):
        y = 124 + i * 7
        l.trazo([(110, y), (146, y + 0.6)], "#a89a80", 1.2, suave=False)
        l.trazo([(160, y - 2), (198, y - 3)], "#a89a80", 1.2, suave=False)
    # El termómetro viejo de vidrio, de pie.
    rect(l, 56, 40, 88, 156, "#c8a87a")
    l.trazo([(72, 52), (72, 140)], "#eef4f8", 8, suave=False)
    l.trazo([(72, 96), (72, 142)], "#c8202e", 3.4, suave=False)
    l.circulo(72, 144, 7, "#c8202e")
    l.circulo(70, 142, 2, "#f48a96")
    for k in range(10):
        y = 56 + k * 8
        l.trazo([(78, y), (84 if k % 2 == 0 else 81, y)], "#5a3a2a", 1.2, suave=False)
    l.fuera()


def subversion(l: Lienzo) -> None:
    _ventana(l, "#e8dcc8")
    rect(l, 20, 150, 220, 210, "#a87a52")
    # Archivo central: estantes con casilleros marcados por puntos (sin números escritos).
    rect(l, 34, 34, 206, 150, "#7a5a3a")
    for fila in range(4):
        for col in range(6):
            x, y = 40 + col * 27.5, 40 + fila * 27
            rect(l, x, y, x + 24, y + 23, "#f4e2c0")
            rect(l, x + 3, y + 8, x + 21, y + 21, ["#c8945a", "#b8844a", "#d8a46a"][(col + fila) % 3])
            n = (fila * 6 + col) % 4 + 1
            for k in range(n):
                l.circulo(x + 6 + k * 4, y + 4, 1.2, NOCHE3)
    # Un solo mostrador, al frente.
    rect(l, 70, 140, 170, 176, "#5a3a22")
    rect(l, 64, 134, 176, 142, "#8a5a32")
    l.circulo(150, 128, 5, CEMPASUCHIL)  # timbre
    rect(l, 144, 130, 156, 134, "#8a6a2a")
    l.fuera()


def fossil(l: Lienzo) -> None:
    _ventana(l, "#3a2a1e")
    # Gota de ámbar con un insecto atrapado.
    l.forma([(120, 36), (156, 90), (164, 130), (148, 166), (120, 178), (92, 166), (76, 130), (84, 90)], "#d8801e")
    l.forma([(120, 46), (150, 92), (156, 128), (142, 160), (120, 170), (98, 160), (84, 128), (90, 92)], "#f0a030")
    l.forma([(100, 80), (114, 60), (112, 86), (98, 110)], "#ffd890")  # brillo
    # El insecto.
    ins = "#4a2a14"
    l.elipse(122, 124, 7, 15, ins, 10)
    l.circulo(119, 106, 5, ins)
    for lado in (-1, 1):
        for k in range(3):
            y = 116 + k * 8
            l.trazo([(122, y), (122 + lado * 14, y - 4 + k * 4), (122 + lado * 18, y + 4 + k * 2)], ins, 1.6)
        l.elipse(122 + lado * 12, 118, 12, 5, mezcla("#ffe8c0", "#f0a030", 0.4), lado * 30)
        l.trazo([(118, 102), (114 + lado * 8, 92)], ins, 1.2)
    l.fuera()


def cvs(l: Lienzo) -> None:
    _ventana(l, "#e0d4c0")
    madera, madera2 = "#8a5a32", "#a8703e"
    rect(l, 40, 44, 200, 178, madera)
    for fila in range(4):
        for col in range(4):
            x, y = 46 + col * 38.5, 50 + fila * 31
            rect(l, x, y, x + 34, y + 26, madera2)
            rect(l, x + 11, y + 6, x + 23, y + 11, "#f4e8c8")
            l.trazo([(x + 13, y + 18), (x + 21, y + 18)], "#d8b060", 3, suave=False)
    # Un cajón jalado hacia afuera con fichas amarillentas.
    x, y = 84.5, 112
    l.poligono([(x - 6, y + 34), (x + 40, y + 34), (x + 44, y + 22), (x - 2, y + 22)], madera2)
    for k in range(7):
        l.poligono([(x + 2 + k * 5, y + 26), (x + 8 + k * 5, y + 26), (x + 10 + k * 5, y + 6), (x + 4 + k * 5, y + 6)],
                   "#f0dca0" if k % 2 else "#e4cc88")
    l.poligono([(x - 6, y + 34), (x + 40, y + 34), (x + 40, y + 52), (x - 6, y + 52)], "#9a6434")
    rect(l, x + 11, y + 40, x + 23, y + 45, "#f4e8c8")
    l.fuera()


def carpeta_final_v2(l: Lienzo) -> None:
    _ventana(l, "#2a3050")
    # Un monitor con el escritorio lleno de carpetas casi iguales.
    rect(l, 30, 40, 210, 156, "#1a1a24")
    rect(l, 36, 46, 204, 150, "#4a7ab0")
    for fila in range(4):
        for col in range(6):
            x, y = 44 + col * 27, 52 + fila * 24
            tono = CEMPASUCHIL if (fila, col) != (2, 4) else "#ffd890"
            l.poligono([(x, y + 2), (x + 7, y + 2), (x + 9, y + 5), (x + 18, y + 5), (x + 18, y + 16), (x, y + 16)], tono)
            l.trazo([(x + 2, y + 20), (x + 16, y + 20)], "#cfe0f0", 1.6, suave=False)  # nombre ilegible
            if (fila + col) % 5 == 0:
                l.trazo([(x + 12, y + 20), (x + 16, y + 20)], SANDIA, 1.6, suave=False)
    rect(l, 108, 156, 132, 172, "#3a3a46")
    rect(l, 88, 172, 152, 178, "#3a3a46")
    l.fuera()


# ------------------------------------------------------------------ tabuladores o espacios

def _sangria(l: Lienzo, fondo: str, marca) -> None:
    _ventana(l, fondo)
    rect(l, 38, 42, 202, 178, "#1f1a3a")
    niveles = [0, 1, 2, 2, 1, 2, 0]
    colores = [JACARANDA, TURQUESA, CEMPASUCHIL, SANDIA]
    for i, nivel in enumerate(niveles):
        y = 52 + i * 18
        x = marca(l, 48, y + 5.5, nivel)
        largo = [90, 70, 52][nivel]
        rect(l, x, y, min(x + largo, 196), y + 11, colores[nivel])


def _con_flecha(l, x, y, nivel):
    if nivel == 0:
        return x
    fin = x + nivel * 30 - 8
    l.trazo([(x, y), (fin, y)], "#b8b0e8", 3, suave=False)
    l.poligono([(fin, y - 5), (fin + 6, y), (fin, y + 5)], "#b8b0e8")
    return x + nivel * 30


def _con_puntos(paso_punto: float, por_nivel: int, radio: float = 2.2):
    def marca(l, x, y, nivel):
        for k in range(nivel * por_nivel):
            l.circulo(x + 2 + k * paso_punto, y, radio, "#b8b0e8")
        return x + nivel * por_nivel * paso_punto
    return marca


def tabuladores(l: Lienzo) -> None:
    _sangria(l, "#c8f4e8", _con_flecha)


def dos_espacios(l: Lienzo) -> None:
    _sangria(l, "#f4e8c8", _con_puntos(7, 2, 2.6))


def cuatro_espacios(l: Lienzo) -> None:
    _sangria(l, "#f4d4e0", _con_puntos(6, 4, 2.2))


def ocho_espacios(l: Lienzo) -> None:
    _sangria(l, "#dcd8f4", _con_puntos(5, 8, 1.8))


AVISO = ("Metáfora propia, sin logo, mascota ni colores de marca. El nombre puede ser marca registrada; revisar el uso "
         "de nombres con abogado junto con los demás del catálogo.")

registrar("mejor-editor", ["vim", "neovim", "emacs", "nano", "helix", "ed", "vs-code"], {
    "vim": (LIMA, "Vim", "Two hands on a keyboard while, far in the back, a mouse sits covered in dust and cobwebs.", vim),
    "neovim": (TURQUESA, "Neovim", "An old wooden workshop with hand tools on the walls, lit by modern hanging lamps.", neovim),
    "emacs": (JACARANDA, "Emacs", "A desk whose top and open drawers unfold into a colorful miniature city.", emacs),
    "nano": (CEMPASUCHIL, "nano", "A small pocket notebook with a short pencil held under a rubber band.", nano),
    "helix": (CIELO, "Helix", "A glowing spiral staircase seen from above, its steps turning toward the center.", helix),
    "ed": (ROSA, "ed", "An almost empty terminal window showing only a question mark and a cursor.", ed),
    "vs-code": (MANDARINA, "Visual Studio Code", "A busy market square with striped stalls, each one offering a different tool.", vs_code, AVISO),
})

registrar("mejor-sistema-operativo", ["linux", "freebsd", "openbsd", "macos", "windows", "plan-9"], {
    "linux": (LIMA, "Linux", "A wide forest of different trees while many hands in different skin tones plant new saplings.", linux, AVISO),
    "freebsd": (CEMPASUCHIL, "FreeBSD", "A solid stone house with a large window showing a tidy library inside.", freebsd, AVISO),
    "openbsd": (TURQUESA, "OpenBSD", "A small stone fortress on a sea cliff with a single heavy wooden door.", openbsd, AVISO),
    "macos": (CIELO, "macOS", "A glass and aluminum building standing on ancient stone foundations.", macos, AVISO),
    "windows": (JACARANDA, "Windows", "A huge open office with rows and rows of desks, each with its lamp switched on.", windows, AVISO),
    "plan-9": (ROSA, "Plan 9", "An elegant, almost empty futuristic city of slender towers seen from far away at dusk.", plan_9),
})

registrar("mejor-control-de-versiones", ["git", "mercurial", "subversion", "fossil", "cvs", "carpeta-final-v2"], {
    "git": (MANDARINA, "Git", "A tree whose branches split apart and join together again, with colored fruit where they meet.", git, AVISO),
    "mercurial": (JACARANDA, "Mercurial", "An old glass thermometer on a wooden stand beside an open logbook.", mercurial),
    "subversion": (CEMPASUCHIL, "Subversion", "A central archive of shelves with marked boxes and a single counter with a bell in front.", subversion),
    "fossil": (CEMPASUCHIL, "Fossil", "An insect preserved inside a glowing drop of amber.", fossil),
    "cvs": (TURQUESA, "CVS", "An old wooden card catalog with one drawer pulled out, full of yellowed cards.", cvs),
    "carpeta-final-v2": (ROSA, "La carpeta «final_final_v2»", "A computer screen crowded with folders that all look almost the same.", carpeta_final_v2),
})

registrar("tabuladores-o-espacios", ["tabuladores", "dos-espacios", "cuatro-espacios", "ocho-espacios"], {
    "tabuladores": (TURQUESA, "Tabuladores", "Rows of colored code blocks whose indentation is marked by a single arrow per level.", tabuladores),
    "dos-espacios": (CEMPASUCHIL, "Dos espacios", "Rows of colored code blocks with short indentation, two small dots per level.", dos_espacios),
    "cuatro-espacios": (ROSA, "Cuatro espacios", "Rows of colored code blocks with medium indentation, four small dots per level.", cuatro_espacios),
    "ocho-espacios": (JACARANDA, "Ocho espacios", "Rows of colored code blocks with very wide indentation, eight small dots per level.", ocho_espacios),
})
