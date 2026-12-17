"""Frases del oficio y cultura cripto: frase-mas-temida, idea-criptografica-mas-elegante,
mejor-mecanismo-de-consenso, expresion-cripto-mas-iconica y peor-pesadilla-cripto.

El sitio va en seis idiomas, así que las frases y las expresiones no llevan letras: cada una se cuenta con un
símbolo. Las frases van en un globo de diálogo bajo una nube de tormenta; las expresiones, como letreros de
neón sobre una pared de ladrillo. Ninguna moneda lleva el símbolo de una cadena real.
"""

from __future__ import annotations

import math
import random

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, TURQUESA,
    Lienzo, girar,
)
from registro import registrar
from figuras_cielo import mezcla, estrella

CX, CY = 120.0, 110.0
PIEL = ("#e8b48a", "#c98a5e", "#8a5a3a", "#f2c9a4")


def _ventana(l: Lienzo, color: str) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)


def rect(l: Lienzo, x0, y0, x1, y1, color) -> None:
    l.poligono([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], color)


def flecha(l: Lienzo, a, b, color, ancho=4.0, punta=9.0) -> None:
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    fin = (b[0] - math.cos(ang) * punta * 0.6, b[1] - math.sin(ang) * punta * 0.6)
    l.trazo([a, fin], color, ancho, suave=False)
    l.poligono([b, (b[0] - punta * math.cos(ang - 0.5), b[1] - punta * math.sin(ang - 0.5)),
                (b[0] - punta * math.cos(ang + 0.5), b[1] - punta * math.sin(ang + 0.5))], color)


def _moneda(l: Lienzo, x, y, r, color=CEMPASUCHIL) -> None:
    l.circulo(x, y, r, mezcla(color, NOCHE, 0.3))
    l.circulo(x - r * 0.08, y - r * 0.08, r * 0.9, color)
    l.circulo(x - r * 0.08, y - r * 0.08, r * 0.6, mezcla(color, PAPEL, 0.25))
    l.poligono([(x - r * 0.08, y - r * 0.4), (x + r * 0.22, y - r * 0.08), (x - r * 0.08, y + r * 0.24), (x - r * 0.38, y - r * 0.08)], color)


def _llave(l: Lienzo, x, y, k, color, giro=0) -> None:
    """Llave con el ojo en (x, y), apuntando a la derecha antes de girar."""
    c = (x, y)
    g = lambda p: girar(p, c, giro)  # noqa: E731
    l.circulo(x, y, 9 * k, color)
    l.circulo(x, y, 4 * k, NOCHE)
    l.trazo([g((x + 8 * k, y)), g((x + 34 * k, y))], color, 5 * k, suave=False)
    l.trazo([g((x + 26 * k, y)), g((x + 26 * k, y + 8 * k))], color, 4 * k, suave=False)
    l.trazo([g((x + 33 * k, y)), g((x + 33 * k, y + 6 * k))], color, 4 * k, suave=False)


def _candado(l: Lienzo, x, y, k, color, abierto=False) -> None:
    """Candado con el centro del cuerpo en (x, y)."""
    alza = 10 * k if abierto else 0
    arco = [(x - 10 * k + 20 * k * i / 12, y - 12 * k - alza - 14 * k * math.sin(math.pi * i / 12)) for i in range(13)]
    if abierto:
        arco = arco + [(x + 10 * k, y - 12 * k)]
    l.trazo(arco, "#c8c8d4", 5 * k)
    l.poligono([(x - 15 * k, y - 12 * k), (x + 15 * k, y - 12 * k), (x + 15 * k, y + 12 * k), (x - 15 * k, y + 12 * k)], color)
    l.poligono([(x + 6 * k, y - 12 * k), (x + 15 * k, y - 12 * k), (x + 15 * k, y + 12 * k), (x + 6 * k, y + 12 * k)], mezcla(color, NOCHE, 0.2))
    l.circulo(x, y - 1 * k, 3.4 * k, NOCHE)
    l.poligono([(x - 1.6 * k, y), (x + 1.6 * k, y), (x + 1.2 * k, y + 7 * k), (x - 1.2 * k, y + 7 * k)], NOCHE)


def _persona(l: Lienzo, x, y, piel, ropa, pelo, k=1.0, mira=1) -> None:
    l.forma([(x - 24 * k, y + 52 * k), (x - 20 * k, y + 24 * k), (x - 10 * k, y + 16 * k), (x + 10 * k, y + 16 * k),
             (x + 20 * k, y + 24 * k), (x + 24 * k, y + 52 * k)], ropa)
    l.circulo(x, y, 13 * k, piel)
    l.forma([(x - 13 * k, y + 2 * k), (x - 11 * k, y - 10 * k), (x, y - 15 * k), (x + 11 * k, y - 10 * k),
             (x + 13 * k, y + 2 * k), (x + 6 * mira * k, y - 6 * k), (x - 3 * mira * k, y - 5 * k)], pelo)
    l.circulo(x + 6 * mira * k, y + 1 * k, 1.6 * k, NOCHE)


# ---------------------------------------------------------------- frases temidas

def _tormenta(l: Lienzo, fondo: str) -> None:
    """Nube de tormenta con rayo arriba y un globo de diálogo grande abajo. El globo va de x 48 a 192."""
    _ventana(l, fondo)
    for x, y, r in ((72, 50, 20), (98, 40, 24), (130, 38, 26), (160, 48, 20), (116, 56, 22), (86, 58, 16), (150, 60, 16)):
        l.circulo(x, y, r, "#4a4866")
    for x, y, r in ((98, 36, 16), (130, 32, 16)):
        l.circulo(x, y, r, "#5e5c7e")
    l.poligono([(140, 70), (130, 88), (138, 88), (128, 106), (148, 82), (140, 82), (148, 70)], CEMPASUCHIL)
    for x in (70, 92, 166, 182):
        l.trazo([(x, 74), (x - 4, 86)], "#7a8ab8", 2.4, suave=False)
    l.forma([(52, 112), (120, 104), (188, 112), (192, 170), (120, 178), (84, 176), (66, 194), (70, 174), (48, 168)], PAPEL)


def codigo_heredado(l: Lienzo) -> None:
    _tormenta(l, "#2a2844")
    # Un cofre antiguo, polvoso, con telarañas.
    l.poligono([(88, 132), (152, 132), (152, 166), (88, 166)], "#8a5a2a")
    l.forma([(88, 134), (92, 120), (120, 114), (148, 120), (152, 134)], "#a8723a")
    for x in (98, 142):
        l.poligono([(x - 3, 118), (x + 3, 118), (x + 3, 166), (x - 3, 166)], "#5a5a6a")
    l.poligono([(114, 136), (126, 136), (126, 148), (114, 148)], CEMPASUCHIL)
    for r in (8, 14, 20):
        l.trazo([(152 - r * math.cos(math.radians(a)), 132 + r * math.sin(math.radians(a))) for a in range(0, 91, 18)], "#b8b8c8", 1)
    for a in range(0, 91, 18):
        l.trazo([(152, 132), (152 - 22 * math.cos(math.radians(a)), 132 + 22 * math.sin(math.radians(a)))], "#b8b8c8", 1, suave=False)
    az = random.Random(1)
    for _ in range(14):
        l.circulo(120 + az.uniform(-30, 30), 124 + az.uniform(-6, 40), 1.2, "#d8ccb8")
    l.fuera()


