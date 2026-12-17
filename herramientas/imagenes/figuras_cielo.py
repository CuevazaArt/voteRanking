"""El cielo y la tabla periódica: figura-del-cielo-mas-bella, elemento-mas-fascinante."""

from __future__ import annotations

import math

from lienzo import (
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOCHE3, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA,
    TENUE, TURQUESA, Lienzo, girar, hoja,
)
from registro import registrar
from letras import escribir

CX, CY = 120.0, 110.0


def mezcla(a: str, b: str, t: float) -> str:
    """Color entre a y b (t=0 es a, t=1 es b)."""
    ca = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    cb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(ca, cb))


def _polvo(l: Lienzo, semilla: int, cuantas: int = 34) -> None:
    """Estrellitas de fondo, siempre en el mismo lugar para cada figura."""
    x = semilla * 7919 % 9973
    for _ in range(cuantas):
        x = (x * 1103515245 + 12345) % 2147483648
        a = x % 360
        x = (x * 1103515245 + 12345) % 2147483648
        d = 14 + (x % 1000) / 1000 * 68
        px, py = CX + d * math.cos(math.radians(a)), CY + d * math.sin(math.radians(a))
        l.circulo(px, py, 0.8 + (x % 7) / 7 * 0.9, mezcla(TENUE, NOCHE, 0.35))


def _cielo_noche(l: Lienzo, semilla: int, tono: str = "#1d1840") -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, tono)
    _polvo(l, semilla)


def estrella(l: Lienzo, x: float, y: float, r: float, color: str = PAPEL) -> None:
    """Una estrella brillante: halo, cuatro puntas y centro blanco."""
    l.circulo(x, y, r * 1.9, mezcla(color, "#1d1840", 0.72))
    l.circulo(x, y, r * 1.2, mezcla(color, "#1d1840", 0.45))
    l.destello(x, y, r * 2.4, color)
    l.circulo(x, y, r * 0.55, PAPEL)


def _lineas(l: Lienzo, puntos, pares, color=JACARANDA, ancho=3.2) -> None:
    for a, b in pares:
        l.trazo([puntos[a], puntos[b]], color, ancho, suave=False)


# ------------------------------------------------------------------ cielo

def orion(l: Lienzo) -> None:
    _cielo_noche(l, 1)
    p = dict(cab=(122, 46), bet=(88, 66), bel=(152, 70), aln=(106, 110), alm=(120, 105), mint=(134, 100),
             saiph=(92, 160), rig=(152, 156))
    l.elipse(120, 138, 9, 14, mezcla(ROSA, "#1d1840", 0.55))  # la nebulosa de la espada
    _lineas(l, p, [("cab", "bet"), ("cab", "bel"), ("bet", "aln"), ("bel", "mint"), ("aln", "alm"), ("alm", "mint"),
                   ("aln", "saiph"), ("mint", "rig")])
    for x, y in ((119, 126), (120, 136), (121, 146)):
        l.circulo(x, y, 2.2, PAPEL)
    estrella(l, *p["bet"], 6, MANDARINA)
    estrella(l, *p["rig"], 6, CIELO)
    for k in ("bel", "saiph"):
        estrella(l, *p[k], 4.4, PAPEL)
    for k in ("aln", "alm", "mint"):
        estrella(l, *p[k], 4.2, "#cfe4ff")
    estrella(l, *p["cab"], 2.8, PAPEL)


def osa_mayor(l: Lienzo) -> None:
    _cielo_noche(l, 2)
    p = dict(dub=(166, 80), mer=(170, 116), phe=(134, 128), meg=(128, 94), ali=(98, 90), miz=(72, 82), alk=(46, 96))
    _lineas(l, p, [("dub", "mer"), ("mer", "phe"), ("phe", "meg"), ("meg", "dub"), ("meg", "ali"), ("ali", "miz"), ("miz", "alk")],
            TURQUESA)
    for k, v in p.items():
        estrella(l, *v, 5.0 if k in ("dub", "ali", "alk") else 4.2, CEMPASUCHIL if k == "dub" else PAPEL)
    l.circulo(76, 76, 1.8, PAPEL)  # Alcor, la compañera de Mizar


def casiopea(l: Lienzo) -> None:
    _cielo_noche(l, 3)
    p = [(48, 90), (82, 132), (116, 102), (150, 138), (186, 94)]
    _lineas(l, dict(enumerate(p)), [(0, 1), (1, 2), (2, 3), (3, 4)], ROSA, 3.6)
    for i, v in enumerate(p):
        estrella(l, *v, 5.2 if i in (1, 2) else 4.4, CEMPASUCHIL if i == 1 else PAPEL)


