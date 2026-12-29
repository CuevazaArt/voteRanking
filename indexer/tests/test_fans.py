"""El ranking de fans (fans.py, docs/RANKING_DE_FANS.md), contra PostgreSQL de verdad."""

import psycopg.errors
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.fans import FanRules, Fans, _places
from voteranking_indexer.follows import Follows
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.missions import Missions

from conftest import vote
from test_foro import ADMIN, FANS, at, chain, code, enter, forum  # noqa: F401 (son fixtures)

XRPL = "xrpl-testnet"
ME, LEO, EVA = FANS[0], FANS[1], FANS[2]
FAUCET = "rFaucetDePruebaXXXXXXXXXXXXXXX"
NOW = "2026-08-20 00:00"


@pytest.fixture
def fans(forum):  # noqa: F811
    return Fans(forum)


@pytest.fixture
def join(forum, fans):  # noqa: F811
    """Entra al ranking con la sesión de esa dirección."""
    def join_(address, when="2026-07-01 00:00"):
        member = enter(forum, address, at(when))
        fans.show(member, True, at(when))
        return enter(forum, address, at(when))
    return join_


def crowd(candidate, start, n=3, tag="c"):
    """`n` personas que llegan después, una por minuto."""
    return [vote(f"{tag}{i}", f"rGente{tag}{i}", candidate, f"{start}:{i:02d}") for i in range(n)]


def points(fans, address=ME, period="season", when=NOW) -> dict:  # noqa: F811
    row = next((r for r in fans.board(period=period, now=at(when))["rows"] if r["address"] == address), None)
    return row and {m: row[m] for m in ("visionary", "steady", "juror")}


def fund(pool, funder, *addresses):
    with pool.connection() as conn:
        for a in addresses:
            conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES (%s, %s, %s)", (XRPL, a, funder))


# ================= Solo quien quiso =================

def test_nobody_is_there_until_they_ask(store, magos, forum, fans):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00")], None)
    me = enter(forum, ME, at("2026-07-01 00:00"))
    assert me["fan_ranking_at"] is None and fans.board(now=at(NOW))["rows"] == []
    # Antes de entrar ya sabe sus puntos y el lugar que tendría, y nadie más.
    mine = fans.mine(me, now=at(NOW))
    assert not mine["joined"] and mine["measures"]["overall"] == {"points": 1, "place": 1, "tied": False}
    assert fans.show(me, True, at(NOW))["fan_ranking"] is True
    row, = fans.board(now=at(NOW))["rows"]
    assert (row["address"], row["place"], row["points"]) == (ME, 1, 1) and row["nickname"]
    assert fans.show(me, False, at(NOW))["fan_ranking"] is False
    assert fans.board(now=at(NOW))["rows"] == []


def test_hiding_your_votes_takes_you_out_and_showing_them_does_not_bring_you_back(store, magos, forum, fans, join):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00")], None)
    me = join(ME)
    assert fans.board(now=at(NOW))["total"] == 1
    out = forum.set_votes_hidden(me, True)
    assert out["votes_hidden"] and out["fan_ranking"] is False
    assert fans.board(now=at(NOW))["rows"] == []
    hidden = enter(forum, ME, at("2026-07-03 00:00"))
    with pytest.raises(ForumError) as refused:
        fans.show(hidden, True, at(NOW))
    assert code(refused) == "votes_hidden"
    # Aunque la sesión sea de antes de ocultarlos, la base tampoco lo deja entrar.
    assert fans.show(me, True, at(NOW))["fan_ranking"] is False
    with pytest.raises(psycopg.errors.CheckViolation), forum.pool.connection() as conn:
        conn.execute("UPDATE forum_members SET fan_ranking_at = now() WHERE address = %s", (ME,))
    # Sus propios puntos los sigue viendo, solo él.
    assert fans.mine(hidden, now=at(NOW))["measures"]["steady"]["points"] == 1
    assert forum.set_votes_hidden(hidden, False)["fan_ranking"] is False
    assert fans.board(now=at(NOW))["rows"] == []


