"""Lo público en la memoria del lector, para que la base duerma (public_memory.py, docs/DATOS_EN_RED.md, sección 6).

Lo que más importa aquí: un voto o un cambio se ve enseguida, y nada de una persona se guarda."""

from datetime import datetime, timezone

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import public_memory as pm
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum
from voteranking_indexer.public_memory import Keeper, PublicMemory
from voteranking_indexer.traduccion import Translations

from conftest import vote

XRPL = "xrpl-testnet"
ADMIN, ANA = "rPracticaJefeXXXXXXXXXXXXXXXXX", "rPracticaFanAXXXXXXXXXXXXXXXXX"


class Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def clock():
    return Clock()


@pytest.fixture
def awake(pool, monkeypatch):
    """Cuántas veces se usó la base."""
    used, connection = [], pool.connection
    monkeypatch.setattr(pool, "connection", lambda *a, **k: used.append(1) or connection(*a, **k))
    return used


@pytest.fixture
def site(store, magos, pool, clock, monkeypatch):
    """El servidor con la memoria encendida, ya asentado, y el reloj en la mano."""
    for cls in (PublicMemory, Keeper, Translations):
        monkeypatch.setattr(cls.__init__, "__defaults__",
                            tuple(clock if d is pm.time.monotonic else d for d in cls.__init__.__defaults__))
    forum = Forum(pool, practice_login=True, admin_wallets=(ADMIN,))
    # Sin el caché de un minuto de encima (cache.py): así se ve solo lo que hace la memoria.
    settings = Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5,
                        cache_seconds=0, memory_seconds=3600, social="1")
    client = TestClient(create_app(store, settings, forum=forum, remember=True))
    client.forum = forum
    clock.now += pm.SETTLING_SECONDS
    return client


def enter(site, address: str) -> dict:
    with site.forum.pool.connection() as conn:
        opened = site.forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))
    return {"Authorization": f"Bearer {opened['token']}"}


def votes_of(site, candidate: str, path: str = "/topics/most-powerful") -> int:
    return {r["candidate"]: r["votes"] for r in site.get(path).json()}[candidate]


# ---- La base duerme ----

def test_after_the_first_time_nobody_wakes_the_database(site, awake):
    pages = ["/topics", "/home", "/trends", "/timeline", "/everyone", "/network", "/past-votes", "/fans", "/search?q=mer",
             "/topics/most-powerful", "/topics/most-powerful?view=alltime", "/topics/most-powerful/info",
             "/topics/most-powerful/history", "/topics/most-powerful/radar", "/jury-room/threads", "/jury-room/duel",
             "/jury-room/topics/most-powerful/comments", "/jury-room/topics/most-powerful/defenses",
             "/jury-room/topics/most-powerful/cycle", f"/identities?wallets={ANA}", "/jury-room/account/tastes",
             "/jury-room/config", "/jury-room/me", "/config", "/health"]
    first = {p: site.get(p) for p in pages}
    assert {p: r.status_code for p, r in first.items() if r.status_code != 200} == {}
    awake.clear()
    assert {p for p in pages if site.get(p).json() != first[p].json()} == set()
    assert awake == []


def test_six_languages_cost_one_read(site, awake):
    for lang in ("en", "es", "ja", "ko", "pt", "de"):
        site.get(f"/topics?lang={lang}")  # baja las traducciones de cada idioma, una vez
    site.get("/topics/most-powerful?lang=en")
    awake.clear()
    for lang in ("es", "ja", "ko", "pt", "de"):
        assert site.get(f"/topics/most-powerful?lang={lang}").status_code == 200
    assert awake == []


