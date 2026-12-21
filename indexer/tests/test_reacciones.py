"""Reacciones a un mensaje y el favorito que defiende (migración 0022), contra PostgreSQL de verdad."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import Forum, ForumError, ForumRules

from test_conversacion import NOW, later
from test_foro import ADMIN, FANS, PRACTICE, chain, code, enter, forum  # noqa: F401 (son fixtures)


def test_one_reaction_of_each_kind_per_person(forum):  # noqa: F811
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    tid = forum.create_thread(ana, "discussion", "El mejor dragón", "Fafnir", now=NOW)["id"]
    post = forum.thread(tid)["posts"][0]["id"]
    forum.react(beto, post, "applause", now=later(1))
    forum.react(beto, post, "applause", now=later(1))
    out = forum.react(beto, post, "convinced", now=later(2))
    # Dos tipos distintos, pero una sola persona que apoya.
    assert (out["reactions"], set(out["reacted"]), out["support"]) == (
        {"applause": 1, "convinced": 1}, {"applause", "convinced"}, 1)
    # Quien mira ve cuántas hay, nunca de quién.
    seen = forum.thread(tid)["posts"][0]
    assert (seen["reactions"], seen["reacted"], seen["support"]) == ({"applause": 1, "convinced": 1}, [], 1)
    out = forum.react(beto, post, "applause", on=False, now=later(3))
    assert (out["reactions"], out["reacted"]) == ({"convinced": 1}, ["convinced"])


def test_what_cannot_be_reacted_to(forum):  # noqa: F811
    ana, beto, admin = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW), enter(forum, ADMIN, NOW)
    tid = forum.create_thread(ana, "discussion", "Hilo", "Hola", now=NOW)["id"]
    own = forum.thread(tid)["posts"][0]["id"]
    hidden = forum.reply(beto, tid, "Grosería", now=later(1))["id"]
    forum.react(ana, hidden, "fun", now=later(1))
    forum.moderate(admin, "post", hidden, "hide", "Insulta", now=later(2))
    for who, target, kind, expected in ((None, own, "fun", "login_required"), (ana, own, "fun", "own_post"),
                                        (ana, hidden, "fun", "not_found"), (beto, own, "boo", "bad_reaction")):
        with pytest.raises(ForumError) as bad:
            forum.react(who, target, kind, now=later(3))
        assert code(bad) == expected
    # Un mensaje oculto tampoco enseña cuánto gustó.
    assert {p["id"]: p["support"] for p in forum.thread(tid)["posts"]}[hidden] == 0
    forum.moderate(admin, "thread", tid, "lock", "Ya se resolvió", now=later(4))
    with pytest.raises(ForumError) as bad:
        forum.react(beto, own, "fun", now=later(5))
    assert code(bad) == "locked"


def test_daily_limit_counts_taking_them_back(pool):
    small = Forum(pool, admin_wallets=(ADMIN,), practice_login=True, rules=ForumRules(reactions_per_day=3))
    ana, beto = enter(small, FANS[0], NOW), enter(small, FANS[1], NOW)
    post = small.thread(small.create_thread(ana, "discussion", "Hilo", "Hola", now=NOW)["id"])["posts"][0]["id"]
    for on in (True, False, True):
        small.react(beto, post, "fun", on=on, now=later(1))
    with pytest.raises(ForumError) as bad:
        small.react(beto, post, "fun", on=False, now=later(2))
    assert code(bad) == "rate_limited"
    small.react(beto, post, "fun", on=False, now=NOW + timedelta(days=1))


def test_many_wallets_of_one_account_count_once(forum):  # noqa: F811
    ana, beto, caro = (enter(forum, FANS[n], NOW) for n in range(3))
    post = forum.thread(forum.create_thread(ana, "discussion", "Hilo", "Hola", now=NOW)["id"])["posts"][0]["id"]
    with forum.pool.connection() as conn:
        for m in (beto, caro):
            conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES (%s, %s, 'rGranja')",
                         (forum.chain, m["address"]))
    forum.react(beto, post, "applause", now=later(1))
    assert forum.react(caro, post, "applause", now=later(1))["reactions"] == {"applause": 1}


def test_the_favorite_is_chosen_never_guessed(magos, forum):  # noqa: F811
    community, ranking = magos
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    tid = forum.create_thread(ana, "discussion", "¿Quién?", "Merlín, siempre", community, ranking, now=NOW,
                              backs="merlin")["id"]
    plain = forum.reply(beto, tid, "No digo por quién voy", now=later(1))["id"]
    gone = forum.reply(beto, tid, "Gandalf", now=later(2), backs="gandalf")["id"]
    thread = forum.thread(tid)
    assert [p["backs"] for p in thread["posts"]] == ["merlin", None, "gandalf"]
    assert {"merlin", "gandalf"} <= {c["candidate"] for c in thread["candidates"]}
    with pytest.raises(ForumError) as bad:
        forum.reply(beto, tid, "Otro", now=later(3), backs="no-existe")
    assert code(bad) == "bad_favorite"
    # Retirar un mensaje borra también a quién defendía.
    forum.delete_own_post(beto, gone, now=later(4))
    assert {p["id"]: p["backs"] for p in forum.thread(tid)["posts"]}[gone] is None
    assert {p["id"]: p["backs"] for p in forum.thread(tid)["posts"]}[plain] is None
    c = forum.comment(beto, community, ranking, "Aquí sí", now=later(5), backs="gandalf")
    assert c["backs"] == "gandalf" and forum.comments(community, ranking)["comments"][0]["backs"] == "gandalf"
    # Un hilo sin ranking no tiene favoritos.
    loose = forum.create_thread(ana, "discussion", "Suelto", "Hola", now=later(6))
    assert loose["candidates"] == []


def test_threads_by_support_and_the_route(store, forum):  # noqa: F811
    api = TestClient(create_app(store=store, forum=forum))
    ana, beto = ({"Authorization": f"Bearer {api.post('/foro/entrar/practica', json={'address': a}).json()['token']}"}
                 for a in (PRACTICE, PRACTICE[:-1] + "9"))
    one, two = (api.post("/foro/hilos", json={"title": f"Hilo {n}", "body": "Hola"}, headers=ana).json() for n in (1, 2))
    path = f"/foro/mensajes/{one['posts'][0]['id']}/reacciones"
    sent = api.post(path, json={"kind": "good_point"}, headers=beto)
    assert sent.status_code == 200 and sent.json()["reacted"] == ["good_point"]
    assert api.post(path, json={"kind": "angry"}, headers=beto).status_code == 422
    assert api.post(path, json={"kind": "fun"}).status_code == 401
    listed = api.get("/foro/hilos", params={"sort": "support"}).json()
    assert [(t["id"], t["support"]) for t in listed] == [(one["id"], 1), (two["id"], 0)]


def test_a_closed_account_takes_its_reactions_along(forum):  # noqa: F811
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    tid = forum.create_thread(ana, "discussion", "Hilo", "Hola", now=NOW)["id"]
    forum.reply(beto, tid, "Escribí algo", now=later(1))  # así su fila se queda
    post = forum.thread(tid)["posts"][0]["id"]
    forum.react(beto, post, "fun", now=later(1))
    # La edad se puede corregir a los 30 días (docs/CUENTA.md).
    assert forum.set_age(beto, 12, NOW + timedelta(days=40)) is None
    assert forum.thread(tid)["posts"][0]["reactions"] == {}
