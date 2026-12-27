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
    assert len(pieces) == 14 and pieces[0]["after"] is None
    for p in pieces:
        assert 4 <= len(p["stages"]) <= MAX_STAGES and p["stages"][0] >= 1
        assert p["stages"] == sorted(set(p["stages"])), p["id"]
        # Cada pieza cuelga de una que ya salió, y sigue en su rama.
        if p["after"] is not None:
            assert seen[p["after"]] in ("root", p["branch"])
        seen[p["id"]] = p["branch"]
    # Cada pieza crece a su manera: no todas tienen las mismas etapas (22 dic 2026: "debe ser misterioso").
    assert len({len(p["stages"]) for p in pieces}) >= 5
    # Cinco ramas que se abren a la vez, y el Ribbon todavía no existe.
    assert len([p for p in pieces if p["after"] == "evolve"]) == 5
    assert [p["id"] for p in pieces if p.get("soon")] == ["sculpt"]


# Las piezas que pueden sumar un paso con cada voto, y las etapas que tenían antes
# del 24 de diciembre de 2026, cuando cambiaban casi con cada uno.
WITH_EVERY_VOTE = ("evolve", "arrive", "climb", "repair", "read")
BEFORE = {
    "evolve": [1, 3, 5, 8, 11, 15, 20, 25, 30], "arrive": [1, 5, 12, 18, 25, 32, 40],
    "complete": [1, 2, 3, 4, 6, 8], "open": [1, 3, 6, 10],
    "climb": [1, 3, 6, 8, 10, 12, 14, 15], "repair": [1, 2, 4, 7, 12],
}


def test_a_piece_takes_five_votes_or_more_to_change_again():
    """Palabras de Juan (24 dic 2026): "por lo menos unos 5 votos" entre cada
    evolución, "o el usuario las agotará rápidamente todas"."""
    stages_of = {p["id"]: p["stages"] for p in RULES["pieces"]}
    jumps = {pid: [b - a for a, b in zip(s, s[1:])] for pid, s in stages_of.items()}
    for pid in WITH_EVERY_VOTE:
        # Nace con su primer paso; de ahí en adelante, cinco o más cada vez.
        assert stages_of[pid][0] == 1 and min(jumps[pid]) >= 5, pid
    # Completar cuenta galaxias enteras (tres votos o más cada una) y Abrir, galaxias
    # nuevas. Solo hay diez: se separan hasta donde alcanzan y siguen pudiéndose terminar.
    assert min(jumps["complete"][:-1]) >= 2 and min(jumps["open"]) >= 3
    assert stages_of["complete"][-1] <= 10 and stages_of["open"][-1] <= 10
    # Quien vota siempre en un tema nuevo y siempre hace subir a su candidato junta los
    # mismos pasos en tres piezas: después del primer voto, nunca cambian dos a la vez.
    together = [n for pid in ("evolve", "arrive", "climb") for n in stages_of[pid][1:]]
    assert len(together) == len(set(together))
    # Ninguna etapa pide menos que antes: lo ya ganado con las etapas viejas nunca queda por debajo.
    for pid, old in BEFORE.items():
        assert len(old) == len(stages_of[pid]) and all(new >= was for new, was in zip(stages_of[pid], old)), pid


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
    assert credits[10].at == at("2027-01-11 00:00") and credits[10].topic == 10
    # Un día que ya empezó con pasos de ayer solo tiene lugar para el resto.
    late = [Step(day)] * 15 + [Step(day + timedelta(days=1))] * 10
    assert drip(late, 10, day + timedelta(days=1))[1] == 5


# ================= Los votos =================

@pytest.fixture
def fundadores(store):
    """Los 42 rankings de los dos catálogos de la alpha, con sus temporadas reales."""
    with store.pool.connection() as conn:
        for data in catalog.founding()[1:]:
            catalog.load(conn, data)
        rows = conn.execute(
            "SELECT c.slug AS galaxy, r.slug AS topic, array_agg(n.slug::text ORDER BY rc.id) AS candidates "
            "FROM topics r JOIN topic_galaxies c ON c.topic_id = r.id JOIN topic_candidates rc ON rc.topic_id = r.id "
            "JOIN nodes n ON n.id = rc.node_id GROUP BY 1, 2 ORDER BY 1, 2").fetchall()
    return store, rows


