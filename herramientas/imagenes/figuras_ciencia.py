"""Las ideas de fondo: maquina-mas-legendaria, algoritmo-mas-bello y estructura-de-datos-favorita.

Las máquinas van como grabados: papel viejo, tinta oscura, sombreado de rayitas y un toque de color. Los
algoritmos y las estructuras se cuentan con barras, cajas, puntos y flechas, sin números ni letras escritas.
"""

from __future__ import annotations

import math
import random

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, TURQUESA,
    Lienzo, girar,
)
from registro import registrar
from figuras_cielo import mezcla

CX, CY = 120.0, 110.0
PERGAMINO = "#f2e2c0"
TINTA = "#3a2818"
LATON = "#c8963a"


def _ventana(l: Lienzo, color: str) -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)


def rect(l: Lienzo, x0, y0, x1, y1, color) -> None:
    l.poligono([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], color)


def marco(l: Lienzo, x0, y0, x1, y1, color, grosor=3.0) -> None:
    l.trazo([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], color, grosor, suave=False)


def flecha(l: Lienzo, a, b, color, ancho=4.0, punta=9.0) -> None:
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    fin = (b[0] - math.cos(ang) * punta * 0.6, b[1] - math.sin(ang) * punta * 0.6)
    l.trazo([a, fin], color, ancho, suave=False)
    l.poligono([b, (b[0] - punta * math.cos(ang - 0.5), b[1] - punta * math.sin(ang - 0.5)),
                (b[0] - punta * math.cos(ang + 0.5), b[1] - punta * math.sin(ang + 0.5))], color)


# ---------------------------------------------------------------- grabados

def _grabado(l: Lienzo) -> None:
    """Fondo de papel viejo con un rayado muy suave de grabado."""
    _ventana(l, PERGAMINO)
    for i in range(-10, 26):
        y = 20 + i * 8
        l.trazo([(20, y), (220, y + 40)], mezcla(PERGAMINO, TINTA, 0.06), 0.8, suave=False)


def _sombra_rayada(l: Lienzo, x0, x1, y, alto=8) -> None:
    for x in range(int(x0), int(x1), 5):
        l.trazo([(x, y + alto), (x + alto, y)], mezcla(PERGAMINO, TINTA, 0.45), 1.2, suave=False)


def _engrane(l: Lienzo, x, y, r, color, dientes=10, centro=True) -> None:
    pts = []
    for i in range(dientes * 2):
        a = math.pi * 2 * i / (dientes * 2)
        rr = r if i % 2 == 0 else r * 0.8
        pts += [(x + rr * math.cos(a - 0.12), y + rr * math.sin(a - 0.12)), (x + rr * math.cos(a + 0.12), y + rr * math.sin(a + 0.12))]
    l.poligono(pts, color)
    l.circulo(x, y, r * 0.62, mezcla(color, TINTA, 0.25))
    if centro:
        l.circulo(x, y, r * 0.2, TINTA)


def abaco(l: Lienzo) -> None:
    _grabado(l)
    _sombra_rayada(l, 46, 200, 170)
    # Marco de madera, una barra que separa y cinco varillas con cuentas.
    rect(l, 40, 50, 200, 170, "#7a4a24")
    rect(l, 50, 60, 190, 160, PERGAMINO)
    rect(l, 50, 90, 190, 97, "#7a4a24")
    colores = (SANDIA, CEMPASUCHIL, TURQUESA, JACARANDA, NOPAL)
    altos = ((1, 3), (0, 4), (1, 2), (0, 1), (1, 4))
    for i, x in enumerate(range(68, 190, 27)):
        l.trazo([(x, 60), (x, 160)], TINTA, 2.4, suave=False)
        arriba, abajo = altos[i]
        c = colores[i]
        l.elipse(x, 82 if arriba else 69, 11, 6.5, c)
        for k in range(4):
            y = (104 + k * 13) if k < abajo else (112 + k * 13)
            l.elipse(x, y, 11, 6.5, c)
            l.elipse(x - 3, y - 2, 4, 1.8, mezcla(c, PAPEL, 0.5))
    marco(l, 40, 50, 200, 170, TINTA, 2.6)
    l.fuera()


