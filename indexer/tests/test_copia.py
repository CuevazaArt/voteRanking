"""La copia completa: cada transacción nuestra se guarda entera (regla 3 de uso del ledger,
docs/DATOS_EN_RED.md, sección 1 bis)."""

import psycopg
import pytest
from fastapi.testclient import TestClient
from xrpl.models.transactions import Memo, Payment
from xrpl.models.transactions.transaction import Transaction
from xrpl.transaction import sign
from xrpl.wallet import Wallet

from voteranking_indexer.api import create_app
from voteranking_indexer.chains.xrpl import XrplAdapter, copy_entry
from voteranking_indexer.ciclo import LIST_MEMO_TYPE
from voteranking_indexer.forum import Forum
from voteranking_indexer.ingest import RestartWatch, sync_once
from voteranking_indexer.memo import MEMO_TYPE, MEMO_TYPE_SUPPORT, VoteMemo, build_memo, own_note, to_hex
from voteranking_indexer.store import Store

from conftest import table
from test_reinicio import FakeNode, adapter_on
from test_votes import PROJECT, payment

XRPL = "xrpl-testnet"
ART = {"Memo": {"MemoType": to_hex("voteRanking/art/v1"), "MemoData": to_hex("  /\\_/\\\n ( o.o )")}}


def support(tx, wallet, ledger=10, drops=5_000_000):
    entry = payment(tx, wallet, "merlin", drops, ledger=ledger)
    entry["tx_json"]["Memos"] = [{"Memo": {"MemoType": to_hex(MEMO_TYPE_SUPPORT), "MemoData": to_hex("{}")}}]
    return entry


def final_list(tx, ledger=10):
    """La huella de la lista final de una ronda: sale de la cuenta del proyecto."""
    return {"hash": tx, "ledger_index": ledger, "validated": True, "close_time_iso": "2026-08-13T03:00:00Z",
            "tx_json": {"TransactionType": "AccountSet", "Account": PROJECT,
                        "Memos": [{"Memo": {"MemoType": to_hex(LIST_MEMO_TYPE), "MemoData": "AB"}}]},
            "meta": {"TransactionResult": "tesSUCCESS", "TransactionIndex": 3}}


def copies(store) -> dict[str, dict]:
    with store.pool.connection() as conn:
        return {r["tx_hash"]: r for r in conn.execute("SELECT * FROM chain_transactions").fetchall()}


def test_votes_and_support_are_kept_whole(store, magos):
    voted = payment("A", "rFan1", "merlin", 1, ledger=100)
    voted["tx_json"] |= {"Fee": "12", "TxnSignature": "3045", "SigningPubKey": "ED01"}
    voted["tx_json"]["Memos"].append(ART)
    failed = payment("F", "rFan2", "gandalf", 1, ledger=110)
    failed["meta"]["TransactionResult"] = "tecUNFUNDED_PAYMENT"
    unknown = payment("X", "rFan3", "sauron", 1, ledger=120)
    old_note = payment("V1", "rFan4", "merlin", 1, ledger=125)
    old_note["tx_json"]["Memos"][0]["Memo"]["MemoType"] = to_hex("voteRanking/v1")
    entries = {"A": voted, "F": failed, "X": unknown, "V1": old_note, "S": support("S", "rFan1", 130),
               "L": final_list("L", 140)}
    node = FakeNode(1000, entries.values())
    # Lo que no es nuestro no se copia: sin nota, con otra nota, o que no llega a la cuenta ni sale de ella.
    bare = payment("N", "rFan5", "merlin", 1, ledger=150)
    bare["tx_json"].pop("Memos")
    other = payment("O", "rFan5", "merlin", 1, ledger=151)
    other["tx_json"]["Memos"][0]["Memo"]["MemoType"] = to_hex("otra-app/v1")
    elsewhere = payment("E", "rFan5", "merlin", 1, ledger=152)
    elsewhere["tx_json"]["Destination"] = "rOtra"
    node.txs += [bare, other, elsewhere]

    assert sync_once(adapter_on(node), store, RestartWatch()) == 3  # A, F y X son votos; solo A cuenta
    kept = copies(store)
    assert {tx: r["entry"] for tx, r in kept.items()} == entries
    assert {tx: r["note"] for tx, r in kept.items()} == {
        "A": MEMO_TYPE, "F": MEMO_TYPE, "X": MEMO_TYPE, "V1": "voteRanking/v1", "S": MEMO_TYPE_SUPPORT,
        "L": LIST_MEMO_TYPE}
    assert (kept["L"]["block"], kept["L"]["tx_index"], kept["L"]["reset_id"]) == (140, 3, None)
    assert store.own_transaction(XRPL, "A") == voted and store.own_transaction(XRPL, "N") is None
    # La copia no cambia el conteo.
    assert table(store) == [("merlin", 1), ("gandalf", 0), ("dumbledore", 0)]


