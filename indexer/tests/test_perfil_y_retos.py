"""El perfil público y los retos (profiles.py, challenges.py, docs/RETOS_Y_PERFIL.md),
contra PostgreSQL de verdad."""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import housekeeping
from voteranking_indexer.api import create_app
from voteranking_indexer.challenges import ChallengeRules
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum
from voteranking_indexer.profiles import CODE_SIZE, LETTERS, PARTS, Social, avatar_seed, new_code
from voteranking_indexer.sanciones import Sanctions

from conftest import vote

ADMIN = "rFundadorAdminXXXXXXXXXXXXXXX"
ANA = "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX"
LEO = "rFanLeoXXXXXXXXXXXXXXXXXXXXXXX"
EVA = "rFanEvaXXXXXXXXXXXXXXXXXXXXXXX"
XRPL = "xrpl-testnet"
PROFILE, MINE = "/jury-room/account/profile", "/jury-room/account/challenges"


def build(store, pool, mode="1"):
    settings = Settings(project_account="", xrpl_url="", cost_unit_drops=1000, poll_seconds=5, social=mode)
    forum = Forum(pool, admin_wallets=(ADMIN,))
    client = TestClient(create_app(store, settings, forum, sanctions=Sanctions(pool, forum, rebuild=store.rebuild)))
    client.store, client.forum = store, forum
    return client


@pytest.fixture
def site(store, pool, magos):
    store.ingest(XRPL, [
        vote("AAA1", ANA, "faust", "2026-08-01 10:00"),
        vote("AAA2", ANA, "merlin", "2026-08-01 10:05", amount=1000),  # un Boost, a otro
        vote("LLL1", LEO, "merlin", "2026-08-01 11:00"),
        vote("EEE1", EVA, "faust", "2026-08-01 12:00"),
    ], None)
    return build(store, pool)


def enter(site, address) -> dict:
    with site.forum.pool.connection() as conn:
        token = site.forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))["token"]
    return {"Authorization": f"Bearer {token}"}


def sql(site, query, *args):
    with site.forum.pool.connection() as conn:
        found = conn.execute(query, args)
        return found.fetchall() if found.description else None


def member_id(site, address) -> int:
    return sql(site, "SELECT id FROM forum_members WHERE address = %s", address)[0]["id"]


def nickname(site, address) -> str:
    return sql(site, "SELECT nickname FROM forum_members WHERE address = %s", address)[0]["nickname"]


def hide(site, auth, on=True):
    assert site.post("/jury-room/account/votes-hidden", headers=auth, json={"hidden": on}).status_code == 200


def open_profile(site, auth, *parts) -> str:
    out = site.post(PROFILE, headers=auth, json={"open": True}).json()
    for part in parts:
        assert site.post(PROFILE, headers=auth, json={"part": part, "on": True}).json()["parts"][part] is True
    return out["code"]


def challenge(site, auth, **body) -> dict:
    answer = site.post(MINE, headers=auth, json={"topic": "most-powerful", **body})
    assert answer.status_code == 200, answer.text
    return answer.json()


def error(answer) -> tuple:
    return answer.status_code, answer.json()["error"]


def stage(site, address, piece, n):
    sql(site, "INSERT INTO fan_stages (member_id, piece, stage, reached_at) SELECT %s, %s, g, now() "
              "FROM generate_series(1, %s) g", member_id(site, address), piece, n)


def seal(site, address):
    data = {"season": 3, "closed": "2026-07-01", "ends_at": "2026-07-01T00:00:00Z", "topics": 4, "votes": 91, "shelf": {"a": 1}}
    sql(site, "INSERT INTO fan_seals (member_id, kind, key, data) VALUES (%s, 'season', '2026-07-01T00:00:00Z', %s::jsonb)",
        member_id(site, address), json.dumps(data))


# ================= Apagado =================

def test_off_it_does_not_exist(store, pool, magos):
    store.ingest(XRPL, [vote("AAA1", ANA, "faust", "2026-08-01 10:00")], None)
    site = build(store, pool, "")
    ana = enter(site, ANA)
    assert site.get("/jury-room/me", headers=ana).json()["social"] is False
    for method, path, body in (("GET", PROFILE, None), ("POST", PROFILE, {"open": True}), ("POST", PROFILE, {"open": False}),
                               ("GET", MINE, None), ("POST", MINE, {"topic": "most-powerful"}), ("DELETE", f"{MINE}/{'2' * 12}", None),
                               ("GET", f"/jury-room/profiles/{'2' * 12}", None), ("GET", f"/jury-room/challenges/{'2' * 12}", None),
                               ("POST", f"/jury-room/challenges/{'2' * 12}/answer", {})):
        assert site.request(method, path, headers=ana, json=body).status_code == 404, path
    assert "profile" not in site.get(f"/identities?wallets={ANA}").json()["identities"][ANA]


