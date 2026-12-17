"""Criaturas mitológicas: criatura-mitologica-mas-poderosa.

Todas son diseños propios a partir de la tradición (dominio público); ninguna sigue el diseño
de una película, serie, juego o marca.
"""

from __future__ import annotations

import math

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, girar, hoja,
)
from lienzo import _tramos, _muestra
from registro import registrar
from figuras_cielo import mezcla

CX, CY = 120.0, 110.0


def _ventana(l: Lienzo, color: str) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)


def curva(puntos, pasos: int = 12):
    """Puntos de una curva suave que pasa por `puntos`."""
    return _muestra(_tramos(list(puntos), False), pasos)


def cuerpo(l: Lienzo, puntos, r0: float, r1: float, color: str, pasos: int = 12) -> list:
    """Un cuerpo que se adelgaza: círculos encimados a lo largo de una curva, de r0 a r1."""
    pts = curva(puntos, pasos)
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        l.circulo(x, y, r0 + (r1 - r0) * i / (n - 1), color)
    return pts


def _ojo(l: Lienzo, x: float, y: float, r: float = 3.2, color: str = CEMPASUCHIL) -> None:
    l.circulo(x, y, r, color)
    l.circulo(x + r * 0.2, y, r * 0.5, NOCHE)


# ------------------------------------------------------------------ criaturas

def quetzalcoatl(l: Lienzo) -> None:
    _ventana(l, "#2a1f5a")
    l.circulo(120, 110, 60, mezcla(CEMPASUCHIL, "#2a1f5a", 0.75))
    l.circulo(120, 110, 44, mezcla(CEMPASUCHIL, "#2a1f5a", 0.6))
    l.fuera()
    camino = [(62, 186), (48, 150), (78, 126), (126, 138), (160, 118), (150, 86), (120, 74)]
    pts = curva(camino, 10)
    # Plumas a lo largo del cuerpo.
    for i in range(4, len(pts) - 6, 5):
        x, y = pts[i]
        x2, y2 = pts[i + 1]
        a = math.degrees(math.atan2(y2 - y, x2 - x))
        for lado, col in ((-1, NOPAL), (1, TURQUESA)):
            punta = (x + 28 * math.cos(math.radians(a + 90 * lado + 25)), y + 28 * math.sin(math.radians(a + 90 * lado + 25)))
            l.poligono(hoja((x, y), punta, 12), col)
    cuerpo(l, camino, 5, 13, "#2fae6a", 10)
    for i in range(3, len(pts) - 4, 4):  # escamas
        l.circulo(*pts[i], 3.4 + i * 0.08, LIMA)
    # Cabeza con fauces abiertas y penacho.
    hx, hy = 116, 72
    l.poligono([(hx + 8, hy - 8), (hx - 26, hy - 10), (hx - 30, hy - 2), (hx + 6, hy + 2)], "#2fae6a")
    l.poligono([(hx + 6, hy + 4), (hx - 24, hy + 10), (hx - 22, hy + 16), (hx + 8, hy + 12)], "#2fae6a")
    l.poligono([(hx - 28, hy - 3), (hx - 22, hy + 10), (hx + 4, hy + 4)], ROSA)
    for k in range(3):
        l.poligono([(hx - 22 + k * 7, hy - 3), (hx - 19 + k * 7, hy + 3), (hx - 16 + k * 7, hy - 3)], PAPEL)
    _ojo(l, hx - 4, hy - 4, 3.6)
    for i, (dx, col) in enumerate(((0, CEMPASUCHIL), (8, TURQUESA), (16, NOPAL), (24, ROSA), (30, TURQUESA))):
        l.poligono(hoja((hx + 6, hy - 6), (hx + 18 + dx * 0.6, hy - 34 + dx * 0.9), 8), col)


