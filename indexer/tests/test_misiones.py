"""Las misiones coleccionistas (missions.py, docs/MISIONES.md), contra PostgreSQL de verdad."""

import copy
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import catalog
from voteranking_indexer.api import create_app
from voteranking_indexer.follows import Follows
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


# Las etapas que pedía cada pieza antes del 27 de diciembre de 2026, cuando contaba votos.
BEFORE = {
    "evolve": [1, 6, 11, 16, 21, 26, 31, 36, 41], "arrive": [1, 9, 14, 20, 25, 34, 40],
    "complete": [1, 3, 5, 7, 9, 10], "open": [1, 4, 7, 10], "climb": [1, 8, 13, 18, 23, 28, 33, 38],
    "repair": [1, 6, 11, 17, 23], "build": [1, 2, 4, 5, 6, 7, 8], "design": [1, 2, 4, 8],
    "cook": [1, 2, 4, 6, 10], "read": [1, 6, 11, 17, 23, 30],
}


def test_the_new_numbers_keep_every_form():
    """Los números que aprobó Juan el 27 de diciembre de 2026 ("Tres por semana"). Ninguna
    pieza cambia de número de formas ni pide más que antes, y ningún Boost aparece en ellas."""
    stages_of = {p["id"]: p["stages"] for p in RULES["pieces"]}
    assert (RULES["topics_per_week"], RULES["changes_per_week"]) == (3, 2)
    for pid, old in BEFORE.items():
        assert len(old) == len(stages_of[pid]) and all(new <= was for new, was in zip(stages_of[pid], old)), pid
    assert "boost" not in json.dumps({k: v for k, v in RULES.items() if k != "_nota"})


def test_the_web_uses_the_same_rules():
    ours = ROOT / "indexer" / "voteranking_indexer" / "misiones.json"
    assert json.loads(WEB_COPY.read_text("utf-8")) == json.loads(ours.read_text("utf-8")), (
        "Copia las reglas a la web: cp indexer/voteranking_indexer/misiones.json frontend/lib/misiones/reglas.json")


def test_what_passes_the_daily_limit_arrives_the_next_days():
    day = at("2027-01-10 15:00")
    credits, waiting = drip([Step(day + timedelta(minutes=n), n) for n in range(25)], 10, day + timedelta(hours=2))
    assert (len(credits), waiting) == (10, 15)
    credits, waiting = drip([Step(day + timedelta(minutes=n), n) for n in range(25)], 10, day + timedelta(days=2))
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


def when(day: datetime) -> int:
    return int(day.timestamp())


def step(p: dict, piece: str) -> int:
    return by_piece(p)[piece]["steps"]


def test_voting_in_everything_at_once_is_three_topics_that_week(fundadores, misiones):
    """Lo que cuenta es seguir temas: quien vota en los 42 la misma tarde lleva tres."""
    store, topics = fundadores
    day = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
    store.ingest(XRPL, [vote(f"m{n}", ME, r["candidates"][-1], when(day) + n, topic=r["topic"], galaxy=r["galaxy"])
                        for n, r in enumerate(topics)], None)
    shelf = misiones(ME, "2027-01-05 00:00")
    assert (step(shelf, "evolve"), step(shelf, "arrive"), step(shelf, "fill")) == (3, 0, 1)
    assert len(shelf["stamps"]) == len(topics)  # los sellos sí son de cada tema