def despliego_el_viernes(l: Lienzo) -> None:
    _tormenta(l, "#2a2440")
    # Una hoja de calendario con el viernes marcado y un cohete que despega.
    l.poligono([(64, 122), (150, 122), (150, 170), (64, 170)], "#e8dccc")
    l.poligono([(64, 122), (150, 122), (150, 132), (64, 132)], SANDIA)
    for f in range(3):
        for c in range(7):
            x = 69 + c * 11.6
            y = 137 + f * 11
            color = ROSA if c == 4 else "#b8a898"
            l.poligono([(x, y), (x + 8, y), (x + 8, y + 7), (x, y + 7)], color)
    l.circulo(115.4, 151.5, 9, mezcla(ROSA, PAPEL, 0.0))
    l.trazo([(108, 145), (123, 158)], NOCHE, 2, suave=False)
    l.trazo([(123, 145), (108, 158)], NOCHE, 2, suave=False)
    # El cohete.
    l.forma([(172, 116), (180, 132), (180, 156), (164, 156), (164, 132)], CIELO)
    l.circulo(172, 136, 4, PAPEL)
    l.poligono([(164, 146), (156, 160), (164, 156)], SANDIA)
    l.poligono([(180, 146), (188, 160), (180, 156)], SANDIA)
    l.forma([(166, 158), (172, 176), (178, 158)], CEMPASUCHIL)
    l.fuera()


def es_un_cambio_pequeno(l: Lienzo) -> None:
    _tormenta(l, "#2c2a46")
    # Una ficha diminuta empujada, y detrás una fila larga de fichas que empiezan a caer.
    l.trazo([(58, 164), (184, 164)], "#c8b8a8", 2, suave=False)
    l.poligono([(62, 156), (68, 156), (68, 164), (62, 164)], ROSA)
    l.trazo([(54, 158), (60, 160)], ROSA, 1.6)
    for i in range(8):
        x = 78 + i * 13
        alto = 14 + i * 3.4
        giro = max(0, 50 - i * 14)
        base = (x + 4, 164)
        pts = [girar(p, base, giro) for p in ((x, 164 - alto), (x + 8, 164 - alto), (x + 8, 164), (x, 164))]
        l.poligono(pts, mezcla(JACARANDA, CEMPASUCHIL, i / 7))
        l.circulo(*girar((x + 4, 164 - alto * 0.3), base, giro), 1.6, PAPEL)
        l.circulo(*girar((x + 4, 164 - alto * 0.7), base, giro), 1.6, PAPEL)
    l.fuera()


def tienes_cinco_minutos(l: Lienzo) -> None:
    _tormenta(l, "#28304a")
    # Un reloj con una rebanada chica marcada… y vueltas y vueltas de más alrededor.
    pts = []
    for i in range(0, 4 * 360, 10):
        r = 16 + i / 360 * 6
        a = math.radians(i - 90)
        pts.append((120 + r * math.cos(a), 142 + r * 0.92 * math.sin(a)))
    l.trazo(pts, mezcla(SANDIA, PAPEL, 0.4), 2.4)
    l.circulo(120, 142, 15, CIELO)
    l.circulo(120, 142, 12, PAPEL)
    l.poligono([(120, 142)] + [(120 + 12 * math.cos(math.radians(a)), 142 + 12 * math.sin(math.radians(a))) for a in range(-90, -59, 6)], CEMPASUCHIL)
    l.trazo([(120, 142), (120, 132)], NOCHE, 2, suave=False)
    l.trazo([(120, 142), (126, 145)], NOCHE, 2, suave=False)
    l.fuera()


def funciona_no_lo_toques(l: Lienzo) -> None:
    _tormenta(l, "#2a2a44")
    # Una torre de piedras en equilibrio imposible, y una mano que se detiene a tiempo.
    piedras = ((118, 164, 22, 7, 0), (124, 152, 16, 6, 8), (114, 141, 18, 6, -10), (122, 130, 12, 5, 14), (118, 121, 8, 4, -6))
    for i, (x, y, rx, ry, g) in enumerate(piedras):
        l.elipse(x, y, rx, ry, (TURQUESA, JACARANDA, CEMPASUCHIL, ROSA, LIMA)[i], g)
    # La mano abierta, a un lado, con la señal de alto.
    l.circulo(168, 142, 18, SANDIA)
    l.circulo(168, 142, 14, PAPEL)
    l.elipse(168, 146, 6, 5, PIEL[0])
    for dx, h in ((-4.5, 8), (-1.5, 10), (1.5, 10), (4.5, 8)):
        l.trazo([(168 + dx, 143), (168 + dx, 143 - h)], PIEL[0], 2.6)
    l.trazo([(158, 132), (178, 152)], SANDIA, 3.4, suave=False)
    l.fuera()


def vamos_a_migrar(l: Lienzo) -> None:
    _tormenta(l, "#2a2846")
    # Cajas de mudanza amontonadas y una flecha larga hacia una casa nueva.
    for x, y, w, h, c in ((62, 140, 30, 26, "#c8945a"), (90, 146, 26, 20, "#b8844a"), (70, 118, 24, 22, "#d8a46a")):
        l.poligono([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], c)
        l.trazo([(x + w / 2, y), (x + w / 2, y + h * 0.4)], "#8a5a2a", 3, suave=False)
    flecha(l, (122, 150), (156, 150), ROSA, 4.6, 12)
    l.poligono([(160, 140), (178, 126), (196, 140)], SANDIA)
    l.poligono([(164, 140), (192, 140), (192, 166), (164, 166)], "#e8c89a")
    l.poligono([(174, 150), (182, 150), (182, 166), (174, 166)], "#8a5a2a")
    l.fuera()


# ---------------------------------------------------------------- ideas criptográficas

FONDO_CRIPTO = "#16223a"


