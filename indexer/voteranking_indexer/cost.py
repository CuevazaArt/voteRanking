"""Costo de los votos. La fórmula es provisional (punto abierto del diseño).

Dos frenos, y manda el más caro (decisión del fundador, 19 de diciembre de
2026, "Sí, apruebo ambos"; punto de partida ajustable en la alfa):

1. Por wallet: el voto pagado número n de una wallet cuesta unidad × (n-1)².
2. Por candidato: el siguiente voto pagado a un candidato cuesta
   unidad × (1 + P/k)², donde P son los votos pagados que ese candidato ya
   juntó en la temporada, vengan de la wallet que vengan, y k es la escala de
   la temporada. Así repartir un empujón entre muchas wallets ya no sale
   barato: cien votos pagados cuestan lo mismo con una wallet que con cien.

Todo es en enteros (la unidad mínima de la cadena), redondeado hacia arriba
para que el freno nunca quede por debajo de la curva.
"""


def vote_cost_drops(vote_number: int, unit_drops: int) -> int:
    """Drops que cuesta el voto número `vote_number` de una wallet en un ranking.

    El primer voto es gratis (0). Desde el segundo, el costo crece de forma
    cuadrática: unidad × (n-1)².
    """
    if vote_number < 1:
        raise ValueError("vote_number empieza en 1")
    return unit_drops * (vote_number - 1) ** 2


def candidate_brake_drops(candidate_paid: int, unit_drops: int, scale: int | None) -> int:
    """El freno por candidato: unidad × (1 + P/k)², redondeado hacia arriba.

    `candidate_paid` (P) son los votos pagados que el candidato ya tiene en la
    temporada. Sin escala (None o 0) no hay freno: devuelve 0.
    """
    if candidate_paid < 0:
        raise ValueError("candidate_paid no puede ser negativo")
    if not scale:
        return 0
    numerator = unit_drops * (scale + candidate_paid) ** 2
    return -(-numerator // (scale * scale))


def paid_vote_cost_drops(vote_number: int, candidate_paid: int, unit_drops: int,
                         scale: int | None) -> int:
    """Lo que cuesta un voto pagado: el más caro de los dos frenos."""
    if vote_number < 2:
        raise ValueError("un voto pagado es el número 2 o más")
    return max(vote_cost_drops(vote_number, unit_drops),
               candidate_brake_drops(candidate_paid, unit_drops, scale))