def test_following_three_topics_every_week_finishes_the_first_piece_in_a_season(fundadores, misiones, forum):  # noqa: F811
    """Evolucionar se completa siguiendo tres temas por semana, sin un voto más ni un pago:
    14 semanas, como decía la simulación de la propuesta."""
    store, topics = fundadores
    me = enter(forum, ME, at("2026-12-01 00:00"))
    follows = Follows(store.pool, XRPL, RULES["topics_per_week"])
    front = [t for t in topics if t["topic"] in ("best-consensus", "best-dessert", "most-fascinating-planet")]
    assert len(front) == 3
    day = datetime(2026, 12, 7, 12, tzinfo=timezone.utc)
    for week in range(14):
        now = day + timedelta(weeks=week)
        if week in (0, 12):  # cada temporada pide su propio voto: la segunda empieza el 1 de marzo de 2027
            store.ingest(XRPL, [vote(f"v{week}-{n}", ME, t["candidates"][0], when(now) - 3600 + n, topic=t["topic"], galaxy=t["galaxy"])
                                for n, t in enumerate(front)], None)
        for t in front:
            done = follows.follow(me, t["topic"], now)
            assert done["added"] is (week not in (0, 12)) and done["followed"] and done["counted"] <= 3
    shelf = Missions(store.pool, XRPL).shelf(me, day + timedelta(weeks=13, hours=1))
    pieces = by_piece(shelf)
    assert pieces["evolve"]["steps"] == 42 and pieces["evolve"]["next"] is None
    # Cada tema cuenta en Llegar a la segunda semana y en Completar a la cuarta, otra vez en cada temporada.
    assert (pieces["arrive"]["steps"], pieces["complete"]["steps"], pieces["fill"]["steps"]) == (6, 3, 14)


def test_a_vote_opens_every_branch(store, magos, misiones):
    before = by_piece(misiones(ME, "2026-07-01 09:00"))
    assert before["evolve"]["state"] == "open" and before["evolve"]["next"] == {"stage": 1, "at": 1, "missing": 1}
    assert before["arrive"]["state"] == "locked" and before["arrive"]["next"] is None
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    after = misiones(ME, "2026-07-02 11:00")
    pieces = by_piece(after)
    assert {k for k, p in pieces.items() if p["state"] == "open"} == {"evolve", "arrive", "climb", "distill", "fill", "read"}
    assert pieces["evolve"]["next"] == {"stage": 2, "at": 6, "missing": 5}
    # Subió por encima de merlin con su propio voto: eso no cuenta como subir.
    assert pieces["climb"]["steps"] == 0
    # La tarjeta sabe qué ranking hizo crecer la pieza, y nunca por quién votó.
    grew = pieces["evolve"]["reached"][0]
    assert (grew["stage"], grew["topic"]["topic"]) == (1, "most-powerful") and "gandalf" not in str(after["pieces"])
    assert after["stamps"][0]["candidate"] == "gandalf" and after["stamps"][0]["votes"] == 1


def test_a_boost_moves_no_piece(store, magos, misiones):
    """Palabras de Juan (27 dic 2026) sobre los Boosts en las piezas: "Ya no suman"."""
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    alone = {p["piece"]: (p["steps"], p["stage"], p["waiting"]) for p in misiones(ME, "2026-07-20 12:00")["pieces"]}
    store.ingest(XRPL, [vote(f"P{n}", ME, "gandalf", f"2026-07-{n + 3:02d} 10:00", amount=1_000_000) for n in range(10)], None)
    shelf = misiones(ME, "2026-07-20 12:00")
    assert {p["piece"]: (p["steps"], p["stage"], p["waiting"]) for p in shelf["pieces"]} == alone
    # El sello del tema cuenta votos, y un Boost no es un voto.
    assert shelf["stamps"][0]["votes"] == 1


def test_moving_your_vote_is_following_like_staying(store, magos, misiones, forum):  # noqa: F811
    store.ingest(XRPL, [vote("A", ME, "gandalf", "2026-07-02 10:00"),
                        vote("O", "rOtro", "gandalf", "2026-07-02 10:00"),
                        vote("B", ME, "dumbledore", "2026-07-10 10:00", move=True),
                        vote("P", "rOtro", "merlin", "2026-07-10 10:00", move=True)], None)
    other = enter(forum, "rOtro", at("2026-07-02 00:00"))
    moved = misiones(ME, "2026-07-10 12:00")
    assert (step(moved, "evolve"), step(moved, "arrive"), step(moved, "fill")) == (2, 1, 2)
    assert moved["stamps"][0]["candidate"] == "dumbledore" and moved["stamps"][0]["votes"] == 1
    assert step(Missions(store.pool, XRPL).shelf(other, at("2026-07-10 12:00")), "evolve") == 2


