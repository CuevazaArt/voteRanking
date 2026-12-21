"""La cinta de cada fan (Ranking Ribbon): solo de su dueño, y nunca un voto."""

from __future__ import annotations

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from conftest import vote
from voteranking_indexer import account
from voteranking_indexer.api import create_app
from voteranking_indexer.cintas import complete_count
from voteranking_indexer.forum import Forum
from voteranking_indexer.sanciones import Sanctions

ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
PATH = "/foro/cuenta/cintas/wizards/most-powerful"
ALL = ["dumbledore", "merlin", "gandalf"]


@pytest.fixture
def site(store, pool, magos):
    forum = Forum(pool, admin_wallets=("rFundadorJuanAdminXXXXXXXXXXX",))
    client = TestClient(create_app(store, forum=forum, sanctions=Sanctions(pool, forum, rebuild=store.rebuild)))
    store.ingest("xrpl-testnet", [vote("LLL1", LEO, "merlin", "2026-08-01 11:00")], None)
    client.store, client.forum = store, forum
    return client


def enter(site, address) -> dict:
    with site.forum.pool.connection() as conn:
        token = site.forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))["token"]
    return {"Authorization": f"Bearer {token}"}


def completed(site, address) -> int:
    with site.forum.pool.connection() as conn:
        member = conn.execute("SELECT id FROM forum_members WHERE address = %s", (address,)).fetchone()
        return complete_count(conn, member["id"])


def test_a_fan_saves_moves_and_deletes_their_ribbon(site):
    ana = enter(site, ANA)
    assert site.get(PATH, headers=ana).json() == {"order": [], "complete": False, "saved_at": None}
    saved = site.post(PATH, headers=ana, json={"order": ALL})
    assert saved.status_code == 200 and saved.json()["complete"] is True
    assert site.get(PATH, headers=ana).json() == saved.json()
    # Guardar otra vez la reemplaza: hay una por ranking.
    assert site.post(PATH, headers=ana, json={"order": ALL[::-1]}).status_code == 200
    assert site.get(PATH, headers=ana).json()["order"] == ALL[::-1]
    assert completed(site, ANA) == 1
    assert site.delete(PATH, headers=ana).json()["order"] == []
    assert site.get(PATH, headers=ana).json()["order"] == []
    assert completed(site, ANA) == 0


def test_the_ribbon_is_only_for_its_owner(site):
    assert [site.get(PATH).status_code, site.post(PATH, json={"order": ALL}).status_code, site.delete(PATH).status_code] == [401] * 3
    site.post(PATH, headers=enter(site, ANA), json={"order": ALL})
    assert site.get(PATH, headers=enter(site, LEO)).json()["order"] == []
    # Y se queda al volver a entrar.
    assert site.get(PATH, headers=enter(site, ANA)).json()["order"] == ALL


def test_a_ribbon_is_never_a_vote(site):
    paths = ("/rankings/wizards/most-powerful", "/rankings/wizards/most-powerful?view=alltime", "/rankings", "/home",
             "/timeline", "/rankings/wizards/most-powerful/history")
    before = {p: site.get(p).json() for p in paths}
    ana = enter(site, ANA)
    site.post(PATH, headers=ana, json={"order": ALL})
    assert {p: site.get(p).json() for p in paths} == before
    assert site.get("/foro/cuenta/votos/wizards/most-powerful", headers=ana).json()["votes"] == 0
    site.store.rebuild()  # recontar desde la cadena no la borra ni la cuenta
    assert site.get("/rankings/wizards/most-powerful").json() == before["/rankings/wizards/most-powerful"]
    assert site.get(PATH, headers=ana).json()["order"] == ALL


def test_saving_does_not_empty_the_public_cache(site):
    ana = enter(site, ANA)
    site.get("/rankings")
    site.post(PATH, headers=ana, json={"order": ALL})
    assert site.get("/rankings").headers["X-VR-Cache"] == "hit"


@pytest.mark.parametrize("order", [[], ["merlin", "merlin"], ["merlin", "sauron"], ["zatanna"]])
def test_only_this_rankings_candidates_and_once_each(site, order):
    answer = site.post(PATH, headers=enter(site, ANA), json={"order": order})
    assert (answer.status_code, answer.json()["error"]) == (409, "ribbon_changed")


def test_a_wrong_ranking_and_a_huge_list(site):
    ana = enter(site, ANA)
    assert site.post("/foro/cuenta/cintas/wizards/nope", headers=ana, json={"order": ALL}).status_code == 404
    assert site.get("/foro/cuenta/cintas/wizards/nope", headers=ana).status_code == 404
    assert site.post(PATH, headers=ana, json={"order": ["x"] * 201}).status_code == 422


def test_partial_ribbons_and_candidates_that_come_and_go(site, pool):
    ana = enter(site, ANA)
    assert site.post(PATH, headers=ana, json={"order": ["merlin", "gandalf"]}).json()["complete"] is False
    assert completed(site, ANA) == 0
    site.post(PATH, headers=ana, json={"order": ALL})
    with pool.connection() as conn:
        conn.execute("UPDATE ranking_candidates SET retired_at = now() - interval '1 minute' "
                     "WHERE node_id = (SELECT id FROM nodes WHERE slug = 'merlin')")
    # Lo guardado sigue ahí. La tabla de la temporada todavía enseña a quien salió:
    # con él o sin él, la cinta está completa si trae a todos los que compiten.
    assert site.get(PATH, headers=ana).json()["order"] == ALL
    assert site.post(PATH, headers=ana, json={"order": ALL}).json()["complete"] is True
    assert site.post(PATH, headers=ana, json={"order": ["dumbledore", "gandalf"]}).json()["complete"] is True


def test_closing_the_account_erases_the_ribbons(site, pool):
    ana = enter(site, ANA)
    site.post(PATH, headers=ana, json={"order": ALL})
    # Con algo escrito en el foro, la fila del miembro se queda: la cinta no.
    member = site.forum.session(ana["Authorization"][7:])
    site.forum.create_thread(member, "discussion", "A title for the thread", "Something long enough to be posted here.")
    site.forum._close_account(member)
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_members WHERE address = %s", (ANA,)).fetchone()["n"] == 1
        assert conn.execute("SELECT count(*) AS n FROM fan_ribbons").fetchone()["n"] == 0


@pytest.mark.new_accounts
def test_saving_waits_for_the_age_answer(site):
    ana = enter(site, ANA)
    assert site.post(PATH, headers=ana, json={"order": ALL}).json()["error"] == "age_required"
    # Con 13 a 17 también se acomoda: no cuesta nada.
    site.post("/foro/cuenta/edad", headers=ana, json={"years": account.ACCOUNT_MIN_AGE})
    assert site.post(PATH, headers=ana, json={"order": ALL}).status_code == 200


def test_the_ribbon_has_its_own_quota(site):
    ana = enter(site, ANA)
    for _ in range(70):  # más que el cupo de escrituras del foro
        assert site.post(PATH, headers=ana, json={"order": ALL}).status_code == 200
    assert site.post("/foro/cuenta/votos-ocultos", headers=ana, json={"hidden": True}).status_code == 200
