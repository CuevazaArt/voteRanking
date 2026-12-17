"""Lugares: maravilla-del-mundo-antiguo y sitio-arqueologico-mas-impresionante.

Siluetas propias de monumentos antiguos. Varias se marcan para revisión legal porque algunos países
regulan la reproducción comercial de la imagen de sus monumentos.
"""

from __future__ import annotations

import math

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo,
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
    """Cielo en bandas horizontales de un color a otro."""
    for i in range(bandas):
        t = i / (bandas - 1)
        y0 = 24 + i * (172 / bandas)
        rect(l, 20, y0, 220, y0 + 172 / bandas + 1, mezcla(arriba, abajo, t))


def _nube(l: Lienzo, x, y, s=1.0, color=PAPEL) -> None:
    for dx, dy, r in ((-12, 2, 8), (0, -3, 11), (12, 2, 8), (0, 4, 8)):
        l.circulo(x + dx * s, y + dy * s, r * s, color)


def _escalonada(l: Lienzo, cx, base, anchos, alto, claro, oscuro, escalera=None) -> float:
    """Pirámide escalonada: cuerpos de ancho decreciente. Devuelve la altura de la cima."""
    y = base
    for w in anchos:
        w2 = w - 8
        l.poligono([(cx - w / 2, y), (cx + w / 2, y), (cx + w2 / 2, y - alto), (cx - w2 / 2, y - alto)], claro)
        l.poligono([(cx + w * 0.18, y), (cx + w / 2, y), (cx + w2 / 2, y - alto), (cx + w2 * 0.18, y - alto)], oscuro)
        l.trazo([(cx - w2 / 2, y - alto + 1), (cx + w2 / 2, y - alto + 1)], mezcla(claro, PAPEL, 0.6), 1.6, suave=False)
        y -= alto
    if escalera:
        ancho, color = escalera
        l.poligono([(cx - ancho, base), (cx + ancho, base), (cx + ancho * 0.7, y), (cx - ancho * 0.7, y)], color)
        n = int((base - y) / 5)
        for k in range(1, n):
            yy = base - k * 5
            f = 1 - 0.3 * (base - yy) / (base - y)
            l.trazo([(cx - ancho * f, yy), (cx + ancho * f, yy)], mezcla(color, NOCHE, 0.25), 1, suave=False)
    return y


# ------------------------------------------------------------------ maravillas

def gran_piramide(l: Lienzo) -> None:
    _ventana(l, "#ffb26b")
    _cielo(l, "#ff8f6b", "#ffd99a")
    l.circulo(166, 70, 16, "#fff1c4")
    l.poligono([(186, 118), (160, 172), (214, 172)], "#d79a55")
    l.poligono([(186, 118), (196, 172), (214, 172)], "#a86e34")
    l.poligono([(108, 60), (36, 172), (180, 172)], "#ecbb72")
    l.poligono([(108, 60), (128, 172), (180, 172)], "#b9803f")
    for k in range(1, 8):  # hiladas de piedra
        y = 60 + k * 14
        xl = 108 - (y - 60) * 72 / 112
        xm = 108 + (y - 60) * 20 / 112
        l.trazo([(xl + 2, y), (xm, y)], "#d9a35c", 1.2, suave=False)
    l.forma([(20, 168), (90, 164), (160, 170), (230, 164), (230, 220), (10, 220)], "#f2c98a")
    l.forma([(20, 186), (110, 178), (230, 188), (230, 220), (10, 220)], "#e2b06c")
    for x, y in ((150, 180), (162, 182)):  # caravana a lo lejos
        l.elipse(x, y, 5, 2.6, "#7a4a2a")
        l.trazo([(x + 4, y - 1), (x + 7, y - 6)], "#7a4a2a", 1.6)
    l.fuera()