def funcion_hash(l: Lienzo) -> None:
    _ventana(l, FONDO_CRIPTO)
    # Un texto larguísimo entra al embudo y sale una huella corta.
    for i in range(7):
        y = 34 + i * 8
        l.trazo([(40 + i * 3, y), (120 + (i % 3) * 20, y)], (TURQUESA, JACARANDA, ROSA)[i % 3], 3.4, suave=False)
    l.poligono([(56, 98), (184, 98), (132, 132), (108, 132)], "#4a5a8a")
    l.poligono([(108, 132), (132, 132), (128, 146), (112, 146)], "#3a4a7a")
    l.elipse(120, 98, 64, 6, "#6a7aaa")
    # La huella: unas pocas curvas cerradas.
    for k, r in enumerate((6, 11, 16, 21)):
        l.trazo([(120 + r * math.cos(math.radians(a)), 176 + r * 0.9 * math.sin(math.radians(a))) for a in range(200, 521, 20)],
                CEMPASUCHIL, 2.6)
    l.circulo(120, 176, 2.4, CEMPASUCHIL)
    l.fuera()


def firma_digital(l: Lienzo) -> None:
    _ventana(l, FONDO_CRIPTO)
    # Un mensaje sellado con lacre por una llave privada; una llave pública lo comprueba.
    l.poligono([(72, 64), (168, 64), (168, 150), (72, 150)], PAPEL)
    for i in range(5):
        l.trazo([(84, 80 + i * 11), (150 - (i % 2) * 18, 80 + i * 11)], "#b8a898", 3, suave=False)
    l.circulo(146, 142, 18, SANDIA)
    l.circulo(146, 142, 12, mezcla(SANDIA, NOCHE, 0.2))
    l.poligono([(146, 132), (153, 142), (146, 152), (139, 142)], mezcla(SANDIA, PAPEL, 0.3))
    _llave(l, 62, 172, 0.9, JACARANDA, -35)
    _llave(l, 180, 112, 0.8, TURQUESA, 125)
    l.circulo(176, 160, 13, NOPAL)
    l.trazo([(169, 160), (174, 166), (184, 154)], PAPEL, 3.6, suave=False)
    l.fuera()