def test_it_can_be_tried_with_one_wallet_first(site, store, pool):
    trial = build(store, pool, f"{ANA}, {EVA}")
    ana, leo = enter(trial, ANA), enter(trial, LEO)
    assert trial.get("/jury-room/me", headers=ana).json()["social"] is True
    assert trial.get("/jury-room/me", headers=leo).json()["social"] is False
    assert trial.get("/jury-room/me").json()["social"] is False
    assert trial.post(PROFILE, headers=leo, json={"open": True}).status_code == 404
    assert trial.post(MINE, headers=leo, json={"topic": "most-powerful"}).status_code == 404
    # Lo lee y lo contesta cualquiera con el enlace: así se prueba con un amigo.
    code = challenge(trial, ana)["code"]
    assert trial.get(f"/jury-room/challenges/{code}").status_code == 200
    assert trial.post(f"/jury-room/challenges/{code}/answer", headers=leo, json={}).json()["answer"]["together"] is False
    # Quitar a alguien de la lista apaga lo suyo, sin borrarlo.
    profile = open_profile(trial, ana)
    assert build(store, pool, EVA).get(f"/jury-room/profiles/{profile}").status_code == 404
    assert Social("no").enabled is False and Social("0").enabled is False


# ================= El perfil =================

def test_everything_starts_off_and_closing_forgets_it(site):
    ana = enter(site, ANA)
    before = site.get(PROFILE, headers=ana).json()
    assert before == {"available": True, "open": False, "code": None, "parts": dict.fromkeys(PARTS, False), "votes_hidden": False}
    assert error(site.post(PROFILE, headers=ana, json={"part": "jury", "on": True})) == (409, "profile_closed")
    code = open_profile(site, ana)
    assert len(code) == CODE_SIZE and set(code) <= set(LETTERS)
    page = site.get(f"/jury-room/profiles/{code}").json()
    assert page["nickname"] == nickname(site, ANA) and page["avatar"] == avatar_seed(ANA)
    assert [page[p] for p in PARTS] == [None] * 4 and page["mine"] is False
    assert site.get(f"/jury-room/profiles/{code}", headers=ana).json()["mine"] is True
    # Abrirlo otra vez no cambia nada. Cerrarlo y volver a abrirlo empieza de cero.
    assert open_profile(site, ana, "votes") == code
    assert site.post(PROFILE, headers=ana, json={"open": False}).json()["open"] is False
    assert error(site.get(f"/jury-room/profiles/{code}")) == (404, "not_found")
    again = open_profile(site, ana)
    assert again != code and not any(site.get(PROFILE, headers=ana).json()["parts"].values())


def test_each_part_shows_only_its_own(site):
    ana = enter(site, ANA)
    site.post("/jury-room/topics/most-powerful/comments", headers=ana, json={"body": "Faust never backs down", "backs": "faust"})
    post = sql(site, "SELECT id FROM forum_posts")[0]["id"]
    assert site.post(f"/jury-room/posts/{post}/reactions", headers=enter(site, LEO), json={"kind": "applause", "on": True}).status_code == 200
    seal(site, ANA)
    code = open_profile(site, ana)
    path = f"/jury-room/profiles/{code}"
    for part in PARTS:
        site.post(PROFILE, headers=ana, json={"part": part, "on": True})
        page = site.get(path).json()
        assert [p for p in PARTS if page[p] is not None] == [part]
        site.post(PROFILE, headers=ana, json={"part": part, "on": False})
    page = (open_profile(site, ana, *PARTS), site.get(path).json())[1]
    shown, = page["jury"]
    assert (shown["excerpt"], shown["support"], shown["backs"]["candidate"], shown["topic"]["topic"]) == (
        "Faust never backs down", 1, "faust", "most-powerful")
    # El sello no dice cuántos votos dio: ahí van sus Boosts.
    assert page["seasons"] == [{"season": 3, "closed": "2026-07-01", "topics": 4}]
    # De sus votos, el propio. Del Boost a Merlin, nada.
    assert page["votes"]["total"] == 1 and [v["candidate"] for v in page["votes"]["rows"]] == ["faust"]
    assert "merlin" not in site.get(path).text