def jardines_colgantes(l: Lienzo) -> None:
    _ventana(l, "#86ccff")
    _nube(l, 70, 56, 0.9)
    l.circulo(176, 52, 12, "#fff1c4")
    piedra, sombra = "#e2c49a", "#b8956a"
    tiers = [(150, 182), (118, 160), (88, 138), (58, 116)]
    for w, y in tiers:
        rect(l, 120 - w / 2, y - 22, 120 + w / 2, y, piedra)
        rect(l, 120 + w / 2 - 10, y - 22, 120 + w / 2, y, sombra)
        for x in range(int(120 - w / 2) + 6, int(120 + w / 2) - 10, 14):
            rect(l, x, y - 16, x + 6, y - 2, "#7a5a3a")
    for i, (w, y) in enumerate(tiers):
        l.forma([(120 - w / 2 - 4, y - 22), (120 + w / 2 + 4, y - 22), (120 + w / 2 + 2, y - 28), (120 - w / 2 - 2, y - 28)], NOPAL)
        for x in range(int(120 - w / 2), int(120 + w / 2), 9):  # enredaderas colgantes
            largo = 8 + (x * 7 + i * 5) % 9
            l.trazo([(x, y - 23), (x + 1, y - 23 + largo)], "#2f9a5a", 3)
            l.circulo(x + 1, y - 23 + largo, 2.6, LIMA if (x + i) % 3 else ROSA)
    # Palmas en lo alto.
    for x, h in ((104, 40), (138, 46)):
        l.trazo([(x, 94), (x + 2, 94 - h)], "#8a5a2a", 3.4)
        for a in (-160, -120, -60, -20, -90):
            ax = x + 2 + 18 * math.cos(math.radians(a))
            ay = 94 - h + 18 * math.sin(math.radians(a)) + 6
            l.trazo([(x + 2, 94 - h), ((x + 2 + ax) / 2, 94 - h - 4 + (ay - 94 + h) * 0.2), (ax, ay)], NOPAL, 3.4)
    # Cascada y río.
    rect(l, 186, 120, 194, 182, "#5fb8ff")
    for y in range(124, 180, 9):
        l.trazo([(188, y), (192, y + 4)], PAPEL, 1.4, suave=False)
    l.forma([(20, 182), (120, 178), (230, 184), (230, 220), (10, 220)], "#3f8fe0")
    l.fuera()


def coloso_de_rodas(l: Lienzo) -> None:
    _ventana(l, "#ffcf8a")
    _cielo(l, "#ff9e7a", "#ffe2a8")
    l.circulo(120, 66, 30, "#fff3cc")
    l.forma([(20, 150), (120, 146), (230, 150), (230, 220), (10, 220)], "#3a7fc8")
    bronce, sombra = "#c98a3a", "#94602a"
    for x in (76, 146):  # pedestales a cada lado del puerto
        rect(l, x, 150, x + 20, 176, "#d8cbb0")
        rect(l, x + 14, 150, x + 20, 176, "#b0a488")
    # Piernas abiertas sobre la entrada del puerto.
    l.trazo([(88, 150), (100, 128), (112, 112)], bronce, 11)
    l.trazo([(154, 150), (142, 128), (128, 112)], sombra, 11)
    l.forma([(106, 116), (134, 116), (138, 96), (136, 82), (104, 82), (102, 96)], bronce)
    l.forma([(122, 116), (134, 116), (138, 96), (136, 82), (124, 82)], sombra)
    l.trazo([(104, 84), (94, 100), (92, 116)], bronce, 7)
    l.trazo([(136, 84), (146, 98)], sombra, 7)
    l.trazo([(148, 54), (148, 150)], "#7a4a1e", 3, suave=False)  # lanza
    l.poligono([(144, 56), (148, 44), (152, 56)], "#7a4a1e")
    l.circulo(120, 72, 9, bronce)
    l.forma([(112, 70), (120, 62), (128, 70), (124, 66), (116, 66)], sombra)
    # Barco que pasa entre las piernas.
    l.poligono([(108, 158), (134, 158), (130, 166), (112, 166)], "#6a3e1e")
    l.poligono([(120, 157), (120, 136), (132, 156)], PAPEL)
    for x, y in ((50, 166), (176, 168), (90, 184), (150, 186)):
        l.trazo([(x - 6, y), (x, y - 3), (x + 6, y)], PAPEL, 2)
    l.fuera()


