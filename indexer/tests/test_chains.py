import pytest

from voteranking_indexer.chains.xrpl import parse_entry
from voteranking_indexer.config import parse_chains
from voteranking_indexer.engine import Rules
from voteranking_indexer.ingest import sync_once
from voteranking_indexer.store import Store

from conftest import ts, vote
from test_votes import PROJECT, payment


class FakeAdapter:
    """Adaptador falso: sirve para probar el núcleo sin red."""

    unit = "units"

    def __init__(self, chain_id, votes, cursor):
        self.chain_id = chain_id
        self.votes = votes
        self.cursor = cursor
        self.asked = []

    def fetch_since(self, cursor):
        self.asked.append(cursor)
        return self.votes, self.cursor


def one(chain, h, wallet, amount=1):
    return vote(h, wallet, "merlin", "2026-08-01 10:00", amount, chain=chain)


def test_cursor_per_chain(store, magos):
    a = FakeAdapter("xrpl-testnet", [one("xrpl-testnet", "A", "w1")], 50)
    b = FakeAdapter("otra-cadena", [one("otra-cadena", "A", "w1")], 900)
    assert sync_once(a, store) == 1
    assert sync_once(b, store) == 1
    assert store.cursors() == {"xrpl-testnet": 50, "otra-cadena": 900}
    # el mismo hash en dos cadenas son dos votos distintos
    assert store.ranking("wizards", "most-powerful")[0]["votes"] == 2
    # cada cadena retoma desde su propio cursor
    a.votes = []
    sync_once(a, store)
    assert a.asked == [None, 50]
    # y el avance sobrevive a un reinicio del lector
    restarted = Store(store.pool, store.rules)
    assert restarted.cursors() == {"xrpl-testnet": 50, "otra-cadena": 900}


def test_wallet_counted_within_its_chain(store, magos):
    sync_once(FakeAdapter("xrpl-testnet", [one("xrpl-testnet", "A", "w1")], 1), store)
    assert store.wallet_votes("w1", "wizards", "most-powerful", "xrpl-testnet") == 1
    assert store.wallet_votes("w1", "wizards", "most-powerful", "otra-cadena") == 0


def test_idle_reader_leaves_the_database_asleep(pool, magos, monkeypatch):
    """Sin votos nuevos el lector no toca la base: así Neon puede dormirla
    y no se gastan las horas del plan gratis."""
    store = Store(pool, Rules(1000, 3600), cursor_save_seconds=3600)
    touched = []
    real = pool.connection
    monkeypatch.setattr(pool, "connection", lambda *a, **k: touched.append(1) or real(*a, **k))
    for cursor in (10, 11, 12):
        assert sync_once(FakeAdapter("xrpl-testnet", [], cursor), store) == 0
    assert store.cursors() == {"xrpl-testnet": 12} and touched == []  # el avance vive en memoria
    assert store.cursors() == {"xrpl-testnet": 12} and touched == []  # /health tampoco la toca
    # Con votos sí se guarda todo, avance incluido.
    sync_once(FakeAdapter("xrpl-testnet", [one("xrpl-testnet", "A", "w1")], 13), store)
    assert len(touched) == 1
    assert Store(pool, store.rules).cursors() == {"xrpl-testnet": 13}
    # Y sin votos, el avance se guarda de vez en cuando (aquí, siempre).
    eager = Store(pool, store.rules, cursor_save_seconds=0)
    sync_once(FakeAdapter("xrpl-testnet", [], 14), eager)
    assert Store(pool, store.rules).cursors() == {"xrpl-testnet": 14}


def test_votes_apply_in_chain_order(store, magos):
    """Dentro de un mismo bloque manda el orden de la transacción."""
    late = payment("B", "w1", "merlin", 1000, ledger=10, index=7)   # 2º voto de w1: pagado
    early = payment("A", "w1", "gandalf", 1, ledger=10, index=2)    # 1º: el gratis
    votes = [parse_entry(e, PROJECT, "xrpl-testnet") for e in (late, early)]
    assert [v.index for v in votes] == [7, 2] and votes[0].close_time == ts("2026-08-13 03:00")
    assert store.ingest("xrpl-testnet", votes, 10) == 2
    assert {v["candidate"]: v["kind"] for v in store.timeline()} == {"gandalf": "free", "merlin": "paid"}


def test_only_registered_test_chains():
    assert parse_chains("xrpl-testnet, xrpl-devnet") == ("xrpl-testnet", "xrpl-devnet")
    for bad in ("xrpl-mainnet", "ethereum", ""):
        with pytest.raises(SystemExit):
            parse_chains(bad)
