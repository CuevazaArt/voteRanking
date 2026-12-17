"""Colores, figuras y números: color-mas-bello, figura-mas-perfecta, numero-mas-fascinante.

Los colores van sin palabras escritas (el texto alternativo del catálogo pedía la palabra;
se propone cambiarlo para que la imagen sirva igual en los seis idiomas).
"""

from __future__ import annotations

import math

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, girar, hoja,
)
from registro import registrar
from letras import escribir
from figuras_cielo import mezcla

CX, CY = 120.0, 110.0
FONDO = "#221b48"


def _azar(semilla: int):
    x = semilla * 2654435761 % 2147483648
    while True:
        x = (x * 1103515245 + 12345) % 2147483648
        yield (x % 10000) / 10000


# ------------------------------------------------------------------ colores

def _salpicadura(l: Lienzo, color: str, semilla: int, cx: float = 116, cy: float = 104, r: float = 50) -> None:
    """Una mancha de pintura recién lanzada: charco irregular, lenguas en punta, chorros y gotas."""
    az = _azar(semilla)
    sombra = mezcla(color, "#000000", 0.35)
    claro = mezcla(color, "#ffffff", 0.4)
    borde = []
    for i in range(14):
        ang = i * 360 / 14 + next(az) * 10
        rr = r * (0.58 + next(az) * 0.32)
        borde.append((cx + rr * math.cos(math.radians(ang)), cy + rr * 0.86 * math.sin(math.radians(ang))))
    lenguas = []
    base_ang = next(az) * 360
    for i in range(5):
        ang = base_ang + i * 72 + (next(az) - 0.5) * 36
        if 60 < ang % 360 < 120:  # abajo van los chorros, no lenguas
            ang += 40
        largo = r * (1.05 + next(az) * 0.5)
        lenguas.append((ang, largo, 9 + next(az) * 7, next(az) > 0.45))
    chorros = [(cx - r * 0.3 + next(az) * r * 0.2, r * (0.55 + next(az) * 0.4)), (cx + r * 0.15 + next(az) * r * 0.25, r * (0.35 + next(az) * 0.3))]
    for col, dy in ((sombra, 3), (color, 0)):
        l.forma([(x, y + dy) for x, y in borde], col)
        for ang, largo, ancho, gota in lenguas:
            base = (cx + r * 0.35 * math.cos(math.radians(ang)), cy + dy + r * 0.3 * math.sin(math.radians(ang)))
            punta = (cx + largo * math.cos(math.radians(ang)), cy + dy + largo * 0.86 * math.sin(math.radians(ang)))
            l.poligono(hoja(base, punta, ancho, panza=0.55), col)
            if gota:
                d = largo + 9
                l.circulo(cx + d * math.cos(math.radians(ang)), cy + dy + d * 0.86 * math.sin(math.radians(ang)), ancho * 0.28, col)
        for x, largo in chorros:
            y0 = cy + r * 0.45
            l.trazo([(x, y0 + dy), (x + 1, y0 + largo + dy)], col, 7, suave=False)
            l.circulo(x + 1, y0 + largo + 2 + dy, 5.2, col)
    for _ in range(6):
        ang = next(az) * 360
        d = r * (1.2 + next(az) * 0.45)
        l.circulo(cx + d * math.cos(math.radians(ang)), cy + d * 0.86 * math.sin(math.radians(ang)), 1.8 + next(az) * 2.8, color)
    l.elipse(cx - r * 0.22, cy - r * 0.2, r * 0.2, r * 0.09, claro, -25)
    l.circulo(cx + r * 0.06, cy - r * 0.32, r * 0.045, claro)


def _pincel(l: Lienzo, color: str) -> None:
    l.trazo([(150, 192), (182, 160)], "#c08a4a", 7)
    l.poligono([(178, 158), (188, 168), (194, 162), (184, 152)], "#c9cde4")
    l.forma([(186, 152), (196, 160), (204, 146), (198, 140)], color)


def _color(nombre: str, color: str, semilla: int, fondo: str = PAPEL):
    def dibujo(l: Lienzo) -> None:
        l.dentro_de(CX, CY, 86)
        l.circulo(CX, CY, 86, fondo)
        l.fuera()
        _salpicadura(l, color, semilla)
        _pincel(l, color)
    dibujo.__name__ = nombre
    return dibujo


