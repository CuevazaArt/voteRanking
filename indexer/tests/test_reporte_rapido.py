"""El reporte de un toque (quick_reports.py), contra PostgreSQL de verdad."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import housekeeping
from voteranking_indexer.api import create_app
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.quick_reports import QuickReportRules, QuickReports
from voteranking_indexer.sanciones import Sanctions

from test_foro import ADMIN, MOD, enter
from test_sanciones import FakeAccountTx

NOW = datetime.now(timezone.utc)
AUTHOR = "rAutoraXXXXXXXXXXXXXXXXXXXXXXXX"
FANS = [f"rLectora{n}XXXXXXXXXXXXXXXXXXXXXXX"[:30] for n in "ABCDE"]
FARMER = "rGranjeroQueFondeaXXXXXXXXXX"
FAUCET = "rGrifoDeTestnetXXXXXXXXXXXXXX"
MERLIN = {"community": "wizards", "ranking": "most-powerful", "candidate": "merlin"}


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,))


@pytest.fixture
def quick(pool, forum):
    return QuickReports(pool, forum, secret="llave", enabled=True, common_funders=(FAUCET,))


@pytest.fixture
def mod(forum):
    forum.set_role(enter(forum, ADMIN), MOD, "moderator", "equipo")
    return enter(forum, MOD)


@pytest.fixture
def post(forum, magos):
    """El comentario de otra persona en el ranking."""
    return forum.comment(enter(forum, AUTHOR), *magos, "Un comentario cualquiera")["id"]


def rows(pool) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute("SELECT * FROM quick_reports ORDER BY id").fetchall()


def fund(pool, funders: dict[str, str]) -> None:
    with pool.connection() as conn:
        for address, funder in funders.items():
            conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES ('xrpl-testnet', %s, %s)",
                         (address, funder))


def fails(code: str, run) -> None:
    with pytest.raises(ForumError) as err:
        run()
    assert err.value.code == code


# ================= Reportar =================

def test_off_unless_switched_on(pool, forum, magos, monkeypatch):
    monkeypatch.delenv("VR_REPORTE_RAPIDO", raising=False)
    assert Settings.from_env().quick_reports is False
    monkeypatch.setenv("VR_REPORTE_RAPIDO", "1")
    assert Settings.from_env().quick_reports is True
    off = QuickReports(pool, forum, secret="llave")
    fails("not_found", lambda: off.send(None, "candidate", **MERLIN, visitor="203.0.113.7"))
    assert rows(pool) == []


def test_signed_out_keeps_a_daily_print_never_the_address(quick, magos, pool):
    out = quick.send(None, "candidate", **MERLIN, page="/en/r/wizards/most-powerful?via=menu", lang="en",
                     visitor="203.0.113.7", now=NOW)
    assert out == {"sent": True}
    (row,) = rows(pool)
    assert row["member_id"] is None and len(row["visitor_hash"]) == 32
    assert "203.0.113.7" not in " ".join(str(v) for v in row.values())
    assert (row["page"], row["lang"]) == ("/en/r/wizards/most-powerful", "en")


def test_signed_in_keeps_the_wallet_and_no_print(quick, forum, magos, pool):
    fan = enter(forum, FANS[0])
    quick.send(fan, "ranking", community="wizards", ranking="most-powerful", visitor="203.0.113.7")
    (row,) = rows(pool)
    assert (row["member_id"], row["visitor_hash"]) == (fan["id"], None)


def test_it_counts_people_not_taps(quick, forum, magos, post, pool, mod):
    for _ in range(5):
        assert quick.send(None, "post", post, visitor="203.0.113.7", now=NOW) == {"sent": True}
        quick.send(enter(forum, FANS[0]), "post", post, now=NOW)
    quick.send(None, "post", post, visitor="203.0.113.8", now=NOW)
    (t,) = quick.overview(mod, NOW)["targets"]
    assert (t["people"], t["signed_out"], t["wallets_total"]) == (3, 2, 1)
    assert len(rows(pool)) == 3


def test_what_does_not_exist_is_not_reported(quick, forum, magos, post, pool):
    fails("not_found", lambda: quick.send(None, "post", 999, visitor="1.1.1.1"))
    fails("not_found", lambda: quick.send(None, "candidate", community="wizards", ranking="most-powerful", candidate="nadie"))
    fails("not_found", lambda: quick.send(None, "ranking", community="wizards", ranking="'; DROP"))
    # La sección de comentarios entera no: cada comentario por separado.
    with pool.connection() as conn:
        section = conn.execute("SELECT thread_id FROM forum_posts WHERE id = %s", (post,)).fetchone()["thread_id"]
    fails("not_found", lambda: quick.send(None, "thread", section, visitor="1.1.1.1"))
    fails("own_content", lambda: quick.send(enter(forum, AUTHOR), "post", post))
    forum.delete_own_post(enter(forum, AUTHOR), post)
    fails("not_found", lambda: quick.send(None, "post", post, visitor="1.1.1.1"))
    assert rows(pool) == []


def test_only_a_published_image_can_be_reported(quick, forum, post, pool, mod):
    def image(status):
        with pool.connection() as conn:
            conn.execute("DELETE FROM fan_images")
            return conn.execute(
                "INSERT INTO fan_images (member_id, kind, post_id, status, object_key, width, height, alt, declared_at, "
                "declaration, created_at) SELECT author_id, 'fan_art', id, %s, %s, 640, 640, 'A wizard on a hill', "
                "now(), 'v1', now() FROM forum_posts WHERE id = %s RETURNING id",
                (status, "x.webp" if status in ("waiting", "published") else None, post)).fetchone()["id"]

    fails("not_found", lambda: quick.send(None, "image", image("waiting"), visitor="1.1.1.1"))
    published = image("published")
    fails("own_content", lambda: quick.send(enter(forum, AUTHOR), "image", published))
    quick.send(None, "image", published, visitor="1.1.1.1", now=NOW)
    (t,) = quick.overview(mod, NOW)["targets"]
    assert (t["kind"], t["excerpt"], t["post_id"], t["author"]) == ("image", "A wizard on a hill", post, AUTHOR)
    fails("not_found", lambda: quick.send(None, "image", image("removed"), visitor="1.1.1.1"))


def test_limits_per_person_and_for_everyone(pool, forum, magos, post):
    quick = QuickReports(pool, forum, secret="llave", enabled=True,
                         rules=QuickReportRules(per_person_per_day=1, total_per_day=2))
    quick.send(None, "post", post, visitor="1.1.1.1", now=NOW)
    fails("rate_limited", lambda: quick.send(None, "candidate", **MERLIN, visitor="1.1.1.1", now=NOW))
    quick.send(None, "post", post, visitor="2.2.2.2", now=NOW)
    fails("rate_limited", lambda: quick.send(None, "post", post, visitor="3.3.3.3", now=NOW))


def test_it_is_a_signal_and_hides_nothing(quick, forum, magos, post, mod):
    for n in range(12):
        quick.send(None, "post", post, visitor=f"198.51.100.{n}", now=NOW)
    for fan in FANS:
        quick.send(enter(forum, fan), "post", post, now=NOW)
    (comment,) = forum.comments(*magos)["comments"]
    assert comment["hidden"] is False and comment["body"]
    assert forum.queue(mod) == []  # tampoco suma a los reportes con motivo del foro


def test_a_paused_wallet_cannot_report(quick, forum, magos, post, pool, mod):
    fan = enter(forum, FANS[0])
    forum.mute(mod, FANS[0], NOW + timedelta(days=1), "reportes falsos")
    fails("muted", lambda: quick.send(enter(forum, FANS[0]), "post", post))
    assert rows(pool) == [] and fan


# ================= La vista del equipo =================

def test_only_the_team_sees_the_signals(quick, forum, magos):
    fails("login_required", lambda: quick.overview(None))
    fails("forbidden", lambda: quick.overview(enter(forum, FANS[0])))
    fails("forbidden", lambda: quick.review(enter(forum, FANS[0]), "post", 1))


def test_associates_tell_a_problem_from_a_group_attack(quick, forum, magos, post, pool, mod):
    fund(pool, {FANS[0]: FARMER, FANS[1]: FARMER, FANS[2]: FAUCET, FANS[3]: FAUCET, AUTHOR: FARMER})
    for fan in FANS:
        quick.send(enter(forum, fan), "post", post, lang="en", page="/en/r/wizards/most-powerful", now=NOW)
    quick.send(None, "post", post, lang="ja", visitor="1.1.1.1", now=NOW)
    forum.report(enter(forum, FANS[4]), "post", post, "spam")
    other = forum.comment(enter(forum, AUTHOR), *magos, "Otro comentario")["id"]
    quick.send(None, "post", other, visitor="1.1.1.1", now=NOW)

    view = quick.overview(mod, NOW)
    assert (view["enabled"], view["keep_days"], view["targets_total"], view["people_last_day"]) == (True, 30, 2, 6)
    first, second = view["targets"]
    assert (first["id"], second["id"]) == (post, other)  # lo más reportado del día, primero
    assert first["author"] == AUTHOR and first["excerpt"] == "Un comentario cualquiera"
    # Dos comparten cuenta de origen; las del grifo no se juntan, porque fondea a miles.
    assert first["origins"] == [{"funder": FARMER, "wallets": 2}]
    assert first["with_author_origin"] == 2 and first["origins_unread"] == 1
    assert first["formal_reports"] == 1 and first["same_author"] == 1
    assert first["langs"] == {"en": 5, "ja": 1} and first["pages"] == ["/en/r/wizards/most-powerful"]


def test_a_fresh_spike_goes_first(quick, magos, post, mod):
    for n in range(4):
        quick.send(None, "post", post, visitor=f"198.51.100.{n}", now=NOW - timedelta(days=3))
    quick.send(None, "candidate", **MERLIN, visitor="1.1.1.1", now=NOW - timedelta(minutes=5))
    first, second = quick.overview(mod, NOW)["targets"]
    assert (first["kind"], first["title"], first["ranking"], first["last_hour"]) == ("candidate", "Merlin", "most-powerful", 1)
    assert (second["people"], second["last_day"]) == (4, 0)


def test_reviewed_leaves_the_list_and_a_new_report_opens_it_again(quick, magos, post, pool, mod):
    quick.send(None, "post", post, visitor="1.1.1.1", now=NOW)
    assert quick.review(mod, "post", post, NOW) == {"reviewed": 1}
    assert quick.overview(mod, NOW)["targets"] == []
    quick.send(None, "post", post, visitor="1.1.1.1", now=NOW)
    assert quick.overview(mod, NOW)["targets"][0]["people"] == 1


def test_the_origin_of_reporters_is_read_from_the_chain(quick, forum, magos, post, pool, mod):
    """Quien reporta sin haber votado también entra en la lectura de orígenes."""
    quick.send(enter(forum, FANS[0]), "post", post, now=NOW)
    sanctions = Sanctions(pool, forum, fetch_account_tx=FakeAccountTx({FANS[0]: FARMER}))
    assert sanctions.overview(mod)["funders_pending"] == 1
    assert sanctions.refresh_funders(mod) == {"checked": 1, "with_funder": 1, "failed": 0}
    assert quick.overview(mod, NOW)["targets"][0]["origins_unread"] == 0


# ================= Borrar =================

def test_reports_are_deleted_on_time_even_with_no_visits(quick, magos, post, pool):
    quick.send(None, "post", post, visitor="1.1.1.1", now=NOW - timedelta(days=29))
    housekeeping.sweep(pool, NOW)
    assert len(rows(pool)) == 1
    housekeeping.sweep(pool, NOW + timedelta(days=2))
    assert rows(pool) == []
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM daily_salts").fetchone()["n"] == 0


def test_the_reader_sweeps_when_it_saves_its_progress(pool, store, quick, magos, post):
    quick.send(None, "post", post, visitor="1.1.1.1", now=NOW - timedelta(days=31))
    store.ingest("xrpl-testnet", [], 100)
    assert len(rows(pool)) == 1  # aún no toca guardar: no despierta la base
    store.cursor_save_seconds = 0
    store.ingest("xrpl-testnet", [], 101)
    assert rows(pool) == []


def test_closing_the_account_deletes_its_reports(quick, forum, magos, post, pool):
    fan = enter(forum, FANS[0])
    forum.comment(fan, *magos, "Hola")  # con mensajes, la fila de la cuenta se queda
    quick.send(fan, "post", post)
    forum._close_account(fan, NOW)
    assert rows(pool) == []


# ================= La API =================

def test_api_routes(store, magos, forum, quick, post, pool, mod):
    client = TestClient(create_app(store, forum=forum, quick_reports=quick))
    assert client.get("/foro/yo").json()["quick_report"] is True
    body = {"kind": "candidate", **MERLIN, "page": "/en/r/wizards/most-powerful", "lang": "en"}
    assert client.post("/foro/senales", json=body, headers={"x-vr-visitante": "203.0.113.7"}).json() == {"sent": True}
    assert client.post("/foro/senales", json={"kind": "wallet", "id": 1}).status_code == 422
    with pool.connection() as conn:
        session = forum._open_session(conn, MOD, "wallet", datetime.now(timezone.utc))
    team = {"Authorization": f"Bearer {session['token']}"}
    assert client.get("/foro/moderacion/senales").status_code == 401
    (t,) = client.get("/foro/moderacion/senales", headers=team).json()["targets"]
    assert client.post("/foro/moderacion/senales/revisar", json={"kind": t["kind"], "id": t["id"]},
                       headers=team).json() == {"reviewed": 1}


def test_reports_and_visits_do_not_empty_the_read_cache(store, magos, forum, quick):
    """Si lo vaciaran, reportar sin parar haría que cada lectura llegara a la base."""
    client = TestClient(create_app(store, forum=forum, quick_reports=quick))
    client.get("/rankings")
    client.post("/foro/senales", json={"kind": "candidate", **MERLIN}, headers={"x-vr-visitante": "1.1.1.1"})
    client.post("/foro/medicion", json={"visitor": "a" * 32, "events": [{"name": "page_view", "path": "/en"}]})
    assert client.get("/rankings").headers["x-vr-cache"] == "hit"