def arbol_de_merkle(l: Lienzo) -> None:
    _ventana(l, FONDO_CRIPTO)
    # Las hojas se juntan de dos en dos hasta una sola raíz, arriba.
    hojas = [(57 + i * 18, 156) for i in range(8)]
    nivel = hojas
    colores = (TURQUESA, JACARANDA, CIELO, CEMPASUCHIL)
    capas = [hojas]
    while len(nivel) > 1:
        nuevo = [((a[0] + b[0]) / 2, a[1] - 34) for a, b in zip(nivel[::2], nivel[1::2])]
        capas.append(nuevo)
        nivel = nuevo
    for n in range(len(capas) - 1):
        for i, p in enumerate(capas[n]):
            l.trazo([p, capas[n + 1][i // 2]], "#4a5a8a", 2.4, suave=False)
    for n, capa in enumerate(capas):
        lado = 6 + n * 2.4
        for x, y in capa:
            l.poligono([(x - lado, y - lado * 0.8), (x + lado, y - lado * 0.8), (x + lado, y + lado * 0.8), (x - lado, y + lado * 0.8)], colores[n])
    l.destello(120, 36, 8, PAPEL)
    l.fuera()


def curva_eliptica(l: Lienzo) -> None:
    _ventana(l, FONDO_CRIPTO)
    for x in range(40, 210, 20):
        l.trazo([(x, 26), (x, 196)], "#22304e", 1, suave=False)
    for y in range(30, 200, 20):
        l.trazo([(26, y), (214, y)], "#22304e", 1, suave=False)
    l.trazo([(120, 26), (120, 196)], "#3a4a6e", 1.6, suave=False)
    l.trazo([(26, 110), (214, 110)], "#3a4a6e", 1.6, suave=False)
    # y² = x³ - 2x + 2, escalada.
    arriba, abajo = [], []
    for i in range(0, 200):
        x = -1.75 + i * 0.022
        v = x ** 3 - 2 * x + 2
        if v < 0:
            continue
        y = math.sqrt(v)
        arriba.append((120 + x * 34, 110 - y * 30))
        abajo.append((120 + x * 34, 110 + y * 30))
    l.trazo(abajo[::-1] + arriba, CIELO, 4)
    # Dos puntos en la curva, la recta que los une y el tercero que resulta.
    def punto(x, signo):
        return (120 + x * 34, 110 - signo * math.sqrt(x ** 3 - 2 * x + 2) * 30)
    p, q = punto(-1.2, 1), punto(0.6, 1)
    m = (q[1] - p[1]) / (q[0] - p[0])
    l.trazo([(30, p[1] + m * (30 - p[0])), (210, p[1] + m * (210 - p[0]))], "#6a7aaa", 2, suave=False)
    xr = ((m * -30 / 34) ** 2) - (-1.2) - 0.6
    r1 = punto(xr, 1)
    r = punto(xr, -1)
    l.trazo([r1, r], CEMPASUCHIL, 1.6, suave=False)
    for c, (x, y) in ((ROSA, p), (ROSA, q), (CEMPASUCHIL, r)):
        l.circulo(x, y, 7, c)
        l.circulo(x, y, 3, PAPEL)
    l.fuera()


def conocimiento_cero(l: Lienzo) -> None:
    _ventana(l, "#6a4a30")
    # La cueva vista desde arriba: un pasillo en anillo con una puerta secreta al fondo y una sola entrada abajo.
    l.circulo(120, 98, 56, "#1a120c")
    l.circulo(120, 98, 28, "#8a6440")
    l.circulo(112, 90, 10, "#9a7450")
    rect(l, 108, 140, 132, 200, "#1a120c")
    rect(l, 110, 36, 130, 52, CEMPASUCHIL)
    rect(l, 116, 40, 124, 48, mezcla(CEMPASUCHIL, NOCHE, 0.3))
    l.circulo(127, 44, 1.6, NOCHE)
    # Quien conoce el secreto camina por la izquierda y sale por la derecha, como le pidieron.
    l.trazo([(120 - 42 * math.cos(math.radians(a)), 98 - 42 * math.sin(math.radians(a))) for a in range(-40, 181, 10)],
            mezcla(JACARANDA, "#1a120c", 0.35), 3)
    flecha(l, (162 - 1, 98 + 4), (150, 128), JACARANDA, 3, 9)
    l.circulo(88, 72, 8, PIEL[1])
    l.circulo(88, 72, 5, JACARANDA)
    # Quien comprueba espera afuera y solo ve de qué lado sale.
    l.forma([(66, 196), (70, 178), (98, 178), (102, 196)], TURQUESA)
    l.circulo(84, 164, 11, PIEL[0])
    l.forma([(73, 162), (76, 153), (88, 151), (95, 160), (88, 157)], "#5a3a1a")
    l.elipse(90, 165, 2.4, 1.8, NOCHE)
    l.circulo(160, 168, 13, NOPAL)
    l.trazo([(153, 168), (158, 174), (168, 162)], PAPEL, 3.4, suave=False)
    l.fuera()


def multifirma(l: Lienzo) -> None:
    _ventana(l, "#2a2238")
    # Una puerta pesada con tres cerraduras y tres llaves distintas.
    rect(l, 52, 36, 144, 190, "#6a4428")
    rect(l, 58, 42, 138, 190, "#8a5a34")
    for x in (76, 120):
        for y in (60, 110, 160):
            rect(l, x - 12, y - 16, x + 12, y + 16, "#7a4e2c")
    for y, c in ((70, CEMPASUCHIL), (110, TURQUESA), (150, ROSA)):
        l.circulo(128, y, 10, c)
        l.circulo(128, y - 2, 3.4, NOCHE)
        l.poligono([(126.2, y - 1), (129.8, y - 1), (129, y + 6), (127, y + 6)], NOCHE)
    _llave(l, 186, 70, 0.85, CEMPASUCHIL, 180)
    _llave(l, 190, 110, 0.85, TURQUESA, 180)
    _llave(l, 186, 150, 0.85, ROSA, 180)
    l.fuera()


def llave_publica(l: Lienzo) -> None:
    _ventana(l, "#1a2a3a")
    rect(l, 20, 162, 220, 210, "#2a3a4a")
    # Un candado abierto viaja hacia otra persona; la llave se queda guardada en casa.
    _persona(l, 50, 112, PIEL[2], TURQUESA, "#1a1010", k=0.9, mira=1)
    _persona(l, 190, 112, PIEL[3], ROSA, "#c8882a", k=0.9, mira=-1)
    l.trazo([(76, 92), (96, 70), (144, 70), (164, 92)], mezcla(CEMPASUCHIL, "#1a2a3a", 0.5), 2.4)
    flecha(l, (144, 70), (166, 94), mezcla(CEMPASUCHIL, "#1a2a3a", 0.5), 2.4, 8)
    _candado(l, 120, 80, 1.0, CEMPASUCHIL, abierto=True)
    # La caja fuerte con la llave, junto a la primera persona.
    rect(l, 70, 146, 104, 178, "#5a6a7a")
    rect(l, 74, 150, 100, 174, "#3a4a5a")
    _llave(l, 80, 162, 0.42, JACARANDA)
    l.fuera()


# ---------------------------------------------------------------- consenso

def _nodo(l: Lienzo, x, y, r, color, aro=None):
    l.circulo(x, y, r + 3, aro or mezcla(color, NOCHE, 0.4))
    l.circulo(x, y, r, color)
    l.circulo(x - r * 0.3, y - r * 0.3, r * 0.28, mezcla(color, PAPEL, 0.5))


def _bloque(l: Lienzo, x, y, lado, color):
    l.poligono([(x - lado, y - lado * 0.6), (x, y - lado), (x + lado, y - lado * 0.6), (x, y - lado * 0.2)], mezcla(color, PAPEL, 0.3))
    l.poligono([(x - lado, y - lado * 0.6), (x, y - lado * 0.2), (x, y + lado * 0.6), (x - lado, y + lado * 0.2)], color)
    l.poligono([(x + lado, y - lado * 0.6), (x, y - lado * 0.2), (x, y + lado * 0.6), (x + lado, y + lado * 0.2)], mezcla(color, NOCHE, 0.25))


def prueba_de_trabajo(l: Lienzo) -> None:
    _ventana(l, "#1e1a36")
    # Tres nodos arman su rompecabezas; el primero que lo termina propone el bloque.
    colores = (CEMPASUCHIL, ROSA, TURQUESA, LIMA)
    for (x, y), listas in (((72, 126), 2), ((120, 158), 4), ((168, 126), 1)):
        for k in range(4):
            dx, dy = (k % 2) * 22 - 11, (k // 2) * 22 - 11
            c = colores[k] if k < listas else "#34305a"
            l.poligono([(x + dx - 10, y + dy - 10), (x + dx + 10, y + dy - 10), (x + dx + 10, y + dy + 10), (x + dx - 10, y + dy + 10)], c)
            if k < listas:
                if k % 2 == 0:
                    l.circulo(x + dx + 10, y + dy, 4, c)
                else:
                    l.circulo(x + dx, y + dy + 10, 4, c) if k == 1 else None
    _bloque(l, 120, 70, 22, CEMPASUCHIL)
    flecha(l, (120, 130), (120, 100), CEMPASUCHIL, 3.4, 10)
    l.destello(150, 52, 6, PAPEL)
    l.fuera()


def prueba_de_participacion(l: Lienzo) -> None:
    _ventana(l, "#1e2a36")
    # Nodos que dejan su prenda en una urna antes de votar por el bloque.
    l.poligono([(92, 126), (148, 126), (142, 180), (98, 180)], "#c8d8e8")
    l.poligono([(96, 140), (144, 140), (141, 178), (99, 178)], mezcla(CEMPASUCHIL, "#c8d8e8", 0.3))
    for x, y in ((106, 160), (120, 168), (134, 158), (114, 150), (128, 146)):
        _moneda(l, x, y, 7)
    l.poligono([(100, 126), (140, 126), (136, 120), (104, 120)], "#8a9aaa")
    for (x, y), c in zip(((50, 96), (82, 60), (158, 60), (190, 96)), (TURQUESA, ROSA, JACARANDA, LIMA)):
        _nodo(l, x, y, 12, c)
        flecha(l, (x + (10 if x < 120 else -10), y + 12), (120 + (x - 120) * 0.2, 116), mezcla(c, "#1e2a36", 0.4), 2.2, 7)
    _bloque(l, 120, 46, 16, CEMPASUCHIL)
    l.fuera()


def consenso_por_validadores(l: Lienzo) -> None:
    _ventana(l, "#1a2440")
    # Cada nodo consulta su lista de validadores de confianza hasta que todos coinciden.
    nodos = ((64, 72), (176, 72), (64, 152), (176, 152))
    for (x, y), c in zip(nodos, (TURQUESA, ROSA, JACARANDA, LIMA)):
        l.trazo([(x, y), (120, 112)], "#3a4a7a", 2.4, suave=False)
    for (x, y), c in zip(nodos, (TURQUESA, ROSA, JACARANDA, LIMA)):
        _nodo(l, x, y, 12, c)
        lx = x + (16 if x < 120 else -36)
        l.poligono([(lx, y - 16), (lx + 20, y - 16), (lx + 20, y + 10), (lx, y + 10)], PAPEL)
        for k in range(3):
            l.trazo([(lx + 4, y - 10 + k * 7), (lx + 7, y - 7 + k * 7), (lx + 12, y - 13 + k * 7)], NOPAL, 1.8, suave=False)
    l.circulo(120, 112, 18, CEMPASUCHIL)
    l.trazo([(110, 112), (117, 120), (131, 104)], NOCHE, 4, suave=False)
    l.fuera()


def tolerancia_bizantina(l: Lienzo) -> None:
    _ventana(l, "#2a2238")
    # Una ciudad amurallada al centro y generales alrededor que se mandan mensajes; algunos mienten.
    rect(l, 20, 150, 220, 210, "#3a3020")
    for x in range(96, 145, 12):
        rect(l, x, 92, x + 8, 100, "#a8906a")
    rect(l, 94, 100, 146, 140, "#a8906a")
    l.poligono([(112, 140), (128, 140), (128, 124), (120, 118), (112, 124)], "#3a2a1a")
    rect(l, 114, 72, 126, 100, "#b8a07a")
    l.poligono([(110, 72), (130, 72), (120, 58)], SANDIA)
    tiendas = ((62, 106), (84, 58), (156, 58), (178, 106), (156, 164), (84, 164))
    mentirosos = {2, 4}
    for i, (x, y) in enumerate(tiendas):
        c = "#7a6a8a" if i in mentirosos else (TURQUESA, CEMPASUCHIL, LIMA, ROSA, JACARANDA, CIELO)[i]
        l.poligono([(x - 12, y + 8), (x, y - 10), (x + 12, y + 8)], c)
        l.poligono([(x - 2, y + 8), (x, y - 2), (x + 2, y + 8)], NOCHE)
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 0)):
        (x0, y0), (x1, y1) = tiendas[a], tiendas[b]
        c = "#7a6a8a" if a in mentirosos else PAPEL
        cx0, cy0 = (x0 + x1) / 2, (y0 + y1) / 2
        hacia = ((cx0 - 120) * 0.25, (cy0 - 110) * 0.25)
        l.trazo([(x0, y0), (cx0 + hacia[0], cy0 + hacia[1]), (x1, y1)], c, 1.6)
        mx, my = cx0 + hacia[0] * 0.8, cy0 + hacia[1] * 0.8
        l.poligono([(mx - 5, my - 3.5), (mx + 5, my - 3.5), (mx + 5, my + 3.5), (mx - 5, my + 3.5)], c)
    l.fuera()


def prueba_de_autoridad(l: Lienzo) -> None:
    _ventana(l, "#1e2236")
    # Unos pocos nodos con nombre visible, en fila, firman por turnos.
    for i, (x, c) in enumerate(((62, TURQUESA), (120, CEMPASUCHIL), (178, ROSA))):
        rect(l, x - 24, 96, x + 24, 160, "#2e3456")
        l.circulo(x, 116, 12, c)
        l.circulo(x, 112, 5, mezcla(c, PAPEL, 0.5))
        l.forma([(x - 12, 132), (x, 124), (x + 12, 132), (x + 10, 140), (x - 10, 140)], c)
        # La placa con el nombre: una tira de color, sin letras.
        rect(l, x - 18, 146, x + 18, 154, PAPEL)
        rect(l, x - 14, 149, x + 8, 151, c)
        if i == 1:
            l.destello(x + 22, 92, 7, CEMPASUCHIL)
    # Turno: la pluma sobre el nodo del centro y la flecha que pasa al siguiente.
    l.trazo([(128, 70), (110, 88)], PAPEL, 4, suave=False)
    l.poligono([(110, 88), (106, 92), (112, 90)], NOCHE)
    l.trazo([(104, 92), (92, 96), (82, 92)], CEMPASUCHIL, 2.4)
    flecha(l, (140, 176), (168, 176), mezcla(CEMPASUCHIL, "#1e2236", 0.3), 3, 9)
    flecha(l, (76, 176), (104, 176), mezcla(CEMPASUCHIL, "#1e2236", 0.3), 3, 9)
    l.fuera()


def grafo_aciclico_dirigido(l: Lienzo) -> None:
    _ventana(l, "#16243a")
    # Una red de puntos con flechas que solo avanzan hacia la derecha, nunca regresan.
    columnas = ((44, (90, 130)), (80, (64, 110, 152)), (120, (50, 92, 134, 170)), (160, (72, 118, 158)), (196, (100, 136)))
    pts = [[(x, y) for y in ys] for x, ys in columnas]
    az = random.Random(4)
    for c in range(len(pts) - 1):
        for a in pts[c]:
            destinos = sorted(pts[c + 1], key=lambda b: abs(b[1] - a[1]))[:2]
            for b in destinos:
                flecha(l, (a[0] + 7, a[1]), (b[0] - 8, b[1]), "#4a6a9a", 1.8, 6)
    for c, col in enumerate(pts):
        for p in col:
            _nodo(l, p[0], p[1], 6, (TURQUESA, CIELO, JACARANDA, ROSA, CEMPASUCHIL)[c], aro="#26345a")
    l.fuera()


# ---------------------------------------------------------------- expresiones en neón

def _pared(l: Lienzo, fondo="#2a1a24") -> None:
    _ventana(l, fondo)
    for f in range(12):
        y = 24 + f * 15
        desfase = 0 if f % 2 else 16
        for c in range(-1, 8):
            x = 20 + c * 32 + desfase
            l.poligono([(x + 1, y + 1), (x + 31, y + 1), (x + 31, y + 14), (x + 1, y + 14)], mezcla(fondo, "#6a3a3a", 0.28))


def _neon(l: Lienzo, pts, color, ancho=4.0, suave=True):
    l.trazo(pts, mezcla(color, "#2a1a24", 0.72), ancho * 4.4, suave)
    l.trazo(pts, mezcla(color, "#2a1a24", 0.45), ancho * 2.2, suave)
    l.trazo(pts, mezcla(color, PAPEL, 0.55), ancho, suave)


def _circulo_neon(l, x, y, r, color, ancho=4.0, desde=0, hasta=360):
    _neon(l, [(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))) for a in range(desde, hasta + 1, 12)], color, ancho)


