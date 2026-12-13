"""Configuración leída de variables de entorno."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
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
    chains: tuple[str, ...] = ("xrpl-testnet",)
    # Conexión a PostgreSQL (Neon). Se lee desde ya para dejar lista la
    # configuración, pero el almacén pasa a Postgres en el hito 1.
    database_url: str = field(default="", repr=False)  # lleva contraseña: no se imprime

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
            chains=parse_chains(os.environ.get("VR_CHAINS", "xrpl-testnet")),
            database_url=os.environ.get("DATABASE_URL", ""),
        )

    def adapters(self) -> list:
        """Un adaptador por cada cadena activa (ver chains/__init__.py)."""
        from .chains import REGISTRY

        if not self.project_account:
            raise SystemExit("Falta VR_PROJECT_ACCOUNT (ver .env.example)")
        return [REGISTRY[c](c, self.xrpl_url, self.project_account) for c in self.chains]


def parse_chains(value: str) -> tuple[str, ...]:
    """Lee VR_CHAINS. Solo se aceptan cadenas registradas (todas de prueba)."""
    from .chains import REGISTRY

    chains = tuple(c.strip() for c in value.split(",") if c.strip())
    unknown = [c for c in chains if c not in REGISTRY]
    if unknown or not chains:
        raise SystemExit(
            f"Cadena no soportada: {unknown or value!r}. "
            f"Disponibles: {', '.join(sorted(REGISTRY))}."
        )
    return chains
