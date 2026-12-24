"""Mientras el sitio nuevo se publica, el de antes pregunta con sus palabras y recibe su forma (antes.py).
Y con las palabras nuevas no queda ninguna de las viejas."""

import re
from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.antes import _ROOMS, new_path
from voteranking_indexer.api import create_app

from conftest import vote
from test_foro import ADMIN, PRACTICE, chain, forum  # noqa: F401

OLD_WORDS = {"community", "community_name", "ranking", "rankings", "nomination", "nominations", "general", "group", "anchor",
             "nominated_by", "nominations_close_at"}
OLD_VALUES = {"comunidad", "categoria", "clase", "tipo", "candidato", "cohorte", "pertenece-a", "relacionado-con", "compite-en",
              "nomination", "ranking_proposal"}


def words(data) -> tuple[set, set]:
    """Todos los nombres y todos los valores cortos de una respuesta."""
    keys, values = set(), set()
    if isinstance(data, dict):
        keys |= set(data)
    for x in (data.values() if isinstance(data, dict) else data if isinstance(data, list) else ()):
        k, v = words(x)
        keys, values = keys | k, values | v
    if isinstance(data, str):
        values.add(data.split(":")[0])
    return keys, values


@pytest.fixture
def api(pool, store, forum):  # noqa: F811
    with pool.connection() as conn:
        catalog.load(conn, catalog.example())
    store.record_vote(vote("A", "w1", "gandalf", "2026-12-02 12:00"))
    return TestClient(create_app(store, forum=forum))


def test_the_new_answers_have_no_old_word(api):
    for path in ("/topics", "/topics/most-powerful", "/topics/most-powerful/info", "/topics/fastest/info", "/topics/fastest/radar",
                 "/topics/most-powerful/history", "/votes/xrpl-testnet/A?v=2", "/home?v=2", "/trends?v=2", "/network?v=2",
                 "/everyone?v=2", "/timeline?v=2", "/past-votes?v=2", "/search?q=wizard&v=2", "/missions?v=2",
                 "/jury-room/topics/most-powerful/cycle", "/jury-room/topics/most-powerful/comments", "/jury-room/config"):
        answer = api.get(path)
        assert answer.status_code == 200, path
        keys, values = words(answer.json())
        assert not keys & OLD_WORDS and not values & OLD_VALUES, (path, keys & OLD_WORDS, values & OLD_VALUES)


def test_the_site_of_before_still_gets_its_shape(api):
    row = next(r for r in api.get("/rankings").json() if r["ranking"] == "fastest")
    assert (row["community"], row["general"], row["group"]) == ("drivers", "greatest-of-all-time", None)
    info = api.get("/rankings/wizards/most-powerful/info").json()
    assert (info["community"], info["ranking"], info["general"], bool(info["anchor"])) == ("wizards", "most-powerful", None, True)
    network = api.get("/network").json()
    assert {n["kind"] for n in network["nodes"]} >= {"comunidad", "categoria", "candidato"}
    assert all(r["id"].startswith("ranking:") for r in network["rankings"])
    assert any(e["type"] == "compite-en" and e["target"].startswith("ranking:") for e in network["edges"])
    assert api.get("/votes/xrpl-testnet/A").json()["ranking"] == "most-powerful"
    home = api.get("/home").json()
    assert home["ranking"] == "grand-ranking" and home["rows"][0]["topic"]["ranking"]


def test_the_site_of_before_can_still_write(api, pool, forum):  # noqa: F811
    assert api.post("/foro/entrar/practica", json={"address": PRACTICE}).json()["token"]
    with pool.connection() as conn:
        auth = {"Authorization": f"Bearer {forum._open_session(conn, ADMIN, 'wallet', datetime.now(timezone.utc))['token']}"}
    assert api.get("/foro/yo", headers=auth).json()["member"]["address"] == ADMIN
    said = api.post("/foro/rankings/wizards/most-powerful/comentarios", json={"body": "Gandalf, siempre"}, headers=auth)
    assert said.status_code == 200, said.text
    talk = api.post("/foro/hilos", headers=auth, json={
        "kind": "ranking_proposal", "title": "Which tower is best?", "body": "The tall ones", "community": "wizards", "ranking": "most-powerful"})
    assert (talk.json()["kind"], talk.json()["ranking"]["slug"], talk.json()["ranking"]["community"]) == (
        "ranking_proposal", "most-powerful", "wizards")
    made = api.post("/foro/rankings", headers=auth, json={"category": "towers", "category_name": "Towers", "galaxy": "wizards",
                                                          "slug": "best-tower", "title": "Which tower?"}).json()
    assert (made["ranking"]["slug"], made["ranking"]["stage"], made["nominations"]) == ("best-tower", "nomination", [])
    named = api.post("/foro/rankings/wizards/best-tower/postulaciones", headers=auth,
                     json={"name": "Orthanc", "description": "Black stone, four horns"}).json()
    assert api.post(f"/foro/postulaciones/{named['id']}/apoyo", json={"on": True}, headers=auth).status_code == 200
    assert api.get("/foro/hilos?community=wizards&ranking=best-tower", headers=auth).json()[0]["nomination"]["id"] == named["id"]
    assert api.post("/foro/salir", headers=auth).status_code == 200


def test_every_old_address_leads_to_one_that_exists():
    api = (Path(__file__).parents[1] / "voteranking_indexer" / "api.py").read_text("utf-8")
    real = {re.sub(r"\{[^}]+\}", "x", p) for p in re.findall(r'@app\.\w+\("(/[^"]+)"', api)}
    for old in _ROOMS:
        new = new_path("/foro/" + old.replace("*", "x").replace("~", "wizards"), {})
        assert new in real, (old, new)


def test_a_new_address_is_not_touched():
    assert new_path("/topics/fastest", {}) is None and new_path("/jury-room/me", {}) is None
    assert new_path("/home", {"v": "2"}) is None and new_path("/home", {}) == "/home"
    assert new_path("/health", {}) is None