def hodl(l: Lienzo) -> None:
    _pared(l)
    # Dos manos que aprietan una moneda y no la sueltan.
    _circulo_neon(l, 120, 104, 26, CEMPASUCHIL)
    _neon(l, [(120, 92), (131, 104), (120, 116), (109, 104), (120, 92)], CEMPASUCHIL, 3, suave=False)
    for lado in (-1, 1):
        x = 120 + lado * 30
        _neon(l, [(x + lado * 30, 150), (x + lado * 8, 132), (x, 120), (x - lado * 2, 104), (x, 86)], ROSA, 4.4)
        for k in range(3):
            _neon(l, [(x + lado * 2, 94 + k * 10), (x - lado * 10, 92 + k * 10)], ROSA, 3.4)
    l.fuera()


def gm(l: Lienzo) -> None:
    _pared(l)
    # Un sol que sale y una taza humeante: buenos días.
    _circulo_neon(l, 120, 128, 40, CEMPASUCHIL, 4.4, 180, 360)
    _neon(l, [(70, 128), (170, 128)], CEMPASUCHIL, 4, suave=False)
    for a in range(200, 341, 28):
        p0 = (120 + 50 * math.cos(math.radians(a)), 128 + 50 * math.sin(math.radians(a)))
        p1 = (120 + 64 * math.cos(math.radians(a)), 128 + 64 * math.sin(math.radians(a)))
        _neon(l, [p0, p1], MANDARINA, 3.4, suave=False)
    _neon(l, [(100, 146), (104, 172), (136, 172), (140, 146), (100, 146)], TURQUESA, 3.6, suave=False)
    _neon(l, [(140, 152), (150, 154), (148, 164), (138, 166)], TURQUESA, 3.4)
    l.fuera()