def test_a_hidden_fan_leaves_no_trace_in_the_public_answer(store, magos, forum, fans, join):  # noqa: F811
    """Ni la dirección, ni el apodo, ni un hueco en los lugares."""
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00"), vote("A2", ME, "faust", "2026-07-12 10:00", move=True),
                        vote("B", LEO, "merlin", "2026-07-02 10:00")], None)
    client = TestClient(create_app(store, forum=forum))
    me = join(ME)
    join(LEO)
    assert ME in client.get("/fans?period=all&v=2").text
    forum.set_votes_hidden(me, True)
    client.app.state.read_cache.clear()
    for by in ("overall", "visionary", "steady", "juror"):
        for period in ("season", "all"):
            answer = client.get(f"/fans?by={by}&period={period}&v=2")
            assert ME not in answer.text and me["nickname"] not in answer.text
    board = client.get("/fans?period=all&v=2").json()
    assert (board["total"], board["rows"][0]["place"], board["rows"][0]["address"]) == (1, 1, LEO)


def test_the_api_asks_for_a_session_and_forgets_the_old_answer(store, magos, forum):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00")], None)
    client = TestClient(create_app(store, forum=forum))
    path = "/jury-room/account/fan-ranking"
    assert client.get(path).status_code == 401 and client.post(path, json={"show": True}).status_code == 401
    assert client.get("/fans?by=money&v=2").status_code == 422
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, ME, "wallet", at("2027-01-01 00:00").replace(year=2099))["token"]
    auth = {"Authorization": f"Bearer {token}"}
    assert client.get("/fans?period=all&v=2").json()["rows"] == []
    assert client.post(path, headers=auth, json={"show": True}).json()["member"]["fan_ranking"] is True
    assert client.get("/fans?period=all&v=2").json()["rows"][0]["address"] == ME
    assert client.get(f"{path}?period=all&lang=es", headers=auth).json()["joined"] is True
    # Salirse se nota al instante, no al vencer el caché de lecturas.
    client.post(path, headers=auth, json={"show": False})
    assert client.get("/fans?period=all&v=2").json()["rows"] == []
    client.post(path, headers=auth, json={"show": True})
    client.post("/jury-room/account/votes-hidden", headers=auth, json={"hidden": True})
    assert client.get("/fans?period=all&v=2").json()["rows"] == []


@pytest.mark.new_accounts
def test_you_need_a_finished_account(store, magos, forum, fans):  # noqa: F811
    me = enter(forum, ME, at(NOW))
    with pytest.raises(ForumError) as refused:
        fans.show(me, True, at(NOW))
    assert code(refused) == "age_required"


def test_deleting_the_account_or_a_ban_takes_you_out(store, magos, forum, fans, join):  # noqa: F811
    store.ingest(XRPL, [vote(f"V{n}", a, "faust", "2026-07-02 10:00") for n, a in enumerate((ME, LEO, EVA))], None)
    me, leo, eva = join(ME), join(LEO), join(EVA)
    assert fans.board(now=at(NOW))["total"] == 3
    forum.delete_account(me, at(NOW))
    with store.pool.connection() as conn:
        conn.execute("INSERT INTO wallet_sanctions (chain, address, banned_at) VALUES (%s, %s, now())", (XRPL, LEO))
        conn.execute("UPDATE forum_members SET forum_banned_at = now() WHERE address = %s", (EVA,))
    assert fans.board(now=at(NOW))["rows"] == []
    assert fans.mine(leo, now=at(NOW))["banned"] and fans.mine(leo, now=at(NOW))["measures"]["overall"]["points"] == 0
    assert not fans.mine(eva, now=at(NOW))["joined"]
    # Volver a abrir la cuenta no regresa a nadie al ranking.
    assert enter(forum, ME, at(NOW))["fan_ranking_at"] is None


# ================= Visionario =================

def test_you_were_there_before_the_others(store, magos, fans, join):
    store.ingest(XRPL, [
        vote("L", "rLider", "merlin", "2026-07-02 09:00"),
        vote("A", ME, "faust", "2026-07-02 10:00"),
        *crowd("faust", "2026-07-03 10"),
        vote("B", LEO, "faust", "2026-07-04 10:00"),
    ], None)
    me = join(ME)
    join(LEO)
    assert points(fans)["visionary"] == 1
    assert points(fans, LEO)["visionary"] == 0  # llegó al final
    hit, = fans.mine(me, now=at(NOW))["hits"]
    assert (hit["candidate"], hit["topic"], hit["followers"]) == ("faust", "most-powerful", 4)
    # En la tabla de todos no se dice por quién fue.
    assert "faust" not in str(fans.board(now=at(NOW)))