def faro_de_alejandria(l: Lienzo) -> None:
    cielo = "#24305e"
    _ventana(l, cielo)
    for x, y in ((50, 70), (190, 60), (170, 100), (70, 110)):
        l.destello(x, y, 2.4)
    luz, luz2 = "#b8a4d8", "#fff1c4"
    l.poligono([(120, 44), (20, 22), (20, 74)], luz)
    l.poligono([(120, 44), (220, 18), (220, 70)], luz)
    l.poligono([(120, 44), (20, 38), (20, 58)], luz2)
    l.poligono([(120, 44), (220, 34), (220, 54)], luz2)
    l.forma([(20, 160), (120, 156), (230, 162), (230, 220), (10, 220)], "#1d3f7a")
    l.forma([(70, 176), (90, 164), (150, 164), (170, 176)], "#5a4a6b")
    piedra, sombra = "#efe2c4", "#c7b590"
    rect(l, 90, 110, 150, 170, piedra)
    rect(l, 128, 110, 150, 170, sombra)
    l.poligono([(100, 110), (140, 110), (136, 76), (104, 76)], piedra)
    l.poligono([(124, 110), (140, 110), (136, 76), (124, 76)], sombra)
    rect(l, 109, 54, 131, 76, piedra)
    rect(l, 123, 54, 131, 76, sombra)
    rect(l, 86, 106, 154, 112, "#fff4dc")
    rect(l, 98, 74, 142, 79, "#fff4dc")
    rect(l, 106, 51, 134, 55, "#fff4dc")
    for x, y in ((104, 126), (120, 126), (104, 148), (120, 148), (114, 88), (118, 60)):
        rect(l, x, y, x + 5, y + 9, "#3a3050")
    l.forma([(110, 52), (114, 38), (120, 28), (126, 38), (130, 52)], MANDARINA)
    l.forma([(114, 52), (117, 40), (120, 34), (123, 40), (126, 52)], CEMPASUCHIL)
    for x, y in ((50, 178), (180, 180), (100, 190)):
        l.trazo([(x - 6, y), (x, y - 3), (x + 6, y)], "#6aa0e8", 2)
    l.fuera()


def templo_de_artemisa(l: Lienzo) -> None:
    _ventana(l, "#90d2ff")
    _nube(l, 176, 52, 0.8)
    l.forma([(20, 164), (120, 158), (230, 164), (230, 220), (10, 220)], "#8ac46a")
    for x in (36, 204):  # cipreses
        l.forma([(x - 7, 170), (x - 5, 120), (x, 96), (x + 5, 120), (x + 7, 170)], "#2f6b4a")
    marmol, sombra = "#fbf4e6", "#d8cdb8"
    for i, w in enumerate((168, 158, 148)):  # gradas
        y = 176 - i * 6
        rect(l, 120 - w / 2, y - 6, 120 + w / 2, y, sombra if i == 0 else marmol)
    for k in range(8):
        x = 52 + k * 19
        rect(l, x, 96, x + 10, 158, marmol)
        rect(l, x + 7, 96, x + 10, 158, sombra)
        rect(l, x - 2, 94, x + 12, 98, marmol)
    rect(l, 44, 84, 196, 96, marmol)
    rect(l, 44, 92, 196, 96, sombra)
    l.poligono([(40, 84), (200, 84), (120, 52)], marmol)
    l.poligono([(58, 80), (182, 80), (120, 58)], mezcla(TURQUESA, PAPEL, 0.35))
    l.circulo(120, 72, 5, CEMPASUCHIL)
    l.fuera()


