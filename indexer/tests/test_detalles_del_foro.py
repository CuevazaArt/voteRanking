"""Detalles que halló la revisión del 29 de diciembre de 2026, contra PostgreSQL de verdad."""

from __future__ import annotations

import threading
from datetime import timedelta

import pytest

from voteranking_indexer import catalog, paradigma
from voteranking_indexer.forum import ForumError
from voteranking_indexer.traduccion import Translations

from test_foro import ADMIN, FANS, MOD, at, code, enter
from test_foro import chain, forum  # noqa: F401

NOW = at("2027-01-04 12:00")


def test_withdrawing_the_opening_post_takes_its_title_and_leaves_the_answers(forum, pool):  # noqa: F811
    ana, beto = enter(forum, FANS[0], NOW), enter(forum, FANS[1], NOW)
    thread = forum.create_thread(ana, "discussion", "My home address is", "Something private", now=NOW)
    answer = forum.reply(beto, thread["id"], "Hello", now=NOW)
    forum.delete_own_post(beto, answer["id"], NOW)
    assert forum.thread(thread["id"])["title"] == "My home address is", "retirar una respuesta no toca el título"
    forum.reply(beto, thread["id"], "Hello again", now=NOW)
    forum.delete_own_post(ana, forum.thread(thread["id"])["posts"][0]["id"], NOW)
    left = forum.thread(thread["id"])
    assert left["title"] == "Conversation removed by its author" and left["posts"][-1]["body"] == "Hello again"
    assert "home address" not in str(forum.threads())


def test_the_name_of_a_proposal_stays_in_its_thread(forum, magos):  # noqa: F811
    now = at("2026-07-02 12:00")
    ana = enter(forum, FANS[0], now)
    forum.propose(ana, "most-powerful", "Morgana", "She rules Avalon", now=now)
    row = next(t for t in forum.threads() if t["kind"] == "proposal")
    assert row["title"] == "Proposal: Morgana", "lo que escribe el sitio va en su idioma base"
    forum.delete_own_post(ana, forum.thread(row["id"])["posts"][0]["id"], now)
    assert forum.thread(row["id"])["title"] == "Proposal: Morgana"


def test_the_daily_limit_holds_when_the_posts_arrive_together(forum, pool):  # noqa: F811
    fan = enter(forum, FANS[0], NOW)
    thread = forum.create_thread(fan, "discussion", "My thread", "One", now=NOW)
    for n in range(4):
        forum.reply(fan, thread["id"], f"Post {n}", now=NOW)
    start, said = threading.Barrier(4), []

    def write(n: int) -> None:
        start.wait()
        try:
            forum.reply(fan, thread["id"], f"At once {n}", now=NOW)
            said.append("in")
        except ForumError as err:
            said.append(err.code)

    team = [threading.Thread(target=write, args=(n,)) for n in range(4)]
    for t in team:
        t.start()
    for t in team:
        t.join()
    assert sorted(said) == ["in", "rate_limited", "rate_limited", "rate_limited"]


def test_the_grand_ranking_never_opens_a_round_of_proposals(forum, pool):  # noqa: F811
    with pool.connection() as conn:
        catalog.load(conn, {
            "nodes": [{"kind": "galaxy", "slug": paradigma.SITE_GALAXY},
                      {"kind": "category", "slug": "wizards"}, {"kind": "category", "slug": "planets"}],
            "topics": [{"galaxy": paradigma.SITE_GALAXY, "slug": paradigma.GRAND_RANKING, "title": "Which community?",
                        "status": "consolidated", "joined_at": "2026-05-01T00:00:00Z", "candidates": ["wizards", "planets"],
                        "seasons": [{"number": 1, "starts_at": "2026-12-01T00:00:00Z", "ends_at": "2027-03-01T00:00:00Z"},
                                    {"number": 2, "starts_at": "2027-03-01T00:00:00Z"}]}],
        })
    then = at("2027-03-02 12:00")
    assert forum.cycle(paradigma.GRAND_RANKING, now=then)["rounds"] == []
    with pytest.raises(ForumError) as closed:
        forum.propose(enter(forum, FANS[0], then), paradigma.GRAND_RANKING, "Dragons", "They breathe fire", now=then)
    assert closed.value.status < 500


def test_a_moderator_who_deletes_the_account_comes_back_as_a_fan(forum):  # noqa: F811
    boss = enter(forum, ADMIN, NOW)
    enter(forum, MOD, NOW)
    forum.set_role(boss, MOD, "moderator", now=NOW)
    mod = enter(forum, MOD, NOW)
    assert mod["role"] == "moderator"
    forum._close_account(mod, NOW)
    assert enter(forum, MOD, NOW + timedelta(days=1))["role"] == "fan"


def test_a_post_withdrawn_while_it_waited_cannot_be_approved(forum, pool):  # noqa: F811
    boss, fan = enter(forum, ADMIN, NOW), enter(forum, FANS[0], NOW)
    thread = forum.create_thread(enter(forum, FANS[1], NOW), "discussion", "A thread", "One", now=NOW)
    post = forum.reply(fan, thread["id"], "Waiting", now=NOW)["id"]
    with pool.connection() as conn:
        conn.execute("UPDATE forum_posts SET pending_at = %s WHERE id = %s", (NOW, post))
    forum.delete_own_post(fan, post, NOW)
    with pytest.raises(ForumError) as gone:
        forum.moderate(boss, "post", post, "approve", "She asked", now=NOW)
    assert code(gone) == "not_pending"


def test_a_translation_is_dropped_when_the_post_goes_away_meanwhile(forum, pool):  # noqa: F811
    fan = enter(forum, FANS[0], NOW)
    thread = forum.create_thread(fan, "discussion", "A thread", "Something private", now=NOW, lang="en")
    post = forum.thread(thread["id"])["posts"][0]["id"]

    class WithdrawnMeanwhile:
        model = "falso"

        def translate(self, text: str, source: str, target: str) -> str:
            forum.delete_own_post(fan, post, NOW)
            return "Algo privado"

    with pytest.raises(ForumError) as gone:
        Translations(pool, WithdrawnMeanwhile()).forum("post", post, "es", "visita", NOW)
    assert code(gone) == "not_found"
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM translations WHERE text = 'Algo privado'").fetchone()["n"] == 0
