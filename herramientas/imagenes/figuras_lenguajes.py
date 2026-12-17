"""Lenguajes de programación (mejor-lenguaje; los mismos candidatos se repiten en mas-elegante, mas-veloz,
mas-legible y mas-temido).

Cada lenguaje es una metáfora de objeto, como en el catálogo. Ningún logo, mascota ni color de marca:
nada de serpientes para Python, ni taza para Java, ni engrane con R para Rust. La navaja de Python es
una herramienta genérica, sin la cruz ni el rojo de una marca conocida. El prisma de Haskell va sobre
una mesa con luz de ventana, lejos de cualquier portada de disco.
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


def _mesa(l: Lienzo, y: float, color: str, borde: str) -> None:
    rect(l, 20, y, 220, 210, color)
    rect(l, 20, y, 220, y + 5, borde)


def c(l: Lienzo) -> None:
    _ventana(l, "#e8d8c0")
    _mesa(l, 160, "#a87a52", "#c8945e")
    # Bloque de granito a medio tallar: arriba ya tiene escalones limpios.
    g, g2, g3 = "#8a8a96", "#6a6a78", "#b0b0bc"
    l.poligono([(48, 160), (48, 96), (92, 96), (92, 76), (128, 76), (128, 60), (150, 60), (164, 160)], g)
    l.poligono([(150, 60), (164, 160), (176, 152), (166, 54)], g2)
    l.poligono([(48, 96), (60, 90), (104, 90), (92, 96)], g3)
    l.poligono([(92, 76), (104, 70), (140, 70), (128, 76)], g3)
    l.poligono([(128, 60), (140, 54), (166, 54), (150, 60)], g3)
    az = random.Random(3)
    for _ in range(14):  # motas del granito
        x, y = az.uniform(54, 156), az.uniform(100, 154)
        l.circulo(x, y, az.uniform(1, 2.2), az.choice(["#5a5a66", "#c8c8d2", "#9a8a8a"]))
    for x, y in ((176, 162), (186, 166), (170, 168), (60, 168)):  # astillas en la mesa
        l.poligono([(x, y), (x + 5, y - 2), (x + 3, y + 3)], g3)
    # El cincel de acero, recargado.
    l.trazo([(150, 146), (204, 104)], "#c8ccd8", 7, suave=False)
    l.trazo([(150, 146), (204, 104)], "#eef0f6", 2, suave=False)
    l.poligono([(146, 150), (152, 142), (142, 148)], "#eef0f6")
    l.trazo([(200, 108), (212, 98)], "#7a8090", 9, suave=False)
    l.fuera()


def c_plus_plus(l: Lienzo) -> None:
    _ventana(l, "#ffcf9a")
    rect(l, 20, 160, 220, 210, "#c8925a")
    piedra, sombra = "#e8dcc4", "#c8b898"
    # Nave central con rosetón.
    l.poligono([(84, 160), (84, 96), (120, 70), (156, 96), (156, 160)], piedra)
    l.circulo(120, 108, 13, "#8a5aa8")
    for a in range(0, 360, 45):
        l.trazo([(120, 108), girar((120, 95), (120, 108), a)], piedra, 1.6, suave=False)
    l.forma([(110, 160), (110, 138), (120, 128), (130, 138), (130, 160)], "#5a3a3a")
    # Torre gótica alta, a la izquierda.
    rect(l, 52, 70, 82, 160, piedra)
    l.poligono([(52, 70), (82, 70), (67, 26)], sombra)
    for y in (90, 116):
        l.forma([(60, y + 16), (60, y + 4), (67, y - 2), (74, y + 4), (74, y + 16)], "#5a3a5a")
    # Torre de otra época, más baja y redonda, a la derecha.
    rect(l, 160, 92, 188, 160, "#d8c8a8")
    l.forma([(158, 94), (160, 80), (174, 70), (188, 80), (190, 94)], "#4a8a7a")
    l.circulo(174, 66, 3, CEMPASUCHIL)
    # Andamio sobre la torre alta.
    madera = "#7a4a2a"
    for x in (46, 88):
        l.trazo([(x, 160), (x, 54)], madera, 2.2, suave=False)
    for y in (66, 92, 118, 144):
        l.trazo([(44, y), (90, y)], madera, 2.6, suave=False)
    for y0 in (66, 92, 118):
        l.trazo([(46, y0), (88, y0 + 26)], madera, 1.4, suave=False)
    # Una grúa que sigue construyendo.
    l.trazo([(204, 160), (204, 40)], CEMPASUCHIL, 3, suave=False)
    l.trazo([(150, 44), (214, 44)], CEMPASUCHIL, 3, suave=False)
    l.trazo([(160, 44), (160, 70)], NOCHE3, 1.2, suave=False)
    rect(l, 154, 70, 166, 78, "#a8a090")
    l.fuera()


def rust(l: Lienzo) -> None:
    _ventana(l, "#2f4a5a")
    hierro, hierro2, oxido, oxido2 = "#6a7078", "#4a5058", "#b8562a", "#d8783a"
    # La cadena, de lado a lado.
    for k, x in enumerate(range(18, 232, 22)):
        if k % 2:
            l.elipse(x, 150, 13, 6, hierro2)
            l.elipse(x, 150, 8, 2.4, "#2f4a5a")
        else:
            l.elipse(x, 150, 6, 12, hierro)
            l.elipse(x, 150, 2.4, 7, "#2f4a5a")
    # El candado cerrado alrededor de la cadena.
    l.trazo([(98, 112), (98, 78), (108, 60), (132, 60), (142, 78), (142, 112)], hierro2, 12)
    l.trazo([(98, 112), (98, 78), (108, 60), (132, 60), (142, 78), (142, 112)], hierro, 5)
    l.poligono([(82, 110), (158, 110), (162, 114), (162, 172), (158, 176), (82, 176), (78, 172), (78, 114)], hierro)
    l.poligono([(82, 110), (158, 110), (162, 114), (162, 120), (78, 120), (78, 114)], "#8a9098")
    l.poligono([(150, 120), (162, 120), (162, 172), (158, 176), (150, 176)], hierro2)
    for x, y, rx, ry, col in ((92, 160, 10, 7, oxido), (148, 130, 8, 10, oxido2), (110, 170, 12, 4, oxido),
                              (152, 166, 6, 5, oxido2), (86, 128, 5, 6, oxido2), (100, 80, 5, 4, oxido)):
        l.elipse(x, y, rx, ry, col)
    l.circulo(120, 142, 7, "#2a2a30")  # ojo de la llave
    l.poligono([(116, 144), (124, 144), (126, 160), (114, 160)], "#2a2a30")
    l.fuera()


def go(l: Lienzo) -> None:
    _ventana(l, "#f4e2c8")
    rect(l, 20, 168, 220, 210, "#b88a5a")
    # La puerta, entreabierta, con luz de afuera.
    rect(l, 120, 42, 186, 168, "#7a4a2e")
    rect(l, 128, 50, 178, 168, "#ffe6a8")
    l.poligono([(128, 50), (156, 58), (156, 176), (128, 168)], "#5a8a4a")
    l.poligono([(128, 50), (146, 56), (146, 170), (128, 168)], "#4a3a2a")
    l.circulo(142, 112, 2.6, CEMPASUCHIL)
    l.poligono([(156, 168), (178, 168), (200, 200), (150, 200)], "#ffe6a8")
    # La maleta chica y ordenada, esperando.
    l.forma([(52, 172), (52, 122), (56, 118), (110, 118), (114, 122), (114, 172)], TURQUESA)
    rect(l, 52, 132, 114, 138, "#1f9a8e")
    rect(l, 52, 156, 114, 162, "#1f9a8e")
    l.trazo([(72, 118), (72, 106), (94, 106), (94, 118)], "#1a5a5a", 4)
    rect(l, 80, 128, 86, 142, CEMPASUCHIL)
    for x in (60, 106):
        l.circulo(x, 174, 3, NOCHE3)
    l.fuera()


def zig(l: Lienzo) -> None:
    _ventana(l, "#3a7a9a")
    for x in range(24, 220, 14):  # tela quirúrgica
        l.trazo([(x, 24), (x, 200)], "#357090", 4, suave=False)
    # Charola de acero, rectangular, con borde.
    l.poligono([(40, 76), (200, 76), (204, 80), (204, 152), (200, 156), (40, 156), (36, 152), (36, 80)], "#8a96a4")
    l.poligono([(46, 84), (194, 84), (194, 148), (46, 148)], "#c8d2dc")
    l.poligono([(46, 84), (194, 84), (194, 90), (46, 90)], "#aab4c0")
    # El bisturí reluciente, grande y en diagonal.
    l.trazo([(58, 138), (136, 112)], "#dfe4ec", 10, suave=False)
    l.trazo([(58, 141), (136, 115)], "#a0a8b6", 3, suave=False)
    for t in (0.25, 0.4, 0.55, 0.7):
        x, y = 58 + 78 * t, 138 - 26 * t
        l.trazo([(x - 2, y - 4), (x + 2, y + 4)], "#9098a6", 1.4, suave=False)
    l.poligono([(134, 106), (142, 104), (142, 118), (134, 120)], "#9098a6")
    l.forma([(142, 104), (170, 94), (188, 92), (180, 100), (158, 112), (142, 118)], "#f8fafe")
    l.trazo([(144, 117), (158, 111), (180, 100), (188, 92)], "#7a8494", 1.6)
    l.destello(176, 88, 10, PAPEL)
    l.destello(80, 124, 6, PAPEL)
    l.fuera()


def python(l: Lienzo) -> None:
    _ventana(l, "#ffe6b0")
    rect(l, 20, 150, 220, 210, "#c88a5a")
    # Cuaderno abierto con renglones sangrados con cuidado.
    l.forma([(30, 160), (34, 66), (118, 74), (120, 168)], "#f8f2e4")
    l.forma([(120, 168), (118, 74), (202, 66), (206, 160)], "#fffaf0")
    l.trazo([(120, 74), (120, 168)], "#d8c8a8", 2, suave=False)
    sangrias = [0, 1, 2, 2, 1, 2, 0, 1]
    for i, s in enumerate(sangrias):
        y = 84 + i * 9
        l.trazo([(42 + s * 10, y + i * 0.1), (108, y + 1)], [JACARANDA, TURQUESA, NOPAL][s], 2.4, suave=False)
    for i, s in enumerate([0, 1, 1, 2, 2, 1, 0]):
        y = 82 + i * 9
        l.trazo([(130 + s * 10, y), (172 - i * 3, y - 0.5)], [JACARANDA, TURQUESA, NOPAL][s], 2.4, suave=False)
    # La navaja multiusos genérica, con hojas abiertas.
    base = (168, 170)
    for ang, largo, col in ((-62, 34, "#d8dce4"), (-30, 30, "#c8ccd6"), (-90, 26, "#b8bcc6")):
        p = girar((base[0] + largo, base[1]), base, ang)
        l.trazo([base, p], col, 4, suave=False)
    l.forma([(140, 178), (142, 166), (196, 166), (198, 178)], TURQUESA)
    l.circulo(148, 172, 2, "#d8f4f0")
    l.circulo(190, 172, 2, "#d8f4f0")
    l.fuera()


def javascript(l: Lienzo) -> None:
    _ventana(l, "#bfe6f4")
    rect(l, 52, 36, 188, 196, "#e8a87a")
    for fila in range(5):
        for col in range(4):
            x, y = 62 + col * 32, 46 + fila * 30
            rect(l, x, y, x + 20, y + 20, "#3a5a8a")
    verde, verde2 = "#4aa83a", "#2f8a2a"
    # La enredadera entra y sale por todas las ventanas.
    camino = [(40, 200), (70, 176), (104, 172), (136, 150), (168, 146), (150, 118), (118, 116), (84, 112),
              (76, 84), (106, 80), (140, 70), (170, 56), (190, 40)]
    l.trazo(camino, verde2, 4)
    az = random.Random(11)
    for i in range(len(camino) - 1):
        (x0, y0), (x1, y1) = camino[i], camino[i + 1]
        for t in (0.3, 0.75):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            ang = az.uniform(0, 360)
            l.poligono(hoja((x, y), girar((x + 12, y), (x, y), ang), 7), verde if t < 0.5 else "#6ac04a")
    l.fuera()


def typescript(l: Lienzo) -> None:
    _ventana(l, "#f6efd8")
    rect(l, 20, 176, 220, 210, "#8ab45a")
    madera = "#a8784a"
    # Celosía de madera en rombos.
    for k in range(-6, 8):
        x = 40 + k * 22
        l.trazo([(x, 180), (x + 110, 40)], madera, 3, suave=False)
        l.trazo([(x, 40), (x + 110, 180)], madera, 3, suave=False)
    rect(l, 36, 34, 204, 42, "#8a5a32")
    for x in (40, 200):
        rect(l, x - 3, 34, x + 3, 182, "#8a5a32")
    # La enredadera guiada por la celosía, ordenada y con flores.
    verde = "#3a9a3a"
    camino = [(56, 180), (84, 146), (62, 118), (90, 84), (68, 56)]
    camino2 = [(152, 180), (180, 146), (158, 118), (186, 84), (164, 56)]
    for cam in (camino, camino2):
        l.trazo(cam, verde, 3.6, suave=False)
        for (x, y) in cam[1:]:
            l.poligono(hoja((x, y), (x - 13, y - 6), 7), "#5ab84a")
            l.poligono(hoja((x, y), (x + 13, y - 6), 7), "#4aa83a")
            l.circulo(x, y - 4, 3.4, CIELO)
    l.fuera()


def php(l: Lienzo) -> None:
    _ventana(l, "#ffd8a8")
    rect(l, 20, 160, 220, 210, "#8a8a9a")
    for x in range(30, 220, 34):
        rect(l, x, 176, x + 16, 179, PAPEL)
    # Camioneta de reparto vieja y fiel, de perfil.
    cuerpo = "#6a8ac8"
    l.forma([(40, 160), (40, 108), (138, 108), (158, 112), (176, 132), (190, 138), (192, 160)], cuerpo)
    l.forma([(142, 114), (156, 116), (172, 134), (142, 134)], "#cfe8f4")
    rect(l, 40, 140, 192, 146, "#4a6aa8")
    l.circulo(190, 146, 3, "#ffe08a")
    for x in (72, 160):
        l.circulo(x, 162, 14, "#2a2a34")
        l.circulo(x, 162, 6, "#a8a8b4")
    # Cajas amarradas hasta el techo.
    cajas = [(44, 86, 78, 108), (78, 92, 108, 108), (108, 84, 136, 108), (52, 66, 86, 86), (86, 72, 116, 92),
             (64, 50, 92, 66), (92, 56, 114, 72)]
    for i, (x0, y0, x1, y1) in enumerate(cajas):
        rect(l, x0, y0, x1, y1, "#c8945a" if i % 2 else "#d8a86a")
        l.trazo([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "#a8743e", 2, suave=False)
    l.trazo([(42, 108), (66, 52), (116, 56), (138, 108)], "#c84a3a", 2)
    l.fuera()


def java(l: Lienzo) -> None:
    _ventana(l, "#d8e4ec")
    rect(l, 20, 180, 220, 210, "#a8b4c0")
    # El archivero enorme, con cajones etiquetados (etiquetas sin texto).
    l.forma([(64, 182), (64, 30), (176, 30), (176, 182)], "#7a8a9a")
    l.poligono([(176, 30), (190, 40), (190, 186), (176, 182)], "#5a6a7a")
    l.poligono([(64, 30), (78, 22), (190, 22), (190, 40), (176, 30)], "#9aaabb")
    for i in range(5):
        y = 36 + i * 29
        rect(l, 70, y, 170, y + 25, "#9aaaba")
        rect(l, 104, y + 4, 136, y + 11, PAPEL)
        l.trazo([(108, y + 7.5), (128, y + 7.5)], "#9aa0a8", 1.2, suave=False)
        l.trazo([(108, y + 17), (132, y + 17)], "#4a5a6a", 3, suave=False)
    rect(l, 70, 152, 170, 177, "#aabaca")  # un cajón un poco abierto
    l.poligono([(70, 152), (170, 152), (174, 148), (74, 148)], "#c8d4de")
    for x in range(82, 162, 10):
        l.poligono([(x, 148), (x + 6, 148), (x + 6, 142), (x, 142)], "#f4e8c8")
    l.fuera()


def c_sharp(l: Lienzo) -> None:
    _ventana(l, "#e8dcf4")
    # Tablero con herramientas colgadas en orden.
    rect(l, 30, 40, 210, 130, "#c8b490")
    for x in range(38, 206, 12):
        for y in range(48, 128, 12):
            l.circulo(x, y, 1.2, "#a8946e")
    l.trazo([(56, 56), (56, 104)], "#5a6a8a", 4, suave=False)
    l.circulo(56, 108, 6, "#5a6a8a")
    l.trazo([(176, 58), (176, 100)], "#7a4a2a", 5, suave=False)
    rect(l, 166, 56, 186, 66, "#8a94a6")
    l.trazo([(84, 60), (100, 98)], "#d8784a", 4, suave=False)
    _mesa(l, 140, "#8a5a3a", "#a8744a")
    # El diapasón vibrando sobre la mesa.
    plata, plata2 = "#d8dce8", "#a8b0c0"
    l.trazo([(120, 140), (120, 120)], plata2, 6, suave=False)
    l.trazo([(108, 60), (108, 112), (120, 122), (132, 112), (132, 60)], plata, 7)
    l.trazo([(106, 62), (106, 110)], PAPEL, 1.6, suave=False)
    rect(l, 110, 138, 130, 142, plata2)
    for k in (1, 2, 3):
        for lado in (-1, 1):
            x = 120 + lado * (18 + k * 9)
            l.trazo([(x, 66), (x + lado * 4, 84), (x, 102)], mezcla(JACARANDA, "#e8dcf4", k * 0.22), 2.4)
    l.fuera()


def haskell(l: Lienzo) -> None:
    _ventana(l, "#f8ecd4")
    # Ventana de donde entra el sol.
    rect(l, 30, 36, 74, 88, "#ffe6a0")
    l.trazo([(52, 36), (52, 88)], "#d8b890", 3, suave=False)
    l.trazo([(30, 62), (74, 62)], "#d8b890", 3, suave=False)
    _mesa(l, 150, "#b88a5e", "#d8a874")
    # El rayo de sol que llega al prisma.
    l.poligono([(60, 80), (74, 70), (114, 120), (106, 128)], "#fff4c4")
    # Abanico de colores que cae sobre la mesa y la pared.
    colores = [SANDIA, MANDARINA, CEMPASUCHIL, LIMA, TURQUESA, CIELO, JACARANDA]
    for i, col in enumerate(colores):
        a0, a1 = -18 + i * 9, -18 + (i + 1) * 9
        p0 = girar((240, 122), (132, 122), a0)
        p1 = girar((240, 122), (132, 122), a1)
        l.poligono([(132, 120), (132, 126), p1, p0], col)
    # El prisma de vidrio, de pie sobre la mesa, con sus caras.
    l.poligono([(96, 152), (124, 98), (140, 152)], "#cfe8f0")
    l.poligono([(124, 98), (140, 152), (152, 146), (136, 94)], "#a8d0dc")
    l.poligono([(96, 152), (140, 152), (152, 146), (108, 146)], "#e8f6fa")
    l.trazo([(124, 98), (136, 94)], PAPEL, 1.6, suave=False)
    l.trazo([(100, 146), (122, 104)], PAPEL, 1.6, suave=False)
    l.fuera()


def lisp(l: Lienzo) -> None:
    _ventana(l, "#f4d8c8")
    _mesa(l, 166, "#a86a4a", "#c8845a")
    # Muñecas que caben una dentro de otra, abiertas en fila, de mayor a menor.
    colores = [SANDIA, TURQUESA, CEMPASUCHIL, JACARANDA, NOPAL]
    xs = [60, 99, 132, 159, 180]
    for i, col in enumerate(colores):
        k = 1 - i * 0.17
        x = xs[i]
        h, w = 80 * k, 36 * k
        base = 166
        l.elipse(x, base - h * 0.32, w / 2, h * 0.34, col)  # cuerpo ancho
        l.circulo(x, base - h * 0.74, w * 0.36, col)  # cabeza redonda
        l.poligono([(x - w * 0.42, base - h * 0.06), (x + w * 0.42, base - h * 0.06), (x + w * 0.4, base), (x - w * 0.4, base)], col)
        l.circulo(x, base - h * 0.72, w * 0.24, "#fbe4cc")  # cara
        l.circulo(x - w * 0.09, base - h * 0.74, 0.9 + k, NOCHE)
        l.circulo(x + w * 0.09, base - h * 0.74, 0.9 + k, NOCHE)
        l.circulo(x, base - h * 0.66, 0.7 + k, "#e8506a")
        l.elipse(x, base - h * 0.3, w * 0.26, h * 0.16, PAPEL)  # flor del delantal
        l.circulo(x, base - h * 0.3, w * 0.09, col)
        l.trazo([(x - w / 2, base - h * 0.44), (x + w / 2, base - h * 0.44)], mezcla(col, NOCHE, 0.4), 1.6, suave=False)
    l.fuera()


def elixir(l: Lienzo) -> None:
    _ventana(l, "#14183a")
    az = random.Random(21)
    for _ in range(30):
        x, y = az.uniform(36, 204), az.uniform(28, 110)
        l.circulo(x, y, az.uniform(0.6, 1.2), "#6a70a0")
    l.forma([(20, 160), (70, 150), (130, 158), (230, 148), (230, 220), (10, 220)], "#1f3a2a")
    for x in range(26, 220, 7):  # pasto
        h = az.uniform(10, 26)
        l.trazo([(x, 170), (x + az.uniform(-4, 4), 170 - h)], "#2f5a3a", 2, suave=False)
    # Luciérnagas: unas encendidas, otras apagándose, otras oscuras.
    for _ in range(22):
        x, y = az.uniform(40, 200), az.uniform(60, 168)
        brillo = az.choice([1.0, 1.0, 0.55, 0.15])
        if brillo > 0.2:
            l.circulo(x, y, 9 * brillo, mezcla("#e8ff7a", "#14183a", 0.75))
            l.circulo(x, y, 5 * brillo, mezcla("#e8ff7a", "#14183a", 0.45))
        l.circulo(x, y, 2.4, mezcla("#f4ffb0", "#3a4a3a", 1 - brillo))
    l.fuera()


def solidity(l: Lienzo) -> None:
    _ventana(l, "#d8eef4")
    _mesa(l, 166, "#9aa8b8", "#b8c4d0")
    # El bloque de vidrio.
    vidrio, vidrio2, vidrio3 = "#bfe0ec", "#a0cadc", "#e4f4fa"
    l.poligono([(56, 168), (56, 74), (162, 74), (162, 168)], vidrio)
    l.poligono([(162, 74), (186, 58), (186, 152), (162, 168)], vidrio2)
    l.poligono([(56, 74), (80, 58), (186, 58), (162, 74)], vidrio3)
    # El contrato de papel adentro, con su sello de lacre.
    l.poligono([(74, 156), (78, 86), (144, 90), (140, 160)], "#fbf4e2")
    for i in range(7):
        y = 98 + i * 7
        l.trazo([(84, y), (136 - (i == 6) * 30, y + 0.5)], "#a89a80", 1.6, suave=False)
    l.circulo(128, 146, 11, "#b8202e")
    l.circulo(128, 146, 7, "#d8384a")
    for a in range(0, 360, 45):
        l.circulo(*girar((128, 135), (128, 146), a), 2.4, "#b8202e")
    l.trazo([(120, 156), (116, 170)], "#d8384a", 3, suave=False)  # cinta
    l.trazo([(136, 156), (140, 170)], "#d8384a", 3, suave=False)
    # Reflejos del vidrio.
    l.trazo([(64, 84), (64, 120)], PAPEL, 2.4, suave=False)
    l.trazo([(172, 74), (172, 104)], PAPEL, 2, suave=False)
    l.fuera()


def fortran(l: Lienzo) -> None:
    _ventana(l, "#e8e4d4")
    _mesa(l, 112, "#7a8a6a", "#94a47e")
    # Mapa del tiempo con isobaras y un frente.
    l.poligono([(110, 124), (118, 74), (206, 80), (200, 132)], "#e8f2f4")
    for r in (10, 18, 26):
        l.elipse(150, 104, r * 1.3, r * 0.8, "#7aa8c8", -6)
        l.elipse(150, 104, r * 1.3 - 1.6, r * 0.8 - 1.6, "#e8f2f4", -6)
    frente = [(122, 120), (138, 108), (160, 112), (184, 96), (198, 92)]
    l.trazo(frente, "#3a6ad8", 2.4)
    for x, y in frente[1:4]:
        l.poligono([(x - 4, y), (x + 4, y), (x, y - 7)], "#3a6ad8")
    # Pila de tarjetas perforadas.
    for k in range(6):
        x0, y0 = 34 + k * 1.6, 168 - k * 5
        l.poligono([(x0, y0), (x0 + 4, y0 - 34), (x0 + 84, y0 - 34), (x0 + 84, y0)], "#f4e4b0" if k % 2 else "#ecd8a0")
    x0, y0 = 42, 143
    l.poligono([(x0 + 4, y0 - 34), (x0 + 12, y0 - 34), (x0 + 4, y0 - 26)], "#d8c088")  # esquina recortada
    az = random.Random(4)
    for col in range(12):
        for fila in range(4):
            if az.random() < 0.35:
                rect(l, x0 + 10 + col * 6, y0 - 28 + fila * 7, x0 + 12.4 + col * 6, y0 - 23 + fila * 7, "#4a3a2a")
    # La regla.
    l.poligono([(118, 172), (124, 158), (214, 182), (208, 196)], "#f4d06a")
    for k in range(14):
        x, y = 128 + k * 6, 161 + k * 1.6
        l.trazo([(x, y), (x - 1.2, y + (5 if k % 2 else 3))], "#8a6a2a", 1.2, suave=False)
    l.fuera()


def cobol(l: Lienzo) -> None:
    _ventana(l, "#ece0c4")
    _mesa(l, 150, "#6a3a2a", "#8a4e34")
    # El libro mayor abierto, con columnas.
    l.forma([(28, 160), (32, 70), (120, 78), (120, 170)], "#f4ead0")
    l.forma([(120, 170), (120, 78), (204, 70), (208, 160)], "#faf2dc")
    rect(l, 116, 76, 124, 172, "#5a7a4a")
    for x0 in (28, 120):
        for i in range(8):
            y = 90 + i * 9
            l.trazo([(x0 + 10, y), (x0 + 80, y)], "#b8c8a8", 1, suave=False)
        for dx in (34, 58):
            l.trazo([(x0 + dx, 84), (x0 + dx, 160)], "#d89a8a", 1.4, suave=False)
    az = random.Random(8)
    for x0 in (28, 120):
        for i in range(7):
            y = 94 + i * 9
            l.trazo([(x0 + 62, y), (x0 + 62 + az.uniform(8, 16), y)], "#3a3a5a", 1.8, suave=False)
    # El sello de oficina y su marca circular.
    l.circulo(170, 118, 12, "#4a6ad8")
    l.circulo(170, 118, 8.6, "#faf2dc")
    l.circulo(170, 118, 5, "#4a6ad8")
    l.elipse(190, 178, 18, 6, "#2a2a3a")  # cojín de tinta
    l.elipse(190, 176, 14, 4, "#3a4a9a")
    l.forma([(52, 178), (54, 166), (84, 166), (86, 178)], "#4a4a5a")
    l.trazo([(69, 166), (69, 146)], "#8a5a3a", 6, suave=False)
    l.circulo(69, 140, 9, "#a8683a")
    l.fuera()


def ensamblador(l: Lienzo) -> None:
    _ventana(l, "#1f6a4a")
    # Pistas del circuito.
    az = random.Random(15)
    for _ in range(16):
        x, y = az.uniform(30, 210), az.uniform(30, 190)
        dx = az.choice([30, -30, 40])
        l.trazo([(x, y), (x + dx, y), (x + dx + 12, y + 12)], "#4aa872", 2, suave=False)
        l.circulo(x, y, 2.6, "#d8b84a")
    # La lupa que agranda una parte.
    cx, cy, r = 104, 96, 46
    l.circulo(cx, cy, r + 6, "#2a2a34")
    l.circulo(cx, cy, r, "#2f8a5e")
    for y in (78, 96, 114):
        l.trazo([(cx - r, y), (cx + r, y)], "#7ad8a0", 5, suave=False)
    for x in (82, 126):
        l.trazo([(x, cy - r), (x, cy + r)], "#7ad8a0", 5, suave=False)
    for x, y in ((82, 78), (126, 96), (82, 114), (126, 78)):
        l.circulo(x, y, 6, "#f0d060")
        l.circulo(x, y, 2.4, "#2f8a5e")
    rect(l, 96, 88, 116, 104, "#1a1a24")  # el hueco donde va la pieza
    l.trazo([(cx + r * 0.7, cy + r * 0.7), (186, 180)], "#2a2a34", 11, suave=False)
    l.trazo([(cx - r * 0.6, cy - r * 0.4), (cx - r * 0.3, cy - r * 0.7)], "#c8f0dc", 3)  # brillo del vidrio
    # Las pinzas colocando un chip diminuto.
    l.trazo([(204, 40), (126, 86)], "#c8ccd8", 4, suave=False)
    l.trazo([(212, 48), (130, 92)], "#a8b0bc", 4, suave=False)
    rect(l, 118, 84, 132, 96, "#2a2a34")
    for k in range(3):
        l.trazo([(120 + k * 5, 96), (120 + k * 5, 100)], "#d8d8e0", 1.4, suave=False)
    l.fuera()


ORDEN = ["c", "c-plus-plus", "rust", "go", "zig", "python", "javascript", "typescript", "php", "java", "c-sharp",
         "haskell", "lisp", "elixir", "solidity", "fortran", "cobol", "ensamblador"]

AVISO_NOMBRES = ("El dibujo es una metáfora propia, sin logo, mascota ni colores de marca. El nombre del lenguaje "
                 "puede ser marca registrada; revisar el uso de nombres con abogado junto con los demás del catálogo.")

registrar("mejor-lenguaje", ORDEN, {
    "c": (CEMPASUCHIL, "C", "A steel chisel resting on a half-carved block of granite with clean steps at the top.", c),
    "c-plus-plus": (TURQUESA, "C++", "A Gothic cathedral with towers from different eras, scaffolding on one tower and a crane still building.", c_plus_plus),
    "rust": (MANDARINA, "Rust", "An iron padlock with patches of reddish rust, locked around a heavy chain.", rust, AVISO_NOMBRES),
    "go": (CIELO, "Go", "A small, tidy suitcase waiting by a half-open door that lets in the light.", go, AVISO_NOMBRES),
    "zig": (LIMA, "Zig", "A gleaming scalpel lying on a steel tray.", zig),
    "python": (CEMPASUCHIL, "Python", "An open notebook with neatly indented lines and a folding multi-tool beside it.", python, AVISO_NOMBRES),
    "javascript": (LIMA, "JavaScript", "A vine winding in and out of every window of a building.", javascript, AVISO_NOMBRES),
    "typescript": (CIELO, "TypeScript", "A vine guided neatly along a wooden trellis, with small flowers.", typescript, AVISO_NOMBRES),
    "php": (JACARANDA, "PHP", "An old, faithful delivery van with boxes tied on its roof all the way up.", php),
    "java": (ROSA, "Java", "A huge metal filing cabinet with blank labels on every drawer and one drawer slightly open.", java, AVISO_NOMBRES),
    "c-sharp": (JACARANDA, "C#", "A tuning fork vibrating on a workbench, with tools hanging neatly on a pegboard behind it.", c_sharp, AVISO_NOMBRES),
    "haskell": (ROSA, "Haskell", "A glass prism standing on a table in window light, spreading a fan of colors.", haskell),
    "lisp": (TURQUESA, "Lisp", "Five nesting dolls standing in a row from largest to smallest.", lisp),
    "elixir": (JACARANDA, "Elixir", "Fireflies over a night meadow, some glowing, some fading and some dark.", elixir, AVISO_NOMBRES),
    "solidity": (CEMPASUCHIL, "Solidity", "A paper contract with a red wax seal, encased in a block of glass.", solidity),
    "fortran": (TURQUESA, "Fortran", "A stack of punched cards beside a ruler and a weather map with isobars and a front.", fortran),
    "cobol": (LIMA, "COBOL", "An old ledger open on a desk beside an office stamp and an ink pad.", cobol),
    "ensamblador": (MANDARINA, "Ensamblador", "A circuit board seen through a magnifying glass while tweezers place a tiny chip.", ensamblador),
})
