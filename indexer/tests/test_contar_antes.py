"""Contar antes: quien espera su voto adelanta la siguiente lectura de la red."""

import time
from threading import Thread
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.ingest import Bell, RestartWatch, read_round, run_forever

from test_reinicio import FakeNode, adapter_on, chain_rows
from test_votes import payment

TX = "AB" * 32
OTHER_TX = "CD" * 32


def took(bell, seconds, **how):
    start = time.monotonic()
    bell.wait(seconds, **how)
    return time.monotonic() - start


def test_without_anyone_waiting_the_pace_is_the_usual_one():
    assert took(Bell(gap=0.01), 0.3) >= 0.29


def test_someone_waiting_brings_the_next_read_forward_but_never_back_to_back():
    bell = Bell(gap=0.1)
    bell.ring()  # tocaron mientras se leía: también vale
    assert 0.09 <= took(bell, 5) < 1
    # Un toque adelanta una lectura, no las siguientes.
    assert took(bell, 0.3) >= 0.29


def test_a_ring_in_the_middle_of_the_wait_ends_it():
    bell = Bell(gap=0.01)
    Thread(target=lambda: (time.sleep(0.1), bell.ring())).start()
    assert 0.09 <= took(bell, 5) < 1


def test_early_reads_have_a_cap_per_minute():
    bell = Bell(gap=0.01, per_minute=2)
    for _ in range(2):
        bell.ring()
        assert took(bell, 5) < 1
    bell.ring()
    assert took(bell, 0.3) >= 0.29


def test_after_a_bad_read_nobody_can_hurry_it():
    bell = Bell(gap=0.01)
    bell.ring()
    assert took(bell, 0.3, early=False) >= 0.29


def test_a_round_says_whether_the_next_one_can_be_brought_forward(store, magos):
    """Si la red falla o parece reiniciada, las comprobaciones van a su ritmo: tres
    lecturas raras en tres segundos no deben bastar para olvidar lo leído."""
    node = FakeNode(1000, [payment(TX, "rFan1", "merlin", 1, ledger=100)])
    adapter, watch = adapter_on(node), RestartWatch(checks=3)
    assert read_round([adapter], store, watch) is True
    node.down = True
    assert read_round([adapter], store, watch) is False
    node.down = False
    assert read_round([adapter], store, watch) is True
    node.reset(50)
    assert read_round([adapter], store, watch) is False and watch.suspicious
    # El nodo contesta bien, pero con ledgers anteriores a lo leído.
    adapter.fetch_since = lambda cursor: ([], 50)
    assert read_round([adapter], store, watch) is False
    assert chain_rows(store) == 1


@pytest.fixture
def reading(store, magos):
    """El lector corriendo de verdad, con una vuelta normal larguísima."""
    node = FakeNode(1000)
    adapter, bell = adapter_on(node), Bell(gap=0.05)
    fetch = adapter.fetch_since
    state = SimpleNamespace(node=node, reads=0, stop=False)

    def counted(cursor):
        if state.stop:
            raise SystemExit  # termina el hilo
        state.reads += 1
        return fetch(cursor)

    adapter.fetch_since = counted
    settings = SimpleNamespace(adapters=lambda: [adapter], poll_seconds=60)
    thread = Thread(target=run_forever, args=(settings, store, bell), daemon=True)
    thread.start()
    state.web = TestClient(create_app(store, vote_awaited=bell.ring))
    until = time.monotonic() + 10
    while store.last_block() != 1000 and time.monotonic() < until:
        time.sleep(0.02)
    yield state
    state.stop = True
    bell.ring()
    thread.join(5)


def ask_until_found(web, tx, limit=10.0):
    start = time.monotonic()
    while time.monotonic() - start < limit:
        answer = web.get(f"/votes/xrpl-testnet/{tx}?v=2").json()
        if answer["found"]:
            return answer
        time.sleep(0.1)
    return None


def test_asking_for_a_vote_gets_it_counted_without_waiting_for_the_usual_round(reading):
    reading.node.validated = 1010
    reading.node.txs.append(payment(TX, "rFan1", "merlin", 1, ledger=1005))
    answer = ask_until_found(reading.web, TX)
    assert answer and answer["accepted"] and answer["candidate"] == "merlin"


def test_only_a_payment_still_unseen_wakes_the_reader(reading):
    """Ni un texto cualquiera, ni otra cadena, ni un voto que ya se contó."""
    reading.node.validated = 1010
    reading.node.txs.append(payment(TX, "rFan1", "merlin", 1, ledger=1005))
    assert ask_until_found(reading.web, TX)
    time.sleep(0.3)  # lo que hubiera quedado tocado
    before = reading.reads
    for path in (f"/votes/xrpl-testnet/{TX}", "/votes/xrpl-testnet/ABCDEF", f"/votes/otra-cadena/{OTHER_TX}",
                 f"/votes/xrpl-testnet/{OTHER_TX}Z"):
        assert reading.web.get(path).status_code == 200
    time.sleep(0.3)
    assert reading.reads == before
    assert reading.web.get(f"/votes/xrpl-testnet/{OTHER_TX}").json()["found"] is False
    time.sleep(0.3)
    assert reading.reads == before + 1