def test_reading_ahead_covers_what_a_first_visit_asks(site, awake):
    """Lo que piden la portada, el mapa y un tema, tal como lo piden. Si una página pregunta otra cosa,
    su primera visita de cada hora despierta la base: se agrega en `front_reads` (api.py)."""
    assert site.app.state.keeper.step() > 0
    awake.clear()
    for path in ("/home?lang=es", "/trends?days=7&limit=6&lang=es", "/trends?days=7&limit=24", "/timeline", "/timeline?limit=1000",
                 "/topics?lang=ja", "/everyone", "/network?lang=de", "/fans?by=overall&period=season", "/past-votes?limit=24",
                 "/topics/most-powerful/info", "/topics/most-powerful?view=today", "/topics/most-powerful/history",
                 "/topics/most-powerful/radar?view=today", "/jury-room/topics/most-powerful/comments?limit=20",
                 "/jury-room/topics/most-powerful/defenses", "/jury-room/topics/most-powerful/cycle", "/jury-room/duel",
                 "/jury-room/threads?galaxy=wizards&topic=most-powerful&limit=3",
                 "/jury-room/threads?sort=active&limit=24&comments=1"):
        assert site.get(path).status_code == 200 and awake == [], path


def test_off_it_reads_the_database_every_time(store, magos, awake):
    """Con el lector en otro proceso nadie avisa aquí de un voto: ahí no se guarda nada."""
    on = Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5, cache_seconds=0)
    for app in (create_app(store, on), create_app(store, Settings(**{**vars(on), "memory_seconds": 0}), remember=True)):
        assert not app.state.public_memory.on
        site = TestClient(app)
        site.get("/topics/most-powerful")
        awake.clear()
        site.get("/topics/most-powerful")
        assert awake


# ---- Un voto y un cambio se ven enseguida ----

def test_a_vote_is_seen_in_the_next_read(site, store):
    everywhere = ("/topics/most-powerful", "/topics/most-powerful?view=alltime")
    assert [votes_of(site, "merlin", p) for p in everywhere] == [0, 0]
    site.get("/everyone"), site.get("/timeline"), site.get("/topics")
    store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-08-01 10:00")], 500)
    assert [votes_of(site, "merlin", p) for p in everywhere] == [1, 1]
    assert len(site.get("/timeline").json()) == 1
    assert site.get("/topics").json()[0]["votes"] == 1


def test_a_vote_that_lands_during_a_read_is_not_lost(site, store, monkeypatch):
    """La lectura empezó antes del voto y trae lo de antes: se entrega, pero no se guarda."""
    ranking = store.ranking

    def slow(*args):
        rows = ranking(*args)
        if not store.version:
            store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-08-01 10:00")], 500)
        return rows

    slow.__qualname__ = "Store.ranking"
    monkeypatch.setattr(store, "ranking", slow)
    assert votes_of(site, "merlin") == 0
    assert votes_of(site, "merlin") == 1


def test_the_version_goes_up_only_once_the_change_is_saved(store, magos, pool, monkeypatch):
    """Si subiera antes, quien lee en ese instante guardaría lo viejo como si fuera nuevo."""
    seen, rebuild = [], store._rebuild
    monkeypatch.setattr(store, "_rebuild", lambda conn: (rebuild(conn), seen.append(store.version))[0])
    before = store.version
    store.rebuild()
    assert seen == [before] and store.version > before
    store.record_vote(vote("A", "w1", "merlin", "2026-08-01 10:00"))
    after = store.version
    assert after == before + 2
    store.forget_chain()
    assert store.version > after


def test_what_is_written_in_the_jury_room_is_seen_at_once(site):
    comments = "/jury-room/topics/most-powerful/comments"
    assert site.get(comments).json()["count"] == 0
    ana, boss = enter(site, ANA), enter(site, ADMIN)
    said = site.post(comments, headers=ana, json={"body": "Merlin, of course"})
    assert said.status_code == 200, said.text
    assert [c["body"] for c in site.get(comments).json()["comments"]] == ["Merlin, of course"]
    # Borrarlo también: nadie lo sigue leyendo de la memoria.
    site.delete(f"/jury-room/posts/{said.json()['id']}", headers=ana)
    assert "Merlin, of course" not in site.get(comments).text
    opened = site.post("/jury-room/threads", headers=ana, json={"kind": "discussion", "title": "A thread", "body": "Hello"})
    assert [t["title"] for t in site.get("/jury-room/threads").json()] == ["A thread"]
    thread = f"/jury-room/threads/{opened.json()['id']}"
    assert site.get(thread).status_code == 200
    hidden = site.post("/jury-room/moderation", headers=boss, json={"target_kind": "thread", "target_id": opened.json()["id"],
                                                                     "action": "hide", "reason": "test"})
    assert hidden.status_code == 200, hidden.text
    assert site.get(thread).status_code == 404 and site.get("/jury-room/threads").json() == []


