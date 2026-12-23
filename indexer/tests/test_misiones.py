"""Las misiones coleccionistas (missions.py, docs/MISIONES.md), contra PostgreSQL de verdad."""

import copy
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app
from voteranking_indexer.missions import MAX_STAGES, RULES, Missions, Step, drip

from conftest import vote
from test_foro import ADMIN, FANS, PRACTICE, at, chain, enter, forum  # noqa: F401 (son fixtures)

ROOT = Path(__file__).resolve().parents[2]
WEB_COPY = ROOT / "frontend" / "lib" / "misiones" / "reglas.json"
ME = FANS[0]
XRPL = "xrpl-testnet"


def by_piece(shelf: dict) -> dict:
    return {p["piece"]: p for p in shelf["pieces"]}


def stages(shelf: dict) -> dict:
    return {p["piece"]: p["stage"] for p in shelf["pieces"] if p["stage"]}


@pytest.fixture
def misiones(pool, forum):  # noqa: F811
    """La estantería de una dirección en un momento, como la pide su dueño."""
    missions = Missions(pool, XRPL)
    return lambda address, when, rules=None: (
        Missions(pool, XRPL, rules) if rules else missions).shelf(enter(forum, address, at("2026-06-01 00:00")), at(when))


# ================= Las reglas =================

def test_the_rules_make_sense():
    pieces = RULES["pieces"]
    seen = {}
    assert len(pieces) == 13 and pieces[0]["after"] is None
    for p in pieces:
        assert 4 <= len(p["stages"]) <= MAX_STAGES and p["stages"][0] >= 1
        assert p["stages"] == sorted(set(p["stages"])), p["id"]
        # Cada pieza cuelga de una que ya salió, y sigue en su rama.
        if p["after"] is not None:
            assert seen[p["after"]] in ("root", p["branch"])
        seen[p["id"]] = p["branch"]
    # Cada pieza crece a su manera: no todas tienen las mismas etapas (22 dic 2026: "debe ser misterioso").
    assert len({len(p["stages"]) for p in pieces}) >= 5
    # Cuatro ramas que se abren a la vez, y el Ribbon todavía no existe.
    assert len([p for p in pieces if p["after"] == "evolve"]) == 4
    assert [p["id"] for p in pieces if p.get("soon")] == ["sculpt"]


def test_the_web_uses_the_same_rules():
    ours = ROOT / "indexer" / "voteranking_indexer" / "misiones.json"
    assert json.loads(WEB_COPY.read_text("utf-8")) == json.loads(ours.read_text("utf-8")), (
        "Copia las reglas a la web: cp indexer/voteranking_indexer/misiones.json frontend/lib/misiones/reglas.json")


def test_what_passes_the_daily_limit_arrives_the_next_days():
    day = at("2027-01-10 15:00")
    credits, waiting = drip([Step(day + timedelta(minutes=n), 1, n) for n in range(25)], 10, day + timedelta(hours=2))
    assert (len(credits), waiting) == (10, 15)
    credits, waiting = drip([Step(day + timedelta(minutes=n), 1, n) for n in range(25)], 10, day + timedelta(days=2))
    assert (len(credits), waiting) == (25, 0)
    # El paso 11 entra al empezar el día siguiente y conserva su ranking.
    assert credits[10].at == at("2027-01-11 00:00") and credits[10].ranking == 10
    # Un día que ya empezó con pasos de ayer solo tiene lugar para el resto.
    late = [Step(day)] * 15 + [Step(day + timedelta(days=1))] * 10
    assert drip(late, 10, day + timedelta(days=1))[1] == 5


# ================= Los votos =================

@pytest.fixture
def fundadores(store):
    """Los 42 rankings de los dos catálogos de la alpha, con sus temporadas reales."""
    with store.pool.connection() as conn:
        for path in sorted((ROOT / "data" / "catalogos").glob("*.json")):
            catalog.load(conn, json.loads(path.read_text("utf-8")))
        rows = conn.execute(
            "SELECT c.slug AS community, r.slug AS ranking, array_agg(n.slug::text ORDER BY rc.id) AS candidates "
            "FROM rankings r JOIN nodes c ON c.id = r.community_id JOIN ranking_candidates rc ON rc.ranking_id = r.id "
            "JOIN nodes n ON n.id = rc.node_id GROUP BY 1, 2 ORDER BY 1, 2").fetchall()
    return store, rows


