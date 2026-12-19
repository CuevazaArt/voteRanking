"""La pena para quien finge ser muchos (sanciones.py, migración 0017).

Aprobada por el fundador el 19 de diciembre de 2026: una advertencia y luego
expulsión sin segunda oportunidad; la cuenta que fondeó al grupo puede ir a
la lista negra. La detección por origen de fondos es una señal para el equipo.
"""

from __future__ import annotations

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import engine
from voteranking_indexer.api import create_app
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.sanciones import Sanctions, funder_from_account_tx

from conftest import vote, verdicts
from test_foro import ADMIN, MOD, enter

FARMER = "rGranjeroQueFondeaXXXXXXXXXX"
FAUCET = "rGrifoDeTestnetXXXXXXXXXXXXXX"
FARM = [f"rGranja{n}XXXXXXXXXXXXXXXXXXXXXXX"[:30] for n in "ABCD"]
REAL = [f"rFanAutentico{n}XXXXXXXXXXXXXXXXX"[:30] for n in "ABC"]


class FakeAccountTx:
    """Lo que la Testnet devolvería al pedir la transacción más vieja de una cuenta."""

    def __init__(self, funders: dict[str, str]) -> None:
        self.funders = funders
        self.calls: list[str] = []

    def __call__(self, address: str) -> dict:
        self.calls.append(address)
        funder = self.funders.get(address)
        if funder is None:
            return {"transactions": []}
        return {"transactions": [{
            "tx_json": {"TransactionType": "Payment", "Account": funder, "Destination": address},
            "meta": {"AffectedNodes": [{"ModifiedNode": {"LedgerEntryType": "AccountRoot"}},
                                       {"CreatedNode": {"LedgerEntryType": "AccountRoot"}}]},
        }]}


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,))


@pytest.fixture
def chain():
    return FakeAccountTx({**{w: FARMER for w in FARM}, **{w: FAUCET for w in REAL}})


@pytest.fixture
def sanctions(pool, forum, store, chain):
    return Sanctions(pool, forum, rebuild=store.rebuild, fetch_account_tx=chain, common_funders=(FAUCET,))


@pytest.fixture
def team(pool, forum):
    from voteranking_indexer.forum import Forum as F  # noqa: F401

    admin = enter(forum, ADMIN)
    forum.set_role(admin, MOD, "moderator", "equipo")
    return admin, enter(forum, MOD)


def _votes():
    """La granja vota gratis por merlin; los fans reales por gandalf."""
    out = [vote(f"G{i}", w, "merlin", 1_784_000_000 + i) for i, w in enumerate(FARM)]
    out += [vote(f"R{i}", w, "gandalf", 1_784_000_100 + i) for i, w in enumerate(REAL)]
    return out


def test_funder_is_read_from_the_account_creation():
    created = FakeAccountTx({"rA": "rB"})("rA")
    assert funder_from_account_tx("rA", created) == "rB"
    # Sin la transacción de creación (historia recortada), no se sabe.
    assert funder_from_account_tx("rA", {"transactions": []}) is None
    not_created = {"transactions": [{"tx_json": {"TransactionType": "Payment", "Account": "rB", "Destination": "rA"},
                                     "meta": {"AffectedNodes": [{"ModifiedNode": {}}]}}]}
    assert funder_from_account_tx("rA", not_created) is None
    other = {"transactions": [{"tx": {"TransactionType": "OfferCreate", "Account": "rA"}, "meta": {}}]}
    assert funder_from_account_tx("rA", other) is None


def test_team_sees_farms_grouped_by_funder_but_not_the_faucet(store, magos, sanctions, team):
    admin, mod = team
    store.ingest("xrpl-testnet", _votes(), None)
    with pytest.raises(ForumError):
        sanctions.overview(None)
    assert sanctions.overview(mod)["funders_pending"] == len(FARM) + len(REAL)
    assert sanctions.refresh_funders(mod) == {"checked": 7, "with_funder": 7, "failed": 0}
    view = sanctions.overview(mod)
    assert view["funders_pending"] == 0
    assert [(c["funder"], c["wallets"], c["free_votes"], c["paid_votes"]) for c in view["clusters"]] == [
        (FARMER, 4, 4, 0)]
    assert sorted(view["clusters"][0]["addresses"]) == sorted(FARM)