COLORES = {
    "azul": ("#2f6bff", ROSA, "Azul", "A splash of bright blue paint on cream paper, with a paintbrush dipped in blue."),
    "rojo": ("#e8263a", TURQUESA, "Rojo", "A splash of red paint on cream paper, with a paintbrush dipped in red."),
    "verde": ("#1fae55", JACARANDA, "Verde", "A splash of green paint on cream paper, with a paintbrush dipped in green."),
    "amarillo": ("#ffc81f", JACARANDA, "Amarillo", "A splash of yellow paint on cream paper, with a paintbrush dipped in yellow."),
    "morado": ("#7b3fd6", LIMA, "Morado", "A splash of purple paint on cream paper, with a paintbrush dipped in purple."),
    "naranja": ("#ff7414", TURQUESA, "Naranja", "A splash of orange paint on cream paper, with a paintbrush dipped in orange."),
    "rosa-mexicano": ("#e4007c", LIMA, "Rosa mexicano", "A splash of Mexican pink paint on cream paper, with a paintbrush dipped in Mexican pink."),
    "negro": ("#16131f", CEMPASUCHIL, "Negro", "A splash of black paint on cream paper, with a paintbrush dipped in black."),
}

registrar("color-mas-bello", list(COLORES), {
    slug: (hoja_, titulo, alt, _color(slug.replace("-", "_"), color, i + 3))
    for i, (slug, (color, hoja_, titulo, alt)) in enumerate(COLORES.items())
})


# ------------------------------------------------------------------ figuras

def _papel_cuadriculado(l: Lienzo, tono: str = FONDO) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, tono)
    linea = mezcla(TENUE, tono, 0.82)
    for k in range(40, 210, 20):
        l.trazo([(k, 20), (k, 200)], linea, 1, suave=False)
        l.trazo([(30, k - 10), (210, k - 10)], linea, 1, suave=False)
    l.fuera()


def _poligono_regular(cx, cy, r, lados, giro=-90):
    return [(cx + r * math.cos(math.radians(giro + i * 360 / lados)), cy + r * math.sin(math.radians(giro + i * 360 / lados)))
            for i in range(lados)]


def _contorno(l: Lienzo, pts, color, ancho=7) -> None:
    l.trazo(pts + [pts[0], pts[1]], color, ancho, suave=False)


def circulo(l: Lienzo) -> None:
    _papel_cuadriculado(l)
    l.circulo(120, 110, 58, mezcla(TURQUESA, FONDO, 0.82))
    pts = [(120 + 54 * math.cos(math.radians(a)), 110 + 54 * math.sin(math.radians(a))) for a in range(0, 361, 6)]
    l.trazo(pts, TURQUESA, 8, suave=False)
    l.circulo(120, 110, 3.5, PAPEL)
    l.trazo([(120, 110), (158, 72)], TENUE, 2, suave=False)
    l.destello(176, 58, 6)


def triangulo(l: Lienzo) -> None:
    _papel_cuadriculado(l)
    pts = _poligono_regular(120, 118, 62, 3)
    l.poligono(pts, mezcla(CEMPASUCHIL, FONDO, 0.8))
    _contorno(l, pts, CEMPASUCHIL, 8)
    for p in pts:
        l.circulo(*p, 5, PAPEL)
    l.destello(176, 64, 6)


def cuadrado(l: Lienzo) -> None:
    _papel_cuadriculado(l)
    pts = _poligono_regular(120, 110, 66, 4, -45)
    l.poligono(pts, mezcla(ROSA, FONDO, 0.8))
    _contorno(l, pts, ROSA, 8)
    for p in pts:
        l.circulo(*p, 5, PAPEL)
    l.trazo([(78, 82), (86, 82), (86, 74)], TENUE, 2, suave=False)  # el ángulo recto
    l.destello(178, 168, 6)


def hexagono(l: Lienzo) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, "#2a1f3a")
    r = 26
    w = r * math.sqrt(3)
    for fila in range(-4, 5):
        for col in range(-4, 5):
            x = 120 + col * w + (fila % 2) * w / 2
            y = 110 + fila * r * 1.5
            pts = _poligono_regular(x, y, r - 2.5, 6, -90)
            centro = fila == 0 and col == 0
            l.poligono(pts, CEMPASUCHIL if centro else "#d18b14")
            l.poligono(_poligono_regular(x, y - 1, r - 8, 6, -90), "#ffcf5c" if centro else "#b07410")
    l.fuera()
    _contorno(l, _poligono_regular(120, 110, r - 1, 6, -90), PAPEL, 4)
    l.destello(134, 98, 5)


