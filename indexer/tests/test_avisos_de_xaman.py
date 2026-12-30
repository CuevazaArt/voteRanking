"""Los avisos de Xaman y cuántas veces se le pregunta (xaman_watch.py), con un reloj y un
Xaman de mentira. Falta ver un aviso de verdad (docs/AVISOS_DE_XAMAN.md)."""

from __future__ import annotations

import hashlib
import hmac
import json
import logging

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import xaman_watch
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.xaman import WalletRequests
from voteranking_indexer.xaman_watch import XamanDown, XamanWatch, genuine

from test_xaman import ANA, LEO, NOW, PROJECT, SITE, FakeXaman, fails, forum  # noqa: F401

pytestmark = [pytest.mark.new_accounts, pytest.mark.real_pace]

SECRET = "0c7a4e1f-1111-4222-8333-944455566677"
STAMP = "1798341000000"


class Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


class Counted(FakeXaman):
    """El Xaman de mentira, contando lo que se le pregunta."""

    def __init__(self) -> None:
        super().__init__()
        self.looks: list[str] = []

    def get(self, uuid: str) -> dict:
        self.looks.append(uuid)
        return super().get(uuid)

    def open(self) -> str:
        n = len(self.made)
        return self.create({"txjson": {"TransactionType": "Payment"}, "custom_meta": {"identifier": f"p{n}"}, "options": {}})["uuid"]


def notice_for(uuid: str, signed: bool = True, tx: str | None = "F" * 64) -> bytes:
    """Un aviso como el de su documentación."""
    return json.dumps({
        "meta": {"url": "https://x/xaman/notice", "application_uuidv4": "a", "payload_uuidv4": uuid, "opened_by_deeplink": True},
        "custom_meta": {"identifier": "p", "blob": {}, "instruction": "Hey ❤️ ¡vota!"},
        "payloadResponse": {"payload_uuidv4": uuid, "reference_call_uuidv4": "b", "signed": signed, "user_token": True,
                            "return_url": {"app": "https://x", "web": "https://x"}, "txid": tx},
        "userToken": None}, ensure_ascii=False, separators=(",", ":")).encode()


def seal(body: bytes, secret: str = SECRET, stamp: str = STAMP) -> str:
    """La firma, como la hace el ejemplo de su documentación: sin el primer guion."""
    return hmac.new(secret.replace("-", "", 1).encode(), stamp.encode() + body, hashlib.sha1).hexdigest()


def tell(watch: XamanWatch, uuid: str, **what) -> bool:
    body = notice_for(uuid, **what)
    return watch.notice(STAMP, seal(body), body)


@pytest.fixture
def clock():
    return Clock()


@pytest.fixture
def xaman():
    return Counted()


@pytest.fixture
def watch(xaman, clock):
    return XamanWatch(xaman, secret=SECRET, clock=clock)


def working(watch, clock) -> None:
    """Ya se vio que los avisos llegan."""
    assert tell(watch, "77777777-0000-4000-8000-0000000000aa")
    assert watch.notices == "working"


def made(watch) -> str:
    return watch.create({"txjson": {"TransactionType": "Payment"}, "custom_meta": {"identifier": f"p{len(watch.api.made)}"}, "options": {}})["uuid"]


# ================= ¿Es de Xaman? =================

def test_only_who_has_the_secret_can_send_a_notice():
    body = notice_for("11111111-0000-4000-8000-0000000000aa")
    good = seal(body)
    assert genuine(SECRET, STAMP, good, body) and genuine(SECRET, STAMP, good.upper(), body)
    # También si Xaman le quita todos los guiones, o si el cuerpo llega con otros espacios.
    assert genuine(SECRET, STAMP, hmac.new(SECRET.replace("-", "").encode(), STAMP.encode() + body, hashlib.sha1).hexdigest(), body)
    assert genuine(SECRET, STAMP, good, json.dumps(json.loads(body), indent=2).encode())
    for secret, stamp, signature, sent in (
        (SECRET, STAMP, seal(body, "otro-secreto"), body), (SECRET, "1798341000001", good, body),
        (SECRET, STAMP, good, body.replace(b'"signed":true', b'"signed":false')), (SECRET, STAMP, "", body),
        (SECRET, "", seal(body, stamp=""), body), ("", STAMP, seal(body, ""), body), (SECRET, STAMP, "ñ", body),
        (SECRET, STAMP, seal(b"no es json"), b"no es json"), (SECRET, STAMP, seal(b"[" * 9000), b"[" * 9000),
    ):
        assert genuine(secret, stamp, signature, sent) is False