def escorpio(l: Lienzo) -> None:
    _cielo_noche(l, 4)
    p = dict(g1=(154, 44), g2=(170, 58), g3=(178, 76), cab=(156, 74), ant=(136, 94), c1=(124, 114), c2=(114, 134),
             c3=(110, 154), c4=(120, 170), c5=(140, 176), c6=(158, 168), agu=(166, 152), agu2=(176, 160))
    _lineas(l, p, [("g1", "cab"), ("g2", "cab"), ("g3", "cab"), ("cab", "ant"), ("ant", "c1"), ("c1", "c2"), ("c2", "c3"),
                   ("c3", "c4"), ("c4", "c5"), ("c5", "c6"), ("c6", "agu"), ("c6", "agu2")], LIMA, 3.8)
    for k, v in p.items():
        if k == "ant":
            continue
        if k in ("agu", "agu2", "g2"):
            estrella(l, *v, 4.4, PAPEL)
        else:
            l.circulo(*v, 4.2, mezcla(PAPEL, "#1d1840", 0.6))
            l.circulo(*v, 2.6, PAPEL)
    estrella(l, *p["ant"], 7, SANDIA)


def cruz_del_sur(l: Lienzo) -> None:
    _cielo_noche(l, 5, "#17204a")
    p = dict(gac=(118, 48), acr=(124, 168), mim=(78, 102), del_=(160, 96), imai=(146, 126))
    _lineas(l, p, [("gac", "acr"), ("mim", "del_")], CEMPASUCHIL, 3.4)
    estrella(l, *p["gac"], 5.6, MANDARINA)
    estrella(l, *p["acr"], 6.6, CIELO)
    estrella(l, *p["mim"], 5.6, "#cfe4ff")
    estrella(l, *p["del_"], 4.6, PAPEL)
    estrella(l, *p["imai"], 2.8, PAPEL)


def pleyades(l: Lienzo) -> None:
    _cielo_noche(l, 6, "#151a3e")
    for x, y, r in ((120, 110, 62), (114, 104, 44)):
        l.circulo(x, y, r, mezcla(CIELO, "#151a3e", 0.86 if r > 50 else 0.8))
    estrellas = [(98, 86, 6.2), (130, 76, 5.2), (152, 100, 5.0), (120, 106, 6.8), (142, 126, 5.4), (100, 128, 5.0),
                 (126, 146, 4.2), (80, 108, 3.4), (162, 140, 3.0)]
    for x, y, r in estrellas:
        estrella(l, x, y, r, "#a8d4ff")


def via_lactea(l: Lienzo) -> None:
    _cielo_noche(l, 7, "#16123a")
    # La banda: nubes de círculos encimados, de lo tenue a lo brillante, sobre una diagonal.
    def punto(t, ola):
        return 20 + 210 * t + ola * 0.7, 206 - 200 * t + ola * 0.7
    for r0, color, n in ((40, "#241c52", 26), (27, "#3b3080", 30), (17, "#5c4ba8", 34), (9, "#8c78d0", 38), (4, "#c9bbf2", 40)):
        for i in range(n):
            t = i / (n - 1)
            ola = math.sin(t * 9.0 + r0) * r0 * 0.28
            x, y = punto(t, ola)
            l.circulo(x, y, r0 * (0.82 + 0.3 * math.sin(i * 2.3 + r0)), color)
    # Polvo oscuro que la parte.
    for i in range(9):
        t = 0.18 + i * 0.075
        x, y = punto(t, -6 + 4 * math.sin(i * 1.7))
        l.elipse(x, y, 9 - abs(i - 4) * 0.8, 3.4, "#2a2160", -44)
    x = 4242
    for _ in range(46):
        x = (x * 1103515245 + 12345) % 2147483648
        t = (x % 1000) / 1000
        x = (x * 1103515245 + 12345) % 2147483648
        off = ((x % 1000) / 1000 - 0.5) * 50
        px, py = punto(t, off)
        l.circulo(px, py, 0.8 + (x % 5) * 0.3, PAPEL)
    for x_, y_, r_ in ((156, 70, 7), (100, 128, 5), (128, 102, 6), (70, 98, 4), (176, 118, 4)):
        l.destello(x_, y_, r_)
    # Un cerro y un nopal en primer plano, para que se sienta el cielo encima.
    l.forma([(20, 176), (70, 160), (120, 168), (170, 150), (230, 166), (230, 220), (10, 220)], "#0f0b24")
    l.elipse(96, 150, 8, 14, "#0f0b24")
    l.elipse(84, 138, 6, 10, "#0f0b24", -24)
    l.elipse(108, 134, 6, 10, "#0f0b24", 24)
    l.elipse(96, 130, 6, 10, "#0f0b24")