def telar_de_jacquard(l: Lienzo) -> None:
    _grabado(l)
    _sombra_rayada(l, 50, 190, 178)
    # El armazón del telar.
    for x in (56, 184):
        rect(l, x - 6, 50, x + 6, 178, "#7a4a24")
    rect(l, 50, 50, 190, 62, "#7a4a24")
    rect(l, 50, 140, 190, 150, "#7a4a24")
    # La cadena de tarjetas perforadas que cuelga en zigzag.
    az = random.Random(3)
    for i in range(6):
        y = 66 + i * 11
        x0, x1 = (86, 150) if i % 2 == 0 else (90, 154)
        l.poligono([(x0, y), (x1, y + 2), (x1, y + 11), (x0, y + 9)], "#e8d0a0")
        for c in range(7):
            if az.random() < 0.5:
                l.circulo(x0 + 6 + c * 8.5, y + 5.5, 1.8, TINTA)
        l.trazo([(x0, y), (x1, y + 2), (x1, y + 11), (x0, y + 9), (x0, y)], TINTA, 1, suave=False)
    # Los hilos y la tela que va saliendo, con dibujo de colores.
    for x in range(66, 176, 6):
        l.trazo([(x, 132), (x, 150)], "#a89878", 1, suave=False)
    for f in range(3):
        for c in range(9):
            x = 66 + c * 12
            y = 152 + f * 8
            col = (ROSA, TURQUESA, CEMPASUCHIL)[(f + c) % 3]
            l.poligono([(x, y + 4), (x + 6, y), (x + 12, y + 4), (x + 6, y + 8)], col)
    marco(l, 50, 50, 190, 178, TINTA, 2)
    l.fuera()


def maquina_analitica(l: Lienzo) -> None:
    _grabado(l)
    _sombra_rayada(l, 40, 200, 172)
    rect(l, 36, 164, 204, 174, "#6a4a2a")
    # Columnas de engranes de latón, unas sobre otras.
    for col, x in enumerate((70, 120, 170)):
        rect(l, x - 2, 44, x + 2, 166, TINTA)
        for k in range(5):
            y = 56 + k * 24
            _engrane(l, x, y, 13 if (k + col) % 2 else 11, LATON if (k + col) % 3 else CEMPASUCHIL, 9)
    # Engranes que enlazan las columnas.
    _engrane(l, 95, 92, 9, mezcla(LATON, TINTA, 0.15), 8)
    _engrane(l, 145, 116, 9, mezcla(LATON, TINTA, 0.15), 8)
    rect(l, 44, 38, 196, 46, "#6a4a2a")
    l.fuera()


def maquina_de_turing(l: Lienzo) -> None:
    _grabado(l)
    # Una cinta larguísima, dividida en casillas, que se pierde por los dos lados.
    rect(l, 20, 118, 220, 150, "#f8eeda")
    marcas = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1]
    for i, x in enumerate(range(22, 220, 20)):
        l.trazo([(x, 118), (x, 150)], TINTA, 1.6, suave=False)
        if marcas[i % len(marcas)]:
            l.circulo(x + 10, 134, 5, TINTA)
    l.trazo([(20, 118), (220, 118)], TINTA, 2.2, suave=False)
    l.trazo([(20, 150), (220, 150)], TINTA, 2.2, suave=False)
    # El cabezal que lee y escribe una sola casilla.
    rect(l, 100, 113, 144, 155, mezcla(SANDIA, PERGAMINO, 0.25))
    for x in range(22, 220, 20):
        if 100 <= x < 140:
            l.trazo([(x, 118), (x, 150)], TINTA, 1.6, suave=False)
    l.circulo(132, 134, 5, TINTA)
    marco(l, 100, 113, 144, 155, SANDIA, 3)
    l.poligono([(98, 58), (146, 58), (146, 90), (130, 90), (122, 108), (114, 90), (98, 90)], SANDIA)
    l.trazo([(98, 58), (146, 58), (146, 90), (130, 90), (122, 108), (114, 90), (98, 90), (98, 58)], TINTA, 2, suave=False)
    _engrane(l, 122, 74, 10, LATON, 8)
    _sombra_rayada(l, 24, 216, 152, 6)
    l.fuera()


