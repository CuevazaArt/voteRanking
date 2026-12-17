"""Animales: completan animal-mas-asombroso (y sus hermanos inteligente y bello)."""

from __future__ import annotations

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SOMBRA,
    TENUE, TURQUESA, Lienzo, arco, espejo, girar, hoja,
)
from registro import registrar

CX, CY = 120.0, 110.0


def _estrellas(l: Lienzo, lugares) -> None:
    for x, y, r in lugares:
        l.destello(x, y, r)


def tardigrado(l: Lienzo) -> None:
    # De perfil sobre una hoja de musgo, mirando a la izquierda: un osito de agua.
    piel, pliegue, sombra = "#e3d2ff", "#b99cff", "#9479e0"
    # El musgo: una almohada verde con briznas.
    l.forma([(42, 172), (76, 156), (124, 152), (172, 156), (200, 170), (172, 182), (118, 184), (66, 182)], NOPAL)
    l.trazo([(62, 172), (112, 164), (176, 168)], LIMA, 4)
    for x, y, g in ((52, 166, -34), (192, 164, 32), (96, 158, -8), (150, 156, 12)):
        l.poligono(hoja((x, y), girar((x, y - 20), (x, y), g), 7), LIMA)
    # Las cuatro patas del lado lejano, asomando entre las de adelante.
    for x in (82, 112, 142, 170):
        l.trazo([(x + 10, 136), (x + 12, 156)], sombra, 12)
    # El cuerpo: cinco segmentos rechonchos, como un costal acolchado.
    lomo = [(56, 118), (60, 98), (74, 82), (94, 76), (110, 72), (130, 70), (150, 72), (170, 78), (186, 90),
            (196, 108), (192, 128), (176, 140), (140, 146), (100, 146), (70, 140)]
    l.forma(lomo, piel)
    l.dentro_de(126, 108, 74)
    for cx_, y_, ancho in ((92, 86, 11), (122, 82, 12), (152, 84, 12), (178, 94, 9)):
        l.elipse(cx_, y_, ancho, 4.5, "#f4ecff")  # el brillo de cada segmento
    l.fuera()
    for x in (86, 116, 146, 174):
        l.trazo([(x - 4, 76), (x + 2, 108), (x - 2, 140)], pliegue, 3.5)
    # Las cuatro patas de adelante, cortitas, con sus garritas.
    for x in (78, 108, 138, 166):
        l.trazo([(x, 134), (x - 1, 156)], piel, 15)
        for dx in (-6, 0, 6):
            l.trazo([(x - 1 + dx * 0.5, 161), (x - 2 + dx, 169)], PAPEL, 2.4, suave=False)
    # La cabeza con su trompita redonda.
    l.forma([(40, 112), (44, 100), (56, 96), (64, 100), (66, 116), (54, 122), (44, 120)], piel)
    l.elipse(40, 110, 4, 7, pliegue)
    l.elipse(39, 110, 2, 4, sombra)
    l.circulo(66, 98, 3.6, NOCHE)
    l.circulo(65, 97, 1.2, PAPEL)
    _estrellas(l, ((72, 54, 6), (180, 54, 5)))
    for x, y in ((198, 80), (54, 70)):
        l.circulo(x, y, 4, TURQUESA)
        l.circulo(x, y, 2, NOCHE)