def espiral(l: Lienzo) -> None:
    _papel_cuadriculado(l)
    pts = []
    for i in range(0, 700):
        a = math.radians(i * 1.6)
        rr = 4 + 3.7 * a
        pts.append((120 + rr * math.cos(a), 110 + rr * math.sin(a)))
        if rr > 64:
            break
    l.trazo(pts, JACARANDA, 7, suave=False)
    l.circulo(*pts[-1], 5, PAPEL)
    l.circulo(120, 110, 4, PAPEL)


def esfera(l: Lienzo) -> None:
    _papel_cuadriculado(l)
    l.dentro_de(CX, CY, 86)
    l.elipse(128, 170, 50, 9, "#140f30")
    l.fuera()
    for r, t in ((58, 0.0), (48, 0.18), (36, 0.36), (24, 0.56), (13, 0.76)):
        l.circulo(120 - (58 - r) * 0.42, 104 - (58 - r) * 0.42, r, mezcla(CIELO, "#ffffff", t))
    # Meridianos y paralelo dibujados con línea limpia.
    l.trazo([(120 + 58 * math.cos(math.radians(a)), 104 + 16 * math.sin(math.radians(a))) for a in range(0, 181, 10)],
            mezcla(CIELO, "#0a2a66", 0.5), 2.4)
    l.trazo([(120 + 22 * math.cos(math.radians(a)), 104 + 58 * math.sin(math.radians(a))) for a in range(-90, 91, 10)],
            mezcla(CIELO, "#0a2a66", 0.5), 2.4)
    l.trazo([(120 + 58 * math.cos(math.radians(a)), 104 + 58 * math.sin(math.radians(a))) for a in range(0, 361, 6)],
            "#2a6fd6", 3, suave=False)


def _helecho(l: Lienzo, x, y, largo, angulo, nivel, color) -> None:
    if nivel == 0 or largo < 3:
        return
    pasos = 7
    px, py = x, y
    puntos = [(x, y)]
    for i in range(1, pasos + 1):
        t = i / pasos
        a = math.radians(angulo + 18 * t)  # el tallo se curva
        px += largo / pasos * math.cos(a)
        py += largo / pasos * math.sin(a)
        puntos.append((px, py))
        if i < pasos:
            for lado in (-1, 1):
                _helecho(l, px, py, largo * 0.34 * (1 - t * 0.6), angulo + 18 * t + lado * 62, nivel - 1, color)
    l.trazo(puntos, color, max(0.9, nivel * 0.9), suave=False)


def fractal(l: Lienzo) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, "#13261f")
    l.fuera()
    _helecho(l, 104, 188, 150, -78, 3, NOPAL)
    l.circulo(104, 188, 3, NOPAL)


registrar("figura-mas-perfecta", ["circulo", "triangulo", "cuadrado", "hexagono", "espiral", "esfera", "fractal"], {
    "circulo": (ROSA, "Círculo", "A circle drawn with a clean turquoise line on graph paper, with its center and radius marked.", circulo),
    "triangulo": (TURQUESA, "Triángulo", "An equilateral triangle drawn with clean golden lines on graph paper.", triangulo),
    "cuadrado": (LIMA, "Cuadrado", "A square drawn with clean pink lines on graph paper, with its right angle marked.", cuadrado),
    "hexagono": (JACARANDA, "Hexágono", "A golden hexagon outlined in white at the center of a honeycomb.", hexagono),
    "espiral": (CEMPASUCHIL, "Espiral", "A spiral drawn with one clean lilac line on graph paper.", espiral),
    "esfera": (MANDARINA, "Esfera", "A sky-blue sphere with a soft highlight, clean outline and shadow on graph paper.", esfera),
    "fractal": (ROSA, "Fractal", "A green fern-shaped fractal whose branches repeat in smaller and smaller branches.", fractal),
})


# ------------------------------------------------------------------ números

def _pizarra(l: Lienzo, tono: str = FONDO) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, tono)
    l.fuera()


def _glifo(l: Lienzo, texto: str, x: float = 82, y: float = 72, alto: float = 72, color: str = PAPEL) -> None:
    escribir(l, texto, x + 3, y + 4, alto, "#0f0b24", alto * 0.13)
    escribir(l, texto, x, y, alto, color, alto * 0.13)


