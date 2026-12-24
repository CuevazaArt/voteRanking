"""El duelo de la semana y el aviso de "te contestaron"."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.duels import Duels, next_monday
from voteranking_indexer.forum import ForumError

from conftest import vote
from test_foro import ADMIN, FANS, PRACTICE, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

# Martes; el lunes que viene es 11 de enero.
NOW = at("2027-01-05 12:00")
MONDAY = at("2027-01-11 00:00")
OPEN = MONDAY + timedelta(hours=9)
CLOSE = MONDAY + timedelta(days=7)


@pytest.fixture
def duels(pool, forum):  # noqa: F811
    return Duels(pool, forum)


def plan(duels, admin, **kwargs):
    args = {"left": "merlin", "right": "gandalf", "title": "Merlin vs. Gandalf", "body": "Who wins this week?", "now": NOW}
    return duels.plan(admin, "most-powerful", **{**args, **kwargs})


def votes(duel) -> list[tuple]:
    return [(s["candidate"], s["votes"]) for s in duel["sides"]]


def test_next_monday_is_never_today():
    assert next_monday(NOW) == MONDAY
    assert next_monday(MONDAY) == MONDAY + timedelta(days=7)
    # Domingo por la noche en México ya es lunes en UTC.
    assert next_monday(datetime(2027, 1, 10, 20, tzinfo=timezone(timedelta(hours=-6)))) == MONDAY + timedelta(days=7)


def test_a_duel_opens_counts_the_week_and_says_what_happened(magos, forum, store, duels, pool):  # noqa: F811
    admin, ana, beto = enter(forum, ADMIN, NOW), enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    store.record_vote(vote("old", "rViejo", "gandalf", "2027-01-06 10:00"))  # antes de la semana: no cuenta
    planned = plan(duels, admin)
    assert (planned["phase"], planned["thread_id"]) == ("planned", None)
    assert (planned["opens_at"], planned["closes_at"]) == ("2027-01-11T00:00:00Z", "2027-01-18T00:00:00Z")
    assert duels.board(NOW) == {"current": None, "last": None} and forum.threads(now=NOW) == []

    # La primera visita de la semana abre su conversación; la segunda encuentra la misma.
    first = duels.board(OPEN)["current"]
    assert first["phase"] == "open" and duels.board(OPEN)["current"]["thread_id"] == first["thread_id"]
    [thread] = forum.threads(now=OPEN)
    assert (thread["id"], thread["title"], thread["author"], thread["topic"]["slug"]) == (
        first["thread_id"], "Merlin vs. Gandalf", ADMIN, "most-powerful")

    for tx, wallet, who, when in [("a", "rUno", "merlin", "2027-01-12 10:00"), ("b", "rDos", "merlin", "2027-01-12 11:00"),
                                  ("c", "rTres", "gandalf", "2027-01-13 10:00"), ("d", "rCuatro", "dumbledore", "2027-01-13 10:00")]:
        store.record_vote(vote(tx, wallet, who, when))
    forum.reply(ana, first["thread_id"], "Merlín", now=OPEN + timedelta(days=1), backs="merlin")
    forum.reply(beto, first["thread_id"], "Gandalf", now=OPEN + timedelta(days=1), backs="gandalf")
    during = duels.board(at("2027-01-14 00:00"))["current"]
    assert (votes(during), during["ahead"], during["people"]) == ([("merlin", 2), ("gandalf", 1)], "merlin", 3)
    # Un voto que se mueve deja de contar para el que lo pierde.
    store.record_vote(vote("e", "rDos", "gandalf", "2027-01-15 10:00", move=True))
    assert votes(duels.of_thread(first["thread_id"], at("2027-01-16 00:00"))) == [("merlin", 1), ("gandalf", 2)]
    # Lo que llega después del cierre ya no.
    store.record_vote(vote("f", "rCinco", "merlin", "2027-01-18 00:00"))

    just_over = duels.board(CLOSE)
    assert just_over["current"] is None and just_over["last"]["phase"] == "closed"
    assert (votes(just_over["last"]), just_over["last"]["ahead"]) == ([("merlin", 1), ("gandalf", 2)], "gandalf")
    with pool.connection() as conn:
        assert conn.execute("SELECT result FROM weekly_duels").fetchone()["result"] is None
    duels.board(CLOSE + timedelta(hours=2))
    # Ya guardada, la cuenta sobrevive a un reinicio de la Testnet.
    store.forget_chain()
    assert votes(duels.board(CLOSE + timedelta(days=1))["last"]) == [("merlin", 1), ("gandalf", 2)]
    # Pasada otra semana la portada ya no lo enseña; su conversación sí.
    assert duels.board(CLOSE + timedelta(days=8))["last"] is None
    assert duels.of_thread(first["thread_id"], CLOSE + timedelta(days=8))["ahead"] == "gandalf"


def test_a_tie_has_no_winner(magos, forum, duels):  # noqa: F811
    plan(duels, enter(forum, ADMIN, NOW))
    assert duels.board(OPEN)["current"]["ahead"] is None


def test_who_can_plan_and_what_a_duel_needs(magos, forum, duels, pool):  # noqa: F811
    admin, fan = enter(forum, ADMIN, NOW), enter(forum, FANS[0], NOW)
    for actor in (fan, None):
        with pytest.raises(ForumError):
            plan(duels, actor)
        with pytest.raises(ForumError):
            duels.planned(actor, NOW)
    for expected, kwargs in [
        ("duel_same", {"right": "merlin"}), ("duel_same", {"right": ""}), ("bad_favorite", {"right": "zatanna"}),
        ("bad_duel_date", {"opens_at": NOW + timedelta(days=61)}), ("bad_duel_date", {"opens_at": NOW - timedelta(days=2)}),
        ("bad_length", {"title": "x"}),
    ]:
        with pytest.raises(ForumError) as e:
            plan(duels, admin, **kwargs)
        assert code(e) == expected
    plan(duels, admin)
    # Uno a la vez: no caben dos en la misma semana, pero sí uno detrás de otro.
    with pytest.raises(ForumError) as e:
        plan(duels, admin, opens_at=MONDAY + timedelta(days=6))
    assert code(e) == "duel_taken"
    plan(duels, admin, right="dumbledore", opens_at=CLOSE)
    assert [d["opens_at"] for d in duels.planned(admin, NOW)] == ["2027-01-11T00:00:00Z", "2027-01-18T00:00:00Z"]
    with pool.connection() as conn:
        conn.execute("UPDATE topics SET status = 'proposal'")
    with pytest.raises(ForumError) as e:
        plan(duels, admin, opens_at=CLOSE + timedelta(days=7))
    assert code(e) == "duel_not_voting"


def test_calling_off_leaves_the_conversation(magos, forum, duels):  # noqa: F811
    admin = enter(forum, ADMIN, NOW)
    did = plan(duels, admin)["id"]
    tid = duels.board(OPEN)["current"]["thread_id"]
    duels.cancel(admin, did, "Se repite el tema", OPEN)
    assert duels.board(OPEN) == {"current": None, "last": None} and duels.of_thread(tid, OPEN) is None
    assert [t["id"] for t in forum.threads(now=OPEN)] == [tid]
    assert [e["action"] for e in forum.log()] == ["duel_cancelled", "duel_planned"]
    with pytest.raises(ForumError) as e:
        duels.cancel(admin, did, "Otra vez", OPEN)
    assert code(e) == "not_found"
    over = plan(duels, admin, opens_at=NOW)["id"]
    with pytest.raises(ForumError) as e:
        duels.cancel(admin, over, "Tarde", NOW + timedelta(days=7))
    assert code(e) == "duel_over"


def test_a_hidden_or_impossible_duel_is_not_shown(magos, forum, duels, pool):  # noqa: F811
    admin = enter(forum, ADMIN, NOW)
    plan(duels, admin)
    with pool.connection() as conn:
        conn.execute("UPDATE topic_candidates SET retired_at = %s WHERE node_id = (SELECT id FROM nodes WHERE slug = 'gandalf')",
                     (NOW + timedelta(days=1),))
    # Uno se retiró antes de abrir: no abre, y quien lo preparó se entera.
    assert duels.board(OPEN)["current"] is None and forum.threads(now=OPEN) == []
    assert [d["gone"] for d in duels.planned(admin, OPEN)] == [True]
    with pool.connection() as conn:
        conn.execute("UPDATE topic_candidates SET retired_at = NULL")
    tid = duels.board(OPEN)["current"]["thread_id"]
    forum.moderate(admin, "thread", tid, "hide", "Se salió de control", now=OPEN)
    assert duels.board(OPEN)["current"] is None and duels.board(CLOSE)["last"] is None


def answers(forum, member, minutes=60) -> list[tuple]:  # noqa: F811
    return [(a["id"], a["to"]) for a in forum.answers_to(member, NOW + timedelta(minutes=minutes))]


def test_who_answered_me(magos, forum):  # noqa: F811
    ana, beto, admin = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW), enter(forum, ADMIN, NOW)
    tid = forum.create_thread(ana, "discussion", "El mejor dragón", "¿Cuál?", now=NOW)["id"]
    own = forum.reply(ana, tid, "Yo digo que Fafnir", now=NOW)["id"]
    to_thread = forum.reply(beto, tid, "Smaug", now=NOW)["id"]
    to_post = forum.reply(beto, tid, "¿Fafnir?", now=NOW, reply_to=own)["id"]
    assert answers(forum, ana) == [(to_post, "post"), (to_thread, "thread")]
    assert answers(forum, beto) == []
    # En los comentarios de un ranking solo cuenta que te contesten a ti.
    mine = forum.comment(ana, magos[1], "Merlín", now=NOW)["id"]
    forum.comment(beto, magos[1], "Gandalf", now=NOW)
    there = forum.comment(beto, magos[1], "¿Merlín?", now=NOW, reply_to=mine)["id"]
    assert answers(forum, ana)[0] == (there, "post") and len(answers(forum, ana)) == 3
    [latest, *_] = forum.answers_to(ana, NOW)
    assert (latest["kind"], latest["author"], latest["excerpt"], latest["topic"]["slug"]) == ("comments", FANS[1], "¿Merlín?", "most-powerful")
    # Lo que ya no se puede leer, tampoco avisa.
    forum.moderate(admin, "post", there, "hide", "Insulta", now=NOW)
    forum.delete_own_post(beto, to_post, now=NOW)
    assert answers(forum, ana) == [(to_thread, "thread")]
    forum.moderate(admin, "thread", tid, "hide", "Insulta", now=NOW)
    assert answers(forum, ana) == []
    # Ni lo de hace mucho.
    forum.moderate(admin, "thread", tid, "restore", "Se queda", now=NOW)
    assert answers(forum, ana, minutes=60 * 24 * 15) == []
    with pytest.raises(ForumError) as e:
        forum.answers_to(None)
    assert code(e) == "login_required"


def test_the_api(magos, store, forum):  # noqa: F811
    api = TestClient(create_app(store, forum=forum))
    now = datetime.now(timezone.utc)
    with forum.pool.connection() as conn:
        admin = {"Authorization": f"Bearer {forum._open_session(conn, ADMIN, 'wallet', now)['token']}"}
    fan = {"Authorization": f"Bearer {api.post('/jury-room/sign-in/practice', json={'address': PRACTICE}).json()['token']}"}
    body = {"galaxy": "wizards", "topic": "most-powerful", "left": "merlin", "right": "gandalf",
            "title": "Merlin vs. Gandalf", "body": "Who wins?", "opens_at": now.isoformat()}
    assert api.post("/jury-room/moderation/duels", json=body, headers=fan).status_code == 403
    made = api.post("/jury-room/moderation/duels", json=body, headers=admin)
    assert made.status_code == 200, made.text
    duel = api.get("/jury-room/duel?lang=es").json()["current"]
    assert duel["id"] == made.json()["id"]
    assert api.get(f"/jury-room/threads/{duel['thread_id']}").json()["duel"]["id"] == duel["id"]
    api.post(f"/jury-room/threads/{duel['thread_id']}/posts", json={"body": "Merlin"}, headers=fan)
    [answer] = api.get("/jury-room/account/replies", headers=admin).json()["answers"]
    assert (answer["thread_id"], answer["to"]) == (duel["thread_id"], "thread")
    assert api.get("/jury-room/account/replies").status_code == 401
    assert [d["id"] for d in api.get("/jury-room/moderation/duels", headers=admin).json()] == [duel["id"]]
    assert api.post(f"/jury-room/moderation/duels/{duel['id']}/cancel", json={"reason": "Prueba"}, headers=admin).status_code == 200
    assert api.get("/jury-room/duel").json() == {"current": None, "last": None}