def test_nothing_of_a_person_is_kept(site, awake):
    comments = "/jury-room/topics/most-powerful/comments"
    ana = enter(site, ANA)
    site.post(comments, headers=ana, json={"body": "Merlin, of course"})
    mine, anyones = site.get(comments, headers=ana).json(), site.get(comments).json()
    assert mine["comments"][0]["mine"] is True and not anyones["comments"][0]["mine"]
    kept = {k[0] for k in site.app.state.public_memory._items}
    for path in ("/jury-room/me", "/jury-room/account/votes", "/jury-room/account/missions", "/jury-room/account/profile",
                 "/topics/most-powerful/wallet/w1", f"/votes/{XRPL}/{'A' * 64}"):
        site.get(path, headers=ana)
    assert {k[0] for k in site.app.state.public_memory._items} == kept
    # Con sesión se lee siempre de la base.
    awake.clear()
    site.get(comments, headers=ana)
    assert awake


def test_closing_the_public_page_is_seen_at_once(site, pool):
    ana = enter(site, ANA)
    card = lambda: site.get(f"/identities?wallets={ANA}").json()["identities"][ANA]  # noqa: E731
    assert "profile" not in card()
    assert site.post("/jury-room/account/profile", headers=ana, json={"open": True}).status_code == 200
    assert "profile" in card()
    site.post("/jury-room/account/profile", headers=ana, json={"open": False})
    assert "profile" not in card()


def test_whoever_changes_what_they_receive_does_not_change_what_is_kept(pool, clock):
    memory = PublicMemory(pool, 3600, lambda: (0,), clock=clock)

    def read() -> dict:
        return {"rows": [1, 2]}

    clock.now += pm.SETTLING_SECONDS
    memory(read)["rows"].append(3)
    memory(read)["rows"].append(4)
    assert memory(read) == {"rows": [1, 2]} and memory.reads == 1


# ---- Lo que cambia con la hora ----

def _plan(pool, sql: str, *args) -> None:
    with pool.connection() as conn:
        conn.execute(sql, args)


def test_a_new_season_is_seen_when_it_starts_and_not_an_hour_later(site, pool, clock):
    running = lambda: site.get("/topics/most-powerful/history").json()["season"]  # noqa: E731
    _plan(pool, "UPDATE seasons SET ends_at = now() + interval '20 minutes' WHERE number = 2")
    _plan(pool, "INSERT INTO seasons (topic_id, number, starts_at) SELECT topic_id, 3, ends_at FROM seasons WHERE number = 2")
    assert running() == 2
    # Pasan los veinte minutos: en la base se adelanta la fecha y aquí el reloj.
    _plan(pool, "UPDATE seasons SET ends_at = now() - interval '1 second' WHERE number = 2; "
                "UPDATE seasons SET starts_at = now() - interval '1 second' WHERE number = 3")
    clock.now += 19 * 60
    assert running() == 2  # todavía no es la hora: sale de la memoria
    clock.now += 61
    assert running() == 3