def test_the_copy_is_enough_to_prove_the_transaction(store, magos):
    """Con lo guardado se vuelve a calcular el identificador que le dio la red: no falta nada."""
    fan, project = Wallet.create(), Wallet.create()
    signed = sign(Payment(
        account=fan.address, destination=project.address, amount="1", fee="12", sequence=7, last_ledger_sequence=90,
        memos=[Memo(memo_type=m["Memo"]["MemoType"], memo_data=m["Memo"]["MemoData"])
               for m in (build_memo(VoteMemo("most-powerful", "merlin")), ART)]), fan)
    tx = signed.to_xrpl()
    amount = tx.pop("Amount")  # la API v2 lo llama DeliverMax
    node = FakeNode(90, [{"hash": signed.get_hash(), "ledger_index": 80, "validated": True,
                          "close_time_iso": "2026-08-13T03:00:00Z", "tx_json": {**tx, "DeliverMax": amount},
                          "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": amount, "TransactionIndex": 0}}])
    adapter = XrplAdapter(XRPL, "https://falso.invalid", project.address)
    adapter.client = node
    assert sync_once(adapter, store, RestartWatch()) == 1
    kept = dict(store.own_transaction(XRPL, signed.get_hash())["tx_json"])
    kept["Amount"] = kept.pop("DeliverMax")
    assert Transaction.from_xrpl(kept).get_hash() == signed.get_hash()


def test_what_was_read_before_is_copied_once(store, magos, pool):
    """Una base de antes de la migración 0040: tiene votos y un cursor, pero ninguna copia."""
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100), support("S", "rFan2", 150),
                           payment("B", "rFan2", "gandalf", 1, ledger=200)])
    sync_once(adapter_on(node), store, RestartWatch())
    before = table(store)
    with pool.connection() as conn:
        conn.execute("ALTER TABLE chain_transactions DISABLE TRIGGER USER")
        conn.execute("DELETE FROM chain_transactions")
        conn.execute("ALTER TABLE chain_transactions ENABLE TRIGGER USER")
        conn.execute("UPDATE cursors SET whole_copy = false")

    reader = Store(pool, store.rules)  # el lector arranca con la versión nueva
    assert reader.last_block() == 1000 and not reader.whole_copy(XRPL)
    asked = []
    adapter = adapter_on(node)
    fetch = adapter.fetch_since
    adapter.fetch_since = lambda cursor: asked.append(cursor) or fetch(cursor)
    node.txs.append(payment("C", "rFan3", "merlin", 1, ledger=1001))
    node.validated = 1002
    assert sync_once(adapter, reader, RestartWatch()) == 1  # solo C es nuevo: A y B no se cuentan otra vez
    assert set(copies(reader)) == {"A", "S", "B", "C"}
    assert table(reader) == [("merlin", 2), ("gandalf", 1), ("dumbledore", 0)] != before
    sync_once(adapter, reader, RestartWatch())
    assert asked == [None, 1002]
    assert Store(pool, store.rules).whole_copy(XRPL)  # y al volver a arrancar ya no relee


def test_a_restart_keeps_the_copies_and_says_which_network(store, magos):
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100), support("S", "rFan1", 200)])
    adapter, watch = adapter_on(node), RestartWatch(checks=1)
    sync_once(adapter, store, watch)
    node.reset(50, [support("T", "rFan2", 20)])
    assert sync_once(adapter, store, watch) == 0
    assert not store.whole_copy(XRPL)
    sync_once(adapter, store, watch)
    kept = copies(store)
    with store.pool.connection() as conn:
        reset = conn.execute("SELECT id FROM chain_resets").fetchone()["id"]
    assert {tx: r["reset_id"] for tx, r in kept.items()} == {"A": reset, "S": reset, "T": None}


def test_rereading_the_same_network_brings_the_copies_back(store, magos):
    """Un `resync` a mano, sin reinicio: la red vuelve a darlas, así que siguen vivas."""
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100)])
    adapter = adapter_on(node)
    sync_once(adapter, store, RestartWatch())
    store.forget_chain()
    assert copies(store)["A"]["reset_id"] is not None
    sync_once(adapter, store, RestartWatch())
    assert copies(store)["A"]["reset_id"] is None and len(copies(store)) == 1


def test_trove_reads_the_art_from_our_copy(store, magos, pool):
    """El sitio funciona con su copia: no le pregunta a la red por un voto que ya tiene entero."""
    def no_network(_: str) -> dict:
        raise AssertionError("no hacía falta leer la red")

    tx = "AB" * 32
    voted = payment(tx, "rFan1", "merlin", 1, ledger=100)
    voted["tx_json"]["Memos"].append(ART)
    sync_once(adapter_on(FakeNode(1000, [voted])), store, RestartWatch())
    client = TestClient(create_app(store, forum=Forum(pool, project_account=PROJECT, fetch_tx=no_network)))
    assert client.get(f"/votes/{XRPL}/{tx}/art").json()["text"] == bytes.fromhex(ART["Memo"]["MemoData"]).decode()


@pytest.mark.parametrize("sql", [
    "DELETE FROM chain_transactions",
    "TRUNCATE chain_transactions",
    "UPDATE chain_transactions SET entry = '{}'",
])
def test_the_copy_is_not_erased_or_edited(store, magos, sql):
    sync_once(adapter_on(FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100)])), store, RestartWatch())
    with pytest.raises(psycopg.errors.RestrictViolation):
        with store.pool.connection() as conn:
            conn.execute(sql)
    assert copies(store)["A"]["entry"]["hash"] == "A"


def test_a_strange_note_never_stops_the_reader():
    for kind in ("ZZ", "FF", to_hex("voteRanking/\x00"), "", to_hex("voteranking/v2")):
        assert own_note([{"Memo": {"MemoType": kind}}]) is None
    assert own_note(None) is None and own_note([ART]) == "voteRanking/art/v1"
    pending = payment("P", "rFan1", "merlin", 1) | {"validated": False}
    assert copy_entry(pending, PROJECT, XRPL) is None