def test_no_answer_carries_the_wallet_or_the_age(site):
    ana, leo = enter(site, ANA), enter(site, LEO)
    profile, reto = open_profile(site, ana, *PARTS), challenge(site, ana)["code"]
    site.post(f"/jury-room/challenges/{reto}/answer", headers=leo, json={})
    for path, auth in ((f"/jury-room/profiles/{profile}", {}), (f"/jury-room/profiles/{profile}", leo),
                       (f"/jury-room/challenges/{reto}", {}), (f"/jury-room/challenges/{reto}", leo), (MINE, ana)):
        text = site.get(path, headers=auth).text
        assert ANA not in text and LEO not in text and "adult" not in text and "AAA" not in text, path
    # El equipo sí ve de quién es, para atender un aviso.
    assert site.get(f"/jury-room/profiles/{profile}", headers=enter(site, ADMIN)).json()["wallet"] == ANA


def test_the_shelf_depends_on_who_looks(site):
    from voteranking_indexer.missions import RULES
    pieces = [p["id"] for p in RULES["pieces"]][:3]
    ana, leo = enter(site, ANA), enter(site, LEO)
    stage(site, ANA, pieces[0], 2)
    stage(site, ANA, pieces[1], 3)
    stage(site, LEO, pieces[0], 3)
    stage(site, LEO, pieces[1], 2)
    stage(site, LEO, pieces[2], 1)
    path = f"/jury-room/profiles/{open_profile(site, ana, 'shelf')}"

    def seen(auth):
        return {p["piece"]: p["stage"] for p in site.get(path, headers=auth).json()["shelf"]}

    assert seen({}) == {pieces[0]: None, pieces[1]: None}
    # Leo llegó más lejos en la primera y no tanto en la segunda, que sale en sombra sin decir cuánto.
    assert seen(leo) == {pieces[0]: 2, pieces[1]: None}
    assert seen(ana) == {pieces[0]: 2, pieces[1]: 3}


def test_the_name_links_to_an_open_profile(site):
    ana = enter(site, ANA)
    read = lambda: site.get(f"/identities?wallets={ANA}").json()["identities"][ANA].get("profile")  # noqa: E731
    assert read() is None
    code = open_profile(site, ana)
    assert read() == code
    site.post(PROFILE, headers=ana, json={"open": False})
    assert read() is None


def test_the_age_is_not_in_the_profile_nor_in_a_challenge(site):
    """El rango de edad va con la wallet y solo lo ve su dueño (docs/CUENTA.md, sección 6)."""
    ana, leo = enter(site, ANA), enter(site, LEO)
    code, asked = open_profile(site, ana, *PARTS), challenge(site, ana)["code"]
    assert site.get("/jury-room/me", headers=ana).json()["member"]["age"] == "adult"
    for path in (f"/jury-room/profiles/{code}", f"/jury-room/challenges/{asked}", f"/identities?wallets={ANA}"):
        for who in ({}, leo):
            answer = site.get(path, headers=who)
            assert answer.status_code == 200, path
            assert not any(word in answer.text for word in ('"age', "adult", "teen")), path


# ================= El voto oculto manda =================

def test_hidden_votes_leave_only_the_jury_room(site):
    ana = enter(site, ANA)
    seal(site, ANA)
    code = open_profile(site, ana, *PARTS)
    hide(site, ana)
    page = site.get(f"/jury-room/profiles/{code}").json()
    assert page["jury"] == [] and [page[p] for p in ("seasons", "shelf", "votes")] == [None] * 3
    assert "faust" not in json.dumps(page)
    for part in ("seasons", "shelf", "votes"):
        assert error(site.post(PROFILE, headers=ana, json={"part": part, "on": True})) == (409, "votes_hidden")
    # Mostrarlos de nuevo no prende nada solo.
    hide(site, ana, False)
    assert site.get(PROFILE, headers=ana).json()["parts"] == {"jury": True, "seasons": False, "shelf": False, "votes": False}
    # Y si en la base quedara una parte prendida, la lectura tampoco la enseña.
    hide(site, ana)
    sql(site, "UPDATE fan_profiles SET seasons = true, shelf = true, votes = true")
    page = site.get(f"/jury-room/profiles/{code}", headers=ana).json()
    assert [page[p] for p in ("seasons", "shelf", "votes")] == [None] * 3


