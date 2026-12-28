"""La medición propia de la alpha, contra PostgreSQL de verdad."""

from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.measure import EVENTS, Measure, MeasureRules, clean_path

ADMIN = "rFundadorAdminXXXXXXXXXXXXXXX"
FAN = "rFanAXXXXXXXXXXXXXXXXXXXXXXXXX"
T0 = datetime(2026, 12, 18, 12, 0, tzinfo=timezone.utc)
ANA = "0123456789abcdef0123456789abcdef"
LUIS = "fedcba9876543210fedcba9876543210"


@pytest.fixture
def measure(pool):
    return Measure(pool, secret="llave-de-prueba", rules=MeasureRules(per_visitor_per_day=10, total_per_day=15))


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), practice_login=True)


def enter(forum: Forum, address: str) -> dict:
    with forum.pool.connection() as conn:
        session = forum._open_session(conn, address, "wallet", datetime.now(timezone.utc))
    return {**forum.session(session["token"]), "token": session["token"]}


def rows(pool) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute("SELECT * FROM measure_events ORDER BY id").fetchall()


def view(path: str = "/en", **extra) -> dict:
    return {"name": "page_view", "path": path, **extra}


def code(exc_info) -> str:
    return exc_info.value.code


# ================= Guardar =================

def test_events_are_saved_without_the_raw_id(measure, pool):
    out = measure.record(visitor=ANA, events=[view("/en"), {"name": "vote_free", "path": "/en/r/a/b"}],
                         lang="en", cohort="alpha", now=T0)
    assert out == {"saved": 2, "full": False}
    saved = rows(pool)
    assert [r["name"] for r in saved] == ["page_view", "vote_free"]
    assert saved[0]["lang"] == "en" and saved[0]["cohort"] == "alpha" and saved[0]["created_at"] == T0
    # Solo la huella firmada, nunca el identificador que eligió el navegador.
    assert ANA not in repr(saved) and len(saved[0]["visitor_hash"]) == 32
    assert saved[0]["visitor_hash"] == saved[1]["visitor_hash"]


def test_the_same_id_gets_the_same_hash_and_another_key_changes_it(measure, pool):
    measure.record(visitor=ANA, events=[view()], now=T0)
    other = Measure(pool, secret="otra-llave")
    other.record(visitor=ANA, events=[view()], now=T0)
    first, second = rows(pool)
    assert first["visitor_hash"] != second["visitor_hash"]


def test_paths_lose_queries_wallets_and_transaction_hashes():
    tx = "A" * 64
    assert clean_path("/en/my-votes?wallet=raceZThMXYzKxwMRyNjAou6NhoUFZ7wbKe#top") == "/en/my-votes"
    assert clean_path("/en/r/x/y/wallet/raceZThMXYzKxwMRyNjAou6NhoUFZ7wbKe") == "/en/r/x/y/wallet/:wallet"
    assert clean_path(f"/en/vote/{tx}") == "/en/vote/:tx"
    # A quién visitó no se mide: ni un perfil ni un reto (docs/RETOS_Y_PERFIL.md).
    assert clean_path("/en/fan/abcd2345wxyz") == "/en/fan/:code"
    assert clean_path("/es/challenge/abcd2345wxyz?a=1") == "/es/challenge/:code" and clean_path("/en/fans") == "/en/fans"
    assert clean_path("https://otro.example/en") == ""
    assert clean_path("/en/" + "a" * 500) == ("/en/" + "a" * 500)[:200]
    assert clean_path("/en/ca\x00fe\n") == "/en/cafe"


def test_bad_input_is_refused(measure):
    with pytest.raises(ForumError) as err:
        measure.record(visitor="no-es-hex", events=[view()], now=T0)
    assert code(err) == "bad_visitor"
    with pytest.raises(ForumError) as err:
        measure.record(visitor=ANA, events=[{"name": "clicked_everything"}], now=T0)
    assert code(err) == "bad_event"
    with pytest.raises(ForumError) as err:
        measure.record(visitor=ANA, events=[{"name": "share", "detail": "Mi Correo@x"}], now=T0)
    assert code(err) == "bad_detail"
    with pytest.raises(ForumError) as err:
        measure.record(visitor=ANA, events=[view()], cohort="vip", now=T0)
    assert code(err) == "bad_cohort"
    with pytest.raises(ForumError) as err:
        measure.record(visitor=ANA, events=[], now=T0)
    assert code(err) == "no_events"
    with pytest.raises(ForumError) as err:
        measure.record(visitor=ANA, events=[view()] * 26, now=T0)
    assert code(err) == "too_many"