def estatua_de_zeus(l: Lienzo) -> None:
    _ventana(l, "#3a2a5a")
    for x in (34, 186):
        rect(l, x - 10, 24, x + 10, 200, "#5a4680")
        rect(l, x + 4, 24, x + 10, 200, "#4a3870")
    oro, marfil, sombra_oro = "#e8b44a", "#f6e8d0", "#b8832a"
    rect(l, 76, 56, 164, 176, "#7a4a2a")  # respaldo del trono
    rect(l, 70, 50, 170, 60, oro)
    for x in (72, 160):
        rect(l, x, 60, x + 8, 176, oro)
    rect(l, 92, 170, 148, 182, oro)  # escabel
    # Manto dorado sobre las piernas.
    l.forma([(92, 126), (148, 126), (150, 150), (142, 172), (98, 172), (90, 150)], oro)
    l.forma([(122, 126), (148, 126), (150, 150), (142, 172), (124, 172)], sombra_oro)
    # Torso, brazos y cabeza de marfil.
    l.forma([(100, 128), (102, 94), (120, 86), (138, 94), (140, 128)], marfil)
    l.forma([(100, 96), (110, 90), (118, 128), (100, 128)], oro)  # manto al hombro
    l.trazo([(138, 98), (150, 116), (146, 128)], marfil, 8)
    l.circulo(146, 124, 7, oro)  # figurilla en la mano
    l.trazo([(102, 98), (88, 112)], marfil, 8)
    l.trazo([(86, 50), (86, 172)], oro, 3, suave=False)  # cetro
    l.poligono([(80, 50), (86, 42), (92, 50), (86, 46)], oro)
    l.circulo(120, 74, 11, marfil)
    l.forma([(110, 76), (120, 96), (130, 76), (126, 84), (114, 84)], "#e8d6b8")  # barba
    for a in range(200, 341, 28):
        l.circulo(120 + 11 * math.cos(math.radians(a)), 74 + 11 * math.sin(math.radians(a)), 2.4, NOPAL)
    l.fuera()


def mausoleo_de_halicarnaso(l: Lienzo) -> None:
    _ventana(l, "#a8dcff")
    _nube(l, 56, 64, 0.8)
    l.forma([(20, 172), (230, 166), (230, 220), (10, 220)], "#8ac46a")
    piedra, sombra = "#eadcc0", "#c6b38e"
    rect(l, 58, 124, 182, 178, piedra)
    rect(l, 160, 124, 182, 178, sombra)
    rect(l, 58, 136, 182, 144, mezcla(TURQUESA, PAPEL, 0.3))  # friso
    for k in range(9):
        x = 64 + k * 13.5
        rect(l, x, 96, x + 7, 124, "#fbf4e6")
        rect(l, x + 5, 96, x + 7, 124, sombra)
    rect(l, 58, 90, 182, 98, piedra)
    for i in range(5):  # techo escalonado
        w = 120 - i * 18
        rect(l, 120 - w / 2, 84 - i * 6, 120 + w / 2, 90 - i * 6, piedra if i % 2 == 0 else sombra)
    # Cuadriga en la cima.
    bronce = "#b07a3a"
    rect(l, 108, 56, 134, 60, bronce)
    l.circulo(112, 60, 4, bronce)
    for x in (120, 126, 132):
        l.trazo([(x - 6, 56), (x, 46), (x + 4, 46)], bronce, 3)
    l.trazo([(108, 56), (106, 44)], bronce, 3)
    l.fuera()


# ------------------------------------------------------------------ sitios arqueológicos

def teotihuacan(l: Lienzo) -> None:
    _ventana(l, "#ff9a6a")
    _cielo(l, "#7a5ab0", "#ffb47a")
    l.circulo(170, 92, 14, "#fff1c4")
    l.forma([(20, 150), (60, 110), (100, 94), (140, 108), (230, 140), (230, 220), (10, 220)], "#6a5a8a")
    _escalonada(l, 62, 160, [52, 40, 30], 10, "#a98260", "#7e5c42", (5, "#c9a07a"))  # luna, al fondo
    _escalonada(l, 132, 178, [128, 104, 82, 62, 42], 15, "#c08e5e", "#8e6440", (10, "#dcb084"))
    l.forma([(20, 178), (120, 174), (230, 180), (230, 220), (10, 220)], "#c9a86a")
    l.poligono([(110, 220), (130, 220), (124, 178), (116, 178)], "#e8cc94")  # la calzada
    l.fuera()