def dragon(l: Lienzo) -> None:
    _ventana(l, "#1d2a5a")
    l.circulo(176, 62, 16, "#ffe8c0")
    l.forma([(20, 180), (90, 168), (160, 176), (230, 164), (230, 220), (10, 220)], "#2a2050")
    l.fuera()
    piel, vientre, ala, ala2 = SANDIA, "#ffcf8a", "#b03a5a", "#d8577a"
    # Ala de atrás.
    l.poligono([(118, 110), (150, 48), (176, 64), (170, 88), (190, 98), (160, 118)], mezcla(ala, "#1d2a5a", 0.3))
    # Cola con punta de flecha.
    cola = cuerpo(l, [(100, 136), (70, 156), (52, 178), (76, 186), (100, 178)], 13, 4, piel)
    l.poligono([(98, 172), (114, 176), (100, 186)], piel)
    # Cuerpo y patas.
    l.elipse(116, 134, 34, 20, piel, -10)
    l.elipse(118, 142, 24, 9, vientre, -10)
    for x in (100, 134):
        l.trazo([(x, 146), (x - 2, 166), (x + 6, 168)], piel, 8)
    # Cuello y cabeza.
    cuerpo(l, [(136, 124), (150, 104), (152, 84)], 12, 7, piel)
    l.poligono([(146, 78), (176, 80), (180, 88), (160, 92), (146, 90)], piel)
    l.poligono([(148, 78), (140, 62), (154, 74)], vientre)
    l.poligono([(154, 76), (152, 60), (162, 74)], vientre)
    _ojo(l, 158, 82, 3)
    l.circulo(178, 85, 1.6, NOCHE)
    # Ala de enfrente, con dedos.
    l.poligono([(112, 116), (92, 52), (66, 46), (52, 66), (66, 74), (56, 92), (76, 100), (72, 116)], ala2)
    for p in ((66, 46), (52, 66), (56, 92)):
        l.trazo([(112, 116), p], ala, 2.4, suave=False)
    for x in range(108, 140, 8):  # crestas del lomo
        l.poligono([(x, 116 - (x - 108) * 0.2), (x + 4, 106 - (x - 108) * 0.2), (x + 8, 116 - (x - 108) * 0.2)], vientre)


def fenix(l: Lienzo) -> None:
    _ventana(l, "#2a1640")
    for r, t in ((70, 0.82), (52, 0.7), (34, 0.55)):
        l.circulo(120, 100, r, mezcla(MANDARINA, "#2a1640", t))
    l.fuera()
    # Nido de cenizas.
    for x, y, r in ((96, 180, 14), (120, 184, 16), (146, 180, 14), (108, 172, 10), (134, 172, 10)):
        l.circulo(x, y, r, "#5a5070")
    for x, y in ((104, 178), (128, 182), (142, 174)):
        l.circulo(x, y, 2.4, CEMPASUCHIL)
    # Cola de llamas.
    for g, col in ((-24, ROSA), (-8, MANDARINA), (8, CEMPASUCHIL), (24, ROSA)):
        l.poligono(hoja((120, 130), girar((120, 178), (120, 130), g), 12), col)
    # Alas abiertas: capas de plumas en punta.
    for lado in (-1, 1):
        for i, (largo, col) in enumerate(((62, ROSA), (54, MANDARINA), (44, CEMPASUCHIL), (32, "#ffe08a"))):
            for k in range(4):
                a = -150 + k * 18 if lado < 0 else -30 - k * 18
                a += i * 6 * (-lado)
                base = (120 + lado * 8, 104)
                l.poligono(hoja(base, (base[0] + largo * math.cos(math.radians(a)), base[1] + largo * math.sin(math.radians(a))), 12 - i * 1.5), col)
    # Cuerpo y cabeza.
    l.elipse(120, 116, 12, 22, CEMPASUCHIL)
    l.elipse(120, 120, 7, 14, "#ffe08a")
    l.circulo(120, 86, 10, MANDARINA)
    l.poligono([(116, 90), (124, 90), (120, 100)], "#ffe08a")
    _ojo(l, 116, 84, 2.4, PAPEL)
    _ojo(l, 124, 84, 2.4, PAPEL)
    for g in (-24, 0, 24):
        l.poligono(hoja((120, 78), girar((120, 58), (120, 78), g), 6), ROSA)


