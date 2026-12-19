"""La escalera de alcance para el odio y el retiro inmediato (migración 0018).

Postura del fundador (19 de diciembre de 2026): cada quien publica en su
nombre y el sitio reduce al máximo el alcance de quien incurre en odio.
1ª falta: se pliega y pierde su tarjeta; 2ª: lo nuevo espera aprobación;
3ª: fuera del foro. Amenazas, datos personales y abuso infantil se retiran
al recibir el aviso.
"""

import pytest

from voteranking_indexer.forum import Forum, ForumError, ForumRules

from test_foro import ADMIN, FANS, MOD, at, code, enter

NOW = at("2027-01-04 12:00")


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), rules=ForumRules(posts_per_day=50))


@pytest.fixture
def people(forum):
    admin = enter(forum, ADMIN, NOW)
    forum.set_role(admin, MOD, "moderator", "Ayuda", now=NOW)
    return admin, enter(forum, MOD, NOW), enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)


def test_three_steps_of_the_ladder(forum, people, magos):
    admin, mod, troll, reader = people
    c, r = magos
    first = forum.comment(troll, c, r, "Primer insulto", now=NOW)
    # 1ª falta: el comentario se pliega (se puede abrir) y pierde su tarjeta para compartir.
    out = forum.moderate(mod, "post", first["id"], "fault", "Odio contra un grupo", NOW)
    assert (out["strikes"], out["step"]) == (1, "folded")
    shown = forum.comments(c, r, reader)["comments"][0]
    assert shown["folded"] is True and shown["body"] == "Primer insulto"
    with pytest.raises(ForumError):
        forum.shared_comment(first["id"])
    # Confirmar la misma falta dos veces no suma.
    assert forum.moderate(mod, "post", first["id"], "fault", "Otra vez", NOW)["strikes"] == 1

    # 2ª falta: lo nuevo que escriba espera aprobación y solo lo ven él y el equipo.
    second = forum.comment(troll, c, r, "Segundo insulto", now=NOW)
    assert forum.moderate(mod, "post", second["id"], "fault", "Odio otra vez", NOW)["step"] == "review_required"
    troll = enter(forum, FANS[0], NOW)
    assert forum.me(troll)["review_required"] is True
    waiting = forum.comment(troll, c, r, "Ahora me porto bien", now=NOW)
    assert waiting["pending"] is True
    bodies = lambda viewer: [x["body"] for x in forum.comments(c, r, viewer)["comments"]]  # noqa: E731
    assert "Ahora me porto bien" not in bodies(reader)
    assert "Ahora me porto bien" in bodies(troll)
    assert "Ahora me porto bien" in bodies(mod)
    assert forum.comments(c, r)["count"] == 2
    # No puede abrir hilos mientras tanto.
    with pytest.raises(ForumError) as exc:
        forum.create_thread(troll, "discussion", "Mi hilo", "Hola", now=NOW)
    assert code(exc) == "under_review"
    forum.moderate(mod, "post", waiting["id"], "approve", "Está bien", NOW)
    assert "Ahora me porto bien" in bodies(reader)
    with pytest.raises(ForumError):
        forum.moderate(mod, "post", waiting["id"], "approve", "Otra vez", NOW)

    # 3ª falta: fuera del foro.
    third = forum.comment(troll, c, r, "Tercer insulto", now=NOW)
    forum.moderate(mod, "post", third["id"], "approve", "Se coló", NOW)
    assert forum.moderate(mod, "post", third["id"], "fault", "Odio", NOW)["step"] == "forum_banned"
    troll = enter(forum, FANS[0], NOW)
    with pytest.raises(ForumError) as exc:
        forum.comment(troll, c, r, "Ya no puedo", now=NOW)
    assert code(exc) == "forum_banned"
    # El registro público lo cuenta.
    assert [e["action"] for e in forum.log()[:2]] == ["fault", "approve"]


def test_threats_and_personal_data_are_removed_at_once(forum, people, magos):
    admin, mod, troll, reader = people
    c, r = magos
    post = forum.comment(troll, c, r, "Sé dónde vives: calle Falsa 123", now=NOW)
    with pytest.raises(ForumError) as exc:
        forum.moderate(mod, "post", post["id"], "remove", "Expone datos", NOW, category="gossip")
    assert code(exc) == "bad_category"
    out = forum.moderate(mod, "post", post["id"], "remove", "Expone datos personales", NOW, category="personal_data")
    assert out["strikes"] == 1
    gone = forum.comments(c, r, mod)["comments"][0]
    # Ni el equipo conserva el texto: se borró de verdad.
    assert gone["removed"] is True and gone["body"] == ""
    with pytest.raises(ForumError):
        forum.shared_comment(post["id"])


def test_faults_are_for_fans_and_for_posts(forum, people, magos):
    admin, mod, troll, reader = people
    c, r = magos
    mine = forum.comment(mod, c, r, "Soy del equipo", now=NOW)
    with pytest.raises(ForumError) as exc:
        forum.moderate(admin, "post", mine["id"], "fault", "Prueba", NOW)
    assert code(exc) == "team_member"
    thread = forum.create_thread(troll, "discussion", "Un hilo", "Texto", now=NOW)
    with pytest.raises(ForumError) as exc:
        forum.moderate(mod, "thread", thread["id"], "fault", "Prueba", NOW)
    assert code(exc) == "bad_action"
    # Un fan no modera.
    with pytest.raises(ForumError):
        forum.moderate(reader, "post", mine["id"], "fault", "Prueba", NOW)
    # Restaurar despliega, pero la falta queda contada.
    post = forum.comment(troll, c, r, "Algo feo", now=NOW)
    forum.moderate(mod, "post", post["id"], "fault", "Feo", NOW)
    forum.moderate(mod, "post", post["id"], "restore", "Me equivoqué al plegar", NOW)
    assert forum.comments(c, r, reader)["comments"][0]["folded"] is False


def test_api_takes_the_new_actions(forum, people, magos, store):
    from datetime import datetime, timezone

    from fastapi.testclient import TestClient

    from voteranking_indexer.api import create_app

    admin, mod, troll, reader = people
    c, r = magos
    post = forum.comment(troll, c, r, "Amenaza", now=NOW)
    client = TestClient(create_app(store, forum=forum))
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, MOD, "wallet", datetime.now(timezone.utc))["token"]
    res = client.post("/foro/moderacion", headers={"Authorization": f"Bearer {token}"},
                      json={"target_kind": "post", "target_id": post["id"], "action": "remove",
                            "reason": "Amenaza directa", "category": "threat"})
    assert res.status_code == 200 and res.json()["strikes"] == 1
    me = client.get("/foro/yo", headers={"Authorization": f"Bearer {token}"}).json()["member"]
    assert me["review_required"] is False and me["forum_banned"] is False
