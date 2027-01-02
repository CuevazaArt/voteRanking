"""Los votos que firma una wallet que no es Xaman (signed_votes.py), con firmas de verdad, un
nodo de XRPL de mentira y PostgreSQL de verdad. Falta verlo con la wallet real (docs/OTHER_WALLETS.md)."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from xrpl.constants import CryptoAlgorithm
from xrpl.core.binarycodec import decode, encode, encode_for_signing
from xrpl.core.keypairs import sign as keypairs_sign
from xrpl.models.transactions.transaction import Transaction
from xrpl.wallet import Wallet

from voteranking_indexer import signed_votes as module
from voteranking_indexer.api import create_app
from voteranking_indexer.arte import VoteArt
from voteranking_indexer.chains.xrpl import parse_entry
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.memo import VoteMemo, parse_memos
from voteranking_indexer.qr_del_voto import VoteQr
from voteranking_indexer.signed_votes import WALLETS, Doors, SignedVotes, XrplNode, tx_id
from voteranking_indexer.xaman import WalletRequests

PROJECT = Wallet.create().classic_address
ANA, LEO = Wallet.create(CryptoAlgorithm.ED25519), Wallet.create(CryptoAlgorithm.SECP256K1)
NOW = datetime(2027, 1, 4, 12, 0, tzinfo=timezone.utc)
SITE = "voteranking.app"
TOPIC, MERLIN, FAUST = "most-powerful", "merlin", "faust"


def signed(tx: dict, wallet: Wallet = ANA, **changes) -> str:
    """Lo que devuelve una wallet: el mismo pago con su llave y su firma."""
    tx = {**tx, **changes, "SigningPubKey": wallet.public_key}
    return encode({**tx, "TxnSignature": keypairs_sign(bytes.fromhex(encode_for_signing(tx)), wallet.private_key)})


class FakeNode:
    """Un nodo que lleva la secuencia de cada cuenta, como la red."""

    def __init__(self) -> None:
        self.sequences: dict[str, int] = {}
        self.ledger = 5_000
        self.sent: list[str] = []
        self.known: set[str] = set()
        self.down = False
        self.says: dict | None = None

    def _up(self) -> None:
        if self.down:
            raise OSError("sin red")

    def account(self, address: str) -> dict | None:
        self._up()
        if address not in self.sequences:
            return None
        return {"sequence": self.sequences[address], "balance": 100_000_000, "ledger": self.ledger}

    def fee(self) -> int:
        self._up()
        return 12

    def submit(self, blob: str) -> dict:
        self.sent.append(blob)
        self._up()
        if self.says is not None:
            return self.says
        tx = decode(blob)
        if tx["Sequence"] < self.sequences[tx["Account"]]:
            return {"engine_result": "tefPAST_SEQ", "applied": False, "broadcast": False, "queued": False, "kept": False}
        if tx["LastLedgerSequence"] < self.ledger:
            return {"engine_result": "tefMAX_LEDGER", "applied": False}
        self.sequences[tx["Account"]] += 1
        self.known.add(tx_id(blob))
        return {"engine_result": "tesSUCCESS", "applied": True, "broadcast": True}

    def knows(self, tx_hash: str) -> bool:
        self._up()
        return tx_hash in self.known


@pytest.fixture
def node():
    fake = FakeNode()
    fake.sequences = {ANA.classic_address: 40, LEO.classic_address: 7}
    return fake


@pytest.fixture
def reader():
    """Lo que ya sabe el lector: los veredictos y hasta qué ledger leyó."""
    return SimpleNamespace(verdicts={}, up_to=0)


@pytest.fixture
def forum(pool, magos):  # los temas de ejemplo, en la base
    return Forum(pool, project_account=PROJECT, sites=(SITE,))


def service(forum, node, reader, open="joey", trial="", secret="el-secreto", **extra) -> SignedVotes:
    return SignedVotes(forum, WalletRequests(forum, None, secret=secret, **extra), node, doors=Doors(open, trial), secret=secret,
                       verdict=lambda tx, chain: reader.verdicts.get(tx), read_up_to=lambda chain: reader.up_to)


@pytest.fixture
def votes(forum, node, reader):
    return service(forum, node, reader)


def member(forum, wallet: Wallet = ANA) -> dict:
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, wallet.classic_address, "wallet", NOW)["token"]
    return forum.session(token, NOW)


def ask(votes, wallet: Wallet = ANA, used: str = "joey", **what) -> dict:
    return votes.ask(member(votes.forum, wallet), wallet=used, **{"topic": TOPIC, "candidate": MERLIN, **what})


def send(votes, asked: dict, blob: str, wallet: Wallet = ANA, used: str = "joey") -> dict:
    return votes.send(member(votes.forum, wallet), wallet=used, seal=asked["seal"], signed_blob=blob)


def fails(call, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        call(*args, **kwargs)
    return exc.value.code


# ================= Entregar el pago =================

def test_the_whole_payment_is_ours(votes):
    asked = ask(votes)
    tx = asked["tx"]
    assert {k: v for k, v in tx.items() if k != "Memos"} == {
        "TransactionType": "Payment", "Account": ANA.classic_address, "Destination": PROJECT, "Amount": "1", "Fee": "12",
        "Sequence": 40, "LastLedgerSequence": 5_100}
    assert parse_memos(tx["Memos"]) == VoteMemo(TOPIC, MERLIN)
    assert asked["network"] == "TESTNET"
    assert parse_memos(ask(votes, candidate=FAUST, move=True)["tx"]["Memos"]) == VoteMemo(TOPIC, FAUST, True)
    assert ask(votes, amount=2_000)["tx"]["Amount"] == "2000"


def test_the_notes_are_the_same_ones_xaman_gets(forum, node, reader):
    extra = {"art": VoteArt("1"), "qr": VoteQr("1")}
    votes = service(forum, node, reader, **extra)
    ours = ask(votes)["tx"]["Memos"]
    theirs, _ = votes.requests._vote_payment_and_qr(TOPIC, MERLIN, 1, address=ANA.classic_address)
    assert ours == theirs["Memos"]


@pytest.mark.parametrize(("what", "why"), [
    ({"topic": "no-existe"}, "not_found"), ({"candidate": "tampoco"}, "not_found"), ({"candidate": 'x"},{'}, "not_found"),
    ({"amount": 0}, "bad_amount"), ({"amount": module.MAX_DROPS + 1}, "bad_amount"),
])
def test_only_a_vote_that_exists(votes, what, why):
    assert fails(ask, votes, **what) == why


def test_a_wallet_without_test_xrp_is_told(votes, node):
    node.sequences.clear()
    assert fails(ask, votes) == "no_test_xrp"
    node.down = True
    assert fails(ask, votes) == "chain_unavailable"


def test_boosts_need_an_adult_and_votes_need_a_session(votes, forum):
    assert fails(votes.ask, None, wallet="joey", topic=TOPIC, candidate=MERLIN) == "login_required"
    ana = member(forum)
    with forum.pool.connection() as conn:
        conn.execute("UPDATE forum_members SET age_range = 'teen'")
    teen = {**ana, "age_range": "teen"}
    assert votes.ask(teen, wallet="joey", topic=TOPIC, candidate=MERLIN)["tx"]
    assert fails(votes.ask, teen, wallet="joey", topic=TOPIC, candidate=MERLIN, amount=2_000) == "pay_age"
    assert fails(votes.ask, {**ana, "method": "practice"}, wallet="joey", topic=TOPIC, candidate=MERLIN) == "signature_required"


# ================= Recibirlo firmado =================

@pytest.mark.parametrize("wallet", [ANA, LEO], ids=["ed25519", "secp256k1"])
def test_the_signed_vote_is_sent_and_the_reader_understands_it(votes, node, wallet):
    asked = ask(votes, wallet)
    blob = signed(asked["tx"], wallet)
    out = send(votes, asked, blob, wallet)
    assert node.sent == [blob]
    assert out == {"txid": Transaction.from_blob(blob).get_hash(), "hex": blob, "dispatched_result": "tesSUCCESS"}
    read = parse_entry({"tx_json": decode(blob), "hash": out["txid"], "validated": True, "ledger_index": 5_001,
                        "close_time_iso": "2027-01-04T12:00:00Z",
                        "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": "1"}}, PROJECT, "xrpl-testnet")
    assert (read.wallet, read.memo, read.amount) == (wallet.classic_address, VoteMemo(TOPIC, MERLIN), 1)


OTHER_NOTE = [{"Memo": {"MemoType": "AB", "MemoData": "CD"}}]


@pytest.mark.parametrize("change", [
    {"Destination": LEO.classic_address}, {"Amount": "2"}, {"Amount": "1000000"}, {"Fee": "13"}, {"Fee": "1000000"},
    {"Sequence": 41}, {"LastLedgerSequence": 5_101}, {"LastLedgerSequence": 4_000_000_000}, {"Memos": OTHER_NOTE},
    {"NetworkID": 21337}, {"SourceTag": 7}, {"DestinationTag": 7}, {"Flags": 0x00020000}, {"SendMax": "5"},
    {"InvoiceID": "A" * 64}, {"TransactionType": "AccountDelete"},
], ids=lambda c: next(iter(c)) + str(next(iter(c.values())))[:8])
def test_anything_that_changed_is_refused(votes, node, change):
    asked = ask(votes)
    tx = {**asked["tx"], **change}
    if change.get("TransactionType"):
        tx.pop("Amount")
    assert fails(send, votes, asked, signed(tx)) == "vote_changed"
    assert node.sent == []


def test_notes_must_come_back_whole(votes, node):
    asked = ask(votes)
    memos = asked["tx"]["Memos"]
    for changed in ([*memos, *OTHER_NOTE], memos[1:] or OTHER_NOTE, [*memos, *memos]):
        assert fails(send, votes, asked, signed(asked["tx"], Memos=changed)) == "vote_changed"
    without = {k: v for k, v in asked["tx"].items() if k != "LastLedgerSequence"}
    assert fails(send, votes, asked, signed(without)) == "vote_changed"
    assert node.sent == []


def test_a_signed_vote_can_never_be_valid_on_mainnet(votes, node):
    """Testnet y Mainnet no usan NetworkID: el mismo pago firmado se podría copiar de una a otra.
    Lo impide su último ledger, que en Mainnet ya pasó."""
    asked = ask(votes)
    assert "NetworkID" not in asked["tx"]
    assert asked["tx"]["LastLedgerSequence"] == node.ledger + 100 < module.MAINNET_IS_PAST
    mainnet = FakeNode()
    mainnet.sequences, mainnet.ledger = dict(node.sequences), module.MAINNET_IS_PAST  # misma cuenta y misma secuencia
    assert mainnet.submit(signed(asked["tx"]))["engine_result"] == "tefMAX_LEDGER"
    node.ledger = module.MAINNET_IS_PAST - 100  # si Testnet llegara hasta ahí, no se entrega nada
    assert fails(ask, votes) == "chain_unavailable"
    node.ledger -= 1
    assert "tx" in ask(votes)


def test_a_flag_that_changes_nothing_is_fine(votes):
    for flags in (0, 0x80000000):
        asked = ask(votes, LEO)
        assert send(votes, asked, signed(asked["tx"], LEO, Flags=flags), LEO)["dispatched_result"] == "tesSUCCESS"
        votes._sent.clear()


def test_only_the_wallet_that_asked_can_sign_and_send(votes, node):
    asked = ask(votes)
    # Otra wallet firma el pago de Ana, o lo manda desde su sesión, o lo pone a su nombre.
    assert fails(send, votes, asked, signed(asked["tx"], LEO)) == "bad_vote_signature"
    assert fails(send, votes, asked, signed(asked["tx"]), LEO) == "wrong_wallet"
    assert fails(send, votes, asked, signed({**asked["tx"], "Account": LEO.classic_address}, LEO), LEO) == "vote_changed"
    good = signed(asked["tx"])
    broken = decode(good) | {"TxnSignature": "00" * 64}
    assert fails(send, votes, asked, encode(broken)) == "bad_vote_signature"
    unsigned = {**asked["tx"], "SigningPubKey": ""}
    assert fails(send, votes, asked, encode(unsigned)) == "bad_vote_signature"
    signers = [{"Signer": {"Account": LEO.classic_address, "SigningPubKey": LEO.public_key, "TxnSignature": "AB"}}]
    assert fails(send, votes, asked, encode({**unsigned, "Signers": signers})) == "vote_changed"
    assert node.sent == []


@pytest.mark.parametrize("blob", ["", "zz", "12", "00" * 40])
def test_garbage_is_refused(votes, node, blob):
    asked = ask(votes)
    assert fails(send, votes, asked, blob) == "vote_changed"
    assert fails(send, votes, asked, signed(asked["tx"]) + "00") == "vote_changed"
    assert node.sent == []


def test_the_seal_is_for_that_payment_only(votes, forum, node, reader):
    first, second = ask(votes), ask(votes, candidate=FAUST)
    assert first["seal"] != second["seal"]
    for seal in (second["seal"], "", "é", "0" * 64):
        assert fails(votes.send, member(forum), wallet="joey", seal=seal, signed_blob=signed(first["tx"])) == "vote_changed"
    # Con el mismo secreto, un servidor que se reinició lo sigue reconociendo; con otro, no.
    blob = signed(first["tx"])
    assert fails(send, service(forum, node, reader, secret="otro"), first, blob) == "vote_changed"
    assert fails(send, service(forum, node, reader, secret=""), first, blob) == "vote_changed"
    assert send(service(forum, node, reader), first, blob)["dispatched_result"] == "tesSUCCESS"


# ================= Las wallets que ponen su propio plazo =================

@pytest.fixture
def crossmark(forum, node, reader):
    return service(forum, node, reader, open="joey,crossmark")


def deadline(asked: dict) -> int:
    """Hasta qué ledger se acepta el plazo de la wallet: lo dice el sello."""
    return int(asked["seal"].split(".")[0])


def test_crossmark_gets_the_payment_without_a_deadline_and_puts_its_own(crossmark, node):
    """Crossmark cambia el plazo que se le da y lo avisa como un riesgo: se le entrega sin él."""
    asked = ask(crossmark, used="crossmark")
    assert "LastLedgerSequence" not in asked["tx"]
    assert {k: v for k, v in ask(crossmark)["tx"].items() if k != "LastLedgerSequence"} == asked["tx"]  # lo demás, igual
    assert deadline(asked) == node.ledger + 200 < module.MAINNET_IS_PAST
    blob = signed(asked["tx"], LastLedgerSequence=node.ledger + 20)
    assert send(crossmark, asked, blob, used="crossmark")["dispatched_result"] == "tesSUCCESS"
    assert node.sent == [blob]
    assert crossmark._on_its_way(ANA.classic_address, TOPIC).last_ledger == node.ledger + 20


def test_its_deadline_must_be_there_and_be_near(crossmark, node, caplog):
    """Sin plazo, esa firma no vencería nunca y podría valer en otra red. Muy lejos, tampoco."""
    asked = ask(crossmark, used="crossmark")
    assert fails(send, crossmark, asked, signed(asked["tx"]), used="crossmark") == "vote_changed"
    assert "se acepta hasta el 5200" in caplog.text
    for last in (0, deadline(asked) + 1, module.MAINNET_IS_PAST, 4_294_967_295):
        assert fails(send, crossmark, asked, signed(asked["tx"], LastLedgerSequence=last), used="crossmark") == "vote_changed", last
    assert node.sent == []
    assert send(crossmark, asked, signed(asked["tx"], LastLedgerSequence=deadline(asked)), used="crossmark")


@pytest.mark.parametrize("change", [
    {"Amount": "2"}, {"Fee": "13"}, {"Destination": LEO.classic_address}, {"Sequence": 41}, {"Memos": OTHER_NOTE}, {"SourceTag": 7},
    {"NetworkID": 0}, {"NetworkID": 1}, {"NetworkID": 21337}, {"Flags": 131_072}, {"TicketSequence": 3},
], ids=lambda c: f"{next(iter(c))} {next(iter(c.values()))}"[:24])
def test_only_the_deadline_can_be_its_own(crossmark, node, change):
    asked = ask(crossmark, used="crossmark")
    assert fails(send, crossmark, asked, signed(asked["tx"], **{"LastLedgerSequence": node.ledger + 20, **change}), used="crossmark") == "vote_changed"
    assert node.sent == []


def test_each_seal_only_works_for_its_kind_of_wallet(crossmark, forum, node, reader):
    """El plazo que pone la wallet solo se acepta de las que lo ponen, y nadie puede alargar el suyo."""
    with_ours, with_its_own = ask(crossmark), ask(crossmark, used="crossmark")
    last = {"LastLedgerSequence": node.ledger + 20}
    assert fails(send, crossmark, with_ours, signed({**with_ours["tx"], **last})) == "vote_changed"
    assert fails(send, crossmark, with_ours, signed(with_ours["tx"]), used="crossmark") == "vote_changed"
    assert fails(send, crossmark, with_its_own, signed(with_its_own["tx"], **last)) == "vote_changed"
    mark = with_its_own["seal"].split(".")[1]
    for seal in (mark, f".{mark}", f"9999999.{mark}", f"05200.{mark}", f"٥٢٠٠.{mark}", f"-1.{mark}", f"5200.{'0' * 64}", "5200"):
        blob = signed(with_its_own["tx"], **last)
        assert fails(send, crossmark, {"seal": seal}, blob, used="crossmark") == "vote_changed", seal
    # Ni el de otro servidor.
    other = service(forum, node, reader, open="crossmark", secret="otro")
    assert fails(send, other, with_its_own, signed(with_its_own["tx"], **last), used="crossmark") == "vote_changed"
    assert node.sent == []


def test_two_signatures_with_different_deadlines_never_both_go_in(crossmark, node):
    """Cada plazo es otra firma del mismo turno: la red acepta una, y de la otra no se paga nada."""
    asked = ask(crossmark, used="crossmark")
    one, two = (signed(asked["tx"], LastLedgerSequence=node.ledger + n) for n in (20, 30))
    first = send(crossmark, asked, one, used="crossmark")
    assert fails(send, crossmark, asked, two, used="crossmark") == "vote_stale"
    assert node.sequences[ANA.classic_address] == 41
    # El que va en camino sigue siendo el primero, y repetirlo no lo manda otra vez.
    assert ask(crossmark, used="crossmark")["before"]["txid"] == first["txid"]
    assert send(crossmark, asked, one, used="crossmark") == first
    assert node.sent == [one, two]


def test_its_deadline_runs_out_like_ours(crossmark, node):
    asked = ask(crossmark, used="crossmark")
    blob = signed(asked["tx"], LastLedgerSequence=node.ledger + 20)
    node.ledger += 21
    assert fails(send, crossmark, asked, blob, used="crossmark") == "vote_expired"
    assert crossmark._on_its_way(ANA.classic_address, TOPIC) is None
    # Quien firma tarde, pero dentro del tope, sí entra.
    late = ask(crossmark, used="crossmark")
    node.ledger += 100
    assert send(crossmark, late, signed(late["tx"], LastLedgerSequence=node.ledger + 20), used="crossmark")


def test_its_own_deadline_can_never_reach_mainnet(crossmark, node):
    node.ledger = module.MAINNET_IS_PAST - 200
    assert ask(crossmark)["tx"]["LastLedgerSequence"] < module.MAINNET_IS_PAST  # con el nuestro todavía cabe
    assert fails(ask, crossmark, used="crossmark") == "chain_unavailable"


# ================= Nunca dos veces =================

def test_the_same_vote_is_sent_once(votes, node):
    asked = ask(votes)
    blob = signed(asked["tx"])
    first = send(votes, asked, blob)
    assert send(votes, asked, blob) == first and send(votes, asked, blob.lower()) == first
    assert node.sent == [blob]


def test_two_pages_at_once_send_it_once(votes, node, forum):
    asked, ana = ask(votes), member(forum)
    blob = signed(asked["tx"])
    with ThreadPoolExecutor(8) as pool:
        outs = list(pool.map(lambda _: votes.send(ana, wallet="joey", seal=asked["seal"], signed_blob=blob), range(16)))
    assert node.sent == [blob] and all(out == outs[0] for out in outs)


def test_two_signatures_of_the_same_turn_never_both_go_in(votes, node):
    """Pidió el voto en dos pestañas antes de firmar: los dos pagos llevan la misma secuencia."""
    first, second = ask(votes), ask(votes, candidate=FAUST)
    assert first["tx"]["Sequence"] == second["tx"]["Sequence"]
    out = send(votes, first, signed(first["tx"]))
    assert fails(send, votes, second, signed(second["tx"])) == "vote_stale"
    assert node.sequences[ANA.classic_address] == 41
    # Y el que sí va en camino se sigue recordando.
    assert ask(votes)["before"]["txid"] == out["txid"]


def test_while_a_vote_is_on_its_way_no_other_is_handed_out(votes, reader, node):
    asked = ask(votes, amount=2_000)
    blob = signed(asked["tx"])
    out = send(votes, asked, blob)
    assert ask(votes, candidate=FAUST) == {"before": {**out, "topic": TOPIC, "candidate": MERLIN, "move": False, "amount": 2_000}}
    assert "tx" in ask(votes, LEO)  # a los demás no les toca
    # El lector ya lo contó o lo rechazó: se puede pedir otro.
    reader.verdicts[out["txid"]] = {"accepted": True}
    assert ask(votes)["tx"]["Sequence"] == 41


def test_a_vote_that_never_went_in_stops_being_waited_for(votes, reader, node, monkeypatch):
    asked = ask(votes)
    send(votes, asked, signed(asked["tx"]))
    reader.up_to = 5_099
    assert "before" in ask(votes)
    reader.up_to = 5_100  # el lector ya pasó su último ledger, y no estaba
    assert "tx" in ask(votes)
    asked = ask(votes)
    send(votes, asked, signed(asked["tx"]))
    reader.up_to = 0
    later = module.time.monotonic() + module.SENT_KEPT + 1
    monkeypatch.setattr(module.time, "monotonic", lambda: later)
    assert "tx" in ask(votes)


def test_when_the_network_does_not_answer_the_vote_counts_as_sent(votes, node):
    asked = ask(votes)
    blob = signed(asked["tx"])
    node.down = True
    out = send(votes, asked, blob)
    assert out["dispatched_result"] is None
    node.down = False
    assert ask(votes)["before"]["txid"] == out["txid"]  # no se pide otra firma: quizá sí llegó
    node.says = {"error": "invalidTransaction"}
    votes._sent.clear()
    assert send(votes, asked, blob)["dispatched_result"] is None


def test_after_a_restart_the_same_vote_is_recognized_on_the_network(forum, node, reader):
    before, after = service(forum, node, reader), service(forum, node, reader)
    asked = ask(before)
    blob = signed(asked["tx"])
    out = send(before, asked, blob)
    assert send(after, asked, blob) == {**out, "dispatched_result": "tefPAST_SEQ"}
    assert node.sequences[ANA.classic_address] == 41


@pytest.mark.parametrize(("says", "why"), [
    ({"engine_result": "tefMAX_LEDGER"}, "vote_expired"), ({"engine_result": "terINSUF_FEE_B", "kept": False}, "no_test_xrp"),
    ({"engine_result": "telINSUF_FEE_P"}, "chain_unavailable"), ({"engine_result": "temBAD_SIGNATURE"}, "chain_unavailable"),
])
def test_what_the_network_refuses_is_said_and_can_be_tried_again(votes, node, says, why):
    asked = ask(votes)
    node.says = says
    assert fails(send, votes, asked, signed(asked["tx"])) == why
    node.says = None
    assert "tx" in ask(votes)


@pytest.mark.parametrize("says", [
    {"engine_result": "tecUNFUNDED_PAYMENT"}, {"engine_result": "terQUEUED", "queued": True}, {"engine_result": "terQUEUED"},
    {"engine_result": "terPRE_SEQ", "kept": True},
])
def test_what_may_still_go_in_is_on_its_way(votes, node, says):
    asked = ask(votes)
    node.says = says
    assert send(votes, asked, signed(asked["tx"]))["dispatched_result"] == says["engine_result"]
    assert "before" in ask(votes)


# ================= El interruptor =================

def test_off_unless_it_is_switched_on(forum, node, reader, monkeypatch):
    off = service(forum, node, reader, open="")
    assert off.offered is None and fails(ask, off) == "wallets_off" and fails(off.check, ANA.classic_address, "joey") == "wallets_off"
    asked = ask(service(forum, node, reader))
    assert fails(send, off, asked, signed(asked["tx"])) == "wallets_off"
    assert service(forum, node, reader).offered == {"open": ["joey"], "paused": [], "trial": False}
    assert service(forum, None, reader).offered is None
    # Solo en Testnet, que es donde se le pide a la wallet que firme.
    for chain in ("xrpl-mainnet", "xrpl-devnet"):
        monkeypatch.setattr(forum, "chain", chain)
        assert service(forum, node, reader).offered is None


def test_each_wallet_has_its_own_switch(forum, node, reader):
    """Abrir una no abre las demás, y cerrarla no cierra las otras."""
    votes = service(forum, node, reader, open=" Xyra, joey,")
    assert votes.offered == {"open": ["joey", "xyra"], "paused": [], "trial": False}
    for wallet in WALLETS:
        if wallet in ("joey", "xyra"):
            assert "tx" in ask(votes, used=wallet)
        else:
            assert fails(ask, votes, used=wallet) == "wallets_off"
    asked = ask(votes, used="xyra")
    closed = service(forum, node, reader, open="joey")
    assert fails(send, closed, asked, signed(asked["tx"]), used="xyra") == "wallets_off"
    assert "tx" in ask(closed, used="joey")
    assert not node.sent
    # Sin decir con cuál, o con una que no existe, no se entrega nada.
    for wallet in ("", "xaman", "no-existe"):
        assert fails(ask, votes, used=wallet) == "wallets_off"


def test_the_trial_opens_every_wallet_to_its_accounts_only(forum, node, reader):
    trial = service(forum, node, reader, open="joey", trial=f" {ANA.classic_address} ")
    assert trial.offered == {"open": ["joey"], "paused": [], "trial": True}
    for wallet in WALLETS:
        assert "tx" in ask(trial, used=wallet)
        if wallet != "joey":
            assert fails(ask, trial, LEO, used=wallet) == "wallets_off" and fails(trial.check, LEO.classic_address, wallet) == "wallets_off"
    assert "tx" in ask(trial, LEO)
    assert fails(ask, trial, used="no-existe") == "wallets_off"
    anyone = service(forum, node, reader, open="", trial="1")
    assert anyone.offered == {"open": [], "paused": [], "trial": True} and "tx" in ask(anyone, LEO, used="ghostsig")


def test_a_paused_wallet_is_shown_and_nobody_can_pick_it(forum, node, reader):
    """En mantenimiento: la web la enseña, y el servidor no le entrega ni le recibe nada a nadie."""
    open_to_all = service(forum, node, reader, open="ghostsig")
    asked = ask(open_to_all, used="ghostsig")
    votes = service(forum, node, reader, open="joey, GhostSig : Paused ,xyra")
    assert votes.offered == {"open": ["joey", "xyra"], "paused": ["ghostsig"], "trial": False}
    assert fails(votes.check, ANA.classic_address, "ghostsig") == "wallets_off"
    assert fails(ask, votes, used="ghostsig") == "wallets_off"
    assert fails(send, votes, asked, signed(asked["tx"]), used="ghostsig") == "wallets_off"
    assert not node.sent
    # Quien la prueba sigue pudiendo: así se sabe cuándo puede volver.
    trial = service(forum, node, reader, open="joey,ghostsig:paused", trial=ANA.classic_address)
    assert "tx" in ask(trial, used="ghostsig") and fails(ask, trial, LEO, used="ghostsig") == "wallets_off"
    # Una en mantenimiento, sola, no enciende nada.
    assert service(forum, node, reader, open="ghostsig:paused").offered is None


def test_a_name_we_do_not_know_opens_nothing(forum, node, reader, caplog):
    assert service(forum, node, reader, open="joy").offered is None
    assert "joy" in caplog.text
    # Tampoco un estado que no existe: ante la duda, cerrada.
    assert service(forum, node, reader, open="joey:pausd").offered is None
    assert "joey:pausd" in caplog.text


def test_the_switch_comes_from_the_environment(monkeypatch):
    for name in ("VR_WALLETS_ABIERTAS", "VR_OTRAS_WALLETS"):
        monkeypatch.delenv(name, raising=False)
    assert (Settings.from_env().open_wallets, Settings.from_env().other_wallets, Settings.from_env().xrpl_node()) == ("", "", None)
    monkeypatch.setenv("VR_OTRAS_WALLETS", f" {ANA.classic_address} ")
    assert Settings.from_env().other_wallets == ANA.classic_address
    assert isinstance(Settings.from_env().xrpl_node(), XrplNode)
    monkeypatch.delenv("VR_OTRAS_WALLETS")
    monkeypatch.setenv("VR_WALLETS_ABIERTAS", " joey ")
    assert Settings.from_env().open_wallets == "joey" and isinstance(Settings.from_env().xrpl_node(), XrplNode)


# ================= El nodo =================

class FakeClient:
    def __init__(self, **answers) -> None:
        self.answers, self.asked = answers, []

    def request(self, request):
        self.asked.append(request)
        result = self.answers[request.method.value]
        return SimpleNamespace(result=result, is_successful=lambda: "error" not in result)


def test_what_we_ask_the_node():
    client = FakeClient(account_info={"account_data": {"Sequence": 40, "Balance": "99"}, "ledger_current_index": 5_000},
                        fee={"drops": {"open_ledger_fee": "10"}}, submit={"engine_result": "tesSUCCESS"}, tx={"error": "txnNotFound"})
    node = XrplNode("", client)
    assert node.account(ANA.classic_address) == {"sequence": 40, "balance": 99, "ledger": 5_000}
    assert client.asked[0].ledger_index == "current"  # con los pagos que ya van en camino
    assert node.fee() == 12 and node.fee() == 12 and len(client.asked) == 2  # la comisión se recuerda un rato
    assert node.submit("AB")["engine_result"] == "tesSUCCESS" and client.asked[-1].tx_blob == "AB"
    assert node.knows("A" * 64) is False
    client.answers["account_info"] = {"error": "actNotFound"}
    assert node.account(LEO.classic_address) is None
    for asked, fee in (("500", 500), ("999999", module.MAX_FEE_DROPS)):
        assert XrplNode("", FakeClient(fee={"drops": {"open_ledger_fee": asked}})).fee() == fee


def test_only_a_test_node():
    with pytest.raises(SystemExit):  # config.ensure_test_network
        XrplNode("https://xrplcluster.com")


# ================= De punta a punta =================

def site(store, forum, node, open="joey", trial="") -> TestClient:
    settings = Settings(project_account=PROJECT, xrpl_url="https://s.altnet.rippletest.net:51234", cost_unit_drops=1000, poll_seconds=5)
    requests = WalletRequests(forum, None)
    return TestClient(create_app(store, forum=forum, settings=settings, wallet_requests=requests, signed_votes=SignedVotes(
        forum, requests, node, doors=Doors(open, trial), secret="s", verdict=store.vote_verdict, read_up_to=store.last_block)))


def enter(client: TestClient, wallet: Wallet) -> dict:
    asked = client.post("/jury-room/sign-in/challenge", json={"address": wallet.classic_address, "wallet": "joey"},
                        headers={"X-VR-Sitio": SITE})
    assert asked.status_code == 200, asked.text
    blob = signed({"TransactionType": "AccountSet", "Account": wallet.classic_address, "Fee": "12", "Sequence": 40,
                   "LastLedgerSequence": 5_020, "Memos": [asked.json()["memo"]]}, wallet)
    out = client.post("/jury-room/sign-in", json={"nonce": asked.json()["nonce"], "signed_blob": blob}, headers={"X-VR-Sitio": SITE})
    assert out.status_code == 200, out.text
    return {"Authorization": f"Bearer {out.json()['token']}"}


def test_sign_in_vote_and_send_through_the_api(store, forum, node):
    client = site(store, forum, node)
    assert client.get("/jury-room/me").json()["other_wallets"] == {"open": ["joey"], "paused": [], "trial": False}
    ana = enter(client, ANA)
    asked = client.post("/jury-room/signed-votes", json={"wallet": "joey", "topic": TOPIC, "candidate": MERLIN, "amount": 1}, headers=ana).json()
    out = client.post("/jury-room/signed-votes/send", json={"wallet": "joey", "seal": asked["seal"], "signed_blob": signed(asked["tx"])}, headers=ana)
    assert out.status_code == 200 and out.json()["dispatched_result"] == "tesSUCCESS" and len(node.sent) == 1
    changed = client.post("/jury-room/signed-votes/send", headers=ana,
                          json={"wallet": "joey", "seal": asked["seal"], "signed_blob": signed(asked["tx"], Amount="9")})
    assert (changed.status_code, changed.json()["error"]) == (422, "vote_changed")
    assert client.post("/jury-room/signed-votes", json={"wallet": "joey", "topic": TOPIC, "candidate": MERLIN, "amount": 1}).status_code == 401


def test_crossmark_votes_through_the_api_with_its_own_deadline(store, forum, node):
    client = site(store, forum, node, open="crossmark,joey")
    ana = enter(client, ANA)
    asked = client.post("/jury-room/signed-votes", json={"wallet": "crossmark", "topic": TOPIC, "candidate": MERLIN, "amount": 1}, headers=ana).json()
    body = {"wallet": "crossmark", "seal": asked["seal"]}
    refused = client.post("/jury-room/signed-votes/send", json={**body, "signed_blob": signed(asked["tx"])}, headers=ana)
    assert (refused.status_code, refused.json()["error"], node.sent) == (422, "vote_changed", [])
    out = client.post("/jury-room/signed-votes/send", json={**body, "signed_blob": signed(asked["tx"], LastLedgerSequence=node.ledger + 20)}, headers=ana)
    assert out.status_code == 200 and out.json()["dispatched_result"] == "tesSUCCESS" and len(node.sent) == 1


def test_the_same_signed_payment_again_is_one_vote(store, forum, node, pool):
    """Doble toque, reconexión y servidor reiniciado: una sola vez a la red, y un solo voto aunque el lector lo lea dos veces."""
    client = site(store, forum, node)
    ana = enter(client, ANA)
    asked = client.post("/jury-room/signed-votes", json={"wallet": "joey", "topic": TOPIC, "candidate": MERLIN, "amount": 1}, headers=ana).json()
    body = {"wallet": "joey", "seal": asked["seal"], "signed_blob": signed(asked["tx"])}
    first = client.post("/jury-room/signed-votes/send", json=body, headers=ana).json()
    assert client.post("/jury-room/signed-votes/send", json=body, headers=ana).json() == first
    assert len(node.sent) == 1
    read = parse_entry({"tx_json": decode(body["signed_blob"]), "hash": first["txid"], "validated": True, "ledger_index": 5_001,
                        "close_time_iso": "2027-01-04T12:00:00Z",
                        "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": "1"}}, PROJECT, "xrpl-testnet")
    store.ingest("xrpl-testnet", [read], 5_001)
    store.ingest("xrpl-testnet", [read], 5_002)
    # Un servidor recién encendido no recuerda haberlo mandado: la red le dice que ya lo tiene.
    again = site(store, forum, node).post("/jury-room/signed-votes/send", json=body, headers=ana)
    assert again.status_code == 200 and again.json()["txid"] == first["txid"]
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM chain_votes WHERE tx_hash = %s", (first["txid"],)).fetchone()["n"] == 1
        assert conn.execute("SELECT count(*) AS n FROM votes WHERE tx_hash = %s", (first["txid"],)).fetchone()["n"] == 1


def test_switched_off_nothing_is_offered_and_xaman_goes_on(store, forum, node):
    client = site(store, forum, node, open="")
    assert "other_wallets" not in client.get("/jury-room/me").json()
    refused = client.post("/jury-room/sign-in/challenge", json={"address": ANA.classic_address, "wallet": "joey"})
    assert (refused.status_code, refused.json()["error"]) == (404, "wallets_off")
    # El reto de siempre no cambia.
    assert client.post("/jury-room/sign-in/challenge", json={"address": ANA.classic_address}).status_code == 200


def test_without_test_xrp_it_is_said_before_signing(store, forum, node):
    client, asked = site(store, forum, node), {"address": ANA.classic_address, "wallet": "joey"}
    node.sequences.clear()
    refused = client.post("/jury-room/sign-in/challenge", json=asked)
    assert (refused.status_code, refused.json()["error"]) == (409, "no_test_xrp")
    node.down = True  # si la red no contesta, se mira al entrar
    assert client.post("/jury-room/sign-in/challenge", json=asked).status_code == 200


def test_a_trial_is_only_for_its_wallets(store, forum, node):
    client = site(store, forum, node, open="", trial=ANA.classic_address)
    assert client.get("/jury-room/me").json()["other_wallets"] == {"open": [], "paused": [], "trial": True}
    assert enter(client, ANA)
    refused = client.post("/jury-room/sign-in/challenge", json={"address": LEO.classic_address, "wallet": "joey"})
    assert (refused.status_code, refused.json()["error"]) == (403, "wallets_off")