def kraken(l: Lienzo) -> None:
    _ventana(l, "#3a6ab0")
    l.forma([(20, 120), (80, 114), (150, 122), (230, 112), (230, 220), (10, 220)], "#1f3f80")
    # El barco.
    l.poligono([(92, 116), (148, 116), (140, 130), (100, 130)], "#8a5a2a")
    l.trazo([(120, 116), (120, 64)], "#5a3418", 3, suave=False)
    l.poligono([(122, 66), (146, 78), (144, 108), (122, 108)], PAPEL)
    l.poligono([(118, 70), (98, 84), (100, 108), (118, 108)], "#f2e6d0")
    l.poligono([(120, 62), (132, 58), (120, 54)], SANDIA)
    color, claro = JACARANDA, "#d6c4ff"
    tentaculos = [
        ([(48, 200), (52, 150), (76, 112), (100, 92), (112, 104)], 11),
        ([(190, 200), (184, 150), (162, 108), (140, 94), (130, 108)], 11),
        ([(80, 210), (90, 170), (110, 140), (130, 136)], 9),
        ([(160, 212), (150, 176), (164, 150), (182, 132), (190, 118)], 8),
    ]
    for camino, r0 in tentaculos:
        pts = cuerpo(l, camino, r0, 2.6, color)
        for i in range(4, len(pts) - 6, 5):
            l.circulo(*pts[i], max(1.6, r0 * 0.32 * (1 - i / len(pts))), claro)
    l.forma([(20, 196), (70, 186), (130, 194), (230, 182), (230, 220), (10, 220)], "#173270")
    for x, y in ((70, 118), (170, 114), (150, 126)):
        l.trazo([(x - 6, y), (x, y - 4), (x + 6, y)], PAPEL, 2.4)
    l.fuera()


def _laberinto(l: Lienzo, color: str) -> None:
    for r in (78, 64, 50, 36):
        abertura = {78: 260, 64: 100, 50: 280, 36: 80}[r]
        pts = [(120 + r * math.cos(math.radians(a)), 110 + r * math.sin(math.radians(a))) for a in range(abertura + 14, abertura + 346, 6)]
        l.trazo(pts, color, 5)
    for a, r0, r1 in ((100 + 180, 64, 78), (260 - 180, 50, 64), (280 + 180, 36, 50)):
        l.trazo([(120 + r0 * math.cos(math.radians(a)), 110 + r0 * math.sin(math.radians(a))),
                 (120 + r1 * math.cos(math.radians(a)), 110 + r1 * math.sin(math.radians(a)))], color, 5)


def minotauro(l: Lienzo) -> None:
    _ventana(l, "#3b2a1f")
    _laberinto(l, "#a8743e")
    piel, oscuro, hocico = "#8a4a2a", "#5a2e18", "#d8a07a"
    # Hombros y pecho, que salen por abajo de la ventana.
    l.forma([(66, 200), (74, 158), (98, 140), (142, 140), (166, 158), (174, 200)], piel)
    l.forma([(104, 148), (120, 160), (136, 148), (130, 176), (110, 176)], "#a05a34")
    l.fuera()
    # Cuernos grandes.
    for lado in (-1, 1):
        l.trazo([(120 + lado * 16, 78), (120 + lado * 36, 72), (120 + lado * 46, 56), (120 + lado * 42, 40)], "#f2e6d0", 9)
        l.circulo(120 + lado * 42, 40, 4.6, "#f2e6d0")
    # Orejas y cabeza.
    for lado in (-1, 1):
        l.elipse(120 + lado * 28, 88, 10, 5, oscuro, lado * 25)
        l.elipse(120 + lado * 28, 88, 6, 2.6, "#c07a5a", lado * 25)
    l.forma([(96, 82), (120, 70), (144, 82), (142, 112), (132, 132), (108, 132), (98, 112)], oscuro)
    l.forma([(104, 112), (120, 108), (136, 112), (136, 128), (120, 136), (104, 128)], hocico)
    l.circulo(113, 122, 3, oscuro)
    l.circulo(127, 122, 3, oscuro)
    l.trazo([(114, 130), (114, 138), (126, 138), (126, 130)], CEMPASUCHIL, 3)
    # Ojos encendidos y mechón.
    for x in (108, 132):
        l.elipse(x, 96, 5, 3.4, CEMPASUCHIL, 0)
        l.circulo(x, 96, 1.8, NOCHE)
    l.forma([(110, 76), (120, 70), (130, 76), (124, 84), (116, 84)], "#3a1a0c")