def test_a_false_notice_changes_nothing(watch, xaman, clock, caplog):
    uuid = made(watch)
    body = notice_for(uuid)
    for _ in range(50):
        assert watch.notice(STAMP, seal(body, "otro-secreto"), body) is False
    assert watch.notices == "not_seen" and watch.told(uuid) is None
    assert watch.get(uuid)["meta"]["signed"] is None and xaman.looks == []
    assert sum("no está firmado" in r.message for r in caplog.records) == 1  # no llena el registro


def test_strange_but_genuine_notices_do_not_break_anything(watch):
    for data in ([], {}, {"payloadResponse": None, "meta": None}, {"payloadResponse": []}, {"meta": {"payload_uuidv4": "../x"}},
                 {"payloadResponse": {"payload_uuidv4": 7}}, "hola", None):
        body = json.dumps(data, separators=(",", ":")).encode()
        assert watch.notice(STAMP, seal(body), body) is True
    assert watch.notices == "not_seen"


# ================= Mirar solo cuando hay motivo =================

def test_with_notices_a_signature_costs_one_look(watch, xaman, clock):
    working(watch, clock)
    uuid = made(watch)
    for _ in range(5):  # la web pregunta cada 5 segundos mientras la persona firma
        clock.now += 5
        assert not watch.get(uuid)["meta"]["signed"]
    assert xaman.looks == []
    xaman.sign(uuid, dispatched_result="tesSUCCESS")
    assert tell(watch, uuid)
    clock.now += 1
    seen = watch.get(uuid)
    assert seen["meta"]["signed"] and seen["response"]["account"] == ANA  # lo dice la solicitud, no el aviso
    for _ in range(100):
        clock.now += 5
        assert watch.get(uuid)["meta"]["signed"]
    assert xaman.looks == [uuid]


def test_a_repeated_late_or_early_notice_asks_nothing_more(watch, xaman, clock):
    uuid = made(watch)
    xaman.sign(uuid, dispatched_result="tesSUCCESS")
    for _ in range(5):
        tell(watch, uuid)
    clock.now += 1
    assert watch.get(uuid)["meta"]["signed"]
    for _ in range(5):  # Xaman reintenta, o alguien repite uno que vio
        tell(watch, uuid)
        clock.now += 60
        assert watch.get(uuid)["meta"]["signed"]
    assert xaman.looks == [uuid]
    # Uno viejo que dice que se rechazó no deshace la firma.
    tell(watch, uuid, signed=False, tx=None)
    clock.now += 5
    assert watch.get(uuid)["meta"]["signed"] and len(xaman.looks) == 1


def test_the_notice_alone_is_never_believed(watch, xaman, clock):
    """Dice que se firmó, y la solicitud dice que no: no se firmó. Se mira unas veces más
    por si Xaman tarda en reflejarlo, y ya."""
    working(watch, clock)
    uuid = made(watch)
    tell(watch, uuid)
    for _ in range(5):
        clock.now += 5
        assert not watch.get(uuid)["meta"]["signed"]
    assert len(xaman.looks) == xaman_watch.NOTICE_LOOKS


def test_a_notice_can_arrive_before_the_answer_to_the_request(watch, xaman, clock):
    uuid = xaman.open()
    xaman.sign(uuid)
    tell(watch, uuid)
    clock.now += 1
    assert watch.get(uuid)["meta"]["signed"] and len(xaman.looks) == 1


def test_a_lost_notice_leaves_nobody_stuck(watch, xaman, clock):
    working(watch, clock)
    uuid = made(watch)
    xaman.sign(uuid, dispatched_result="tesSUCCESS")  # y su aviso no llega nunca
    waited = 0
    while not watch.get(uuid)["meta"]["signed"]:
        clock.now += 5
        waited += 5
        assert waited <= xaman_watch.BACKUP_SECONDS
    assert len(xaman.looks) == 1
    # Una sola pudo tardar. Si sigue sin llegar ninguno, se vuelve a preguntar seguido.
    assert watch.notices == "working"
    clock.now += xaman_watch.MISSED_SECONDS + 1
    assert watch.notices == "missing"
    other = made(watch)
    clock.now += 5
    watch.get(other)
    assert xaman.looks[-1] == other
    tell(watch, uuid)  # llegó tarde: vuelven a servir
    assert watch.notices == "working"


