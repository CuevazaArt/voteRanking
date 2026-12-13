"""Costo de los votos. La fórmula es provisional (punto abierto del diseño)."""


def vote_cost_drops(vote_number: int, unit_drops: int) -> int:
    """Drops que cuesta el voto número `vote_number` de una wallet en un ranking.

    El primer voto es gratis (0). Desde el segundo, el costo crece de forma
    cuadrática: unidad × (n-1)².
    """
    if vote_number < 1:
        raise ValueError("vote_number empieza en 1")
    return unit_drops * (vote_number - 1) ** 2