def test_an_odd_language_is_dropped_not_refused(measure, pool):
    measure.record(visitor=ANA, events=[view()], lang="english", now=T0)
    assert rows(pool)[0]["lang"] == ""


def test_daily_caps_cut_quietly(measure, pool):
    assert measure.record(visitor=ANA, events=[view()] * 8, now=T0)["saved"] == 8
    # Ana tiene 10 al día: de 5 entran 2, sin error.
    assert measure.record(visitor=ANA, events=[view()] * 5, now=T0) == {"saved": 2, "full": False}
    assert measure.record(visitor=ANA, events=[view()], now=T0) == {"saved": 0, "full": True}
    # El total del día es 15: a Luis le caben 5.
    assert measure.record(visitor=LUIS, events=[view()] * 9, now=T0)["saved"] == 5
    # Al día siguiente hay lugar otra vez.
    assert measure.record(visitor=ANA, events=[view()], now=T0 + timedelta(days=1, minutes=1))["saved"] == 1


def test_events_older_than_90_days_are_deleted(measure, pool):
    measure.record(visitor=ANA, events=[view("/viejo")], now=T0)
    measure.record(visitor=LUIS, events=[view("/casi")], now=T0 + timedelta(days=60))
    measure.record(visitor=LUIS, events=[view("/nuevo")], now=T0 + timedelta(days=90, minutes=1))
    assert [r["path"] for r in rows(pool)] == ["/casi", "/nuevo"]


def test_forgetting_deletes_only_that_visitor(measure, pool):
    measure.record(visitor=ANA, events=[view(), view()], now=T0)
    measure.record(visitor=LUIS, events=[view()], now=T0)
    assert measure.forget(visitor=ANA) == {"deleted": 2}
    assert len(rows(pool)) == 1
    assert measure.forget(visitor=ANA) == {"deleted": 0}


# ================= Resumen (solo admin) =================

def test_the_summary_is_for_the_admin_only(measure, forum):
    with pytest.raises(ForumError) as err:
        measure.summary(None, now=T0)
    assert code(err) == "login_required"
    with pytest.raises(ForumError) as err:
        measure.summary(enter(forum, FAN), now=T0)
    assert code(err) == "forbidden"


def test_the_summary_counts_visitors_returns_and_pages(measure, forum):
    measure.record(visitor=ANA, events=[view("/en"), view("/en/forum"), {"name": "vote_free"}],
                   cohort="alpha", now=T0)
    measure.record(visitor=LUIS, events=[view("/en")], now=T0)
    measure.record(visitor=ANA, events=[view("/en")], cohort="alpha", now=T0 + timedelta(days=1))
    out = measure.summary(enter(forum, ADMIN), days=7, now=T0 + timedelta(days=1, hours=1))
    assert out["visitors"] == 2 and out["alpha_visitors"] == 1 and out["returning_visitors"] == 1
    assert out["per_day"] == [
        {"day": "2026-12-18", "visitors": 2, "events": 4, "alpha_visitors": 1},
        {"day": "2026-12-19", "visitors": 1, "events": 1, "alpha_visitors": 1},
    ]
    assert out["events"]["page_view"] == {"events": 4, "visitors": 2}
    assert out["events"]["vote_free"] == {"events": 1, "visitors": 1}
    assert set(out["events"]) == set(EVENTS) and out["events"]["share"]["events"] == 0
    assert out["top_pages"][0] == {"path": "/en", "views": 3, "visitors": 2}


def test_measure_needs_a_key(pool):
    with pytest.raises(ValueError):
        Measure(pool, secret="")


# ================= Por HTTP =================

@pytest.fixture
def client(store, forum, pool, measure):
    settings = Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5,
                        contact_secret="llave-de-prueba")
    return TestClient(create_app(store, settings, forum, measure=measure))