def cero(l: Lienzo) -> None:
    _pizarra(l)
    _glifo(l, "0", 84, 66, 76, CEMPASUCHIL)
    # Una canasta vacía.
    l.poligono([(128, 150), (194, 150), (186, 184), (136, 184)], "#c08a4a")
    for k in range(5):
        x0 = 136 + k * 12
        l.trazo([(x0, 152), (x0 + 2, 182)], "#8a5a2a", 2, suave=False)
    for y in (160, 170):
        l.trazo([(132, y), (190, y)], "#e0b070", 2.4, suave=False)
    l.elipse(161, 150, 33, 6, "#6b4420")
    l.elipse(161, 149, 30, 4, "#2a1a10")
    l.trazo([(134, 150), (144, 122), (178, 122), (188, 150)], "#c08a4a", 4)


def pi(l: Lienzo) -> None:
    _pizarra(l)
    g = 7.5
    l.trazo([(52, 82), (114, 76)], PAPEL, g)
    l.trazo([(70, 80), (66, 144)], PAPEL, g)
    l.trazo([(98, 78), (98, 132), (110, 144)], PAPEL, g)
    l.circulo(160, 134, 32, mezcla(TURQUESA, FONDO, 0.78))
    l.trazo([(160 + 32 * math.cos(math.radians(a)), 134 + 32 * math.sin(math.radians(a))) for a in range(0, 361, 8)], TURQUESA, 4.5, suave=False)
    l.trazo([(128, 134), (192, 134)], CEMPASUCHIL, 3.4, suave=False)
    l.circulo(128, 134, 3.4, CEMPASUCHIL)
    l.circulo(192, 134, 3.4, CEMPASUCHIL)


def numero_e(l: Lienzo) -> None:
    _pizarra(l)
    _glifo(l, "e", 82, 52, 80, LIMA)
    l.trazo([(128, 182), (128, 120)], TENUE, 2.4, suave=False)
    l.trazo([(128, 182), (196, 182)], TENUE, 2.4, suave=False)
    pts = [(130 + t * 6.4, 180 - 3.0 * (math.exp(t * 0.42) - 1)) for t in [i * 0.25 for i in range(0, 41)]]
    pts = [p for p in pts if p[1] > 118]
    l.trazo(pts, ROSA, 4.5, suave=False)
    l.circulo(*pts[-1], 4, ROSA)


def numero_aureo(l: Lienzo) -> None:
    _pizarra(l)
    # φ: un óvalo atravesado por una línea.
    l.trazo([(76, 54), (76, 162)], PAPEL, 7.5, suave=False)
    l.trazo([(76 + 26 * math.cos(math.radians(a)), 108 + 30 * math.sin(math.radians(a))) for a in range(0, 361, 8)], PAPEL, 7.5, suave=False)
    # Rectángulo áureo partido en cuadrados con su espiral.
    x0, y0, w = 118, 118, 80
    h = w / 1.618
    l.poligono([(x0, y0), (x0 + w, y0), (x0 + w, y0 + h), (x0, y0 + h)], mezcla(CEMPASUCHIL, FONDO, 0.82))
    cuadros = []
    x, y, a, b = x0, y0, w, h
    for i in range(5):
        lado = min(a, b)
        if i % 4 == 0:
            cuadros.append((x, y, lado)); x += lado; a -= lado
        elif i % 4 == 1:
            cuadros.append((x, y, lado)); y += lado; b -= lado
        elif i % 4 == 2:
            cuadros.append((x + a - lado, y, lado)); a -= lado
        else:
            cuadros.append((x, y + b - lado, lado)); b -= lado
    for (cx_, cy_, s) in cuadros:
        l.trazo([(cx_, cy_), (cx_ + s, cy_), (cx_ + s, cy_ + s), (cx_, cy_ + s), (cx_, cy_)], CEMPASUCHIL, 2, suave=False)
    # Arcos de un cuarto en cada cuadro.
    centros = []
    for i, (cx_, cy_, s) in enumerate(cuadros):
        k = i % 4
        c, a0 = {0: ((cx_ + s, cy_ + s), 180), 1: ((cx_, cy_ + s), 270), 2: ((cx_, cy_), 0), 3: ((cx_ + s, cy_), 90)}[k]
        centros.append([(c[0] + s * math.cos(math.radians(a0 + t * 9)), c[1] + s * math.sin(math.radians(a0 + t * 9))) for t in range(11)])
    pts = [p for arco_ in centros for p in arco_]
    l.trazo(pts, ROSA, 3.6, suave=False)