def chichen_itza(l: Lienzo) -> None:
    _ventana(l, "#7cc6ff")
    _nube(l, 60, 60, 0.9)
    _nube(l, 182, 76, 0.7)
    l.forma([(20, 170), (120, 166), (230, 170), (230, 220), (10, 220)], "#6ab04a")
    for x, r in ((34, 20), (206, 22), (56, 14)):
        l.circulo(x, 166, r, "#3f8a3a")
    y = _escalonada(l, 120, 178, [150, 132, 114, 96, 80, 66], 12, "#e8d8b8", "#b8a888", (13, "#f4e8cc"))
    # El templo de la cima.
    rect(l, 100, y - 22, 140, y, "#e8d8b8")
    rect(l, 126, y - 22, 140, y, "#b8a888")
    rect(l, 98, y - 26, 142, y - 21, "#f4e8cc")
    rect(l, 114, y - 16, 126, y, "#4a3a2a")
    # La sombra de la serpiente en el equinoccio y su cabeza al pie.
    for k in range(6):
        yy = 172 - k * 12
        xx = 105 + k * 1.4
        l.poligono([(xx, yy), (xx - 5, yy - 6), (xx, yy - 12)], mezcla(SOMBRA, "#e8d8b8", 0.3))
    l.elipse(102, 176, 7, 5, "#d0c0a0")
    l.circulo(100, 175, 1.6, NOCHE)
    l.fuera()


def palenque(l: Lienzo) -> None:
    _ventana(l, "#bfe6d0")
    for x, y, r, c in ((30, 120, 40, "#3f8a5a"), (200, 110, 44, "#3f8a5a"), (70, 90, 26, "#5aa870"), (178, 70, 28, "#5aa870"),
                       (20, 170, 30, "#2f6b4a"), (220, 168, 34, "#2f6b4a")):
        l.circulo(x, y, r, c)
    piedra, sombra = "#ddd6c6", "#a9a292"
    y = _escalonada(l, 120, 182, [124, 108, 92, 78, 66, 56], 12, piedra, sombra, (8, "#ece6d8"))
    # El templo con su techo inclinado y cinco puertas.
    rect(l, 84, y - 22, 156, y, piedra)
    rect(l, 138, y - 22, 156, y, sombra)
    for k in range(5):
        x = 90 + k * 13
        rect(l, x, y - 16, x + 7, y, "#3a3a3a")
    l.poligono([(82, y - 22), (158, y - 22), (148, y - 40), (92, y - 40)], "#cfc6b2")
    l.poligono([(132, y - 22), (158, y - 22), (148, y - 40), (128, y - 40)], sombra)
    for x, yy in ((92, y - 30), (146, y - 6), (100, 150), (150, 160)):  # musgo
        l.circulo(x, yy, 3, "#6aa84a")
    for x, yy, w in ((60, 140, 30), (180, 132, 28), (120, 196, 50)):  # bruma
        l.elipse(x, yy, w, 6, mezcla(PAPEL, "#bfe6d0", 0.3))
    l.fuera()


