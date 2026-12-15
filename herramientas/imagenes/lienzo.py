"""Lienzo de papel picado: dibuja una vez y saca dos cosas iguales.

- El SVG que usa la web (frontend/public/postulados/<slug>.svg).
- Una vista PNG para revisar el dibujo sin abrir un navegador (necesita
  Pillow; solo se usa con --vista).

Todas las imágenes comparten la misma hoja: papel de color con orilla en
ondas, recortes en el marco y una ventana redonda donde va la figura. Las
figuras se arman con piezas planas, como papel recortado con tijera.
"""

from __future__ import annotations

import math

# Los colores de la identidad "Verbena" (los mismos de frontend/lib/verbena.ts).
NOCHE = "#1a1430"
NOCHE3 = "#30265a"
PAPEL = "#fff4e4"
TENUE = "#c4b9dd"
CEMPASUCHIL = "#ffb52e"
SOMBRA = "#a86a00"
ROSA = "#ff5fa8"
TURQUESA = "#2fd6c3"
JACARANDA = "#b794ff"
LIMA = "#bde84a"
# Vecinos de la paleta de las gráficas (frontend/lib/palette.ts).
CIELO = "#5fb4ff"
MANDARINA = "#ff8a4c"
SANDIA = "#ff7a7a"
NOPAL = "#5edb8b"

LADO = 240
CENTRO = (120.0, 110.0)
VENTANA = 86.0

Punto = tuple[float, float]


def _n(valor: float) -> str:
    texto = f"{valor:.1f}"
    return texto[:-2] if texto.endswith(".0") else texto


def _hex(color: str) -> tuple[int, int, int, int]:
    n = int(color[1:], 16)
    return ((n >> 16) & 255, (n >> 8) & 255, n & 255, 255)


def girar(p: Punto, centro: Punto, grados: float) -> Punto:
    a = math.radians(grados)
    dx, dy = p[0] - centro[0], p[1] - centro[1]
    return (centro[0] + dx * math.cos(a) - dy * math.sin(a), centro[1] + dx * math.sin(a) + dy * math.cos(a))


def espejo(puntos: list[Punto], eje: float = CENTRO[0]) -> list[Punto]:
    """Los mismos puntos, reflejados de izquierda a derecha."""
    return [(2 * eje - x, y) for x, y in puntos]


def arco(cx: float, cy: float, rx: float, ry: float, desde: float, hasta: float, giro: float = 0, pasos: int = 40) -> list[Punto]:
    """Puntos de un arco de elipse; los ángulos van en grados, con y hacia abajo."""
    puntos = []
    for i in range(pasos + 1):
        a = math.radians(desde + (hasta - desde) * i / pasos)
        puntos.append(girar((cx + rx * math.cos(a), cy + ry * math.sin(a)), (cx, cy), giro))
    return puntos


def hoja(base: Punto, punta: Punto, ancho: float, pasos: int = 14, panza: float = 0.8) -> list[Punto]:
    """Un pétalo u hoja con las dos puntas afiladas, de `base` a `punta`."""
    dx, dy = punta[0] - base[0], punta[1] - base[1]
    largo = math.hypot(dx, dy) or 1
    nx, ny = -dy / largo, dx / largo
    ida, vuelta = [], []
    for i in range(pasos + 1):
        t = i / pasos
        w = ancho / 2 * math.sin(math.pi * t) ** panza
        x, y = base[0] + dx * t, base[1] + dy * t
        ida.append((x + nx * w, y + ny * w))
        vuelta.append((x - nx * w, y - ny * w))
    return ida + vuelta[-2:0:-1]