def jaguar(l: Lienzo) -> None:
    # De frente, entre hojas de la selva, mirándote.
    pelo, claro, mancha = "#ffb52e", "#fff0cf", "#4a2a12"
    # Hojas de la selva a los lados, dentro de la ventana.
    l.dentro_de(CX, CY, 86)
    for base, punta, ancho, color in (((44, 168), (58, 70), 34, NOPAL), ((196, 168), (182, 70), 34, NOPAL),
                                      ((40, 130), (90, 52), 26, LIMA), ((200, 130), (150, 52), 26, LIMA),
                                      ((60, 190), (30, 120), 24, "#2fae6a"), ((180, 190), (210, 120), 24, "#2fae6a")):
        l.poligono(hoja(base, punta, ancho), color)
    l.fuera()
    # Las orejas, chicas y redondas.
    for x, g in ((78, -24), (162, 24)):
        l.elipse(x, 70, 14, 15, pelo, g)
        l.elipse(x, 72, 7, 8, mancha, g)
    # La cabeza.
    cabeza = [(120, 56), (152, 62), (174, 86), (178, 116), (166, 146), (142, 164), (120, 168), (98, 164), (74, 146), (62, 116), (66, 86), (88, 62)]
    l.forma(cabeza, pelo)
    l.dentro_de(CX, 112, 58)
    # Rosetas: anillos rotos con el centro un poco más oscuro.
    for x, y, r in ((92, 80, 8), (148, 80, 8), (72, 110, 8), (168, 110, 8), (78, 134, 7), (162, 134, 7)):
        l.circulo(x, y, r * 0.55, "#e08a1a")
        for i in range(5):
            l.circulo(*girar((x, y - r), (x, y), i * 72 + 15), r * 0.36, mancha)
    for x, y in ((120, 70), (108, 64), (132, 64), (112, 78), (128, 78)):
        l.circulo(x, y, 2.6, mancha)
    l.fuera()
    # Los ojos.
    for x in (100, 140):
        l.elipse(x, 104, 11, 8, LIMA)
        l.elipse(x, 104, 3.2, 7.2, NOCHE)
        l.circulo(x - 3, 101, 1.8, PAPEL)
        l.trazo([(x - 12, 95), (x, 93), (x + 10, 95)], mancha, 2.6)
    # El hocico claro, la nariz y la boca.
    l.forma([(120, 112), (140, 122), (146, 142), (132, 156), (120, 158), (108, 156), (94, 142), (100, 122)], claro)
    l.poligono([(110, 124), (130, 124), (120, 136)], ROSA)
    l.trazo([(120, 136), (120, 144), (112, 150)], mancha, 3)
    l.trazo([(120, 144), (128, 150)], mancha, 3)
    for y in (138, 146):
        l.circulo(104, y, 1.8, mancha)
        l.circulo(136, y, 1.8, mancha)
    for bigote in ([(98, 140), (70, 136)], [(98, 146), (72, 150)]):
        l.trazo(bigote, PAPEL, 2, suave=False)
        l.trazo(espejo(bigote), PAPEL, 2, suave=False)


def cuervo(l: Lienzo) -> None:
    # Posado en una rama, recortado contra la luna llena, con una ramita en el pico.
    pluma, brillo, brillo2 = "#2b2150", "#6b5bd6", "#3f8fe6"
    l.circulo(CX, 102, 58, "#ffe0a3")  # la luna
    l.circulo(96, 82, 9, "#f5cf86")
    l.circulo(150, 124, 6, "#f5cf86")
    l.circulo(140, 70, 4, "#f5cf86")
    # La rama.
    l.trazo([(36, 168), (90, 160), (150, 164), (204, 152)], SOMBRA, 11)
    l.trazo([(168, 160), (190, 176)], SOMBRA, 6)
    l.poligono(hoja((186, 156), (210, 140), 12), NOPAL)
    # La cola.
    l.poligono([(150, 138), (196, 168), (186, 176), (140, 150)], pluma)
    # El cuerpo.
    l.forma([(86, 96), (104, 80), (132, 86), (158, 110), (164, 136), (146, 150), (114, 150), (92, 132)], pluma)
    # El ala, con su brillo de tornasol.
    l.forma([(110, 100), (140, 104), (166, 130), (176, 150), (148, 146), (120, 130)], "#231a44")
    l.trazo([(118, 108), (140, 114), (160, 134)], brillo, 3.5)
    l.trazo([(124, 122), (146, 132), (164, 146)], brillo2, 3)
    # La cabeza y el pico grueso.
    l.circulo(96, 86, 20, pluma)
    l.poligono([(80, 80), (52, 92), (80, 96)], "#3a2f6b")
    l.trazo([(78, 88), (56, 92)], "#1a1430", 1.6, suave=False)
    # La ramita en el pico.
    l.trazo([(70, 90), (46, 76)], MANDARINA, 3.5, suave=False)
    l.trazo([(56, 82), (50, 70)], MANDARINA, 3, suave=False)
    l.poligono(hoja((48, 78), (36, 70), 8), LIMA)
    # El ojo.
    l.circulo(98, 82, 4.5, PAPEL)
    l.circulo(97, 82, 2.4, NOCHE)
    l.trazo([(102, 72), (116, 78)], brillo, 3)
    # Las patas.
    for x in (114, 134):
        l.trazo([(x, 148), (x - 2, 162)], "#3a2f6b", 4, suave=False)
        l.trazo([(x - 8, 162), (x + 6, 162)], "#3a2f6b", 3.5, suave=False)
    _estrellas(l, ((58, 56, 6), (192, 66, 5), (186, 112, 4)))