def siete(l: Lienzo) -> None:
    _pizarra(l)
    colores = [SANDIA, MANDARINA, CEMPASUCHIL, LIMA, TURQUESA, CIELO, JACARANDA]
    for i, col in enumerate(colores):
        r = 50 - i * 5.4
        l.trazo([(140 + r * math.cos(math.radians(a)), 178 + r * math.sin(math.radians(a))) for a in range(180, 361, 6)], col, 5.6, suave=False)
    l.dentro_de(CX, CY, 86)
    l.elipse(92, 180, 18, 7, PAPEL)
    l.elipse(186, 180, 18, 7, PAPEL)
    l.fuera()
    _glifo(l, "7", 82, 56, 66, CEMPASUCHIL)


def infinito(l: Lienzo) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, "#2a2264")
    l.forma([(20, 130), (220, 130), (220, 220), (20, 220)], "#3a6b3a")
    l.poligono([(110, 130), (130, 130), (190, 220), (50, 220)], "#4a4566")
    for k in range(6):
        y0 = 134 + k * k * 2.6
        l.trazo([(120, y0), (120, y0 + 3 + k * 1.6)], CEMPASUCHIL, 1.6 + k * 0.7, suave=False)
    l.circulo(120, 128, 14, mezcla(CEMPASUCHIL, "#2a2264", 0.5))
    l.fuera()
    pts = []
    for i in range(0, 361, 5):
        t = math.radians(i)
        d = 1 + math.sin(t) ** 2
        pts.append((120 + 52 * math.cos(t) / d, 82 + 52 * math.sin(t) * math.cos(t) / d))
    l.trazo(pts, "#0f0b24", 9, suave=False)
    l.trazo([(x - 2, y - 3) for x, y in pts], PAPEL, 8, suave=False)


def unidad_imaginaria(l: Lienzo) -> None:
    _pizarra(l)
    _glifo(l, "i", 72, 50, 92, JACARANDA)
    c = (150, 134)
    l.trazo([(c[0] - 40, c[1]), (c[0] + 44, c[1])], TENUE, 2.4, suave=False)
    l.trazo([(c[0], c[1] + 40), (c[0], c[1] - 44)], TENUE, 2.4, suave=False)
    l.trazo([c, (c[0] + 34, c[1])], LIMA, 4.5, suave=False)
    l.trazo([c, (c[0], c[1] - 34)], ROSA, 4.5, suave=False)
    l.poligono([(c[0], c[1] - 42), (c[0] - 6, c[1] - 32), (c[0] + 6, c[1] - 32)], ROSA)
    arc = [(c[0] + 22 * math.cos(math.radians(-a)), c[1] + 22 * math.sin(math.radians(-a))) for a in range(6, 85, 6)]
    l.trazo(arc, CEMPASUCHIL, 3, suave=False)
    l.poligono([(c[0] + 2, c[1] - 22), (c[0] + 10, c[1] - 27), (c[0] + 10, c[1] - 17)], CEMPASUCHIL)


def uno(l: Lienzo) -> None:
    _pizarra(l)
    _glifo(l, "1", 74, 56, 80, TURQUESA)
    l.elipse(160, 174, 30, 6, "#140f30")
    l.forma([(132, 172), (136, 150), (152, 138), (174, 140), (188, 156), (186, 172), (160, 178)], "#8a84a8")
    l.forma([(142, 156), (152, 146), (168, 146), (160, 154)], "#b7b2d0")
    l.destello(186, 128, 5)


registrar("numero-mas-fascinante", ["cero", "pi", "numero-e", "numero-aureo", "siete", "infinito", "unidad-imaginaria", "uno"], {
    "cero": (TURQUESA, "Cero", "A large golden 0 beside an empty woven basket.", cero),
    "pi": (ROSA, "Pi", "A large π beside a circle with its diameter marked.", pi),
    "numero-e": (JACARANDA, "Número e", "A large letter e beside a curve that rises faster and faster.", numero_e),
    "numero-aureo": (TURQUESA, "Número áureo", "A large φ beside a golden rectangle divided into squares with a spiral running through them.", numero_aureo),
    "siete": (JACARANDA, "Siete", "A large 7 beside a rainbow of seven bands resting on two clouds.", siete),
    "infinito": (CEMPASUCHIL, "Infinito", "A large ∞ above a road that disappears into the horizon at sunset.", infinito),
    "unidad-imaginaria": (LIMA, "Unidad imaginaria", "A large letter i beside a plane where an arrow turns a quarter turn.", unidad_imaginaria),
    "uno": (ROSA, "Uno", "A large 1 beside a single smooth stone.", uno),
})