def test_every_voting_piece_can_be_finished_without_paying(fundadores, misiones):
    """Un voto por ranking, en una sola temporada, basta para llenar las piezas del voto."""
    store, topics = fundadores
    day = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
    votes = []
    for n, r in enumerate(topics):
        when = int((day + timedelta(days=n)).timestamp())
        # Alguien más ya votó: el primero lleva ventaja y el resto está en cero.
        votes.append(vote(f"o{n}", "rOtro", r["candidates"][0], when - 3600, topic=r["topic"], galaxy=r["galaxy"]))
        votes.append(vote(f"m{n}", ME, r["candidates"][-1], when, topic=r["topic"], galaxy=r["galaxy"]))
    store.ingest(XRPL, votes, None)
    shelf = misiones(ME, "2027-02-28 12:00")
    last = {p["id"]: len(p["stages"]) for p in RULES["pieces"]}
    full = {p["piece"] for p in shelf["pieces"] if p["stage"] == last[p["piece"]]}
    # Diez semanas distintas no caben en 42 días: esa y las del Jury Room van aparte.
    assert full == {"evolve", "arrive", "complete", "open", "climb", "repair", "build"}
    assert by_piece(shelf)["fill"]["stage"] == 5 and by_piece(shelf)["sculpt"]["state"] == "soon"
    assert len(shelf["stamps"]) == len(topics)


def test_a_vote_opens_every_branch(store, magos, misiones):
    before = by_piece(misiones(ME, "2026-07-01 09:00"))
    assert before["evolve"]["state"] == "open" and before["evolve"]["next"] == {"stage": 1, "at": 1, "missing": 1}
    assert before["arrive"]["state"] == "locked" and before["arrive"]["next"] is None
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    after = misiones(ME, "2026-07-02 11:00")
    pieces = by_piece(after)
    assert {k for k, p in pieces.items() if p["state"] == "open"} == {"evolve", "arrive", "climb", "distill", "fill", "read"}
    assert pieces["evolve"]["next"] == {"stage": 2, "at": 6, "missing": 5}
    # Subió por encima de merlin, que iba primero sin votos: la escalera ya cuenta uno.
    assert pieces["climb"]["steps"] == 1
    # La tarjeta sabe qué ranking hizo crecer la pieza, y nunca por quién votó.
    grew = pieces["evolve"]["reached"][0]
    assert (grew["stage"], grew["topic"]["topic"]) == (1, "most-powerful") and "gandalf" not in str(after["pieces"])
    assert after["stamps"][0]["candidate"] == "gandalf" and after["stamps"][0]["votes"] == 1


def test_a_boost_only_speeds_up(store, magos, misiones):
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-07-02 10:00"),
        *[vote(f"P{n}", ME, "gandalf", f"2026-07-02 10:{n + 1:02d}", amount=1_000_000) for n in range(8)],
    ], None)
    kitten = by_piece(misiones(ME, "2026-07-02 12:00"))["evolve"]
    # 1 + 8 × 2 = 17 pasos, pero hoy entran diez.
    assert (kitten["steps"], kitten["waiting"], kitten["stage"]) == (10, 7, 2)
    kitten = by_piece(misiones(ME, "2026-07-03 12:00"))["evolve"]
    assert (kitten["steps"], kitten["waiting"], kitten["stage"]) == (17, 0, 4)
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
    post = forum.comment(me, magos[1], "Gandalf vuelve cuando más falta hace", now=t0)["id"]
    for n, fan in enumerate(fans[1:3]):
        forum.react(fan, post, "good_point", now=t0 + timedelta(hours=n))
    distill = lambda when: by_piece(misiones(ME, when))["distill"]["steps"]  # noqa: E731
    assert distill("2026-07-20 12:00") == 0          # dos personas no bastan
    forum.react(fans[3], post, "convinced", now=t0 + timedelta(hours=5))
    assert distill("2026-07-08 11:00") == 0          # todavía no pasan 48 horas
    assert distill("2026-07-08 13:00") == 1
    # Responderle a alguien nuevo cuenta una vez por persona.
    asks = forum.comment(fans[4], magos[1], "¿Cómo se vota?", now=t0)["id"]
    for n in range(2):
        forum.comment(me, magos[1], f"Así {n}", now=t0 + timedelta(minutes=n + 1), reply_to=asks)
    assert by_piece(misiones(ME, "2026-07-08 13:00"))["help"]["steps"] == 1
    # Participar nunca da votos.
    assert store.wallet_status(ME, magos[1])["votes"] == 1