def grifo(l: Lienzo) -> None:
    _ventana(l, "#3a8fd6")
    l.forma([(20, 168), (120, 158), (230, 166), (230, 220), (10, 220)], "#c98a4a")
    l.fuera()
    leon, ave, pluma = CEMPASUCHIL, "#f2e6d0", "#d18b14"
    # Cola de león.
    cuerpo(l, [(70, 128), (50, 118), (44, 98), (52, 88)], 4, 3, leon)
    l.elipse(52, 86, 6, 8, SOMBRA)
    # Patas traseras y cuerpo.
    for x in (78, 92):
        l.trazo([(x, 132), (x - 2, 160), (x + 4, 164)], leon, 8)
    l.elipse(102, 128, 36, 18, leon)
    for x in (122, 134):  # patas delanteras de águila
        l.trazo([(x, 138), (x + 2, 160)], CEMPASUCHIL, 6)
        for d in (-4, 0, 4):
            l.trazo([(x + 2, 160), (x + 2 + d, 166)], "#8a5a2a", 2.4)
    # Ala levantada.
    for i, (largo, col) in enumerate(((60, "#e6d4b4"), (50, PAPEL), (38, "#fff8ec"))):
        for k in range(5):
            a = -150 + k * 16 + i * 4
            base = (104, 116)
            l.poligono(hoja(base, (base[0] + largo * math.cos(math.radians(a)), base[1] + largo * math.sin(math.radians(a))), 12), col)
    # Cuello y cabeza de águila.
    l.forma([(124, 124), (132, 96), (146, 82), (160, 86), (156, 104), (140, 128)], ave)
    l.circulo(152, 86, 12, ave)
    l.poligono([(160, 82), (176, 88), (168, 100), (160, 94)], CEMPASUCHIL)
    l.poligono([(168, 100), (174, 92), (176, 88)], SOMBRA)
    _ojo(l, 152, 84, 3)
    for k in range(3):
        l.poligono(hoja((144, 80), (130 - k * 2, 70 + k * 6), 5), pluma)


def nahual(l: Lienzo) -> None:
    _ventana(l, "#2a2264")
    l.circulo(156, 62, 18, "#fff0c8")
    for x, y in ((100, 50), (190, 90), (70, 84), (124, 36), (60, 120)):
        l.destello(x, y, 3)
    l.forma([(20, 146), (230, 136), (230, 220), (10, 220)], "#3a6b4a")
    # La sombra larga sale de los pies y termina en jaguar.
    sombra = "#142222"
    l.poligono([(76, 160), (92, 160), (118, 166), (116, 176), (80, 166)], sombra)
    l.elipse(136, 171, 33, 10, sombra, -6)
    l.elipse(150, 165, 14, 9, sombra, -20)
    l.elipse(170, 160, 11, 8.5, sombra, -8)
    l.elipse(179, 163, 5, 4, sombra)
    for dx in (-6, 4):
        l.poligono([(168 + dx, 154), (170 + dx, 147), (174 + dx, 154)], sombra)
    for x in (116, 126, 148, 158):
        l.trazo([(x, 176), (x - 1, 190)], sombra, 6)
    cuerpo(l, [(108, 168), (104, 156), (110, 146), (120, 146)], 4.2, 2.8, sombra)
    l.elipse(170, 157, 2.6, 1.8, CEMPASUCHIL)
    l.fuera()
    # La persona, de pie, a contraluz.
    persona = "#120d28"
    l.circulo(84, 94, 9, persona)
    l.forma([(74, 106), (94, 106), (96, 136), (78, 136), (72, 136)], persona)
    l.trazo([(79, 134), (78, 160)], persona, 8, suave=False)
    l.trazo([(89, 134), (90, 160)], persona, 8, suave=False)
    l.trazo([(76, 110), (68, 132)], persona, 6)
    l.trazo([(92, 110), (100, 130)], persona, 6)


def sirena(l: Lienzo) -> None:
    _ventana(l, "#ff9a7a")
    l.circulo(120, 120, 26, "#ffd88a")
    l.poligono([(20, 120), (230, 120), (230, 220), (20, 220)], "#2a6fb0")
    l.trazo([(40, 132), (80, 130)], "#7fc0ff", 2)
    l.trazo([(150, 140), (196, 138)], "#7fc0ff", 2)
    # Barco a lo lejos.
    l.poligono([(170, 116), (192, 116), (188, 120), (174, 120)], "#3a2418")
    l.poligono([(180, 114), (180, 98), (190, 114)], PAPEL)
    # La roca.
    l.forma([(56, 200), (66, 156), (96, 146), (130, 152), (146, 200)], "#5a4a6b")
    l.forma([(72, 160), (96, 150), (120, 154), (104, 160)], "#7a6a8b")
    l.fuera()
    piel, cola, pelo = "#c98a6a", TURQUESA, "#5a2a6b"
    # Cola de pez sobre la roca.
    cuerpo(l, [(98, 146), (112, 150), (130, 150), (146, 142)], 9, 4, cola)
    l.poligono([(144, 142), (162, 128), (156, 144), (164, 156)], "#5fe0d0")
    for x, y in ((106, 148), (118, 150), (130, 148)):
        l.circulo(x, y, 2.4, "#8ff0e4")
    # Torso y cabeza.
    l.forma([(88, 146), (90, 120), (100, 112), (106, 122), (104, 146)], piel)
    l.circulo(98, 102, 10, piel)
    l.forma([(86, 96), (98, 88), (110, 96), (108, 104), (104, 98), (92, 100), (88, 134), (80, 132), (82, 108)], pelo)
    l.trazo([(102, 124), (114, 112), (120, 100)], piel, 5)