def test_one_warning_then_a_ban_with_blacklist(store, magos, sanctions, team, pool, forum):
    admin, mod = team
    store.ingest("xrpl-testnet", _votes(), None)
    sanctions.refresh_funders(mod)
    # Sin advertencia previa, el admin no puede expulsar.
    with pytest.raises(ForumError) as exc:
        sanctions.ban(admin, FARM, "Granja de wallets")
    assert exc.value.code == "not_warned"
    # Un moderador advierte; los votos siguen contando.
    assert sanctions.warn(mod, FARM, "Wallets con el mismo origen votando juntas", case=FARMER) == {
        "warned": 4, "already": 0}
    assert sanctions.warn(mod, FARM[:1], "otra vez") == {"warned": 0, "already": 1}
    farmer_session = enter(forum, FARM[0])
    assert sanctions.mine(FARM[0])["status"] == "warned"
    assert dict(store.ranking("wizards", "most-powerful")[0])["candidate"] == "merlin"
    # Solo el admin expulsa.
    with pytest.raises(ForumError) as exc:
        sanctions.ban(mod, FARM, "Granja")
    assert exc.value.code == "forbidden"
    out = sanctions.ban(admin, FARM, "Granja de wallets tras la advertencia", case=FARMER, funder=FARMER)
    assert out["banned"] == 4 and out["funder_blacklisted"] is True
    # Sus votos dejan de contar desde siempre: gandalf queda primero.
    rows = {r["candidate"]: r["votes"] for r in store.ranking("wizards", "most-powerful")}
    assert rows == {"gandalf": 3, "merlin": 0, "dumbledore": 0}
    assert verdicts(pool)["G0"] == (False, engine.SANCTIONED, None)
    # Marca pública, fuera del foro y sin sesión abierta.
    assert sanctions.status_of(FARM[0])["status"] == "banned"
    assert sanctions.status_of(REAL[0]) is None
    with pytest.raises(ForumError) as exc:
        enter(forum, FARM[1])
    assert exc.value.code == "banned"
    with pytest.raises(ForumError) as exc:
        forum.comment(farmer_session, "wizards", "most-powerful", "hola")
    assert exc.value.code in ("banned", "login_required")


def test_blacklisted_funder_sinks_new_wallets_too(store, magos, sanctions, team, chain, pool):
    admin, mod = team
    store.ingest("xrpl-testnet", _votes(), None)
    sanctions.refresh_funders(mod)
    sanctions.ban(admin, [], "Fondeó una granja", funder=FARMER)
    assert verdicts(pool)["G1"][1] == engine.SANCTIONED
    # Llega una wallet nueva fondeada por la misma cuenta: al leer su origen, deja de contar.
    newcomer = "rGranjaNuevaXXXXXXXXXXXXXXXXX"
    chain.funders[newcomer] = FARMER
    store.ingest("xrpl-testnet", [vote("N1", newcomer, "merlin", 1_784_000_500)], None)
    assert verdicts(pool)["N1"][0] is True
    sanctions.refresh_funders(mod)
    assert verdicts(pool)["N1"] == (False, engine.SANCTIONED, None)
    # El grifo y los exchanges no pueden ir a la lista negra.
    with pytest.raises(ForumError) as exc:
        sanctions.ban(admin, [], "no va", funder="rGrifoDeTestnetXXXXXXXXXXXXXX")
    assert exc.value.code == "common_funder"


def test_admin_can_undo_a_mistake_and_votes_come_back(store, magos, sanctions, team):
    admin, mod = team
    store.ingest("xrpl-testnet", _votes(), None)
    sanctions.ban(admin, [REAL[0]], "Error del equipo", require_warning=False)
    assert {r["candidate"]: r["votes"] for r in store.ranking("wizards", "most-powerful")}["gandalf"] == 2
    with pytest.raises(ForumError):
        sanctions.lift(mod, REAL[0], "no soy admin")
    sanctions.lift(admin, REAL[0], "Grupo mal armado")
    assert {r["candidate"]: r["votes"] for r in store.ranking("wizards", "most-powerful")}["gandalf"] == 3
    with pytest.raises(ForumError):
        sanctions.ban(admin, [ADMIN], "no va", require_warning=False)


def test_api_routes(store, magos, pool, forum, chain):
    sanctions = Sanctions(pool, forum, rebuild=store.rebuild, fetch_account_tx=chain, common_funders=(FAUCET,))
    client = TestClient(create_app(store, forum=forum, sanctions=sanctions))
    store.ingest("xrpl-testnet", _votes(), None)
    admin = enter(forum, ADMIN)
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, ADMIN, "wallet", datetime.now(timezone.utc))["token"]
    auth = {"Authorization": f"Bearer {token}"}
    assert client.get("/foro/sanciones").status_code == 401
    assert client.post("/foro/sanciones/origenes", headers=auth).json()["with_funder"] == 7
    assert client.get("/foro/sanciones", headers=auth).json()["clusters"][0]["funder"] == FARMER
    r = client.post("/foro/sanciones", headers=auth, json={"action": "warn", "addresses": FARM, "reason": "Granja"})
    assert r.json()["warned"] == 4
    r = client.post("/foro/sanciones", headers=auth,
                    json={"action": "ban", "addresses": FARM, "reason": "Granja tras aviso", "funder": FARMER})
    assert r.json()["banned"] == 4
    assert client.get(f"/wallets/{FARM[0]}/votes").json()["sanction"]["status"] == "banned"
    assert client.get(f"/wallets/{REAL[0]}/votes").json()["sanction"] is None
    me = client.get("/foro/yo", headers=auth).json()["member"]
    assert me["sanction"] is None and me["role"] == "admin"
    r = client.post("/foro/sanciones/lista-negra/quitar", headers=auth, json={"funder": FARMER, "reason": "error"})
    assert r.json()["unlisted"] is True
    assert admin["role"] == "admin"
