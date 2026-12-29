"""El formulario de contacto, contra PostgreSQL de verdad."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.contact import Contact, ContactRules, detail
from voteranking_indexer.forum import Forum, ForumError

ADMIN = "rFundadorAdminXXXXXXXXXXXXXXX"
FAN = "rFanAXXXXXXXXXXXXXXXXXXXXXXXXX"
T0 = datetime(2026, 12, 15, 12, 0, tzinfo=timezone.utc)
MENSAJE = "Quiero saber qué datos míos guarda voteRanking fuera de la cadena y cómo corregirlos."


@pytest.fixture
def contact(pool):
    return Contact(pool, secret="llave-de-prueba", rules=ContactRules(total_per_day=6))


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), practice_login=True)


def enter(forum: Forum, address: str) -> dict:
    with forum.pool.connection() as conn:
        session = forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))
    return {**forum.session(session["token"]), "token": session["token"]}


def send(contact: Contact, at: datetime = T0, wait: int = 30, **changes) -> dict:
    """Un envío correcto, con lo que se quiera cambiar. El boleto se pidió `wait` segundos antes."""
    data = {
        "ticket": contact.ticket(at - timedelta(seconds=wait))["ticket"], "reason": "privacy",
        "name": "Ana Pérez", "email": "ana@ejemplo.org", "body": MENSAJE, "confirmed": True,
        "visitor": "203.0.113.7", "now": at,
    }
    data.update(changes)
    return contact.send(**data)


def code(exc_info) -> str:
    return exc_info.value.code


def rows(pool) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute("SELECT * FROM contact_messages ORDER BY id").fetchall()


# ================= Enviar =================

def test_a_message_gets_a_folio_and_is_stored(contact, pool):
    out = send(contact, lang="es")
    assert out["reason"] == "privacy" and out["received_at"] == "2026-12-15T12:00:00Z"
    assert len(out["folio"]) == 12 and out["folio"].startswith("VR-")
    assert not set(out["folio"][3:].replace("-", "")) & set("ILOU")
    (row,) = rows(pool)
    assert (row["folio"], row["name"], row["email"], row["body"], row["lang"], row["status"]) == (
        out["folio"], "Ana Pérez", "ana@ejemplo.org", MENSAJE, "es", "new")


def test_the_visitor_address_is_never_stored(contact, pool):
    send(contact, visitor="203.0.113.7")
    (row,) = rows(pool)
    assert "203.0.113.7" not in " ".join(str(v) for v in row.values())
    # La huella cambia cada día: no sirve para seguir a nadie (test_huella.py).
    with pool.connection() as conn:
        tomorrow, today = contact._print.last_day(conn, "203.0.113.7", T0 + timedelta(days=1))
    assert row["visitor_hash"] == today != tomorrow


def test_each_folio_is_different(contact):
    folios = {send(contact, at=T0 + timedelta(minutes=n), body=f"{MENSAJE} Caso {n}.",
                   email=f"p{n}@ejemplo.org", visitor=f"198.51.100.{n}")["folio"] for n in range(5)}
    assert len(folios) == 5


# ================= El boleto =================

def test_a_ticket_works_once(contact):
    ticket = contact.ticket(T0 - timedelta(seconds=30))["ticket"]
    send(contact, ticket=ticket)
    with pytest.raises(ForumError) as err:
        send(contact, ticket=ticket, body=MENSAJE + " Otra vez.", email="otra@ejemplo.org", visitor="198.51.100.9")
    assert code(err) == "bad_ticket"


def test_a_ticket_used_too_soon_or_too_late_is_refused(contact, pool):
    with pytest.raises(ForumError) as err:
        send(contact, wait=2)
    assert code(err) == "too_fast" and err.value.status == 425
    with pytest.raises(ForumError) as err:
        send(contact, wait=2 * 3600 + 1)
    assert code(err) == "bad_ticket"
    assert rows(pool) == []
    # El mismo boleto sí sirve cuando ya pasó la espera: no se gastó.
    ticket = contact.ticket(T0)["ticket"]
    with pytest.raises(ForumError):
        send(contact, ticket=ticket, at=T0 + timedelta(seconds=3))
    assert send(contact, ticket=ticket, at=T0 + timedelta(seconds=9))["folio"]


@pytest.mark.parametrize("ticket", ["", "v1.123", "v1.abc.def.ghi", "v2.1.2.3"])
def test_a_made_up_ticket_is_refused(contact, ticket):
    with pytest.raises(ForumError) as err:
        send(contact, ticket=ticket)
    assert code(err) == "bad_ticket"


def test_a_ticket_signed_with_another_key_is_refused(contact, pool):
    other = Contact(pool, secret="otra-llave")
    with pytest.raises(ForumError) as err:
        send(contact, ticket=other.ticket(T0 - timedelta(seconds=30))["ticket"])
    assert code(err) == "bad_ticket"
    # Y un boleto con la hora cambiada tampoco: la firma ya no cuadra.
    parts = contact.ticket(T0)["ticket"].split(".")
    parts[1] = str(int(parts[1]) - 60)
    with pytest.raises(ForumError):
        send(contact, ticket=".".join(parts))


# ================= Lo que no pasa =================

def test_the_hidden_trap_stops_bots(contact, pool):
    with pytest.raises(ForumError) as err:
        send(contact, trap="https://spam.example")
    assert code(err) == "trap"
    assert rows(pool) == []


@pytest.mark.parametrize("changes, expected", [
    ({"reason": "saludar"}, "bad_reason"),
    ({"name": "A"}, "bad_name"),
    ({"name": "x" * 81}, "bad_name"),
    ({"email": "ana"}, "bad_email"),
    ({"email": "ana@ejemplo"}, "bad_email"),
    ({"email": "ana @ejemplo.org"}, "bad_email"),
    ({"email": "a@b@ejemplo.org"}, "bad_email"),
    ({"body": "hola"}, "too_short"),
    ({"body": "jajajajajajajajajajajajajajajajajajajajajajajajajaja"}, "too_short"),
    ({"body": "x" * 4001}, "too_long"),
    ({"confirmed": False}, "not_confirmed"),
    ({"reason": "takedown"}, "bad_content"),
    ({"reason": "takedown", "content_ref": "eso"}, "bad_content"),
])
def test_incomplete_or_joke_messages_are_refused(contact, pool, changes, expected):
    with pytest.raises(ForumError) as err:
        send(contact, **changes)
    assert code(err) == expected and err.value.status == 422
    assert rows(pool) == []


def test_a_takedown_says_which_content(contact, pool):
    send(contact, reason="takedown", content_ref="Ranking magos, candidato Merlín")
    # En los demás motivos ese campo no se guarda aunque llegue.
    send(contact, at=T0 + timedelta(minutes=1), reason="press", content_ref="algo que no va",
         body=MENSAJE + " Soy periodista.", email="prensa@ejemplo.org")
    assert [r["content_ref"] for r in rows(pool)] == ["Ranking magos, candidato Merlín", ""]


def test_japanese_and_korean_need_fewer_characters():
    assert detail("hola   mundo") == 9
    assert detail("私のデータを削除してください") == 35
    assert detail("내 데이터를 삭제해 주세요") == 27


def test_a_short_message_in_japanese_is_enough(contact):
    assert send(contact, body="保存されている私のデータを削除してください。")["folio"]


def test_control_characters_and_spaces_are_cleaned(contact, pool):
    send(contact, name="  Ana\x00 Pérez ", email=" ANA@Ejemplo.ORG ", body=f"\x07{MENSAJE}\n\nGracias.  ")
    (row,) = rows(pool)
    assert (row["name"], row["email"], row["body"]) == ("Ana Pérez", "ana@ejemplo.org", f"{MENSAJE}\n\nGracias.")


# ================= Límites =================

def test_the_same_message_is_not_stored_twice(contact, pool):
    send(contact)
    with pytest.raises(ForumError) as err:
        send(contact, at=T0 + timedelta(hours=1), body=MENSAJE.upper() + "  ", email="otra@ejemplo.org",
             visitor="198.51.100.9")
    assert code(err) == "duplicate" and err.value.status == 409
    assert len(rows(pool)) == 1
    # Pasado un día, ya no cuenta como repetido.
    assert send(contact, at=T0 + timedelta(days=1, minutes=1))["folio"]


def test_three_messages_a_day_per_visitor(contact):
    for n in range(3):
        send(contact, at=T0 + timedelta(hours=n), body=f"{MENSAJE} Parte {n}.", email=f"p{n}@ejemplo.org")
    with pytest.raises(ForumError) as err:
        send(contact, at=T0 + timedelta(hours=4), body=MENSAJE + " Parte 4.", email="p4@ejemplo.org")
    assert code(err) == "rate_limited" and err.value.status == 429
    # Otra persona sí puede, y la primera también al día siguiente.
    send(contact, at=T0 + timedelta(hours=4), body=MENSAJE + " Parte 4.", email="p4@ejemplo.org", visitor="198.51.100.9")
    send(contact, at=T0 + timedelta(days=1, hours=3), body=MENSAJE + " Parte 5.", email="p5@ejemplo.org")


def test_the_visitor_limit_survives_midnight(contact):
    late = datetime(2026, 12, 15, 23, 0, tzinfo=timezone.utc)
    for n in range(3):
        send(contact, at=late + timedelta(minutes=n), body=f"{MENSAJE} Parte {n}.", email=f"p{n}@ejemplo.org")
    with pytest.raises(ForumError) as err:
        send(contact, at=late + timedelta(hours=2), body=MENSAJE + " Parte 4.", email="p4@ejemplo.org")
    assert code(err) == "rate_limited"


def test_three_messages_a_day_per_email(contact):
    for n in range(3):
        send(contact, at=T0 + timedelta(hours=n), body=f"{MENSAJE} Parte {n}.", visitor=f"198.51.100.{n}")
    with pytest.raises(ForumError) as err:
        send(contact, at=T0 + timedelta(hours=4), body=MENSAJE + " Parte 4.", email="Ana@Ejemplo.org",
             visitor="198.51.100.77")
    assert code(err) == "rate_limited"


def test_a_daily_total_protects_the_inbox(contact):
    for n in range(6):
        send(contact, at=T0 + timedelta(minutes=n), body=f"{MENSAJE} Parte {n}.", email=f"p{n}@ejemplo.org",
             visitor=f"198.51.100.{n}", reason="support")
    with pytest.raises(ForumError) as err:
        send(contact, at=T0 + timedelta(hours=1), body=MENSAJE + " Uno más.", email="mas@ejemplo.org",
             visitor="198.51.100.99", reason="press")
    assert code(err) == "contact_full" and err.value.status == 429
    # Los avisos de retiro y privacidad tienen su propio cupo: el tope general no los bloquea (hallazgo M2).
    out = send(contact, at=T0 + timedelta(hours=1), body=MENSAJE + " Mis datos.", email="datos@ejemplo.org",
               visitor="198.51.100.98", reason="privacy")
    assert out["reason"] == "privacy"


def test_legal_notices_have_their_own_daily_cap(pool):
    contact = Contact(pool, secret="llave-de-prueba", rules=ContactRules(total_per_day=6, legal_per_day=2))
    for n in range(2):
        send(contact, at=T0 + timedelta(minutes=n), body=f"{MENSAJE} Parte {n}.", email=f"p{n}@ejemplo.org",
             visitor=f"198.51.100.{n}")
    with pytest.raises(ForumError) as err:
        send(contact, at=T0 + timedelta(hours=1), body=MENSAJE + " Uno más.", email="mas@ejemplo.org",
             visitor="198.51.100.99")
    assert code(err) == "contact_full"
    # Otros motivos siguen con su propio cupo.
    send(contact, at=T0 + timedelta(hours=1), body=MENSAJE + " Prensa.", email="prensa@ejemplo.org",
         visitor="198.51.100.97", reason="press")


def test_calls_that_skip_the_site_share_one_allowance(contact):
    for n in range(3):
        send(contact, at=T0 + timedelta(minutes=n), body=f"{MENSAJE} Parte {n}.", email=f"p{n}@ejemplo.org",
             visitor=None)
    with pytest.raises(ForumError) as err:
        send(contact, at=T0 + timedelta(hours=1), body=MENSAJE + " Parte 4.", email="p4@ejemplo.org", visitor=None)
    assert code(err) == "rate_limited"


def test_a_refused_message_does_not_spend_the_ticket(contact):
    ticket = contact.ticket(T0 - timedelta(seconds=30))["ticket"]
    send(contact)
    with pytest.raises(ForumError):
        send(contact, ticket=ticket)  # repetido
    assert send(contact, ticket=ticket, body=MENSAJE + " Con un dato más.")["folio"]


# ================= La bandeja =================

def test_only_the_admin_reads_the_inbox(contact, forum):
    send(contact)
    with pytest.raises(ForumError) as err:
        contact.inbox(None)
    assert code(err) == "login_required"
    with pytest.raises(ForumError) as err:
        contact.inbox(enter(forum, FAN))
    assert code(err) == "forbidden"
    with pytest.raises(ForumError):
        contact.set_status(enter(forum, FAN), 1, "attended")
    box = contact.inbox(enter(forum, ADMIN))
    assert [m["name"] for m in box["messages"]] == ["Ana Pérez"]
    assert "visitor_hash" not in box["messages"][0]


def test_the_admin_sorts_the_inbox(contact, forum):
    admin = enter(forum, ADMIN)
    folios = [send(contact, at=T0 + timedelta(minutes=n), body=f"{MENSAJE} Parte {n}.", email=f"p{n}@ejemplo.org",
                   visitor=f"198.51.100.{n}")["folio"] for n in range(3)]
    box = contact.inbox(admin)
    assert [m["folio"] for m in box["messages"]] == folios[::-1]  # del más nuevo al más viejo
    assert box["counts"] == {"new": 3, "attended": 0, "discarded": 0}
    first = box["messages"][-1]
    done = contact.set_status(admin, first["id"], "attended", T0 + timedelta(hours=1))
    assert (done["status"], done["status_at"]) == ("attended", "2026-12-15T13:00:00Z")
    contact.set_status(admin, box["messages"][0]["id"], "discarded")
    assert contact.inbox(admin)["counts"] == {"new": 1, "attended": 1, "discarded": 1}
    assert [m["folio"] for m in contact.inbox(admin, "attended")["messages"]] == [folios[0]]
    assert [m["folio"] for m in contact.inbox(admin, before=box["messages"][0]["id"])["messages"]] == folios[1::-1]
    assert len(contact.inbox(admin, limit=1)["messages"]) == 1
    with pytest.raises(ForumError) as err:
        contact.inbox(admin, "leido")
    assert code(err) == "bad_status"
    with pytest.raises(ForumError) as err:
        contact.set_status(admin, 99999, "attended")
    assert code(err) == "not_found"


def test_contact_never_reaches_the_public_moderation_log(contact, forum):
    admin = enter(forum, ADMIN)
    send(contact)
    contact.set_status(admin, contact.inbox(admin)["messages"][0]["id"], "attended")
    assert forum.log(50, None) == []


# ================= Las pruebas de quien administra =================

def test_a_test_needs_no_confirmation_and_is_marked(contact, forum):
    assert send(contact)["test"] is False
    assert send(contact, test=True, confirmed=False)["test"] is True
    assert [m["test"] for m in contact.inbox(enter(forum, ADMIN))["messages"]] == [True, False]


def test_the_other_brakes_hold_for_a_test_too(contact):
    for changes, expected in (({"website_trap": True}, "trap"), ({"email": "nada"}, "bad_email"), ({"body": "hola"}, "too_short"),
                              ({"wait": 2}, "too_fast"), ({"ticket": "v1.1.a.b"}, "bad_ticket")):
        if changes.pop("website_trap", None):
            changes = {"trap": "x"}
        with pytest.raises(ForumError) as exc:
            send(contact, test=True, confirmed=False, **changes)
        assert code(exc) == expected


def test_tests_have_their_own_cap_and_never_spend_the_one_of_the_rest(contact):
    # Iguales, del mismo sitio y con el mismo correo: una prueba se puede repetir.
    for n in range(contact.rules.tests_per_day):
        send(contact, T0 + timedelta(minutes=n), test=True, confirmed=False)
    with pytest.raises(ForumError) as exc:
        send(contact, T0 + timedelta(minutes=20), test=True, confirmed=False)
    assert code(exc) == "rate_limited"
    # Los tres del día siguen enteros para esa misma persona, y el mismo texto no cuenta como repetido.
    for n in range(3):
        send(contact, T0 + timedelta(minutes=30 + n), body=MENSAJE + " " + "abc"[n] * 3)
    with pytest.raises(ForumError) as exc:
        send(contact, T0 + timedelta(minutes=40))
    assert code(exc) == "rate_limited"
    # Y al revés: con lo suyo gastado, al día siguiente la prueba vuelve a pasar.
    assert send(contact, T0 + timedelta(days=1, minutes=30), test=True)["test"] is True


# ================= Por HTTP =================

@pytest.fixture
def client(store, forum, pool):
    quick = Contact(pool, secret="llave-de-prueba", rules=ContactRules(min_seconds=0))
    settings = Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5)
    return TestClient(create_app(store, settings, forum, quick))


def payload(client, **changes) -> dict:
    ticket = client.get("/jury-room/contact/ticket").json()
    assert ticket["min_seconds"] == 0 and "privacy" in ticket["reasons"] and ticket["expires_at"].endswith("Z")
    return {"ticket": ticket["ticket"], "reason": "support", "name": "Ana Pérez", "email": "ana@ejemplo.org",
            "body": MENSAJE, "confirmed": True, "lang": "es", **changes}


def test_sending_over_http(client, forum):
    res = client.post("/jury-room/contact", json=payload(client), headers={"X-VR-Visitante": "203.0.113.7"})
    assert res.status_code == 200 and res.json()["folio"].startswith("VR-")
    res = client.post("/jury-room/contact", json=payload(client, website="x"))
    assert (res.status_code, res.json()["error"]) == (422, "trap")
    res = client.post("/jury-room/contact", json=payload(client, email="nada"))
    assert (res.status_code, res.json()["error"]) == (422, "bad_email")
    assert client.post("/jury-room/contact", json={"reason": "support"}).status_code == 422  # faltan campos

    assert client.get("/jury-room/contact/inbox").status_code == 401
    admin = {"Authorization": f"Bearer {enter(forum, ADMIN)['token']}"}
    fan = {"Authorization": f"Bearer {enter(forum, FAN)['token']}"}
    assert client.get("/jury-room/contact/inbox", headers=fan).status_code == 403
    box = client.get("/jury-room/contact/inbox", headers=admin).json()
    assert box["counts"]["new"] == 1 and box["messages"][0]["lang"] == "es"
    message_id = box["messages"][0]["id"]
    assert client.post(f"/jury-room/contact/inbox/{message_id}", json={"status": "attended"}, headers=fan).status_code == 403
    res = client.post(f"/jury-room/contact/inbox/{message_id}", json={"status": "attended"}, headers=admin)
    assert res.json()["status"] == "attended"
    assert client.post(f"/jury-room/contact/inbox/{message_id}", json={"status": "leido"}, headers=admin).status_code == 422


def test_only_the_session_makes_a_test(client, forum):
    """El formulario no puede decir que es una prueba: lo dice la sesión, y solo la de quien administra."""
    admin = {"Authorization": f"Bearer {enter(forum, ADMIN)['token']}"}
    fan = {"Authorization": f"Bearer {enter(forum, FAN)['token']}"}
    lie = {"confirmed": False, "test": True, "is_test": True, "role": "admin", "address": ADMIN}
    for headers in ({}, fan, {"Authorization": "Bearer inventado"}):
        res = client.post("/jury-room/contact", json=payload(client, **lie), headers=headers)
        assert (res.status_code, res.json()["error"]) == (422, "not_confirmed")
    res = client.post("/jury-room/contact", json=payload(client, test=True), headers=fan)
    assert res.status_code == 200 and res.json()["test"] is False
    res = client.post("/jury-room/contact", json=payload(client, confirmed=False), headers=admin)
    assert res.status_code == 200 and res.json()["test"] is True
    box = client.get("/jury-room/contact/inbox", headers=admin).json()["messages"]
    assert [m["test"] for m in box] == [True, False]


def test_other_sites_cannot_send_from_a_browser(client):
    res = client.options("/jury-room/contact", headers={
        "Origin": "https://otro.example", "Access-Control-Request-Method": "POST"})
    assert res.status_code == 400


def test_the_ticket_key_comes_from_the_environment_or_the_database(monkeypatch):
    monkeypatch.delenv("VR_CONTACT_SECRET", raising=False)
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:secreta@host/db")
    derived = Settings.from_env()
    assert len(derived.contact_key()) == 64 and "secreta" not in derived.contact_key()
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:otra@host/db")
    assert Settings.from_env().contact_key() != derived.contact_key()
    monkeypatch.setenv("VR_CONTACT_SECRET", "mi-llave")
    own = Settings.from_env()
    assert own.contact_key() == "mi-llave" and "mi-llave" not in repr(own)


def test_contact_needs_a_key(pool):
    with pytest.raises(ValueError):
        Contact(pool, secret="")