def test_the_page_does_not_say_why_a_part_is_missing(site):
    """Quien oculta sus votos y quien solo apagó esas partes se ven iguales."""
    ana, eva = enter(site, ANA), enter(site, EVA)
    a, e = open_profile(site, ana, "jury"), open_profile(site, eva, "jury")
    hide(site, ana)
    pages = [site.get(f"/jury-room/profiles/{c}").json() for c in (a, e)]
    for page in pages:
        for key in ("code", "nickname", "avatar"):
            page.pop(key)
    assert pages[0] == pages[1]


def test_a_hidden_vote_never_goes_into_a_challenge_without_a_yes(site):
    ana, leo = enter(site, ANA), enter(site, LEO)
    before = challenge(site, ana)["code"]
    theirs = challenge(site, leo)["code"]
    site.post(f"/jury-room/challenges/{theirs}/answer", headers=ana, json={})
    assert len(site.get(MINE, headers=leo).json()["challenges"][0]["answers"]) == 1
    hide(site, ana)
    # Lo que ya estaba fuera se borra: su reto y lo que le contestó a Leo.
    assert site.get(f"/jury-room/challenges/{before}").status_code == 404
    assert site.get(MINE, headers=leo).json()["challenges"][0]["answers"] == []
    assert error(site.post(MINE, headers=ana, json={"topic": "most-powerful"})) == (409, "votes_hidden")
    assert error(site.post(f"/jury-room/challenges/{theirs}/answer", headers=ana, json={})) == (409, "votes_hidden")
    assert sql(site, "SELECT 1 FROM fan_challenges WHERE member_id = %s", member_id(site, ANA)) == []
    # Con su sí, después del aviso, puede.
    code = challenge(site, ana, show_anyway=True)["code"]
    assert site.get(f"/jury-room/challenges/{code}").json()["candidate"] == "faust"
    assert site.post(f"/jury-room/challenges/{theirs}/answer", headers=ana, json={"show_anyway": True}).status_code == 200
    assert site.get(MINE, headers=leo).json()["challenges"][0]["answers"][0]["candidate"] == "faust"
    # Un reto sin ese sí no se lee con los votos ocultos, aunque se hubiera quedado en la base.
    sql(site, "UPDATE fan_challenges SET shown_anyway = false")
    sql(site, "UPDATE fan_challenge_answers SET shown_anyway = false")
    assert site.get(f"/jury-room/challenges/{code}").status_code == 404
    assert site.get(MINE, headers=ana).json()["challenges"] == []
    assert site.get(MINE, headers=leo).json()["challenges"][0]["answers"] == []


# ================= Los retos =================

def test_a_challenge_from_start_to_finish(site):
    ana, leo, eva = enter(site, ANA), enter(site, LEO), enter(site, EVA)
    made = challenge(site, ana)
    # Es su voto propio, no el Boost más nuevo a otro candidato.
    assert (made["topic"], made["candidate"]) == ("most-powerful", "faust")
    assert challenge(site, ana)["code"] == made["code"]
    path = f"/jury-room/challenges/{made['code']}"
    seen = site.get(path).json()
    assert seen["nickname"] == nickname(site, ANA) and seen["answer"] is None and seen["mine"] is False
    assert site.get(path, headers=ana).json()["mine"] is True
    assert site.post(f"{path}/answer", json={}).status_code == 401
    assert error(site.post(f"{path}/answer", headers=ana, json={})) == (409, "own_challenge")
    assert site.post(f"{path}/answer", headers=leo, json={}).json()["answer"] == {
        "candidate": "merlin", "name": seen["name"].replace("Faust", "Merlin"), "together": False}
    assert site.post(f"{path}/answer", headers=eva, json={}).json()["answer"]["together"] is True
    got = site.get(MINE, headers=ana).json()
    answers = got["challenges"][0]["answers"]
    assert {(a["nickname"], a["together"]) for a in answers} == {(nickname(site, LEO), False), (nickname(site, EVA), True)}
    assert got["answers_at"] == answers[0]["at"]
    # Nadie más sabe cuántos contestaron ni quiénes: ni sin sesión ni otro que contestó.
    for auth in ({}, eva):
        text = site.get(path, headers=auth).text
        assert nickname(site, LEO) not in text and "answers" not in text
    # Contestar otra vez no hace dos. Quitarla la quita.
    site.post(f"{path}/answer", headers=leo, json={})
    assert len(site.get(MINE, headers=ana).json()["challenges"][0]["answers"]) == 2
    site.delete(f"{path}/answer", headers=leo)
    assert [a["nickname"] for a in site.get(MINE, headers=ana).json()["challenges"][0]["answers"]] == [nickname(site, EVA)]
    # Solo su dueño lo cancela.
    site.delete(f"{MINE}/{made['code']}", headers=leo)
    assert site.get(path).status_code == 200
    site.delete(f"{MINE}/{made['code']}", headers=ana)
    assert site.get(path).status_code == 404 and sql(site, "SELECT 1 FROM fan_challenge_answers") == []