def test_every_voting_piece_can_be_finished_without_paying(fundadores, misiones):
    """Un voto por ranking, en una sola temporada, basta para llenar las piezas del voto."""
    store, rankings = fundadores
    day = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
    votes = []
    for n, r in enumerate(rankings):
        when = int((day + timedelta(days=n)).timestamp())
        # Alguien más ya votó: el primero lleva ventaja y el resto está en cero.
        votes.append(vote(f"o{n}", "rOtro", r["candidates"][0], when - 3600, ranking=r["ranking"], community=r["community"]))
        votes.append(vote(f"m{n}", ME, r["candidates"][-1], when, ranking=r["ranking"], community=r["community"]))
    store.ingest(XRPL, votes, None)
    shelf = misiones(ME, "2027-02-28 12:00")
    last = {p["id"]: len(p["stages"]) for p in RULES["pieces"]}
    full = {p["piece"] for p in shelf["pieces"] if p["stage"] == last[p["piece"]]}
    # Diez semanas distintas no caben en 42 días: esa y las del Jury Room van aparte.
    assert full == {"evolve", "arrive", "complete", "open", "climb", "repair", "build"}
    assert by_piece(shelf)["fill"]["stage"] == 5 and by_piece(shelf)["sculpt"]["state"] == "soon"
    assert len(shelf["stamps"]) == len(rankings)


def test_a_vote_opens_the_four_branches(store, magos, misiones):
    before = by_piece(misiones(ME, "2026-07-01 09:00"))
    assert before["evolve"]["state"] == "open" and before["evolve"]["next"] == {"stage": 1, "at": 1, "missing": 1}
    assert before["arrive"]["state"] == "locked" and before["arrive"]["next"] is None
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    after = misiones(ME, "2026-07-02 11:00")
    pieces = by_piece(after)
    assert {k for k, p in pieces.items() if p["state"] == "open"} == {"evolve", "arrive", "climb", "distill", "fill"}
    assert pieces["evolve"]["next"] == {"stage": 2, "at": 3, "missing": 2}
    # Subió por encima de merlin, que iba primero sin votos: la escalera ya cuenta uno.
    assert pieces["climb"]["steps"] == 1
    # La tarjeta sabe qué ranking hizo crecer la pieza, y nunca por quién votó.
    grew = pieces["evolve"]["reached"][0]
    assert (grew["stage"], grew["ranking"]["ranking"]) == (1, "most-powerful") and "gandalf" not in str(after["pieces"])
    assert after["stamps"][0]["candidate"] == "gandalf" and after["stamps"][0]["votes"] == 1


def test_a_boost_only_speeds_up(store, magos, misiones):
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-07-02 10:00"),
        *[vote(f"P{n}", ME, "gandalf", f"2026-07-02 10:{n + 1:02d}", amount=1_000_000) for n in range(8)],
    ], None)
    kitten = by_piece(misiones(ME, "2026-07-02 12:00"))["evolve"]
    # 1 + 8 × 2 = 17 pasos, pero hoy entran diez.
    assert (kitten["steps"], kitten["waiting"], kitten["stage"]) == (10, 7, 4)
    kitten = by_piece(misiones(ME, "2026-07-03 12:00"))["evolve"]
    assert (kitten["steps"], kitten["waiting"], kitten["stage"]) == (17, 0, 6)
    # En lo que cuenta lugares distintos, empujar no agrega nada.
    assert by_piece(misiones(ME, "2026-07-03 12:00"))["arrive"]["steps"] == 1


def test_moving_your_vote_is_not_another_vote(store, magos, misiones):
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-07-02 10:00"),
        vote("B", ME, "dumbledore", "2026-07-10 10:00", move=True),
    ], None)
    shelf = misiones(ME, "2026-07-10 12:00")
    pieces = by_piece(shelf)
    assert pieces["evolve"]["steps"] == 1 and pieces["fill"]["steps"] == 2
    assert shelf["stamps"][0]["candidate"] == "dumbledore" and shelf["stamps"][0]["votes"] == 1


def test_backing_the_one_with_the_fewest_votes(store, magos, misiones):
    store.ingest(XRPL, [
        # Con todos en cero nadie va al final.
        vote("O", "rOtro", "merlin", "2026-07-02 09:00"),
        vote("A", ME, "gandalf", "2026-07-02 10:00"),
        vote("B", "rOtra", "gandalf", "2026-07-02 11:00"),
        vote("C", "rOtra", "gandalf", "2026-07-02 12:00", amount=1_000_000),
    ], None)
    missions = lambda who: by_piece(misiones(who, "2026-07-03 00:00"))["repair"]["steps"]  # noqa: E731
    assert missions("rOtro") == 0
    assert missions(ME) == 1
    assert missions("rOtra") == 0