def test_climbing_is_thanks_to_the_others(store, magos, misiones):
    store.ingest(XRPL, [
        vote("O", "rOtro", "merlin", "2026-07-02 08:00"),
        vote("Q", "rOtra", "merlin", "2026-07-02 09:00"),
        vote("A", ME, "gandalf", "2026-07-02 10:00"),
        vote("B", "rUna", "gandalf", "2026-07-03 10:00"),
    ], None)
    assert step(misiones(ME, "2026-07-02 12:00"), "climb") == 0
    # Con los votos de otros pasa a merlin: sube, una vez por tema y temporada.
    store.ingest(XRPL, [vote("C", "rDos", "gandalf", "2026-07-04 10:00")], None)
    assert step(misiones(ME, "2026-07-04 12:00"), "climb") == 1
    store.ingest(XRPL, [vote("D", "rTres", "merlin", "2026-07-05 10:00"), vote("E", "rSeis", "merlin", "2026-07-05 11:00"),
                        vote("F", "rSiete", "gandalf", "2026-07-06 10:00"), vote("G", "rOcho", "gandalf", "2026-07-06 11:00")], None)
    assert step(misiones(ME, "2026-07-07 12:00"), "climb") == 1


def test_repairing_is_staying_with_one_that_is_not_first(store, magos, misiones, forum):  # noqa: F811
    store.ingest(XRPL, [vote("O", "rOtro", "merlin", "2026-07-02 08:00"), vote("Q", "rOtra", "merlin", "2026-07-02 09:00"),
                        vote("A", ME, "gandalf", "2026-07-02 10:00")], None)
    me, them = enter(forum, ME, at("2026-07-02 00:00")), enter(forum, "rOtro", at("2026-07-02 00:00"))
    follows, missions = Follows(store.pool, XRPL, 3), Missions(store.pool, XRPL)
    assert step(misiones(ME, "2026-07-03 00:00"), "repair") == 0  # la semana del voto no es quedarse
    for who in (me, them):
        assert follows.follow(who, "most-powerful", at("2026-07-08 10:00"))["added"]
    assert step(misiones(ME, "2026-07-08 12:00"), "repair") == 1
    assert step(missions.shelf(them, at("2026-07-08 12:00")), "repair") == 0  # el suyo va primero
    # La semana en que se cambia a otro no se queda con nadie.
    store.ingest(XRPL, [vote("B", ME, "dumbledore", "2026-07-15 10:00", move=True)], None)
    assert step(misiones(ME, "2026-07-15 12:00"), "repair") == 1


def test_a_party_day_is_near_the_start_or_the_end_of_a_season(store, magos, misiones, forum):  # noqa: F811
    store.ingest(XRPL, [
        vote("A", ME, "gandalf", "2026-06-10 10:00"),            # a media temporada
        vote("B", ME, "gandalf", "2026-06-25 10:00", amount=1_000_000),  # un Boost no es venir
        vote("D", ME, "gandalf", "2026-07-02 10:00"),            # primera semana de la siguiente
    ], None)
    # Decir "sigo" en la última semana sí es venir a la fiesta.
    assert Follows(store.pool, XRPL, 3).follow(enter(forum, ME, at("2026-06-01 00:00")), "most-powerful", at("2026-06-24 18:00"))["added"]
    shelf = misiones(ME, "2026-06-20 00:00")
    assert shelf["party"] == {"starts_at": "2026-06-24T00:00:00Z", "ends_at": "2026-07-01T00:00:00Z", "on": False}
    assert by_piece(misiones(ME, "2026-07-03 00:00"))["cook"]["steps"] == 2
    assert misiones(ME, "2026-07-03 00:00")["party"]["on"] is True


# ================= El paso: una pieza por semana, dos en toda la estantería =================