def unicornio(l: Lienzo) -> None:
    _ventana(l, "#2f6b4a")
    l.circulo(120, 110, 86, "#2f6b4a")
    for x, r in ((40, 40), (200, 40), (70, 28), (176, 30)):
        l.circulo(x, 70, r, "#1f4f36")
    l.forma([(20, 150), (120, 142), (230, 150), (230, 220), (10, 220)], "#7fc06a")
    for x, y, col in ((60, 170, ROSA), (82, 186, CEMPASUCHIL), (170, 176, PAPEL), (190, 160, ROSA), (150, 192, CEMPASUCHIL)):
        l.circulo(x, y, 3.4, col)
    l.fuera()
    blanco, sombra, crin = "#fff8ec", "#d8d0e6", JACARANDA
    for x in (96, 106, 136, 146):  # patas
        l.trazo([(x, 140), (x + (2 if x < 120 else -2), 170)], sombra if x in (106, 146) else blanco, 7, suave=False)
        l.elipse(x + (2 if x < 120 else -2), 172, 4.4, 2.6, "#8a7aa8")
    l.elipse(120, 128, 34, 18, blanco)
    cuerpo(l, [(86, 124), (72, 130), (66, 146)], 4, 7, crin)  # cola
    l.forma([(140, 124), (150, 96), (160, 84), (172, 90), (162, 104), (152, 130)], blanco)  # cuello
    l.forma([(156, 82), (172, 78), (188, 92), (184, 100), (166, 98)], blanco)  # cabeza
    l.poligono([(166, 80), (182, 50), (172, 82)], CEMPASUCHIL)  # el cuerno
    for k in range(4):
        y = 76 - k * 7
        l.trazo([(169 + k * 2.6, y), (174 + k * 2.6, y - 2)], SOMBRA, 1.6, suave=False)
    l.poligono([(160, 80), (156, 70), (164, 78)], blanco)  # oreja
    l.forma([(152, 84), (142, 98), (138, 118), (146, 110), (150, 96), (160, 86)], crin)  # crin
    _ojo(l, 170, 86, 2.2, NOCHE)


AVISO_QUETZAL = ("Quetzalcóatl es figura religiosa y cultural viva para pueblos de México; aquí es un diseño propio, "
                 "no la copia de ningún relieve. Revisar con abogado y, de ser posible, con alguien de la cultura.")

registrar("criatura-mitologica-mas-poderosa", ["quetzalcoatl", "dragon", "fenix", "kraken", "minotauro", "grifo", "nahual", "sirena", "unicornio"], {
    "quetzalcoatl": (CEMPASUCHIL, "Quetzalcóatl", "A feathered serpent covered in green and turquoise feathers, with a plumed crest, in front of a golden sun.", quetzalcoatl, AVISO_QUETZAL),
    "dragon": (TURQUESA, "Dragón", "A red dragon with its wings open, standing on a hill under the moon.", dragon),
    "fenix": (JACARANDA, "Fénix", "A bird of fire with flaming wings spread wide, rising from a nest of ashes.", fenix),
    "kraken": (CEMPASUCHIL, "Kraken", "Huge purple tentacles rising from the sea around a small sailing ship.", kraken),
    "minotauro": (TURQUESA, "Minotauro", "A small figure with a human body and a bull's head at the center of a round labyrinth.", minotauro),
    "grifo": (ROSA, "Grifo", "A griffin in profile, with a lion's body and an eagle's head and raised wings.", grifo),
    "nahual": (LIMA, "Nahual", "A person standing under the moon whose long shadow on the grass has the shape of a jaguar.", nahual),
    "sirena": (JACARANDA, "Sirena", "A siren with a turquoise fish tail sitting on a rock at sunset, with a ship in the distance.", sirena),
    "unicornio": (ROSA, "Unicornio", "A white unicorn with a golden horn and lilac mane in a forest clearing full of flowers.", unicornio),
})
