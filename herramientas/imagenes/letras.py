"""Letras de tira de papel para los símbolos (elementos, números, colores): trazos simples, sin fuente."""

from __future__ import annotations

import math

# Cada letra en una caja de 0..1 (x hacia la derecha, y hacia abajo); ancho relativo y trazos.
def _arco(cx, cy, rx, ry, desde, hasta, pasos=18):
    return [(cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a)))
            for a in [desde + (hasta - desde) * i / pasos for i in range(pasos + 1)]]


LETRAS = {
    "H": (0.8, [[(0, 0), (0, 1)], [(0.8, 0), (0.8, 1)], [(0, 0.5), (0.8, 0.5)]]),
    "e": (0.62, [[(0.02, 0.66), (0.6, 0.66)] + _arco(0.31, 0.66, 0.29, 0.31, 0, -200)[1:] + _arco(0.31, 0.66, 0.29, 0.31, 160, 40)[1:]]),
    "C": (0.8, [_arco(0.42, 0.5, 0.42, 0.5, -45, -315)]),
    "O": (0.9, [_arco(0.45, 0.5, 0.45, 0.5, 0, 360, 28)]),
    "F": (0.66, [[(0, 1), (0, 0), (0.66, 0)], [(0, 0.48), (0.52, 0.48)]]),
    "A": (0.86, [[(0, 1), (0.43, 0), (0.86, 1)], [(0.18, 0.62), (0.68, 0.62)]]),
    "u": (0.6, [[(0.02, 0.36), (0.02, 0.76)] + _arco(0.3, 0.72, 0.28, 0.28, 180, 0)[1:], [(0.58, 0.36), (0.58, 1)]]),
    "g": (0.62, [_arco(0.3, 0.6, 0.28, 0.26, 0, 360, 24), [(0.58, 0.36), (0.58, 1.02)] + _arco(0.3, 1.02, 0.28, 0.2, 0, 150)[1:]]),
    "S": (0.7, [[(0.66, 0.14), (0.36, 0), (0.06, 0.18), (0.2, 0.42), (0.52, 0.56), (0.68, 0.8), (0.4, 1), (0.04, 0.88)]]),
    "i": (0.16, [[(0.08, 0.4), (0.08, 1)]], [(0.08, 0.14)]),
    "U": (0.8, [[(0, 0), (0, 0.66)] + _arco(0.4, 0.62, 0.4, 0.38, 180, 0)[1:] + [(0.8, 0)]]),
    "0": (0.66, [_arco(0.33, 0.5, 0.33, 0.5, 0, 360, 28)]),
    "1": (0.4, [[(0.04, 0.2), (0.3, 0), (0.3, 1)], [(0.04, 1), (0.56, 1)]]),
    "7": (0.66, [[(0, 0), (0.66, 0), (0.24, 1)], [(0.16, 0.52), (0.54, 0.52)]]),
}

SUAVES = {"e", "C", "O", "u", "g", "S", "U", "0"}


def escribir(l, texto: str, x: float, y: float, alto: float, color: str, grosor: float, centrado: bool = True) -> None:
    """Escribe `texto` con la esquina superior izquierda en (x, y), o centrado en x si centrado."""
    espacio = 0.22
    ancho_total = sum(LETRAS[c][0] for c in texto) * alto + espacio * alto * (len(texto) - 1)
    cx = x - ancho_total / 2 if centrado else x
    for c in texto:
        ancho, trazos, *puntos = LETRAS[c]
        for t in trazos:
            l.trazo([(cx + px * alto, y + py * alto) for px, py in t], color, grosor, suave=c in SUAVES)
        for p in (puntos[0] if puntos else []):
            l.circulo(cx + p[0] * alto, y + p[1] * alto, grosor * 0.62, color)
        cx += ancho * alto + espacio * alto