def wagmi(l: Lienzo) -> None:
    _pared(l)
    # Muchas personas tomadas de la mano: vamos a lograrlo todos.
    xs = (66, 102, 138, 174)
    colores = (ROSA, CEMPASUCHIL, TURQUESA, LIMA)
    for x, c in zip(xs, colores):
        _circulo_neon(l, x, 92, 10, c, 3.4)
        _neon(l, [(x, 104), (x, 138)], c, 3.4, suave=False)
        _neon(l, [(x, 138), (x - 9, 160)], c, 3.4, suave=False)
        _neon(l, [(x, 138), (x + 9, 160)], c, 3.4, suave=False)
    for a, b, c in zip(xs, xs[1:], colores):
        _neon(l, [(a, 112), ((a + b) / 2, 98), (b, 112)], c, 3.4)
    l.fuera()


def sin_tus_llaves(l: Lienzo) -> None:
    _pared(l)
    # Una llave y una moneda unidas: sin la llave, la moneda no es tuya.
    _circulo_neon(l, 150, 110, 30, CEMPASUCHIL, 4.4)
    _neon(l, [(150, 96), (162, 110), (150, 124), (138, 110), (150, 96)], CEMPASUCHIL, 3.4, suave=False)
    _circulo_neon(l, 64, 110, 14, TURQUESA, 4.4)
    _neon(l, [(78, 110), (120, 110)], TURQUESA, 4.4, suave=False)
    _neon(l, [(104, 110), (104, 124)], TURQUESA, 3.6, suave=False)
    _neon(l, [(114, 110), (114, 120)], TURQUESA, 3.6, suave=False)
    l.fuera()


def wen(l: Lienzo) -> None:
    _pared(l)
    # Un reloj de arena y un signo de interrogación enorme: ¿cuándo?
    _neon(l, [(64, 66), (108, 66), (90, 110), (108, 154), (64, 154), (82, 110), (64, 66)], CIELO, 4, suave=False)
    _neon(l, [(76, 146), (96, 146)], CEMPASUCHIL, 3.4, suave=False)
    _neon(l, [(134, 84), (146, 64), (170, 62), (182, 80), (174, 100), (156, 112), (156, 130)], ROSA, 5)
    _circulo_neon(l, 156, 152, 3, ROSA, 5)
    l.fuera()


def pocos_entienden(l: Lienzo) -> None:
    _pared(l, "#22161e")
    # Una sola figura encendida entre muchas apagadas.
    for f, y in enumerate((70, 112, 154)):
        for c in range(5):
            x = 52 + c * 34
            if f == 1 and c == 2:
                continue
            l.circulo(x, y - 8, 7, "#3a2a34")
            l.forma([(x - 10, y + 16), (x - 8, y + 2), (x + 8, y + 2), (x + 10, y + 16)], "#3a2a34")
    _circulo_neon(l, 120, 98, 9, CEMPASUCHIL, 3.6)
    _neon(l, [(106, 132), (110, 114), (130, 114), (134, 132)], CEMPASUCHIL, 3.6)
    for a in range(0, 360, 45):
        p0 = (120 + 30 * math.cos(math.radians(a)), 112 + 30 * math.sin(math.radians(a)))
        p1 = (120 + 36 * math.cos(math.radians(a)), 112 + 36 * math.sin(math.radians(a)))
        _neon(l, [p0, p1], CEMPASUCHIL, 2.4, suave=False)
    l.fuera()


def a_la_luna(l: Lienzo) -> None:
    _pared(l)
    # Un cohete que sube hacia la luna.
    fuera_ = [(160 + 26 * math.cos(math.radians(a)), 74 + 26 * math.sin(math.radians(a))) for a in range(70, 291, 10)]
    dentro = [(184 + 28.7 * math.cos(math.radians(a)), 74 + 28.7 * math.sin(math.radians(a))) for a in range(238, 121, -9)]
    _neon(l, fuera_ + dentro + [fuera_[0]], CEMPASUCHIL, 4.4)
    g = 40
    c = (98, 132)
    cuerpo = [(98, 96), (110, 116), (110, 150), (86, 150), (86, 116), (98, 96)]
    _neon(l, [girar(p, c, g) for p in cuerpo], CIELO, 4, suave=False)
    _circulo_neon(l, *girar((98, 122), c, g), 5, CIELO, 3)
    for aleta in (((86, 136), (76, 154), (86, 150)), ((110, 136), (120, 154), (110, 150))):
        _neon(l, [girar(p, c, g) for p in aleta], ROSA, 3.4, suave=False)
    _neon(l, [girar(p, c, g) for p in ((90, 156), (98, 176), (106, 156))], MANDARINA, 3.4, suave=False)
    for x, y in ((60, 60), (200, 130), (134, 50)):
        l.destello(x, y, 4, PAPEL)
    l.fuera()


# ---------------------------------------------------------------- pesadillas

FONDO_PESADILLA = "#2a2040"


def perder_la_frase_de_recuperacion(l: Lienzo) -> None:
    _ventana(l, "#3a2a3a")
    rect(l, 20, 168, 220, 210, "#5a3a2a")
    # Una cómoda con todos los cajones abiertos y papeles por el piso.
    rect(l, 120, 70, 200, 170, "#8a5a34")
    for k, y in enumerate((80, 110, 140)):
        rect(l, 128 - k * 6, y, 192 + k * 2, y + 22, "#a8723e")
        rect(l, 150 - k * 6, y + 9, 168 - k * 6, y + 13, "#5a3a1a")
    _persona(l, 78, 110, PIEL[0], JACARANDA, "#3a2a1a", k=1.0, mira=1)
    l.trazo([(96, 140), (116, 120), (128, 100)], JACARANDA, 7)
    for x, y in ((92, 52), (104, 40)):
        l.trazo([(x, y), (x + 4, y - 6)], CEMPASUCHIL, 2.4, suave=False)
    az = random.Random(7)
    for _ in range(7):
        x, y = az.uniform(40, 200), az.uniform(172, 196)
        g = az.uniform(-30, 30)
        l.poligono([girar(p, (x, y), g) for p in ((x - 9, y - 6), (x + 9, y - 6), (x + 9, y + 6), (x - 9, y + 6))], PAPEL)
    l.fuera()