def test_measuring_over_http(client, forum, pool):
    body = {"visitor": ANA, "events": [view("/en?x=1")], "lang": "en", "cohort": "alpha"}
    res = client.post("/jury-room/measure", json=body, headers={"X-VR-Visitante": "203.0.113.7"})
    assert res.status_code == 200 and res.json()["saved"] == 1
    saved = rows(pool)
    # Ni la IP ni nada parecido llega a la base.
    assert saved[0]["path"] == "/en" and "203.0.113.7" not in repr(saved)
    res = client.post("/jury-room/measure", json={**body, "events": [{"name": "nope"}]})
    assert (res.status_code, res.json()["error"]) == (422, "bad_event")
    assert client.post("/jury-room/measure", json={"visitor": ANA}).status_code == 422  # faltan eventos

    assert client.get("/jury-room/measure/summary").status_code == 401
    fan = {"Authorization": f"Bearer {enter(forum, FAN)['token']}"}
    assert client.get("/jury-room/measure/summary", headers=fan).status_code == 403
    admin = {"Authorization": f"Bearer {enter(forum, ADMIN)['token']}"}
    assert client.get("/jury-room/measure/summary", headers=admin).json()["visitors"] == 1

    res = client.post("/jury-room/measure/forget", json={"visitor": ANA})
    assert res.json() == {"deleted": 1} and rows(pool) == []


def test_measuring_has_its_own_rate_limit(store, forum, measure):
    from voteranking_indexer import limits

    settings = Settings(project_account="rProyecto", xrpl_url="", cost_unit_drops=1000, poll_seconds=5,
                        contact_secret="llave-de-prueba")
    client = TestClient(create_app(store, settings, forum, measure=measure))
    body = {"visitor": ANA, "events": [view()]}
    codes = [client.post("/jury-room/measure", json=body, headers={"X-VR-Visitante": "198.51.100.9"}).status_code
             for _ in range(limits.MEASURES_PER_WINDOW + 1)]
    assert codes[-1] == 429 and codes.count(200) == limits.MEASURES_PER_WINDOW
    # El cupo del foro sigue entero para esa persona.
    res = client.post("/jury-room/sign-in/practice", json={"address": "rPracticaX"},
                      headers={"X-VR-Visitante": "198.51.100.9"})
    assert res.status_code != 429


def test_same_event_list_in_site_migration_and_reader():
    """El sitio, la tabla y el lector aceptan exactamente los mismos eventos."""
    root = Path(__file__).resolve().parents[2]
    site = (root / "frontend" / "lib" / "medicion.ts").read_text(encoding="utf-8")
    block = re.search(r"export const EVENTOS = \[(.*?)\] as const", site, re.S).group(1)
    assert tuple(re.findall(r'"([a-z_]+)"', block)) == EVENTS
    # La lista de la tabla es la de la última migración que la escribió.
    lists = [found for path in sorted((Path(__file__).resolve().parents[1] / "voteranking_indexer" / "migrations").glob("*.sql"))
             for found in re.findall(r"CHECK \(name IN \((.*?)\)\)", path.read_text(encoding="utf-8"), re.S) if "page_view" in found]
    assert tuple(re.findall(r"'([a-z_]+)'", lists[-1])) == EVENTS


def test_every_event_fits_in_the_table(pool):
    """Una migración que vuelva a escribir la lista sin alguno de estos rompería la medición."""
    Measure(pool, secret="llave").record(visitor=ANA, events=[{"name": n, "path": "/en"} for n in EVENTS], now=T0)
    assert [r["name"] for r in rows(pool)] == list(EVENTS)


def test_how_many_voters_open_the_ai_panel(measure, forum, pool):
    seen = {"name": "ai_panel_open", "path": "/en/topic/best-fruit"}
    measure.record(visitor=ANA, events=[{"name": "vote_free", "path": "/en"}, seen, seen], now=T0)
    measure.record(visitor=LUIS, events=[{"name": "vote_paid", "path": "/en"}], now=T0)
    measure.record(visitor="a" * 32, events=[seen], now=T0)  # lo abrió sin votar: no cuenta en la proporción
    out = measure.summary(enter(forum, ADMIN), now=T0 + timedelta(hours=1))
    assert out["ai_panel"] == {"voters": 2, "opened": 1}
