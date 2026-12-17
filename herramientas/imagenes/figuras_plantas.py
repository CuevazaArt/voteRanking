"""Flores, frutas y árboles: flor-mas-bella, fruta-favorita, arbol-mas-majestuoso."""

from __future__ import annotations

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, arco, espejo, girar, hoja,
)
from registro import registrar
from escala import Escala

CX, CY = 120.0, 110.0


def _estrellas(l: Lienzo, lugares) -> None:
    for x, y, r in lugares:
        l.destello(x, y, r)


def _tallo(l: Lienzo, puntos, hojas=()) -> None:
    l.trazo(puntos, NOPAL, 6)
    for base, punta, ancho in hojas:
        l.poligono(hoja(base, punta, ancho), NOPAL)


# ------------------------------------------------------------------ flores

def _pompon(l: Lienzo, cx: float, cy: float, r: float) -> None:
    """Una flor de cempasúchil: muchas capas de pétalos con orilla ondulada."""
    for capa, (k, color, cuantos) in enumerate(((1.0, MANDARINA, 18), (0.78, CEMPASUCHIL, 16), (0.56, "#ffcf5c", 13), (0.34, "#ffe08a", 9))):
        for i in range(cuantos):
            g = i * 360 / cuantos + capa * 11
            l.circulo(*girar((cx, cy - r * k * 0.78), (cx, cy), g), r * k * 0.34, color)
    l.circulo(cx, cy, r * 0.16, MANDARINA)


def cempasuchil(l: Lienzo) -> None:
    _tallo(l, [(96, 196), (100, 160), (104, 128)], [((100, 168), (72, 150), 14)])
    _tallo(l, [(150, 196), (146, 170), (152, 150)], [((147, 176), (176, 162), 14)])
    l.poligono(hoja((118, 196), (124, 150), 10), NOPAL)
    _pompon(l, 104, 102, 40)
    _pompon(l, 156, 136, 26)
    _pompon(l, 70, 152, 18)
    for x, y in ((166, 70), (60, 92), (186, 104)):  # pétalos sueltos
        l.poligono(hoja((x, y), (x + 6, y - 8), 7), CEMPASUCHIL)


def rosa(l: Lienzo) -> None:
    rojo, rojo2, rojo3 = "#e8334f", "#ff5a6e", "#b81f3a"
    _tallo(l, [(120, 196), (118, 160), (120, 134)], [((119, 172), (88, 154), 16), ((119, 162), (150, 146), 15)])
    for y in (184, 166, 150):
        l.poligono([(118, y), (110, y - 4), (118, y - 6)], LIMA)
    # Los pétalos de afuera, abiertos.
    for g in (-60, -20, 20, 60):
        l.poligono(hoja((CX, 112), girar((CX, 56), (CX, 112), g), 46, panza=0.5), rojo3)
    l.forma([(78, 100), (92, 74), (120, 66), (148, 74), (162, 100), (148, 128), (120, 138), (92, 128)], rojo)
    # El remolino del centro.
    l.forma([(96, 98), (106, 80), (128, 76), (144, 90), (140, 110), (120, 118), (102, 112)], rojo2)
    l.trazo([(120, 112), (106, 100), (112, 86), (130, 84), (136, 98), (124, 104), (118, 96), (124, 92)], rojo3, 4)
    l.trazo([(84, 104), (100, 124), (120, 130)], "#ff8a99", 4)
    _estrellas(l, ((64, 60, 6), (180, 166, 5)))


