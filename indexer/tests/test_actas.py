"""La wallet de actas (actas.py): qué firma, con qué candados y qué pasa sin ella.
Todo sin red: la semilla es de mentira y se crea en cada prueba. Falta verla en la Testnet."""

from __future__ import annotations

import pytest
from xrpl.constants import CryptoAlgorithm
from xrpl.core import binarycodec
from xrpl.core.keypairs import is_valid_message
from xrpl.wallet import Wallet

from voteranking_indexer import actas
from voteranking_indexer.actas import RecordSigner, record_transaction
from voteranking_indexer.arte import MEMOS_LIMIT
from voteranking_indexer.config import Settings
from voteranking_indexer.draws import MEMO_TYPE_RECORD

PROJECT = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe"
TEXT = "voteRanking  *  SEASON 1 RECORD\nRecord SHA-256: " + "ab" * 32


class FakeClient:
    """Un nodo de mentira: contesta lo que se le deja preparado y anota lo que se le pide."""

    def __init__(self) -> None:
        self.asked: list = []
        self.answer: dict = {}
        self.ok = True

    def request(self, request):
        self.asked.append(request)
        client = self

        class Response:
            result = client.answer

            @staticmethod
            def is_successful() -> bool:
                return client.ok

        return Response()


@pytest.fixture
def wallet():
    return Wallet.create()


@pytest.fixture
def filled(monkeypatch):
    """`autofill` sin red: pone el número de secuencia, la comisión y el último ledger."""
    state = {"fee": "12"}

    def autofill(tx, client, *args, **kwargs):
        return type(tx).from_dict({**tx.to_dict(), "sequence": 7, "fee": state["fee"], "last_ledger_sequence": 1020})

    monkeypatch.setattr("xrpl.transaction.autofill", autofill)
    return state


def test_a_record_moves_nothing_by_default(wallet):
    tx = record_transaction(wallet.classic_address, [(MEMO_TYPE_RECORD, TEXT)])
    assert set(tx) == {"TransactionType", "Account", "Memos"} and tx["TransactionType"] == "AccountSet"
    note = tx["Memos"][0]["Memo"]
    assert bytes.fromhex(note["MemoType"]).decode() == "voteRanking/record/v1" and bytes.fromhex(note["MemoData"]).decode() == TEXT


def test_the_payment_form_sends_one_drop_to_the_project_account(wallet):
    tx = record_transaction(wallet.classic_address, [(MEMO_TYPE_RECORD, TEXT)], form="pago", project_account=PROJECT)
    assert (tx["TransactionType"], tx["Destination"], tx["Amount"]) == ("Payment", PROJECT, "1")
    with pytest.raises(ValueError):
        record_transaction(wallet.classic_address, [(MEMO_TYPE_RECORD, TEXT)], form="pago")
    with pytest.raises(ValueError):
        record_transaction(PROJECT, [(MEMO_TYPE_RECORD, TEXT)], form="pago", project_account=PROJECT)
    with pytest.raises(ValueError):
        record_transaction(wallet.classic_address, [(MEMO_TYPE_RECORD, TEXT)], form="regalo")


def test_a_record_needs_a_note_that_fits(wallet):
    with pytest.raises(ValueError):
        record_transaction(wallet.classic_address, [])
    with pytest.raises(ValueError):
        record_transaction(wallet.classic_address, [(MEMO_TYPE_RECORD, "x" * (MEMOS_LIMIT + 1))])
    # Dos notas en la misma transacción, si se decide que vayan juntas.
    two = record_transaction(wallet.classic_address, [(MEMO_TYPE_RECORD, TEXT), ("voteRanking/witness/v1", "season close")])
    assert len(two["Memos"]) == 2


@pytest.mark.parametrize("algorithm", [CryptoAlgorithm.ED25519, CryptoAlgorithm.SECP256K1])
def test_it_signs_with_the_records_wallet_and_nobody_else(algorithm, filled):
    wallet = Wallet.create(algorithm=algorithm)
    signer = RecordSigner(wallet.seed, "", expected=wallet.classic_address, project_account=PROJECT, client=FakeClient())
    assert signer.address == wallet.classic_address
    made = signer.prepare(MEMO_TYPE_RECORD, TEXT)
    seen = binarycodec.decode(made["blob"])
    assert (seen["TransactionType"], seen["Account"], seen["Sequence"], seen["Fee"]) == ("AccountSet", wallet.classic_address, 7, "12")
    assert "Destination" not in seen and "Amount" not in seen and made["last_ledger"] == 1020
    assert bytes.fromhex(seen["Memos"][0]["Memo"]["MemoData"]).decode() == TEXT
    # La firma es de esa wallet y cubre lo que dice la transacción.
    unsigned = {k: v for k, v in seen.items() if k != "TxnSignature"}
    assert is_valid_message(bytes.fromhex(binarycodec.encode_for_signing(unsigned)), bytes.fromhex(seen["TxnSignature"]),
                            seen["SigningPubKey"])
    assert len(made["tx_hash"]) == 64 and made["tx_json"]["Account"] == wallet.classic_address
    # Lo que se guarda y lo que se enseña nunca lleva la semilla.
    assert wallet.seed not in repr(signer) + str(made)


