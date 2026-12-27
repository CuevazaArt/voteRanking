from voteranking_indexer.chains.xrpl import parse_entry
from voteranking_indexer.gracias import support_memo
from voteranking_indexer.memo import (
    MEMO_TYPE, MEMO_TYPE_SUPPORT, MEMO_TYPE_THANKS, VoteMemo, build_memo, parse_memos, to_hex,
)


def raw(memo_type: str, data: str) -> list[dict]:
    return [{"Memo": {"MemoType": to_hex(memo_type), "MemoData": to_hex(data)}}]


def test_roundtrip():
    memo = VoteMemo("most-powerful", "merlin")
    assert parse_memos([build_memo(memo)]) == memo
    assert memo.as_json() == {"t": "most-powerful", "c": "merlin"}
    assert parse_memos([{"Memo": {"MemoType": "00", "MemoData": "00"}}]) is None


def test_the_free_vote_moves_only_when_asked():
    memo = VoteMemo("most-powerful", "gandalf", move=True)
    built = build_memo(memo)
    assert bytes.fromhex(built["Memo"]["MemoType"]).decode() == MEMO_TYPE == "voteRanking/v2"
    assert parse_memos([built]) == memo
    assert memo.as_json() == {"t": "most-powerful", "c": "gandalf", "a": "m"}


def test_unknown_action_is_not_guessed():
    assert parse_memos(raw(MEMO_TYPE, '{"t":"most-powerful","c":"merlin","a":"x"}')) is None


def test_the_old_notes_no_longer_count():
    """Las notas de antes de empezar limpio siguen en la cadena; el lector las ignora."""
    for version in ("voteRanking/v0", "voteRanking/v1"):
        old = raw(version, '{"c":"wizards","r":"most-powerful","k":"merlin"}')
        assert parse_memos(old) is None
        assert parse_entry(support_payment(old), PROJECT, "xrpl-testnet") is None
        # Ni con los datos nuevos bajo el nombre viejo, ni los viejos bajo el nuevo.
        assert parse_memos(raw(version, '{"t":"most-powerful","c":"merlin"}')) is None
    assert parse_memos(raw(MEMO_TYPE, '{"c":"wizards","r":"most-powerful","k":"merlin"}')) is None


PROJECT = "rProjectAccountXXXXXXXXXXXXXXXXXX"


def support_payment(memos: list[dict], drops: int = 5_000_000) -> dict:
    """Un pago validado a la cuenta del proyecto, como lo arma la página /apoyar."""
    return {
        "hash": "APOYO1",
        "ledger_index": 10,
        "validated": True,
        "close_time_iso": "2026-12-15T03:00:00Z",
        "tx_json": {
            "TransactionType": "Payment",
            "Account": "rFan1",
            "Destination": PROJECT,
            "DeliverMax": str(drops),
            "Memos": memos,
        },
        "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": str(drops), "TransactionIndex": 0},
    }


def test_a_support_memo_is_not_a_vote_memo():
    # Con el dibujo de gracias o vacía (gracias.py).
    assert parse_memos([support_memo()]) is None and parse_memos([support_memo(None)]) is None
    for kind in (MEMO_TYPE_SUPPORT, MEMO_TYPE_THANKS):
        assert kind != MEMO_TYPE
        assert parse_memos(raw(kind, "{}")) is None
        # Aunque alguien le ponga a mano los datos de un voto, sigue sin ser voto.
        assert parse_memos(raw(kind, '{"t":"most-powerful","c":"merlin"}')) is None
        assert parse_memos(raw(kind, '{"t":"most-powerful","c":"merlin","a":"m"}')) is None


def test_a_support_payment_to_the_project_is_not_read_as_a_vote():
    for memos in (raw(MEMO_TYPE_SUPPORT, "{}"), [support_memo()]):
        assert parse_entry(support_payment(memos), PROJECT, "xrpl-testnet") is None
    # Tampoco un pago sin nota: llegar a la cuenta del proyecto no basta para votar.
    assert parse_entry(support_payment([]), PROJECT, "xrpl-testnet") is None
    # El mismo pago con una nota de voto sí se lee: lo que decide es la nota.
    vote = support_payment([build_memo(VoteMemo("most-powerful", "merlin"))])
    read = parse_entry(vote, PROJECT, "xrpl-testnet")
    assert read is not None and read.memo.candidate == "merlin" and read.amount == 5_000_000


def test_a_slug_with_a_trailing_newline_is_not_a_slug():
    assert parse_memos(raw(MEMO_TYPE, '{"t":"most-powerful","c":"merlin\\n"}')) is None


def test_an_unavailable_delivered_amount_is_skipped_not_a_crash():
    """Si la red no sabe cuánto llegó, el pago no se cuenta y la lectura sigue."""
    from test_votes import PROJECT, payment

    entry = payment("A", "rFan1", "merlin", 1)
    entry["meta"]["delivered_amount"] = "unavailable"
    assert parse_entry(entry, PROJECT, "xrpl-testnet") is None