def enviar_a_la_direccion_equivocada(l: Lienzo) -> None:
    _ventana(l, "#2a3450")
    rect(l, 20, 168, 220, 210, "#3a5a3a")
    # Dos buzones: el paquete vuela directo al que no es.
    for x, c, bien in ((66, NOPAL, True), (170, SANDIA, False)):
        rect(l, x - 3, 132, x + 3, 170, "#5a5a6a")
        l.forma([(x - 20, 136), (x - 20, 110), (x - 14, 100), (x + 14, 100), (x + 20, 110), (x + 20, 136)], c)
        rect(l, x - 12, 114, x + 12, 120, NOCHE)
    l.trazo([(186, 110), (186, 90)], "#5a5a6a", 2, suave=False)
    l.poligono([(186, 90), (200, 94), (186, 98)], CEMPASUCHIL)
    l.trazo([(66, 90), (60, 74), (80, 70)], mezcla(NOPAL, "#2a3450", 0.4), 2)
    # El paquete en el aire con líneas de velocidad.
    l.poligono([(118, 62), (146, 58), (150, 82), (122, 86)], "#c8945a")
    l.trazo([(132, 60), (136, 84)], "#8a5a2a", 3, suave=False)
    for k in range(3):
        l.trazo([(98 - k * 6, 66 + k * 8), (112 - k * 2, 66 + k * 8)], PAPEL, 2, suave=False)
    l.trazo([(148, 84), (162, 98)], mezcla(PAPEL, "#2a3450", 0.4), 2, suave=False)
    l.fuera()


def olvidar_la_etiqueta_de_destino(l: Lienzo) -> None:
    _ventana(l, "#2a2a44")
    # Un edificio con muchas puertas iguales y un paquete sin etiqueta frente a él.
    rect(l, 40, 40, 200, 170, "#7a6a8a")
    for f in range(3):
        for c in range(5):
            x = 52 + c * 30
            y = 50 + f * 38
            rect(l, x, y, x + 18, y + 30, "#4a3a5a")
            l.circulo(x + 14, y + 16, 1.6, CEMPASUCHIL)
    rect(l, 20, 170, 220, 210, "#3a3448")
    l.poligono([(100, 150), (140, 150), (140, 186), (100, 186)], "#c8945a")
    l.poligono([(100, 150), (140, 150), (132, 142), (108, 142)], "#d8a46a")
    rect(l, 114, 160, 126, 172, mezcla("#c8945a", PAPEL, 0.5))
    l.trazo([(150, 136), (156, 128), (162, 132), (160, 140), (156, 144), (156, 148)], PAPEL, 3)
    l.circulo(156, 155, 2, PAPEL)
    l.fuera()


def firmar_en_un_sitio_falso(l: Lienzo) -> None:
    _ventana(l, "#2a2238")
    rect(l, 20, 170, 220, 210, "#3a2a2a")
    # Dos puertas idénticas; detrás de una se asoma una máscara.
    for x in (68, 150):
        rect(l, x - 26, 64, x + 26, 172, "#8a5a34")
        rect(l, x - 20, 70, x + 20, 172, "#a8723e")
        l.circulo(x + 13, 124, 3, CEMPASUCHIL)
        l.poligono([(x - 14, 76), (x + 14, 76), (x + 14, 112), (x - 14, 112)], "#c88a50")
    # La máscara que se asoma por la orilla de la segunda puerta.
    l.forma([(176, 90), (196, 84), (204, 100), (198, 120), (184, 126), (176, 112)], PAPEL)
    l.elipse(188, 100, 5, 3, NOCHE, -10)
    l.trazo([(182, 114), (190, 118), (198, 112)], NOCHE, 2)
    l.trazo([(176, 92), (168, 86)], SANDIA, 2, suave=False)
    l.fuera()


def comision_mas_cara_que_el_envio(l: Lienzo) -> None:
    _ventana(l, "#26304a")
    rect(l, 20, 160, 220, 210, "#3a3a46")
    for x in range(30, 220, 28):
        rect(l, x, 182, x + 14, 186, "#c8c8a0")
    # Un camión enorme que lleva una monedita diminuta.
    rect(l, 36, 84, 150, 156, "#d8d0c4")
    rect(l, 150, 104, 188, 156, SANDIA)
    rect(l, 157, 112, 181, 130, "#9ad0ff")
    for x in (64, 116, 168):
        l.circulo(x, 160, 14, "#2a2a30")
        l.circulo(x, 160, 6, "#8a8a98")
    rect(l, 36, 140, 150, 148, "#b8b0a4")
    _moneda(l, 96, 132, 5)
    l.destello(108, 118, 4, CEMPASUCHIL)
    l.fuera()