def grown(steps: dict, now: str, floor: dict | None = None) -> dict:
    """La estantería que sale de unos pasos puestos a mano."""
    return Missions(None, XRPL)._grow({k: [Step(at(d)) for d in days] for k, days in steps.items()}, floor or {}, at(now))


def test_at_most_two_pieces_change_each_week():
    monday = [f"2027-01-0{d} 10:00" for d in (4, 5, 6, 7, 8)]
    steps = {"evolve": monday + ["2027-01-08 11:00"], "arrive": monday, "climb": monday, "fill": monday[:2]}
    first = grown(steps, "2027-01-10 23:00")
    # Nacer no hace fila: las cuatro nacieron. Una pieza que nació esta semana ya no cambia en ella,
    # y Evolucionar tampoco, aunque ya junte lo suyo.
    assert {k: p["stage"] for k, p in first.items() if p["stage"]} == {"evolve": 1, "arrive": 1, "climb": 1, "fill": 1}
    assert first["evolve"]["ready"] and first["arrive"]["ready"] and not first["distill"]["ready"]
    # Al empezar cada semana pasan dos, primero las que van antes en el árbol.
    order = {}
    for week, day in enumerate(("2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01")):
        order[week] = {k: p["stage"] for k, p in grown(steps, f"{day} 00:00").items() if p["stage"]}
    assert order[0] == {"evolve": 2, "arrive": 2, "climb": 1, "fill": 1}
    assert order[1] == {"evolve": 2, "arrive": 3, "climb": 2, "fill": 1}
    # Nada se pierde: con el tiempo todas llegan a donde les alcanza.
    late = {k: p["stage"] for k, p in grown(steps, "2027-06-01 00:00").items() if p["stage"]}
    assert late == {"evolve": 2, "arrive": 5, "climb": 5, "fill": 2}
    # Y cada fecha es la de su semana, con dos cambios a lo más en cada una.
    changes = {}
    for p in grown(steps, "2027-06-01 00:00").values():
        for stage, r in p["reached"].items():
            if stage > 1:
                changes.setdefault(r["at"].isocalendar()[:2], []).append(p["piece"])
    assert all(len(some) == len(set(some)) <= 2 for some in changes.values())


def test_looking_often_or_seldom_gives_the_same_shelf():
    """Las etapas se guardan al mirar. Mirar cada día no adelanta ni atrasa nada."""
    steps = {"evolve": [f"2027-01-{d:02d} 10:00" for d in range(4, 28)], "arrive": [f"2027-01-{d:02d} 09:00" for d in range(5, 12)],
             "climb": ["2027-01-06 10:00", "2027-01-13 10:00", "2027-01-14 10:00"], "read": [f"2027-01-{d:02d} 08:00" for d in range(4, 15)]}
    floor: dict = {}
    for n in range(60):
        now = at("2027-01-04 23:00") + timedelta(days=n)
        seen = Missions(None, XRPL)._grow({k: [Step(at(d)) for d in days] for k, days in steps.items()}, floor, now)
        floor = {k: dict(p["reached"]) for k, p in seen.items() if p["reached"]}
    once = grown(steps, "2027-03-04 23:00")
    assert floor == {k: dict(p["reached"]) for k, p in once.items() if p["reached"]}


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


def test_the_new_count_takes_nothing_from_who_already_voted(fundadores, misiones):
    """Seis votos con las reglas de antes dejaron al gatito en su segunda forma. Con la cuenta
    por semanas son tres pasos, y nada baja: la pieza espera a que la alcancen."""
    store, topics = fundadores
    day = datetime(2026, 12, 24, 17, tzinfo=timezone.utc)
    store.ingest(XRPL, [vote(f"m{n}", ME, topics[n]["candidates"][-1], when(day) + 60 * n, topic=topics[n]["topic"], galaxy=topics[n]["galaxy"])
                        for n in range(6)], None)
    misiones(ME, "2026-12-24 16:00")
    with store.pool.connection() as conn:  # lo que ya tenía guardado, con las reglas de antes
        who = conn.execute("SELECT id FROM forum_members WHERE address = %s", (ME,)).fetchone()["id"]
        for piece, stage in (("evolve", 1), ("evolve", 2), ("arrive", 1), ("climb", 1), ("fill", 1)):
            conn.execute("INSERT INTO fan_stages (member_id, piece, stage, reached_at) VALUES (%s, %s, %s, %s)",
                         (who, piece, stage, day + timedelta(minutes=5)))
    shelf = misiones(ME, "2026-12-27 06:00")
    assert stages(shelf) == {"evolve": 2, "arrive": 1, "climb": 1, "fill": 1}
    assert by_piece(shelf)["evolve"]["next"] == {"stage": 3, "at": 11, "missing": 5}
    assert len(shelf["stamps"]) == 6