def orquidea(l: Lienzo) -> None:
    # Una orquídea de varios colores prendida de una rama.
    l.trazo([(36, 70), (90, 62), (150, 72), (204, 64)], SOMBRA, 10)
    for x in (60, 170):
        l.trazo([(x, 70), (x - 6, 92), (x + 2, 110)], "#d7c7a8", 3)  # raíces aéreas
    l.trazo([(150, 72), (148, 92), (130, 104)], NOPAL, 4)
    l.poligono(hoja((150, 76), (188, 104), 18), NOPAL)
    # Sépalos y pétalos.
    centro = (120, 124)
    for g, largo, ancho, color in ((0, 50, 22, JACARANDA), (125, 48, 22, JACARANDA), (-125, 48, 22, JACARANDA),
                                   (60, 52, 36, "#e2d2ff"), (-60, 52, 36, "#e2d2ff")):
        l.poligono(hoja(centro, girar((120, 124 - largo), centro, g), ancho, panza=0.6), color)
    for g in (60, -60):
        l.poligono(hoja(centro, girar((120, 90), centro, g), 14, panza=0.6), "#c9b0ff")
    # El labio de color.
    l.forma([(106, 128), (120, 122), (134, 128), (140, 146), (120, 160), (100, 146)], ROSA)
    l.forma([(110, 132), (130, 132), (132, 144), (120, 152), (108, 144)], CEMPASUCHIL)
    for x, y in ((116, 138), (124, 138), (120, 146)):
        l.circulo(x, y, 2, "#ff3f93")
    l.circulo(120, 120, 5, PAPEL)
    # Un botón cerrado más.
    l.elipse(136, 102, 6, 9, JACARANDA, 30)


def nochebuena(l: Lienzo) -> None:
    rojo, rojo2 = "#e8334f", "#ff5a6e"
    for g in range(0, 360, 60):  # hojas verdes de abajo
        l.poligono(hoja((CX, CY), girar((CX, CY - 76), (CX, CY), g + 30), 30), NOPAL)
    for g in range(0, 360, 60):  # brácteas rojas grandes
        l.poligono(hoja((CX, CY), girar((CX, CY - 70), (CX, CY), g), 34), rojo)
        l.trazo([(CX, CY), girar((CX, CY - 56), (CX, CY), g)], "#b81f3a", 2.5, suave=False)
    for g in range(0, 360, 60):  # brácteas chicas
        l.poligono(hoja((CX, CY), girar((CX, CY - 42), (CX, CY), g + 30), 24), rojo2)
    for g in range(0, 360, 72):  # las florecitas amarillas del centro
        l.circulo(*girar((CX, CY - 7), (CX, CY), g), 4.4, CEMPASUCHIL)
        l.circulo(*girar((CX, CY - 7), (CX, CY), g), 2, LIMA)
    _estrellas(l, ((54, 56, 6), (188, 60, 5), (186, 168, 6)))


# ------------------------------------------------------------------ frutas

def mango(l: Lienzo) -> None:
    amarillo, naranja, rojizo = "#ffc93c", MANDARINA, "#ff6a5a"
    # El mango entero.
    l.forma([(84, 52), (114, 50), (130, 70), (128, 104), (108, 128), (78, 128), (60, 104), (62, 72)], amarillo)
    l.dentro_de(96, 90, 46)
    l.circulo(118, 66, 30, naranja)
    l.circulo(126, 58, 18, rojizo)
    l.fuera()
    l.elipse(80, 80, 6, 12, "#ffe7a0", 25)
    l.trazo([(104, 50), (110, 40)], SOMBRA, 4)
    l.poligono(hoja((110, 42), (140, 34), 14), NOPAL)
    # El otro, cortado en cubitos (el erizo).
    l.forma([(110, 170), (126, 140), (158, 128), (190, 138), (196, 164), (174, 184), (136, 186)], "#e8a21c")
    for fila, y in enumerate((146, 160, 174)):
        for i in range(4 - (fila == 2)):
            x = 136 + i * 16 + (fila == 2) * 8
            l.poligono([(x - 7, y - 6), (x + 7, y - 6), (x + 7, y + 6), (x - 7, y + 6)], "#ffd24d")
            l.poligono([(x - 7, y - 6), (x + 7, y - 6), (x + 4, y - 3), (x - 4, y - 3)], "#ffe7a0")
    _estrellas(l, ((176, 70, 6), (60, 156, 5)))