def test_the_next_date_covers_every_kind_of_date(pool, magos, clock):
    memory = PublicMemory(pool, 3600, lambda: (0,), clock=clock)
    until = lambda: memory._deadline_for((object(),)) - clock.now  # noqa: E731
    assert until() == float("inf")
    _plan(pool, "UPDATE topic_candidates SET retired_at = now() + interval '5 hours' WHERE id = (SELECT min(id) FROM topic_candidates)")
    assert until() == pytest.approx(5 * 3600, abs=5)
    _plan(pool, "INSERT INTO topic_rounds (topic_id, number, opens_at, closes_at) SELECT id, 1, now() - interval '1 hour', "
                "now() + interval '4 hours' FROM topics")
    assert until() == pytest.approx(4 * 3600, abs=5)
    _plan(pool, "UPDATE seasons SET ends_at = now() + interval '3 hours' WHERE number = 2")
    assert until() == pytest.approx(3 * 3600, abs=5)


def test_the_home_keeps_counting_the_last_ten_minutes(pool, clock):
    """Mientras haya votos recientes se lee cada minuto; cuando ya no, puede esperar."""
    recent, memory = [1], None

    def home() -> dict:
        return {"votes_last_10m": recent[0]}

    memory = PublicMemory(pool, 3600, lambda: (0,), moving={home: lambda h: h["votes_last_10m"] > 0}, clock=clock)
    clock.now += pm.SETTLING_SECONDS
    memory(home)
    clock.now += 61
    recent[0] = 0
    assert memory(home)["votes_last_10m"] == 0 and memory.reads == 2
    clock.now += 1800
    memory(home)
    assert memory.reads == 2


def test_just_started_nothing_is_kept_more_than_a_minute(pool, clock):
    """Al publicar, el servidor anterior todavía puede recibir un comentario que aquí no se sabe."""
    memory = PublicMemory(pool, 3600, lambda: (0,), clock=clock)
    read = lambda: 1  # noqa: E731
    memory(read), memory(read)
    assert memory.reads == 1
    clock.now += 61
    memory(read)
    assert memory.reads == 2


def test_the_hour_is_the_limit_even_if_nobody_renews(site, awake, clock):
    site.get("/topics")
    clock.now += 3600 * pm.LATE - 1
    awake.clear()
    site.get("/topics")
    assert awake == []
    clock.now += 2
    site.get("/topics")
    assert awake


def test_memory_has_a_limit(pool, clock):
    memory = PublicMemory(pool, 3600, lambda: (0,), clock=clock, max_bytes=1000, max_entries=4)

    def read(n: int) -> str:
        return "x" * 300

    for n in range(6):
        memory(read, n)
    assert memory._bytes == sum(len(k.body) for k in memory._items.values()) <= 1000
    assert [k[1] for k in memory._items] == [(3,), (4,), (5,)]


# ---- Guardar la hora no es un cambio; leer por adelantado ----

def test_saving_the_progress_of_the_hour_does_not_discard_anything(pool, magos):
    from voteranking_indexer.engine import Rules
    from voteranking_indexer.store import Store

    store = Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=3600), cursor_save_seconds=0)
    store.ingest(XRPL, [], 400)
    version, beats = store.version, store.beats
    store.ingest(XRPL, [], 401)
    assert (store.version, store.beats) == (version, beats + 1)
    store.ingest(XRPL, [vote("A", "w1", "merlin", "2026-08-01 10:00")], 402)
    assert store.version > version


class Site:
    """Lo mínimo para ver cuándo decide leer por adelantado."""

    def __init__(self, pool, clock) -> None:
        self.version, self.beats, self.read = 0, 0, []
        self.memory = PublicMemory(pool, 3600, lambda: (self.version,), clock=clock)
        self.keeper = Keeper(self.memory, lambda: [(self.topic, (n,), {}) for n in range(3)], lambda: self.beats, clock=clock)

    def topic(self, n: int) -> int:
        self.read.append(n)
        return n


