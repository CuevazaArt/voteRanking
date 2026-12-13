"""Configuración para publicar (Render): puerto y conexión a la base."""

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
