"""Comentarios en cada ranking (migración 0014, docs/COMENTARIOS.md), contra PostgreSQL de verdad."""

from __future__ import annotations

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import COMMENT_MAX, Forum, ForumError, ForumRules

from test_foro import ADMIN, FANS, MOD, PRACTICE, PROJECT, FakeChain, at, code, enter, seasoned

NOW = at("2027-01-04 12:00")


@pytest.fixture
def forum(pool, chain):
    return Forum(pool, admin_wallets=(ADMIN,), practice_login=True, project_account=PROJECT,
                 rules=ForumRules(posts_per_day=6, threads_per_day=1), fetch_tx=chain)


@pytest.fixture
def chain():
    return FakeChain()


def test_comments_are_born_with_the_first_one_and_read_without_wallet(magos, forum):
    galaxy, topic = magos
    empty = forum.comments(topic)
    assert empty["thread_id"] is None and empty["comments"] == [] and empty["open"] is True
    assert empty["max_length"] == COMMENT_MAX

    with pytest.raises(ForumError) as anon:
        forum.comment(None, topic, "Merlín, sin duda", now=NOW)
    assert code(anon) == "login_required"

    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    first = forum.comment(ana, topic, "Merlín, sin duda", now=NOW, lang="es")
    assert first["mine"] is True and first["lang"] == "es" and first["body"] == "Merlín, sin duda"
    forum.comment(beto, topic, "Gandalf the Grey", now=NOW + timedelta(minutes=1), lang="en")

    page = forum.comments(topic)
    # Del más nuevo al más viejo, y un solo hilo por ranking.
    assert [c["body"] for c in page["comments"]] == ["Gandalf the Grey", "Merlín, sin duda"]
    assert page["count"] == 2 and page["more"] is False
    with forum.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_threads WHERE kind = 'comments'").fetchone()["n"] == 1

    # No salen en la lista general del foro ni en la conversación del ranking...
    assert forum.threads() == []
    assert forum.threads(galaxy=galaxy, topic=topic) == []
    # ...pero el equipo puede abrir el hilo como cualquier otro.
    assert forum.thread(page["thread_id"])["kind"] == "comments"


def test_comment_limits_and_paging(magos, forum):
    galaxy, topic = magos
    fan = enter(forum, FANS[0], NOW)
    with pytest.raises(ForumError) as long:
        forum.comment(fan, topic, "x" * (COMMENT_MAX + 1), now=NOW)
    assert code(long) == "bad_length"
    with pytest.raises(ForumError) as blank:
        forum.comment(fan, topic, "   ", now=NOW)
    assert code(blank) == "bad_length"

    # Comentar no gasta el cupo de hilos nuevos (aquí, 1 al día)...
    for n in range(5):
        forum.comment(fan, topic, f"Comentario {n}", now=NOW + timedelta(seconds=n))
    forum.create_thread(fan, "discussion", "Un hilo", "Sí cabe", now=NOW)
    # ...pero sí el de mensajes (aquí, 6 al día): el hilo de arriba fue el sexto.
    with pytest.raises(ForumError) as limit:
        forum.comment(fan, topic, "Uno más", now=NOW)
    assert code(limit) == "rate_limited"

    first = forum.comments(topic, limit=2)
    assert [c["body"] for c in first["comments"]] == ["Comentario 4", "Comentario 3"] and first["more"] is True
    rest = forum.comments(topic, limit=10, before_id=first["comments"][-1]["id"])
    assert [c["body"] for c in rest["comments"]] == ["Comentario 2", "Comentario 1", "Comentario 0"]
    assert rest["more"] is False


def test_unknown_or_archived_topics(magos, forum, pool):
    galaxy, topic = magos
    fan = enter(forum, FANS[0], NOW)
    with pytest.raises(ForumError) as missing:
        forum.comments("no-existe")
    assert missing.value.status == 404
    forum.comment(fan, topic, "Antes de la despedida", now=NOW)
    with pool.connection() as conn:
        conn.execute("UPDATE topics SET status = 'archived' WHERE slug = %s", (topic,))
    with pytest.raises(ForumError) as archived:
        forum.comment(fan, topic, "Ya no", now=NOW)
    assert code(archived) == "archived"
    page = forum.comments(topic)
    assert page["open"] is False and [c["body"] for c in page["comments"]] == ["Antes de la despedida"]


