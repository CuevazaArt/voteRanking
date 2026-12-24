"""La mejor defensa junto a cada candidato."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.forum import ForumError

from test_foro import ADMIN, FANS, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

NOW = at("2027-01-04 12:00")


def crowd(forum, n: int) -> list[dict]:  # noqa: F811
    return [enter(forum, f"rJurado{i}" + "X" * 20, NOW) for i in range(n)]


def like(forum, people, post, kind="good_point"):  # noqa: F811
    for who in people:
        forum.react(who, post, kind, now=NOW)


def best(forum, magos) -> dict:  # noqa: F811
    return {d["candidate"]: (d["id"], d["support"]) for d in forum.best_defenses(*magos, now=NOW)}


def test_the_most_supported_message_defends_each_candidate(magos, forum):  # noqa: F811
    ana, beto, jury = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW), crowd(forum, 5)
    first = forum.comment(ana, *magos, "Merlin did it first", now=NOW, backs="merlin")["id"]
    tid = forum.create_thread(beto, "discussion", "Who is it?", "Merlin, because of the beard", *magos, now=NOW, backs="merlin")
    better = tid["posts"][0]["id"]
    nobody = forum.comment(beto, *magos, "They are all fine", now=NOW)["id"]
    like(forum, jury[:2], first)
    assert best(forum, magos) == {}  # dos no bastan
    like(forum, jury[:1], first, "fun")  # la misma persona con otra reacción no suma
    assert best(forum, magos) == {}
    like(forum, jury[2:3], first)
    assert best(forum, magos) == {"merlin": (first, 3)}
    # Con el mismo apoyo se queda el que estaba; con más, gana el nuevo, aunque sea de un hilo.
    like(forum, jury[:3], better)
    assert best(forum, magos) == {"merlin": (first, 3)}
    like(forum, jury[3:4], better)
    assert best(forum, magos) == {"merlin": (better, 4)}
    # Lo que no defiende a nadie no es defensa.
    like(forum, jury, nobody)
    assert best(forum, magos) == {"merlin": (better, 4)}
    [d] = forum.best_defenses(*magos, now=NOW)
    assert (d["kind"], d["thread_id"], d["author"], d["excerpt"]) == ("discussion", tid["id"], FANS[1], "Merlin, because of the beard")


def test_only_what_anyone_can_read_and_real_people(magos, forum, pool):  # noqa: F811
    ana, admin, jury = enter(forum, FANS[0], NOW), enter(forum, ADMIN, NOW), crowd(forum, 4)
    post = forum.comment(ana, *magos, "Merlin did it first", now=NOW, backs="merlin")["id"]
    like(forum, jury[:3], post)
    assert best(forum, magos) == {"merlin": (post, 3)}
    # Tres wallets de una misma cuenta son una persona; la de quien escribió, ninguna.
    with pool.connection() as conn:
        for who, funder in [(ana, "rGranjaXXXXXXXXXXXXXXXXXXXXXXX"), (jury[0], "rGranjaXXXXXXXXXXXXXXXXXXXXXXX")]:
            conn.execute("INSERT INTO wallet_funders (chain, address, funder, checked_at) VALUES (%s, %s, %s, now())",
                         (forum.chain, who["address"], funder))
    assert best(forum, magos) == {}
    like(forum, jury[3:], post)
    assert best(forum, magos) == {"merlin": (post, 3)}
    for undo, do in [("restore", "hide"), ("approve", "fault")]:
        forum.moderate(admin, "post", post, do, "Prueba", now=NOW)
        assert best(forum, magos) == {}
        if undo == "restore":
            forum.moderate(admin, "post", post, undo, "Prueba", now=NOW)
            assert best(forum, magos) == {"merlin": (post, 3)}


def test_a_retired_candidate_or_an_archived_ranking_has_no_defense(magos, forum, pool):  # noqa: F811
    ana, jury = enter(forum, FANS[0], NOW), crowd(forum, 3)
    like(forum, jury, forum.comment(ana, *magos, "Merlin did it first", now=NOW, backs="merlin")["id"])
    with pool.connection() as conn:
        conn.execute("UPDATE ranking_candidates SET retired_at = %s WHERE node_id = (SELECT id FROM nodes WHERE slug = 'merlin')",
                     (NOW - timedelta(days=1),))
    assert best(forum, magos) == {}
    with pool.connection() as conn:
        conn.execute("UPDATE ranking_candidates SET retired_at = NULL")
        conn.execute("UPDATE rankings SET status = 'archived'")
    assert best(forum, magos) == {}
    with pytest.raises(ForumError) as e:
        forum.best_defenses("wizards", "nope")
    assert code(e) == "not_found"


def test_the_api(magos, store, forum):  # noqa: F811
    api = TestClient(create_app(store, forum=forum))
    assert api.get("/foro/rankings/wizards/most-powerful/defensas").json() == {"defenses": []}
