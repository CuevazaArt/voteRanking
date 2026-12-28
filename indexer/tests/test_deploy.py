"""Configuración para publicar (Render): puerto, conexión a la base y reglas."""

import re
from pathlib import Path

import pytest

from voteranking_indexer import db
from voteranking_indexer.__main__ import port
from voteranking_indexer.config import Settings


def test_port_from_env(monkeypatch):
    monkeypatch.delenv("PORT", raising=False)
    assert port() == 8000
    monkeypatch.setenv("PORT", "10000")
    assert port() == 10000


def test_database_url_is_read_but_never_printed(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:secreta@host/db")
    settings = Settings.from_env()
    assert settings.database_url == "postgresql://u:secreta@host/db"
    assert "secreta" not in repr(settings)


def test_database_is_required():
    with pytest.raises(SystemExit):
        db.open_pool("")


def test_rules_from_env(monkeypatch):
    for name in ("VR_MOVE_COOLDOWN_SECONDS", "VR_COST_UNIT_DROPS", "VR_SEED_EXAMPLE"):
        monkeypatch.delenv(name, raising=False)
    defaults = Settings.from_env()
    assert (defaults.rules().cost_unit, defaults.rules().move_cooldown_seconds) == (1000, 7 * 86400)
    assert defaults.seed_example is False
    monkeypatch.setenv("VR_MOVE_COOLDOWN_SECONDS", "600")
    monkeypatch.setenv("VR_COST_UNIT_DROPS", "250")
    monkeypatch.setenv("VR_SEED_EXAMPLE", "1")
    custom = Settings.from_env()
    assert (custom.rules().cost_unit, custom.rules().move_cooldown_seconds) == (250, 600)
    assert custom.seed_example is True


def test_production_never_loads_the_sample_catalog():
    """El catálogo de ejemplo es solo para probar en local: en Render va apagado.

    No basta con apagarlo en el panel. Render vuelve a aplicar lo que dice
    render.yaml cada vez que ese archivo cambia, y así volvió a salir en el
    sitio el 24 de diciembre de 2026.
    """
    text = (Path(__file__).parents[2] / "render.yaml").read_text("utf-8")
    values = re.findall(r"^\s*- key: VR_SEED_EXAMPLE\n\s*(\S.*)$", text, re.MULTILINE)
    assert values == ['value: "0"']