def platano(l: Lienzo) -> None:
    amarillo, claro, cafe = "#ffd84d", "#fff2b0", "#7a4a12"
    # El plátano entero, en arco.
    l.trazo(arco(120, 52, 80, 70, 40, 140), amarillo, 26)
    l.trazo(arco(120, 52, 80, 74, 50, 130), "#e6b52a", 6)
    l.trazo([(176, 100), (186, 92)], cafe, 5, suave=False)
    l.circulo(60, 102, 4, cafe)
    # El otro, medio pelado: la cáscara cae en tres tiras.
    l.forma([(108, 92), (122, 76), (136, 84), (134, 132), (126, 150), (112, 148), (106, 126)], claro)
    for tira in ([(110, 140), (92, 156), (80, 176)], [(122, 148), (124, 170), (120, 188)], [(132, 140), (150, 156), (162, 176)]):
        l.trazo(tira, amarillo, 14)
    l.forma([(104, 138), (140, 138), (136, 156), (110, 156)], amarillo)
    l.trazo([(122, 74), (126, 64)], cafe, 5, suave=False)
    _estrellas(l, ((58, 160, 5), (182, 160, 6)))


def pina(l: Lienzo) -> None:
    piel, rombo, oro = "#ffb52e", "#e08a1a", "#ffd84d"
    # La corona.
    for g, largo in ((-40, 44), (-20, 52), (0, 58), (20, 52), (40, 44)):
        l.poligono(hoja((96, 82), girar((96, 82 - largo), (96, 82), g), 13), NOPAL if g % 40 else LIMA)
    # El cuerpo con su enrejado.
    l.elipse(96, 128, 32, 44, piel)
    l.dentro_de(96, 128, 32)
    for k in range(-5, 6):
        l.trazo([(60 + k * 14, 80), (140 + k * 14, 180)], rombo, 3, suave=False)
        l.trazo([(132 + k * 14, 80), (52 + k * 14, 180)], rombo, 3, suave=False)
    l.fuera()
    for x, y in ((86, 106), (106, 120), (86, 134), (106, 148), (96, 162)):
        l.circulo(x, y, 2.4, SOMBRA)
    # Las rodajas.
    for cx_, cy_ in ((166, 112), (164, 158)):
        l.circulo(cx_, cy_, 22, "#e8a21c")
        l.circulo(cx_, cy_, 18, oro)
        l.circulo(cx_, cy_, 6, "#e8a21c")
        for i in range(8):
            l.trazo([girar((cx_, cy_ - 8), (cx_, cy_), i * 45), girar((cx_, cy_ - 16), (cx_, cy_), i * 45)], "#fff2b0", 2, suave=False)


def guayaba(l: Lienzo) -> None:
    piel, rosa_ = "#c6e05a", "#ff8fa3"
    # La guayaba entera.
    l.forma([(60, 98), (74, 70), (102, 62), (126, 76), (132, 106), (118, 132), (88, 138), (66, 124)], piel)
    l.elipse(84, 84, 10, 6, "#e3f39a", -30)
    l.poligono([(96, 64), (92, 56), (100, 58), (104, 52), (106, 62)], SOMBRA)
    # La otra, partida: rosa por dentro con semillitas.
    l.circulo(156, 136, 40, piel)
    l.circulo(156, 136, 34, "#fff0e0")
    l.circulo(156, 136, 28, rosa_)
    l.circulo(156, 136, 16, "#ff6f8f")
    for i in range(10):
        l.circulo(*girar((156, 122), (156, 136), i * 36), 2, "#fff0e0")
    for i in range(5):
        l.circulo(*girar((156, 130), (156, 136), i * 72 + 18), 1.8, "#fff0e0")
    l.poligono(hoja((70, 140), (40, 168), 16), NOPAL)
    _estrellas(l, ((170, 66, 6), (62, 168, 4)))


def pitaya(l: Lienzo) -> None:
    rosa_, carne, escama = "#ff3f93", "#e8334f", LIMA
    # La entera, con sus escamas.
    l.forma([(56, 104), (66, 74), (92, 60), (118, 70), (128, 100), (118, 130), (90, 140), (64, 128)], rosa_)
    for x, y, g in ((70, 80, -50), (96, 66, 0), (120, 86, 50), (62, 112, -80), (126, 116, 80), (92, 100, -20),
                    (104, 126, 30), (80, 132, -30)):
        l.poligono(hoja((x, y), girar((x, y - 18), (x, y), g), 10), escama)
    # La partida: carne roja con semillas negras.
    l.forma([(126, 172), (124, 136), (140, 112), (168, 106), (192, 120), (198, 150), (180, 176), (150, 184)], rosa_)
    l.forma([(134, 166), (134, 138), (146, 120), (168, 116), (186, 128), (188, 152), (174, 170), (150, 176)], carne)
    for i, (x, y) in enumerate(((150, 132), (164, 126), (176, 136), (146, 148), (160, 142), (174, 152), (154, 160),
                                (168, 164), (182, 144), (142, 160))):
        l.elipse(x, y, 1.8, 2.6, NOCHE, i * 30)
    for x, y, g in ((126, 140, -70), (194, 128, 70), (188, 172, 120)):
        l.poligono(hoja((x, y), girar((x, y - 14), (x, y), g), 8), escama)
    _estrellas(l, ((178, 70, 6),))