def _elefante(l: Lienzo, s: float, dx: float, dy: float, piel: str, oreja: str, sombra: str, colmillo: bool) -> None:
    """Un elefante de perfil mirando a la izquierda; s escala, (dx, dy) lo mueve."""
    p = lambda pts: [(x * s + dx, y * s + dy) for x, y in pts]  # noqa: E731
    # Las patas del lado lejano.
    for x in (112, 160):
        l.trazo(p([(x + 4, 120), (x + 6, 162)]), sombra, 16 * s, suave=False)
    # El cuerpo.
    l.forma(p([(84, 104), (100, 76), (140, 66), (176, 74), (194, 100), (190, 132), (168, 146), (120, 146), (92, 134)]), piel)
    l.trazo(p([(192, 100), (200, 116), (198, 126)]), piel, 4 * s)  # la colita
    # Las patas de este lado.
    for x in (100, 148):
        l.trazo(p([(x, 128), (x, 166)]), piel, 18 * s, suave=False)
        l.elipse(x * s + dx, 168 * s + dy, 10 * s, 3.5 * s, oreja)
    # La cabeza y la trompa.
    l.forma(p([(62, 84), (80, 64), (104, 66), (112, 90), (100, 116), (84, 118), (70, 108)]), piel)
    l.trazo(p([(70, 102), (56, 122), (52, 146), (60, 158), (68, 154)]), piel, 12 * s)
    # La oreja grande.
    l.forma(p([(90, 74), (114, 66), (126, 84), (122, 112), (104, 118), (94, 98)]), oreja)
    if colmillo:
        l.trazo(p([(72, 112), (60, 124), (50, 126)]), PAPEL, 5 * s)
    l.circulo(76 * s + dx, 84 * s + dy, 3.4 * s, NOCHE)
    l.circulo(75.2 * s + dx, 83 * s + dy, 1.1 * s, PAPEL)


def elefante(l: Lienzo) -> None:
    # La mamá camina con su cría por la sabana, al atardecer.
    l.circulo(166, 84, 30, MANDARINA)  # el sol
    l.circulo(166, 84, 22, CEMPASUCHIL)
    l.dentro_de(CX, CY, 86)
    l.forma([(20, 164), (80, 154), (150, 156), (220, 150), (230, 220), (10, 220)], "#c9a43a")  # la sabana
    l.forma([(20, 178), (100, 170), (180, 174), (230, 168), (230, 220), (10, 220)], "#a8862a")
    l.fuera()
    _elefante(l, 0.86, 8, 14, TENUE, "#a99bd0", "#8f80bd", True)
    _elefante(l, 0.46, 104, 92, "#d6cdec", "#b5a8d8", "#a99bd0", False)  # la cría, delante
    for x, y in ((40, 150), (60, 156), (182, 160)):
        l.poligono(hoja((x, y + 6), (x - 3, y - 8), 4), LIMA)


