"""El aviso por correo de un mensaje de contacto (contact_notice.py, docs/CONTACTO.md).

Nunca se llama al servicio de correo: contesta un servidor de mentira, en esta misma máquina.
"""

from __future__ import annotations

import json
import logging
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.contact import REASONS, Contact, ContactRules
from voteranking_indexer.contact_notice import API, DAY, PER_DAY, REASONS as LABELS, ContactNotice, TESTS_PER_DAY

CUENTA = "0123456789abcdef0123456789abcdef"
CLAVE = "clave-de-mentira"
PARA = "quien.administra@ejemplo.org"
DE = "avisos@sitio.example"
UNO = {"folio": "VR-7K2M-9QXD", "reason": "privacy", "received_at": "2026-12-29T02:12:18Z"}
NOMBRE, CORREO = "Ana Pérez", "ana@ejemplo.org"
MENSAJE = "Quiero saber qué datos míos guarda voteRanking fuera de la cadena y cómo corregirlos."
ENVIADO = (200, {"success": True, "errors": [], "messages": [], "result": {
    "message_id": "<x@sitio.example>", "delivered": [PARA], "permanent_bounces": [], "queued": [], "suppressed_recipients": []}})


def falla(status: int, code: int) -> tuple[int, dict]:
    return status, {"success": False, "errors": [{"code": code, "message": f"no: {PARA}"}], "messages": [], "result": None}


class Correo:
    """Contesta lo que se le ponga en `respuestas`, en orden; la última se repite."""

    def __init__(self) -> None:
        self.respuestas: list = [ENVIADO]
        self.pedidos: list[dict] = []
        yo = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                largo = int(self.headers["Content-Length"])
                yo.pedidos.append({"ruta": self.path, "clave": self.headers["Authorization"],
                                   "correo": json.loads(self.rfile.read(largo))})
                status, cuerpo = yo.respuestas.pop(0) if len(yo.respuestas) > 1 else yo.respuestas[0]
                self.send_response(status)
                if status == 302:
                    self.send_header("Location", yo.base + "/otro")
                datos = cuerpo if isinstance(cuerpo, bytes) else json.dumps(cuerpo).encode()
                self.send_header("Content-Length", str(len(datos)))
                self.end_headers()
                self.wfile.write(datos)

            def log_message(self, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.base = f"http://127.0.0.1:{self.server.server_port}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def aviso(self, **more) -> ContactNotice:
        self.pausas: list[float] = []
        return ContactNotice(**{"account": CUENTA, "key": CLAVE, "sender": DE, "to": PARA, "base": self.base,
                                "sleep": self.pausas.append, **more})


@pytest.fixture
def correo():
    fake = Correo()
    yield fake
    fake.server.shutdown()
    fake.server.server_close()


# ================= El aviso =================

def test_the_notice_carries_the_folio_the_reason_and_the_time(correo):
    assert correo.aviso().send(**UNO) is True
    (pedido,) = correo.pedidos
    assert pedido["ruta"] == f"/accounts/{CUENTA}/email/sending/send" and pedido["clave"] == f"Bearer {CLAVE}"
    mail = pedido["correo"]
    assert set(mail) == {"to", "from", "subject", "text"}
    assert mail["to"] == PARA and mail["from"] == {"address": DE, "name": "voteRanking"}
    assert mail["subject"] == "Mensaje de contacto VR-7K2M-9QXD"
    assert "Folio: VR-7K2M-9QXD\nMotivo: Mis datos\nHora: 29/12/2026 02:12 UTC" in mail["text"]
    assert "http" not in mail["text"]


def test_every_reason_of_the_form_has_its_name():
    assert set(LABELS) == set(REASONS)


@pytest.mark.parametrize("primera", [falla(429, 10004), falla(500, 10002), falla(409, 10206), falla(503, 10100)])
def test_a_passing_failure_is_tried_again(correo, primera):
    correo.respuestas = [primera, ENVIADO]
    assert correo.aviso().send(**UNO) is True
    assert len(correo.pedidos) == 2 and correo.pausas == [3.0]


def test_it_gives_up_after_three_tries(correo, caplog):
    correo.respuestas = [falla(500, 10002)]
    assert correo.aviso().send(**UNO) is False
    assert len(correo.pedidos) == 3 and "contestó 500 (error 10002)" in caplog.text


@pytest.mark.parametrize("respuesta, dice", [
    (falla(403, 10208), "contestó 403 (error 10208)"),
    (falla(401, 10101), "contestó 401 (error 10101)"),
    ((302, b""), "contestó 302 (error sin número)"),
    ((400, b"<html>"), "contestó 400 (error sin número)"),
    ((200, b"hola"), "no se entiende"),
    ((200, {"result": {"delivered": [], "queued": [], "permanent_bounces": [PARA]}}), "rechazó la dirección"),
])
def test_a_final_failure_is_not_repeated_and_the_log_names_nobody(correo, caplog, respuesta, dice):
    correo.respuestas = [respuesta]
    aviso = correo.aviso()
    assert aviso.send(**UNO) is False
    assert len(correo.pedidos) == 1  # tampoco sigue la redirección, que se llevaría la clave
    assert dice in caplog.text and UNO["folio"] in caplog.text
    for secreto in (PARA, DE, CLAVE, CUENTA):
        assert secreto not in caplog.text + repr(aviso)


def test_without_connection_it_does_not_raise(correo, caplog):
    aviso = correo.aviso(base="http://127.0.0.1:9")
    assert aviso.send(**UNO) is False and correo.pausas == [3.0, 15.0]
    assert "no contestó" in caplog.text


def test_a_flood_of_messages_is_not_a_flood_of_mail(correo):
    ahora = [0.0]
    aviso = correo.aviso(clock=lambda: ahora[0])
    assert [aviso.send(**UNO) for _ in range(PER_DAY + 3)] == [True] * PER_DAY + [False] * 3
    textos = [p["correo"]["text"] for p in correo.pedidos]
    assert len(textos) == PER_DAY and ["el último" in t for t in textos] == [False] * (PER_DAY - 1) + [True]
    ahora[0] = DAY
    assert aviso.send(**UNO) is True


def test_a_test_says_so_and_does_not_spend_the_notices_of_the_rest(correo):
    aviso = correo.aviso(per_day=1)
    assert all(aviso.send(**UNO, test=True) for _ in range(TESTS_PER_DAY))
    assert aviso.send(**UNO, test=True) is False
    mail = correo.pedidos[0]["correo"]
    assert mail["subject"] == "[Prueba] Mensaje de contacto VR-7K2M-9QXD" and mail["text"].startswith("ES UNA PRUEBA")
    assert aviso.send(**UNO) is True and "PRUEBA" not in correo.pedidos[-1]["correo"]["text"]


def test_the_key_only_travels_encrypted():
    assert API.startswith("https://")
    with pytest.raises(ValueError):
        ContactNotice(account=CUENTA, key=CLAVE, sender=DE, to=PARA, base="http://otro.example")


# ================= Encenderlo =================

TODO = {"VR_AVISO_CONTACTO": "1", "VR_AVISO_PARA": PARA, "VR_AVISO_DE": DE, "VR_AVISO_CUENTA": CUENTA, "VR_AVISO_CLAVE": CLAVE}


def ajustes(monkeypatch, **cambios) -> Settings:
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:x@host/db")
    for nombre, valor in {**TODO, **cambios}.items():
        monkeypatch.setenv(nombre, valor)
    return Settings.from_env()


def test_it_is_off_by_default(monkeypatch):
    for nombre in TODO:
        monkeypatch.delenv(nombre, raising=False)
    settings = Settings.from_env()
    assert not settings.contact_notice_on and settings.contact_notice() is None and len(settings.contact_notice_missing()) == 4


def test_with_everything_it_turns_on_and_hides_its_data(monkeypatch):
    settings = ajustes(monkeypatch)
    assert settings.contact_notice_missing() == [] and isinstance(settings.contact_notice(), ContactNotice)
    for secreto in (PARA, DE, CLAVE, CUENTA):
        assert secreto not in repr(settings)
    assert ajustes(monkeypatch, VR_AVISO_CONTACTO="").contact_notice() is None


@pytest.mark.parametrize("nombre, valor", [
    ("VR_AVISO_PARA", ""), ("VR_AVISO_PARA", "a@b.org, c@d.org"), ("VR_AVISO_PARA", "Ana <a@b.org>"), ("VR_AVISO_PARA", "a@b"),
    ("VR_AVISO_DE", ""), ("VR_AVISO_CUENTA", "../otra"), ("VR_AVISO_CLAVE", ""), ("VR_AVISO_CLAVE", "con espacio"),
])
def test_with_one_wrong_value_it_stays_off_and_says_which(monkeypatch, nombre, valor):
    settings = ajustes(monkeypatch, **{nombre: valor})
    (falta,) = settings.contact_notice_missing()
    assert falta.startswith(nombre) and settings.contact_notice() is None


# ================= Desde el formulario =================

def app(store, pool, **more) -> TestClient:
    settings = Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5, **more.pop("ajustes", {}))
    return TestClient(create_app(store, settings, None, Contact(pool, secret="llave", rules=ContactRules(min_seconds=0)), **more))