def test_a_party_day_is_near_the_start_or_the_end_of_a_season(store, magos, misiones):
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-06-10 10:00"),            # a media temporada
        vote("B", ME, "gandalf", "2026-06-25 10:00", amount=1_000_000),  # última semana
        vote("C", ME, "gandalf", "2026-06-25 18:00", amount=1_000_000),  # el mismo día
        vote("D", ME, "gandalf", "2026-07-02 10:00"),            # primera semana de la siguiente
    ], None)
    shelf = misiones(ME, "2026-06-20 00:00")
    assert shelf["party"] == {"starts_at": "2026-06-24T00:00:00Z", "ends_at": "2026-07-01T00:00:00Z", "on": False}
    assert by_piece(misiones(ME, "2026-07-03 00:00"))["cook"]["steps"] == 2
    assert misiones(ME, "2026-07-03 00:00")["party"]["on"] is True


# ================= El Jury Room =================

def test_supported_posts_and_welcomed_people(store, magos, forum, misiones):  # noqa: F811
    t0 = at("2026-07-06 12:00")
    fans = [enter(forum, f, t0) for f in FANS]
    store.ingest(XRPL, [vote(f"v{n}", f, "merlin", f"2026-07-02 1{n}:00") for n, f in enumerate(FANS)], None)
    me = fans[0]
    post = forum.comment(me, *magos, "Gandalf vuelve cuando más falta hace", now=t0)["id"]
    for n, fan in enumerate(fans[1:3]):
        forum.react(fan, post, "good_point", now=t0 + timedelta(hours=n))
    distill = lambda when: by_piece(misiones(ME, when))["distill"]["steps"]  # noqa: E731
    assert distill("2026-07-20 12:00") == 0          # dos personas no bastan
    forum.react(fans[3], post, "convinced", now=t0 + timedelta(hours=5))
    assert distill("2026-07-08 11:00") == 0          # todavía no pasan 48 horas
    assert distill("2026-07-08 13:00") == 1
    # Responderle a alguien nuevo cuenta una vez por persona.
    asks = forum.comment(fans[4], *magos, "¿Cómo se vota?", now=t0)["id"]
    for n in range(2):
        forum.comment(me, *magos, f"Así {n}", now=t0 + timedelta(minutes=n + 1), reply_to=asks)
    assert by_piece(misiones(ME, "2026-07-08 13:00"))["help"]["steps"] == 1
    # Participar nunca da votos.
    assert store.wallet_status(ME, *magos)["votes"] == 1


def test_what_was_earned_is_never_taken_back(store, magos, forum, misiones):  # noqa: F811
    t0 = at("2026-07-06 12:00")
    fans = [enter(forum, f, t0) for f in FANS]
    store.ingest(XRPL, [vote(f"v{n}", f, "merlin", f"2026-07-02 1{n}:00") for n, f in enumerate(FANS)], None)
    post = forum.comment(fans[0], *magos, "Gandalf vuelve cuando más falta hace", now=t0)["id"]
    for fan in fans[1:4]:
        forum.react(fan, post, "applause", now=t0)
    assert by_piece(misiones(ME, "2026-07-09 12:00"))["distill"]["stage"] == 1
    forum.react(fans[1], post, "applause", on=False, now=t0 + timedelta(days=4))
    kept = by_piece(misiones(ME, "2026-07-12 12:00"))["distill"]
    assert (kept["stage"], kept["steps"]) == (1, 1) and kept["reached"][0]["at"] == "2026-07-08T12:00:00Z"
    # Tampoco una regla más dura: el gatito pide ahora cinco votos para salir.
    harder = copy.deepcopy(RULES)
    harder["pieces"][0]["stages"] = [5, 10, 20, 40, 80]
    assert by_piece(misiones(ME, "2026-07-12 12:00", harder))["evolve"]["stage"] == 1


def test_an_approved_nomination_draws_the_table(store, magos, forum, misiones):  # noqa: F811
    with store.pool.connection() as conn:
        ana = enter(forum, ME, at("2026-07-01 00:00"))
        row = conn.execute("SELECT id FROM rankings WHERE slug = 'most-powerful'").fetchone()["id"]
        ronda = conn.execute("INSERT INTO ranking_rounds (ranking_id, number, opens_at) VALUES (%s, 2, '2026-07-01') "
                             "RETURNING id", (row,)).fetchone()["id"]
        for n, status in enumerate(("approved", "rejected")):
            hilo = conn.execute("INSERT INTO forum_threads (kind, ranking_id, title, author_id) "
                                "VALUES ('nomination', %s, %s, %s) RETURNING id", (row, f"Mago {n}", ana["id"])).fetchone()["id"]
            conn.execute("INSERT INTO nominations (round_id, thread_id, name, slug, nominated_by, status, decided_at) "
                         "VALUES (%s, %s, %s, %s, %s, %s, '2026-07-05')", (ronda, hilo, f"Mago {n}", f"mago-{n}", ana["id"], status))
    assert by_piece(misiones(ME, "2026-07-06 00:00"))["design"]["steps"] == 1