# ------------------------------------------------------------------ árboles
# Siluetas contra el cielo: cada árbol con su forma y un cielo de color propio.

def _cielo(l: Lienzo, color: str, sol: tuple | None = None, suelo: str = "#3b2f6b") -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, color)
    if sol:
        l.circulo(*sol)
    l.forma([(20, 176), (80, 168), (160, 170), (230, 164), (230, 220), (10, 220)], suelo)
    # El recorte sigue abierto: el árbol entero queda dentro de la ventana.


def ahuehuete(l: Lienzo) -> None:
    _cielo(l, "#2a5a8a", (176, 64, 14, "#ffe0a3"))
    l = Escala(l, 0.84, 120, 176)
    tronco = "#3a2418"
    l.forma([(82, 176), (96, 140), (98, 110), (110, 96), (130, 96), (142, 110), (144, 140), (158, 176)], tronco)
    for rama in ([(104, 104), (82, 86), (66, 82)], [(136, 104), (158, 84), (176, 82)], [(120, 98), (120, 76)]):
        l.trazo(rama, tronco, 8)
    for x, y, r in ((70, 76, 22), (94, 60, 26), (124, 54, 30), (152, 62, 26), (174, 78, 20), (120, 80, 24), (86, 84, 16), (154, 86, 16)):
        l.circulo(x, y, r, "#1f6b4a")
    for x, y, r in ((96, 54, 12), (128, 46, 14), (156, 58, 10)):
        l.circulo(x, y, r, "#2f8f5f")
    for raiz in ([(90, 168), (70, 178)], [(150, 168), (172, 178)]):
        l.trazo(raiz, tronco, 7)


def ceiba(l: Lienzo) -> None:
    _cielo(l, "#3f8fe6", None, "#2f6b3a")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#b9a68f"
    l.forma([(106, 176), (112, 120), (116, 74), (124, 74), (128, 120), (134, 176)], tronco)
    for base in ((104, 176), (136, 176)):  # contrafuertes
        l.poligono([base, (120, 130), (base[0] + (-12 if base[0] < 120 else 12), 178)], tronco)
    for rama in ([(120, 80), (80, 64), (52, 64)], [(120, 80), (160, 64), (188, 64)], [(120, 90), (96, 82)], [(120, 90), (146, 82)]):
        l.trazo(rama, tronco, 6)
    # La copa plana, como sombrilla.
    for x, y, rx, ry in ((76, 56, 30, 12), (120, 48, 40, 14), (164, 56, 30, 12), (120, 64, 66, 12)):
        l.elipse(x, y, rx, ry, "#2fae6a")
    for x, y in ((92, 46), (144, 46), (120, 40)):
        l.elipse(x, y, 16, 6, "#5edb8b")


def secuoya(l: Lienzo) -> None:
    _cielo(l, "#5fb4ff", (64, 60, 10, PAPEL), "#2f6b3a")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#a0442a"
    l.forma([(110, 180), (114, 60), (120, 34), (126, 60), (130, 180)], tronco)
    for y, ancho in ((44, 14), (62, 22), (82, 28), (102, 32), (122, 34)):
        l.elipse(CX, y, ancho, 10, "#1f6b4a")
    for y, ancho in ((52, 10), (72, 16), (92, 20), (112, 22)):
        l.elipse(CX - 4, y - 2, ancho * 0.6, 5, "#2f8f5f")
    # Árboles chiquitos a su lado, para la escala.
    for x, alto in ((62, 30), (82, 22), (160, 26), (180, 34)):
        l.poligono([(x, 172 - alto), (x - 10, 172), (x + 10, 172)], "#2f8f5f")
        l.trazo([(x, 172), (x, 178)], tronco, 3, suave=False)