def test_being_first_in_a_topic_nobody_had_touched_counts(store, magos, fans, join):
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00"), *crowd("faust", "2026-07-03 10")], None)
    join(ME)
    assert points(fans)["visionary"] == 1


def test_two_followers_or_a_favorite_that_did_not_climb_do_not_count(store, magos, fans, join):
    store.ingest(XRPL, [
        # Faust ya iba primero: seguir al que va ganando no es adelantarse.
        *crowd("faust", "2026-07-02 09", tag="p"),
        vote("A", ME, "faust", "2026-07-02 10:00"), *crowd("faust", "2026-07-03 10"),
        vote("B", LEO, "circe", "2026-07-02 10:00"), *crowd("circe", "2026-07-04 10", n=2, tag="d"),
    ], None)
    join(ME), join(LEO)
    assert points(fans)["visionary"] == 0 and points(fans, LEO)["visionary"] == 0


def test_money_moves_nothing(store, magos, fans, join):
    """Ni los empujones propios, ni los ajenos, ni la semana en que solo se pagó."""
    store.ingest(XRPL, [
        vote("L", "rLider", "merlin", "2026-07-02 09:00"),
        vote("A", ME, "faust", "2026-07-02 10:00"),
        *crowd("faust", "2026-07-03 10", n=2),
    ], None)
    join(ME)
    before = fans.board(now=at(NOW))["rows"]
    assert before[0]["visionary"] == 0 and before[0]["steady"] == 1
    store.ingest(XRPL, [
        *[vote(f"P{n}", ME, "faust", f"2026-07-{14 + n} 10:00", amount=10_000_000) for n in range(5)],
        *[vote(f"R{n}", "rGentec0", "faust", f"2026-07-15 11:{n:02d}", amount=10_000_000) for n in range(5)],
    ], None)
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM votes WHERE accepted AND kind = 'paid'").fetchone()["n"] == 10
    assert fans.board(now=at(NOW))["rows"] == before


def test_moving_your_vote_away_leaves_the_credit_behind(store, magos, fans, join):
    store.ingest(XRPL, [
        vote("L", "rLider", "merlin", "2026-07-02 09:00"),
        vote("A", ME, "faust", "2026-07-02 10:00"), *crowd("faust", "2026-07-03 10"),
        vote("B", ME, "circe", "2026-07-10 10:00", move=True),
    ], None)
    join(ME)
    assert points(fans, when="2026-07-09 00:00")["visionary"] == 1
    assert points(fans)["visionary"] == 0


def test_many_wallets_of_one_person_are_one(store, magos, forum, join):  # noqa: F811
    store.ingest(XRPL, [
        vote("L", "rLider", "merlin", "2026-07-02 09:00"),
        vote("A", ME, "faust", "2026-07-02 10:00"), *crowd("faust", "2026-07-03 10"),
    ], None)
    join(ME)
    fund(store.pool, FAUCET, ME, *[f"rGentec{n}" for n in range(3)])
    assert points(Fans(forum))["visionary"] == 0
    # El faucet fondea a todos: si se sabe que lo es, no los hace una persona.
    known = Forum(store.pool, common_funders=(FAUCET,))
    assert points(Fans(known))["visionary"] == 1


# ================= Constante =================

def test_weeks_not_votes(store, magos, fans, join):
    store.ingest(XRPL, [
        vote("Z", ME, "faust", "2026-06-10 10:00"),              # temporada pasada
        vote("A", ME, "faust", "2026-07-06 10:00"),              # lunes
        vote("B", ME, "merlin", "2026-07-12 23:00", move=True),    # domingo de la misma semana
        vote("C", ME, "faust", "2026-07-13 01:00", move=True),   # lunes siguiente
    ], None)
    join(ME)
    assert points(fans)["steady"] == 2
    assert points(fans, period="all")["steady"] == 3


def fill(store, member, when=NOW) -> int:
    """Las semanas que le cuenta la pieza Llenar de las misiones."""
    return next(p for p in Missions(store.pool, XRPL).shelf(member, at(when))["pieces"] if p["piece"] == "fill")["steps"]


