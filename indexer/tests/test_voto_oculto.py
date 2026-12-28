"""El voto oculto ("Hidden on voteRanking"): cuenta igual, y el sitio no dice de quién es."""

from __future__ import annotations

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import Forum
from voteranking_indexer.sanciones import Sanctions

from conftest import vote

ADMIN = "rFundadorJuanAdminXXXXXXXXXXX"
ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
# Los pagos de Ana: con cualquiera de ellos, XRPL dice cuál es su wallet.
DE_ANA = ("AAA1", "AAA2", "AAA3")
# Un código de perfil o de reto que no es de nadie (test_perfil_y_retos.py prueba los de verdad).
SIN_NADA = "2" * 12


@pytest.fixture
def site(store, pool, magos):
    forum = Forum(pool, admin_wallets=(ADMIN,))
    client = TestClient(create_app(store, forum=forum, sanctions=Sanctions(pool, forum, rebuild=store.rebuild)))
    store.ingest("xrpl-testnet", [
        vote("AAA1", ANA, "gandalf", "2026-08-01 10:00"),
        vote("AAA2", ANA, "gandalf", "2026-08-01 10:05", amount=1000),
        vote("LLL1", LEO, "merlin", "2026-08-01 11:00"),
        vote("AAA3", ANA, "merlin", "2026-08-20 11:00", move=True),
    ], None)
    client.store, client.forum = store, forum
    return client


def enter(site, address) -> dict:
    with site.forum.pool.connection() as conn:
        token = site.forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))["token"]
    return {"Authorization": f"Bearer {token}"}


def hide(site, auth, on=True) -> dict:
    answer = site.post("/jury-room/account/votes-hidden", headers=auth, json={"hidden": on})
    assert answer.status_code == 200
    return answer.json()["member"]


def public_reads(site) -> dict[str, str]:
    """Todas las lecturas sin sesión del lector, con lo que contesta cada una.
    Sale de la lista de rutas: una nueva entra sola en la prueba."""
    values = {"galaxy": "wizards", "topic": "most-powerful", "chain": "xrpl-testnet", "wallet": LEO,
              "tx_hash": "AAA1", "thread_id": "1", "post_id": "1", "number": "1", "message_id": "1", "image_id": "1",
              "draw": "weekly-2026-08-03", "case_id": "1", "code": SIN_NADA, "agent_id": "1"}
    queries = {"/search": "?q=gandalf", "/identities": f"?wallets={LEO}", "/timeline": "?limit=1000"}
    out = {}
    for route in site.app.routes:
        if "GET" not in (getattr(route, "methods", None) or ()):
            continue
        path = route.path.format(**values) + queries.get(route.path, "")
        out[route.path] = site.get(path).text
    return out


def test_off_by_default_and_only_the_owner_moves_it(site):
    ana = enter(site, ANA)
    assert site.get("/jury-room/me", headers=ana).json()["member"]["votes_hidden"] is False
    assert site.post("/jury-room/account/votes-hidden", json={"hidden": True}).status_code == 401
    assert hide(site, ana)["votes_hidden"] is True
    assert site.get("/jury-room/me", headers=ana).json()["member"]["votes_hidden"] is True
    # Es de esa cuenta y de nadie más, y se queda al volver a entrar.
    assert site.get("/jury-room/me", headers=enter(site, LEO)).json()["member"]["votes_hidden"] is False
    assert site.get("/jury-room/me", headers=enter(site, ANA)).json()["member"]["votes_hidden"] is True
    assert hide(site, ana, False)["votes_hidden"] is False


def test_the_vote_counts_the_same(site):
    before = {path: site.get(path).json() for path in (
        "/topics/most-powerful", "/topics/most-powerful?view=alltime", "/topics", "/home")}
    hide(site, enter(site, ANA))
    assert {path: site.get(path).json() for path in before} == before
    site.store.rebuild()  # recontar desde la cadena tampoco lo cambia
    assert site.get("/topics/most-powerful").json() == before["/topics/most-powerful"]