registrar("loveliest-night-sky-sight", ["orion", "big-dipper", "cassiopeia", "scorpius", "southern-cross", "pleiades", "milky-way"], {
    "orion": (TURQUESA, "Orión", "A star map of Orion: a reddish star at one shoulder, a bluish star at one foot and three stars in a row for his belt.", orion),
    "big-dipper": (ROSA, "Osa Mayor", "A star map of the Big Dipper: seven stars joined in the shape of a ladle.", osa_mayor),
    "cassiopeia": (LIMA, "Casiopea", "A star map of Cassiopeia: five bright stars joined in the shape of a W.", casiopea),
    "scorpius": (JACARANDA, "Escorpio", "A star map of Scorpius: claws at the top, a big red star at its heart and a long tail curling into a stinger.", escorpio),
    "southern-cross": (MANDARINA, "Cruz del Sur", "A star map of the Southern Cross: four bright stars in the shape of a cross and a fainter fifth one.", cruz_del_sur),
    "pleiades": (CEMPASUCHIL, "Pléyades", "The Pleiades: a tight cluster of blue-white stars wrapped in a soft blue haze.", pleyades),
    "milky-way": (TURQUESA, "Vía Láctea", "The bright band of the Milky Way crossing the night sky above a dark hill with a cactus.", via_lactea),
})


# ------------------------------------------------------------------ elementos

def _casilla(l: Lienzo, simbolo: str, color: str, alto: float = 34) -> None:
    """Una casilla de la tabla periódica con su símbolo, arriba a la izquierda de la ventana."""
    x0, y0, x1, y1, r = 66, 52, 138, 124, 10
    pts = []
    for cx_, cy_, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        pts += [(cx_ + r * math.cos(math.radians(a0 + i * 15)), cy_ + r * math.sin(math.radians(a0 + i * 15))) for i in range(7)]
    sombra = [(x + 4, y + 5) for x, y in pts]
    l.poligono(sombra, "#0f0b24")
    l.poligono(pts, color)
    l.trazo([(x0 + 12, y0 + 12), (x0 + 22, y0 + 12)], mezcla(color, NOCHE, 0.55), 3, suave=False)  # la línea del número
    escribir(l, simbolo, (x0 + x1) / 2, (y0 + y1) / 2 - alto * 0.42, alto, NOCHE, alto * 0.15)


def _fondo_elemento(l: Lienzo, tono: str = "#221b48") -> None:
    l.dentro_de(CX, CY, 86)
    l.circulo(CX, CY, 86, tono)
    l.fuera()


def hidrogeno(l: Lienzo) -> None:
    _fondo_elemento(l)
    l.dentro_de(CX, CY, 86)
    for r, t in ((44, 0.86), (32, 0.72), (22, 0.5)):
        l.circulo(158, 150, r, mezcla(CEMPASUCHIL, "#221b48", t))
    l.fuera()
    for g in range(0, 360, 45):
        a, b = girar((158, 150 - 18), (158, 150), g), girar((158, 150 - 30), (158, 150), g)
        l.trazo([a, b], "#ffe08a", 3)
    l.destello(158, 150, 26, CEMPASUCHIL)
    l.circulo(158, 150, 9, "#fff4c8")
    _casilla(l, "H", TURQUESA, 40)
    for x, y, r in ((170, 70, 5), (60, 150, 4), (150, 186, 3)):
        l.destello(x, y, r)


def helio(l: Lienzo) -> None:
    _fondo_elemento(l)
    l.trazo([(156, 172), (150, 186), (160, 196)], TENUE, 2.2)
    l.trazo([(170, 136), (162, 156), (156, 172)], TENUE, 2.2)
    l.elipse(170, 100, 24, 29, ROSA)
    l.poligono([(164, 128), (176, 128), (170, 136)], ROSA)
    l.elipse(161, 90, 5.5, 10, "#ff9fcd", -20)
    _casilla(l, "He", JACARANDA)
    for x, y, r in ((190, 140, 4), (100, 158, 5), (60, 140, 3)):
        l.destello(x, y, r)