def test_backing_a_proposal_counts_when_it_gets_in(store, magos, forum, misiones):  # noqa: F811
    """Construir: postulados de otros que apoyó y entraron. De cada ronda, los dos primeros
    apoyos; el propio no cuenta, ni apoyar uno que ya estaba aprobado."""
    me, ana = enter(forum, ME, at("2026-07-01 00:00")), enter(forum, FANS[1], at("2026-07-01 00:00"))
    with store.pool.connection() as conn:
        topic = conn.execute("SELECT id FROM topics WHERE slug = 'most-powerful'").fetchone()["id"]
        ronda = conn.execute("INSERT INTO topic_rounds (topic_id, number, opens_at) VALUES (%s, 2, '2026-07-01') RETURNING id",
                             (topic,)).fetchone()["id"]

        def proposal(n: int, by: dict, status: str, supported: str) -> None:
            hilo = conn.execute("INSERT INTO forum_threads (kind, topic_id, title, author_id) VALUES ('proposal', %s, %s, %s) RETURNING id",
                                (topic, f"Mago {n}", by["id"])).fetchone()["id"]
            pid = conn.execute("INSERT INTO proposals (round_id, thread_id, name, slug, proposed_by, status, decided_at) "
                               "VALUES (%s, %s, %s, %s, %s, %s, '2026-07-05') RETURNING id",
                               (ronda, hilo, f"Mago {n}", f"mago-{n}", by["id"], status)).fetchone()["id"]
            conn.execute("INSERT INTO proposal_supports (proposal_id, member_id, created_at) VALUES (%s, %s, %s)", (pid, me["id"], supported))

        proposal(1, me, "approved", "2026-07-02")    # el suyo
        proposal(2, ana, "approved", "2026-07-06")   # ya estaba aprobado
        proposal(3, ana, "approved", "2026-07-03")   # el primero
        proposal(4, ana, "rejected", "2026-07-03 01:00")  # el segundo, que no entró
        proposal(5, ana, "approved", "2026-07-03 02:00")  # el tercero ya no cuenta
    assert step(misiones(ME, "2026-07-07 00:00"), "build") == 1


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
    assert seal["shelf"]["evolve"] == 1 and seal["shelf"]["fill"] == 1 and by_piece(shelf)["fill"]["stage"] == 2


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


def test_a_boost_lifts_nobody(store, magos, misiones):
    """Subir y Reparar leen el orden oficial, que sale solo de los votos gratis."""
    store.ingest(XRPL, [vote("O", "rOtro", "merlin", "2026-07-02 08:00"), vote("Q", "rOtra", "merlin", "2026-07-02 09:00"),
                        vote("A", ME, "gandalf", "2026-07-02 10:00"), vote("U", "rUna", "gandalf", "2026-07-02 11:00"),
                        vote("K", "rUna", "gandalf", "2026-07-03 10:00", amount=1000), vote("L", "rUna", "gandalf", "2026-07-03 11:00", amount=4000)], None)
    assert step(misiones(ME, "2026-07-04 12:00"), "climb") == 0
    store.ingest(XRPL, [vote("C", "rDos", "gandalf", "2026-07-05 10:00")], None)
    assert step(misiones(ME, "2026-07-05 12:00"), "climb") == 1