def test_the_page_can_say_that_something_moved_a_few_times(watch, xaman, clock):
    working(watch, clock)
    uuid = made(watch)
    assert not watch.get(uuid, moved=True)["meta"]["signed"] and len(xaman.looks) == 1
    xaman.sign(uuid, dispatched_result="tesSUCCESS")
    clock.now += 0.5  # demasiado pronto para volver a mirar, pero no se olvida
    assert not watch.get(uuid, moved=True)["meta"]["signed"]
    clock.now += 5
    assert watch.get(uuid)["meta"]["signed"] and len(xaman.looks) == 2
    tell(watch, uuid)
    # Un navegador que lo diga sin parar no gasta más que su parte.
    noisy = made(watch)
    before = len(xaman.looks)
    for _ in range(200):
        clock.now += 2.5
        watch.get(noisy, moved=True)
    backup = 200 * 2.5 / xaman_watch.BACKUP_SECONDS
    assert len(xaman.looks) - before <= xaman_watch.MOVED_LOOKS + backup


def test_without_notices_it_works_as_before(watch, xaman, clock):
    """Mientras nadie ponga la dirección en la consola de Xaman."""
    uuid = made(watch)
    for _ in range(4):
        clock.now += 5
        assert not watch.get(uuid)["meta"]["signed"]
    assert len(xaman.looks) == 4
    xaman.sign(uuid)
    clock.now += 5
    assert watch.get(uuid)["meta"]["signed"] and watch.notices == "not_seen"


def test_with_many_signing_the_backup_leaves_room_for_the_rest(watch, xaman, clock):
    many = [made(watch) for _ in range(20)]
    clock.now += 61
    for _ in range(24):  # dos minutos
        clock.now += 5
        for uuid in many:
            watch.get(uuid)
    assert len(xaman.looks) <= 3 * xaman_watch.BACKUP_ROOM
    # A nadie se le olvida del todo, y aunque no quede lugar para el respaldo un aviso se atiende.
    assert set(xaman.looks) == set(many)
    xaman.sign(many[7])
    tell(watch, many[7])
    clock.now += 3
    assert watch.get(many[7])["meta"]["signed"]


def test_a_rejected_or_canceled_request_is_closed(watch, xaman, clock):
    working(watch, clock)
    no, gone, kept = made(watch), made(watch), made(watch)
    xaman.made[no]["meta"].update(resolved=True)
    tell(watch, no, signed=False, tx=None)
    clock.now += 1
    assert watch.get(no)["meta"]["resolved"] and not watch.get(no)["meta"]["signed"]
    assert watch.cancel(gone)["result"]["cancelled"] and watch.get(gone)["meta"]["cancelled"]
    clock.now += 500
    watch.get(gone)
    assert gone not in xaman.looks
    # La que Xaman no dejó cancelar se mira: pudo firmarse justo antes.
    xaman.sign(kept)
    assert not watch.cancel(kept)["result"]["cancelled"] and watch.get(kept)["meta"]["signed"]


def test_an_expired_request_can_still_be_signed(watch, xaman, clock):
    """El plazo de Xaman es para abrirla: quien ya la tenía abierta puede firmarla después."""
    working(watch, clock)
    uuid = made(watch)
    xaman.made[uuid]["meta"].update(expired=True, app_opened=True)
    clock.now += 31
    assert watch.get(uuid)["meta"]["expired"]
    xaman.sign(uuid)
    tell(watch, uuid)
    clock.now += 3
    assert watch.get(uuid)["meta"]["signed"]


def test_what_the_network_answered_is_asked_twice_at_most(watch, xaman, clock):
    working(watch, clock)
    late, silent = made(watch), made(watch)
    for uuid in (late, silent):
        xaman.sign(uuid)
        tell(watch, uuid)
        clock.now += 1
        assert watch.get(uuid)["meta"]["signed"]
    xaman.made[late]["response"]["dispatched_result"] = "tesSUCCESS"
    for _ in range(20):
        clock.now += 2
        watch.get(late), watch.get(silent)
    assert watch.get(late)["response"]["dispatched_result"] == "tesSUCCESS"
    assert xaman.looks.count(late) == 2 and xaman.looks.count(silent) == 3


# ================= Cuando Xaman falla =================

