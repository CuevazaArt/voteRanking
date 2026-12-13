from fastapi.testclient import TestClient

from voteranking_indexer.api import create_app
from voteranking_indexer.cost import vote_cost_drops
from voteranking_indexer.ingest import handle_entry
from voteranking_indexer.memo import VoteMemo, build_memo, parse_memos
from voteranking_indexer.store import Store

PROJECT = "rProjectAccountXXXXXXXXXXXXXXXXXX"


def payment(hash_, wallet, candidate, drops, ledger=10):
    memo = build_memo(VoteMemo("magos", "mas-poderoso", candidate))
    return {
        "hash": hash_,
        "ledger_index": ledger,
        "validated": True,
        "close_time_iso": "2026-12-13T03:00:00Z",
        "tx_json": {
            "TransactionType": "Payment",
            "Account": wallet,
            "Destination": PROJECT,
            "DeliverMax": str(drops),
            "Memos": [memo],
        },
        "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": str(drops)},
    }


def test_memo_roundtrip():
    memo = VoteMemo("magos", "mas-poderoso", "merlin")
    assert parse_memos([build_memo(memo)]) == memo
    assert parse_memos([{"Memo": {"MemoType": "00", "MemoData": "00"}}]) is None


def test_quadratic_cost():
    assert [vote_cost_drops(n, 1000) for n in (1, 2, 3, 4)] == [0, 1000, 4000, 9000]


def test_votes_and_ranking():
    store = Store(":memory:", cost_unit_drops=1000)
    assert handle_entry(payment("A", "rFan1", "merlin", 1), store, PROJECT)  # gratis
    assert not handle_entry(payment("B", "rFan1", "merlin", 500), store, PROJECT)
    assert handle_entry(payment("C", "rFan1", "merlin", 1000), store, PROJECT)
    assert handle_entry(payment("D", "rFan2", "gandalf", 1), store, PROJECT)
    # pago repetido: no cuenta dos veces
    assert not handle_entry(payment("D", "rFan2", "gandalf", 1), store, PROJECT)
    # pago sin memo o a otra cuenta: no es voto
    other = payment("E", "rFan3", "merlin", 1)
    other["tx_json"]["Destination"] = "rOtra"
    assert handle_entry(other, store, PROJECT) is None

    top = store.ranking("magos", "mas-poderoso")
    assert [(r["candidate"], r["votes"]) for r in top] == [("merlin", 2), ("gandalf", 1)]

    client = TestClient(create_app(store))
    assert client.get("/rankings").json() == [
        {"community": "magos", "ranking": "mas-poderoso", "votes": 3}
    ]
    assert len(client.get("/timeline").json()) == 3
    assert client.get("/rankings/magos/mas-poderoso/wallet/rFan1").json() == {
        "votes": 2,
        "next_cost_drops": 4000,
    }
