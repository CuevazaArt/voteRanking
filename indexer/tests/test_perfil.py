"""Gustos, idioma y borrar la cuenta (docs/CUENTA.md), contra PostgreSQL de verdad."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog, housekeeping
from voteranking_indexer.api import create_app
from voteranking_indexer.forum import Forum, ForumError

from conftest import load, vote

pytestmark = pytest.mark.new_accounts

ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
NOW = datetime(2026, 12, 22, 12, 0, tzinfo=timezone.utc)
TEMAS = ("flavors", "nature", "science", "wizards")


@pytest.fixture
def forum(pool, magos):
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": s} for s in ("nature", "science", "flavors", "voteranking", "empty")]
            + [{"kind": "candidate", "slug": "saturn"}],
            "topics": [{"galaxy": c, "slug": "grand-ranking" if c == "voteranking" else f"best-{c}", "title": f"Best of {c}", "status": "consolidated",
                        "joined_at": "2026-05-01T00:00:00Z", "candidates": [] if c == "voteranking" else ["saturn"]}
                       for c in ("nature", "science", "flavors", "voteranking")],
        })
    return Forum(pool)


def enter(forum, address=ANA, now=NOW, years: int | None = 34) -> dict:
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, address, "wallet", now)["token"]
    member = forum.session(token, now)
    if years and member["age_range"] is None:
        forum.set_age(member, years, now)
        member = forum.session(token, now)
    return {**member, "token": token}


def code(call, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        call(*args, **kwargs)
    return exc.value.code


def rows(forum, table="forum_members") -> int:
    with forum.pool.connection() as conn:
        return conn.execute(f"SELECT count(*) AS n FROM {table}").fetchone()["n"]


def test_tastes_come_from_the_catalog(forum):
    # Ni la comunidad de la portada ni una sin rankings.
    assert [o["slug"] for o in forum.taste_options()] == list(TEMAS)


def test_up_to_three_tastes_chosen_changed_and_erased(forum):
    ana = enter(forum)
    assert forum.me(ana)["tastes"] == []  # nadie los adivina
    assert forum.set_tastes(ana, ["science", "nature", "science"])["tastes"] == ["nature", "science"]
    assert forum.session(ana["token"], NOW)["tastes"] == ["nature", "science"]
    assert enter(forum)["tastes"] == ["nature", "science"]  # siguen al volver
    assert code(forum.set_tastes, ana, list(TEMAS)) == "too_many_tastes"
    for wrong in ("gandalf", "voteranking", "empty", "x' OR 1=1"):
        assert code(forum.set_tastes, ana, [wrong]) == "bad_taste"
    assert forum.set_tastes(ana, ["flavors"])["tastes"] == ["flavors"]
    assert forum.set_tastes(ana, [])["tastes"] == [] and rows(forum, "member_tastes") == 0
    assert code(forum.set_tastes, None, ["science"]) == "login_required"


def test_a_topic_that_left_the_catalog_does_not_take_a_place(forum):
    ana = enter(forum)
    forum.set_tastes(ana, ["flavors", "nature", "science"])
    with forum.pool.connection() as conn:
        conn.execute("UPDATE topics SET status = 'archived' WHERE id IN (SELECT topic_id FROM topic_galaxies WHERE slug = 'nature')")
    ana = {**forum.session(ana["token"], NOW)}
    assert ana["tastes"] == ["flavors", "science"]
    assert forum.set_tastes(ana, ["flavors", "science", "wizards"])["tastes"] == ["flavors", "science", "wizards"]


def test_votes_never_become_tastes(forum, store):
    ana = enter(forum)
    store.ingest("xrpl-testnet", [vote("A", ANA, "gandalf", "2026-08-01 10:00")], None)
    assert forum.session(ana["token"], NOW)["tastes"] == []


def test_language_is_kept_and_forgotten(forum):
    ana = enter(forum)
    assert forum.me(ana)["language"] is None
    assert forum.set_language(ana, "ja")["language"] == "ja"
    assert enter(forum)["language"] == "ja"
    assert code(forum.set_language, ana, "xx") == "bad_lang" == code(forum.set_language, ana, "")
    assert forum.set_language(ana, None)["language"] is None


def test_tastes_are_private_and_the_language_goes_with_the_nickname(forum, store):
    ana = enter(forum)
    forum.set_tastes(ana, ["science"])
    forum.set_language(ana, "de")
    thread = forum.create_thread(ana, "discussion", "Hello there", "First post", now=NOW)
    client = TestClient(create_app(store, forum=forum))
    assert client.get(f"/identities?wallets={ANA}&v=2").json()["identities"][ANA] == {
        "nickname": forum.me(ana)["nickname"], "language": "de"}
    for path in ("/jury-room/threads", f"/jury-room/threads/{thread['id']}", f"/identities?wallets={ANA}"):
        assert "science" not in client.get(path).text, path


def test_deleting_the_account_erases_everything_after_the_age_window(forum):
    ana = enter(forum)
    forum.set_tastes(ana, ["science"])
    forum.set_language(ana, "ja")
    forum.set_votes_hidden(ana, True)
    forum.set_nickname(ana, "Ana Luz", NOW)
    forum.delete_account(ana, NOW)
    assert forum.session(ana["token"], NOW) is None  # y en todos sus aparatos
    assert forum.identities([ANA]) == {} and rows(forum, "member_tastes") == 0
    # Solo queda el rango de edad, hasta cumplir 30 días de contestado.
    with forum.pool.connection() as conn:
        left = conn.execute("SELECT nickname, nickname_key, language, votes_hidden, age_range FROM forum_members").fetchone()
    assert dict(left) == {"nickname": None, "nickname_key": None, "language": None, "votes_hidden": False, "age_range": "adult"}
    forum.challenge(LEO, NOW + timedelta(days=29))
    assert rows(forum) == 1
    forum.challenge(LEO, NOW + timedelta(days=30))
    assert rows(forum) == 0


def test_deleting_is_not_a_way_to_answer_another_age(forum):
    teen = enter(forum, years=15)
    forum.delete_account(teen, NOW)
    back = enter(forum, now=NOW + timedelta(days=1), years=None)
    assert back["age_range"] == "teen" and back["tastes"] == []
    assert code(forum.set_age, back, 34, NOW + timedelta(days=1)) == "age_set"
    # Con la cuenta abierta otra vez, la limpieza no la toca.
    forum.challenge(LEO, NOW + timedelta(days=60))
    assert rows(forum) == 1 and forum.identities([ANA])


def test_posts_stay_without_the_nickname(forum):
    ana = enter(forum)
    thread = forum.create_thread(ana, "discussion", "Hello there", "First post", now=NOW)
    forum.delete_account(ana, NOW)
    forum.challenge(LEO, NOW + timedelta(days=31))
    assert forum.thread(thread["id"])["posts"][0]["body"] == "First post"
    assert forum.identities([ANA]) == {}
    with forum.pool.connection() as conn:
        left = conn.execute("SELECT age_range, closed_at FROM forum_members WHERE address = %s", (ANA,)).fetchone()
    assert dict(left) == {"age_range": None, "closed_at": None}


def test_deleting_does_not_wash_away_a_timeout(forum):
    ana = enter(forum)
    with forum.pool.connection() as conn:
        conn.execute("UPDATE forum_members SET muted_until = %s, review_required_at = %s WHERE id = %s",
                     (NOW + timedelta(days=90), NOW, ana["id"]))
    forum.delete_account(ana, NOW)
    back = enter(forum, now=NOW + timedelta(days=40))
    assert back["muted_until"] == NOW + timedelta(days=90) and back["review_required_at"] is not None


def test_the_routes(forum, store):
    client = TestClient(create_app(store, forum=forum))
    ana = {"Authorization": f"Bearer {enter(forum, now=datetime.now(timezone.utc))['token']}"}
    options = client.get("/jury-room/account/tastes").json()
    assert options["max"] == 3 and [o["slug"] for o in options["options"]] == list(TEMAS)
    assert client.post("/jury-room/account/tastes", headers=ana, json={"tastes": ["science"]}).json()["member"]["tastes"] == ["science"]
    assert client.post("/jury-room/account/language", headers=ana, json={"lang": "pt"}).json()["member"]["language"] == "pt"
    assert client.post("/jury-room/account/language", headers=ana, json={"lang": None}).json()["member"]["language"] is None
    assert client.delete("/jury-room/account").status_code == 401
    assert client.delete("/jury-room/account", headers=ana).json() == {"member": None}
    assert client.get("/jury-room/me", headers=ana).json()["member"] is None


def test_what_expires_goes_even_if_nobody_signs_in_again(forum):
    """El aviso de privacidad dice 30 días y un día: se cumplen sin esperar a otra visita."""
    forum.delete_account(enter(forum), NOW)
    forum.challenge(LEO, NOW)
    housekeeping.sweep(forum.pool, NOW + timedelta(hours=12))
    assert rows(forum) == 1 and rows(forum, "auth_challenges") == 1
    housekeeping.sweep(forum.pool, NOW + timedelta(days=30))
    assert rows(forum) == 0 and rows(forum, "auth_challenges") == 0