def baobab(l: Lienzo) -> None:
    _cielo(l, "#ff8a4c", (164, 138, 30, "#ffc14d"), "#6b2a3a")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#3a2418"
    l.forma([(92, 178), (90, 130), (96, 92), (108, 80), (132, 80), (144, 92), (150, 130), (148, 178)], tronco)
    for rama in ([(102, 84), (84, 66), (72, 66)], [(110, 80), (104, 58), (96, 50)], [(124, 80), (128, 56), (138, 48)],
                 [(138, 84), (158, 66), (170, 68)], [(120, 80), (120, 60)]):
        l.trazo(rama, tronco, 7)
    for x, y in ((70, 62), (94, 46), (120, 54), (140, 44), (172, 64)):
        l.elipse(x, y, 14, 7, "#2f6b3a")


def jacaranda(l: Lienzo) -> None:
    _cielo(l, "#ffe0a3", None, "#5a8a4a")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#4a2a3a"
    l.forma([(110, 176), (114, 130), (116, 110), (124, 110), (126, 130), (130, 176)], tronco)
    for rama in ([(118, 124), (90, 98), (70, 90)], [(122, 124), (152, 98), (172, 92)], [(120, 116), (120, 80)]):
        l.trazo(rama, tronco, 7)
    for x, y, r in ((70, 82, 22), (96, 66, 26), (124, 56, 28), (152, 66, 26), (174, 84, 20), (120, 86, 22), (88, 92, 16), (152, 94, 16)):
        l.circulo(x, y, r, JACARANDA)
    for x, y, r in ((98, 58, 12), (128, 48, 13), (156, 60, 10), (76, 78, 9)):
        l.circulo(x, y, r, "#d4bcff")
    for x, y in ((70, 178), (90, 184), (150, 182), (170, 176), (110, 188), (132, 186), (60, 170), (182, 170)):
        l.circulo(x, y, 4, JACARANDA)  # pétalos en el suelo


def roble(l: Lienzo) -> None:
    _cielo(l, "#2fd6c3", None, "#2f6b3a")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#5a3418"
    l.forma([(104, 178), (108, 140), (112, 116), (128, 116), (132, 140), (136, 178)], tronco)
    for rama in ([(114, 124), (84, 104), (64, 102)], [(126, 124), (156, 104), (176, 102)], [(118, 120), (104, 96)], [(122, 120), (136, 96)]):
        l.trazo(rama, tronco, 8)
    for x, y, r in ((60, 96, 22), (84, 74, 28), (120, 62, 32), (156, 74, 28), (180, 96, 22), (100, 100, 22), (140, 100, 22)):
        l.circulo(x, y, r, "#1f6b4a")
    for x, y, r in ((84, 66, 12), (120, 52, 14), (156, 66, 12)):
        l.circulo(x, y, r, "#2f8f5f")
    for x, y in ((96, 92), (146, 90), (122, 80)):  # bellotas
        l.elipse(x, y + 3, 3.5, 4.5, CEMPASUCHIL)
        l.elipse(x, y - 1, 4.5, 2.4, SOMBRA)


def sauce_lloron(l: Lienzo) -> None:
    _cielo(l, "#30265a", (176, 60, 12, "#ffe0a3"), "#1f4a6b")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#3a2418"
    l.forma([(108, 160), (112, 110), (116, 80), (124, 80), (128, 110), (132, 160)], tronco)
    for rama in ([(118, 92), (92, 70)], [(122, 92), (148, 70)]):
        l.trazo(rama, tronco, 7)
    l.elipse(CX, 66, 58, 22, "#2f8f5f")
    for i in range(13):  # las ramas colgantes hasta el agua
        x = 66 + i * 9
        largo = 150 - abs(i - 6) * 8
        l.trazo([(x, 66), (x - 2, (66 + largo) / 2), (x + 1, largo)], "#5edb8b" if i % 2 else "#2fae6a", 6)
    for y, corrido in ((166, 0), (178, 10)):
        l.trazo([(60 + corrido, y), (90 + corrido, y - 3), (120 + corrido, y), (150 + corrido, y - 3), (174 + corrido, y)], TURQUESA, 3.5)


