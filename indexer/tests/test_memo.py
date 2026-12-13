from voteranking_indexer.memo import MEMO_TYPE, MEMO_TYPE_V1, VoteMemo, build_memo, parse_memos, to_hex


def raw(memo_type: str, data: str) -> list[dict]:
    return [{"Memo": {"MemoType": to_hex(memo_type), "MemoData": to_hex(data)}}]


def test_v0_roundtrip():
    memo = VoteMemo("magos", "mas-poderoso", "merlin")
    assert parse_memos([build_memo(memo)]) == memo
    assert parse_memos([{"Memo": {"MemoType": "00", "MemoData": "00"}}]) is None


def test_v1_asks_to_move_the_free_vote():
    memo = VoteMemo("magos", "mas-poderoso", "gandalf", move=True, version=1)
    built = build_memo(memo)
    assert bytes.fromhex(built["Memo"]["MemoType"]).decode() == MEMO_TYPE_V1
    assert parse_memos([built]) == memo
    assert memo.as_json() == {"c": "magos", "r": "mas-poderoso", "k": "gandalf", "a": "m"}


def test_v1_without_action_is_a_plain_vote():
    parsed = parse_memos(raw(MEMO_TYPE_V1, '{"c":"magos","r":"mas-poderoso","k":"merlin"}'))
    assert parsed == VoteMemo("magos", "mas-poderoso", "merlin", move=False, version=1)


def test_unknown_action_is_not_guessed():
    assert parse_memos(raw(MEMO_TYPE_V1, '{"c":"magos","r":"mas-poderoso","k":"merlin","a":"x"}')) is None


def test_v0_never_moves():
    # En v0 no existían acciones: un campo "a" se ignora y el voto es normal.
    parsed = parse_memos(raw(MEMO_TYPE, '{"c":"magos","r":"mas-poderoso","k":"merlin","a":"m"}'))
    assert parsed is not None and parsed.move is False
