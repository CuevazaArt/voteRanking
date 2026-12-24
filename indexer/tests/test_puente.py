"""El lector solo acepta escrituras por el puente de la web, con límite por visitante.

Decidido por el fundador (15 de diciembre de 2026, revisión general). Ver
docs/SEGURIDAD_LECTOR.md.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import limits
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.limits import RateLimiter

from test_foro import PRACTICE, chain, forum  # noqa: F401  (fixtures)

KEY = "llave-del-puente-de-prueba"
BRIDGE = {"X-VR-Puente": KEY}


def settings(**changes) -> Settings:
    return Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5, **changes)


def test_with_a_key_writes_need_the_bridge(store, forum):  # noqa: F811
    client = TestClient(create_app(store, settings(bridge_key=KEY), forum))
    direct = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE})
    assert (direct.status_code, direct.json()["error"]) == (403, "bridge_only")
    wrong = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}, headers={"X-VR-Puente": "otra"})
    assert wrong.status_code == 403
    ok = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}, headers=BRIDGE)
    assert ok.status_code == 200 and ok.json()["token"]
    # Leer sigue abierto para todos.
    assert client.get("/jury-room/me").status_code == 200
    assert client.get("/topics").status_code == 200


def test_without_a_key_writes_work_as_before(store, forum):  # noqa: F811
    client = TestClient(create_app(store, settings(), forum))
    assert client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}).status_code == 200


def test_each_visitor_has_a_limit_of_challenges(store, forum, monkeypatch):  # noqa: F811
    monkeypatch.setattr("voteranking_indexer.api.CHALLENGES_PER_WINDOW", 3)
    client = TestClient(create_app(store, settings(bridge_key=KEY), forum))
    ana = {**BRIDGE, "X-VR-Visitante": "203.0.113.7"}
    luis = {**BRIDGE, "X-VR-Visitante": "198.51.100.1"}
    for _ in range(3):
        assert client.post("/jury-room/sign-in/challenge", json={"address": PRACTICE}, headers=ana).status_code != 429
    blocked = client.post("/jury-room/sign-in/challenge", json={"address": PRACTICE}, headers=ana)
    assert (blocked.status_code, blocked.json()["error"]) == (429, "rate_limited")
    assert blocked.headers["Retry-After"]
    # Otra persona no paga por la primera.
    assert client.post("/jury-room/sign-in/challenge", json={"address": PRACTICE}, headers=luis).status_code != 429


def test_the_bridge_says_which_site_the_challenge_names(store, forum):  # noqa: F811
    client = TestClient(create_app(store, settings(bridge_key=KEY), forum))
    from xrpl.wallet import Wallet

    address = Wallet.create().classic_address
    for site, named in (("voteranking.app", "voteranking.app"), ("voteranking.vercel.app", "voteranking.vercel.app"),
                        ("evil.example", "voteranking.app"), (None, "voteranking.app")):
        headers = {**BRIDGE, **({"X-VR-Sitio": site} if site else {})}
        res = client.post("/jury-room/sign-in/challenge", json={"address": address}, headers=headers)
        assert f"Site: {named}" in res.json()["message"].split("\n")


def test_the_api_documentation_is_hidden_unless_asked(store, forum):  # noqa: F811
    hidden = TestClient(create_app(store, settings(), forum))
    assert hidden.get("/docs").status_code == 404
    assert hidden.get("/openapi.json").status_code == 404
    shown = TestClient(create_app(store, settings(api_docs=True), forum))
    assert shown.get("/docs").status_code == 200
    assert shown.get("/openapi.json").status_code == 200


def test_the_limiter_window_moves_on():
    now = [0.0]
    limiter = RateLimiter(2, 10, clock=lambda: now[0])
    assert limiter.allow("a") and limiter.allow("a") and not limiter.allow("a")
    now[0] = 10.5
    assert limiter.allow("a")


def test_the_limiter_forgets_idle_visitors(monkeypatch):
    monkeypatch.setattr(limits, "MAX_VISITORS", 3)
    now = [0.0]
    limiter = RateLimiter(1, 10, clock=lambda: now[0])
    for who in "abc":
        assert limiter.allow(who)
    now[0] = 20
    assert limiter.allow("d")
    assert len(limiter._hits) == 1


def test_settings_read_the_bridge_key_and_docs_switch(monkeypatch):
    monkeypatch.setenv("VR_BRIDGE_KEY", "  abc  ")
    monkeypatch.setenv("VR_API_DOCS", "1")
    loaded = Settings.from_env()
    assert loaded.bridge_key == "abc" and loaded.api_docs is True
    assert "abc" not in repr(loaded)