def carbono(l: Lienzo) -> None:
    _fondo_elemento(l)
    # Un lápiz recargado.
    l.poligono([(84, 178), (150, 136), (158, 148), (92, 190)], CEMPASUCHIL)
    l.poligono([(84, 178), (92, 190), (74, 192)], "#f2d3a2")
    l.poligono([(78, 186), (80, 190), (74, 192)], NOCHE3)
    l.poligono([(150, 136), (158, 148), (166, 143), (158, 131)], ROSA)
    # Un diamante tallado.
    d = [(160, 124), (186, 124), (196, 136), (173, 168), (150, 136)]
    l.poligono(d, "#8ff0e4")
    l.poligono([(160, 124), (173, 124), (166, 136), (150, 136)], "#c8fff7")
    l.poligono([(166, 136), (180, 136), (173, 168)], TURQUESA)
    l.poligono([(180, 136), (196, 136), (173, 168)], "#5fd8cb")
    l.destello(190, 118, 7)
    _casilla(l, "C", LIMA, 40)


def oxigeno(l: Lienzo) -> None:
    _fondo_elemento(l)
    l.forma([(160, 186), (140, 172), (138, 150), (150, 128), (156, 110), (170, 132), (182, 120), (186, 150), (180, 174)], MANDARINA)
    l.forma([(162, 184), (150, 172), (152, 154), (162, 140), (168, 154), (176, 148), (176, 170)], CEMPASUCHIL)
    l.elipse(164, 172, 7, 10, "#ffe08a")
    for x, y, r in ((106, 160, 9), (88, 176, 6), (122, 184, 5), (190, 96, 6), (78, 146, 4)):
        l.circulo(x, y, r, CIELO)
        l.circulo(x, y, r - 2.2, "#221b48")
        l.circulo(x - r * 0.35, y - r * 0.35, r * 0.22, PAPEL)
    _casilla(l, "O", CIELO, 40)


def hierro(l: Lienzo) -> None:
    _fondo_elemento(l)
    gris, claro, oscuro = "#8a8fb0", "#b7bbd6", "#5a5e80"
    # Yunque.
    l.poligono([(112, 156), (178, 156), (178, 148), (196, 140), (196, 136), (102, 136), (92, 146), (112, 148)], gris)
    l.poligono([(102, 136), (196, 136), (196, 140), (104, 141)], claro)
    l.poligono([(132, 156), (160, 156), (166, 176), (126, 176)], oscuro)
    l.poligono([(118, 176), (174, 176), (178, 186), (114, 186)], gris)
    # Martillo.
    l.trazo([(150, 128), (186, 98)], "#a0663a", 6)
    l.poligono([(176, 92), (196, 110), (204, 102), (184, 84)], oscuro)
    l.poligono([(184, 84), (204, 102), (206, 99), (186, 81)], claro)
    for x, y, r in ((128, 124, 5), (116, 128, 3), (140, 120, 3)):
        l.destello(x, y, r, CEMPASUCHIL)
    _casilla(l, "Fe", MANDARINA)


def oro(l: Lienzo) -> None:
    _fondo_elemento(l)
    l.forma([(132, 168), (138, 146), (156, 134), (178, 138), (194, 152), (190, 176), (168, 186), (146, 184)], SOMBRA)
    l.forma([(134, 164), (140, 146), (156, 136), (176, 140), (190, 152), (186, 172), (166, 180), (146, 178)], CEMPASUCHIL)
    l.forma([(146, 154), (156, 144), (172, 146), (164, 158)], "#ffe08a")
    l.forma([(168, 166), (178, 160), (182, 168), (174, 174)], "#d99014")
    for x, y, r in ((190, 126, 9), (128, 140, 6), (176, 192, 5)):
        l.destello(x, y, r, "#ffe9a8")
    _casilla(l, "Au", CEMPASUCHIL)


def plata(l: Lienzo) -> None:
    _fondo_elemento(l)
    marco, cara = "#c9cde4", "#7d86b8"
    l.trazo([(146, 168), (126, 196)], marco, 9)
    l.circulo(126, 196, 6, marco)
    l.circulo(166, 140, 32, marco)
    l.circulo(166, 140, 25, cara)
    l.poligono([(150, 128), (160, 116), (166, 120), (154, 134)], "#c5d3ff")
    l.poligono([(170, 160), (182, 146), (184, 152), (174, 164)], "#a5b3ef")
    for g in range(0, 360, 30):
        l.circulo(*girar((166, 140 - 29), (166, 140), g), 2, "#eef0ff")
    l.destello(196, 116, 6)
    _casilla(l, "Ag", TENUE)