def test_the_server_reads_the_vote_and_never_takes_your_word(site):
    dora = enter(site, "rFanDoraXXXXXXXXXXXXXXXXXXXXXX")
    code = challenge(site, enter(site, ANA))["code"]
    assert error(site.post(MINE, headers=dora, json={"topic": "most-powerful"})) == (409, "no_vote")
    assert error(site.post(f"/jury-room/challenges/{code}/answer", headers=dora, json={"candidate": "faust"})) == (409, "no_vote")
    assert error(site.post(MINE, headers=dora, json={"topic": "nope"})) == (409, "no_vote")


def test_thirty_days_and_a_daily_limit(site):
    forum = site.forum
    ana = forum.session(enter(site, ANA)["Authorization"][7:])
    now = datetime.now(timezone.utc)
    from voteranking_indexer.challenges import Challenges
    from voteranking_indexer.profiles import Profiles
    retos = Challenges(Profiles(forum, Social("1")), ChallengeRules(per_day=1))
    code = retos.create(ana, "most-powerful", now=now)["code"]
    site.post(f"/jury-room/challenges/{code}/answer", headers=enter(site, LEO), json={})
    almost, over = now + timedelta(days=30, seconds=-1), now + timedelta(days=30)
    assert retos.read(code, now=almost)["code"] == code
    from voteranking_indexer.forum import ForumError
    with pytest.raises(ForumError) as gone:
        retos.read(code, now=over)
    assert gone.value.status == 404 and retos.mine(ana, now=over)["challenges"] == []
    housekeeping.sweep(forum.pool, almost)
    assert len(sql(site, "SELECT 1 FROM fan_challenge_answers")) == 1
    housekeeping.sweep(forum.pool, over)
    assert sql(site, "SELECT 1 FROM fan_challenges") == [] and sql(site, "SELECT 1 FROM fan_challenge_answers") == []
    # El tope cuenta los nuevos; pedir el mismo no gasta.
    retos.create(ana, "most-powerful", now=now)
    retos.create(ana, "most-powerful", now=now)
    sql(site, "UPDATE fan_challenges SET candidate_id = (SELECT rc.id FROM topic_candidates rc JOIN nodes n ON n.id = rc.node_id "
              "WHERE n.slug = 'merlin' LIMIT 1)")
    with pytest.raises(ForumError) as full:
        retos.create(ana, "most-powerful", now=now)
    assert full.value.code == "rate_limited"


# ================= Quién no puede =================

@pytest.mark.new_accounts
def test_from_13_to_17_there_is_no_profile_and_no_challenge(site):
    ana, leo = enter(site, ANA), enter(site, LEO)
    assert error(site.post(PROFILE, headers=ana, json={"open": True})) == (403, "age_required")
    sql(site, "UPDATE forum_members SET age_range = 'adult', age_set_at = now() - interval '40 days'")
    code, reto = open_profile(site, ana, *PARTS), challenge(site, ana)["code"]
    site.post(f"/jury-room/challenges/{challenge(site, leo)['code']}/answer", headers=ana, json={})
    # Corrige su edad: lo que había se borra, y la respuesta es la de siempre.
    assert site.post("/jury-room/account/age", headers=ana, json={"years": 15}).status_code == 200
    assert site.get(f"/jury-room/profiles/{code}").status_code == 404 and site.get(f"/jury-room/challenges/{reto}").status_code == 404
    assert site.get(MINE, headers=leo).json()["challenges"][0]["answers"] == []
    for table in ("fan_profiles", "fan_challenges", "fan_challenge_answers"):
        assert sql(site, f"SELECT 1 FROM {table} WHERE member_id = %s", member_id(site, ANA)) == []
    assert site.get(PROFILE, headers=ana).json()["available"] is False
    assert site.get(MINE, headers=ana).json()["available"] is False
    theirs = site.get(MINE, headers=leo).json()["challenges"][0]["code"]
    for path, body in ((PROFILE, {"open": True}), (MINE, {"topic": "most-powerful"}), (f"/jury-room/challenges/{theirs}/answer", {})):
        assert error(site.post(path, headers=ana, json=body)) == (403, "social_age")
    # Puede abrir el enlace de otro y votar como siempre.
    assert site.get(f"/jury-room/challenges/{theirs}", headers=ana).status_code == 200


