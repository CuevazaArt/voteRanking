"""Las firmas que este servidor le pide a Xaman (xaman.py), con un Xaman de mentira
y PostgreSQL de verdad. Falta verlo con el Xaman real (docs/CUENTA.md)."""

from __future__ import annotations

import io
import json
import urllib.request
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import firma, xaman
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.idiomas import SITE_LANGS
from voteranking_indexer.memo import VoteMemo, parse_memos
from voteranking_indexer.traduccion import Translations, load_entries
from voteranking_indexer.xaman import WalletRequests, XamanApi, XamanDown

pytestmark = pytest.mark.new_accounts

ADMIN = "rFundadorJuanAdminXXXXXXXXXXX"
PROJECT = "rProyectoXXXXXXXXXXXXXXXXXXXX"
ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
PUSH = "aaaaaaaa-0000-4000-8000-00000000abcd"
SITE = "voteranking.vercel.app"
NOW = datetime(2026, 12, 24, 12, 0, tzinfo=timezone.utc)


class FakeXaman:
    """Lo que hace Xaman con las solicitudes, y la persona en su teléfono."""

    def __init__(self) -> None:
        self.made: dict[str, dict] = {}
        self.down: int | None = None

    def _up(self) -> None:
        if self.down is not None:
            raise XamanDown(self.down)

    def create(self, body: dict) -> dict:
        self._up()
        uuid = f"{len(self.made) + 1:08d}-0000-4000-8000-0000000000aa"
        assert body["custom_meta"]["identifier"] not in [m["body"]["custom_meta"]["identifier"] for m in self.made.values()]
        assert len(body["custom_meta"]["identifier"]) <= 40
        self.made[uuid] = {"body": body, "meta": {"signed": False, "resolved": False}, "response": {}, "application": {}}
        return {"uuid": uuid, "next": {"always": f"https://xumm.app/sign/{uuid}"},
                "refs": {"qr_png": f"https://xumm.app/sign/{uuid}_q.png"}, "pushed": "user_token" in body}

    def get(self, uuid: str) -> dict:
        self._up()
        if uuid not in self.made:
            raise XamanDown(404)
        m = self.made[uuid]
        return {"meta": m["meta"], "response": m["response"], "application": m["application"],
                "custom_meta": m["body"]["custom_meta"], "payload": {"tx_type": m["body"]["txjson"]["TransactionType"]}}

    def cancel(self, uuid: str) -> dict:
        self._up()
        m = self.made[uuid]
        done = not m["meta"].get("app_opened") and not m["meta"]["resolved"]
        if done:
            m["meta"].update(cancelled=True, resolved=True)
        return {"result": {"cancelled": done, "reason": "OK"}}

    def sign(self, uuid: str, who: str = ANA, **response) -> None:
        self.made[uuid]["meta"].update(signed=True, resolved=True)
        self.made[uuid]["response"] = {"account": who, "hex": "12AB", "txid": "F" * 64, "environment_nodetype": "TESTNET",
                                       **response}
        self.made[uuid]["application"] = {"issued_user_token": PUSH}


@pytest.fixture
def x():
    return FakeXaman()


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), project_account=PROJECT, sites=("voteranking.app", SITE))


@pytest.fixture
def requests(forum, x):
    return WalletRequests(forum, x, secret="el-secreto")