def test_the_payment_form_is_signed_the_same_way(wallet, filled):
    signer = RecordSigner(wallet.seed, "", form="pago", project_account=PROJECT, client=FakeClient())
    seen = binarycodec.decode(signer.prepare(MEMO_TYPE_RECORD, TEXT, [("voteRanking/witness/v1", "season close")])["blob"])
    assert (seen["TransactionType"], seen["Destination"], seen["Amount"], len(seen["Memos"])) == ("Payment", PROJECT, "1", 2)


def test_it_waits_when_the_network_fee_is_high(wallet, filled):
    filled["fee"] = str(actas.MAX_FEE_DROPS + 1)
    signer = RecordSigner(wallet.seed, "", client=FakeClient())
    with pytest.raises(RuntimeError):
        signer.prepare(MEMO_TYPE_RECORD, TEXT)


def test_a_wrong_setup_is_refused_without_showing_the_seed(wallet):
    other = Wallet.create()
    for call in (lambda: RecordSigner(wallet.seed, "", expected=other.classic_address, client=FakeClient()),
                 lambda: RecordSigner(wallet.seed, "", project_account=wallet.classic_address, client=FakeClient()),
                 lambda: RecordSigner(wallet.seed, "", form="pago", client=FakeClient()),
                 lambda: RecordSigner(wallet.seed, "", form="regalo", client=FakeClient()),
                 lambda: RecordSigner("no-es-una-semilla", "", client=FakeClient())):
        with pytest.raises(ValueError) as exc:
            call()
        assert wallet.seed not in str(exc.value) and "no-es-una-semilla" not in str(exc.value)
        assert exc.value.__cause__ is None


def test_it_only_talks_to_a_test_network(wallet):
    with pytest.raises(SystemExit):
        RecordSigner(wallet.seed, "https://xrplcluster.com")
    assert RecordSigner(wallet.seed, "https://s.altnet.rippletest.net:51234").address == wallet.classic_address


def test_sending_and_asking_how_it_went(wallet):
    client = FakeClient()
    signer = RecordSigner(wallet.seed, "", client=client)
    client.answer = {"engine_result": "tesSUCCESS", "accepted": True}
    assert signer.submit("ABCD") == {"result": "tesSUCCESS", "accepted": True}
    assert client.asked[-1].tx_blob == "ABCD"
    with pytest.raises(ValueError):
        signer.submit("")
    client.answer = {"validated": True, "ledger_index": 99, "meta": {"TransactionResult": "tesSUCCESS"}}
    assert signer.status("A" * 64) == {"validated": True, "result": "tesSUCCESS", "ledger": 99}
    client.answer = {"validated": False}
    assert signer.status("A" * 64) == {"validated": False, "result": None, "ledger": None}
    client.ok = False  # la red no la conoce todavía
    assert signer.status("A" * 64) == {"validated": False, "result": None, "ledger": None}


def test_without_the_seed_there_is_no_signer_and_a_bad_one_leaves_it_off(wallet, monkeypatch, caplog):
    base = {"DATABASE_URL": "postgresql://x/y", "VR_PROJECT_ACCOUNT": PROJECT}
    for name in ("VR_SORTEO", "VR_SORTEO_SOLO_DEL_SITIO", "VR_ACTAS_SEMILLA", "VR_ACTAS_CUENTA", "VR_ACTAS_FORMA"):
        monkeypatch.delenv(name, raising=False)
    for name, value in base.items():
        monkeypatch.setenv(name, value)
    off = Settings.from_env()
    assert (off.draws, off.draws_site_only, off.records_form) == (False, False, "sin-pago") and off.record_signer() is None
    assert off.draw_rules().site_entries_only is False

    monkeypatch.setenv("VR_SORTEO", "1")
    monkeypatch.setenv("VR_SORTEO_SOLO_DEL_SITIO", "1")
    monkeypatch.setenv("VR_ACTAS_SEMILLA", wallet.seed)
    monkeypatch.setenv("VR_ACTAS_CUENTA", wallet.classic_address)
    on = Settings.from_env()
    assert on.draws and on.draw_rules().site_entries_only is True
    assert on.record_signer().address == wallet.classic_address
    # La semilla no sale al imprimir la configuración.
    assert wallet.seed not in repr(on)

    monkeypatch.setenv("VR_ACTAS_CUENTA", Wallet.create().classic_address)
    wrong = Settings.from_env()
    assert wrong.record_signer() is None
    assert "VR_ACTAS_CUENTA" in caplog.text and wallet.seed not in caplog.text
