"""Un lienzo que dibuja más chico (o más grande) alrededor de un punto, para encajar figuras."""

from __future__ import annotations


class Escala:
    def __init__(self, l, k: float, cx: float = 120.0, cy: float = 110.0) -> None:
        self.l, self.k, self.cx, self.cy = l, k, cx, cy

    def _p(self, p):
        return (self.cx + (p[0] - self.cx) * self.k, self.cy + (p[1] - self.cy) * self.k)

    def _ps(self, puntos):
        return [self._p(p) for p in puntos]

    def circulo(self, cx, cy, r, color):
        self.l.circulo(*self._p((cx, cy)), r * self.k, color)

    def elipse(self, cx, cy, rx, ry, color, giro=0):
        self.l.elipse(*self._p((cx, cy)), rx * self.k, ry * self.k, color, giro)

    def poligono(self, puntos, color):
        self.l.poligono(self._ps(puntos), color)

    def forma(self, puntos, color):
        self.l.forma(self._ps(puntos), color)

    def trazo(self, puntos, color, ancho, suave=True):
        self.l.trazo(self._ps(puntos), color, ancho * self.k, suave)

    def destello(self, cx, cy, r, color="#fff4e4"):
        self.l.destello(*self._p((cx, cy)), r * self.k, color)

    def dentro_de(self, cx, cy, r):
        self.l.dentro_de(*self._p((cx, cy)), r * self.k)
        return self

    def fuera(self):
        self.l.fuera()
        return self