def aguila_real(l: Lienzo) -> None:
    # Planeando de frente con las alas abiertas sobre una sierra nevada; la cabeza de perfil.
    cafe, oscuro, dorado = "#8f521a", "#5e3210", "#ffc14d"
    # La sierra.
    l.dentro_de(CX, CY, 86)
    l.poligono([(20, 210), (60, 160), (92, 184), (136, 144), (176, 178), (214, 150), (240, 210)], NOCHE3)
    for nieve in ([(60, 160), (50, 172), (60, 168), (70, 172)], [(136, 144), (124, 158), (136, 152), (148, 158)],
                  [(214, 150), (204, 162), (214, 158), (224, 162)]):
        l.poligono(nieve, PAPEL)
    l.fuera()
    # Las alas: anchas, con las plumas de la punta abiertas como dedos.
    ala = [(116, 104), (100, 86), (78, 74), (58, 72), (48, 80), (54, 92), (74, 104), (98, 118), (114, 124)]
    for puntos in (ala, espejo(ala)):
        l.forma(puntos, cafe)
    dedos = (((60, 76), (42, 66)), ((56, 82), (38, 78)), ((56, 88), (40, 92)), ((64, 96), (48, 106)))
    for base, punta in dedos:
        l.poligono(hoja(base, punta, 9), oscuro)
        l.poligono(hoja((240 - base[0], base[1]), (240 - punta[0], punta[1]), 9), oscuro)
    for franja in ([(110, 106), (88, 94), (66, 86)], [(108, 116), (86, 106), (68, 100)]):
        l.trazo(franja, oscuro, 4)
        l.trazo(espejo(franja), oscuro, 4)
    # La cola en abanico, detrás del cuerpo.
    for g, x in ((-22, 108), (0, 120), (22, 132)):
        l.elipse(x, 150, 8, 15, oscuro, g)
    l.elipse(120, 148, 7, 12, cafe)
    # El cuerpo.
    l.elipse(CX, 118, 18, 28, cafe)
    l.elipse(CX, 120, 10, 16, "#a86a28")
    # Las garras amarillas, recogidas.
    for x in (113, 127):
        l.trazo([(x, 136), (x, 142)], CEMPASUCHIL, 4.5, suave=False)
    # La cabeza de perfil, con la nuca dorada y el pico ganchudo.
    l.circulo(122, 86, 14, cafe)
    l.forma([(122, 73), (134, 78), (137, 92), (127, 96), (124, 84)], dorado)
    l.forma([(110, 82), (98, 86), (94, 94), (100, 92), (108, 94)], CEMPASUCHIL)
    l.poligono([(94, 94), (98, 98), (100, 92)], "#4a2a12")
    l.circulo(113, 83, 3, NOCHE)
    l.circulo(112.3, 82.3, 1, PAPEL)
    l.trazo([(108, 79), (118, 77)], oscuro, 2.5, suave=False)
    _estrellas(l, ((70, 52, 5), (172, 50, 6)))


ORDEN = ["axolotl", "octopus", "hummingbird", "tardigrade", "blue-whale", "jaguar", "raven", "monarch-butterfly",
         "elephant", "golden-eagle"]

registrar("most-amazing-animal", ORDEN, {
    "tardigrade": (CEMPASUCHIL, "Tardígrado", "A plump lilac tardigrade with eight stubby legs and tiny claws, walking on a leaf of moss.", tardigrado),
    "jaguar": (TURQUESA, "Jaguar", "A jaguar's face seen from the front, golden with dark rosettes and green eyes, among jungle leaves.", jaguar),
    "raven": (ROSA, "Cuervo", "A raven perched on a branch against a full moon, with a twig in its beak.", cuervo),
    "elephant": (LIMA, "Elefante", "An elephant and her calf walking across the savanna at sunset.", elefante),
    "golden-eagle": (JACARANDA, "Águila real", "A golden eagle with its wings spread wide over snowy mountains.", aguila_real),
})