def test_it_reads_ahead_when_things_are_quiet_and_once_an_hour(pool, clock):
    site = Site(pool, clock)
    step = site.keeper.step
    assert step() is None  # recién arrancado, todavía no
    clock.now += pm.SETTLING_SECONDS
    assert step() == 3 and step() is None
    clock.now += pm.GAP_SECONDS
    site.version += 1  # un voto: se espera a que se calme
    assert step() is None
    clock.now += pm.QUIET_SECONDS
    assert step() == 3 and step() is None
    # Otro voto enseguida: no se lee todo por cada uno.
    site.version += 1
    step()
    clock.now += pm.QUIET_SECONDS + 1
    assert step() is None
    clock.now += pm.GAP_SECONDS
    assert step() == 3
    # La vuelta de la hora, aunque nadie haya escrito. Y lo que alguien pidió también se lee.
    site.memory(site.topic, 77)
    site.beats += 1
    assert step() == 4 and step() is None and site.read[-1] == 77
    # Nadie lo volvió a pedir en un día: ya no.
    clock.now += pm.RECENT_SECONDS + 1
    site.beats += 1
    assert step() == 3


def test_a_vote_in_the_middle_stops_reading_ahead(pool, clock):
    site = Site(pool, clock)
    clock.now += pm.SETTLING_SECONDS
    topic = site.topic

    def voted(n: int) -> int:
        site.version += n == 1
        return topic(n)

    site.topic = voted
    assert site.keeper.step() is None and site.read == [0, 1]
    site.topic = topic
    assert site.keeper.step() is None
    clock.now += pm.QUIET_SECONDS + 1
    assert site.keeper.step() == 3


def test_if_the_database_does_not_answer_it_waits_and_the_pages_go_on(pool, clock, monkeypatch):
    site = Site(pool, clock)
    clock.now += pm.SETTLING_SECONDS
    topic = site.topic

    def down(n: int) -> int:
        raise psycopg.OperationalError("quota")

    site.topic = down
    turns = iter([False, False, True])
    monkeypatch.setattr(site.keeper.stopping, "wait", lambda _s: next(turns))
    site.keeper.run()  # no se cae
    site.topic = topic
    assert site.keeper.step() is None and site.read == []
    clock.now += pm.RETRY_SECONDS
    assert site.keeper.step() == 3
    assert site.memory._turns == {}  # una lectura que falla no deja a nadie esperando


# ---- Las traducciones y el duelo ----

def test_translations_stay_another_hour_without_downloading_them_again(pool, magos, awake, clock):
    tr = Translations(pool, clock=clock)
    tr.load([{"source": "Which wizard is the most powerful?", "source_lang": "en", "lang": "es", "text": "¿Qué mago?"}])
    tr.stay()
    clock.now += 3600
    awake.clear()
    title = {"title": "Which wizard is the most powerful?"}
    assert tr.localize(title, "es")["title"] == "¿Qué mago?" and awake == []
    tr.stay()
    assert len(awake) == 2  # si cambiaron, y los idiomas del catálogo; no las seis tablas
    # Alguien la corrigió directamente en la base: se nota en la siguiente vuelta.
    _plan(pool, "UPDATE translations SET text = '¿Cuál mago?', updated_at = now() + interval '1 second'")
    tr.stay()
    assert tr.localize(title, "es")["title"] == "¿Cuál mago?"


def test_a_duel_that_opens_is_in_the_list_of_conversations(site, pool, clock):
    enter(site, ADMIN)
    site.app.state.public_memory.renew()
    assert site.get("/jury-room/duel").json()["current"] is None and site.get("/jury-room/threads").json() == []
    _plan(pool, "INSERT INTO weekly_duels (topic_id, left_id, right_id, title, body, lang, opens_at, closes_at, created_by, created_at) "
                "SELECT t.id, (SELECT min(id) FROM topic_candidates), (SELECT max(id) FROM topic_candidates), 'Merlin or Circe?', 'Go', 'en', "
                "now() - interval '1 minute', now() + interval '6 days', (SELECT id FROM forum_members WHERE address = %s), now() FROM topics t", ADMIN)
    site.app.state.public_memory.renew()
    site.get("/jury-room/threads")  # alguien mira la lista antes de que el duelo abra su conversación
    assert site.get("/jury-room/duel").json()["current"]["title"] == "Merlin or Circe?"
    assert [t["title"] for t in site.get("/jury-room/threads").json()] == ["Merlin or Circe?"]