def olivo(l: Lienzo) -> None:
    _cielo(l, "#ffc14d", None, "#a8862a")
    l = Escala(l, 0.84, 120, 176)
    tronco = "#5a4a3a"
    # El tronco viejo y retorcido, partido en dos.
    l.trazo([(106, 178), (100, 150), (110, 128), (98, 104), (92, 86)], tronco, 16)
    l.trazo([(134, 178), (140, 150), (128, 128), (140, 108), (150, 88)], tronco, 14)
    l.trazo([(110, 128), (120, 118), (128, 128)], tronco, 10)
    l.circulo(120, 150, 7, "#3a2a1a")  # el hueco del tronco
    for x, y, rx, ry in ((76, 76, 30, 18), (114, 62, 34, 20), (156, 70, 32, 18), (96, 88, 22, 12), (146, 90, 22, 12)):
        l.elipse(x, y, rx, ry, "#7a8f4a")
    for x, y, g in ((70, 70, -20), (100, 56, 10), (130, 58, -10), (160, 64, 20), (90, 82, 0), (150, 84, 0), (118, 72, 15)):
        l.poligono(hoja((x, y), girar((x + 14, y), (x, y), g), 5), "#c4d68a")
    for x, y in ((84, 86), (140, 80), (110, 74)):
        l.circulo(x, y, 3.4, "#3a2f6b")  # aceitunas


registrar("most-beautiful-flower", ["mexican-marigold", "dahlia", "rose", "sunflower", "lotus-flower", "orchid", "poinsettia"], {
    "mexican-marigold": (TURQUESA, "Cempasúchil", "Three bright orange Mexican marigold flowers on their green stems.", cempasuchil),
    "rose": (LIMA, "Rosa", "An open red rose with its stem, leaves and thorns.", rosa),
    "orchid": (CEMPASUCHIL, "Orquídea", "A lilac orchid with a pink and yellow lip, clinging to a branch.", orquidea),
    "poinsettia": (JACARANDA, "Nochebuena", "A poinsettia with red star-shaped leaves and tiny yellow flowers in the center.", nochebuena),
})

registrar("best-fruit", ["mango", "avocado", "strawberry", "banana", "watermelon", "pineapple", "guava", "pitaya"], {
    "mango": (JACARANDA, "Mango", "A whole mango blushing red and another cut into yellow cubes.", mango),
    "banana": (CIELO, "Plátano", "A whole banana and another one half peeled.", platano),
    "pineapple": (ROSA, "Piña", "A whole pineapple with its green crown and two golden rings.", pina),
    "guava": (CEMPASUCHIL, "Guayaba", "A whole green guava and another split open, pink inside with seeds.", guayaba),
    "pitaya": (LIMA, "Pitaya", "A whole pink pitaya with green scales and another split open, red inside with black seeds.", pitaya),
})

registrar("most-majestic-tree", ["montezuma-cypress", "ceiba", "sequoia", "baobab", "jacaranda", "oak", "weeping-willow", "olive-tree"], {
    "montezuma-cypress": (CEMPASUCHIL, "Ahuehuete", "A Montezuma cypress with an enormous trunk and a dense crown, under the moon.", ahuehuete),
    "ceiba": (ROSA, "Ceiba", "A tall ceiba with buttress roots and a wide, flat crown against a blue sky.", ceiba),
    "sequoia": (LIMA, "Secuoya", "A towering sequoia with a red trunk beside much smaller trees.", secuoya),
    "baobab": (TURQUESA, "Baobab", "A thick-trunked baobab with short branches against the setting sun.", baobab),
    "jacaranda": (JACARANDA, "Jacaranda", "A jacaranda in bloom, with lilac petals on the ground.", jacaranda),
    "oak": (CEMPASUCHIL, "Roble", "A broad-crowned oak with acorns, against a turquoise sky.", roble),
    "weeping-willow": (LIMA, "Sauce llorón", "A weeping willow with long branches hanging over the water, under the moon.", sauce_lloron),
    "olive-tree": (ROSA, "Olivo", "An old olive tree with a twisted trunk and silvery leaves.", olivo),
})