def llave_en_una_captura(l: Lienzo) -> None:
    _ventana(l, "#2a2440")
    # Un teléfono con su galería de fotos: entre las fotos de siempre, una llave.
    rect(l, 74, 30, 166, 192, "#2a2a34")
    rect(l, 80, 40, 160, 182, "#14121e")
    fotos = (("cielo", CIELO), ("flor", ROSA), ("gato", CEMPASUCHIL), ("comida", MANDARINA), ("llave", None), ("mar", TURQUESA),
             ("bosque", NOPAL), ("fiesta", JACARANDA), ("luna", "#3a3a6a"))
    for i, (_, c) in enumerate(fotos):
        x = 84 + (i % 3) * 25.4
        y = 46 + (i // 3) * 30
        if c is None:
            rect(l, x - 2, y - 2, x + 24, y + 28, SANDIA)
            rect(l, x, y, x + 22, y + 26, PAPEL)
            l.circulo(x + 6, y + 13, 4.4, CEMPASUCHIL)
            l.circulo(x + 6, y + 13, 1.8, PAPEL)
            l.trazo([(x + 10, y + 13), (x + 19, y + 13)], CEMPASUCHIL, 2.4, suave=False)
            l.trazo([(x + 16, y + 13), (x + 16, y + 17)], CEMPASUCHIL, 2, suave=False)
        else:
            rect(l, x, y, x + 22, y + 26, c)
            l.circulo(x + 15, y + 8, 3.4, mezcla(c, PAPEL, 0.5))
            l.poligono([(x, y + 26), (x + 8, y + 15), (x + 14, y + 21), (x + 22, y + 13), (x + 22, y + 26)], mezcla(c, NOCHE, 0.3))
    rect(l, 80, 140, 160, 182, "#14121e")
    l.circulo(120, 162, 7, "#3a3a4a")
    for x, y in ((56, 70), (186, 86)):
        l.trazo([(x, y), (x, y + 14)], SANDIA, 4, suave=False)
        l.circulo(x, y + 22, 2.6, SANDIA)
    l.fuera()


AVISO_EXPRESION = ("Expresión de la cultura cripto contada con un símbolo propio, sin letras ni logotipos. Revisar con "
                   "abogado que la frase del catálogo no sea marca registrada en algún país.")

registrar("frase-mas-temida", ["codigo-heredado", "despliego-el-viernes", "es-un-cambio-pequeno", "tienes-cinco-minutos",
                               "funciona-no-lo-toques", "vamos-a-migrar"], {
    "codigo-heredado": (JACARANDA, "«Código heredado»", "A speech bubble under a storm cloud holding a dusty old chest covered in cobwebs.", codigo_heredado),
    "despliego-el-viernes": (SANDIA, "«Despliego el viernes»", "A speech bubble under a storm cloud holding a calendar with the fifth day crossed out and a rocket taking off.", despliego_el_viernes),
    "es-un-cambio-pequeno": (CEMPASUCHIL, "«Es un cambio pequeño»", "A speech bubble under a storm cloud where a tiny domino starts a row of ever bigger dominoes falling.", es_un_cambio_pequeno),
    "tienes-cinco-minutos": (CIELO, "«¿Tienes cinco minutos?»", "A speech bubble under a storm cloud holding a clock with a thin slice marked, wrapped in many extra spiraling laps.", tienes_cinco_minutos),
    "funciona-no-lo-toques": (TURQUESA, "«Funciona, no lo toques»", "A speech bubble under a storm cloud holding a wobbly stack of balanced stones and a do-not-touch hand sign.", funciona_no_lo_toques),
    "vamos-a-migrar": (ROSA, "«Vamos a migrar»", "A speech bubble under a storm cloud holding a pile of moving boxes and an arrow toward a new house.", vamos_a_migrar),
})

registrar("idea-criptografica-mas-elegante", ["funcion-hash", "firma-digital", "arbol-de-merkle", "curva-eliptica",
                                              "conocimiento-cero", "multifirma", "llave-publica"], {
    "funcion-hash": (TURQUESA, "La función hash", "Long colored lines of text pour into a funnel and come out as a small golden fingerprint.", funcion_hash),
    "firma-digital": (SANDIA, "La firma digital", "A message sealed with red wax by one key and checked with a green check mark by another.", firma_digital),
    "arbol-de-merkle": (CIELO, "El árbol de Merkle", "Eight small boxes at the bottom join two by two, level after level, into one shining root box at the top.", arbol_de_merkle),
    "curva-eliptica": (JACARANDA, "La curva elíptica", "A smooth curve on a grid where a line through two pink points finds a third golden point.", curva_eliptica),
    "conocimiento-cero": (CEMPASUCHIL, "La prueba de conocimiento cero", "A ring-shaped cave with a secret door at the back; one person comes out on the side the watcher asked for.", conocimiento_cero),
    "multifirma": (MANDARINA, "La multifirma", "A heavy wooden door with three colored locks and three matching keys.", multifirma),
    "llave-publica": (NOPAL, "La criptografía de llave pública", "An open padlock travels to another person while its key stays in a safe at home.", llave_publica),
})

registrar("mejor-mecanismo-de-consenso", ["prueba-de-trabajo", "prueba-de-participacion", "consenso-por-validadores",
                                          "tolerancia-bizantina", "prueba-de-autoridad", "grafo-aciclico-dirigido"], {
    "prueba-de-trabajo": (CEMPASUCHIL, "La prueba de trabajo", "Four groups of puzzle pieces; the first one to finish proposes a golden block.", prueba_de_trabajo),
    "prueba-de-participacion": (LIMA, "La prueba de participación", "Four nodes drop coins into a glass urn under a golden block.", prueba_de_participacion),
    "consenso-por-validadores": (TURQUESA, "El consenso por listas de validadores", "Four nodes, each holding a checked list, all agreeing on one golden check mark in the center.", consenso_por_validadores),
    "tolerancia-bizantina": (JACARANDA, "La tolerancia a fallas bizantinas", "Colored tents around a walled city send each other messages; two gray ones lie, and the rest still agree.", tolerancia_bizantina),
    "prueba-de-autoridad": (ROSA, "La prueba de autoridad", "Three figures with name plates stand in a row and sign in turns, one pen passing to the next.", prueba_de_autoridad),
    "grafo-aciclico-dirigido": (CIELO, "El grafo acíclico dirigido", "A net of dots joined by arrows that always move forward and never turn back.", grafo_aciclico_dirigido),
})

registrar("expresion-cripto-mas-iconica", ["hodl", "gm", "wagmi", "sin-tus-llaves", "wen", "pocos-entienden", "a-la-luna"], {
    "hodl": (CEMPASUCHIL, "HODL", "A neon sign on a brick wall of two hands tightly gripping a coin.", hodl, AVISO_EXPRESION),
    "gm": (MANDARINA, "gm", "A neon sign on a brick wall of a rising sun and a steaming cup.", gm, AVISO_EXPRESION),
    "wagmi": (LIMA, "WAGMI", "A neon sign on a brick wall of five people holding hands.", wagmi, AVISO_EXPRESION),
    "sin-tus-llaves": (TURQUESA, "«Sin tus llaves no son tus monedas»", "A neon sign on a brick wall of a key joined to a coin.", sin_tus_llaves),
    "wen": (CIELO, "«wen»", "A neon sign on a brick wall of an hourglass beside a huge question mark.", wen),
    "pocos-entienden": (JACARANDA, "«Pocos entienden»", "A single glowing neon figure among many dark, unlit figures on a brick wall.", pocos_entienden),
    "a-la-luna": (ROSA, "«A la luna»", "A neon sign on a brick wall of a rocket flying toward the moon.", a_la_luna),
})

registrar("peor-pesadilla-cripto", ["perder-la-frase-de-recuperacion", "enviar-a-la-direccion-equivocada",
                                    "olvidar-la-etiqueta-de-destino", "firmar-en-un-sitio-falso",
                                    "comision-mas-cara-que-el-envio", "llave-en-una-captura"], {
    "perder-la-frase-de-recuperacion": (JACARANDA, "Perder la frase de recuperación", "A person searching a chest of drawers pulled wide open, with loose papers all over the floor.", perder_la_frase_de_recuperacion),
    "enviar-a-la-direccion-equivocada": (SANDIA, "Enviar a la dirección equivocada", "A parcel flying past a green mailbox straight toward the wrong red one.", enviar_a_la_direccion_equivocada),
    "olvidar-la-etiqueta-de-destino": (CEMPASUCHIL, "Olvidar la etiqueta de destino", "A parcel with a blank label in front of a building with many identical doors.", olvidar_la_etiqueta_de_destino),
    "firmar-en-un-sitio-falso": (ROSA, "Firmar en un sitio falso", "Two identical doors; a mask peeks out from behind the second one.", firmar_en_un_sitio_falso),
    "comision-mas-cara-que-el-envio": (MANDARINA, "Pagar más de comisión que lo enviado", "A huge truck carrying a single tiny coin.", comision_mas_cara_que_el_envio),
    "llave-en-una-captura": (TURQUESA, "Guardar la llave en una captura", "A phone gallery of everyday photos where one picture, outlined in red, shows a key.", llave_en_una_captura),
})
