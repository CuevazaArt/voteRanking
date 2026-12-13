"""Configuración leída de variables de entorno."""

from __future__ import annotations

import os
from dataclasses import dataclass
from urllib.parse import urlparse

# Prototipo experimental: solo se permiten nodos de la Testnet o Devnet de XRPL.
# No hay camino a la red principal (mainnet) habilitado.
ALLOWED_HOSTS = {
    "s.altnet.rippletest.net",
    "testnet.xrpl-labs.com",
    "s.devnet.rippletest.net",
}


def ensure_test_network(url: str) -> str:
    host = urlparse(url).hostname or ""
    if host not in ALLOWED_HOSTS:
        raise SystemExit(
            f"Nodo no permitido: {host!r}. Este prototipo solo funciona en la "
            f"Testnet o Devnet de XRPL ({', '.join(sorted(ALLOWED_HOSTS))})."
        )
    return url


@dataclass(frozen=True)
class Settings:
    project_account: str
    xrpl_url: str
    db_path: str
    cost_unit_drops: int
    poll_seconds: float

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            project_account=os.environ.get("VR_PROJECT_ACCOUNT", ""),
            xrpl_url=ensure_test_network(
                os.environ.get("VR_XRPL_URL", "https://s.altnet.rippletest.net:51234")
            ),
            db_path=os.environ.get("VR_DB_PATH", "voteranking.db"),
            cost_unit_drops=int(os.environ.get("VR_COST_UNIT_DROPS", "1000")),
            poll_seconds=float(os.environ.get("VR_POLL_SECONDS", "5")),
        )
