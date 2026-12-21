"""Responder a un mensaje en particular y ver los hilos de un vistazo (migración 0019), contra PostgreSQL de verdad."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import ForumError

from test_foro import ADMIN, FANS, PRACTICE, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

NOW = at("2027-01-04 12:00")


def later(n: int):
    return NOW + timedelta(minutes=n)


def test_replies_keep_their_branch(forum):  # noqa: F811
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    tid = forum.create_thread(ana, "discussion", "El mejor dragón", "¿Cuál y por qué?", now=NOW)["id"]
    first = forum.thread(tid)["posts"][0]["id"]
    # Contestar al mensaje que abre el hilo es contestar al hilo: abre una rama nueva.
    a = forum.reply(beto, tid, "Fafnir", now=later(1), reply_to=first)["id"]
    b = forum.reply(ana, tid, "¿Por qué Fafnir?", now=later(2), reply_to=a)["id"]
    c = forum.reply(beto, tid, "Por el tesoro", now=later(3), reply_to=b)["id"]
    suelto = forum.reply(ana, tid, "Otra cosa", now=later(4))["id"]
    posts = {p["id"]: (p["reply_to"], p["branch"]) for p in forum.thread(tid)["posts"]}
    # Una respuesta a la respuesta sigue en la misma rama.
    assert posts == {first: (None, None), a: (None, None), b: (a, a), c: (b, a), suelto: (None, None)}


def test_only_public_posts_of_the_same_thread_take_replies(forum):  # noqa: F811
    ana, beto, admin = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW), enter(forum, ADMIN, NOW)
    one = forum.create_thread(ana, "discussion", "Hilo uno", "Hola", now=NOW)["id"]
    two = forum.create_thread(ana, "discussion", "Hilo dos", "Hola", now=NOW)["id"]
    other = forum.thread(two)["posts"][0]["id"]
    gone = forum.reply(beto, one, "Me arrepentí", now=later(1))["id"]
    hidden = forum.reply(beto, one, "Grosería", now=later(2))["id"]
    child = forum.reply(ana, one, "Contesto", now=later(3), reply_to=hidden)["id"]
    forum.delete_own_post(beto, gone, now=later(4))
    forum.moderate(admin, "post", hidden, "hide", "Insulta", now=later(4))
    for target in (other, gone, hidden, 999_999):
        with pytest.raises(ForumError) as bad:
            forum.reply(ana, one, "No debe entrar", now=later(5), reply_to=target)
        assert code(bad) == "bad_reply"
    # Lo ya contestado se queda en su sitio aunque se oculte el mensaje de arriba.
    posts = {p["id"]: p for p in forum.thread(one)["posts"]}
    assert posts[hidden]["body"] == "" and posts[child]["reply_to"] == hidden and posts[child]["body"] == "Contesto"


def test_comment_pages_never_split_a_conversation(magos, forum):  # noqa: F811
    community, ranking = magos
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    roots = [forum.comment(ana, community, ranking, f"Comentario {n}", now=later(n))["id"] for n in range(3)]
    answer = forum.comment(beto, community, ranking, "Respondo al primero", now=later(5), reply_to=roots[0])
    assert (answer["reply_to"], answer["branch"]) == (roots[0], roots[0])

    page = forum.comments(community, ranking, limit=2)
    assert page["replies"] is True and page["count"] == 4 and page["more"] is True
    assert [c["id"] for c in page["comments"]] == [roots[2], roots[1]]
    rest = forum.comments(community, ranking, limit=2, before_id=roots[1])
    # La respuesta llega con su comentario, aunque sea lo más nuevo de todo.
    assert [c["id"] for c in rest["comments"]] == [answer["id"], roots[0]] and rest["more"] is False


def test_the_list_shows_what_each_thread_is_about(magos, forum, store):  # noqa: F811
    from conftest import vote

    community, ranking = magos
    store.record_vote(vote("V1", "w1", "gandalf", "2026-08-01 10:00"))
    ana, beto, admin = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW), enter(forum, ADMIN, NOW)
    old = NOW - timedelta(days=3)
    wizard = forum.create_thread(ana, "discussion", "Magos", "Gandalf no llega tarde", community, ranking, now=old)["id"]
    loose = forum.create_thread(ana, "ranking_proposal", "Dragones", "x" * 400, now=NOW)["id"]
    for n in range(2):
        forum.reply(beto, wizard, f"De acuerdo {n}", now=later(n + 1))

    by_id = {t["id"]: t for t in forum.threads(now=later(10))}
    assert by_id[wizard]["excerpt"] == "Gandalf no llega tarde" and len(by_id[loose]["excerpt"]) == 280
    assert (by_id[wizard]["people"], by_id[wizard]["posts_today"], by_id[wizard]["face"]) == (2, 2, "gandalf")
    assert by_id[loose]["face"] is None
    # Al abrirlo lleva el mismo dibujo.
    assert forum.thread(wizard)["face"] == "gandalf"

    order = lambda sort: [t["id"] for t in forum.threads(sort=sort, now=later(10))]  # noqa: E731
    assert order("active") == [wizard, loose] and order("new") == [loose, wizard] and order("replies") == [wizard, loose]
    assert order("cualquiera; DROP TABLE") == order("active")
    assert [t["id"] for t in forum.threads(limit=1, offset=1, now=later(10))] == [loose]
    assert [t["id"] for t in forum.threads(community=community)] == [wizard]

    # Lo que el equipo ocultó no se asoma en la lista.
    first = forum.thread(wizard)["posts"][0]["id"]
    forum.moderate(admin, "post", first, "hide", "Prueba", now=later(11))
    assert next(t for t in forum.threads() if t["id"] == wizard)["excerpt"] == ""


def test_the_api_takes_replies(store, forum):  # noqa: F811
    api = TestClient(create_app(store=store, forum=forum))
    token = api.post("/foro/entrar/practica", json={"address": PRACTICE}).json()["token"]
    auth = {"Authorization": f"Bearer {token}"}
    tid = api.post("/foro/hilos", json={"title": "Hola foro", "body": "Primer mensaje"}, headers=auth).json()["id"]
    # Sin decir a quién, sigue funcionando como siempre.
    sent = api.post(f"/foro/hilos/{tid}/mensajes", json={"body": "Va"}, headers=auth)
    assert sent.status_code == 200
    assert api.post(f"/foro/hilos/{tid}/mensajes", json={"body": "Va", "reply_to": sent.json()["id"]},
                    headers=auth).status_code == 200
    bad = api.post(f"/foro/hilos/{tid}/mensajes", json={"body": "Va", "reply_to": 10**6}, headers=auth)
    assert (bad.status_code, bad.json()["error"]) == (409, "bad_reply")
    assert [p["reply_to"] for p in api.get(f"/foro/hilos/{tid}").json()["posts"]] == [None, None, sent.json()["id"]]
    assert api.get("/foro/hilos", params={"sort": "new", "offset": 0}).json()[0]["people"] == 1
