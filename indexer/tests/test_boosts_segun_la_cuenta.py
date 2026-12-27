"""No cuenta el voto pagado (Boost) de una cuenta de 13 a 17 años (migración 0061).

El sitio no la deja pagar; esto es para los pagos que llegan directo por XRPL. Su voto
gratis cuenta igual. En público el motivo no dice nada de la edad: el exacto lo ve su dueño.
"""

from __future__ import annotations

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import engine
from voteranking_indexer.api import create_app

from conftest import table, verdicts, vote
from test_solo_con_cuenta import XRPL, at, calculated, forum, read, sign_in  # noqa: F401  (forum es una fixture)

pytestmark = [pytest.mark.real_accounts, pytest.mark.new_accounts]

COUNTS, LEFT_OUT, WAITS = (True, None, "paid"), (False, engine.BOOST_AGE, "paid"), (False, engine.BOOST_NO_AGE, "paid")


def free_and_boost(wallet, free="A", boost="B", day="2026-08-01"):
    return vote(free, wallet, "merlin", f"{day} 10:00"), vote(boost, wallet, "merlin", f"{day} 11:00", amount=1000)


def test_only_the_free_vote_of_a_teen_counts(store, magos, pool, forum):  # noqa: F811
    sign_in(forum, "w1", years=15)
    sign_in(forum, "w2")
    read(store, *free_and_boost("w1"), *free_and_boost("w2", "C", "D"), until="2026-08-02 00:00")
    assert verdicts(pool) == {"A": (True, None, "free"), "B": LEFT_OUT, "C": (True, None, "free"), "D": COUNTS}
    assert table(store)[0] == ("merlin", 2) and store.ranking("most-powerful")[0]["paid_votes"] == 1
    # No gasta su lugar ni encarece a nadie.
    mine = store.wallet_status("w1", "most-powerful")
    assert mine["votes"] == 1 and mine["paid_votes"] == 0 and mine["next_cost_drops"] == 1000
    # Y su voto gratis se mueve como el de cualquiera.
    read(store, vote("E", "w1", "gandalf", "2026-08-03 10:00", move=True), until="2026-08-04 00:00")
    assert verdicts(pool)["E"] == (True, None, "free")


def test_another_reason_is_said_first(store, magos, pool, forum):  # noqa: F811
    """El motivo de la cuenta solo sale cuando no había otro."""
    sign_in(forum, "w1", years=15)
    read(store, vote("A", "w1", "merlin", "2026-08-01 10:00"), vote("B", "w1", "merlin", "2026-08-01 11:00", amount=10),
         until="2026-08-02 00:00")
    assert verdicts(pool)["B"] == (False, engine.UNDERPAID, "paid")


def test_a_boost_without_an_age_waits_for_the_answer(store, magos, pool, forum):  # noqa: F811
    """La edad se pregunta después de entrar: si el pago no esperara, contaría siempre."""
    read(store, *free_and_boost("w1"), *free_and_boost("w2", "C", "D"), until="2026-08-02 00:00")
    teen, adult = (sign_in(forum, w, "2026-08-02 00:00", years=None) for w in ("w1", "w2"))
    assert verdicts(pool) == {"A": (True, None, "free"), "B": WAITS, "C": (True, None, "free"), "D": WAITS}
    store.rebuild()
    assert verdicts(pool)["B"] == verdicts(pool)["D"] == WAITS
    version = store.version
    forum.set_age(teen, 15, at("2026-08-02 00:01"))
    forum.set_age(adult, 40, at("2026-08-02 00:02"))
    assert verdicts(pool)["B"] == LEFT_OUT and verdicts(pool)["D"] == COUNTS and store.version > version
    before = calculated(pool)
    store.rebuild()
    assert calculated(pool) == before


