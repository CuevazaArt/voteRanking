import pytest

from voteranking_indexer.chains import ChainVote
from voteranking_indexer.config import parse_chains
from voteranking_indexer.ingest import sync_once
from voteranking_indexer.memo import VoteMemo
from voteranking_indexer.store import Store

MEMO = VoteMemo("magos", "mas-poderoso", "merlin")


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


def vote(chain, h, wallet, amount=1):
    return ChainVote(chain, h, 5, 1_700_000_000, wallet, MEMO, amount)


def test_cursor_per_chain():
    store = Store(":memory:", cost_unit_drops=1000)
    a = FakeAdapter("xrpl-testnet", [vote("xrpl-testnet", "A", "w1")], 50)
    b = FakeAdapter("otra-cadena", [vote("otra-cadena", "A", "w1")], 900)
    assert sync_once(a, store) == 1
    assert sync_once(b, store) == 1
    assert store.cursors() == {"xrpl-testnet": 50, "otra-cadena": 900}
    # el mismo hash en dos cadenas son dos votos distintos
    assert store.ranking("magos", "mas-poderoso")[0]["votes"] == 2
    # cada cadena retoma desde su propio cursor
    a.votes = []
    sync_once(a, store)
    assert a.asked == [None, 50]


def test_wallet_counted_within_its_chain():
    store = Store(":memory:", cost_unit_drops=1000)
    sync_once(FakeAdapter("xrpl-testnet", [vote("xrpl-testnet", "A", "w1")], 1), store)
    assert store.wallet_votes("w1", "magos", "mas-poderoso", "xrpl-testnet") == 1
    assert store.wallet_votes("w1", "magos", "mas-poderoso", "otra-cadena") == 0


def test_only_registered_test_chains():
    assert parse_chains("xrpl-testnet, xrpl-devnet") == ("xrpl-testnet", "xrpl-devnet")
    for bad in ("xrpl-mainnet", "ethereum", ""):
        with pytest.raises(SystemExit):
            parse_chains(bad)