def eniac(l: Lienzo) -> None:
    _grabado(l)
    rect(l, 20, 158, 220, 210, mezcla(PERGAMINO, TINTA, 0.18))
    # Una sala en U llena de paneles con perillas, interruptores y bulbos encendidos.
    for i, (x0, x1, y0, y1) in enumerate(((28, 72, 70, 166), (74, 166, 52, 156), (168, 212, 70, 166))):
        rect(l, x0, y0, x1, y1, "#4a3a2a")
        rect(l, x0 + 3, y0 + 3, x1 - 3, y1 - 3, "#6a5a44")
        cols = int((x1 - x0) / 13)
        for c in range(cols):
            x = x0 + 8 + c * 13
            for f in range(3):  # bulbos
                y = y0 + 12 + f * 12
                l.elipse(x, y, 3.4, 4.6, mezcla(CEMPASUCHIL, PAPEL, 0.2) if (c + f + i) % 3 else MANDARINA)
            for f in range(2):  # perillas
                l.circulo(x, y0 + 54 + f * 14, 2.8, "#d8c8a8")
                l.trazo([(x, y0 + 54 + f * 14), (x + 2, y0 + 51 + f * 14)], TINTA, 1, suave=False)
    # Cables que cuelgan de un panel a otro.
    for (a, b, c) in (((84, 128), (100, 146), (118, 124)), ((122, 130), (140, 150), (156, 126)), ((40, 140), (56, 156), (66, 138))):
        l.trazo([a, b, c], (ROSA, TURQUESA, CEMPASUCHIL)[int(a[0]) % 3], 2.2)
    l.fuera()


def transistor(l: Lienzo) -> None:
    _grabado(l)
    _sombra_rayada(l, 70, 176, 176, 8)
    # Un transistor pequeño visto muy de cerca: cuerpo de media luna y tres patitas.
    for x, c in ((98, "#b8b8c4"), (120, "#d8c890"), (142, "#b8b8c4")):
        l.trazo([(x, 132), (x, 172)], c, 5, suave=False)
        l.trazo([(x, 132), (x, 172)], TINTA, 1, suave=False)
    l.poligono([(80, 70)] + [(120 + 40 * math.cos(math.radians(a)), 70 + 14 * math.sin(math.radians(a))) for a in range(0, 181, 15)][::-1]
               + [(160, 70), (160, 132), (80, 132)], "#2a2a32")
    l.elipse(120, 70, 40, 14, "#4a4a56")
    l.poligono([(80, 74), (100, 74), (100, 132), (80, 132)], "#3a3a44")
    l.trazo([(146, 80), (146, 126)], "#5a5a66", 4, suave=False)
    l.trazo([(80, 132), (160, 132)], TINTA, 2.4, suave=False)
    for x, y in ((52, 60), (190, 70), (186, 150), (50, 150)):
        l.destello(x, y, 6, CEMPASUCHIL)
    l.fuera()


def regla_de_calculo(l: Lienzo) -> None:
    _grabado(l)
    g = -14
    c = (120, 112)
    def caja(x0, y0, x1, y1, color):
        l.poligono([girar(p, c, g) for p in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], color)
    def raya(x, y0, y1, color=TINTA, ancho=1.2):
        l.trazo([girar((x, y0), c, g), girar((x, y1), c, g)], color, ancho, suave=False)
    l.poligono([girar(p, c, g) for p in ((16, 144), (224, 144), (224, 152), (16, 152))], mezcla(PERGAMINO, TINTA, 0.25))
    # La regla, la reglilla corrida a la derecha y el cursor de vidrio con su línea roja.
    caja(10, 82, 230, 142, "#f4e8c8")
    caja(40, 100, 250, 124, "#e8d8a8")
    for i in range(0, 46):
        x = 14 + i * 4.8
        largo = 10 if i % 5 == 0 else 5
        raya(x, 82, 82 + largo)
        raya(x, 142 - largo, 142)
        raya(x + 30, 100, 100 + largo * 0.8)
    for y in (82, 100, 124, 142):
        l.trazo([girar((10, y), c, g), girar((240, y), c, g)], TINTA, 1.6, suave=False)
    caja(118, 74, 148, 150, mezcla("#f4e8c8", CIELO, 0.3))
    raya(133, 74, 150, SANDIA, 2.4)
    for y in (74, 150):
        l.trazo([girar((118, y), c, g), girar((148, y), c, g)], TINTA, 2.4, suave=False)
    l.fuera()