def test_what_was_earned_is_never_taken_back(store, magos, forum, misiones):  # noqa: F811
    t0 = at("2026-07-06 12:00")
    fans = [enter(forum, f, t0) for f in FANS]
    store.ingest(XRPL, [vote(f"v{n}", f, "merlin", f"2026-07-02 1{n}:00") for n, f in enumerate(FANS)], None)
    post = forum.comment(fans[0], magos[1], "Gandalf vuelve cuando más falta hace", now=t0)["id"]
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


def test_the_slower_pace_takes_nothing_from_who_already_voted(fundadores, misiones):
    """Cinco votos con las etapas de antes dejaron al gatito en su tercera forma.
    Con el ritmo nuevo nada baja: la pieza espera a que sus votos la alcancen."""
    store, topics = fundadores
    old = copy.deepcopy(RULES)
    for piece in old["pieces"]:
        piece["stages"] = BEFORE.get(piece["id"], piece["stages"])
    day = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
    cast = lambda n: vote(f"m{n}", ME, topics[n]["candidates"][-1], int((day + timedelta(hours=n)).timestamp()),  # noqa: E731
                          topic=topics[n]["topic"], galaxy=topics[n]["galaxy"])
    store.ingest(XRPL, [cast(n) for n in range(5)], None)
    seen = stages(misiones(ME, "2027-01-05 00:00", old))
    assert (seen["evolve"], seen["arrive"], seen["climb"]) == (3, 2, 2)
    after = misiones(ME, "2027-01-05 01:00")
    assert stages(after) == seen
    # Quien llega hoy con los mismos cinco votos va más despacio: su gatito apenas nació.
    newcomer = Missions(store.pool, XRPL)._grow(
        {"evolve": [Step(day + timedelta(hours=n)) for n in range(5)]}, {}, day + timedelta(days=1))
    assert newcomer["evolve"]["stage"] == 1
    # La cuarta forma pide ahora 16 votos: con diez más todavía no, con once sí.
    store.ingest(XRPL, [cast(n) for n in range(5, 15)], None)
    assert by_piece(misiones(ME, "2027-01-06 00:00"))["evolve"]["stage"] == 3
    store.ingest(XRPL, [cast(15)], None)
    assert by_piece(misiones(ME, "2027-01-06 01:00"))["evolve"]["stage"] == 4


def test_an_approved_proposal_draws_the_table(store, magos, forum, misiones):  # noqa: F811
    with store.pool.connection() as conn:
        ana = enter(forum, ME, at("2026-07-01 00:00"))
        row = conn.execute("SELECT id FROM topics WHERE slug = 'most-powerful'").fetchone()["id"]
        ronda = conn.execute("INSERT INTO topic_rounds (topic_id, number, opens_at) VALUES (%s, 2, '2026-07-01') "
                             "RETURNING id", (row,)).fetchone()["id"]
        for n, status in enumerate(("approved", "rejected")):
            hilo = conn.execute("INSERT INTO forum_threads (kind, topic_id, title, author_id) "
                                "VALUES ('proposal', %s, %s, %s) RETURNING id", (row, f"Mago {n}", ana["id"])).fetchone()["id"]
            conn.execute("INSERT INTO proposals (round_id, thread_id, name, slug, proposed_by, status, decided_at) "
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
    # Dio un voto y un Boost: el sello cuenta el voto (orden oficial, migración 0120).
    assert (seal["season"], seal["closed"], seal["topics"], seal["votes"]) == (1, "2026-07-01", 1, 1)
    # La estantería del sello es la de ese día, no la de hoy.
    assert seal["shelf"]["evolve"] == 1 and by_piece(shelf)["evolve"]["stage"] == 3


def test_only_the_owner_sees_the_shelf(store, magos, forum):  # noqa: F811
    store.ingest(XRPL, [vote("A", PRACTICE, "gandalf", "2026-07-02 10:00")], None)
    client = TestClient(create_app(store, forum=forum))
    assert client.get("/jury-room/account/missions").status_code == 401
    token = client.post("/jury-room/sign-in/practice", json={"address": PRACTICE}).json()["token"]
    mine = client.get("/jury-room/account/missions?lang=es", headers={"Authorization": f"Bearer {token}"}).json()
    assert mine["stamps"][0]["candidate"] == "gandalf"
    # Las reglas son de todos y no dicen nada de nadie.
    rules = client.get("/missions?v=2").json()
    assert len(rules["pieces"]) == 14 and "_nota" not in rules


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