def monte_alban(l: Lienzo) -> None:
    _ventana(l, "#ffd9a0")
    _cielo(l, "#8fc8ff", "#ffe2b0")
    l.forma([(20, 110), (70, 84), (110, 98), (160, 78), (230, 104), (230, 220), (10, 220)], "#9a8ac0")
    l.forma([(20, 128), (90, 110), (150, 118), (230, 108), (230, 220), (10, 220)], "#7a9a7a")
    rect(l, 20, 160, 220, 200, "#9cc46a")  # la plaza en la cima del cerro
    _escalonada(l, 120, 164, [176, 150, 124], 16, "#dcc6a0", "#a89070", (26, "#eedcb8"))
    _escalonada(l, 44, 178, [56, 44], 11, "#cbb48e", "#9a8464")
    _escalonada(l, 196, 178, [56, 44], 11, "#cbb48e", "#9a8464")
    l.poligono([(100, 188), (140, 188), (132, 176), (120, 166), (108, 176)], "#d6c09a")  # edificio en punta de flecha
    l.poligono([(120, 188), (140, 188), (132, 176), (120, 166)], "#a89070")
    l.fuera()


def machu_picchu(l: Lienzo) -> None:
    _ventana(l, "#c4e6ff")
    l.forma([(20, 150), (60, 80), (90, 120), (100, 140), (20, 170)], "#6a8a8a")
    l.forma([(96, 160), (128, 54), (140, 40), (150, 56), (176, 150)], "#4f7a5a")  # el pico
    l.forma([(124, 70), (140, 40), (150, 56), (140, 80)], "#3f6a4a")
    l.forma([(150, 160), (190, 98), (230, 110), (230, 170)], "#5a7a6a")
    _nube(l, 70, 130, 1.1, "#f4fbff")
    _nube(l, 190, 140, 0.9, "#f4fbff")
    for i in range(6):  # terrazas
        y = 196 - i * 8
        l.poligono([(20, y), (110 - i * 6, y), (116 - i * 6, y - 8), (20, y - 8)], "#6aa84a" if i % 2 else "#7ab85a")
        l.trazo([(20, y), (110 - i * 6, y)], "#a8a090", 2, suave=False)
    for x, y in ((122, 168), (142, 164), (160, 170), (134, 180), (154, 184), (174, 180)):  # casas de piedra
        rect(l, x, y, x + 14, y + 10, "#b8b0a0")
        l.poligono([(x - 1, y), (x + 15, y), (x + 7, y - 7)], "#8a6a4a")
    l.fuera()


def petra(l: Lienzo) -> None:
    _ventana(l, "#b84a3a")
    roca, roca2 = "#e9a08a", "#c97a66"
    rect(l, 20, 20, 220, 200, roca2)
    l.forma([(20, 20), (60, 20), (70, 120), (58, 200), (20, 200)], "#7a2e2a")  # paredes del cañón
    l.forma([(220, 20), (180, 20), (172, 110), (184, 200), (220, 200)], "#7a2e2a")
    # La fachada tallada.
    rect(l, 74, 120, 166, 196, roca)
    for k in range(6):
        x = 78 + k * 16.4
        rect(l, x, 128, x + 7, 192, "#f6c0aa")
        rect(l, x + 5, 128, x + 7, 192, roca2)
    rect(l, 120 - 9, 150, 120 + 9, 196, "#5a2420")  # puerta
    l.poligono([(92, 120), (148, 120), (120, 104)], "#f6c0aa")
    rect(l, 74, 116, 166, 122, "#f6c0aa")
    # Piso alto: templete redondo y medios frontones.
    rect(l, 74, 66, 166, 104, roca)
    l.poligono([(74, 66), (98, 66), (98, 56)], "#f6c0aa")
    l.poligono([(142, 66), (166, 66), (142, 56)], "#f6c0aa")
    rect(l, 106, 62, 134, 104, "#f6c0aa")
    for x in (108, 116, 124, 130):
        l.trazo([(x, 66), (x, 102)], roca2, 2, suave=False)
    l.poligono([(104, 62), (136, 62), (120, 48)], roca)
    rect(l, 118, 40, 122, 48, roca)
    for x in (78, 90, 146, 158):
        rect(l, x, 70, x + 6, 104, "#f6c0aa")
    l.fuera()