# ---------------------------------------------------------------- algoritmos

FONDO_ALG = "#1e1a3a"


def algoritmo_de_euclides(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    # Dos barras: la larga pierde, una y otra vez, lo que mide la corta, hasta que quedan iguales.
    pares = ((126, 42), (84, 42), (42, 42))
    y = 70
    for i, (a, b) in enumerate(pares):
        x0 = 54
        l.trazo([(x0, y), (x0 + a, y)], TURQUESA, 12, suave=False)
        if a > b:  # el pedazo que se corta
            l.trazo([(x0 + a - b, y - 9), (x0 + a - b, y + 9)], PAPEL, 2, suave=False)
            l.trazo([(x0 + a - b + 4, y), (x0 + a, y)], mezcla(TURQUESA, FONDO_ALG, 0.45), 12, suave=False)
        l.trazo([(x0, y + 18), (x0 + b, y + 18)], ROSA, 12, suave=False)
        y += 44
    l.destello(140, 160, 9, CEMPASUCHIL)
    l.destello(164, 146, 5, CEMPASUCHIL)
    l.fuera()


def criba_de_eratostenes(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    # Una cuadrícula: los múltiplos quedan tachados y los primos brillan.
    lado = 21
    for f in range(6):
        for c in range(6):
            x = 58 + c * lado
            y = 48 + f * lado
            num = f * 6 + c + 1
            primo = num > 1 and all(num % d for d in range(2, int(num ** 0.5) + 1))
            if primo:
                l.poligono([(x, y), (x + lado - 3, y), (x + lado - 3, y + lado - 3), (x, y + lado - 3)],
                           (CEMPASUCHIL, ROSA, TURQUESA, LIMA)[num % 4])
            else:
                l.poligono([(x, y), (x + lado - 3, y), (x + lado - 3, y + lado - 3), (x, y + lado - 3)], "#2e2a52")
                if num > 1:
                    l.trazo([(x + 4, y + 4), (x + lado - 7, y + lado - 7)], "#5a5488", 2, suave=False)
                    l.trazo([(x + lado - 7, y + 4), (x + 4, y + lado - 7)], "#5a5488", 2, suave=False)
    l.fuera()


def busqueda_binaria(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    # Una fila ordenada que se parte por la mitad una y otra vez hasta dejar un solo elemento.
    niveles = ((0, 10), (5, 10), (5, 7), (6, 7))
    alto_fila = 28
    for k, (a, b) in enumerate(niveles):
        y = 70 + k * alto_fila
        for i in range(10):
            x = 57 + i * 14
            dentro = a <= i < b
            tono = mezcla(JACARANDA, CEMPASUCHIL, i / 9)
            if dentro:
                rect(l, x - 5, y - 6, x + 5, y + 6, tono)
            else:
                l.circulo(x, y, 2.4, "#3a3466")
        if k < len(niveles) - 1:
            xm = 57 + ((a + b) / 2) * 14 - 7
            l.trazo([(xm, y - 11), (xm, y + 11)], ROSA, 2.4, suave=False)
    xf = 57 + 6 * 14
    yf = 70 + 3 * alto_fila
    l.destello(xf, yf, 22, mezcla(CEMPASUCHIL, FONDO_ALG, 0.55))
    rect(l, xf - 7, yf - 8, xf + 7, yf + 8, CEMPASUCHIL)
    l.fuera()


def quicksort(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    rect(l, 30, 170, 210, 174, "#3a3466")
    # Las barras chicas se van a un lado del pivote y las grandes al otro.
    menores = (20, 40, 30, 50)
    mayores = (80, 96, 72, 88)
    for i, h in enumerate(menores):
        x = 40 + i * 16
        rect(l, x, 168 - h, x + 12, 168, CIELO)
    rect(l, 112, 168 - 64, 128, 168, CEMPASUCHIL)
    l.destello(120, 90, 8, CEMPASUCHIL)
    for i, h in enumerate(mayores):
        x = 140 + i * 16
        rect(l, x, 168 - h, x + 12, 168, ROSA)
    flecha(l, (104, 80), (62, 80), CIELO, 4, 10)
    flecha(l, (136, 60), (180, 60), ROSA, 4, 10)
    l.fuera()


def algoritmo_de_dijkstra(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    nodos = {"A": (52, 112), "B": (90, 60), "C": (96, 150), "D": (140, 98), "E": (150, 168), "F": (176, 58), "G": (192, 128)}
    aristas = ("AB", "AC", "BD", "CD", "CE", "BF", "DF", "DG", "EG", "FG")
    for a, b in aristas:
        l.trazo([nodos[a], nodos[b]], "#3e3870", 3, suave=False)
    camino = "ACDG"
    for a, b in zip(camino, camino[1:]):
        l.trazo([nodos[a], nodos[b]], mezcla(CEMPASUCHIL, FONDO_ALG, 0.6), 12, suave=False)
        l.trazo([nodos[a], nodos[b]], CEMPASUCHIL, 5, suave=False)
    for k, (x, y) in nodos.items():
        if k in camino:
            l.circulo(x, y, 10, CEMPASUCHIL)
            l.circulo(x, y, 5, PAPEL)
        else:
            l.circulo(x, y, 8, "#5a5488")
    l.circulo(52, 112, 14, NOPAL)
    l.circulo(52, 112, 6, PAPEL)
    l.circulo(192, 128, 14, ROSA)
    l.circulo(192, 128, 6, PAPEL)
    l.fuera()


def _onda(l: Lienzo, y0, componentes, color, ancho=3.4, x0=34, x1=206):
    pts = []
    for i in range(0, 87):
        x = x0 + (x1 - x0) * i / 86
        t = (x - x0) / (x1 - x0) * math.pi * 2
        pts.append((x, y0 - sum(a * math.sin(f * t + fase) for a, f, fase in componentes)))
    l.trazo(pts, color, ancho)


def transformada_rapida_de_fourier(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    comp = ((12, 1, 0), (7, 3, 0.6), (4, 6, 1.2))
    _onda(l, 58, comp, PAPEL, 3.6)
    flecha(l, (120, 80), (120, 100), "#6a64a8", 4, 9)
    for (a, f, fase), y, c in zip(comp, (116, 144, 168), (CEMPASUCHIL, TURQUESA, ROSA)):
        _onda(l, y, ((a * 0.8 + 2, f, fase),), c, 3.4, 44, 196)
    l.fuera()


def descenso_de_gradiente(l: Lienzo) -> None:
    _ventana(l, FONDO_ALG)
    valle = [(20, 40), (60, 70), (96, 128), (130, 160), (160, 150), (192, 110), (220, 70)]
    l.forma(valle + [(220, 210), (20, 210)], "#2e3a6a")
    l.trazo(valle, CIELO, 4)
    # La pelota baja paso a paso hasta el fondo del valle.
    pasos = ((54, 60), (82, 100), (106, 136), (122, 152), (132, 156))
    for i, (x, y) in enumerate(pasos[:-1]):
        l.circulo(x, y - 7, 7, mezcla(FONDO_ALG, CEMPASUCHIL, 0.25 + i * 0.15))
        nx, ny = pasos[i + 1]
        flecha(l, (x + 6, y - 14), (nx - 4, ny - 18), mezcla(CEMPASUCHIL, FONDO_ALG, 0.3), 2.4, 7)
    l.circulo(136, 146, 10, CEMPASUCHIL)
    l.elipse(132, 142, 3, 2, PAPEL, -30)
    l.destello(136, 174, 8, LIMA)
    l.fuera()


# ---------------------------------------------------------------- estructuras de datos

FONDO_EST = "#202a44"
COLORES = (CEMPASUCHIL, ROSA, TURQUESA, JACARANDA, LIMA, MANDARINA, CIELO)


def _caja(l: Lienzo, x, y, w, h, color, borde=None) -> None:
    rect(l, x, y, x + w, y + h, color)
    rect(l, x, y + h * 0.78, x + w, y + h, mezcla(color, NOCHE, 0.22))
    rect(l, x + w * 0.12, y + h * 0.14, x + w * 0.4, y + h * 0.28, mezcla(color, PAPEL, 0.45))


def arreglo(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    # Cajas en fila, pegadas, cada una con su lugar marcado debajo: una rayita, dos, tres...
    for i in range(5):
        x = 48 + i * 29
        _caja(l, x, 84, 27, 38, COLORES[i])
        for k in range(i + 1):
            rect(l, x + 13.5 + (k - i / 2) * 5 - 1.5, 132, x + 13.5 + (k - i / 2) * 5 + 1.5, 142, TENUE_E)
    l.trazo([(46, 82), (193, 82), (193, 124), (46, 124), (46, 82)], "#5a6a9a", 2, suave=False)
    l.fuera()


TENUE_E = "#9aa8d0"


def lista_enlazada(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    # Cajas sueltas unidas por flechas, cada una apuntando a la siguiente.
    pos = ((40, 62), (100, 50), (160, 70), (130, 128), (70, 140))
    for i, (x, y) in enumerate(pos):
        _caja(l, x, y, 30, 26, COLORES[i])
        rect(l, x + 30, y, x + 40, y + 26, mezcla(COLORES[i], NOCHE, 0.35))
        l.circulo(x + 35, y + 13, 2.4, PAPEL)
    for (x, y), (nx, ny) in zip(pos, pos[1:]):
        a = (x + 35, y + 13)
        if nx > x:
            b = (nx - 2, ny + 13)
        else:
            b = (nx + 44, ny + 13) if ny == y else (nx + 20, ny - 3)
        flecha(l, a, b, PAPEL, 2.6, 8)
    # La última apunta a la nada.
    l.trazo([(105, 153), (105, 172)], PAPEL, 2.6, suave=False)
    for i, w in enumerate((14, 9, 4)):
        l.trazo([(105 - w, 174 + i * 4), (105 + w, 174 + i * 4)], PAPEL, 2.2, suave=False)
    l.fuera()


def tabla_hash(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    # Una llave entra a una máquina y cae directo en su casilla.
    l.circulo(62, 50, 11, CEMPASUCHIL)
    l.circulo(62, 50, 5, FONDO_EST)
    l.trazo([(72, 54), (96, 64)], CEMPASUCHIL, 5, suave=False)
    l.trazo([(88, 61), (86, 68)], CEMPASUCHIL, 4, suave=False)
    l.trazo([(94, 63), (92, 70)], CEMPASUCHIL, 4, suave=False)
    # La máquina: un embudo con un engrane.
    l.poligono([(44, 80), (110, 80), (86, 112), (68, 112)], "#4a5a8a")
    l.circulo(77, 94, 9, JACARANDA)
    for a in range(0, 360, 45):
        l.circulo(77 + 10 * math.cos(math.radians(a)), 94 + 10 * math.sin(math.radians(a)), 3, JACARANDA)
    l.circulo(77, 94, 3.4, FONDO_EST)
    flecha(l, (82, 116), (148, 132), CEMPASUCHIL, 3, 9)
    # La columna de casillas, una encendida.
    for k in range(7):
        y = 40 + k * 20
        c = CEMPASUCHIL if k == 4 else "#34406a"
        rect(l, 152, y, 196, y + 16, c)
        l.circulo(160, y + 8, 2.4, "#5a6a9a" if k != 4 else NOCHE)
    l.destello(186, 128, 6, PAPEL)
    l.fuera()


def _arbol(l: Lienzo, niveles, colorear, linea="#5a6a9a"):
    """niveles: lista de listas de (x, y, w, h). colorear(nivel, i) da el color."""
    for n in range(len(niveles) - 1):
        for i, (x, y, w, h) in enumerate(niveles[n]):
            for j in (2 * i, 2 * i + 1):
                cx, cy, cw, ch = niveles[n + 1][j]
                l.trazo([(x + w / 2, y + h), (cx + cw / 2, cy)], linea, 2.6, suave=False)
    for n, nivel in enumerate(niveles):
        for i, (x, y, w, h) in enumerate(nivel):
            _caja(l, x, y, w, h, colorear(n, i))


def arbol_binario(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    # Ramas que se abren de dos en dos, como un árbol de cajas.
    niveles = [[(106, 40, 28, 22)],
               [(62, 86, 26, 20), (152, 86, 26, 20)],
               [(48, 132, 22, 18), (88, 132, 22, 18), (130, 132, 22, 18), (170, 132, 22, 18)]]
    _arbol(l, niveles, lambda n, i: (NOPAL, TURQUESA, LIMA)[n], linea="#8a6a4a")
    for x in (50, 90, 132, 172):
        l.elipse(x + 10, 162, 8, 3, mezcla(NOPAL, FONDO_EST, 0.5))
    l.fuera()


def grafo(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    az = random.Random(11)
    nodos = [(120, 110)] + [(120 + r * math.cos(math.radians(a)), 110 + r * math.sin(math.radians(a)))
                            for r, a in ((58, 10), (62, 75), (54, 140), (64, 205), (56, 270), (66, 320), (32, 300), (30, 120))]
    pares = [(0, i) for i in range(1, 9)] + [(1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 1), (7, 1), (8, 3), (2, 8), (5, 7)]
    for a, b in pares:
        l.trazo([nodos[a], nodos[b]], "#5a6a9a", 2.4, suave=False)
    for i, (x, y) in enumerate(nodos):
        l.circulo(x, y, 11 if i == 0 else 9, COLORES[i % len(COLORES)])
        l.circulo(x - 3, y - 3, 2.6, mezcla(COLORES[i % len(COLORES)], PAPEL, 0.5))
    l.fuera()


def pila(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    rect(l, 70, 172, 170, 178, "#4a5a8a")
    # Cajas apiladas: se entra y se sale solo por arriba.
    for i in range(5):
        _caja(l, 84, 148 - i * 24, 72, 22, COLORES[i])
    flecha(l, (76, 26), (100, 52), NOPAL, 4.6, 12)
    flecha(l, (140, 52), (164, 26), ROSA, 4.6, 12)
    l.fuera()


def monticulo(l: Lienzo) -> None:
    _ventana(l, FONDO_EST)
    # Un árbol de cajas donde la más alta vale más: cada caja muestra su valor como una barra.
    niveles = [[(104, 36, 32, 30)],
               [(62, 88, 28, 26), (150, 88, 28, 26)],
               [(48, 136, 22, 22), (86, 136, 22, 22), (132, 136, 22, 22), (170, 136, 22, 22)]]
    _arbol(l, niveles, lambda n, i: "#34406a")
    valores = [[1.0], [0.7, 0.8], [0.3, 0.5, 0.45, 0.2]]
    for n, nivel in enumerate(niveles):
        for i, (x, y, w, h) in enumerate(nivel):
            v = valores[n][i]
            rect(l, x + 4, y + h - 4 - (h - 8) * v, x + w - 4, y + h - 4, mezcla(JACARANDA, CEMPASUCHIL, v))
    l.destello(146, 34, 8, CEMPASUCHIL)
    l.destello(96, 30, 5, CEMPASUCHIL)
    l.fuera()


AVISO_ENIAC = ("Máquina histórica; el nombre no es marca vigente conocida. Dibujo propio, no copia de una fotografía "
               "concreta. Confirmar con abogado junto con los demás nombres.")

registrar("maquina-mas-legendaria", ["abaco", "telar-de-jacquard", "maquina-analitica", "maquina-de-turing", "eniac",
                                     "transistor", "regla-de-calculo"], {
    "abaco": (MANDARINA, "El ábaco", "An engraving-style wooden abacus with colored beads on five rods.", abaco),
    "telar-de-jacquard": (ROSA, "El telar de Jacquard", "An engraving-style loom with a zigzag chain of punched cards and a patterned cloth coming out.", telar_de_jacquard),
    "maquina-analitica": (CEMPASUCHIL, "La máquina analítica", "An engraving-style machine of brass gears stacked in columns.", maquina_analitica),
    "maquina-de-turing": (SANDIA, "La máquina de Turing", "An engraving-style endless tape of cells with dots, and a red head reading one cell.", maquina_de_turing),
    "eniac": (TURQUESA, "ENIAC", "An engraving-style room of panels full of glowing vacuum tubes, knobs and hanging cables.", eniac, AVISO_ENIAC),
    "transistor": (JACARANDA, "El transistor", "An engraving-style close-up of a small transistor with its three legs.", transistor),
    "regla-de-calculo": (CIELO, "La regla de cálculo", "An engraving-style slide rule with its middle slide pulled out and a glass cursor with a red line.", regla_de_calculo),
})

registrar("algoritmo-mas-bello", ["algoritmo-de-euclides", "criba-de-eratostenes", "busqueda-binaria", "quicksort",
                                  "algoritmo-de-dijkstra", "transformada-rapida-de-fourier", "descenso-de-gradiente"], {
    "algoritmo-de-euclides": (TURQUESA, "El algoritmo de Euclides", "Two bars, one long and one short, where the long one is trimmed again and again until both are equal.", algoritmo_de_euclides),
    "criba-de-eratostenes": (CEMPASUCHIL, "La criba de Eratóstenes", "A grid of squares where most are crossed out and the prime ones glow in color.", criba_de_eratostenes),
    "busqueda-binaria": (JACARANDA, "La búsqueda binaria", "A sorted row of dots split in half again and again until a single glowing dot remains.", busqueda_binaria),
    "quicksort": (ROSA, "Quicksort", "Bars of different heights split around a golden pivot: short blue ones to the left, tall pink ones to the right.", quicksort),
    "algoritmo-de-dijkstra": (NOPAL, "El algoritmo de Dijkstra", "A map of dots and paths where the shortest route from green to pink lights up in gold.", algoritmo_de_dijkstra),
    "transformada-rapida-de-fourier": (CIELO, "La transformada rápida de Fourier", "A complex white wave splitting into three simple colored waves.", transformada_rapida_de_fourier),
    "descenso-de-gradiente": (LIMA, "El descenso de gradiente", "A golden ball rolling step by step down a slope to the bottom of a valley.", descenso_de_gradiente),
})

registrar("estructura-de-datos-favorita", ["arreglo", "lista-enlazada", "tabla-hash", "arbol-binario", "grafo", "pila",
                                           "monticulo"], {
    "arreglo": (CEMPASUCHIL, "El arreglo", "A row of colored boxes side by side, each with its place marked below.", arreglo),
    "lista-enlazada": (ROSA, "La lista enlazada", "Separate colored boxes joined by arrows, each pointing to the next, the last one pointing to nothing.", lista_enlazada),
    "tabla-hash": (JACARANDA, "La tabla hash", "A key goes through a funnel with a gear and drops straight into one lit slot of a column.", tabla_hash),
    "arbol-binario": (NOPAL, "El árbol binario", "A tree of boxes where each box branches into two.", arbol_binario),
    "grafo": (TURQUESA, "El grafo", "Colored dots joined by lines in every direction.", grafo),
    "pila": (MANDARINA, "La pila", "Stacked colored boxes, with arrows showing that you go in and out only at the top.", pila),
    "monticulo": (CIELO, "El montículo", "A tree of boxes whose fill bars show values, with the fullest box at the top.", monticulo),
})