def escribe(client: TestClient, **cambios):
    ticket = client.get("/jury-room/contact/ticket").json()["ticket"]
    return client.post("/jury-room/contact", json={"ticket": ticket, "reason": "support", "name": NOMBRE, "email": CORREO,
                                                   "body": MENSAJE, "confirmed": True, "lang": "es", **cambios})


def guardados(pool) -> list[str]:
    with pool.connection() as conn:
        return [r["folio"] for r in conn.execute("SELECT folio FROM contact_messages ORDER BY id")]


def test_a_stored_message_sends_a_notice_without_personal_data(store, pool, correo):
    res = escribe(app(store, pool, contact_notice=correo.aviso()))
    assert res.status_code == 200 and set(res.json()) == {"folio", "reason", "received_at", "test"}
    (pedido,) = correo.pedidos
    texto = json.dumps(pedido["correo"], ensure_ascii=False)
    assert res.json()["folio"] in texto and "Algo no funciona" in texto
    for privado in (NOMBRE, "Ana", CORREO, MENSAJE, "datos míos"):
        assert privado not in texto


def test_a_refused_message_sends_nothing(store, pool, correo):
    client = app(store, pool, contact_notice=correo.aviso())
    assert escribe(client, email="nada").status_code == 422
    assert escribe(client, website="x").status_code == 422
    assert correo.pedidos == [] and guardados(pool) == []


def test_if_the_mail_fails_the_message_stays(store, pool, correo):
    correo.respuestas = [falla(403, 10208)]
    res = escribe(app(store, pool, contact_notice=correo.aviso()))
    assert res.status_code == 200 and guardados(pool) == [res.json()["folio"]]


def test_half_configured_it_warns_and_the_form_still_works(store, pool, caplog):
    with caplog.at_level(logging.WARNING):
        client = app(store, pool, ajustes={"contact_notice_on": True, "contact_notice_to": PARA})
    assert "sigue apagado. Falta: VR_AVISO_DE" in caplog.text and PARA not in caplog.text
    assert escribe(client).status_code == 200 and len(guardados(pool)) == 1