def angkor_wat(l: Lienzo) -> None:
    _ventana(l, "#ffb3a0")
    _cielo(l, "#7a5ab0", "#ffc0a0")
    l.circulo(120, 96, 22, "#ffe3b0")
    silueta = "#3b2a4a"
    agua = "#e89aa0"
    rect(l, 20, 140, 220, 200, agua)

    def torre(x, base, alto, ancho, color):
        l.forma([(x - ancho, base), (x - ancho * 0.9, base - alto * 0.5), (x - ancho * 0.5, base - alto * 0.85), (x, base - alto),
                 (x + ancho * 0.5, base - alto * 0.85), (x + ancho * 0.9, base - alto * 0.5), (x + ancho, base)], color)

    def templo(base, signo, color):
        rect(l, 36, base, 204, base + signo * 8, color)
        rect(l, 60, base + signo * 8, 180, base + signo * 20, color)
        for x, alto, ancho in ((72, 38, 7), (168, 38, 7), (96, 48, 8), (144, 48, 8), (120, 64, 10)):
            if signo < 0:
                torre(x, base - 20, alto, ancho, color)
            else:
                b = base + 20
                l.forma([(x - ancho, b), (x - ancho * 0.9, b + alto * 0.5), (x - ancho * 0.5, b + alto * 0.85), (x, b + alto),
                         (x + ancho * 0.5, b + alto * 0.85), (x + ancho * 0.9, b + alto * 0.5), (x + ancho, b)], color)

    templo(140, -1, silueta)
    templo(140, 1, mezcla(silueta, agua, 0.62))
    for x in (40, 196):  # palmeras
        l.trazo([(x, 140), (x + 2, 100)], silueta, 3)
        for a in (-160, -120, -60, -20):
            l.trazo([(x + 2, 100), (x + 2 + 16 * math.cos(math.radians(a)), 104 + 10 * math.sin(math.radians(a)) + 6)], silueta, 3)
    for y in (160, 176, 190):
        l.trazo([(60, y), (90, y)], mezcla(PAPEL, agua, 0.4), 1.6)
        l.trazo([(150, y + 4), (186, y + 4)], mezcla(PAPEL, agua, 0.4), 1.6)
    l.fuera()


def stonehenge(l: Lienzo) -> None:
    _ventana(l, "#ffb070")
    _cielo(l, "#8a6ab8", "#ffc080")
    l.circulo(120, 150, 22, "#fff0c0")
    for a in range(-170, -9, 20):
        l.trazo([(120 + 28 * math.cos(math.radians(a)), 150 + 28 * math.sin(math.radians(a))),
                 (120 + 40 * math.cos(math.radians(a)), 150 + 40 * math.sin(math.radians(a)))], "#fff0c0", 3)
    l.forma([(20, 150), (120, 146), (230, 150), (230, 220), (10, 220)], "#6aa05a")
    piedra, sombra = "#8e8aa2", "#6a6680"

    def trilito(x0, x1, top, base, grosor):
        for x in (x0, x1 - grosor):
            rect(l, x, top, x + grosor, base, piedra)
            rect(l, x + grosor * 0.65, top, x + grosor, base, sombra)
        rect(l, x0 - 4, top - grosor * 0.7, x1 + 4, top, piedra)
        rect(l, x0 - 4, top - 2, x1 + 4, top, sombra)

    trilito(40, 74, 128, 164, 10)
    trilito(166, 200, 128, 164, 10)
    trilito(92, 148, 106, 178, 16)
    l.forma([(56, 178), (84, 170), (96, 176), (66, 184)], sombra)  # piedra caída
    rect(l, 178, 156, 188, 180, piedra)
    l.fuera()


AVISO_MEXICO = ("Monumento arqueológico de México: la ley federal da al INAH control sobre la reproducción de su imagen con "
                "fines comerciales. Revisar con abogado antes de usarlo en un sitio con apoyos o mercancía.")