# ================= Sellos, privacidad y pena =================

def test_a_season_that_closes_leaves_its_seal(store, magos, misiones):
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-06-10 10:00"),
        vote("B", ME, "gandalf", "2026-06-10 11:00", amount=1_000_000),
        vote("C", ME, "merlin", "2026-07-20 10:00"),
        *[vote(f"D{n}", ME, "merlin", f"2026-07-20 11:{n:02d}", amount=1_000_000) for n in range(4)],
    ], None)
    before = misiones(ME, "2026-06-30 23:59")
    assert before["seasons"] == [] and before["season_ends_at"] == "2026-07-01T00:00:00Z"
    shelf = misiones(ME, "2026-08-01 00:00")
    seal, = shelf["seasons"]
    assert (seal["season"], seal["closed"], seal["rankings"], seal["votes"]) == (1, "2026-07-01", 1, 2)
    # La estantería del sello es la de ese día, no la de hoy.
    assert seal["shelf"]["evolve"] == 2 and by_piece(shelf)["evolve"]["stage"] == 5


def test_only_the_owner_sees_the_shelf(store, magos, forum):  # noqa: F811
    store.ingest(XRPL, [vote("A", PRACTICE, "gandalf", "2026-07-02 10:00")], None)
    client = TestClient(create_app(store, forum=forum))
    assert client.get("/foro/cuenta/misiones").status_code == 401
    token = client.post("/foro/entrar/practica", json={"address": PRACTICE}).json()["token"]
    mine = client.get("/foro/cuenta/misiones?lang=es", headers={"Authorization": f"Bearer {token}"}).json()
    assert mine["stamps"][0]["candidate"] == "gandalf"
    # Las reglas son de todos y no dicen nada de nadie.
    rules = client.get("/missions").json()
    assert len(rules["pieces"]) == 13 and "_nota" not in rules


def test_a_banned_wallet_loses_its_missions(store, magos, forum):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    missions, me = Missions(store.pool, XRPL), enter(forum, ME, at("2026-07-03 00:00"))
    assert stages(missions.shelf(me, at("2026-07-03 00:00")))
    with store.pool.connection() as conn:
        conn.execute("INSERT INTO wallet_sanctions (chain, address, banned_at) VALUES (%s, %s, now())", (XRPL, ME))
    # Expulsada ya no puede entrar, pero su sesión anterior tampoco le enseña nada.
    shelf = missions.shelf(me, at("2026-07-03 00:00"))
    assert shelf["banned"] and stages(shelf) == {} and shelf["stamps"] == [] and shelf["seasons"] == []


def test_deleting_the_account_erases_the_saved_stages(store, magos, forum):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    missions, me = Missions(store.pool, XRPL), enter(forum, ME, at("2026-07-03 00:00"))
    missions.shelf(me, at("2026-07-03 00:00"))
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM fan_stages").fetchone()["n"] > 0
        assert conn.execute("SELECT count(*) AS n FROM fan_seals").fetchone()["n"] > 0
    forum.delete_account(me, at("2026-07-03 00:00"))
    with store.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM fan_stages").fetchone()["n"] == 0
        assert conn.execute("SELECT count(*) AS n FROM fan_seals").fetchone()["n"] == 0


def test_a_testnet_restart_takes_nothing_from_the_shelf(store, magos, misiones):
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-06-10 10:00")], None)
    before = misiones(ME, "2026-08-01 00:00")
    store.forget_chain()
    after = misiones(ME, "2026-08-01 01:00")
    assert before["seasons"] and after["seasons"] == before["seasons"]
    assert before["stamps"] and after["stamps"] == before["stamps"]
    assert stages(after) == stages(before) != {}
    # Lo que vote en la red nueva se suma como siempre.
    store.ingest(XRPL, [vote("B", ME, "merlin", "2026-08-02 10:00")], None)
    again = misiones(ME, "2026-08-02 11:00")
    assert again["seasons"] == before["seasons"] and again["stamps"][0]["candidate"] == "merlin"
