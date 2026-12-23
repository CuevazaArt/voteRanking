"""La cinta de todos los candidatos: los votos de hoy de cada uno en su ranking."""

import time

from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app

from conftest import DAY, vote
from test_portada import GC, general_vote, portada  # noqa: F401  (portada es un fixture)
from test_regiones import family


def test_everyone_has_each_candidate_once_with_the_votes_of_its_ranking(store, portada, pool):  # noqa: F811
    now = portada
    for i, who in enumerate(("gandalf", "gandalf", "merlin")):
        store.record_vote(vote(f"M{i}", f"w{i}", who, now - DAY))
    # Votos en una dimensión y en el ranking general: no son de esta cinta.
    store.record_vote(vote("P1", "w1", "senna", now - DAY, community="drivers", ranking="fastest"))
    store.record_vote(general_vote("G1", "w1", "wizards", now - DAY))
    got = store.everyone()["rankings"]
    assert [(r["community"], r["ranking"]) for r in got] == [
        ("drivers", "mejor"), ("kaiju", "most-fearsome"), ("wizards", "most-powerful")]
    assert GC not in {r["community"] for r in got}
    assert got[2]["candidates"] == [
        {"candidate": "gandalf", "name": "Gandalf", "votes": 2}, {"candidate": "merlin", "name": "Merlin", "votes": 1}]
    assert [c["votes"] for c in got[0]["candidates"]] == [0, 0], "sin votos también van"
    # Lo mismo que cuenta la tabla de cada ranking.
    for r in got:
        assert [(c["candidate"], c["votes"]) for c in r["candidates"]] == [
            (x["candidate"], x["votes"]) for x in store.ranking(r["community"], r["ranking"])]


def test_everyone_adds_up_the_regions_in_the_ranking_that_groups_them(store, pool):
    with pool.connection() as conn:
        family(conn)
    now = int(time.time())
    store.record_vote(vote("J1", "w1", "mango", now - DAY, community="fruits", ranking="mejor-fruta-ja"))
    store.record_vote(vote("E1", "w2", "mango", now - DAY, community="fruits", ranking="mejor-fruta-es"))
    store.record_vote(vote("E2", "w3", "strawberry", now - DAY, community="fruits", ranking="mejor-fruta-es"))
    (fruit,) = store.everyone()["rankings"]
    assert fruit["ranking"] == "mejor-fruta"
    assert [(c["candidate"], c["votes"]) for c in fruit["candidates"]] == [("mango", 2), ("strawberry", 1)]


def test_everyone_is_public_and_cached(store, portada):  # noqa: F811
    api = TestClient(create_app(store))
    assert api.get("/everyone").json() == store.everyone()
    assert api.get("/everyone?lang=es").status_code == 200


def test_everyone_without_a_catalog_is_empty(store):
    assert store.everyone() == {"rankings": []}