def _tramos(puntos: list[Punto], cerrada: bool) -> list[tuple[Punto, Punto, Punto, Punto]]:
    """Curva suave (Catmull-Rom) por los puntos, como tramos de Bézier cúbica."""
    n = len(puntos)
    tramos = []
    ultimo = n if cerrada else n - 1
    for i in range(ultimo):
        p0 = puntos[(i - 1) % n] if cerrada or i > 0 else puntos[i]
        p1 = puntos[i]
        p2 = puntos[(i + 1) % n]
        p3 = puntos[(i + 2) % n] if cerrada or i + 2 < n else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        tramos.append((p1, c1, c2, p2))
    return tramos


def _muestra(tramos, pasos: int = 12) -> list[Punto]:
    puntos = [tramos[0][0]]
    for p1, c1, c2, p2 in tramos:
        for i in range(1, pasos + 1):
            t = i / pasos
            u = 1 - t
            puntos.append((
                u ** 3 * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p2[0],
                u ** 3 * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p2[1],
            ))
    return puntos


def _camino(tramos, cerrada: bool) -> str:
    d = f"M{_n(tramos[0][0][0])} {_n(tramos[0][0][1])}"
    for _, c1, c2, p2 in tramos:
        d += f"C{_n(c1[0])} {_n(c1[1])} {_n(c2[0])} {_n(c2[1])} {_n(p2[0])} {_n(p2[1])}"
    return d + ("Z" if cerrada else "")


def _recto(puntos: list[Punto], cerrada: bool) -> str:
    d = "M" + "L".join(f"{_n(x)} {_n(y)}" for x, y in puntos)
    return d + ("Z" if cerrada else "")


# La hoja de papel: esquinas redondas arriba y cinco ondas abajo.
_ONDAS = 5
_IZQ, _DER, _ARRIBA, _ABAJO = 10.0, 230.0, 8.0, 214.0
_RADIO_ONDA = (_DER - _IZQ) / (_ONDAS * 2)


def camino_de_la_hoja() -> str:
    """El contorno de la hoja, igual en todas las imágenes y en el emblema de la web."""
    d = f"M{_n(_IZQ)} 18Q{_n(_IZQ)} {_n(_ARRIBA)} 20 {_n(_ARRIBA)}H220Q{_n(_DER)} {_n(_ARRIBA)} {_n(_DER)} 18V{_n(_ABAJO)}"
    for i in range(_ONDAS):
        x = _DER - (i + 1) * 2 * _RADIO_ONDA
        d += f"A{_n(_RADIO_ONDA)} {_n(_RADIO_ONDA)} 0 0 1 {_n(x)} {_n(_ABAJO)}"
    return d + "Z"


def _puntos_de_la_hoja() -> list[Punto]:
    puntos = [(_IZQ, 18), (11, 12), (14, 9), (20, _ARRIBA), (220, _ARRIBA), (226, 9), (229, 12), (_DER, 18), (_DER, _ABAJO)]
    for i in range(_ONDAS):
        cx = _DER - (2 * i + 1) * _RADIO_ONDA
        puntos += arco(cx, _ABAJO, _RADIO_ONDA, _RADIO_ONDA, 0, 180, pasos=24)[1:]
    return puntos


def recortes_del_marco() -> list[tuple[str, float, float, float]]:
    """Los recortes del marco: (forma, x, y, tamaño). Se ve el fondo a través de ellos."""
    recortes: list[tuple[str, float, float, float]] = []
    for x, y in ((32, 30), (208, 30), (30, 190), (210, 190)):
        recortes.append(("circulo", x, y, 4))
        for dx, dy in ((0, -9), (9, 0), (0, 9), (-9, 0)):
            recortes.append(("circulo", x + dx, y + dy, 3))
    for x in (76, 164):
        recortes.append(("rombo", x, 21, 6))
    for x in (21.5, 218.5):
        recortes.append(("rombo", x, 110, 6))
    for i in range(_ONDAS):
        recortes.append(("circulo", _IZQ + (2 * i + 1) * _RADIO_ONDA, 219, 5))
    return recortes


