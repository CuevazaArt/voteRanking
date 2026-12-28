"""Clean Count (clean_cases.py, clean_signals.py, migración 0070; docs/CLEAN_COUNT.md).

Las nueve decisiones del fundador del 27 de diciembre de 2026: una sola invitación
privada hasta el cierre de la temporada; un voto por tema para el grupo que se
detiene; expulsión y caso público para el que reincide, sin direcciones; señal
privada de los fans, su respuesta y su sello.
"""

from __future__ import annotations

import json
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import engine
from voteranking_indexer.api import create_app
from voteranking_indexer.clean_cases import CleanCases
from voteranking_indexer.clean_signals import CleanSignals
from voteranking_indexer.config import Settings, parse_group
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.sanciones import Sanctions

from conftest import load, ts, verdicts, vote
from test_foro import ADMIN, MOD, at, enter
from test_sanciones import FARM, FARMER, FAUCET, REAL, FakeAccountTx

NOW = at("2026-12-20 12:00")
CLOSE = at("2027-03-01 00:00")
LATE = "rGranjaTardiaXXXXXXXXXXXXXXXX"


@pytest.fixture
def temas(pool):
    """Dos temas con las temporadas del sitio: la 1 cierra el 1 de marzo de 2027."""
    seasons = [{"number": 1, "starts_at": "2026-12-01T00:00:00Z", "ends_at": "2027-03-01T00:00:00Z"},
               {"number": 2, "starts_at": "2027-03-01T00:00:00Z", "ends_at": "2027-06-01T00:00:00Z"}]
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": "food"}] + [
                {"kind": "candidate", "slug": s, "name": s.title()} for s in ("coffee", "tea", "mate", "flan", "churros")],
            "topics": [
                {"galaxy": "food", "slug": "hot-drink", "title": "Best hot drink?", "status": "consolidated",
                 "joined_at": "2026-11-01T00:00:00Z", "seasons": seasons, "candidates": ["coffee", "tea", "mate"]},
                {"galaxy": "food", "slug": "dessert", "title": "Best dessert?", "status": "consolidated",
                 "joined_at": "2026-11-01T00:00:00Z", "seasons": seasons, "candidates": ["flan", "churros"]}],
        })


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), common_funders=(FAUCET,))


@pytest.fixture
def chain():
    return FakeAccountTx({**{w: FARMER for w in FARM}, **{w: FAUCET for w in REAL}})


@pytest.fixture
def cases(pool, forum):
    return CleanCases(pool, forum.chain, enabled=True)


@pytest.fixture
def sanctions(pool, forum, store, chain, cases):
    return Sanctions(pool, forum, rebuild=store.rebuild, fetch_account_tx=chain, common_funders=(FAUCET,),
                     min_cluster=3, cases=cases)


@pytest.fixture
def signals(pool, forum, cases):
    return CleanSignals(pool, forum, cases)


@pytest.fixture
def team(forum):
    admin = enter(forum, ADMIN, NOW)
    forum.set_role(admin, MOD, "moderator", "equipo")
    return admin, enter(forum, MOD, NOW)


def cup(tx, wallet, candidate, when, amount=1, topic="hot-drink", **kw):
    return vote(tx, wallet, candidate, when, amount, topic=topic, **kw)


def farm_votes():
    """La granja: cuatro wallets, dos temas y un Boost. Los fans reales, un voto cada uno."""
    out = [cup(f"G{i}", w, "coffee", ts("2026-12-10 10:00") + i) for i, w in enumerate(FARM)]
    out += [cup(f"H{i}", w, "flan", ts("2026-12-10 11:00") + i, topic="dessert") for i, w in enumerate(FARM[:3])]
    out += [cup("B0", FARM[0], "coffee", "2026-12-10 12:00", 1000)]
    out += [cup(f"R{i}", w, "tea", ts("2026-12-11 10:00") + i) for i, w in enumerate(REAL)]
    return out


@pytest.fixture
def farm(store, temas, sanctions, team):
    """La granja ya votó, se leyó su origen y recibió la invitación."""
    store.ingest("xrpl-testnet", farm_votes(), None, read_at=NOW)
    sanctions.refresh_funders(team[1])
    sanctions.warn(team[1], FARM, "Vote as one person", case=FARMER, now=NOW)
    return sanctions.overview(team[0], NOW)["clean_count"]["cases"][0]["id"]


