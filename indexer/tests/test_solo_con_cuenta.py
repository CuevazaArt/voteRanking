"""En el ranking solo cuentan los votos de wallets con la cuenta abierta (migración 0060).

La cuenta se abre con una firma a mano. Un voto de una wallet sin cuenta se guarda y
espera; si la wallet la abre antes de que termine la temporada, cuenta desde entonces.
Aquí no vale el atajo de conftest.py: cada cuenta se abre de verdad.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import db, engine
from voteranking_indexer.api import create_app
from voteranking_indexer.engine import Rules
from voteranking_indexer.forum import Forum
from voteranking_indexer.ingest import Settler
from voteranking_indexer.store import Store
from voteranking_indexer.xaman import WalletRequests

from conftest import _test_url, load, table, ts, verdicts, vote
from test_rebuild import derived
from test_xaman import ANA, LEO, PROJECT, FakeXaman

pytestmark = [pytest.mark.real_accounts, pytest.mark.new_accounts]

XRPL = "xrpl-testnet"
WAITS = (False, engine.NO_ACCOUNT, None)


def at(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=timezone.utc)


def calculated(pool) -> dict:
    """Todo lo calculado. De la historia, el orden dentro de cada temporada: su número de
    fila depende también de en qué vuelta del lector se cerró la temporada anterior."""
    out = derived(pool)
    history = sorted(out["position_history"], key=lambda h: (h["season_id"], h["id"]))
    out["position_history"] = [{k: v for k, v in h.items() if k != "id"} for h in history]
    return out


@pytest.fixture
def forum(store):
    out = Forum(store.pool, project_account=PROJECT, practice_login=True)
    out.on_account_opened = store.open_account
    return out


def sign_in(forum, address, when="2026-06-01 00:00", years=30):
    """Abre la cuenta con una firma, como lo hace la entrada de Xaman, y contesta su edad."""
    nonce = forum.new_sign_in_nonce(at(when))["nonce"]
    token = forum.open_signed(nonce, address, f"huella-{nonce}", at(when))["token"]
    member = forum.session(token, at(when))
    if years is not None and member["age_range"] is None:
        forum.set_age(member, years, at(when))
        member = forum.session(token, at(when))
    return member


def read(store, *votes, until: str):
    """El lector lee la cadena hasta esa hora."""
    store.ingest(XRPL, votes, None, read_at=at(until))


def test_a_vote_without_an_account_waits_in_plain_sight(store, magos, forum):
    sign_in(forum, "w1")
    read(store, vote("A", "w1", "merlin", "2026-08-01 10:00"), vote("B", "w2", "gandalf", "2026-08-01 11:00"),
         vote("C", "w2", "merlin", "2026-08-01 12:00", amount=5000), until="2026-08-02 00:00")
    assert verdicts(store.pool) == {"A": (True, None, "free"), "B": WAITS, "C": WAITS}
    assert table(store) == [("merlin", 1), ("gandalf", 0), ("dumbledore", 0)]
    # No gasta nada ni encarece a nadie: el Empujón en espera no sube el precio de merlin.
    assert store.wallet_status("w1", "most-powerful")["next_cost_by_candidate"]["merlin"] == 1000
    # Cualquiera puede preguntar por el pago y saber por qué no cuenta.
    client = TestClient(create_app(store, forum=forum))
    seen = client.get(f"/votes/{XRPL}/B").json()
    assert (seen["found"], seen["accepted"], seen["reason"], seen["waiting"], seen["counts_from"]) == (
        True, False, "no_account", True, None)
    assert client.get(f"/votes/{XRPL}/A").json()["waiting"] is False


def test_opening_the_account_counts_what_waited(store, magos, forum):
    for w in ("w1", "w3"):
        sign_in(forum, w)
    read(store, vote("A", "w2", "gandalf", "2026-08-01 10:00"), vote("B", "w1", "merlin", "2026-08-05 10:00"),
         until="2026-08-09 00:00")
    version = store.version
    sign_in(forum, "w2", "2026-08-09 00:00")
    assert verdicts(store.pool)["A"] == (True, None, "free")
    assert store.version > version  # lo que estaba en memoria se descarta
    # Cuenta desde que la abrió, no desde que votó: en el empate va delante quien ya contaba.
    assert table(store) == [("merlin", 1), ("gandalf", 1), ("dumbledore", 0)]
    seen = store.vote_verdict("A")
    assert seen["cast_at"] == ts("2026-08-01 10:00") and seen["counts_from"] == ts("2026-08-08 23:58") and not seen["waiting"]
    history = store.history("most-powerful")["changes"]
    assert [(c["tx_hash"], c["at"]) for c in history if c["tx_hash"]] == [
        ("B", ts("2026-08-05 10:00")), ("A", ts("2026-08-08 23:58"))]
    # Y su siguiente voto ya es un Empujón, con la espera para mover contada desde su firma.
    mine = store.wallet_status("w2", "most-powerful")
    assert mine["free_vote"] == {"candidate": "gandalf", "cast_at": ts("2026-08-01 10:00"), "can_move_at": ts("2026-08-01 11:00")}
    assert mine["next_cost_drops"] == 1000


def test_reading_and_rebuilding_agree_with_votes_that_waited(store, magos, pool, forum):
    """El mismo resultado voto por voto que de golpe, con cuentas abiertas a destiempo."""
    for w in ("w1", "w3"):
        sign_in(forum, w)
    read(store, vote("A", "w2", "gandalf", "2026-08-01 10:00"), vote("A2", "w2", "gandalf", "2026-08-01 11:00", amount=1000),
         vote("A3", "w2", "merlin", "2026-08-02 11:00", move=True), vote("A4", "w4", "merlin", "2026-08-02 12:00"),
         vote("B", "w1", "merlin", "2026-08-05 10:00"), vote("B2", "w1", "merlin", "2026-08-05 11:00", amount=1000),
         until="2026-08-06 00:00")
    sign_in(forum, "w4", "2026-08-06 00:00")
    sign_in(forum, "w2", "2026-08-06 00:01")  # la misma hora de lectura: manda quien la abrió antes
    read(store, vote("C", "w3", "dumbledore", "2026-08-06 09:00"), vote("D", "w2", "merlin", "2026-08-06 10:00", amount=4000),
         until="2026-08-07 00:00")
    assert verdicts(pool) == {
        "A": (True, None, "free"), "A2": (True, None, "paid"), "A3": (True, None, "free"), "A4": (True, None, "free"),
        "B": (True, None, "free"), "B2": (True, None, "paid"), "C": (True, None, "free"), "D": (True, None, "paid")}
    assert table(store) == [("merlin", 3), ("dumbledore", 1), ("gandalf", 0)]
    before = calculated(pool)
    assert store.rebuild() == {"votes": 8, "accepted": 8, "seasons_closed": 1}
    assert calculated(pool) == before
    # Y releer la cadena entera, en su orden, también da lo mismo.
    everything = [vote("A", "w2", "gandalf", "2026-08-01 10:00"), vote("A2", "w2", "gandalf", "2026-08-01 11:00", amount=1000),
                  vote("A3", "w2", "merlin", "2026-08-02 11:00", move=True), vote("A4", "w4", "merlin", "2026-08-02 12:00"),
                  vote("B", "w1", "merlin", "2026-08-05 10:00"), vote("B2", "w1", "merlin", "2026-08-05 11:00", amount=1000),
                  vote("C", "w3", "dumbledore", "2026-08-06 09:00"), vote("D", "w2", "merlin", "2026-08-06 10:00", amount=4000)]
    store.forget_chain()
    read(store, *everything, until="2026-08-07 00:00")
    assert calculated(pool) == before


def test_a_boost_that_waited_is_judged_at_the_price_of_that_moment(pool, magos):
    """Si no, cien wallets sin cuenta podrían pagar todas el primer precio y abrirla después."""
    store = Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=3600, price_scale=1))
    forum = Forum(pool)
    forum.on_account_opened = store.open_account
    sign_in(forum, "w1")
    read(store, vote("A", "w2", "merlin", "2026-08-01 10:00"), vote("A2", "w2", "merlin", "2026-08-01 11:00", amount=1000),
         vote("B", "w1", "merlin", "2026-08-02 10:00"), vote("B2", "w1", "merlin", "2026-08-02 11:00", amount=1000),
         until="2026-08-03 00:00")
    assert verdicts(pool)["B2"] == (True, None, "paid")
    sign_in(forum, "w2", "2026-08-03 00:00")
    # w1 ya había contado un Empujón: el de w2 costaba 4000 cuando empezó a contar.
    assert verdicts(pool)["A"] == (True, None, "free") and verdicts(pool)["A2"] == (False, engine.UNDERPAID, "paid")
    assert verdicts(pool)["B2"] == (True, None, "paid")  # lo que ya contaba no se toca
    assert table(store)[0] == ("merlin", 2) and store.ranking("most-powerful")[0]["paid_votes"] == 1


def test_the_season_ends_and_the_vote_never_counts(store, magos, pool, forum):
    sign_in(forum, "w1")
    read(store, vote("A", "w1", "merlin", "2026-06-10 10:00"), vote("B", "w2", "gandalf", "2026-06-10 11:00"),
         until="2026-07-02 00:00")
    photo = store.topic_info("most-powerful")["seasons"][0]["snapshot_hash"]
    assert photo
    sign_in(forum, "w2", "2026-07-02 00:00")
    assert verdicts(pool)["B"] == WAITS and store.vote_verdict("B")["waiting"] is False
    store.rebuild()
    assert verdicts(pool)["B"] == WAITS
    assert store.topic_info("most-powerful")["seasons"][0]["snapshot_hash"] == photo
    # Su voto de esta temporada es el gratis, como el de cualquiera.
    read(store, vote("C", "w2", "gandalf", "2026-07-02 10:00"), until="2026-07-03 00:00")
    assert verdicts(pool)["C"] == (True, None, "free")


def test_deleting_the_account_keeps_what_counted(store, magos, pool, forum):
    me = sign_in(forum, "w1")
    read(store, vote("A", "w1", "merlin", "2026-08-01 10:00"), until="2026-08-02 00:00")
    forum.delete_account(me, at("2026-08-03 00:00"))
    store.rebuild()
    assert verdicts(pool)["A"] == (True, None, "free")
    # Lo que firme sin cuenta espera, y al volver a abrirla cuenta.
    read(store, vote("B", "w1", "merlin", "2026-08-04 10:00", amount=1000), until="2026-08-05 00:00")
    assert verdicts(pool)["B"] == WAITS
    sign_in(forum, "w1", "2026-08-06 00:00")
    assert verdicts(pool)["B"] == (True, None, "paid") and table(store)[0] == ("merlin", 1)


def test_only_a_signature_opens_the_account(store, magos, pool, forum):
    """Ni la práctica, que no firma, ni que el equipo nombre a alguien moderador."""
    forum.admin_wallets = frozenset({"rJefeXXXXXXXXXXXXXXXXXXXXXXXXXXX"})
    boss = sign_in(forum, "rJefeXXXXXXXXXXXXXXXXXXXXXXXXXXX")
    named, practice = "rNombradaXXXXXXXXXXXXXXXXXXXXX", "rPracticaXXXXXXXXXXXXXXXXXXXXX"
    forum.set_role(boss, named, "moderator", now=at("2026-06-01 00:01"))
    forum.practice_login(practice)
    read(store, vote("A", named, "merlin", "2026-08-01 10:00"), vote("B", practice, "merlin", "2026-08-01 11:00"),
         until="2026-08-02 00:00")
    assert verdicts(pool) == {"A": WAITS, "B": WAITS}


def test_other_reasons_are_said_first(store, magos, pool):
    """El motivo que más ayuda: si el tema no existe, abrir la cuenta no lo arregla."""
    read(store, vote("A", "w1", "merlin", "2026-08-01 10:00", topic="nope"), vote("B", "w1", "sauron", "2026-08-01 10:00"),
         vote("C", "w1", "merlin", "2026-05-01 10:00"), until="2026-08-02 00:00")
    assert {tx: reason for tx, (_, reason, _) in verdicts(pool).items()} == {
        "A": engine.UNKNOWN_TOPIC, "B": engine.UNKNOWN_CANDIDATE, "C": engine.NO_SEASON}


def test_votes_counted_by_the_reader_before_this_rule_stay(store, magos, pool):
    """Al publicar, el lector de antes sigue vivo unos segundos y no anota la admisión."""
    with pool.connection() as conn:
        conn.execute("DROP INDEX votes_waiting")  # nada lo necesita para dar bien el resultado
    read(store, vote("A", "w1", "merlin", "2026-08-01 10:00"), until="2026-08-02 00:00")
    with pool.connection() as conn:
        conn.execute("UPDATE votes SET accepted = true, reason = NULL, kind = 'free', vote_number = 1, cost = 0")
    store.rebuild()
    assert verdicts(pool)["A"] == (True, None, "free")


def test_anyone_can_redo_the_count_from_the_chain_and_the_verdicts(store, magos, forum):
    """La red dice qué se pagó y el veredicto público, desde cuándo cuenta: con eso un
    tercero llega a las mismas posiciones, sin saber quién tiene cuenta por otro lado."""
    for w in ("w1", "w3"):
        sign_in(forum, w)
    chain = [vote("A", "w2", "gandalf", "2026-08-01 10:00"), vote("B", "w1", "merlin", "2026-08-05 10:00"),
             vote("C", "w4", "dumbledore", "2026-08-05 11:00"), vote("D", "w3", "dumbledore", "2026-08-05 12:00"),
             vote("E", "w3", "dumbledore", "2026-08-05 13:00", amount=1000)]  # pagado: no entra en el orden
    read(store, *chain, until="2026-08-06 00:00")
    sign_in(forum, "w2", "2026-08-06 00:00")
    client = TestClient(create_app(store, forum=forum))
    entered = sorted((v["counts_from"], p.memo.candidate) for p in chain
                     if (v := client.get(f"/votes/{XRPL}/{p.tx_hash}").json())["accepted"] and v["kind"] == "free")
    count: dict[str, int] = {}
    for _, candidate in entered:
        count[candidate] = count.get(candidate, 0) + 1
    assert count == {c: n for c, n in table(store) if n} == {"merlin": 1, "gandalf": 1, "dumbledore": 1}
    assert [c for _, c in entered] == [c for c, _ in table(store)]  # los empates, por orden de llegada


# ================= Votar y entrar con una sola firma =================

@pytest.fixture
def now():
    """La hora de verdad: el número de un solo uso y la solicitud vencen con ella."""
    return datetime.now(timezone.utc).replace(microsecond=0)


@pytest.fixture
def x():
    return FakeXaman()


@pytest.fixture
def requests(forum, magos, x):
    """Quien le pide las firmas a Xaman."""
    return WalletRequests(forum, x, secret="el-secreto")


def signed_vote(requests, x, now, who=ANA, tx="F" * 64):
    """Alguien que no ha entrado toca Votar, dice su edad y firma una vez."""
    asked = requests.start_vote_sign_in("most-powerful", "merlin", 30, now=now)
    x.sign(asked["uuid"], who, txid=tx)
    return asked, vote(tx, who, "merlin", int(now.timestamp()) + 4)


@pytest.mark.parametrize("read_first", [True, False])
def test_the_first_vote_opens_the_account_with_one_signature(store, requests, x, now, read_first):
    """Llegue antes el pago al lector o la persona al navegador, el voto cuenta y nadie firma dos veces."""
    asked, paid = signed_vote(requests, x, now)
    if read_first:
        store.ingest(XRPL, [paid], None)
        assert store.vote_verdict(paid.tx_hash)["waiting"]
    session = requests.check_sign_in(asked["nonce"], asked["uuid"], now + timedelta(seconds=6))
    assert session["member"]["age"] == "adult" and session["first_time"]
    if not read_first:
        store.ingest(XRPL, [paid], None)
    seen = store.vote_verdict(paid.tx_hash)
    assert seen["accepted"] and seen["kind"] == "free" and seen["counts_from"] == seen["cast_at"] == paid.close_time
    assert len(x.made) == 1


def test_the_vote_counts_even_if_the_person_never_comes_back(store, requests, x, now, pool):
    """Firmó en su teléfono y cerró el navegador: el lector ve la solicitud firmada y abre la cuenta."""
    asked, paid = signed_vote(requests, x, now)
    settler = Settler(store, requests.settle_votes)
    settler.round()  # sin votos en espera no pregunta nada
    x.down = 500
    store.ingest(XRPL, [paid], None)
    settler.round()
    assert store.vote_verdict(paid.tx_hash)["waiting"] and store.just_waiting
    x.down, settler._next = None, 0
    settler.round()
    assert store.vote_verdict(paid.tx_hash)["accepted"] and not store.just_waiting
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM forum_sessions").fetchone()["n"] == 0  # la sesión no
        me = conn.execute("SELECT age_range, account_opened_at FROM forum_members WHERE address = %s", (ANA,)).fetchone()
    assert me["age_range"] == "adult" and me["account_opened_at"]
    # Si vuelve, entra como siempre y sigue siendo su primera vez.
    done = requests.check_sign_in(asked["nonce"], asked["uuid"], now + timedelta(minutes=2))
    assert done["token"] and done["first_time"] and done["member"]["age"] == "adult"


def test_a_notice_says_which_request_paid_among_many(store, requests, x, now):
    """Con muchos votando y entrando a la vez, el aviso de Xaman nombra el pago: se mira esa
    solicitud y no las demás. Y sigue siendo la solicitud la que dice quién firmó."""
    from test_avisos_de_xaman import tell

    requests.api._secret = "0c7a4e1f-1111-4222-8333-944455566677"
    mine, paid = signed_vote(requests, x, now, tx="A" * 64)
    others = [requests.start_vote_sign_in("most-powerful", "merlin", 30, now=now) for _ in range(30)]
    looks = []
    x.get = lambda uuid, get=x.get: (looks.append(uuid), get(uuid))[1]
    assert tell(requests.api, mine["uuid"], tx="A" * 64) and tell(requests.api, others[0]["uuid"], tx="B" * 64)
    store.ingest(XRPL, [paid], None)
    Settler(store, requests.settle_votes).round()
    assert store.vote_verdict(paid.tx_hash)["accepted"] and looks == [mine["uuid"]]
    # Un aviso que nombra un pago que su solicitud no hizo no abre nada.
    store.ingest(XRPL, [vote("B" * 64, LEO, "merlin", int(now.timestamp()) + 4)], None)
    assert requests.settle_votes(["B" * 64]) == [] and store.vote_verdict("B" * 64)["waiting"]


def test_a_vote_sent_on_its_own_does_not_borrow_someone_elses_request(store, requests, x, now):
    """Otra wallet paga directo mientras alguien vota y entra: su voto sigue esperando."""
    _asked, _paid = signed_vote(requests, x, now)
    store.ingest(XRPL, [vote("E" * 64, LEO, "merlin", int(now.timestamp()) + 4)], None)
    settler = Settler(store, requests.settle_votes)
    for _ in range(Settler.TRIES):
        settler._next = 0
        settler.round()
    assert store.vote_verdict("E" * 64)["waiting"] and not store.just_waiting
    # Ni quien dice que ese pago ajeno era el suyo.
    asked, _ = signed_vote(requests, x, now, who=ANA, tx="E" * 64)
    assert requests.settle_votes(["E" * 64]) == []
    assert store.vote_verdict("E" * 64)["waiting"]


def test_a_team_wallet_is_not_opened_by_a_vote(store, requests, x, now, pool):
    requests.forum.admin_wallets = frozenset({ANA})
    _asked, paid = signed_vote(requests, x, now)
    store.ingest(XRPL, [paid], None)
    requests.settle_votes([paid.tx_hash])
    assert store.vote_verdict(paid.tx_hash)["waiting"]


# ================= La migración =================

def test_votes_from_before_the_rule_are_left_as_they_were():
    """Una base como la de hoy: sus votos cuentan igual después de la 0060 y de reconstruir,
    tenga cuenta abierta la wallet o ya la haya borrado."""
    url, schema = _test_url(), f"vr_test_{uuid.uuid4().hex[:12]}"
    admin = db.open_pool(url, max_size=1)
    with admin.connection() as conn:
        conn.execute(f"CREATE SCHEMA {schema}")
    pool = db.open_pool(url, schema=schema)
    try:
        with pool.connection() as conn:
            conn.execute("CREATE TABLE schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())")
            for name, sql in db.migration_files():
                if name < "0060":
                    conn.execute(sql)
                    conn.execute("INSERT INTO schema_migrations (version) VALUES (%s)", (name,))
        topics = [f"best-{i}" for i in range(6)]
        with pool.connection() as conn:
            load(conn, {
                "nodes": [{"kind": "galaxy", "slug": "wizards"}, {"kind": "candidate", "slug": "merlin"}],
                "topics": [{"galaxy": "wizards", "slug": t, "title": t, "joined_at": "2026-05-01T00:00:00Z",
                            "seasons": [{"number": 1, "starts_at": "2026-06-01T00:00:00Z"}], "candidates": ["merlin"]}
                           for t in topics]})
            conn.execute("INSERT INTO forum_members (chain, address, nickname, nickname_key) VALUES (%s, %s, 'Violet Axolotl', 'violetaxolotl')", (XRPL, ANA))
            conn.execute("INSERT INTO wallets (chain, address, first_seen_at) VALUES (%s, %s, now()), (%s, %s, now())", (XRPL, ANA, XRPL, LEO))
            for i, topic in enumerate(topics):
                tx, who = f"{i:064d}", ANA if i < 5 else LEO
                conn.execute(
                    "INSERT INTO chain_votes (chain, tx_hash, block, tx_index, close_time, wallet_id, amount, memo_version, topic, candidate, memo, tx_result) "
                    "SELECT %s, %s, %s, 0, now() - interval '1 minute', id, 1, 2, %s, %s, '{}', 'tesSUCCESS' FROM wallets WHERE address = %s",
                    (XRPL, tx, i, topic, "merlin", who))
                conn.execute(
                    "INSERT INTO votes (chain, tx_hash, wallet_id, cast_at, accepted, topic_id, season_id, candidate_id, kind, vote_number, cost) "
                    "SELECT cv.chain, cv.tx_hash, cv.wallet_id, cv.close_time, true, t.id, s.id, tc.id, 'free', 1, 0 FROM chain_votes cv "
                    "JOIN topics t ON t.slug = cv.topic JOIN seasons s ON s.topic_id = t.id AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now()) "
                    "JOIN topic_candidates tc ON tc.topic_id = t.id JOIN nodes n ON n.id = tc.node_id AND n.slug = cv.candidate WHERE cv.tx_hash = %s", (tx,))
            before = conn.execute("SELECT * FROM votes ORDER BY tx_hash").fetchall()
        assert len(before) == 6
        assert [n for n in db.migrate(pool)] == [n for n, _ in db.migration_files() if n >= "0060"]
        store = Store(pool, Rules(cost_unit=1000, move_cooldown_seconds=3600))
        assert store.rebuild()["accepted"] == 6
        with pool.connection() as conn:
            assert conn.execute("SELECT * FROM votes ORDER BY tx_hash").fetchall() == before
            opened = conn.execute("SELECT address FROM forum_members WHERE account_opened_at IS NOT NULL").fetchall()
        assert [r["address"] for r in opened] == [ANA]
    finally:
        pool.close()
        with admin.connection() as conn:
            conn.execute(f"DROP SCHEMA {schema} CASCADE")
        admin.close()
