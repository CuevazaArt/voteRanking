"""Traducciones del catálogo y del foro (docs/TRADUCCION.md), contra PostgreSQL de verdad.

Nunca se llama a la API de Anthropic: el traductor es uno falso que deja
constancia de cada pedido.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum, ForumError, ForumRules
from voteranking_indexer.traduccion import (
    ClaudeTranslator, Limits, Translations, clean_lang, fingerprint, sample_entries,
)

ADMIN = "rFundadorJuanAdminXXXXXXXXXXX"
MOD = "rModeradoraAnaXXXXXXXXXXXXXXX"
FAN = "rFanTraduceXXXXXXXXXXXXXXXXXX"
OTHER = "rFanLeeXXXXXXXXXXXXXXXXXXXXXX"
TITLE = "¿Qué mago es el más poderoso?"


class FakeTranslator:
    model = "falso"

    def __init__(self, fail: bool = False) -> None:
        self.calls: list[tuple[str, str, str]] = []
        self.fail = fail

    def translate(self, text: str, source: str, target: str) -> str:
        self.calls.append((text, source, target))
        if self.fail:
            raise RuntimeError("se cayó")
        return f"[{target}] {text}"


class Clock:
    def __init__(self) -> None:
        self.t = 0.0

    def __call__(self) -> float:
        return self.t


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), practice_login=True, rules=ForumRules(posts_per_day=50))


@pytest.fixture
def fake():
    return FakeTranslator()


@pytest.fixture
def clock():
    return Clock()


@pytest.fixture
def tr(pool, fake, clock):
    return Translations(pool, fake, Limits(per_visitor_day=3, month_chars=500), secret="s", clock=clock)


def enter(forum: Forum, address: str) -> dict:
    with forum.pool.connection() as conn:
        session = forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))
    return forum.session(session["token"])


def staff(forum: Forum) -> dict:
    admin = enter(forum, ADMIN)
    forum.set_role(admin, MOD, "moderator")
    return enter(forum, MOD)


def code(err) -> str:
    return err.value.code


# ================= Piezas sueltas =================

def test_fingerprint_and_lang():
    assert fingerprint("hola") == fingerprint("hola") != fingerprint("Hola")
    assert len(fingerprint("hola")) == 64
    assert clean_lang("EN-us") == "en"
    assert clean_lang("fr") is None and clean_lang(None) is None


def test_migration_marks_existing_content_as_spanish(pool, magos):
    with pool.connection() as conn:
        assert conn.execute("SELECT lang FROM rankings").fetchone()["lang"] == "es"
        assert {r["lang"] for r in conn.execute("SELECT lang FROM nodes")} == {"es"}
        with pytest.raises(Exception):
            conn.execute("UPDATE rankings SET lang = 'español'")


def test_sample_file_loads_as_drafts(pool, tr, magos):
    entries, model = sample_entries()
    assert entries and model
    assert {e["lang"] for e in entries} <= {"en", "ja", "ko", "pt", "de"}
    assert tr.load(entries, model)["loaded"] == len(entries)
    with pool.connection() as conn:
        assert {r["status"] for r in conn.execute("SELECT status FROM translations")} == {"draft"}


# ================= Catálogo =================

def test_localize_marks_machine_and_reviewed(pool, tr, forum, magos):
    tr.load([{"source": TITLE, "lang": "en", "text": "Which wizard is the most powerful?"},
             {"source": "Merlín", "lang": "ja", "text": "マーリン"}])
    data = [{"title": TITLE, "slug": "mas-poderoso", "community": {"name": "Magos"}}]
    out = tr.localize(data, "en")
    assert out[0]["title"] == "Which wizard is the most powerful?"
    assert out[0]["i18n"] == {"title": "auto"}
    assert out[0]["slug"] == "mas-poderoso" and "i18n" not in out[0]["community"]
    assert data[0]["title"] == TITLE, "no toca el original"
    assert tr.localize(data, "fr") is data and tr.localize(data, None) is data
    assert tr.localize(data, "pt") is data, "sin traducciones en ese idioma, tal cual"

    tr.save(staff(forum), TITLE, "en", "Which wizard is the most powerful?")
    assert tr.localize(data, "en")[0]["i18n"] == {"title": "revisada"}


def test_catalog_table_is_cached_for_a_minute(pool, tr, clock, magos):
    assert tr.localize({"title": TITLE}, "en") == {"title": TITLE}
    with pool.connection() as conn:  # alguien escribe directo en la base
        conn.execute("INSERT INTO translations (source_hash, lang, scope, source_lang, source_text, text, origin, "
                     "status) VALUES (%s, 'en', 'catalog', 'es', %s, 'Wizards', 'machine', 'draft')",
                     (fingerprint(TITLE), TITLE))
    assert tr.localize({"title": TITLE}, "en") == {"title": TITLE}
    clock.t += 61
    assert tr.localize({"title": TITLE}, "en")["title"] == "Wizards"


def test_search_finds_spanish_ranking_by_its_translation(tr, magos):
    tr.load([{"source": TITLE, "lang": "en", "text": "Which wizard is the most powerful?"}])
    assert tr.search_sources("WIZARD", "en") == [TITLE]
    assert tr.search_sources("w", "en") == []
    assert tr.search_sources("wizard", "de") == []
    assert tr.search_sources("100%_", "en") == []


def test_review_needs_staff(tr, forum, magos):
    with pytest.raises(ForumError) as err:
        tr.review_list(None, "en")
    assert code(err) == "login_required"
    with pytest.raises(ForumError) as err:
        tr.review_list(enter(forum, FAN), "en")
    assert code(err) == "forbidden"
    with pytest.raises(ForumError) as err:
        tr.save(enter(forum, FAN), TITLE, "en", "x")
    assert code(err) == "forbidden"


def test_review_list_and_save(pool, tr, forum, magos):
    ana = staff(forum)
    tr.load([{"source": TITLE, "lang": "en", "text": "Which mage is strongest?"}])
    review = tr.review_list(ana, "en")
    assert review["counts"]["draft"] == 1
    assert review["counts"]["total"] == review["counts"]["missing"] + 1
    item = next(i for i in review["items"] if i["source"] == TITLE)
    assert item["status"] == "draft" and item["origin"] == "machine" and "ranking" in item["places"]
    assert all(i["status"] == "draft" for i in tr.review_list(ana, "en", "draft")["items"])
    assert all(i["status"] != "reviewed" for i in tr.review_list(ana, "en", "pending")["items"])

    approved = tr.save(ana, TITLE, "en", "Which mage is strongest?")
    assert approved["status"] == "reviewed" and approved["origin"] == "machine"
    assert approved["reviewed_by"] == MOD
    fixed = tr.save(ana, TITLE, "en", "Which wizard is the most powerful?")
    assert fixed["origin"] == "staff"
    assert tr.review_list(ana, "en")["counts"]["reviewed"] == 1
    with pool.connection() as conn:
        actions = [r["action"] for r in conn.execute("SELECT action FROM moderation_log ORDER BY id")]
    assert actions.count("translation_saved") == 2

    # Volver a cargar borradores no pisa lo revisado.
    assert tr.load([{"source": TITLE, "lang": "en", "text": "otra"}]) == {"loaded": 0, "kept_reviewed": 1}
    assert tr.localize({"title": TITLE}, "en")["title"] == "Which wizard is the most powerful?"

    for bad, err_code in ((("no existe", "en", "x"), "not_found"), ((TITLE, "es", "x"), "same_lang"),
                          ((TITLE, "fr", "x"), "bad_lang"), ((TITLE, "en", "  "), "bad_text")):
        with pytest.raises(ForumError) as err:
            tr.save(ana, *bad)
        assert code(err) == err_code


def test_draft_catalog_uses_the_translator_once_per_text(pool, fake, magos):
    tr = Translations(pool, fake, Limits(month_chars=10_000))
    first = tr.draft_catalog("en")
    assert first["loaded"] == len(fake.calls) > 0 and first["pending"] == 0
    tr.draft_catalog("en")
    assert len(fake.calls) == first["loaded"], "lo ya traducido no se pide otra vez"
    with pytest.raises(SystemExit):
        Translations(pool, None).draft_catalog("en")


# ================= Foro =================

def test_forum_post_has_language_and_translates_once(pool, tr, fake, forum):
    author = enter(forum, FAN)
    thread = forum.create_thread(author, "discussion", "Hola a todos", "¿Quién gana?", lang="es")
    reply = forum.reply(author, thread["id"], "Who wins?", lang="en")
    seen = forum.thread(thread["id"])
    assert seen["lang"] == "es"
    assert [p["lang"] for p in seen["posts"]] == ["es", "en"]

    post_id = seen["posts"][0]["id"]
    out = tr.forum("post", post_id, "en", visitor="v1")
    assert out == {"text": "[en] ¿Quién gana?", "lang": "en", "source_lang": "es", "auto": True, "cached": False}
    again = tr.forum("post", post_id, "en", visitor="v2")
    assert again["cached"] and len(fake.calls) == 1

    same = tr.forum("post", reply["id"], "en", visitor="v1")
    assert same["text"] == "Who wins?" and not same["auto"] and len(fake.calls) == 1
    assert tr.forum("thread", thread["id"], "ja")["text"] == "[ja] Hola a todos"

    with pytest.raises(ForumError) as err:
        tr.forum("ranking", 1, "en")
    assert code(err) == "bad_kind"
    with pytest.raises(ForumError) as err:
        tr.forum("post", 99999, "en")
    assert code(err) == "not_found"


def test_unknown_language_falls_back_to_spanish(forum):
    thread = forum.create_thread(enter(forum, FAN), "discussion", "Hola a todos", "Uno", lang="klingon")
    assert forum.thread(thread["id"])["lang"] == "es"


def test_hidden_or_withdrawn_posts_are_not_translated(pool, tr, fake, forum):
    author = enter(forum, FAN)
    thread = forum.create_thread(author, "discussion", "Hilo de prueba", "Primero")
    post = forum.reply(author, thread["id"], "Esto lo retiro")
    tr.forum("post", post["id"], "en")
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM translations WHERE scope = 'forum'").fetchone()["n"] == 1
    forum.delete_own_post(author, post["id"])
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM translations WHERE scope = 'forum'").fetchone()["n"] == 0
    with pytest.raises(ForumError) as err:
        tr.forum("post", post["id"], "en")
    assert code(err) == "not_found"

    forum.moderate(staff(forum), "thread", thread["id"], "hide", "Fuera de tema")
    with pytest.raises(ForumError) as err:
        tr.forum("thread", thread["id"], "en")
    assert code(err) == "not_found"


def test_limits_per_visitor_and_per_month(pool, tr, fake, forum):
    author = enter(forum, FAN)
    thread = forum.create_thread(author, "discussion", "Hilo largo", "Uno")
    posts = [forum.reply(author, thread["id"], f"Mensaje número {n}")["id"] for n in range(6)]
    now = datetime(2026, 12, 16, 12, tzinfo=timezone.utc)
    for p in posts[:3]:
        tr.forum("post", p, "en", visitor="v1", now=now)
    with pytest.raises(ForumError) as err:
        tr.forum("post", posts[3], "en", visitor="v1", now=now)
    assert code(err) == "translation_limit"
    tr.forum("post", posts[0], "en", visitor="v1", now=now)  # de la caché, no cuenta
    tr.forum("post", posts[3], "en", visitor="v1", now=now + timedelta(days=1, minutes=1))

    with pool.connection() as conn:  # el mes casi agotado
        conn.execute("INSERT INTO translation_usage (created_at, visitor, scope, chars) VALUES (%s, 'x', 'forum', 490)",
                     (now,))
    with pytest.raises(ForumError) as err:
        tr.forum("post", posts[4], "en", visitor="v2", now=now)
    assert code(err) == "translation_month"
    # El mes siguiente vuelve a haber.
    tr.forum("post", posts[4], "en", visitor="v2", now=datetime(2027, 1, 1, 1, tzinfo=timezone.utc))
    assert tr.usage(staff(forum), now)["month_chars_limit"] == 500


def test_without_key_or_with_errors(pool, forum):
    author = enter(forum, FAN)
    thread = forum.create_thread(author, "discussion", "Hilo de prueba", "Sin clave")
    post = forum.thread(thread["id"])["posts"][0]["id"]
    off = Translations(pool, None)
    assert not off.enabled
    with pytest.raises(ForumError) as err:
        off.forum("post", post, "en")
    assert code(err) == "translation_off"
    broken = Translations(pool, FakeTranslator(fail=True))
    with pytest.raises(ForumError) as err:
        broken.forum("post", post, "en")
    assert code(err) == "translation_failed"
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM translation_usage").fetchone()["n"] == 0


# ================= El proveedor =================

def _response(stop: str, text: str = "Hello"):
    return SimpleNamespace(stop_reason=stop, content=[SimpleNamespace(type="text", text=text)])


class FakeClient:
    def __init__(self, response) -> None:
        self.response = response
        self.kwargs: dict = {}
        self.messages = self

    def create(self, **kwargs):
        self.kwargs = kwargs
        return self.response


def test_claude_translator_request_and_errors():
    client = FakeClient(_response("end_turn", " Hello \n"))
    translator = ClaudeTranslator("clave", client=client)
    assert translator.translate("Hola", "es", "en") == "Hello"
    assert client.kwargs["model"] == "claude-haiku-5-5"
    assert client.kwargs["output_config"] == {"effort": "low"}
    assert "Spanish" in client.kwargs["system"] and "English" in client.kwargs["system"]
    assert client.kwargs["messages"][0]["content"] == "<text>\nHola\n</text>"
    for stop, text in (("refusal", "x"), ("max_tokens", "x"), ("end_turn", "  ")):
        with pytest.raises(RuntimeError):
            ClaudeTranslator("clave", client=FakeClient(_response(stop, text))).translate("Hola", "es", "en")


def test_settings_turn_translation_off_without_key(monkeypatch):
    monkeypatch.delenv("VR_TRADUCIR_CLAVE", raising=False)
    assert Settings.from_env().translator() is None
    monkeypatch.setenv("VR_TRADUCIR_POR_DIA", "7")
    assert Settings.from_env().translate_limits().per_visitor_day == 7
    assert "clave" not in repr(Settings(project_account="r", xrpl_url="", cost_unit_drops=1, poll_seconds=5,
                                     translate_key="clave-secreta"))


# ================= Por HTTP =================

@pytest.fixture
def client(store, forum, tr):
    return TestClient(create_app(store, Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000,
                                                 poll_seconds=5), forum, translations=tr))


def test_http_catalog_follows_lang(client, tr, magos):
    tr.load([{"source": TITLE, "lang": "en", "text": "Which wizard is the most powerful?"}])
    english = client.get("/rankings", params={"lang": "en"}).json()
    spanish = client.get("/rankings").json()
    assert TITLE in str(spanish) and "Which wizard" not in str(spanish)
    assert "Which wizard is the most powerful?" in str(english) and "'auto'" in str(english)
    found = client.get("/search", params={"q": "wizard", "lang": "en"}).json()
    assert "Which wizard" in str(found)
    assert client.get("/foro/config").json()["translation"] is True


def test_http_forum_translate(client, forum):
    author = enter(forum, FAN)
    thread = forum.create_thread(author, "discussion", "Hola a todos", "¿Quién gana?")
    post = forum.thread(thread["id"])["posts"][0]["id"]
    res = client.post("/foro/traducir", json={"target_kind": "post", "target_id": post, "lang": "ko"},
                      headers={"x-vr-visitante": "1.2.3.4"})
    assert res.status_code == 200 and res.json()["text"] == "[ko] ¿Quién gana?"
    assert client.post("/foro/traducir", json={"target_kind": "post", "target_id": post, "lang": "xx"}).status_code == 422
    assert client.get("/foro/traducciones", params={"lang": "en"}).status_code == 401
