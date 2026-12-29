"""Dibuja las 25 categorías que compiten en el Gran Ranking.

Uso (desde la raíz del repo):

    python herramientas/imagenes/categorias.py     # escribe los SVG de la web

Son dibujos originales del proyecto: nada de logotipos, personajes, banderas
ni señales de un país. A diferencia de los candidatos (dibujar.py), no llevan
hoja: solo la ventana redonda con su aro de color, en el mismo lugar de la
misma caja de 240. Así se recortan igual en todo el sitio.

Cada figura se traza en una caja de 48, con el centro en (24, 24), y cabe en
un círculo de 18. Su texto alternativo vive en los seis diccionarios
(`dibujos`), y el inglés también en frontend/lib/imagenes.ts.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lienzo import (  # noqa: E402
    CEMPASUCHIL, CIELO, JACARANDA, LIMA, MANDARINA, NOCHE, NOPAL, PAPEL, ROSA, SANDIA, SOMBRA, TENUE, TURQUESA,
)

DESTINO = Path(__file__).resolve().parents[2] / "frontend" / "public" / "categories"


def _c(x: float, y: float, r: float, color: str) -> str:
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>'


def _p(d: str, color: str, extra: str = "") -> str:
    return f'<path d="{d}" fill="{color}"{extra}/>'


def _t(d: str, color: str, ancho: float) -> str:
    """Un trazo, con las puntas redondas."""
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{ancho}" stroke-linecap="round" stroke-linejoin="round"/>'


def _r(x: float, y: float, w: float, h: float, r: float, color: str) -> str:
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{color}"/>'


def _g(giro: float, *piezas: str, en: str = "24 24") -> str:
    return f'<g transform="rotate({giro} {en})">{"".join(piezas)}</g>'


ESTRELLA = "M0-4L1.1-1.1L4 0L1.1 1.1L0 4L-1.1 1.1L-4 0L-1.1-1.1Z"


def _estrella(x: float, y: float, escala: float, color: str) -> str:
    return f'<path transform="translate({x} {y}) scale({escala})" d="{ESTRELLA}" fill="{color}"/>'


# slug de la categoría: (color del aro, piezas)
CATEGORIAS: dict[str, tuple[str, list[str]]] = {
    "programming-languages": (NOPAL, [
        _t("M17 16L9 24L17 32", NOPAL, 4), _t("M31 16L39 24L31 32", TURQUESA, 4), _t("M27 13L21 35", CEMPASUCHIL, 4),
    ]),
    "dev-tools": (CEMPASUCHIL, [
        _g(45, _r(21.4, 17, 5.2, 21, 2.4, CEMPASUCHIL), _p("M16.5 8.5V15a7.5 7.5 0 0 0 15 0V8.5l-4 3.2v3.6h-7v-3.6z", PAPEL)),
        _g(-45, _r(22.5, 8.5, 3, 15, 0.6, TENUE), _r(20.2, 23, 7.6, 15.5, 3.4, ROSA)),
    ]),
    "dev-culture": (SANDIA, [
        _t("M18 13q-2.5-2.5 0-5M24 13q-2.5-2.5 0-5M30 13q-2.5-2.5 0-5", TENUE, 2.2),
        _t("M32 21h3.5a4.5 4.5 0 0 1 0 9H32", SANDIA, 3.4),
        _p("M12 17h21v14a7 7 0 0 1-7 7h-7a7 7 0 0 1-7-7z", SANDIA),
        _t("M19.5 23.5l-3.5 3.5 3.5 3.5M25.5 23.5l3.5 3.5-3.5 3.5", PAPEL, 2.4),
    ]),
    "cryptography": (JACARANDA, [
        _t("M16.5 23v-5.5a7.5 7.5 0 0 1 15 0V23", PAPEL, 3.8), _r(12, 21.5, 24, 17, 4, JACARANDA),
        _c(24, 28, 3, NOCHE), _p("M22.6 29h2.8l1.2 6h-5.2z", NOCHE),
    ]),
    "consensus": (TURQUESA, [
        _t("M24 13L12.5 32M24 13L35.5 32M12.5 32H35.5", TENUE, 2.6),
        _c(24, 12.5, 5.2, CEMPASUCHIL), _c(12.5, 32.5, 5.2, ROSA), _c(35.5, 32.5, 5.2, TURQUESA),
        _c(24, 25.5, 6.2, NOCHE), _t("M20.6 25.6l2.6 2.6 4.6-5", LIMA, 2.8),
    ]),
    "crypto-culture": (MANDARINA, [
        _p("M12 11h24a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H23l-7 6.5V32h-4a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4z", PAPEL),
        _c(24, 21.5, 7.4, CEMPASUCHIL), _c(24, 21.5, 5.2, SOMBRA), _c(24, 21.5, 4.2, CEMPASUCHIL),
        _estrella(24, 21.5, 0.95, NOCHE),
    ]),
    "machines": (TENUE, [
        *[_g(a, _r(20.8, 8.4, 6.4, 8, 1.4, TENUE)) for a in range(0, 360, 45)],
        _c(24, 24, 11.4, TENUE), _c(24, 24, 7, NOCHE), _c(24, 24, 3.6, CEMPASUCHIL),
    ]),
    "algorithms": (CIELO, [
        _r(10, 29, 6, 8, 1.4, ROSA), _r(17.5, 24, 6, 13, 1.4, CEMPASUCHIL), _r(25, 19, 6, 18, 1.4, LIMA), _r(32.5, 14, 6, 23, 1.4, CIELO),
        _t("M11 21.5Q14 11.5 25 11", PAPEL, 2.6), _t("M21.6 7.8L25.6 11L22 14.6", PAPEL, 2.6),
    ]),
    "data-structures": (LIMA, [
        _t("M24 12L15 24M24 12L33 24M15 24L10.5 35M15 24L20 35M33 24L37.5 35", TENUE, 2.6),
        _c(24, 12, 4.8, LIMA), _c(15, 24, 4.4, TURQUESA), _c(33, 24, 4.4, ROSA),
        _c(10.5, 35, 3.6, CEMPASUCHIL), _c(20, 35, 3.6, CEMPASUCHIL), _c(37.5, 35, 3.6, CEMPASUCHIL),
    ]),
    "chemistry": (LIMA, [
        _p("M20.5 10h7v9.5l7.8 14a3 3 0 0 1-2.6 4.4H15.3a3 3 0 0 1-2.6-4.4l7.8-14z", PAPEL),
        _p("M17.6 28h12.8l3.2 5.8a1.8 1.8 0 0 1-1.6 2.6H16a1.8 1.8 0 0 1-1.6-2.6z", LIMA),
        _r(18.4, 8.4, 11.2, 3.4, 1.7, JACARANDA), _c(21, 32.6, 1.8, NOCHE), _c(27, 31, 1.3, NOCHE),
        _c(32.5, 14.5, 2, ROSA), _c(35.5, 19.5, 1.4, CEMPASUCHIL),
    ]),
    "astronomy": (JACARANDA, [
        _c(23, 25, 9, CEMPASUCHIL), _p("M14.6 21.6h16.8a9 9 0 0 1 .5 4.4H14.1a9 9 0 0 1 .5-4.4z", MANDARINA),
        _g(-20, _t("M12.6 21.6C6 24.5 6.6 29.5 23 29.5S40 24.5 33.4 21.6", PAPEL, 2.8), en="23 25"),
        _estrella(35, 12.5, 1.1, PAPEL), _estrella(12, 12.5, 0.7, TURQUESA), _c(36, 35, 1.3, ROSA),
    ]),
    "fauna": (MANDARINA, [
        _p("M24 23c5 0 10 5.4 10 10.2 0 3-2.4 4.6-5 4.2-2-.3-3-.9-5-.9s-3 .6-5 .9c-2.6.4-5-1.2-5-4.2C14 28.4 19 23 24 23z", MANDARINA),
        '<ellipse cx="18.6" cy="14.5" rx="3.5" ry="5" fill="#ff8a4c"/>',
        '<ellipse cx="29.4" cy="14.5" rx="3.5" ry="5" fill="#ff8a4c"/>',
        _g(-24, '<ellipse cx="11.4" cy="23" rx="3.2" ry="4.6" fill="#ff8a4c"/>', en="11.4 23"),
        _g(24, '<ellipse cx="36.6" cy="23" rx="3.2" ry="4.6" fill="#ff8a4c"/>', en="36.6 23"),
    ]),
    "flora": (NOPAL, [
        _t("M24 38V24", NOPAL, 3), _p("M24 36c-7 0-11-3.5-11.5-9 7 0 11.5 3 11.5 9z", NOPAL), _p("M24 33c6 0 10.5-3 11-8.5-6.5 0-11 2.5-11 8.5z", LIMA),
        *[_g(a, '<ellipse cx="24" cy="11.4" rx="3.3" ry="4.4" fill="#ff5fa8"/>', en="24 16.5") for a in range(0, 360, 72)],
        _c(24, 16.5, 3.3, CEMPASUCHIL),
    ]),
    "traditional-cooking": (SANDIA, [
        _t("M18 14q-2.5-2.5 0-5.5M24 14q-2.5-2.5 0-5.5M30 14q-2.5-2.5 0-5.5", TENUE, 2.2),
        _t("M12 24H9.5M36 24h2.5", SANDIA, 4), _p("M11 21h26v7a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10z", SANDIA),
        _r(10, 17.5, 28, 4.6, 2.3, PAPEL), _t("M16.5 28.5q3.7 3 7.5 0t7.5 0", CEMPASUCHIL, 2.4),
    ]),
    "desserts": (ROSA, [
        _p("M9.5 23L31 13.5a7.5 7.5 0 0 1 7.5 7.5V23z", PAPEL), _p("M9.5 23h29v14h-29z", CEMPASUCHIL),
        _r(9.5, 27.6, 29, 4, 0, ROSA), _p("M9.5 23h29v2.6q-2.4 3-4.8 0t-4.8 0-4.8 0-4.8 0-4.8 0-5 0z", PAPEL),
        _c(27, 11.6, 3.8, SANDIA), _t("M27.5 8q1-2.5 3.5-2.5", NOPAL, 1.8),
    ]),
    "fruits": (SANDIA, [
        _t("M16.5 28Q18 17 29 9.5M31.5 27Q32 17 29 9.5", NOPAL, 2.6),
        _p("M29 10c-7-3.5-12.5-1-14 3.5 6 2.5 11.5 1 14-3.5z", LIMA),
        _c(16, 31, 6.6, SANDIA), _c(32, 30.5, 6.6, ROSA), _c(13.8, 28.8, 1.5, PAPEL), _c(29.8, 28.3, 1.5, PAPEL),
    ]),
    "colors": (ROSA, [
        _p("M24 9C14.5 9 8 15.5 8 24s6.5 15 15 15c3 0 4-1.9 3.4-4-.8-2.8.7-5 3.8-5h4.3c3.5 0 5.5-2.4 5.5-6.5C40 15 33 9 24 9z", PAPEL),
        _c(15, 22, 3, ROSA), _c(20.5, 15.5, 3, CEMPASUCHIL), _c(28.5, 15.5, 3, TURQUESA), _c(34, 22, 3, JACARANDA), _c(16.5, 30, 3, CIELO),
    ]),
    "geometry": (TURQUESA, [
        _p("M24 8.5L33 23.5H15z", CEMPASUCHIL), _c(16, 31, 7, ROSA), _r(25.5, 24.6, 13, 13, 1.2, TURQUESA),
    ]),
    "numbers": (CIELO, [
        _t("M10 19.5L13.5 16.5V31.5", CEMPASUCHIL, 3.6),
        _t("M19.5 19.5a4.5 4.5 0 0 1 8.7 1.5c0 3-3.5 5-8.7 10.5h9", ROSA, 3.6),
        _t("M33 17h6.5l-4 5.5a4.5 4.5 0 1 1-3 8", TURQUESA, 3.6),
    ]),
    "mythology": (CEMPASUCHIL, [
        _p("M21 26C15 27 8.5 23 7.5 13c5.5 1 11.5 4 13.5 9z", PAPEL), _p("M27 26c6 1 12.5-3 13.5-13-5.5 1-11.5 4-13.5 9z", PAPEL),
        _p("M20.5 29c-4.5 1.5-8.5 0-10-4.5 4-.5 8 .5 10.5 2zM27.5 29c4.5 1.5 8.5 0 10-4.5-4-.5-8 .5-10.5 2z", JACARANDA),
        _p("M27.5 8L17.5 26H23L20 40L31 21H25.2z", CEMPASUCHIL),
    ]),
    "wonders-and-ruins": (MANDARINA, [
        _p("M24 8.5L38 17.5H10z", CEMPASUCHIL), _r(11, 18.8, 26, 3, 0.6, PAPEL),
        _r(12.5, 23, 4.6, 11, 0.8, PAPEL), _r(21.7, 23, 4.6, 11, 0.8, PAPEL), _p("M30.9 29l2.3-1.8 2.3 1V34h-4.6z", PAPEL),
        _r(9.5, 35.2, 29, 3.4, 0.8, MANDARINA),
    ]),
    "classic-literature": (JACARANDA, [
        _p("M24 18.5C20 15 14 14.5 8.5 15.5V34C14 33 20 33.5 24 37z", PAPEL), _p("M24 18.5C28 15 34 14.5 39.5 15.5V34C34 33 28 33.5 24 37z", TENUE),
        _t("M12.5 20.5q4-.3 7.5 1.5M12.5 25.5q4-.3 7.5 1.5", JACARANDA, 1.9),
        _p("M36 7c-6.5 1-9.5 7-8.5 14.5C34 19.5 37.5 14 36 7z", ROSA), _t("M33.5 11.5L25.5 28", NOCHE, 1.5),
    ]),
    "classical-music": (CEMPASUCHIL, [
        _g(38,
           _r(22.6, 7, 2.8, 18, 1, SOMBRA), _r(20.6, 5.5, 6.8, 3.4, 1.7, CEMPASUCHIL),
           _p("M24 17c4.6 0 6.8 2.6 6.4 5.6-.3 2-1.8 2.4-1.6 4 .2 1.5 3.2 2.4 3.2 6.4 0 4.5-3.6 7-8 7s-8-2.5-8-7c0-4 3-4.9 3.2-6.4.2-1.6-1.3-2-1.6-4-.4-3 1.8-5.6 6.4-5.6z", MANDARINA),
           _r(22.8, 14, 2.4, 13, 0.6, NOCHE), _r(20.8, 31, 6.4, 1.8, 0.9, PAPEL), _c(20.5, 27.5, 0.9, NOCHE), _c(27.5, 27.5, 0.9, NOCHE),
           en="24 24"),
        _t("M10.5 13.5L37 32", PAPEL, 1.8),
    ]),
    "time-and-the-calendar": (TURQUESA, [
        _p("M14.5 11h19c0 7-3.5 10-7 13 3.5 3 7 6 7 13h-19c0-7 3.5-10 7-13-3.5-3-7-6-7-13z", PAPEL),
        _p("M18 17h12c-1 2.8-3.5 4.6-6 6.8-2.5-2.2-5-4-6-6.8zM17.5 36c.5-3.5 3.5-5.5 6.5-7 3 1.5 6 3.5 6.5 7z", CEMPASUCHIL),
        _r(12, 8, 24, 4, 2, TURQUESA), _r(12, 36, 24, 4, 2, TURQUESA),
    ]),
    "sounds": (NOPAL, [
        _t("M12.5 13.5a14 14 0 0 0-3 12M35.5 13.5a14 14 0 0 1 3 12", TURQUESA, 2.6),
        _c(24, 35, 3.4, ROSA), _c(24, 11, 2.4, CEMPASUCHIL),
        _p("M24 11.5c5.5 0 8.5 4 8.5 9.5 0 5 1.5 7.5 3.5 10.5h-24c2-3 3.5-5.5 3.5-10.5 0-5.5 3-9.5 8.5-9.5z", CEMPASUCHIL),
        _r(11, 30, 26, 3.6, 1.8, MANDARINA),
    ]),
}


def svg(slug: str) -> str:
    aro, piezas = CATEGORIAS[slug]
    return "\n".join([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">',
        f'<circle cx="120" cy="110" r="95" fill="{aro}"/>',
        f'<circle cx="120" cy="110" r="86" fill="{NOCHE}"/>',
        f'<g transform="translate(25.2 15.2) scale(3.95)">{"".join(piezas)}</g>',
        "</svg>", "",
    ])


def main() -> None:
    DESTINO.mkdir(parents=True, exist_ok=True)
    for slug in CATEGORIAS:
        (DESTINO / f"{slug}.svg").write_text(svg(slug), encoding="utf-8", newline="\n")
    print(f"{len(CATEGORIAS)} dibujos en {DESTINO}")


if __name__ == "__main__":
    main()