def test_no_public_read_says_who_voted(site):
    shown = public_reads(site)
    # Sin ocultar, estas sí lo dicen: la prueba de abajo no pasa por estar vacía.
    assert ANA in shown["/timeline"] and ANA in shown["/votes/{chain}/{tx_hash}"]
    assert "AAA3" in shown["/topics/{topic}/history"]

    hide(site, enter(site, ANA))
    for path, body in public_reads(site).items():
        assert ANA not in body, path
        if path != "/votes/{chain}/{tx_hash}":  # ahí el pago lo trae quien pregunta
            assert not any(tx in body for tx in DE_ANA), path


def test_what_stays_in_each_place(site):
    hide(site, enter(site, ANA))
    # El pulso conserva los puntos: solo se borra de quién son.
    votes = site.get("/timeline?v=2").json()
    assert [(v["candidate"], v["wallet"]) for v in votes] == [
        ("merlin", None), ("merlin", LEO), ("gandalf", None), ("gandalf", None)]
    verdict = site.get("/votes/xrpl-testnet/AAA1?v=2").json()
    assert verdict["found"] and verdict["accepted"] and verdict["candidate"] == "gandalf" and verdict["wallet"] is None
    changes = site.get("/topics/most-powerful/history").json()["changes"]
    assert {c["tx_hash"] for c in changes} == {None, "LLL1"}


def test_the_status_of_a_hidden_wallet_gives_nothing_away(site):
    path = f"/topics/most-powerful/wallet/{ANA}"
    assert site.get(path).json()["paid_votes"] == 1
    ana = enter(site, ANA)
    hide(site, ana)
    seen = site.get(path).json()
    assert seen.pop("hidden") is True
    nobody = site.get("/topics/most-powerful/wallet/rNadie").json()
    # Ni cuántos votos, ni dónde, ni el precio que le toca (que diría cuántos pagó).
    assert (seen["votes"], seen["paid_votes"], seen["free_vote"], seen["by_candidate"]) == (0, 0, None, [])
    assert (seen["next_cost_drops"], seen["next_cost_by_candidate"], seen["season"]) == (0, {}, None)
    assert nobody["hidden"] is False
    # Su dueño lo ve completo, para poder seguir votando.
    own = site.get("/jury-room/account/votes/most-powerful", headers=ana).json()
    assert (own["votes"], own["paid_votes"], own["free_vote"]["candidate"]) == (2, 1, "merlin")
    assert own["next_cost_by_candidate"]["gandalf"] > 0
    assert len(site.get("/jury-room/account/votes", headers=ana).json()["topics"]) == 1


def test_new_votes_are_hidden_too_and_switching_off_shows_them_again(site):
    ana = enter(site, ANA)
    hide(site, ana)
    site.store.ingest("xrpl-testnet", [vote("AAA4", ANA, "gandalf", "2026-08-21 10:00", amount=4000)], None)
    assert ANA not in site.get("/timeline?v=2").text
    hide(site, ana, False)
    # El caché de lecturas no deja la respuesta de antes.
    assert ANA in site.get("/timeline?v=2").text


def test_sanctions_stay_public(site):
    admin = enter(site, ADMIN)
    hide(site, enter(site, LEO))
    for action in ("warn", "ban"):
        assert site.post("/jury-room/sanctions", headers=admin, json={
            "action": action, "addresses": [LEO], "reason": "Granja"}).status_code == 200
    assert site.get(f"/wallets/{LEO}/votes").json()["sanction"]["status"] == "banned"


@pytest.mark.new_accounts
def test_closing_the_account_forgets_the_choice(site):
    ana = enter(site, ANA)
    hide(site, ana)
    site.post("/jury-room/account/age", headers=ana, json={"years": 12})
    assert site.get("/jury-room/me", headers=enter(site, ANA)).json()["member"]["votes_hidden"] is False