def test_saying_you_stay_counts_the_week_as_in_the_missions(store, magos, forum, fans, join):  # noqa: F811
    """Una sola regla (decisión del 28 de diciembre de 2026): la semana en que el fan solo
    dijo "Sigo con…" cuenta en Constante igual que en las misiones."""
    store.ingest(XRPL, [
        vote("Z", ME, "faust", "2026-06-08 10:00"),   # temporada pasada
        vote("A", ME, "faust", "2026-07-06 10:00"),
    ], None)
    me = join(ME, "2026-06-01 00:00")
    follows = Follows(store.pool, XRPL, 3)
    stay = lambda when: follows.follow(me, "most-powerful", at(when))["added"]  # noqa: E731
    assert stay("2026-06-17 10:00")       # temporada pasada, una semana sin votar
    assert not stay("2026-07-08 10:00")   # esa semana ya votó: no se guarda nada
    assert points(fans)["steady"] == 1
    assert stay("2026-07-15 10:00")       # una semana solo con el toque
    assert stay("2026-07-29 10:00")       # y otra, después de faltar una
    # La semana cuenta desde el día del toque, no antes.
    assert points(fans, when="2026-07-14 23:59")["steady"] == 1
    assert points(fans, when="2026-07-15 00:00")["steady"] == 2
    # La del voto y las dos del toque. De siempre, también las dos de la temporada pasada.
    assert points(fans)["steady"] == 3
    assert points(fans, period="all")["steady"] == 5 == fill(store, me)
    # Su dueño ve lo mismo en su lugar, y la tabla de todos no dice dónde fue.
    assert fans.mine(me, now=at(NOW))["measures"]["steady"]["points"] == 3
    assert "most-powerful" not in str(fans.board(now=at(NOW)))


def test_a_week_counts_once_whatever_the_fan_did(store, magos, forum, fans, join):  # noqa: F811
    """Votar, decir "Sigo con…" y escribir cuentan la semana, cada una o todas juntas, y las
    misiones cuentan las mismas semanas. Quien todavía no entra al ranking ya las ve en su cuenta."""
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-06 10:00"), vote("B", LEO, "merlin", "2026-07-06 10:00")], None)
    me, leo = join(ME), enter(forum, LEO, at("2026-07-01 00:00"))
    follows = Follows(store.pool, XRPL, 3)
    # Segunda semana: solo un mensaje fuera de cualquier tema. Tercera: solo el toque.
    forum.create_thread(me, "discussion", "Hola a todos", "Vengo a saludar", now=at("2026-07-14 10:00"))
    assert follows.follow(me, "most-powerful", at("2026-07-21 10:00"))["added"]
    # Cuarta: el toque y un comentario en el mismo tema. Es una semana, no dos.
    assert follows.follow(me, "most-powerful", at("2026-07-28 10:00"))["added"]
    forum.comment(me, "most-powerful", "Fausto sigue arriba", now=at("2026-07-30 10:00"))
    assert points(fans)["steady"] == 4 == fill(store, me)
    # Sin entrar al ranking nadie lo ve, pero él ya sabe que su semana del toque cuenta.
    assert follows.follow(leo, "most-powerful", at("2026-07-15 10:00"))["added"]
    assert points(fans, LEO) is None
    assert fans.mine(leo, now=at(NOW))["measures"]["steady"]["points"] == 2 == fill(store, leo)


# ================= Buen jurado =================

def test_the_jury_room_counts_like_the_missions_do(store, magos, forum, fans, join):  # noqa: F811
    store.ingest(XRPL, [vote(f"V{n}", a, "merlin", "2026-07-02 10:00") for n, a in enumerate(FANS)], None)
    me = join(ME)
    rest = [enter(forum, a, at("2026-07-03 00:00")) for a in FANS[1:]]
    thread = forum.create_thread(rest[0], "discussion", "Hola a todos", "Soy nueva por aquí",
                                 topic="most-powerful", now=at("2026-07-03 10:00"))
    first = forum.thread(thread["id"])["posts"][0]["id"]
    mine = forum.reply(me, thread["id"], "Bienvenida, aquí te cuento cómo va esto", at("2026-07-03 11:00"),
                       reply_to=first)["id"]
    for n, fan in enumerate(rest[:3]):
        assert points(fans, when="2026-07-05 09:00")["juror"] == 0
        forum.react(fan, mine, "applause", True, at(f"2026-07-03 12:{n:02d}"))
    # A las 48 horas: uno por el mensaje apoyado y otro por ayudar a una recién llegada.
    assert points(fans, when="2026-07-05 12:30")["juror"] == 2
    shelf = {p["piece"]: p for p in Missions(store.pool, XRPL).shelf(me, at("2026-07-05 12:30"))["pieces"]}
    assert shelf["distill"]["steps"] + shelf["help"]["steps"] == 2
    # Con wallets del mismo origen, ni el apoyo ni la ayuda cuentan.
    fund(store.pool, "rOrigenXXXXXXXXXXXXXXXXXXXXXXXX", *FANS)
    assert points(fans, when="2026-07-05 12:30")["juror"] == 0
    # Una falta confirmada en el foro tampoco deja sumar desde ese día.
    with store.pool.connection() as conn:
        conn.execute("DELETE FROM wallet_funders")
    assert points(fans, when="2026-07-05 12:30")["juror"] == 2
    with store.pool.connection() as conn:
        conn.execute("INSERT INTO forum_strikes (member_id, kind, at) SELECT id, 'fault', '2026-07-04' FROM forum_members "
                     "WHERE address = %s", (ME,))
    assert points(fans, when="2026-07-05 12:30")["juror"] == 0