def test_a_banned_wallet_disappears_and_cannot_challenge(site):
    ana, leo = enter(site, ANA), enter(site, LEO)
    code, reto = open_profile(site, ana, *PARTS), challenge(site, ana)["code"]
    theirs = challenge(site, leo)["code"]
    site.post(f"/jury-room/challenges/{theirs}/answer", headers=ana, json={})
    sql(site, "INSERT INTO wallet_sanctions (chain, address, warned_at, banned_at) VALUES (%s, %s, now(), now())", XRPL, ANA)
    nobody = site.get(f"/jury-room/profiles/{'2' * 12}")
    gone = site.get(f"/jury-room/profiles/{code}")
    assert (gone.status_code, gone.text) == (nobody.status_code, nobody.text)
    assert site.get(f"/jury-room/challenges/{reto}").status_code == 404
    assert site.get(MINE, headers=leo).json()["challenges"][0]["answers"] == []
    assert "profile" not in site.get(f"/identities?wallets={ANA}").json()["identities"][ANA]
    assert error(site.post(MINE, headers=ana, json={"topic": "most-powerful"})) == (403, "banned")
    assert error(site.post(f"/jury-room/challenges/{theirs}/answer", headers=ana, json={})) == (403, "banned")
    # Cerrar lo suyo sí puede.
    assert site.post(PROFILE, headers=ana, json={"open": False}).json()["open"] is False


def test_deleting_the_account_takes_everything(site):
    ana, leo = enter(site, ANA), enter(site, LEO)
    code, reto = open_profile(site, ana, *PARTS), challenge(site, ana)["code"]
    site.post(f"/jury-room/challenges/{challenge(site, leo)['code']}/answer", headers=ana, json={})
    site.post(f"/jury-room/challenges/{reto}/answer", headers=leo, json={})
    assert site.delete("/jury-room/account", headers=ana).status_code == 200
    assert site.get(f"/jury-room/profiles/{code}").status_code == 404 and site.get(f"/jury-room/challenges/{reto}").status_code == 404
    left = sql(site, "SELECT (SELECT count(*) FROM fan_profiles) AS p, (SELECT count(*) FROM fan_challenges) AS c, "
                     "(SELECT count(*) FROM fan_challenge_answers) AS a")[0]
    assert (left["p"], left["c"], left["a"]) == (0, 1, 0)  # queda el reto de Leo, sin la respuesta de Ana


def test_messages_that_nobody_can_read_do_not_come_back_through_the_profile(site):
    ana = enter(site, ANA)
    for body in ("One for the ages", "Two of a kind", "Three is a crowd", "Four on the floor"):
        site.post("/jury-room/topics/most-powerful/comments", headers=ana, json={"body": body})
    ids = [r["id"] for r in sql(site, "SELECT id FROM forum_posts ORDER BY id")]
    for post, column in zip(ids, ("hidden_at", "pending_at", "folded_at")):
        sql(site, f"UPDATE forum_posts SET {column} = now() WHERE id = %s", post)
    path = f"/jury-room/profiles/{open_profile(site, ana, 'jury')}"
    assert [p["excerpt"] for p in site.get(path).json()["jury"]] == ["Four on the floor"]


def test_codes_and_the_avatar_number():
    assert len({new_code() for _ in range(2000)}) == 2000
    # El mismo número que calcula frontend/lib/avatar.ts; lib/avatar.test.ts prueba el otro lado.
    assert avatar_seed("rSinCuenta") == 605595514
