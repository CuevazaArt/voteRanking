"""Configuración leída de variables de entorno."""

from __future__ import annotations

import os
from dataclasses import dataclass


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
            xrpl_url=os.environ.get(
                "VR_XRPL_URL", "https://s.altnet.rippletest.net:51234"
            ),
            db_path=os.environ.get("VR_DB_PATH", "voteranking.db"),
            cost_unit_drops=int(os.environ.get("VR_COST_UNIT_DROPS", "1000")),
            poll_seconds=float(os.environ.get("VR_POLL_SECONDS", "5")),
        )
