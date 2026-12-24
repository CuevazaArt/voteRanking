"""La portada del Jury Room: lo que espera su primera respuesta, los comentarios
de los rankings en la misma plaza y la tarjeta de un hilo al compartirlo."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import ForumError

from test_foro import ADMIN, FANS, PRACTICE, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

NOW = at("2027-01-04 12:00")


def later(n: int):
    return NOW + timedelta(minutes=n)


def waiting(forum, **kwargs) -> list[int]:  # noqa: F811
    return [t["id"] for t in forum.threads(waiting=True, comments=True, now=later(60), **kwargs)]


def test_a_thread_waits_until_someone_else_answers(forum):  # noqa: F811
    ana, beto, admin = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW), enter(forum, ADMIN, NOW)
    tid = forum.create_thread(ana, "discussion", "El mejor dragón", "¿Cuál y por qué?", now=NOW)["id"]
    assert waiting(forum) == [tid]
    # Contestarse a uno mismo no es recibir respuesta.
    forum.reply(ana, tid, "¿Nadie?", now=later(1))
    assert waiting(forum) == [tid]
    answer = forum.reply(beto, tid, "Fafnir", now=later(2))["id"]
    assert waiting(forum) == []
    assert [t["waiting"] for t in forum.threads(now=later(3))] == [False]
    # Una respuesta que el equipo ocultó, plegó o que su autor retiró no cuenta.
    forum.moderate(admin, "post", answer, "hide", "Insulta", now=later(3))
    assert waiting(forum) == [tid]
    forum.moderate(admin, "post", answer, "restore", "Se queda", now=later(4))
    forum.moderate(admin, "post", answer, "fault", "Odio", now=later(5))
    assert waiting(forum) == [tid]
    # Un hilo cerrado ya no espera a nadie.
    forum.moderate(admin, "thread", tid, "lock", "Se cierra", now=later(6))
    assert waiting(forum) == []


def test_nothing_unreadable_waits_for_an_answer(forum):  # noqa: F811
    ana, admin = enter(forum, FANS[0], NOW), enter(forum, ADMIN, NOW)
    gone = forum.create_thread(ana, "discussion", "Me arrepentí", "Hola", now=NOW)
    hidden = forum.create_thread(ana, "discussion", "Grosería", "Hola", now=NOW)["id"]
    forum.delete_own_post(ana, gone["posts"][0]["id"], now=later(1))
    forum.moderate(admin, "thread", hidden, "hide", "Insulta", now=later(1))
    assert waiting(forum) == [] and waiting(forum, viewer=admin) == []


def test_ranking_comments_share_the_square(magos, forum, pool):  # noqa: F811
    community, ranking = magos
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    tid = forum.create_thread(ana, "discussion", "El mejor dragón", "¿Cuál y por qué?", now=NOW)["id"]
    first = forum.comment(ana, community, ranking, "Merlín inventó todo", now=later(1))["id"]
    second = forum.comment(ana, community, ranking, "Y Gandalf lo sabe", now=later(2))["id"]
    # La web de antes no los pide y no los recibe.
    assert [t["id"] for t in forum.threads(now=later(3))] == [tid]

    card, talk = forum.threads(comments=True, now=later(3))
    assert (card["kind"], card["comment"], card["excerpt"], card["post_count"]) == ("comments", second, "Y Gandalf lo sabe", 2)
    assert card["ranking"]["slug"] == ranking and talk["comment"] is None and card["waiting"] is True
    assert [t["kind"] for t in forum.threads(kind="comments", now=later(3))] == ["comments"]
    assert [t["kind"] for t in forum.threads(community=community, ranking=ranking, comments=True, now=later(3))] == ["comments"]

    # Con el filtro, la tarjeta enseña el más viejo que nadie ha contestado.
    assert [t["comment"] for t in forum.threads(waiting=True, comments=True, kind="comments", now=later(3))] == [first]
    forum.comment(beto, community, ranking, "¿Todo?", now=later(4), reply_to=first)
    assert [t["comment"] for t in forum.threads(waiting=True, kind="comments", now=later(5))] == [second]
    # Sin el filtro enseña lo último, una respuesta: otro comentario espera, pero no ese.
    assert [t["waiting"] for t in forum.threads(kind="comments", now=later(5))] == [False]
    forum.comment(beto, community, ranking, "¿Seguro?", now=later(6), reply_to=second)
    assert forum.threads(waiting=True, kind="comments", now=later(7)) == []

    # Un ranking archivado ya no recibe comentarios: tampoco invita a comentar.
    with pool.connection() as conn:
        conn.execute("UPDATE rankings SET status = 'archived' WHERE slug = %s", (ranking,))
    assert [t["id"] for t in forum.threads(comments=True, now=later(8))] == [tid]


def test_a_ranking_without_readable_comments_has_no_card(magos, forum):  # noqa: F811
    community, ranking = magos
    ana, admin = enter(forum, FANS[0], NOW), enter(forum, ADMIN, NOW)
    only = forum.comment(ana, community, ranking, "Merlín", now=NOW)["id"]
    forum.moderate(admin, "post", only, "hide", "Insulta", now=later(1))
    assert forum.threads(comments=True, now=later(2)) == []


def test_a_link_to_an_old_comment_brings_its_conversation(magos, forum):  # noqa: F811
    community, ranking = magos
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    roots = [forum.comment(ana, community, ranking, f"Comentario {n}", now=later(n))["id"] for n in range(4)]
    answer = forum.comment(beto, community, ranking, "Respondo al primero", now=later(5), reply_to=roots[0])["id"]
    page = forum.comments(community, ranking, limit=2, include=answer)
    assert page["included"] == roots[0] and page["more"]
    assert [c["id"] for c in page["comments"]] == [answer, roots[3], roots[2], roots[0]]
    # Si ya venía en la página, o no es de este ranking, no agrega nada.
    for other in (roots[3], 999_999):
        assert "included" not in forum.comments(community, ranking, limit=2, include=other)


def test_the_card_of_a_shared_thread_shows_only_what_anyone_can_read(magos, forum):  # noqa: F811
    community, ranking = magos
    ana, admin = enter(forum, FANS[0], NOW), enter(forum, ADMIN, NOW)

    def opened(title):
        t = forum.create_thread(ana, "discussion", title, "Merlín, y punto", community, ranking, now=NOW)
        return t["id"], t["posts"][0]["id"]

    tid, _ = opened("¿Merlín o Gandalf?")
    card = forum.shared_thread(tid)
    assert (card["title"], card["body"], card["ranking"]["slug"]) == ("¿Merlín o Gandalf?", "Merlín, y punto", ranking)
    assert "posts" not in card
    comment = forum.comment(ana, community, ranking, "Gandalf", now=NOW)
    with_comments = forum.comments(community, ranking)["thread_id"]

    hidden, _ = opened("Oculto")
    forum.moderate(admin, "thread", hidden, "hide", "Insulta", now=later(1))
    gone, gone_post = opened("Retirado")
    forum.delete_own_post(ana, gone_post, now=later(1))
    folded, folded_post = opened("Plegado")
    forum.moderate(admin, "post", folded_post, "fault", "Odio", now=later(1))
    assert comment["id"]
    for closed in (hidden, gone, folded, with_comments, 999_999):
        with pytest.raises(ForumError) as missing:
            forum.shared_thread(closed)
        assert code(missing) == "not_found"


def test_the_api_offers_the_square(store, forum):  # noqa: F811
    api = TestClient(create_app(store=store, forum=forum))
    auth = {"Authorization": f"Bearer {api.post('/foro/entrar/practica', json={'address': PRACTICE}).json()['token']}"}
    tid = api.post("/foro/hilos", json={"title": "El mejor dragón", "body": "¿Cuál?"}, headers=auth).json()["id"]
    [only] = api.get("/foro/hilos?waiting=1&comments=1").json()
    assert (only["id"], only["waiting"]) == (tid, True)
    assert api.get(f"/foro/hilos/{tid}/tarjeta").json()["title"] == "El mejor dragón"
    assert api.get("/foro/hilos/999999/tarjeta").status_code == 404
