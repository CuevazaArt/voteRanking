"""El oficio del día a día: bug-mas-temible, mejor-metodo-de-depuracion y bebida-del-programador.

Los bugs son bichitos propios, redondos y simpáticos, nunca un insecto de caricatura conocido. Las bebidas no
llevan marca: la lata de bebida energética es lisa, sin letras ni logotipo.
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


# ---------------------------------------------------------------- bichitos

def _bicho(l: Lienzo, x: float, y: float, r: float, color: str, sombra: str | None = None,
           mira: float = 0, boca: str = "o", antenas: bool = True) -> None:
    """Bichito redondo: cuerpo de gota con patitas, dos ojos grandes y antenas."""
    sombra = sombra or mezcla(color, NOCHE, 0.35)
    if antenas:
        for lado in (-1, 1):
            l.trazo([(x + lado * r * 0.3, y - r * 0.8), (x + lado * r * 0.55, y - r * 1.35)], sombra, r * 0.12)
            l.circulo(x + lado * r * 0.58, y - r * 1.4, r * 0.16, color)
    for lado in (-1, 1):  # patitas
        l.elipse(x + lado * r * 0.45, y + r * 0.92, r * 0.28, r * 0.16, sombra)
    pts = [(x + r * math.cos(math.radians(a)) * (1.0 if a < 180 else 0.92),
            y + r * math.sin(math.radians(a)) * (0.95 if a < 180 else 1.05)) for a in range(0, 360, 30)]
    l.forma(pts, color)
    l.elipse(x - r * 0.35, y - r * 0.45, r * 0.22, r * 0.14, mezcla(color, PAPEL, 0.45), -30)
    for lado in (-1, 1):  # ojos
        ox = x + lado * r * 0.33
        l.circulo(ox, y - r * 0.12, r * 0.27, PAPEL)
        l.circulo(ox + mira * r * 0.1, y - r * 0.08, r * 0.13, NOCHE)
        l.circulo(ox + mira * r * 0.1 - r * 0.04, y - r * 0.13, r * 0.04, PAPEL)
    if boca == "o":
        l.elipse(x, y + r * 0.42, r * 0.13, r * 0.11, NOCHE)
    elif boca == "sonrisa":
        l.trazo([(x - r * 0.3, y + r * 0.32), (x, y + r * 0.5), (x + r * 0.3, y + r * 0.32)], NOCHE, r * 0.09)
    elif boca == "dientes":
        l.trazo([(x - r * 0.32, y + r * 0.38), (x + r * 0.32, y + r * 0.38)], NOCHE, r * 0.16, suave=False)
        for dx in (-0.16, 0.0, 0.16):
            l.poligono([(x + (dx - 0.06) * r, y + r * 0.33), (x + (dx + 0.06) * r, y + r * 0.33), (x + dx * r, y + r * 0.44)], PAPEL)


def error_por_uno(l: Lienzo) -> None:
    _ventana(l, "#3a2c5e")
    rect(l, 20, 172, 220, 210, "#2a2048")
    # Una fila de cinco casillas y seis pelotitas: la sexta sobra y rueda fuera.
    for i in range(5):
        x0 = 40 + i * 27
        rect(l, x0, 58, x0 + 23, 81, "#4c3e7a")
        l.circulo(x0 + 11.5, 69.5, 8.5, CEMPASUCHIL)
    l.circulo(186, 84, 9, ROSA)
    l.trazo([(170, 76), (176, 78)], ROSA, 2.2)
    l.trazo([(166, 84), (174, 84)], ROSA, 2.2)
    _bicho(l, 100, 140, 30, NOPAL, mira=1)
    # La mano levantada, contando, con un dedo de más.
    l.trazo([(124, 134), (150, 120)], mezcla(NOPAL, NOCHE, 0.2), 9)
    l.circulo(156, 116, 11, NOPAL)
    for a in (-70, -42, -14, 14, 42, 70):
        p = girar((156, 96), (156, 116), a)
        l.trazo([(156, 113), p], NOPAL, 5)
    l.fuera()


def puntero_nulo(l: Lienzo) -> None:
    _ventana(l, "#26304e")
    rect(l, 20, 150, 220, 210, "#3a4a6a")
    # El agujero vacío, negro y hondo.
    l.elipse(170, 166, 30, 11, "#0a0814")
    l.elipse(170, 163, 26, 7, "#000000")
    # Un bichito casi transparente, que deja ver el fondo, señalando al agujero.
    pálido = mezcla("#26304e", "#d8e8ff", 0.42)
    _bicho(l, 88, 112, 36, pálido, sombra=mezcla("#26304e", "#d8e8ff", 0.25), mira=1)
    l.trazo([(118, 118), (142, 136), (152, 148)], pálido, 8)
    l.circulo(154, 151, 5, mezcla("#26304e", "#d8e8ff", 0.55))
    for x, y in ((60, 70), (190, 60), (150, 44), (44, 132)):
        l.destello(x, y, 3.2, "#8a9ac8")
    l.fuera()


def condicion_de_carrera(l: Lienzo) -> None:
    _ventana(l, "#4a2c3e")
    rect(l, 20, 172, 220, 210, "#3a2030")
    # Una puerta estrecha y dos bichitos gemelos atorados en ella al mismo tiempo.
    rect(l, 70, 40, 170, 176, "#8a5a3a")
    rect(l, 80, 50, 160, 176, "#1e1428")
    _bicho(l, 100, 128, 30, SANDIA, mira=-1, boca="dientes")
    _bicho(l, 140, 128, 30, SANDIA, mira=1, boca="dientes")
    rect(l, 70, 40, 80, 176, "#a8724a")
    rect(l, 160, 40, 170, 176, "#a8724a")
    for x, y, s in ((60, 60, 1), (182, 70, -1), (58, 120, 1), (184, 130, -1)):
        l.trazo([(x, y), (x + s * 8, y + 4)], CEMPASUCHIL, 3)
        l.trazo([(x - s * 2, y + 10), (x + s * 7, y + 12)], CEMPASUCHIL, 3)
    l.fuera()


def fuga_de_memoria(l: Lienzo) -> None:
    _ventana(l, "#1e3a4a")
    rect(l, 20, 172, 220, 210, "#2a4a5a")
    l.elipse(122, 182, 60, 9, "#5fb4ff")
    l.elipse(122, 181, 44, 6, "#8ad0ff")
    # Un bichito con cuerpo de cubeta, agujereado, que gotea sin parar.
    l.poligono([(78, 64), (166, 64), (154, 150), (90, 150)], TURQUESA)
    l.poligono([(146, 64), (166, 64), (154, 150), (140, 150)], mezcla(TURQUESA, NOCHE, 0.25))
    l.elipse(122, 64, 44, 10, mezcla(TURQUESA, NOCHE, 0.35))
    l.elipse(122, 66, 38, 7, "#5fb4ff")
    l.trazo([(80, 66), (100, 32), (144, 32), (164, 66)], "#9ab0b8", 3)
    for lado in (-1, 1):
        ox = 122 + lado * 15
        l.circulo(ox, 98, 10, PAPEL)
        l.circulo(ox, 100, 5, NOCHE)
        l.circulo(ox - 1.5, 98, 1.5, PAPEL)
    l.elipse(122, 122, 6, 5, NOCHE)
    for x, y in ((98, 158), (118, 164), (142, 156), (132, 172), (106, 172)):
        l.forma([(x, y - 7), (x + 4, y + 1), (x, y + 5), (x - 4, y + 1)], "#8ad0ff")
    for x in (100, 120, 142):
        l.circulo(x, 151, 2.4, NOCHE)
    l.fuera()


def heisenbug(l: Lienzo) -> None:
    _ventana(l, "#2e2a52")
    rect(l, 20, 170, 220, 210, "#22203e")
    # Bajo la lupa, el bichito se desvanece en copias borrosas.
    fondo = "#2e2a52"
    for i, (dx, dy) in enumerate(((-10, -4), (9, 5), (-3, 8), (5, -7))):
        tono = mezcla(fondo, JACARANDA, 0.22 + i * 0.06)
        _bicho(l, 104 + dx, 112 + dy, 32, tono, sombra=mezcla(fondo, JACARANDA, 0.15), antenas=i == 3)
    # La lupa que lo busca.
    l.circulo(104, 112, 50, "#9a8a6a")
    l.circulo(104, 112, 44, mezcla(fondo, "#d8e8ff", 0.12))
    for i, (dx, dy) in enumerate(((-6, -2), (5, 3))):
        _bicho(l, 104 + dx, 112 + dy, 30, mezcla(fondo, JACARANDA, 0.3 + i * 0.12),
               sombra=mezcla(fondo, JACARANDA, 0.2), antenas=False)
    l.elipse(84, 88, 12, 6, mezcla(fondo, PAPEL, 0.3), -35)
    l.trazo([(140, 148), (182, 190)], "#6a4a2a", 14)
    l.trazo([(140, 148), (150, 158)], "#9a8a6a", 15)
    for x, y in ((170, 56), (190, 92), (54, 168)):
        l.trazo([(x - 6, y), (x + 6, y)], "#6a64a8", 2)
        l.trazo([(x, y - 6), (x, y + 6)], "#6a64a8", 2)
    l.fuera()


def _reloj(l: Lienzo, x, y, r, aguja_h, aguja_m, aro=CEMPASUCHIL):
    l.circulo(x, y, r, aro)
    l.circulo(x, y, r * 0.8, PAPEL)
    for a in range(0, 360, 90):
        l.circulo(x + r * 0.62 * math.cos(math.radians(a)), y + r * 0.62 * math.sin(math.radians(a)), r * 0.07, NOCHE3)
    l.trazo([(x, y), (x + r * 0.42 * math.sin(math.radians(aguja_h)), y - r * 0.42 * math.cos(math.radians(aguja_h)))], NOCHE, r * 0.14)
    l.trazo([(x, y), (x + r * 0.62 * math.sin(math.radians(aguja_m)), y - r * 0.62 * math.cos(math.radians(aguja_m)))], NOCHE, r * 0.09)


def zonas_horarias(l: Lienzo) -> None:
    _ventana(l, "#3a2a5a")
    # Medio cielo de día y medio de noche.
    l.poligono([(20, 20), (120, 20), (120, 210), (20, 210)], "#5fa4d8")
    l.circulo(72, 60, 12, CEMPASUCHIL)
    estrella(l, 150, 50, 3.4, PAPEL)
    estrella(l, 190, 96, 3, PAPEL)
    l.circulo(170, 62, 10, "#fff4d0")
    l.circulo(175, 58, 9, "#3a2a5a")
    rect(l, 20, 172, 220, 210, "#2a1e40")
    _bicho(l, 120, 134, 32, MANDARINA, mira=-1, boca="o")
    # Cargado de relojes que marcan horas distintas.
    _reloj(l, 82, 96, 15, 300, 0, CIELO)
    _reloj(l, 158, 94, 15, 90, 180, ROSA)
    _reloj(l, 120, 76, 13, 0, 0, CEMPASUCHIL)
    _reloj(l, 70, 140, 12, 210, 90, LIMA)
    _reloj(l, 170, 142, 12, 150, 270, JACARANDA)
    l.fuera()


def en_mi_maquina_funciona(l: Lienzo) -> None:
    _ventana(l, "#3e2a4a")
    rect(l, 20, 168, 220, 210, "#5a3a2a")
    # Un bichito sonriente abraza la única computadora donde todo funciona.
    rect(l, 108, 70, 192, 132, "#d8d0c4")
    rect(l, 114, 76, 186, 126, "#1a3a2a")
    l.trazo([(134, 100), (146, 112), (168, 88)], NOPAL, 6, suave=False)
    rect(l, 140, 132, 160, 150, "#b8b0a4")
    rect(l, 124, 150, 176, 158, "#b8b0a4")
    _bicho(l, 88, 132, 32, ROSA, mira=1, boca="sonrisa")
    l.trazo([(110, 126), (124, 116), (130, 104)], ROSA, 8)
    l.trazo([(102, 146), (130, 146)], ROSA, 8)
    for x, y, r in ((60, 70, 7), (74, 56, 5)):
        l.forma([(x, y + r), (x - r, y - r * 0.2), (x - r * 0.5, y - r), (x, y - r * 0.4),
                 (x + r * 0.5, y - r), (x + r, y - r * 0.2)], SANDIA)
    l.fuera()


def desbordamiento_de_bufer(l: Lienzo) -> None:
    _ventana(l, "#20304a")
    rect(l, 20, 172, 220, 210, "#2a3a50")
    l.elipse(122, 178, 70, 9, mezcla(LIMA, NOCHE, 0.25))
    # Un vaso demasiado chico y un bichito que no cabe y se derrama por todos lados.
    vidrio = mezcla("#20304a", "#d8f0ff", 0.4)
    l.poligono([(100, 124), (144, 124), (139, 176), (105, 176)], vidrio)
    l.poligono([(103, 130), (141, 130), (137, 172), (107, 172)], mezcla(LIMA, "#d8f0ff", 0.3))
    _bicho(l, 122, 88, 40, LIMA, mira=0, boca="o")
    # Lo que se sale: chorros que bajan por fuera del vaso y charcos.
    for lado in (-1, 1):
        l.forma([(122 + lado * 18, 118), (122 + lado * 34, 116), (122 + lado * 36, 140), (122 + lado * 30, 166),
                 (122 + lado * 24, 168), (122 + lado * 24, 140)], LIMA)
        l.elipse(122 + lado * 40, 174, 16, 6, LIMA)
        l.circulo(122 + lado * 48, 150, 4.5, LIMA)
    l.poligono([(106, 132), (111, 132), (110, 170), (108, 170)], mezcla(vidrio, PAPEL, 0.7))
    l.fuera()


# ---------------------------------------------------------------- personas

def _persona(l: Lienzo, x: float, y: float, piel: str, ropa: str, pelo: str, k: float = 1,
             espalda: bool = False, mira: float = 1) -> None:
    """Medio cuerpo: hombros, cuello y cabeza. (x, y) es el centro de la cabeza."""
    l.forma([(x - 30 * k, y + 64 * k), (x - 26 * k, y + 30 * k), (x - 12 * k, y + 20 * k), (x + 12 * k, y + 20 * k),
             (x + 26 * k, y + 30 * k), (x + 30 * k, y + 64 * k)], ropa)
    l.poligono([(x - 6 * k, y + 8 * k), (x + 6 * k, y + 8 * k), (x + 6 * k, y + 22 * k), (x - 6 * k, y + 22 * k)], piel)
    l.circulo(x, y, 16 * k, piel)
    if espalda:
        l.forma([(x - 16 * k, y + 4 * k), (x - 15 * k, y - 10 * k), (x, y - 18 * k), (x + 15 * k, y - 10 * k),
                 (x + 16 * k, y + 4 * k), (x, y + 10 * k)], pelo)
    else:
        l.forma([(x - 16 * k, y + 2 * k), (x - 14 * k, y - 12 * k), (x, y - 18 * k), (x + 14 * k, y - 12 * k),
                 (x + 16 * k, y + 2 * k), (x + 8 * mira * k, y - 8 * k), (x - 4 * mira * k, y - 6 * k)], pelo)
        l.circulo(x + 7 * mira * k, y + 1 * k, 1.8 * k, NOCHE)
        l.circulo(x + 7 * mira * k + 0.4 * k, y + 0.4 * k, 0.6 * k, PAPEL)


def _pantalla(l: Lienzo, x0, y0, x1, y1, marco="#2a2a3a", fondo="#14142a") -> None:
    rect(l, x0, y0, x1, y1, marco)
    rect(l, x0 + 5, y0 + 5, x1 - 5, y1 - 5, fondo)
    mx = (x0 + x1) / 2
    rect(l, mx - 6, y1, mx + 6, y1 + 10, marco)
    rect(l, mx - 18, y1 + 10, mx + 18, y1 + 14, marco)


def _lineas_de_codigo(l: Lienzo, x0, y0, x1, filas, alto=8, semilla=1, colores=(TURQUESA, ROSA, CEMPASUCHIL, JACARANDA, LIMA)):
    az = random.Random(semilla)
    for f in range(filas):
        y = y0 + f * alto
        x = x0 + az.choice((0, 0, 6, 12))
        while x < x1 - 8:
            ancho = az.uniform(6, 18)
            fin = min(x + ancho, x1)
            l.trazo([(x, y), (fin, y)], az.choice(colores), alto * 0.42, suave=False)
            x = fin + 5
            if az.random() < 0.3:
                break


def patito_de_hule(l: Lienzo) -> None:
    _ventana(l, "#2a3a5a")
    rect(l, 20, 150, 220, 210, "#8a5a3a")
    _pantalla(l, 120, 54, 196, 112)
    _lineas_de_codigo(l, 130, 66, 186, 5, 8, semilla=3)
    # Una persona le explica su pantalla a un patito de hule amarillo.
    _persona(l, 70, 94, PIEL[1], ROSA, "#2a1a14", k=1.0, mira=1)
    l.trazo([(92, 130), (112, 118), (126, 98)], ROSA, 8)
    l.circulo(127, 96, 4.5, PIEL[1])
    # El patito.
    l.elipse(160, 146, 22, 14, CEMPASUCHIL)
    l.circulo(146, 128, 11, CEMPASUCHIL)
    l.poligono([(136, 128), (128, 131), (136, 134)], MANDARINA)
    l.circulo(144, 125, 2, NOCHE)
    l.elipse(164, 142, 10, 5, "#ffd070", -15)
    # Lo que se explica: líneas cortas en una burbuja, sin palabras.
    l.forma([(92, 38), (138, 36), (142, 56), (106, 60), (100, 68), (98, 58), (88, 54)], PAPEL)
    for i, c in enumerate((TURQUESA, ROSA, JACARANDA)):
        l.trazo([(98, 44 + i * 6), (126 - i * 6, 44 + i * 6)], c, 3, suave=False)
    l.fuera()


def imprimir_en_todos_lados(l: Lienzo) -> None:
    _ventana(l, "#3a2a1e")
    _pantalla(l, 34, 34, 206, 162, marco="#3a3a4a", fondo="#14142a")
    _lineas_de_codigo(l, 46, 48, 194, 14, 8, semilla=8, colores=("#3a4a6a", "#4a3a6a", "#2a5a5a"))
    # Mensajes cortos y brillantes por todas partes, marcando un camino como migas de pan.
    camino = [(52, 52), (82, 62), (110, 56), (140, 70), (168, 66), (182, 88), (154, 100), (122, 96),
              (92, 108), (64, 122), (88, 138), (122, 132), (156, 140), (186, 134)]
    l.trazo(camino, mezcla(CEMPASUCHIL, "#14142a", 0.6), 2)
    colores = (CEMPASUCHIL, ROSA, LIMA, TURQUESA, MANDARINA)
    for i, (x, y) in enumerate(camino):
        c = colores[i % len(colores)]
        rect(l, x - 9, y - 4, x + 9, y + 4, c)
        l.circulo(x - 5, y, 1.6, "#14142a")
        l.trazo([(x - 1, y), (x + 6, y)], "#14142a", 1.6, suave=False)
    l.fuera()


def depurador(l: Lienzo) -> None:
    _ventana(l, "#12102a")
    # Un programa detenido a media marcha: bloques quietos en un pasillo oscuro.
    for i, (x, y, w, c) in enumerate(((36, 40, 60, "#2a2a4a"), (104, 40, 40, "#2a2a4a"), (150, 40, 50, "#2a2a4a"),
                                      (50, 62, 80, "#262646"), (138, 62, 56, "#262646"),
                                      (40, 84, 50, "#22223e"), (98, 84, 90, "#22223e"),
                                      (60, 106, 64, "#1e1e38"), (132, 106, 52, "#1e1e38"))):
        rect(l, x, y, x + w, y + 14, c)
    # El símbolo de pausa, grande, arriba.
    rect(l, 150, 134, 162, 164, "#6a6ab8")
    rect(l, 170, 134, 182, 164, "#6a6ab8")
    # La luz de la linterna ilumina un bloque y el bichito escondido.
    l.poligono([(86, 140), (132, 84), (192, 106)], mezcla("#12102a", CEMPASUCHIL, 0.28))
    rect(l, 138, 84, 188, 98, mezcla("#22223e", CEMPASUCHIL, 0.55))
    rect(l, 132, 106, 184, 120, mezcla("#1e1e38", CEMPASUCHIL, 0.4))
    _bicho(l, 168, 92, 9, SANDIA, antenas=True)
    _persona(l, 62, 132, PIEL[2], CIELO, "#1a1010", k=1.05, mira=1)
    l.trazo([(84, 166), (90, 146)], CIELO, 8)
    l.poligono([(82, 144), (92, 134), (100, 142), (90, 152)], "#b8b8c8")
    l.circulo(96, 138, 3, "#fff0a0")
    l.fuera()


def dormir_y_volver(l: Lienzo) -> None:
    _ventana(l, "#14183a")
    for x, y in ((50, 50), (90, 36), (150, 44), (196, 70), (64, 82)):
        estrella(l, x, y, 2.6, PAPEL)
    l.circulo(170, 54, 13, "#fff4d0")
    l.circulo(176, 49, 12, "#14183a")
    # La computadora apagada sobre el escritorio.
    rect(l, 150, 104, 200, 140, "#2a2a3a")
    rect(l, 154, 108, 196, 136, "#0a0a14")
    rect(l, 140, 146, 210, 152, "#5a3a2a")
    # La persona dormida y una idea que se enciende sobre su cabeza.
    rect(l, 20, 150, 150, 210, "#3a3a6a")
    l.elipse(56, 146, 22, 11, PAPEL)
    l.circulo(60, 138, 13, PIEL[0])
    l.forma([(46, 136), (50, 124), (64, 122), (74, 130), (68, 132), (54, 134)], "#6a3a1a")
    l.trazo([(58, 140), (64, 140)], NOCHE, 1.6, suave=False)
    l.forma([(66, 152), (82, 140), (140, 142), (144, 160), (70, 164)], JACARANDA)
    for r, c in ((22, mezcla("#14183a", CEMPASUCHIL, 0.25)), (15, mezcla("#14183a", CEMPASUCHIL, 0.5))):
        l.circulo(84, 88, r, c)
    l.circulo(84, 86, 10, "#fff0a0")
    rect(l, 80, 95, 88, 102, "#b8b0a4")
    for a in range(0, 360, 45):
        p0 = (84 + 16 * math.cos(math.radians(a)), 87 + 16 * math.sin(math.radians(a)))
        p1 = (84 + 22 * math.cos(math.radians(a)), 87 + 22 * math.sin(math.radians(a)))
        if 20 < a < 160:
            continue
        l.trazo([p0, p1], "#fff0a0", 2.4)
    for x, y, s in ((92, 128, 5), (100, 118, 6), (110, 106, 7)):
        l.trazo([(x, y), (x + s, y), (x, y + s), (x + s, y + s)], TENUE_Z, 1.8, suave=False)
    l.fuera()


TENUE_Z = "#9a9ad8"


def leer_el_codigo(l: Lienzo) -> None:
    _ventana(l, "#3a2a20")
    l.circulo(186, 54, 20, mezcla("#3a2a20", CEMPASUCHIL, 0.35))
    rect(l, 20, 152, 220, 210, "#7a4a2a")
    # Una persona lee con calma el código impreso; a un lado, su taza.
    _persona(l, 82, 86, PIEL[0], TURQUESA, "#8a8a8a", k=1.0, mira=1)
    l.poligono([(100, 112), (156, 104), (166, 160), (108, 168)], PAPEL)
    for i in range(8):
        y = 116 + i * 6
        l.trazo([(110 + i * 0.7, y - i * 0.9 + i * 0.3), (110 + i * 0.7 + (40 if i % 3 else 28), y - i * 1.0)],
                (JACARANDA, TURQUESA, ROSA)[i % 3], 2.2, suave=False)
    l.circulo(104, 140, 5.5, PIEL[0])
    l.circulo(162, 132, 5.5, PIEL[0])
    l.trazo([(76, 146), (102, 140)], TURQUESA, 9)
    # La taza humeante.
    rect(l, 176, 136, 200, 164, ROSA)
    l.elipse(188, 136, 12, 3.5, "#6a3a1a")
    l.trazo([(200, 142), (208, 146), (208, 154), (200, 158)], ROSA, 4)
    for x in (182, 192):
        l.trazo([(x, 128), (x + 4, 120), (x - 2, 112), (x + 2, 104)], "#d8c8b8", 2.4)
    l.fuera()


def preguntar_a_un_colega(l: Lienzo) -> None:
    _ventana(l, "#2a3a4a")
    _pantalla(l, 58, 40, 182, 118)
    _lineas_de_codigo(l, 70, 54, 170, 7, 8, semilla=12)
    # Una línea marcada: la que el colega señala.
    rect(l, 64, 92, 176, 100, mezcla("#14142a", CEMPASUCHIL, 0.45))
    l.trazo([(74, 96), (120, 96)], CEMPASUCHIL, 3.4, suave=False)
    # Dos personas, de espaldas, miran la misma pantalla.
    _persona(l, 82, 150, PIEL[2], JACARANDA, "#1a1010", k=1.0, espalda=True)
    _persona(l, 152, 152, PIEL[3], MANDARINA, "#c8882a", k=1.0, espalda=True)
    l.trazo([(174, 182), (160, 140), (140, 108)], MANDARINA, 8)
    l.circulo(138, 104, 5, PIEL[3])
    l.trazo([(138, 104), (130, 98)], PIEL[3], 3.4)
    l.fuera()


def reescribir_todo(l: Lienzo) -> None:
    _ventana(l, "#3a2a3e")
    rect(l, 20, 140, 220, 210, "#6a4a3a")
    # Una hoja en blanco, enorme, sobre el escritorio.
    l.poligono([(70, 60), (150, 54), (158, 150), (78, 156)], PAPEL)
    l.trazo([(84, 72), (90, 72)], "#c8b8a8", 2.4, suave=False)
    # Junto a ella, un bote de basura lleno de papeles hechos bola.
    l.poligono([(162, 120), (206, 120), (200, 178), (168, 178)], "#7a7a8a")
    for x in (174, 184, 194):
        l.trazo([(x, 128), (x - 1, 172)], "#5a5a6a", 2, suave=False)
    az = random.Random(5)
    for x, y in ((170, 116), (182, 110), (196, 114), (176, 102), (190, 98), (200, 104), (184, 90)):
        pts = [(x + 8 * math.cos(math.radians(a)) * az.uniform(0.75, 1.1), y + 8 * math.sin(math.radians(a)) * az.uniform(0.75, 1.1))
               for a in range(0, 360, 40)]
        l.poligono(pts, "#ece0d0")
        l.trazo([(x - 4, y - 2), (x + 1, y + 2), (x + 4, y - 3)], "#c8b8a8", 1.2, suave=False)
    for x, y in ((150, 190), (128, 196)):
        l.circulo(x, y, 6.5, "#ece0d0")
    # Un lápiz listo para empezar de cero.
    l.trazo([(46, 164), (96, 130)], CEMPASUCHIL, 7, suave=False)
    l.poligono([(96, 127), (104, 124), (99, 133)], "#e8c89a")
    l.fuera()


# ---------------------------------------------------------------- bebidas

def _escritorio(l: Lienzo, fondo: str, mesa: str, teclado: str = "#2a2a3a", tecla: str = "#4a4a66") -> None:
    _ventana(l, fondo)
    rect(l, 20, 140, 220, 210, mesa)
    # Teclado en perspectiva, abajo a la izquierda.
    l.poligono([(26, 160), (128, 152), (140, 196), (28, 204)], teclado)
    for f in range(4):
        t0 = f / 4
        t1 = (f + 0.8) / 4
        for c in range(7):
            u0, u1 = c / 7 + 0.01, (c + 0.8) / 7
            def p(u, t):
                izq = (26 + (28 - 26) * t, 160 + (204 - 160) * t)
                der = (128 + (140 - 128) * t, 152 + (196 - 152) * t)
                return (izq[0] + (der[0] - izq[0]) * u, izq[1] + (der[1] - izq[1]) * u)
            l.poligono([p(u0, t0 * 0.9 + 0.04), p(u1, t0 * 0.9 + 0.04), p(u1, t1 * 0.9 + 0.04), p(u0, t1 * 0.9 + 0.04)], tecla)


class _Movido:
    """Dibuja sobre el lienzo moviendo y agrandando: (x, y) pasa a destino + (x, y - origen) * k."""

    def __init__(self, l: Lienzo, origen, destino, k: float) -> None:
        self.l, self.o, self.d, self.k = l, origen, destino, k

    def _p(self, x, y):
        return (self.d[0] + (x - self.o[0]) * self.k, self.d[1] + (y - self.o[1]) * self.k)

    def circulo(self, x, y, r, c):
        self.l.circulo(*self._p(x, y), r * self.k, c)

    def elipse(self, x, y, rx, ry, c, giro=0):
        self.l.elipse(*self._p(x, y), rx * self.k, ry * self.k, c, giro)

    def poligono(self, pts, c):
        self.l.poligono([self._p(*q) for q in pts], c)

    def forma(self, pts, c):
        self.l.forma([self._p(*q) for q in pts], c)

    def trazo(self, pts, c, ancho, suave=True):
        self.l.trazo([self._p(*q) for q in pts], c, ancho * self.k, suave)

    def destello(self, x, y, r, c=PAPEL):
        self.l.destello(*self._p(x, y), r * self.k, c)

    def fuera(self):
        self.l.fuera()


def _bebida(l: Lienzo) -> "_Movido":
    return _Movido(l, (172, 120), (148, 116), 1.14)


def _vapor(l: Lienzo, xs, y, color="#e8dcd0", alto=34):
    for i, x in enumerate(xs):
        l.trazo([(x, y), (x + 5, y - alto * 0.3), (x - 3, y - alto * 0.65), (x + 3, y - alto)], color, 3)


def _taza(l: Lienzo, x, y, ancho, alto, cuerpo, liquido, platito=None):
    """Taza vista de lado y un poco desde arriba; (x, y) es el centro de la boca."""
    if platito:
        l.elipse(x, y + alto + 2, ancho * 0.95, 9, platito)
        l.elipse(x, y + alto, ancho * 0.6, 5, mezcla(platito, NOCHE, 0.2))
    l.trazo([(x + ancho * 0.48, y + alto * 0.2), (x + ancho * 0.85, y + alto * 0.3), (x + ancho * 0.8, y + alto * 0.65),
             (x + ancho * 0.42, y + alto * 0.72)], cuerpo, ancho * 0.16)
    l.forma([(x - ancho * 0.5, y), (x + ancho * 0.5, y), (x + ancho * 0.44, y + alto * 0.85), (x + ancho * 0.3, y + alto),
             (x - ancho * 0.3, y + alto), (x - ancho * 0.44, y + alto * 0.85)], cuerpo)
    l.poligono([(x + ancho * 0.2, y + 2), (x + ancho * 0.5, y + 2), (x + ancho * 0.44, y + alto * 0.85),
                (x + ancho * 0.3, y + alto), (x + ancho * 0.16, y + alto)], mezcla(cuerpo, NOCHE, 0.18))
    l.elipse(x, y, ancho * 0.5, ancho * 0.14, mezcla(cuerpo, PAPEL, 0.3))
    l.elipse(x, y + 1, ancho * 0.44, ancho * 0.11, liquido)


def cafe(l: Lienzo) -> None:
    _escritorio(l, "#3a2a20", "#7a4a2a")
    l = _bebida(l)
    _taza(l, 168, 112, 54, 44, PAPEL, "#4a2a14", platito="#e8dccc")
    l.elipse(162, 112, 10, 3, "#8a5a34")
    _vapor(l, (156, 170, 184), 100)
    l.fuera()


def te(l: Lienzo) -> None:
    _escritorio(l, "#2a3a2e", "#6a5a3a")
    l = _bebida(l)
    _taza(l, 168, 112, 54, 44, TURQUESA, "#c8741a", platito="#d8eee8")
    # El hilo y la etiqueta lisa de la bolsita.
    l.trazo([(176, 112), (190, 98), (200, 124)], "#e8e0d0", 1.6)
    l.poligono([(194, 124), (208, 124), (208, 140), (194, 140)], CEMPASUCHIL)
    l.circulo(201, 128, 1.6, "#8a5a14")
    # Una rodaja de limón en el platito.
    l.circulo(126, 156, 9, "#f4e060")
    l.circulo(126, 156, 7, "#fff4a0")
    for a in range(0, 180, 45):
        l.trazo([girar((126, 150), (126, 156), a), girar((126, 162), (126, 156), a)], "#f4e060", 1.2, suave=False)
    _vapor(l, (158, 172), 100, alto=28)
    l.fuera()


def mate(l: Lienzo) -> None:
    _escritorio(l, "#2a3a2a", "#6a4a2a")
    l = _bebida(l)
    # El termo, alto, detrás.
    rect(l, 186, 60, 210, 156, "#4a5a6a")
    rect(l, 186, 60, 194, 156, "#6a7a8a")
    l.elipse(198, 60, 12, 4, "#3a4a5a")
    rect(l, 190, 50, 206, 60, "#2a3a4a")
    # La calabaza del mate con su bombilla de metal.
    l.forma([(138, 104), (178, 104), (186, 130), (176, 158), (158, 166), (140, 158), (130, 130)], "#7a9a3a")
    l.forma([(140, 140), (176, 140), (172, 158), (158, 164), (144, 158)], "#5a7a2a")
    l.poligono([(136, 104), (180, 104), (178, 112), (138, 112)], "#c8a060")
    l.elipse(158, 104, 22, 6, "#c8a060")
    l.elipse(158, 104, 18, 4.5, "#5a8a2a")
    for x in (146, 156, 166):
        l.circulo(x, 103, 2, "#7aaa3a")
    l.trazo([(162, 106), (176, 62), (184, 56)], "#d8d8e0", 4, suave=False)
    l.trazo([(162, 106), (176, 62)], "#a8a8b8", 1.4, suave=False)
    l.circulo(162, 106, 4, "#d8d8e0")
    l.fuera()


def agua(l: Lienzo) -> None:
    _escritorio(l, "#203a4a", "#5a6a7a")
    l = _bebida(l)
    # Un vaso de vidrio con agua clara.
    vidrio = mezcla("#5a6a7a", "#e8f8ff", 0.45)
    l.poligono([(146, 78), (194, 78), (188, 160), (152, 160)], vidrio)
    l.poligono([(148, 102), (192, 102), (188, 160), (152, 160)], mezcla("#5a6a7a", CIELO, 0.6))
    l.elipse(170, 102, 22, 5, mezcla(CIELO, PAPEL, 0.45))
    l.elipse(170, 78, 24, 5, mezcla("#5a6a7a", "#e8f8ff", 0.75))
    l.elipse(170, 78, 21, 3.4, mezcla("#5a6a7a", "#e8f8ff", 0.35))
    l.poligono([(152, 84), (158, 84), (158, 152), (155, 152)], mezcla(vidrio, PAPEL, 0.6))
    for x, y, r in ((174, 132, 2.4), (180, 118, 1.8), (166, 144, 1.6)):
        l.circulo(x, y, r, mezcla(CIELO, PAPEL, 0.6))
    l.elipse(170, 162, 22, 3, mezcla("#5a6a7a", NOCHE, 0.3))
    l.fuera()


def horchata(l: Lienzo) -> None:
    _escritorio(l, "#3a2a2a", "#8a5a3a")
    l = _bebida(l)
    # Un vaso alto de horchata con hielos y canela espolvoreada.
    l.poligono([(142, 66), (196, 66), (188, 166), (150, 166)], mezcla("#8a5a3a", "#f8f0e4", 0.4))
    l.poligono([(144, 76), (194, 76), (188, 166), (150, 166)], "#f4ead8")
    l.poligono([(178, 80), (194, 76), (188, 166), (178, 166)], "#e4d6c0")
    l.elipse(169, 76, 25, 5, "#fffaf0")
    for x, y in ((158, 72), (176, 70), (168, 78)):
        l.poligono([(x - 7, y - 5), (x + 6, y - 6), (x + 7, y + 5), (x - 6, y + 6)], mezcla("#fffaf0", CIELO, 0.25))
    az = random.Random(9)
    for _ in range(18):
        l.circulo(169 + az.uniform(-20, 20), 76 + az.uniform(-3, 3), 1.1, "#a8642a")
    # La raja de canela.
    l.trazo([(150, 50), (174, 92)], "#a8642a", 7, suave=False)
    l.trazo([(150, 50), (174, 92)], "#c8844a", 3, suave=False)
    l.fuera()


def chocolate_caliente(l: Lienzo) -> None:
    _escritorio(l, "#3a2030", "#6a3a2a")
    l = _bebida(l)
    _taza(l, 168, 110, 58, 48, SANDIA, "#5a2a14")
    # Espuma alta y espumosa.
    for x, y, r in ((154, 106, 9), (166, 102, 10), (180, 105, 9), (172, 110, 8), (158, 112, 7), (186, 111, 6)):
        l.circulo(x, y, r, "#f0dcc4")
    for x, y in ((162, 100), (176, 102)):
        l.circulo(x, y, 2.6, "#fff4e4")
    az = random.Random(4)
    for _ in range(10):
        l.circulo(168 + az.uniform(-16, 16), 105 + az.uniform(-5, 5), 1, "#7a3a1a")
    _vapor(l, (160, 176), 90, alto=28)
    l.fuera()


def bebida_energetica(l: Lienzo) -> None:
    _escritorio(l, "#0e0c22", "#1e1a34", teclado="#14121e", tecla="#2a2a4a")
    # Es de noche: la luz de la pantalla tiñe el escritorio.
    l.poligono([(20, 20), (110, 20), (110, 140), (20, 140)], "#1a2a44")
    l.poligono([(28, 30), (102, 30), (102, 128), (28, 128)], "#24407a")
    for i in range(6):
        l.trazo([(38, 44 + i * 13), (38 + 20 + (i * 17) % 40, 44 + i * 13)], (TURQUESA, ROSA, LIMA)[i % 3], 3, suave=False)
    estrella(l, 190, 40, 2.6, PAPEL)
    estrella(l, 160, 30, 2, PAPEL)
    l = _bebida(l)
    # Una lata lisa, sin marca, abierta.
    l.poligono([(148, 66), (188, 66), (190, 162), (146, 162)], "#c8ccd8")
    l.poligono([(148, 92), (188, 92), (189, 134), (147, 134)], LIMA)
    l.poligono([(148, 104), (188, 104), (188, 112), (148, 112)], NOCHE3)
    l.poligono([(178, 66), (188, 66), (190, 162), (180, 162)], "#9a9eac")
    l.poligono([(178, 92), (188, 92), (189, 134), (179, 134)], mezcla(LIMA, NOCHE, 0.3))
    l.elipse(168, 66, 20, 5.5, "#dcdfe8")
    l.elipse(168, 66, 17, 4, "#b8bcc8")
    l.elipse(162, 66, 5, 2.4, "#1a1a24")
    l.elipse(174, 64, 6, 2.6, "#e8ebf2")
    l.elipse(168, 162, 21, 4, "#9a9eac")
    l.poligono([(152, 72), (156, 72), (155, 158), (151, 158)], "#e8ebf2")
    for x, y in ((140, 60), (200, 84), (198, 140)):
        l.destello(x, y, 4, LIMA)
    l.fuera()


registrar("bug-mas-temible", ["error-por-uno", "puntero-nulo", "condicion-de-carrera", "fuga-de-memoria",
                              "heisenbug", "zonas-horarias", "en-mi-maquina-funciona", "desbordamiento-de-bufer"], {
    "error-por-uno": (NOPAL, "El error por uno", "A little green monster counting with a raised hand of six fingers, under a row of five slots holding six balls, the last one rolling away.", error_por_uno),
    "puntero-nulo": (CIELO, "El puntero nulo", "A pale, almost see-through little monster pointing at an empty black hole in the floor.", puntero_nulo),
    "condicion-de-carrera": (SANDIA, "La condición de carrera", "Two identical little monsters stuck side by side in the same narrow doorway.", condicion_de_carrera),
    "fuga-de-memoria": (TURQUESA, "La fuga de memoria", "A little monster shaped like a bucket with holes, dripping into a puddle.", fuga_de_memoria),
    "heisenbug": (JACARANDA, "El heisenbug", "A blurry little monster fading into several faint copies under a magnifying glass.", heisenbug),
    "zonas-horarias": (MANDARINA, "Las zonas horarias", "A little orange monster loaded with five clocks showing different times, half under a day sky and half under night.", zonas_horarias),
    "en-mi-maquina-funciona": (ROSA, "«En mi máquina funciona»", "A smiling pink little monster hugging a single computer whose screen shows a green check mark.", en_mi_maquina_funciona),
    "desbordamiento-de-bufer": (LIMA, "El desbordamiento de búfer", "A big lime little monster overflowing from a glass that is far too small.", desbordamiento_de_bufer),
})

registrar("mejor-metodo-de-depuracion", ["patito-de-hule", "imprimir-en-todos-lados", "depurador", "dormir-y-volver",
                                         "leer-el-codigo", "preguntar-a-un-colega", "reescribir-todo"], {
    "patito-de-hule": (CEMPASUCHIL, "Explicárselo al patito de hule", "A person pointing at their screen while explaining it to a yellow rubber duck on the desk.", patito_de_hule),
    "imprimir-en-todos-lados": (MANDARINA, "Imprimir por todos lados", "A dark code screen crossed by a winding trail of small bright messages, like breadcrumbs.", imprimir_en_todos_lados),
    "depurador": (CIELO, "El depurador", "A person with a flashlight lighting up a paused program, where a small bug hides in one block.", depurador),
    "dormir-y-volver": (JACARANDA, "Consultarlo con la almohada", "A person asleep at night beside a switched-off computer, with a glowing light bulb above their head.", dormir_y_volver),
    "leer-el-codigo": (TURQUESA, "Leer el código con calma", "A gray-haired person calmly reading printed code, with a steaming mug beside them.", leer_el_codigo),
    "preguntar-a-un-colega": (ROSA, "Preguntarle a un colega", "Two people seen from behind looking at the same screen while one points at a highlighted line.", preguntar_a_un_colega),
    "reescribir-todo": (SANDIA, "Borrar todo y reescribir", "A huge blank page on a desk beside a wastebasket overflowing with crumpled paper.", reescribir_todo),
})

registrar("bebida-del-programador", ["cafe", "te", "mate", "agua", "horchata", "chocolate-caliente", "bebida-energetica"], {
    "cafe": (MANDARINA, "Café", "A steaming cup of coffee on a saucer beside a keyboard.", cafe),
    "te": (TURQUESA, "Té", "A cup of tea with the string and tag of its tea bag and a lemon slice, beside a keyboard.", te),
    "mate": (NOPAL, "Mate", "A gourd of mate with its metal straw and a tall thermos beside a keyboard.", mate),
    "agua": (CIELO, "Agua", "A clear glass of water beside a keyboard.", agua),
    "horchata": (CEMPASUCHIL, "Horchata", "A tall glass of horchata with ice, ground cinnamon and a cinnamon stick, beside a keyboard.", horchata),
    "chocolate-caliente": (SANDIA, "Chocolate caliente", "A red mug of hot chocolate with thick froth, steaming beside a keyboard.", chocolate_caliente),
    "bebida-energetica": (LIMA, "Bebida energética", "A plain open can with no brand on a desk at night, lit by a screen, beside a keyboard.", bebida_energetica),
})
