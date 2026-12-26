"""Resync automático: cuando la Testnet se reinicia, el lector lo nota solo.

Se prueba con un nodo de XRPL falso que responde como rippled: `account_tx`
falla si se le piden ledgers por delante del último validado, y `ledger`
dice cuál es ese último ledger.
"""

import logging

import pytest
from xrpl.models.requests import AccountTx, Ledger
from xrpl.models.response import Response, ResponseStatus

from voteranking_indexer.chains.xrpl import XrplAdapter
from voteranking_indexer.ingest import RestartWatch, sync_once

from conftest import table
from test_votes import PROJECT, payment


class FakeNode:
    """Un nodo de XRPL falso, con su historia y su último ledger validado."""

    def __init__(self, validated, txs=()):
        self.validated = validated
        self.txs = list(txs)
        self.down = False          # el nodo no contesta nada
        self.ledger_broken = False  # contesta account_tx con error, pero sabe su ledger

    def reset(self, validated, txs=()):
        """La red se reinicia: se borra todo y los ledgers empiezan de nuevo."""
        self.validated, self.txs = validated, list(txs)

    def request(self, req):
        if self.down:
            raise ConnectionError("el nodo no contesta")
        if isinstance(req, Ledger):
            return Response(status=ResponseStatus.SUCCESS, result={
                "ledger_index": self.validated, "validated": True,
                "ledger": {"ledger_index": str(self.validated)},
            })
        if isinstance(req, AccountTx):
            low = req.ledger_index_min
            if self.ledger_broken or low > self.validated:
                return Response(status=ResponseStatus.ERROR, result={
                    "error": "lgrIdxsInvalid", "error_message": "Ledger indexes invalid.",
                })
            found = [t for t in self.txs if low == -1 or t["ledger_index"] >= low]
            return Response(status=ResponseStatus.SUCCESS, result={
                "transactions": found, "ledger_index_min": max(low, 1), "ledger_index_max": self.validated,
            })
        raise AssertionError(f"pedido inesperado: {req}")


def adapter_on(node):
    adapter = XrplAdapter("xrpl-testnet", "https://falso.invalid", PROJECT)
    adapter.client = node
    return adapter


def chain_rows(store):
    with store.pool.connection() as conn:
        return conn.execute("SELECT count(*) AS n FROM chain_votes").fetchone()["n"]


def test_the_reader_resyncs_by_itself_after_a_testnet_restart(store, magos, caplog):
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100),
                           payment("B", "rFan2", "gandalf", 1, ledger=200)])
    adapter, watch = adapter_on(node), RestartWatch(checks=3)
    assert sync_once(adapter, store, watch) == 2
    assert store.cursors() == {"xrpl-testnet": 1000}

    # La Testnet se reinicia: los ledgers vuelven a números bajos y hay un voto nuevo.
    node.reset(50, [payment("C", "rFan3", "dumbledore", 1, ledger=20)])
    caplog.set_level(logging.INFO, logger="voteranking_indexer.ingest")
    # Las primeras vueltas el nodo rechaza el pedido; todavía no se borra nada.
    for _ in range(2):
        with pytest.raises(RuntimeError):
            sync_once(adapter, store, watch)
        assert chain_rows(store) == 2 and store.cursors() == {"xrpl-testnet": 1000}
    # A la tercera vuelta seguida se da por reiniciada: lo mismo que `resync`.
    assert sync_once(adapter, store, watch) == 0
    assert store.cursors() == {} and chain_rows(store) == 0
    assert any("se reinició" in r.getMessage() and "resync" in r.getMessage() for r in caplog.records)

    # La vuelta siguiente lee la red nueva desde el inicio.
    assert sync_once(adapter, store, watch) == 1
    assert store.cursors() == {"xrpl-testnet": 50}
    assert table(store) == [("dumbledore", 1), ("merlin", 0), ("gandalf", 0)]


def test_a_node_hiccup_never_wipes_what_was_read(store, magos):
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100)])
    adapter, watch = adapter_on(node), RestartWatch(checks=2)
    assert sync_once(adapter, store, watch) == 1

    # Un error de lectura con la red al día (o adelante) no es un reinicio.
    node.ledger_broken = True
    for _ in range(4):
        with pytest.raises(RuntimeError):
            sync_once(adapter, store, watch)
    # Un nodo que no contesta tampoco: no se sabe dónde va la red.
    node.ledger_broken, node.down = False, True
    for _ in range(4):
        with pytest.raises(ConnectionError):
            sync_once(adapter, store, watch)
    assert chain_rows(store) == 1 and store.cursors() == {"xrpl-testnet": 1000}

    # Verse atrás una vez, y luego al día, reinicia la cuenta: tiene que ser seguido.
    node.down = False
    node.validated = 10
    with pytest.raises(RuntimeError):
        sync_once(adapter, store, watch)
    node.validated = 1001
    assert sync_once(adapter, store, watch) == 0
    node.validated = 10
    with pytest.raises(RuntimeError):
        sync_once(adapter, store, watch)
    assert chain_rows(store) == 1


def test_without_a_watch_the_error_still_surfaces(store, magos):
    """`sync_once` sin vigilante se porta como siempre: el error sube y no se borra nada."""
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100)])
    adapter = adapter_on(node)
    assert sync_once(adapter, store) == 1
    node.reset(50)
    for _ in range(5):
        with pytest.raises(RuntimeError):
            sync_once(adapter, store)
    assert chain_rows(store) == 1


def test_latest_block_reads_the_validated_ledger():
    node = FakeNode(12345)
    assert adapter_on(node).latest_block() == 12345

    class Failing:
        def request(self, req):
            return Response(status=ResponseStatus.ERROR, result={"error": "noNetwork"})

    assert adapter_on(Failing()).latest_block() is None


def test_a_node_that_answers_from_an_earlier_ledger_is_not_mixed_in(store, magos):
    """Si el nodo contesta sin error pero con ledgers anteriores a lo ya leído,
    no se mezcla nada de la red nueva con la vieja hasta confirmar el reinicio."""
    node = FakeNode(1000, [payment("A", "rFan1", "merlin", 1, ledger=100)])
    adapter, watch = adapter_on(node), RestartWatch(checks=2)
    assert sync_once(adapter, store, watch) == 1

    class Earlier:
        chain_id = "xrpl-testnet"

        def fetch_since(self, cursor):
            return [], [], 40

        def latest_block(self):
            return 40

    assert sync_once(Earlier(), store, watch) == 0
    assert store.cursors() == {"xrpl-testnet": 1000} and chain_rows(store) == 1
    assert sync_once(Earlier(), store, watch) == 0
    assert store.cursors() == {} and chain_rows(store) == 0