def fails(call, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        call(*args, **kwargs)
    return exc.value.code


def enter(requests, x, who=ANA, years: int | None = 30) -> dict:
    asked = requests.start_sign_in(now=NOW)
    x.sign(asked["uuid"], who)
    token = requests.check_sign_in(asked["nonce"], asked["uuid"], NOW)["token"]
    member = requests.forum.session(token, NOW)
    if years:
        requests.forum.set_age(member, years, NOW)
    return requests.forum.session(token, NOW)


# ================= Entrar =================

def test_sign_in_is_free_short_and_says_where_it_is_from(requests, x):
    asked = requests.start_sign_in(host=SITE, path="/es/t/flavors", now=NOW)
    body = x.made[asked["uuid"]]["body"]
    assert body["txjson"] == {"TransactionType": "SignIn"}
    assert body["options"] == {"force_network": "TESTNET", "expire": 5, "return_url": {
        "app": f"https://{SITE}/es/t/flavors", "web": f"https://{SITE}/es/t/flavors"}}
    assert SITE in body["custom_meta"]["instruction"]
    assert asked["link"].startswith("https://xumm.app/sign/") and asked["qr"]
    # El número que abre la sesión no viaja en nada que se le mande a la persona o a Xaman.
    assert asked["nonce"] not in json.dumps(body) + asked["link"] + asked["qr"]


@pytest.mark.parametrize(("host", "path"), [
    ("evil.example", "/es"), (SITE, "//evil.example"), (SITE, "/\\evil.example"), (SITE, "https://evil.example"),
    (SITE, "/es?next=https://evil.example"), (SITE, "/es\n"), (SITE, ""), (SITE, None), (None, "/es"),
])
def test_xaman_only_goes_back_to_our_own_pages(requests, x, host, path):
    asked = requests.start_sign_in(host=host, path=path, now=NOW)
    assert "return_url" not in x.made[asked["uuid"]]["body"]["options"]


def test_the_signature_opens_the_session_once(requests, x):
    asked = requests.start_sign_in(now=NOW)
    waiting = requests.check_sign_in(asked["nonce"], asked["uuid"], NOW)
    assert waiting["meta"]["signed"] is False and "token" not in waiting
    x.sign(asked["uuid"])
    done = requests.check_sign_in(asked["nonce"], asked["uuid"], NOW + timedelta(minutes=1))
    assert done["member"]["address"] == ANA and done["push"] == PUSH
    assert requests.forum.session(done["token"], NOW)["address"] == ANA
    # La otra pestaña llega segunda: no abre otra sesión.
    assert fails(requests.check_sign_in, asked["nonce"], asked["uuid"], NOW + timedelta(minutes=1)) == "bad_challenge"


def test_only_the_browser_that_asked_can_collect_the_session(requests, x):
    asked = requests.start_sign_in(now=NOW)
    other = requests.start_sign_in(now=NOW)
    x.sign(asked["uuid"])
    # Quien vio el enlace o el código QR conoce el uuid, no el número.
    assert fails(requests.check_sign_in, other["nonce"], asked["uuid"], NOW) == "no_request"
    assert fails(requests.check_sign_in, "", asked["uuid"], NOW) == "no_request"
    assert fails(requests.cancel_sign_in, other["nonce"], asked["uuid"]) == "no_request"
    assert requests.check_sign_in(asked["nonce"], asked["uuid"], NOW)["member"]["address"] == ANA


def test_a_request_that_this_server_did_not_make_opens_nothing(requests, x):
    """La clave pública de la app está en la web: otro puede crear solicitudes con ella."""
    asked = requests.start_sign_in(now=NOW)
    fake = x.create({"txjson": {"TransactionType": "SignIn"}, "custom_meta": {"identifier": asked["nonce"]}})["uuid"]
    x.sign(fake)
    assert fails(requests.check_sign_in, asked["nonce"], fake, NOW) == "no_request"
    # Y un voto firmado tampoco sirve para entrar.
    x.made[asked["uuid"]]["body"]["txjson"] = {"TransactionType": "Payment"}
    x.sign(asked["uuid"])
    assert fails(requests.check_sign_in, asked["nonce"], asked["uuid"], NOW) == "no_request"


def test_late_and_wrong_network_signatures_are_refused(requests, x):
    late = requests.start_sign_in(now=NOW)
    x.sign(late["uuid"])
    assert fails(requests.check_sign_in, late["nonce"], late["uuid"], NOW + timedelta(minutes=11)) == "bad_challenge"
    other = requests.start_sign_in(now=NOW)
    x.sign(other["uuid"], environment_nodetype="MAINNET")
    assert fails(requests.check_sign_in, other["nonce"], other["uuid"], NOW) == "wrong_network"
    nobody = requests.start_sign_in(now=NOW)
    x.sign(nobody["uuid"], who=None)
    assert fails(requests.check_sign_in, nobody["nonce"], nobody["uuid"], NOW) == "bad_receipt"


def test_signing_in_can_be_canceled(requests, x):
    asked = requests.start_sign_in(now=NOW)
    assert requests.cancel_sign_in(asked["nonce"], asked["uuid"]) == {"result": {"cancelled": True}}
    assert requests.check_sign_in(asked["nonce"], asked["uuid"], NOW)["meta"]["cancelled"] is True


# ================= Votos y apoyos =================

def test_a_vote_can_only_go_to_the_project(requests, x):
    ana = enter(requests, x)
    asked = requests.create(ana, "vote", topic="flavors", candidate="vanilla", amount=1, push=PUSH, host=SITE, path="/en/t/flavors")
    body = x.made[asked["uuid"]]["body"]
    assert {k: body["txjson"][k] for k in ("TransactionType", "Destination", "Amount", "LastLedgerSequence")} == {
        "TransactionType": "Payment", "Destination": PROJECT, "Amount": "1", "LastLedgerSequence": 100}
    assert parse_memos(body["txjson"]["Memos"]) == VoteMemo("flavors", "vanilla")
    assert body["user_token"] == PUSH and asked["pushed"] is True
    assert body["options"]["force_network"] == "TESTNET" and body["options"]["expire"] == 10
    assert body["options"]["return_url"]["web"] == f"https://{SITE}/en/t/flavors"
    moved = requests.create(ana, "vote", topic="flavors", candidate="vanilla", move=True, amount=1)
    assert parse_memos(x.made[moved["uuid"]]["body"]["txjson"]["Memos"]).move is True


def test_xaman_says_who_the_vote_is_for_and_what_it_costs(requests, x, pool, magos):
    requests.translations = Translations(pool)
    ana = enter(requests, x)
    with pool.connection() as conn:
        topic, title, candidate, name = conn.execute(
            "SELECT t.slug::text AS a, t.title, n.slug::text AS b, n.name FROM topics t JOIN topic_candidates c ON c.topic_id = t.id "
            "JOIN nodes n ON n.id = c.node_id ORDER BY t.id, c.id LIMIT 1").fetchone().values()
        source = conn.execute("SELECT lang FROM topics WHERE slug = %s", (topic,)).fetchone()["lang"]
        load_entries(conn, [{"source": title, "source_lang": source, "lang": "de", "text": "Bestes Eis"},
                            {"source": name, "source_lang": source, "lang": "de", "text": "Vanilleeis"}])

    def reads(kind="vote", **what) -> str:
        made = requests.create(ana, kind, **{**({"topic": topic, "candidate": candidate} if kind == "vote" else {}), "amount": 1, **what})
        return x.made[made["uuid"]]["body"]["custom_meta"]["instruction"]

    assert reads() == (f"Your vote for {name} in “{title}”. It has no price: the network only asks for a minimum payment of "
                       "0.000001 XRP. This is test money, with no real value.")
    assert reads(lang="de").startswith("Deine Stimme für Vanilleeis bei „Bestes Eis“.") and "0,000001 XRP" in reads(lang="de")
    assert reads(lang="es", move=True).startswith("Mueves tu voto a ")
    boost = reads(lang="es", amount=4000)
    assert boost.startswith("Tu Empujón para ") and "Cuesta 0.004 XRP y no se puede mover." in boost
    assert reads("support", lang="es", amount=2_000_000).startswith("Tu apoyo a voteRanking: 2 XRP. No es un voto")
    assert reads(lang="xx").startswith("Your vote for ")


def test_without_the_reading_the_vote_is_still_asked(requests, x, magos):
    ana = enter(requests, x)
    asked = requests.create(ana, "vote", topic="no-existe", candidate="tampoco", amount=1)
    assert "instruction" not in x.made[asked["uuid"]]["body"]["custom_meta"]

    class Broken:
        def localize(self, *_):
            raise RuntimeError("sin base")

    requests.translations = Broken()
    with requests.forum.pool.connection() as conn:
        some = conn.execute("SELECT t.slug::text AS topic, n.slug::text AS candidate FROM topics t JOIN topic_candidates c "
                            "ON c.topic_id = t.id JOIN nodes n ON n.id = c.node_id LIMIT 1").fetchone()
    asked = requests.create(ana, "vote", **some, amount=1)
    assert "instruction" not in x.made[asked["uuid"]]["body"]["custom_meta"]


def test_what_is_read_always_fits_in_xaman():
    for lang in (*SITE_LANGS, None, "fr"):
        for kind in ("vote", "move", "boost", "support"):
            text = firma.reading(kind, drops=999_999_999, lang=lang, name="N" * 200, topic="{T} " * 100)
            assert len(text) <= firma.MAX_LETTERS and text[-1] in ".。", (lang, kind, len(text))
        assert len(firma.sign_in("voteranking.vercel.app", lang)) <= firma.MAX_LETTERS
    assert [firma.price(d, "es") for d in (1, 1500, 1_000_000, 10_000_000)] == ["0.000001 XRP", "0.0015 XRP", "1 XRP", "10 XRP"]


def test_strange_votes_are_refused(requests, x):
    ana = enter(requests, x)
    assert fails(requests.create, None, "vote", topic="flavors", candidate="vanilla", amount=1) == "login_required"
    for topic, candidate in (("", "vanilla"), ("flavors", 'x"},{'), ("Flavors", "vanilla")):
        assert fails(requests.create, ana, "vote", topic=topic, candidate=candidate, amount=1) == "not_found"
    for amount in (0, -1, 10**10):
        assert fails(requests.create, ana, "vote", topic="flavors", candidate="vanilla", amount=amount) == "bad_amount"
    # Un aviso con otra forma no llega a Xaman.
    asked = requests.create(ana, "vote", topic="flavors", candidate="vanilla", amount=1, push="no-es-uno")
    assert "user_token" not in x.made[asked["uuid"]]["body"]


def test_only_adults_pay(requests, x):
    teen, unknown = enter(requests, x, LEO, years=15), enter(requests, x, ANA, years=None)
    requests.create(teen, "vote", topic="flavors", candidate="vanilla", amount=1)  # el voto gratis, sí
    assert fails(requests.create, teen, "vote", topic="flavors", candidate="vanilla", amount=1000) == "pay_age"
    assert fails(requests.create, teen, "support", amount=1_000_000) == "pay_age"
    assert fails(requests.create, unknown, "support", amount=1_000_000) == "age_required"


def test_support_is_not_a_vote(requests, x):
    asked = requests.create(enter(requests, x), "support", amount=2_000_000)
    tx = x.made[asked["uuid"]]["body"]["txjson"]
    assert tx["Destination"] == PROJECT and tx["Amount"] == "2000000"
    assert bytes.fromhex(tx["Memos"][0]["Memo"]["MemoType"]).decode() == "voteRanking/apoyo/v0"
    assert parse_memos(tx["Memos"]) is None


def test_each_wallet_only_sees_and_cancels_its_own(requests, x):
    ana, leo = enter(requests, x, ANA), enter(requests, x, LEO)
    asked = requests.create(ana, "vote", topic="flavors", candidate="vanilla", amount=1)["uuid"]
    for call in (requests.check, requests.cancel):
        assert fails(call, leo, asked) == "no_request"
        assert fails(call, None, asked) == "login_required"
        assert fails(call, ana, "../../curated-assets") == "no_request"
        assert fails(call, ana, "99999999-0000-4000-8000-0000000000aa") == "no_request"
    x.sign(asked, dispatched_result="tesSUCCESS", dispatched_to="wss://testnet.xrpl-labs.com", signer="rSecreto")
    seen = requests.check(ana, asked)
    assert seen["meta"]["signed"] and seen["response"] == {
        "txid": "F" * 64, "hex": "12AB", "dispatched_result": "tesSUCCESS", "dispatched_to": "wss://testnet.xrpl-labs.com"}
    # Tampoco se deja mirar una entrada como si fuera un pago.
    assert fails(requests.check, ana, requests.start_sign_in(now=NOW)["uuid"]) == "no_request"


def test_only_the_admin_publishes_a_list(requests, x):
    assert fails(requests.create, enter(requests, x), "fingerprint", topic="flavors", number=1) == "forbidden"
    assert fails(requests.create, enter(requests, x, ADMIN), "fingerprint", topic="no-existe", number=1) == "not_found"


# ================= Cuando Xaman falla, y sin el secreto =================

def test_when_xaman_is_down_it_is_said(requests, x, caplog):
    ana = enter(requests, x)
    asked = requests.create(ana, "vote", topic="flavors", candidate="vanilla", amount=1)["uuid"]
    x.down = 401
    assert fails(requests.create, ana, "vote", topic="flavors", candidate="vanilla", amount=1) == "xaman_unavailable"
    assert "401" in caplog.text  # quien opera sabe que es la clave
    x.down = 0
    assert fails(requests.start_sign_in, now=NOW) == "xaman_unavailable"
    assert fails(requests.check, ana, asked) == "xaman_unavailable"
    assert fails(requests.cancel, ana, asked) == "xaman_unavailable"


def test_without_the_secret_nothing_changes(forum, monkeypatch):
    off = WalletRequests(forum, None)
    assert off.enabled is False and fails(off.start_sign_in, now=NOW) == "single_off"
    monkeypatch.setenv("VR_XAMAN_API_KEY", "clave")
    monkeypatch.delenv("VR_XAMAN_API_SECRET", raising=False)
    assert Settings.from_env().xaman() is None
    monkeypatch.setenv("VR_XAMAN_API_SECRET", " el-secreto ")
    settings = Settings.from_env()
    assert isinstance(settings.xaman(), XamanApi)
    assert "el-secreto" not in repr(settings)


def test_the_real_client_sends_the_secret_only_to_xaman(monkeypatch):
    sent = []

    class Answer(io.BytesIO):
        def __enter__(self): return self
        def __exit__(self, *_): return False

    def fake(request, timeout):
        sent.append((request.get_method(), request.full_url, dict(request.header_items())))
        if request.full_url.endswith("falta"):
            raise HTTPError(request.full_url, 404, "no", {}, None)
        if request.full_url.endswith("roto"):
            return Answer(b"<html>")
        return Answer(b'{"uuid": "1"}')

    monkeypatch.setattr(urllib.request, "urlopen", fake)
    api = XamanApi("clave", "secreto")
    assert api.create({"txjson": {}}) == {"uuid": "1"}
    api.cancel("abc")
    for path, status in (("falta", 404), ("roto", 0)):
        with pytest.raises(XamanDown) as exc:
            api.get(path)
        assert exc.value.status == status and "secreto" not in str(exc.value)
    assert [s[:2] for s in sent] == [("POST", xaman.API), ("DELETE", f"{xaman.API}/abc"), ("GET", f"{xaman.API}/falta"),
                                    ("GET", f"{xaman.API}/roto")]
    assert all(s[2]["X-api-secret"] == "secreto" for s in sent)


# ================= Por la API =================

def test_through_the_api(forum, x):
    settings = Settings(project_account=PROJECT, xrpl_url="", cost_unit_drops=1000, poll_seconds=5)
    from voteranking_indexer.store import Store
    app = create_app(store=Store(forum.pool, settings.rules()), settings=settings, forum=forum,
                     wallet_requests=WalletRequests(forum, x, secret="s"))
    web = TestClient(app)
    assert web.get("/jury-room/me").json()["account"]["server_requests"] is True
    asked = web.post("/jury-room/sign-in/wallet", json={"back": "/es"}, headers={"X-VR-Sitio": SITE}).json()
    assert x.made[asked["uuid"]]["body"]["options"]["return_url"]["app"] == f"https://{SITE}/es"
    ids = {"nonce": asked["nonce"], "uuid": asked["uuid"]}
    assert web.post("/jury-room/sign-in/wallet/check", json=ids).json()["meta"]["signed"] is False
    x.sign(asked["uuid"])
    done = web.post("/jury-room/sign-in/wallet/check", json=ids).json()
    auth = {"Authorization": f"Bearer {done['token']}"}
    vote = {"kind": "vote", "topic": "flavors", "candidate": "vanilla", "amount": 1}
    assert web.post("/jury-room/wallet-requests", json=vote).status_code == 401
    made = web.post("/jury-room/wallet-requests", json=vote, headers=auth).json()
    assert web.post("/jury-room/wallet-requests/check", json={"uuid": made["uuid"]}, headers=auth).json()["meta"]["signed"] is False
    assert web.post("/jury-room/wallet-requests/cancel", json={"uuid": made["uuid"]}, headers=auth).json()["result"]["cancelled"]
    assert web.post("/jury-room/wallet-requests", json={**vote, "kind": "otra"}, headers=auth).status_code == 422


