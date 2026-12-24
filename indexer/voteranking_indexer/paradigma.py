"""El paradigma inicial de temporadas, espera y rondas.

Son valores **provisionales**. El fundador pidió (14 de diciembre de 2026)
"propón un paradigma inicial y sobre las experiencias se irá ajustando". Por
eso viven juntos en este archivo y se pueden cambiar sin tocar las reglas
del voto (engine.py). Ver docs/DATOS_EN_RED.md, sección 4.8.

- Temporadas **trimestrales**, alineadas a meses de calendario: la temporada 1
  va del 1 de diciembre de 2026 al 28 de febrero de 2027, la 2 de marzo a
  mayo, y así. Las fronteras son a medianoche UTC.
- **7 días** de espera entre un cambio del voto gratis y el siguiente.
- Una **ronda de miembros nuevos** al inicio de cada temporada, con
  **2 semanas** para postular y después **1 semana** de curación. Al cerrar
  la curación, los aprobados entran al ranking desde abajo (ciclo.py).
- Votos pagados: el fundador eligió (13 de diciembre de 2026) la propuesta
  "media": el precio sube con cada voto (cost.py) y hay un **tope de 10**
  votos pagados por wallet, ranking y temporada. La unidad del precio sigue
  siendo provisional.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone

SEASON_MONTHS = 3
FIRST_SEASON_STARTS_AT = "2026-12-01T00:00:00Z"
MOVE_COOLDOWN_SECONDS = 7 * 24 * 3600
NEW_MEMBER_ROUND_DAYS = 14
# Días de curación y discusión después de la postulación, antes de cerrar
# la lista final. Provisional, como todo lo de este archivo.
CURATION_DAYS = 7
# Tope de votos pagados por wallet, ranking y temporada (el gratis va aparte).
MAX_PAID_VOTES = 10
# Freno de precio por candidato (cost.py). El fundador aprobó el 19 de
# diciembre de 2026 que el precio del voto pagado suba también con los votos
# pagados que el candidato ya tiene en la temporada: unidad × (1 + P/k)².
# PRICE_SCALE es k: con 50, el voto pagado número 51 a un candidato cuesta
# 4 unidades, el 101 cuesta 9 y el 201 cuesta 25. Empezó en 10; el fundador
# lo dejó en 50 el 24 de diciembre de 2026, a revisar si se nota abuso. Se
# cambia con VR_PRICE_SCALE y queda fijo en cada temporada al abrirse (la que
# ya estaba abierta pasó a 50 con la migración 0032). PRICE_GRACE son los votos de margen cuando dos fans
# pagan a la vez el mismo precio (VR_PRICE_GRACE).
PRICE_SCALE = 50
PRICE_GRACE = 2
# Cuántas temporadas se dejan escritas por adelantado en el catálogo de
# ejemplo: un año. Si se acaban sin renovar, no se puede votar ("sin temporada").
SEASONS_AHEAD = 4

# ---- La portada (docs/PORTADA.md) ----
# El ranking general de la portada: los fans votan qué tema les importa más.
# El fundador eligió (14 de diciembre de 2026) esta forma ("B") para empezar,
# con etapas hacia un "campeón de campeones" ("C") temporada por temporada.
GENERAL_COMMUNITY = "voteranking"
GENERAL_RANKING = "grand-ranking"
# Puntaje de tendencia del carrusel. Cada voto suma 1 y cada fan distinto
# suma TREND_FAN_WEIGHT; todo pierde la mitad cada TREND_HALF_LIFE_HOURS.
# Un cambio de líder en las últimas 24 horas multiplica por
# (1 + TREND_LEADER_BONUS). Un ranking nuevo recibe TREND_NEW_BOOST puntos
# que bajan hasta cero en TREND_NEW_DAYS días. Provisional, como lo demás.
TREND_HALF_LIFE_HOURS = 24
TREND_FAN_WEIGHT = 2
TREND_LEADER_BONUS = 0.5
TREND_NEW_BOOST = 3
TREND_NEW_DAYS = 7
# Despedida de un tema (docs/PORTADA.md). El fundador decidió (15 de
# diciembre de 2026) que el tema de un ranking archivado salga solo del
# ranking general "despues de una cuenta atras, tal vez una fiesta de
# despedida". La cuenta atrás dura FAREWELL_HOURS horas desde que se archivó;
# mientras corre, el tema sigue en la portada y se le puede votar. La duración
# está por decidir: se puede cambiar con la variable de entorno
# VR_DESPEDIDA_HORAS sin tocar el código. Al terminar, la portada recuerda la
# salida durante FAREWELL_RECENT_HOURS horas, para la fiesta de despedida.
FAREWELL_HOURS = float(os.environ.get("VR_DESPEDIDA_HORAS", "72"))
FAREWELL_RECENT_HOURS = 24


def _parse(value: str | datetime) -> datetime:
    if isinstance(value, datetime):
        return value.astimezone(timezone.utc)
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def add_months(when: datetime, months: int) -> datetime:
    month = when.month - 1 + months
    return when.replace(year=when.year + month // 12, month=month % 12 + 1)


def _iso(when: datetime) -> str:
    return when.isoformat().replace("+00:00", "Z")


def season_plan(first_starts_at: str | datetime = FIRST_SEASON_STARTS_AT,
                every_months: int = SEASON_MONTHS, count: int = SEASONS_AHEAD,
                first_number: int = 1) -> list[dict]:
    """Temporadas seguidas, sin huecos ni encimes, cada `every_months` meses.

    La primera debe empezar el día 1 de un mes, para que todas lo hagan.
    """
    start = _parse(first_starts_at)
    if start.day != 1 or (start.hour, start.minute, start.second) != (0, 0, 0):
        raise ValueError("Una temporada del plan empieza el día 1 de un mes, a medianoche UTC")
    if every_months < 1 or count < 1:
        raise ValueError("El plan necesita al menos una temporada de al menos un mes")
    seasons = []
    for i in range(count):
        starts = add_months(start, i * every_months)
        ends = add_months(starts, every_months)
        seasons.append({"number": first_number + i, "starts_at": _iso(starts), "ends_at": _iso(ends)})
    return seasons


def describe(move_cooldown_seconds: int, max_paid_votes: int = MAX_PAID_VOTES,
             price_scale: int | None = PRICE_SCALE) -> dict:
    """Lo que la web muestra como "valores provisionales"."""
    return {
        "provisional": True,
        "season_months": SEASON_MONTHS,
        "first_season_starts_at": FIRST_SEASON_STARTS_AT,
        "move_cooldown_seconds": move_cooldown_seconds,
        "new_member_round": {"when": "season_start", "nomination_days": NEW_MEMBER_ROUND_DAYS,
                             "curation_days": CURATION_DAYS},
        "cost_formula": "quadratic",
        "max_paid_votes": max_paid_votes,
        # El freno por candidato: precio = unidad × (1 + P/k)², P = votos
        # pagados que el candidato ya tiene en la temporada. None = sin freno.
        "candidate_price_scale": price_scale,
        "trend": {"half_life_hours": TREND_HALF_LIFE_HOURS, "fan_weight": TREND_FAN_WEIGHT,
                  "leader_bonus": TREND_LEADER_BONUS, "new_boost": TREND_NEW_BOOST,
                  "new_days": TREND_NEW_DAYS},
    }


# Las regiones de los rankings hermanos (migración 0011, docs/REGIONES.md).
# Hoy, una por cada idioma del sitio; el nombre visible es el del idioma en su
# propia lengua.
REGIONS = {
    "region-en": "English",
    "region-es": "Español",
    "region-ja": "日本語",
    "region-ko": "한국어",
    "region-pt": "Português",
    "region-de": "Deutsch",
}