def results(store, topic="hot-drink") -> dict:
    return {r["candidate"]: r["votes"] for r in store.ranking(topic, season=1) if r["votes"]}


def fails(run, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        run(*args, **kwargs)
    return exc.value.code


def make_teen(pool, *addresses):
    with pool.connection() as conn:
        conn.execute("INSERT INTO forum_members (chain, address, created_at, last_seen_at) "
                     "SELECT 'xrpl-testnet', a, %s, %s FROM unnest(%s::text[]) a ON CONFLICT DO NOTHING",
                     (NOW, NOW, list(addresses)))
        conn.execute("UPDATE forum_members SET age_range = 'teen', age_set_at = %s WHERE address = ANY(%s)",
                     (NOW, list(addresses)))


# ================= La invitación =================

def test_one_private_invitation_until_the_season_closes(store, farm, sanctions, team, forum):
    admin, mod = team
    mine = sanctions.mine(FARM[0], NOW)
    assert mine == {"status": "warned", "since": "2026-12-20T12:00:00Z", "reason": "Vote as one person",
                    "until": "2027-03-01T00:00:00Z", "wallets": 4, "one_vote": False}
    # Los votos siguen contando y nadie más se entera: ni el registro público.
    assert results(store) == {"coffee": 4, "tea": 3}
    assert sanctions.status_of(FARM[0]) is None
    assert forum.log() == [e for e in forum.log() if e["action"] == "set_role"]
    assert [e["action"] for e in forum.log(viewer=mod)][0] == "warn_wallets"
    # No se repite ni se alarga dentro de la temporada.
    assert sanctions.warn(mod, FARM, "again", now=NOW + timedelta(days=20)) == {"warned": 0, "already": 4}
    assert sanctions.mine(FARM[0], NOW + timedelta(days=21))["since"] == "2026-12-20T12:00:00Z"


def test_next_season_starts_clean(farm, sanctions, team):
    admin, mod = team
    after = CLOSE + timedelta(days=1)
    assert sanctions.mine(FARM[0], after) is None
    assert sanctions.overview(admin, after)["clean_count"]["cases"] == []
    # La invitación vencida ya no sirve para expulsar, ni se puede decidir sobre ese caso.
    assert fails(sanctions.ban, admin, FARM, "farm", now=after) == "not_warned"
    assert fails(sanctions.decide, admin, farm, "one_vote", "stopped", now=after) == "season_over"
    # Y puede recibir una nueva, con la fecha de su temporada.
    assert sanctions.warn(mod, FARM, "a new season", now=after)["warned"] == 4
    assert sanctions.mine(FARM[0], after)["until"] == "2027-06-01T00:00:00Z"


def test_switched_off_nothing_changes(pool, store, temas, forum, chain, team):
    admin, mod = team
    off = Sanctions(pool, forum, rebuild=store.rebuild, fetch_account_tx=chain, common_funders=(FAUCET,))
    store.ingest("xrpl-testnet", farm_votes(), None, read_at=NOW)
    off.refresh_funders(mod)
    off.warn(mod, FARM, "Vote as one person", now=NOW)
    later = CLOSE + timedelta(days=400)
    assert off.mine(FARM[0], later) == {"status": "warned", "since": "2026-12-20T12:00:00Z", "reason": "Vote as one person"}
    assert off.overview(admin)["clean_count"] == {"enabled": False}
    assert off.cases.board() == {"enabled": False}
    assert fails(off.cases.case, 1) == "not_found"
    assert fails(off.decide, admin, 1, "ban", "farm") == "not_found"
    assert off.ban(admin, FARM, "farm", now=later)["banned"] == 4
    signals = CleanSignals(pool, forum, off.cases)
    assert signals.standing(admin, None) == {"enabled": False}
    assert fails(signals.send, admin, "hot-drink", "burst") == "not_found"
    assert signals.overview(mod) == {"enabled": False, "topics": []}
    with pool.connection() as conn:
        for table in ("clean_cases", "clean_case_wallets", "clean_case_votes", "clean_signals"):
            assert conn.execute(f"SELECT count(*) AS n FROM {table}").fetchone()["n"] == 0
    # El registro público de las expulsiones sigue como estaba.
    assert forum.log()[0]["details"]["addresses"] == sorted(FARM)


# ================= Un voto por tema =================

def test_a_group_that_stops_keeps_one_vote_per_topic(store, farm, sanctions, team, pool, forum):
    admin, mod = team
    assert fails(sanctions.decide, mod, farm, "one_vote", "stopped", now=NOW) == "forbidden"
    sanctions.decide(admin, farm, "one_vote", "They stopped", now=NOW)
    # De ocho votos quedan dos: el primero de cada tema.
    assert results(store) == {"coffee": 1, "tea": 3} and results(store, "dessert") == {"flan": 1}
    v = verdicts(pool)
    assert v["G0"] == (True, None, "free") and v["H0"] == (True, None, "free")
    assert {v[t][1] for t in ("G1", "G2", "G3", "H1", "H2", "B0")} == {engine.GROUP_ONE_VOTE}
    # Nada público, y cada wallet lo lee.
    assert [e for e in forum.log() if e["action"] != "set_role"] == []
    assert sanctions.cases.board(NOW)["cases"] == [] and sanctions.cases.board(NOW)["removed"] == 0
    assert sanctions.mine(FARM[1], NOW)["one_vote"] is True
    # Lo que voten después tampoco suma, y el conteo es el mismo al reconstruir.
    store.ingest("xrpl-testnet", [cup("N1", FARM[2], "tea", "2026-12-22 10:00")], None, read_at=NOW + timedelta(days=3))
    before = (results(store), verdicts(pool))
    assert verdicts(pool)["N1"][1] == engine.GROUP_ONE_VOTE
    store.rebuild()
    assert (results(store), verdicts(pool)) == before
    assert fails(sanctions.decide, admin, farm, "one_vote", "stopped", now=NOW) == "case_done"


def test_the_kept_vote_can_still_move_and_next_season_everyone_votes(store, farm, sanctions, team, pool):
    sanctions.decide(team[0], farm, "one_vote", "They stopped", now=NOW)
    store.ingest("xrpl-testnet", [cup("M1", FARM[0], "tea", "2026-12-22 10:00", move=True)], None)
    assert results(store) == {"tea": 4}
    store.ingest("xrpl-testnet", [cup(f"S{i}", w, "mate", ts("2027-03-02 10:00") + i) for i, w in enumerate(FARM)], None)
    assert {r["candidate"]: r["votes"] for r in store.ranking("hot-drink", season=2) if r["votes"]} == {"mate": 4}


def test_a_mistake_gives_every_vote_back(store, farm, sanctions, team, pool):
    before = (results(store), results(store, "dessert"), verdicts(pool))
    sanctions.decide(team[0], farm, "one_vote", "They stopped", now=NOW)
    assert results(store) != before[0]
    sanctions.decide(team[0], farm, "mistake", "They're a family", now=NOW)
    assert (results(store), results(store, "dessert"), verdicts(pool)) == before
    assert sanctions.mine(FARM[0], NOW) is None
    assert sanctions.overview(team[0], NOW)["clean_count"]["cases"] == []


def test_the_six_votes_of_today_stay_the_same(store, temas, pool, sanctions):
    """Una sola wallet con un voto en cada tema: la regla nueva no la toca."""
    store.ingest("xrpl-testnet", [cup("A", REAL[0], "tea", "2026-12-15 10:00"),
                                  cup("B", REAL[0], "flan", "2026-12-15 10:01", topic="dessert")], None)
    store.rebuild()
    assert all(v[0] for v in verdicts(pool).values())


# ================= La expulsión y el caso público =================

def test_repeating_means_a_ban_and_then_a_public_case_by_hand(store, farm, sanctions, team, pool, forum, chain):
    admin, mod = team
    view = lambda: sanctions.overview(admin, NOW + timedelta(days=3))["clean_count"]["cases"][0]  # noqa: E731
    assert (view()["again"], view()["counted"], view()["boosts"], view()["boost_drops"]) == (0, 7, 1, 1000)
    # Reinciden, y llega una wallet nueva de la misma cuenta.
    chain.funders[LATE] = FARMER
    store.ingest("xrpl-testnet", [cup("X1", FARM[3], "flan", "2026-12-21 10:00", topic="dessert"),
                                  cup("X2", LATE, "coffee", "2026-12-21 10:05")], None, read_at=NOW + timedelta(days=2))
    sanctions.refresh_funders(mod)
    assert view()["newcomers"] == [LATE] and view()["again"] == 2
    # Expulsar y publicar son dos actos del admin.
    assert fails(sanctions.decide, admin, farm, "publish", trick="crowd", now=NOW) == "not_banned"
    assert fails(sanctions.decide, mod, farm, "ban", "again", now=NOW) == "forbidden"
    when = NOW + timedelta(days=3)
    assert sanctions.decide(admin, farm, "ban", "They voted again", now=when)["banned"] == 5
    assert results(store) == {"tea": 3} and results(store, "dessert") == {}
    assert sanctions.cases.board(when)["cases"] == [] and fails(sanctions.cases.case, farm, when) == "not_found"
    assert fails(sanctions.decide, mod, farm, "publish", trick="crowd", now=when) == "forbidden"
    assert fails(sanctions.decide, admin, farm, "publish", trick="nose", now=when) == "bad_trick"
    sanctions.decide(admin, farm, "publish", trick="crowd", now=when)

    board = sanctions.cases.board(when)
    assert (board["counted"], board["removed"], board["given_back"]) == (3, 9, 0)
    page = sanctions.cases.case(farm, when)
    assert page["wallets"] == 5 and page["votes"] == 9 and page["trick"] == "crowd"
    # Nombra tema y candidato, con la suma del grupo. El Boost no está: no movía el orden.
    assert page["topics"] == [
        {"topic": "hot-drink", "title": "Best hot drink?", "votes": 5, "candidates": [{"candidate": "coffee", "name": "Coffee", "votes": 5}]},
        {"topic": "dessert", "title": "Best dessert?", "votes": 4, "candidates": [{"candidate": "flan", "name": "Flan", "votes": 4}]}]
    # Ninguna dirección, ni una pista de que falte algo: ni en la página, ni en el tablero, ni en el registro.
    assert set(page) == {"id", "trick", "wallets", "votes", "topics", "invited_at", "closed_at", "comes_down_at", "corrections"}
    told = json.dumps([page, board, forum.log()])
    assert not [w for w in [*FARM, LATE, FARMER] if w in told]
    bans = [e for e in forum.log() if e["action"] == "ban_wallets"]
    assert bans[0]["details"] == {"wallets": 5} and bans[0]["reason"] == ""
    assert forum.log()[0]["action"] == "publish_case" and forum.log()[0]["details"] == {"case_id": farm}
    # Se quita sola al cerrar la temporada.
    assert fails(sanctions.cases.case, farm, CLOSE) == "not_found" and sanctions.cases.board(CLOSE)["cases"] == []


def test_a_vote_that_waited_for_its_account_is_not_a_repeat(farm, sanctions, team, pool):
    """Se firmó antes de la invitación y empezó a contar después (docs/DATOS_EN_RED.md, 4.1): no reincidió."""
    with pool.connection() as conn:
        conn.execute("UPDATE votes SET cast_at = %s WHERE wallet_id IN (SELECT id FROM wallets WHERE address = %s)",
                     (NOW + timedelta(days=1), FARM[3]))
    assert sanctions.overview(team[0], NOW + timedelta(days=2))["clean_count"]["cases"][0]["again"] == 0


def test_only_banned_wallets_are_counted_in_public(store, farm, sanctions, team):
    admin, _ = team
    # Se expulsó solo a dos: las otras dos siguen advertidas, y en público no existen.
    sanctions.ban(admin, FARM[:2], "again", now=NOW)
    sanctions.decide(admin, farm, "publish", trick="crowd", now=NOW)
    assert sanctions.cases.case(farm, NOW)["wallets"] == 2 and sanctions.cases.board(NOW)["cases"][0]["wallets"] == 2


def test_every_wallet_of_a_case_is_treated_the_same(store, farm, sanctions, team, pool):
    """La edad de una cuenta no cambia nada de un caso, y el equipo tampoco lee cuántas son."""
    admin, _ = team
    before = sanctions.overview(admin, NOW)["clean_count"]
    make_teen(pool, FARM[1])
    assert sanctions.overview(admin, NOW)["clean_count"] == before and "not_shown" not in before["cases"][0]
    sanctions.decide(admin, farm, "ban", "again", now=NOW)
    sanctions.decide(admin, farm, "publish", trick="choir", now=NOW)
    page = sanctions.cases.case(farm, NOW)
    assert page["wallets"] == 4 and FARM[1] not in json.dumps(page)
    assert {sanctions.mine(w, NOW)["status"] for w in FARM} == {"banned"}


@pytest.fixture
def client(store, forum, sanctions):
    return TestClient(create_app(store, forum=forum, sanctions=sanctions))


def test_only_its_owner_reads_whether_a_vote_counted(client, store, farm, sanctions, team, pool, forum):
    """Decidido por el fundador el 28 de diciembre de 2026: lo lee solo su dueño."""
    admin, _ = team
    make_teen(pool, REAL[0])
    store.ingest("xrpl-testnet", [cup("T1", REAL[0], "tea", "2026-12-19 10:00", 1000),
                                  cup("U1", REAL[1], "tea", "2026-12-19 11:00", 1)], None, read_at=NOW)
    sanctions.decide(admin, farm, "one_vote", "They stopped", now=NOW)
    sanctions.ban(admin, [FARM[3]], "again", now=NOW)
    v = verdicts(pool)
    assert [v[t][1] for t in ("G0", "G1", "G3", "T1", "U1", "R0")] == [
        None, engine.GROUP_ONE_VOTE, engine.SANCTIONED, engine.BOOST_AGE, engine.UNDERPAID, None]
    # Cuente o no, y sea por lo que sea, desde fuera se lee lo mismo.
    for tx in ("G0", "G1", "G3", "T1", "U1", "R0"):
        assert client.get(f"/votes/xrpl-testnet/{tx}").json() == {"found": True, "private": True}
    assert client.get("/votes/xrpl-testnet/ZZ").json()["found"] is False
    for w in [*FARM, *REAL]:
        assert client.get(f"/wallets/{w}/votes").json()["sanction"] is None
        seen = client.get(f"/topics/hot-drink/wallet/{w}").json()
        assert (seen["hidden"], seen["votes"], seen["by_candidate"], seen["free_vote"]) == (True, 0, [], None)

    def as_(address):
        with pool.connection() as conn:
            return {"Authorization": f"Bearer {forum._open_session(conn, address, 'wallet', NOW)['token']}"}

    # Su dueño lee el suyo, exacto. El de otra wallet, no.
    own = lambda tx, who: client.get(f"/jury-room/account/payments/{tx}", headers=as_(who)).json()  # noqa: E731
    enter(forum, FARM[1]), enter(forum, REAL[1])
    assert (own("G1", FARM[1])["accepted"], own("G1", FARM[1])["reason"]) == (False, engine.GROUP_ONE_VOTE)
    assert (own("U1", REAL[1])["reason"], own("R1", REAL[1])["accepted"], own("R1", REAL[1])["candidate_votes"]) == (engine.UNDERPAID, True, 3)
    assert own("G0", REAL[1]) == own("G3", REAL[1]) == {"found": True, "private": True}
    assert own("ZZ", REAL[1]) == {"found": False}
    assert client.get("/jury-room/account/payments/G1").status_code == 401


def test_the_public_story_does_not_tell_which_payment_counted(client, store, farm, team):
    """El ledger dice la hora de cada pago: con la hora de cada cambio se sabría cuál contó."""
    day = lambda text: ts(f"{text} 00:00")  # noqa: E731
    story = client.get("/topics/hot-drink/history").json()["changes"]
    assert {c["tx_hash"] for c in story} == {None} and all(c["at"] % 86400 == 0 for c in story)
    assert len({(c["candidate"], c["at"]) for c in story}) == len(story)  # una fila por día
    # Cada día queda como terminó.
    assert [(c["at"], c["votes"]) for c in story if c["candidate"] == "coffee" and c["votes"]] == [(day("2026-12-10"), 4)]
    assert [(c["at"], c["votes"]) for c in story if c["candidate"] == "tea" and c["votes"]] == [(day("2026-12-11"), 3)]
    pulse = client.get("/timeline").json()
    assert {v["wallet"] for v in pulse} == {None} and {v["close_time"] for v in pulse} == {day("2026-12-10"), day("2026-12-11")}
    # Lo último que se dice es el último pago, haya contado o no: eso ya es público en el ledger.
    store.ingest("xrpl-testnet", [cup("U2", REAL[1], "tea", "2026-12-19 11:00", 1)], None, read_at=NOW)
    assert not store.vote_verdict("U2")["accepted"]
    assert [t["last_vote"] for t in store.trends(days=3650)["topics"] if t["topic"] == "hot-drink"] == [ts("2026-12-19 11:00")]
    # Apagado, todo como siempre.
    store.only_owner = False
    assert store.vote_verdict("G0")["accepted"] and client.get("/votes/xrpl-testnet/G0").json()["accepted"] is True
    assert {c["tx_hash"] for c in store.history("hot-drink")["changes"]} > {"G0", "R0"}
    assert FARM[0] in {v["wallet"] for v in store.timeline()}


def test_the_public_mark_is_only_for_the_team(store, farm, sanctions, team, forum):
    admin, _ = team
    fan = enter(forum, FARM[0], NOW)
    forum.comment(fan, "hot-drink", "Coffee, always", now=NOW)
    sanctions.decide(admin, farm, "ban", "again", now=NOW)
    mark = lambda viewer: [c["author_sanctioned"] for c in forum.comments("hot-drink", viewer)["comments"]]  # noqa: E731
    assert mark(None) == [False] and mark(enter(forum, REAL[1], NOW)) == [False] and mark(admin) == [True]
    forum.veil_banned = False  # apagado, como siempre
    assert mark(None) == [True]


def test_errors_are_corrected_in_plain_sight(store, farm, sanctions, team, pool):
    admin, _ = team
    before = results(store)
    sanctions.decide(admin, farm, "ban", "again", now=NOW)
    sanctions.decide(admin, farm, "publish", trick="crowd", now=NOW)
    six = NOW + timedelta(days=6)
    # Con su origen en la lista negra, quitar una sola no le devolvería los votos: se avisa.
    assert fails(sanctions.lift, admin, [FARM[3]], "a cousin", six) == "funder_listed"
    sanctions.unlist(admin, FARMER, "a cousin", six)
    sanctions.lift(admin, [FARM[3]], "a cousin", six)
    page = sanctions.cases.case(farm, six)
    assert page["wallets"] == 3 and page["votes"] == 6
    assert page["corrections"] == [{"id": farm, "at": "2026-12-26T12:00:00Z", "wallets": 1, "votes": 1, "days": 6}]
    # Era todo un error: la página queda solo con la corrección.
    sanctions.decide(admin, farm, "mistake", "They're a family", now=six)
    page = sanctions.cases.case(farm, six)
    assert (page["wallets"], page["topics"]) == (0, [])
    assert sum(k["votes"] for k in page["corrections"]) == 7
    board = sanctions.cases.board(six)
    assert board["cases"] == [] and board["given_back"] == 7 and results(store) == before


def test_a_correction_stays_up_as_long_as_the_wallets_did(store, farm, sanctions, team):
    admin, _ = team
    shown, wrong = CLOSE - timedelta(days=10), CLOSE - timedelta(days=2)
    sanctions.decide(admin, farm, "ban", "again", now=shown)
    sanctions.decide(admin, farm, "publish", trick="cardboard", now=shown)
    sanctions.decide(admin, farm, "mistake", "They're a class", now=wrong)
    # Estuvo 8 días: la nota dura 8 más, aunque la temporada cierre antes.
    assert sanctions.cases.case(farm, wrong + timedelta(days=7))["corrections"][0]["wallets"] == 4
    assert fails(sanctions.cases.case, farm, wrong + timedelta(days=8, minutes=1)) == "not_found"


# ================= La señal de un fan =================

@pytest.fixture
def fan(store, temas, forum):
    """Una cuenta de hace diez días con un voto contado."""
    store.ingest("xrpl-testnet", [cup("F0", REAL[0], "tea", "2026-12-10 09:00")], None)
    enter(forum, REAL[0], NOW - timedelta(days=10))
    return enter(forum, REAL[0], NOW)


def test_a_signal_needs_seven_days_and_a_counted_vote_and_three_a_week(store, fan, forum, signals):
    newcomer = enter(forum, REAL[1], NOW)
    assert fails(signals.send, newcomer, "hot-drink", "burst", NOW) == "signal_new"
    assert fails(signals.send, newcomer, "hot-drink", "burst", NOW + timedelta(days=8)) == "signal_votes"
    assert fails(signals.send, None, "hot-drink", "burst", NOW) == "login_required"
    assert fails(signals.send, fan, "hot-drink", "rFanB is a cheat", NOW) == "bad_reason"
    assert fails(signals.send, fan, "nope", "burst", NOW) == "not_found"
    assert signals.send(fan, "hot-drink", "burst", NOW) == {"sent": True, "left": 2}
    assert fails(signals.send, fan, "hot-drink", "asked", NOW) == "signal_open"
    signals.send(fan, "dessert", "asked", NOW)
    before = results(store)
    store.rebuild()
    assert results(store) == before  # una señal no cambia ningún voto
    mod = {"role": "moderator", "address": MOD, "id": 0}
    signals.not_proven(mod, "dessert", NOW)
    assert signals.send(fan, "dessert", "other", NOW)["left"] == 0
    signals.not_proven(mod, "dessert", NOW)
    assert fails(signals.send, fan, "dessert", "other", NOW) == "signal_limit"
    assert signals.send(fan, "dessert", "other", NOW + timedelta(days=7, minutes=1))["left"] == 2


def test_team_sees_people_not_names_and_one_origin_counts_once(store, temas, sanctions, signals, team, forum, pool):
    store.ingest("xrpl-testnet", farm_votes(), None, read_at=NOW)
    sanctions.refresh_funders(team[1])
    for w in [*FARM, *REAL]:
        enter(forum, w, NOW - timedelta(days=9))
        signals.send(enter(forum, w, NOW), "hot-drink", "burst" if w in FARM else "asked", NOW)
    assert fails(signals.overview, enter(forum, REAL[0], NOW), NOW) == "forbidden"
    tray = signals.overview(team[1], NOW)["topics"]
    assert [(t["topic"], t["people"], t["signals"], t["kinds"]) for t in tray] == [
        ("hot-drink", 4, 7, {"burst": 4, "asked": 3})]
    assert not any(w in json.dumps(tray, default=str) for w in [*FARM, *REAL])


def test_the_fan_reads_the_answer_in_trove_and_gets_one_seal(store, fan, forum, chain, sanctions, signals, team):
    admin, mod = team
    store.ingest("xrpl-testnet", [v for v in farm_votes() if v.wallet in FARM], None, read_at=NOW)
    sanctions.refresh_funders(mod)
    signals.send(fan, "hot-drink", "new_wallets", NOW)
    signals.send(fan, "dessert", "burst", NOW)
    # Una de la granja también señala: no se gana el sello con su propio grupo.
    enter(forum, FARM[0], NOW - timedelta(days=9))
    signals.send(enter(forum, FARM[0], NOW), "hot-drink", "burst", NOW)
    sanctions.warn(mod, FARM, "Vote as one person", now=NOW)
    status = lambda who: [s["status"] for s in signals.standing(who, None, NOW)["signals"]]  # noqa: E731
    assert status(fan) == ["checking", "checking"]
    case = sanctions.overview(admin, NOW)["clean_count"]["cases"][0]["id"]
    sanctions.decide(admin, case, "ban", "again", now=NOW)
    mine = signals.standing(fan, None, NOW)
    assert status(fan) == ["confirmed", "confirmed"] and mine["seals"] == [{"season": 1, "earned_at": "2026-12-20T12:00:00Z"}]
    assert all(s["case_id"] is None for s in mine["signals"])  # todavía no es público
    sanctions.decide(admin, case, "publish", trick="crowd", now=NOW)
    assert {s["case_id"] for s in signals.standing(fan, None, NOW)["signals"]} == {case}
    with signals.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM clean_seals").fetchone()["n"] == 1
    # El caso resultó un error: la señal lo dice; el sello ya ganado se queda.
    sanctions.decide(admin, case, "mistake", "They're a family", now=NOW)
    assert status(fan) == ["not_proven", "not_proven"] and len(signals.standing(fan, None, NOW)["seals"]) == 1


def test_standing_tells_which_votes_count_and_has_no_score(store, farm, sanctions, signals, team, forum):
    sanctions.decide(team[0], farm, "one_vote", "They stopped", now=NOW)
    member = enter(forum, FARM[1], NOW)
    mine = signals.standing(member, sanctions.mine(FARM[1], NOW), NOW)
    assert mine["votes"] == {"counted": 0, "not_counted": [{"reason": engine.GROUP_ONE_VOTE, "votes": 2}]}
    assert mine["sanction"]["one_vote"] is True and mine["allowance"]["why"] == "age"
    assert not {"score", "trust", "weight"} & set(mine)
    assert fails(signals.standing, None, None) == "login_required"


def test_standing_never_talks_about_the_age(store, temas, sanctions, signals, team, forum, pool):
    """Los Empujones que no cuentan por la edad (regla 10) se dicen con el motivo público, juntos."""
    make_teen(pool, REAL[0])
    store.ingest("xrpl-testnet", [cup("T0", REAL[0], "tea", "2026-12-10 10:00"),
                                  cup("T1", REAL[0], "tea", "2026-12-10 11:00", 1000),
                                  cup("T2", REAL[0], "tea", "2026-12-10 12:00", 1000)], None, read_at=NOW)
    assert verdicts(pool)["T1"] == verdicts(pool)["T2"] == (False, engine.BOOST_AGE, "paid")
    mine = signals.standing(enter(forum, REAL[0], NOW), None, NOW)
    assert mine["votes"] == {"counted": 1, "not_counted": [{"reason": engine.BOOST_UNAVAILABLE, "votes": 2}]}


def test_deleting_the_account_takes_the_signals_and_seals(fan, forum, signals, pool):
    signals.send(fan, "hot-drink", "burst", NOW)
    with pool.connection() as conn:
        conn.execute("INSERT INTO clean_seals (member_id, season_ends_at, season, earned_at) VALUES (%s, %s, 1, %s)",
                     (fan["id"], CLOSE, NOW))
    forum.delete_account(fan, NOW)
    with pool.connection() as conn:
        assert conn.execute("SELECT (SELECT count(*) FROM clean_signals) + (SELECT count(*) FROM clean_seals) AS n").fetchone()["n"] == 0


# ================= El servidor =================

def test_the_group_number_lives_on_the_server(monkeypatch, pool, forum):
    monkeypatch.delenv("VR_GRUPO_MINIMO", raising=False)
    monkeypatch.delenv("VR_CLEAN_COUNT", raising=False)
    assert Settings.from_env().min_group is None and Settings.from_env().clean_count is False
    monkeypatch.setenv("VR_GRUPO_MINIMO", " 7 ")
    monkeypatch.setenv("VR_CLEAN_COUNT", "1")
    assert Settings.from_env().min_group == 7 and Settings.from_env().clean_count is True
    for bad in ("1", "0", "-3", "many"):
        with pytest.raises(SystemExit):
            parse_group(bad)
    assert Sanctions(pool, forum).min_cluster_set is False
    assert Sanctions(pool, forum, min_cluster=7).min_cluster == 7


def test_api(store, farm, sanctions, team, forum, pool, monkeypatch):
    from voteranking_indexer import clean_cases, clean_signals, forum as forum_, sanciones

    for module in (clean_cases, clean_signals, forum_, sanciones):
        monkeypatch.setattr(module, "_now", lambda now=None: now or NOW)
    client = TestClient(create_app(store, forum=forum, sanctions=sanctions))

    def auth(address):
        with pool.connection() as conn:
            return {"Authorization": f"Bearer {forum._open_session(conn, address, 'wallet', NOW)['token']}"}

    admin = auth(ADMIN)
    assert client.get("/jury-room/me").json()["clean_count"] is True
    assert client.get("/clean-count").json()["cases"] == []
    assert client.get(f"/clean-count/{farm}").status_code == 404
    assert client.get("/jury-room/account/standing").status_code == 401
    assert client.get("/jury-room/account/standing", headers=admin).json()["enabled"] is True
    path = f"/jury-room/sanctions/cases/{farm}"
    assert client.post(path, json={"action": "ban", "reason": "again"}).status_code == 401
    assert client.post(path, json={"action": "ban", "reason": "again"}, headers=admin).json()["banned"] == 4
    assert client.post(path, json={"action": "publish", "trick": "crowd"}, headers=admin).json() == {"published": True}
    assert client.get(f"/clean-count/{farm}").json()["wallets"] == 4  # el caché no se quedó con la respuesta vieja
    assert client.get("/clean-count").json()["cases"][0]["id"] == farm
    assert client.get("/jury-room/moderation/clean-signals", headers=admin).json() == {"enabled": True, "topics": []}
    assert client.post("/jury-room/moderation/clean-signals", headers=admin, json={"topic": "hot-drink"}).json() == {"answered": 0}
    assert client.post("/jury-room/clean-signals", headers=admin, json={"topic": "hot-drink", "kind": "burst"}).status_code == 403
