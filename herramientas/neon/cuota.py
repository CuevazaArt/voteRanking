"""Aviso de cuota de Neon (revisión de ataques, hallazgo A3, 19 de diciembre de 2026).

La base vive en el plan gratis de Neon, que da un número fijo de horas de
cómputo al mes. Si un bot la mantiene despierta, la cuota se acaba a mitad de
mes y el sitio se cae. Este guion lee el consumo del proyecto en la API de
Neon y dice si conviene avisar: cuando lo usado pasa la mitad de la cuota, o
cuando al ritmo actual se acabaría antes de fin de mes.

Lo corre cada día el flujo .github/workflows/neon-cuota.yml, que abre un
issue en GitHub si hay que avisar. Necesita dos secretos del repositorio:
NEON_API_KEY (una llave de solo lectura de la cuenta de Neon, primero en
Bitwarden) y NEON_PROJECT_ID. Sin ellos, el flujo no hace nada.

Uso: python cuota.py  (lee NEON_API_KEY, NEON_PROJECT_ID y, opcional,
NEON_CU_HORAS, la cuota mensual en horas de cómputo: 100 por omisión).
"""

from __future__ import annotations

import json
import os
import sys
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone

API = "https://console.neon.tech/api/v2/projects/{id}"
# Horas de cómputo (CU-hora) al mes del plan gratis. Por confirmar en la página de precios de Neon.
DEFAULT_LIMIT_HOURS = 100.0
WARN_SHARE = 0.5      # avisar al pasar la mitad
PROJECTED_SHARE = 0.9  # o si al ritmo actual se llegaría al 90 % antes de fin de periodo


@dataclass(frozen=True)
class Consumo:
    usadas: float        # horas de cómputo usadas en el periodo
    cuota: float         # horas de cómputo del plan
    proyectadas: float   # horas al final del periodo, al ritmo actual
    avisar: bool
    texto: str


def _fecha(valor: str) -> datetime:
    return datetime.fromisoformat(valor.replace("Z", "+00:00")).astimezone(timezone.utc)


def evaluar(proyecto: dict, cuota: float = DEFAULT_LIMIT_HOURS, ahora: datetime | None = None) -> Consumo:
    """Lo que dice el consumo de un proyecto (la respuesta de GET /projects/{id})."""
    p = proyecto.get("project", proyecto)
    usadas = float(p.get("compute_time_seconds") or 0) / 3600
    ahora = ahora or datetime.now(timezone.utc)
    inicio = _fecha(p["consumption_period_start"]) if p.get("consumption_period_start") else ahora
    fin = _fecha(p["consumption_period_end"]) if p.get("consumption_period_end") else ahora
    pasado = max((ahora - inicio).total_seconds(), 3600.0)
    total = max((fin - inicio).total_seconds(), pasado)
    proyectadas = usadas * total / pasado
    avisar = usadas >= cuota * WARN_SHARE or proyectadas >= cuota * PROJECTED_SHARE
    texto = (f"Neon: {usadas:.1f} de {cuota:.0f} horas de cómputo usadas en el periodo "
             f"({usadas / cuota:.0%}); al ritmo actual serían {proyectadas:.0f} al {fin:%d/%m/%Y}.")
    return Consumo(usadas, cuota, proyectadas, avisar, texto)


def leer(proyecto_id: str, llave: str) -> dict:
    pedido = urllib.request.Request(API.format(id=proyecto_id), headers={
        "Authorization": f"Bearer {llave}", "Accept": "application/json",
    })
    with urllib.request.urlopen(pedido, timeout=30) as respuesta:  # noqa: S310 (dirección fija de Neon)
        return json.load(respuesta)


def main() -> int:
    llave, proyecto = os.environ.get("NEON_API_KEY", ""), os.environ.get("NEON_PROJECT_ID", "")
    if not llave or not proyecto:
        print("Faltan NEON_API_KEY o NEON_PROJECT_ID: no se revisa la cuota.")
        return 0
    consumo = evaluar(leer(proyecto, llave), float(os.environ.get("NEON_CU_HORAS", DEFAULT_LIMIT_HOURS)))
    print(consumo.texto)
    salida = os.environ.get("GITHUB_OUTPUT")
    if salida:
        with open(salida, "a", encoding="utf-8") as f:
            f.write(f"avisar={'true' if consumo.avisar else 'false'}\n")
            f.write(f"texto={consumo.texto}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