AVISO_PERU = "Perú regula el uso comercial de la imagen de Machu Picchu; revisar con abogado si aplica a un dibujo propio."
AVISO_CAMBOYA = "Angkor Wat es símbolo nacional de Camboya (está en su bandera); revisar con abogado su uso en un sitio con apoyos."
AVISO_EGIPTO = "Egipto regula las réplicas de sus antigüedades; revisar con abogado si aplica a un dibujo propio de la Gran Pirámide."

registrar("greatest-ancient-wonder", ["great-pyramid-of-giza", "hanging-gardens-of-babylon", "colossus-of-rhodes", "lighthouse-of-alexandria",
                                          "temple-of-artemis", "statue-of-zeus", "mausoleum-at-halicarnassus"], {
    "great-pyramid-of-giza": (TURQUESA, "Gran Pirámide de Guiza", "The Great Pyramid at sunset, with two smaller pyramids behind it and a small caravan crossing the sand.", gran_piramide, AVISO_EGIPTO),
    "hanging-gardens-of-babylon": (CEMPASUCHIL, "Jardines Colgantes de Babilonia", "Stone terraces stacked like a staircase, covered in hanging vines and flowers, with palm trees on top and a waterfall at the side.", jardines_colgantes),
    "colossus-of-rhodes": (TURQUESA, "Coloso de Rodas", "A giant bronze figure standing with legs apart over a harbor entrance while a small ship sails beneath it.", coloso_de_rodas),
    "lighthouse-of-alexandria": (ROSA, "Faro de Alejandría", "A tall three-level stone lighthouse with a fire on top sending beams of light over the night sea.", faro_de_alejandria),
    "temple-of-artemis": (JACARANDA, "Templo de Artemisa", "A white marble Greek temple with a row of columns and a triangular pediment, between two cypress trees.", templo_de_artemisa),
    "statue-of-zeus": (TURQUESA, "Estatua de Zeus en Olimpia", "A huge seated figure of gold and ivory on a throne, holding a scepter, inside a temple.", estatua_de_zeus),
    "mausoleum-at-halicarnassus": (CEMPASUCHIL, "Mausoleo de Halicarnaso", "A tall tomb with a stone base, a ring of columns and a stepped roof crowned by a bronze chariot.", mausoleo_de_halicarnaso),
})

registrar("most-impressive-archaeological-site", ["teotihuacan", "chichen-itza", "palenque", "monte-alban", "machu-picchu",
                                                   "petra", "angkor-wat", "stonehenge"], {
    "teotihuacan": (TURQUESA, "Teotihuacan", "A great stepped pyramid at dusk at the end of a long avenue, with a smaller pyramid and mountains behind.", teotihuacan, AVISO_MEXICO),
    "chichen-itza": (ROSA, "Chichén Itzá", "A stepped pyramid with a central staircase and a temple on top, with the zigzag shadow of a serpent on its stairs.", chichen_itza, AVISO_MEXICO),
    "palenque": (CEMPASUCHIL, "Palenque", "A pale stone temple with five doorways on top of a stepped pyramid, surrounded by jungle and mist.", palenque, AVISO_MEXICO),
    "monte-alban": (JACARANDA, "Monte Albán", "A wide grassy plaza on a mountaintop, framed by stepped stone platforms, with blue valleys beyond.", monte_alban, AVISO_MEXICO),
    "machu-picchu": (CEMPASUCHIL, "Machu Picchu", "Green terraces and small stone houses beneath a tall pointed mountain peak, with clouds drifting below.", machu_picchu, AVISO_PERU),
    "petra": (TURQUESA, "Petra", "A temple facade with columns carved into a rose-colored cliff at the end of a narrow canyon.", petra),
    "angkor-wat": (LIMA, "Angkor Wat", "Five lotus-shaped towers against a pink dawn sky, reflected in the water below.", angkor_wat, AVISO_CAMBOYA),
    "stonehenge": (ROSA, "Stonehenge", "Great standing stones with stone lintels on top, framing the rising sun over green grass.", stonehenge),
})