def test_when_xaman_does_not_answer(watch, xaman, clock, caplog):
    working(watch, clock)
    uuid = made(watch)
    xaman.down = 0
    clock.now += 31
    assert not watch.get(uuid)["meta"]["signed"]  # nadie dijo nada: sigue como se supo
    clock.now += 3
    with pytest.raises(XamanDown):
        watch.get(uuid, moved=True)  # algo pasó y no se sabe qué: no se inventa
    xaman.down = None
    xaman.sign(uuid)
    clock.now += 3
    assert watch.get(uuid)["meta"]["signed"]  # y no se olvidó de mirar


def test_when_xaman_says_it_is_too_much_the_backup_stops(watch, xaman, clock, caplog):
    uuid = made(watch)
    xaman.down = 429
    clock.now += 5
    watch.get(uuid)
    assert "demasiadas" in caplog.text
    asked = len(xaman.looks)
    for _ in range(3):
        clock.now += 5
        watch.get(uuid)
    assert len(xaman.looks) == asked
    xaman.down = None
    clock.now += xaman_watch.QUIET_SECONDS
    watch.get(uuid)
    assert len(xaman.looks) == asked + 1


def test_asking_for_too_many_signatures_does_not_stop_who_already_signed(watch, xaman, clock):
    """Xaman frena antes las solicitudes nuevas: quien ya firmó no espera por quien empieza."""
    uuid = made(watch)
    create, refused = xaman.create, []

    def full(_body):
        refused.append(1)
        raise XamanDown(429)

    xaman.create = full
    for _ in range(20):
        with pytest.raises(XamanDown):
            watch.create({"txjson": {}, "custom_meta": {}})
    assert len(refused) == 1  # no insiste: contesta lo mismo sin gastar otra llamada
    xaman.sign(uuid)
    tell(watch, uuid)
    clock.now += 1
    assert watch.get(uuid)["meta"]["signed"]
    xaman.create = create
    clock.now += xaman_watch.PAUSE_SECONDS
    assert made(watch)


def test_after_a_restart_each_request_is_looked_at_once(xaman, clock):
    uuid = xaman.open()
    fresh = XamanWatch(xaman, secret=SECRET, clock=clock)
    assert not fresh.get(uuid)["meta"]["signed"] and xaman.looks == [uuid]
    clock.now += 1
    fresh.get(uuid)
    assert xaman.looks == [uuid]


def test_made_up_requests_cannot_spend_the_whole_allowance(watch, xaman, clock):
    for n in range(500):
        with pytest.raises(XamanDown):
            watch.get(f"{n:08x}-0000-4000-8000-0000000000ff")
    assert len(xaman.looks) == xaman_watch.MORE_ROOM
    assert len(watch._known) == 0


def test_it_does_not_remember_forever(watch, xaman, clock, monkeypatch):
    old = made(watch)
    clock.now += xaman_watch.KEPT_SECONDS + 1
    made(watch)
    assert old not in watch._known
    monkeypatch.setattr(xaman_watch, "MAX_KEPT", 5)
    for _ in range(20):
        made(watch)
    assert len(watch._known) == 5


# ================= De punta a punta =================

@pytest.fixture
def requests(forum, xaman, clock):
    out = WalletRequests(forum, xaman, secret=SECRET)
    out.api._clock = clock
    return out


def test_a_notice_does_not_open_a_session(requests, xaman, clock):
    asked = requests.start_sign_in(now=NOW)
    ids = asked["nonce"], asked["uuid"]
    # Un aviso auténtico de algo que no se firmó no abre nada.
    assert tell(requests.api, asked["uuid"])
    clock.now += 1
    assert "token" not in requests.check_sign_in(*ids, NOW)
    with requests.forum.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_members").fetchone()["n"] == 0
    # Firmada de verdad, la abre quien tiene el número, una vez, aunque el aviso se repita.
    xaman.sign(asked["uuid"])
    tell(requests.api, asked["uuid"])
    clock.now += 3
    assert fails(requests.check_sign_in, "otro-numero", asked["uuid"], NOW) == "no_request"
    opened = requests.check_sign_in(*ids, NOW)
    assert opened["member"]["address"] == ANA
    tell(requests.api, asked["uuid"])
    clock.now += 3
    assert requests.check_sign_in(*ids, NOW)["token"] == opened["token"]
    with requests.forum.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_sessions").fetchone()["n"] == 1