class Lienzo:
    """Junta las piezas en orden; la de arriba tapa a la de abajo."""

    def __init__(self) -> None:
        self.piezas: list[tuple] = []
        self._recorte: tuple[float, float, float] | None = None

    # -- Recorte: lo que se dibuje dentro solo se ve en ese círculo. --
    def dentro_de(self, cx: float, cy: float, r: float) -> "Lienzo":
        self._recorte = (cx, cy, r)
        return self

    def fuera(self) -> "Lienzo":
        self._recorte = None
        return self

    def _pon(self, tipo: str, *datos) -> None:
        self.piezas.append((tipo, self._recorte, *datos))

    # -- Piezas --
    def circulo(self, cx: float, cy: float, r: float, color: str) -> None:
        self._pon("circulo", cx, cy, r, color)

    def elipse(self, cx: float, cy: float, rx: float, ry: float, color: str, giro: float = 0) -> None:
        self._pon("poligono", arco(cx, cy, rx, ry, 0, 360, giro, pasos=48)[:-1], color, ("elipse", cx, cy, rx, ry, giro))

    def poligono(self, puntos: list[Punto], color: str) -> None:
        self._pon("poligono", list(puntos), color, None)

    def forma(self, puntos: list[Punto], color: str) -> None:
        """Una pieza cerrada de orilla suave que pasa por los puntos."""
        tramos = _tramos(list(puntos), True)
        self._pon("poligono", _muestra(tramos)[:-1], color, ("camino", _camino(tramos, True)))

    def trazo(self, puntos: list[Punto], color: str, ancho: float, suave: bool = True) -> None:
        """Una tira de papel: línea gruesa con las puntas redondas."""
        puntos = list(puntos)
        if suave and len(puntos) > 2:
            tramos = _tramos(puntos, False)
            self._pon("trazo", _muestra(tramos), color, ancho, _camino(tramos, False))
        else:
            self._pon("trazo", puntos, color, ancho, _recto(puntos, False))

    def destello(self, cx: float, cy: float, r: float, color: str = PAPEL) -> None:
        """Una estrellita de cuatro puntas."""
        k = r * 0.28
        self.poligono([(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k),
                       (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)], color)

    # -- Salidas --
    def svg(self, color_de_hoja: str, titulo: str) -> str:
        cx, cy = CENTRO
        agujeros = f"M{_n(cx + VENTANA)} {_n(cy)}A{_n(VENTANA)} {_n(VENTANA)} 0 1 0 {_n(cx - VENTANA)} {_n(cy)}A{_n(VENTANA)} {_n(VENTANA)} 0 1 0 {_n(cx + VENTANA)} {_n(cy)}Z"
        for forma, x, y, t in recortes_del_marco():
            if forma == "circulo":
                agujeros += f"M{_n(x + t)} {_n(y)}A{_n(t)} {_n(t)} 0 1 0 {_n(x - t)} {_n(y)}A{_n(t)} {_n(t)} 0 1 0 {_n(x + t)} {_n(y)}Z"
            else:
                agujeros += f"M{_n(x)} {_n(y - t)}L{_n(x + t)} {_n(y)}L{_n(x)} {_n(y + t)}L{_n(x - t)} {_n(y)}Z"
        partes = [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {LADO} {LADO}">',
            f"<title>{titulo}</title>",
            f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{_n(VENTANA + 1)}" fill="{NOCHE}"/>',
            f'<path fill="{color_de_hoja}" fill-rule="evenodd" d="{camino_de_la_hoja()}{agujeros}"/>',
        ]
        recortes: dict[tuple, str] = {}
        definiciones = []
        cuerpo = []
        abierto: tuple | None = None
        for tipo, recorte, *datos in self.piezas:
            if recorte != abierto:
                if abierto is not None:
                    cuerpo.append("</g>")
                if recorte is not None:
                    if recorte not in recortes:
                        recortes[recorte] = f"r{len(recortes) + 1}"
                        definiciones.append(
                            f'<clipPath id="{recortes[recorte]}"><circle cx="{_n(recorte[0])}" cy="{_n(recorte[1])}" r="{_n(recorte[2])}"/></clipPath>')
                    cuerpo.append(f'<g clip-path="url(#{recortes[recorte]})">')
                abierto = recorte
            if tipo == "circulo":
                x, y, r, color = datos
                cuerpo.append(f'<circle cx="{_n(x)}" cy="{_n(y)}" r="{_n(r)}" fill="{color}"/>')
            elif tipo == "poligono":
                puntos, color, fino = datos
                if fino and fino[0] == "elipse":
                    _, x, y, rx, ry, giro = fino
                    vuelta = f' transform="rotate({_n(giro)} {_n(x)} {_n(y)})"' if giro else ""
                    cuerpo.append(f'<ellipse cx="{_n(x)}" cy="{_n(y)}" rx="{_n(rx)}" ry="{_n(ry)}" fill="{color}"{vuelta}/>')
                elif fino:
                    cuerpo.append(f'<path fill="{color}" d="{fino[1]}"/>')
                else:
                    cuerpo.append(f'<path fill="{color}" d="{_recto(puntos, True)}"/>')
            else:
                _, color, ancho, d = datos
                cuerpo.append(
                    f'<path fill="none" stroke="{color}" stroke-width="{_n(ancho)}" stroke-linecap="round" stroke-linejoin="round" d="{d}"/>')
        if abierto is not None:
            cuerpo.append("</g>")
        if definiciones:
            partes.append("<defs>" + "".join(definiciones) + "</defs>")
        return "\n".join(partes + cuerpo + ["</svg>"]) + "\n"

    def png(self, color_de_hoja: str, lado: int = 320):
        """La misma imagen como PNG (Pillow). Solo para revisar el dibujo."""
        from PIL import Image, ImageChops, ImageDraw

        k = 4 * lado / LADO  # se pinta cuatro veces más grande y se reduce: orillas lisas
        grande = int(LADO * k)
        esc = lambda puntos: [(x * k, y * k) for x, y in puntos]  # noqa: E731
        caja = lambda x, y, r: [(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k]  # noqa: E731

        imagen = Image.new("RGBA", (grande, grande), (0, 0, 0, 0))
        pincel = ImageDraw.Draw(imagen)
        pincel.polygon(esc(_puntos_de_la_hoja()), fill=_hex(color_de_hoja))
        pincel.ellipse(caja(*CENTRO, VENTANA), fill=_hex(NOCHE))
        for forma, x, y, t in recortes_del_marco():
            if forma == "circulo":
                pincel.ellipse(caja(x, y, t), fill=(0, 0, 0, 0))
            else:
                pincel.polygon(esc([(x, y - t), (x + t, y), (x, y + t), (x - t, y)]), fill=(0, 0, 0, 0))

        for tipo, recorte, *datos in self.piezas:
            capa = Image.new("RGBA", (grande, grande), (0, 0, 0, 0))
            pincel = ImageDraw.Draw(capa)
            if tipo == "circulo":
                x, y, r, color = datos
                pincel.ellipse(caja(x, y, r), fill=_hex(color))
            elif tipo == "poligono":
                puntos, color, _ = datos
                pincel.polygon(esc(puntos), fill=_hex(color))
            else:
                puntos, color, ancho, _ = datos
                pincel.line(esc(puntos), fill=_hex(color), width=max(1, round(ancho * k)), joint="curve")
                for x, y in (puntos[0], puntos[-1], *puntos[1:-1]):
                    pincel.ellipse(caja(x, y, ancho / 2), fill=_hex(color))
            if recorte is not None:
                mascara = Image.new("L", (grande, grande), 0)
                ImageDraw.Draw(mascara).ellipse(caja(*recorte), fill=255)
                capa.putalpha(ImageChops.multiply(capa.getchannel("A"), mascara))
            imagen = Image.alpha_composite(imagen, capa)
        return imagen.resize((lado, lado), Image.LANCZOS)