def test_moderating_comments(magos, forum, store):
    galaxy, topic = magos
    admin = enter(forum, ADMIN, NOW)
    forum.set_role(admin, MOD, "moderator", "Ayuda", now=NOW)
    mod = enter(forum, MOD, NOW)
    # Fans con más de una semana y un voto contado: sus reportes cuentan para ocultar.
    fans = [enter(forum, seasoned(store, f), NOW - timedelta(days=8)) for f in FANS]

    keep = forum.comment(fans[0], topic, "Buen ranking", now=NOW)
    bad = forum.comment(fans[1], topic, "Compra seguidores aquí", now=NOW)
    thread_id = forum.comments(topic)["thread_id"]

    # Se reporta cada comentario, nunca la sección entera.
    with pytest.raises(ForumError) as whole:
        forum.report(fans[2], "thread", thread_id, "spam", now=NOW)
    assert code(whole) == "bad_target"

    for fan in fans[2:5]:
        forum.report(fan, "post", bad["id"], "spam", now=NOW)
    public = {c["id"]: c for c in forum.comments(topic)["comments"]}
    assert public[bad["id"]]["hidden"] is True and public[bad["id"]]["body"] == ""
    assert public[keep["id"]]["body"] == "Buen ranking"
    assert forum.comments(topic)["count"] == 1
    # El equipo lo ve completo, con el motivo y los reportes abiertos.
    seen = {c["id"]: c for c in forum.comments(topic, mod)["comments"]}
    assert seen[bad["id"]]["body"] == "Compra seguidores aquí" and seen[bad["id"]]["open_reports"] == 3
    assert any(q["target_id"] == bad["id"] for q in forum.queue(mod, NOW))
    # Lo oculto no se comparte.
    with pytest.raises(ForumError) as gone:
        forum.shared_comment(bad["id"])
    assert gone.value.status == 404

    # Cerrar la sección: se lee, pero no se comenta.
    forum.moderate(mod, "thread", thread_id, "lock", "Pausa por pleito", now=NOW)
    with pytest.raises(ForumError) as locked:
        forum.comment(fans[0], topic, "¿Hola?", now=NOW)
    assert code(locked) == "locked"
    assert forum.comments(topic)["locked"] is True
    # Ocultar la sección entera: el público ya no ve comentarios ni puede compartirlos.
    forum.moderate(mod, "thread", thread_id, "hide", "Revisión", now=NOW)
    hidden = forum.comments(topic)
    assert hidden["hidden"] is True and hidden["comments"] == []
    with pytest.raises(ForumError):
        forum.shared_comment(keep["id"])
    assert forum.comments(topic, mod)["comments"]


def test_withdrawing_and_sharing_a_comment(magos, forum):
    galaxy, topic = magos
    fan = enter(forum, FANS[0], NOW)
    c = forum.comment(fan, topic, "Zatanna merece entrar", now=NOW, lang="es")
    shared = forum.shared_comment(c["id"])
    assert shared["body"] == "Zatanna merece entrar" and shared["author"] == FANS[0]
    assert shared["topic"] == {"galaxy": "wizards", "slug": "most-powerful",
                               "title": "Which wizard is the most powerful?"}

    # Un mensaje de un hilo normal no es un comentario para compartir.
    thread = forum.create_thread(fan, "discussion", "Otro tema", "Un mensaje", now=NOW)
    with pytest.raises(ForumError):
        forum.shared_comment(thread["posts"][0]["id"])

    forum.delete_own_post(fan, c["id"], now=NOW)
    page = forum.comments(topic)
    assert page["comments"][0]["deleted"] is True and page["comments"][0]["body"] == ""
    assert page["count"] == 0
    with pytest.raises(ForumError):
        forum.shared_comment(c["id"])


def test_the_reader_knows_whom_the_fan_already_defended(magos, forum):
    """Para no volver a pedirle una razón que ya dio, aunque ya no salga en la página que se lee."""
    galaxy, topic = magos
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    assert forum.comments(topic, ana)["defended"] == []
    mine = forum.comment(ana, topic, "Porque nunca llegó tarde", now=NOW, backs="gandalf")
    forum.comment(ana, topic, "Hola a todos", now=NOW)
    for i in range(3):
        forum.comment(beto, topic, f"Merlín, van {i}", now=NOW, backs="merlin")
    page = forum.comments(topic, ana, limit=1)
    assert not any(c["mine"] for c in page["comments"]) and page["defended"] == ["gandalf"]
    assert forum.comments(topic, beto)["defended"] == ["merlin"]
    # Es de cada quien: sin sesión no se dice.
    assert "defended" not in forum.comments(topic)

    # Un hilo sobre el tema también es haberlo dicho.
    forum.create_thread(ana, "discussion", "Sobre Merlín", "También lo defiendo", topic, now=NOW, backs="merlin")
    assert forum.comments(topic, ana)["defended"] == ["gandalf", "merlin"]
    # Lo que ella retira ya no cuenta: puede volver a decirlo.
    forum.delete_own_post(ana, mine["id"], now=NOW)
    assert forum.comments(topic, ana)["defended"] == ["merlin"]


def test_the_comments_api(store, magos, forum):
    galaxy, topic = magos
    client = TestClient(create_app(store, forum=forum))
    url = f"/jury-room/topics/{topic}/comments"
    assert client.get(url).json()["comments"] == []
    denied = client.post(url, json={"body": "Sin wallet"})
    assert denied.status_code == 401 and denied.json()["error"] == "login_required"

    token = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}).json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    made = client.post(url, headers=headers, json={"body": "Hola desde la API", "lang": "es"})
    assert made.status_code == 200 and made.json()["mine"] is True
    page = client.get(url, headers=headers).json()
    assert page["count"] == 1 and page["comments"][0]["mine"] is True
    assert page["topic"]["title"] == "Which wizard is the most powerful?"

    shared = client.get(f"/jury-room/comments/{made.json()['id']}")
    assert shared.status_code == 200 and shared.json()["body"] == "Hola desde la API"
    assert client.get("/jury-room/comments/999999").status_code == 404
    assert client.get(f"/jury-room/topics/no-existe/comments").status_code == 404