def test_the_jury_room_has_a_daily_limit(store, magos, forum, join, monkeypatch):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00")], None)
    me = join(ME)
    fans = Fans(forum, FanRules(juror_per_day=3))
    monkeypatch.setattr(fans, "_supported", lambda *_: [(me["id"], at("2026-07-05 10:00"))] * 8)
    assert points(fans)["juror"] == 3


def test_the_faucet_does_not_merge_supporters(store, magos, pool):
    """Con el origen leído, en la Testnet todas las wallets vienen del mismo faucet."""
    store.ingest(XRPL, [vote(f"V{n}", a, "merlin", "2026-07-02 10:00") for n, a in enumerate(FANS)], None)
    fund(pool, FAUCET, *FANS)
    support = {}
    for name, common in (("strict", ()), ("known", (FAUCET,))):
        forum = Forum(pool, common_funders=common)
        people = [enter(forum, a, at("2026-07-03 00:00")) for a in FANS]
        thread = forum.create_thread(people[0], "discussion", f"Hola {name}", "Un tema cualquiera",
                                     topic="most-powerful", now=at("2026-07-03 10:00"))
        first = forum.thread(thread["id"])["posts"][0]["id"]
        for fan in people[1:4]:
            forum.react(fan, first, "applause", True, at("2026-07-03 12:00"))
        support[name] = (forum.thread(thread["id"])["posts"][0]["support"],
                         next(t for t in forum.threads() if t["id"] == thread["id"])["support"])
    assert support == {"strict": (1, 1), "known": (3, 3)}


# ================= Lugares =================

def test_ties_share_the_place():
    rows = _places([{"nickname": n, "points": p} for n, p in (("Zeta", 5), ("ana", 5), ("Beto", 3), ("Cero", 0))])
    assert [(r["nickname"], r["place"], r["tied"]) for r in rows] == [("ana", 1, True), ("Zeta", 1, True), ("Beto", 3, False)]


def test_the_place_you_see_is_the_place_others_see(store, magos, fans, join):
    store.ingest(XRPL, [
        vote("A", ME, "faust", "2026-07-02 10:00"), vote("B", ME, "merlin", "2026-07-20 10:00", move=True),
        vote("C", LEO, "faust", "2026-07-02 10:00"), vote("D", EVA, "faust", "2026-07-02 10:00"),
    ], None)
    members = [join(a) for a in (ME, LEO, EVA)]
    shown = {r["address"]: (r["points"], r["place"], r["tied"]) for r in fans.board(now=at(NOW))["rows"]}
    for m in members:
        own = fans.mine(m, now=at(NOW))["measures"]["overall"]
        assert shown[m["address"]] == (own["points"], own["place"], own["tied"])
    assert shown[LEO][1:] == (2, True)


def test_between_seasons_it_shows_all_time(store, magos, fans, join):
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-06-10 10:00")], None)
    join(ME, "2026-06-10 00:00")
    with store.pool.connection() as conn:
        conn.execute("DELETE FROM seasons WHERE number = 2")
    board = fans.board(now=at("2026-07-10 00:00"))
    assert (board["period"], board["season"], board["total"]) == ("all", None, 1)


def test_being_in_the_topic_changes_no_vote(store, magos, forum, fans, join):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "faust", "2026-07-02 10:00"), vote("B", LEO, "merlin", "2026-07-02 10:00"),
                        *crowd("faust", "2026-07-03 10")], None)
    before = store.ranking("most-powerful")
    join(ME)
    store.rebuild()
    assert store.ranking("most-powerful") == before