def mercurio(l: Lienzo) -> None:
    _fondo_elemento(l)
    for x, y, rx, ry in ((158, 162, 26, 12), (186, 140, 10, 6), (124, 178, 11, 6), (172, 186, 7, 4), (140, 140, 6, 4)):
        l.elipse(x, y + ry * 0.4, rx, ry, "#4a4f78")
        l.elipse(x, y, rx, ry, "#b9bfdc")
        l.elipse(x - rx * 0.3, y - ry * 0.35, rx * 0.4, ry * 0.32, PAPEL)
    l.destello(196, 120, 6)
    _casilla(l, "Hg", "#9fb0d6")


def silicio(l: Lienzo) -> None:
    _fondo_elemento(l)
    l.dentro_de(CX, CY, 86)
    l.forma([(80, 200), (110, 168), (140, 180), (170, 164), (210, 190), (210, 220), (70, 220)], "#e8c37a")
    l.forma([(96, 200), (124, 180), (150, 190), (176, 178), (206, 200), (206, 220), (90, 220)], "#d4a85a")
    l.fuera()
    for x, y in ((110, 186), (130, 192), (160, 186), (186, 194), (146, 200)):
        l.circulo(x, y, 1.6, "#fff0c8")
    # Un chip con sus patitas.
    l.poligono([(152, 116), (190, 116), (190, 154), (152, 154)], "#3b3470")
    for i in range(4):
        o = 122 + i * 9
        for a, b in (((152, o), (144, o)), ((190, o), (198, o)), ((o + 30, 116), (o + 30, 108)), ((o + 30, 154), (o + 30, 162))):
            l.trazo([a, b], "#c9cde4", 3, suave=False)
    l.poligono([(160, 124), (182, 124), (182, 146), (160, 146)], NOPAL)
    l.trazo([(166, 135), (176, 135)], "#2a6b45", 3, suave=False)
    _casilla(l, "Si", NOPAL)


def uranio(l: Lienzo) -> None:
    _fondo_elemento(l)
    l.dentro_de(CX, CY, 86)
    for r, t in ((46, 0.84), (36, 0.7), (28, 0.52)):
        l.circulo(160, 156, r, mezcla(LIMA, "#221b48", t))
    l.fuera()
    l.forma([(136, 170), (140, 148), (156, 136), (178, 140), (186, 158), (178, 176), (154, 180)], "#5d7a2a")
    l.forma([(142, 164), (146, 150), (158, 142), (174, 146), (180, 158), (172, 170), (154, 172)], LIMA)
    for x, y, r in ((156, 152, 4), (168, 162, 3), (150, 164, 2.4)):
        l.circulo(x, y, r, "#efffb0")
    _casilla(l, "U", LIMA, 40)


registrar("most-fascinating-element", ["hydrogen", "helium", "carbon", "oxygen", "iron", "gold", "silver", "mercury-element", "silicon", "uranium"], {
    "hydrogen": (ROSA, "Hidrógeno", "The hydrogen square of the periodic table, marked H, beside a shining star.", hidrogeno),
    "helium": (CEMPASUCHIL, "Helio", "The helium square of the periodic table, marked He, beside a pink balloon floating up.", helio),
    "carbon": (JACARANDA, "Carbono", "The carbon square of the periodic table, marked C, with a pencil and a cut diamond.", carbono),
    "oxygen": (LIMA, "Oxígeno", "The oxygen square of the periodic table, marked O, with a flame and air bubbles.", oxigeno),
    "iron": (TURQUESA, "Hierro", "The iron square of the periodic table, marked Fe, with an anvil, a hammer and sparks.", hierro),
    "gold": (JACARANDA, "Oro", "The gold square of the periodic table, marked Au, with a shining gold nugget.", oro),
    "silver": (ROSA, "Plata", "The silver square of the periodic table, marked Ag, with an old hand mirror.", plata),
    "mercury-element": (MANDARINA, "Mercurio", "The mercury square of the periodic table, marked Hg, with round drops of liquid metal.", mercurio),
    "silicon": (CEMPASUCHIL, "Silicio", "The silicon square of the periodic table, marked Si, with a pile of sand and a chip.", silicio),
    "uranium": (TURQUESA, "Uranio", "The uranium square of the periodic table, marked U, with a rock that glows faintly green.", uranio),
})