def test_correcting_the_age_only_changes_what_comes_next(store, magos, pool, forum):  # noqa: F811
    was_teen, was_adult = sign_in(forum, "w1", years=17), sign_in(forum, "w2")
    first = [*free_and_boost("w1"), *free_and_boost("w2", "C", "D")]
    read(store, *first, until="2026-08-02 00:00")
    forum.set_age(was_teen, 18, at("2026-08-03 00:00"))
    forum.set_age(was_adult, 16, at("2026-08-03 00:00"))
    then = [vote("E", "w1", "merlin", "2026-08-04 10:00", amount=1000), vote("F", "w2", "merlin", "2026-08-04 11:00", amount=4000)]
    read(store, *then, until="2026-08-05 00:00")
    paid = {tx: v for tx, v in verdicts(pool).items() if v[2] == "paid"}
    assert paid == {"B": LEFT_OUT, "D": COUNTS, "E": COUNTS, "F": LEFT_OUT}
    before = calculated(pool)
    store.rebuild()
    assert calculated(pool) == before
    # Ni borrar las cuentas, con todo lo que se sabía de su edad, cambia lo decidido.
    for wallet in ("w1", "w2"):
        forum.delete_account(sign_in(forum, wallet, "2026-08-06 00:00"), at("2026-08-06 00:00"))
    with pool.connection() as conn:
        forum.forget_expired(conn, at("2026-08-06 00:00") + timedelta(days=60))
        assert conn.execute("SELECT count(*) AS n FROM forum_members WHERE age_range IS NOT NULL").fetchone()["n"] == 0
    store.rebuild()
    assert calculated(pool) == before
    store.forget_chain()
    read(store, *first, *then, until="2026-08-05 00:00")
    assert calculated(pool) == before


def test_the_public_never_reads_that_it_is_the_age(store, magos, pool, forum):  # noqa: F811
    """El veredicto de una cuenta de 13 a 17 es idéntico al de una que no ha contestado."""
    sign_in(forum, "w1", years=15)
    sign_in(forum, "w2", years=None)
    read(store, vote("A", "w1", "merlin", "2026-08-01 10:00"), vote("C", "w2", "gandalf", "2026-08-01 10:00"),
         vote("B", "w1", "merlin", "2026-08-01 11:00", amount=1000), vote("D", "w2", "merlin", "2026-08-01 11:00", amount=1000),
         until="2026-08-02 00:00")
    client = TestClient(create_app(store, forum=forum))
    teen, unanswered = (client.get(f"/votes/{XRPL}/{tx}").json() for tx in "BD")
    assert teen["reason"] == engine.BOOST_UNAVAILABLE and not teen["accepted"] and not teen["waiting"]
    assert {**teen, "tx_hash": "", "wallet": ""} == {**unanswered, "tx_hash": "", "wallet": ""}
    # Ninguna otra lectura pública lo dice.
    for path in (f"/votes/{XRPL}/B", "/topics/most-powerful", "/topics/most-powerful/history",
                 f"/topics/most-powerful/wallet/w1?chain={XRPL}", "/timeline", "/identities?addresses=w1", "/everyone", "/past-votes", "/trends", "/home", "/fans", "/draws",
                 f"/wallets/w1/votes?chain={XRPL}"):
        answer = client.get(path)
        assert answer.status_code in (200, 403), path
        said = answer.text
        assert not any(word in said for word in ("boost_age", "boost_no_age", "teen", "age_range", "left_out")), path


def test_only_its_owner_reads_the_exact_reason(store, magos, pool, forum):  # noqa: F811
    read(store, *free_and_boost("w1", day="2026-08-01"), until="2026-08-02 00:00")
    client = TestClient(create_app(store, forum=forum))
    assert client.get("/jury-room/account/votes").status_code == 401
    nonce = forum.new_sign_in_nonce()["nonce"]
    token = forum.open_signed(nonce, "w1", "huella")["token"]
    headers = {"Authorization": f"Bearer {token}"}

    def left_out():
        return [(b["tx_hash"], b["reason"], b["paid_drops"], b["candidate"], b["topic"])
                for b in client.get("/jury-room/account/votes", headers=headers).json()["left_out_boosts"]]

    assert left_out() == [("B", engine.BOOST_NO_AGE, 1000, "merlin", "most-powerful")]
    forum.set_age(forum.session(token), 15)
    assert left_out() == [("B", engine.BOOST_AGE, 1000, "merlin", "most-powerful")]


def test_boosts_counted_before_this_rule_stay(store, magos, pool, forum):  # noqa: F811
    """También el que cuenta el lector de antes mientras el nuevo arranca."""
    sign_in(forum, "w1")
    read(store, *free_and_boost("w1"), until="2026-08-02 00:00")
    with pool.connection() as conn:
        conn.execute("UPDATE vote_admissions SET boost = NULL")
        conn.execute("UPDATE forum_members SET age_range = 'teen'")
    before = calculated(pool)
    store.rebuild()
    assert verdicts(pool)["B"] == COUNTS and calculated(pool) == before