def test_nobody_sees_the_signature_of_someone_else(requests, xaman, clock):
    def come_in(who):
        asked = requests.start_sign_in(now=NOW)
        xaman.sign(asked["uuid"], who)
        session = requests.check_sign_in(asked["nonce"], asked["uuid"], NOW, moved=True)
        return requests.forum.set_age(requests.forum.session(session["token"], NOW), 30, NOW) and requests.forum.session(session["token"], NOW)

    ana, leo = come_in(ANA), come_in(LEO)
    uuid = requests.create(ana, "vote", topic="flavors", candidate="vanilla", amount=1)["uuid"]
    xaman.sign(uuid)
    tell(requests.api, uuid)
    clock.now += 3
    looks = len(xaman.looks)
    for _ in range(30):  # ni le gasta las miradas a su dueña, aunque haya visto el enlace
        clock.now += 3
        assert fails(requests.check, leo, uuid, moved=True) == "no_request"
        assert fails(requests.check_sign_in, "otro-numero", uuid, NOW, moved=True) == "no_request"
    assert len(xaman.looks) == looks
    assert fails(requests.check, None, uuid) == "login_required"
    assert requests.check(ana, uuid)["response"]["txid"] == "F" * 64
    assert len(xaman.looks) == looks + 1


@pytest.fixture
def web(forum, xaman):
    from voteranking_indexer.store import Store

    settings = Settings(project_account=PROJECT, xrpl_url="", cost_unit_drops=1000, poll_seconds=5, bridge_key="la-llave")
    wallet_requests = WalletRequests(forum, xaman, secret=SECRET)
    return TestClient(create_app(store=Store(forum.pool, settings.rules()), settings=settings, forum=forum,
                                 wallet_requests=wallet_requests))


def test_through_the_api(web, xaman, caplog):
    caplog.set_level(logging.INFO)
    bridge = {"X-VR-Puente": "la-llave", "X-VR-Visitante": "1.2.3.4", "X-VR-Sitio": SITE}
    assert web.get("/health").json()["signature_notices"] == "not_seen"
    asked = web.post("/jury-room/sign-in/wallet", json={}, headers=bridge).json()
    ids = {"nonce": asked["nonce"], "uuid": asked["uuid"]}
    xaman.sign(asked["uuid"])
    body = notice_for(asked["uuid"])
    head = {"x-xumm-request-timestamp": STAMP, "x-xumm-request-signature": seal(body), "content-type": "application/json"}
    # Sin la firma, con otra, o demasiado grande: no hace nada, y la respuesta no cuenta nada.
    for sent, headers, status in ((body, {}, 401), (body, {**head, "x-xumm-request-signature": "0" * 40}, 401),
                                  (b"", head, 401), (body + b" " * 40_000, head, 413)):
        answer = web.post("/xaman/notice", content=sent, headers=headers)
        assert answer.status_code == status and set(answer.json()) == {"error"}
    assert web.get("/health").json()["signature_notices"] == "not_seen"
    assert web.get("/xaman/notice").status_code == 405
    # Xaman no pasa por el puente de la web: no lleva su llave.
    answer = web.post("/xaman/notice", content=body, headers=head)
    assert answer.status_code == 200 and answer.json() == {"ok": True}
    assert web.get("/health").json()["signature_notices"] == "working"
    assert web.post("/jury-room/sign-in/wallet/check", json=ids, headers=bridge).json()["member"]["address"] == ANA
    # Ni el secreto ni de quién es la firma quedan en el registro.
    assert SECRET not in caplog.text and ANA not in caplog.text and asked["uuid"] not in caplog.text


def test_a_notice_does_not_empty_the_read_cache(web):
    web.get("/home")
    assert web.get("/home").headers["X-VR-Cache"] == "hit"
    body = notice_for("11111111-0000-4000-8000-0000000000aa")
    assert web.post("/xaman/notice", content=body, headers={
        "x-xumm-request-timestamp": STAMP, "x-xumm-request-signature": seal(body)}).status_code == 200
    assert web.get("/home").headers["X-VR-Cache"] == "hit"


def test_without_the_secret_there_is_nothing_to_notify(forum):
    from voteranking_indexer.store import Store

    settings = Settings(project_account=PROJECT, xrpl_url="", cost_unit_drops=1000, poll_seconds=5)
    web = TestClient(create_app(store=Store(forum.pool, settings.rules()), settings=settings, forum=forum,
                                wallet_requests=WalletRequests(forum, None)))
    assert web.get("/health").json()["signature_notices"] is None
    assert web.post("/xaman/notice", content=b"{}").status_code == 404
