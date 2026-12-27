"""El dibujo de gracias de cada apoyo (docs/APOYO.md, sección 2). Sin red."""
import re

from xrpl.core.binarycodec import encode

from voteranking_indexer.arte import MEMOS_LIMIT, WIDTH, memos_size
from voteranking_indexer.gracias import FILE, THANKS, support_memo, thanks_text
from voteranking_indexer.memo import MEMO_TYPE_SUPPORT, MEMO_TYPE_THANKS, own_note, to_hex

EMPTY = {"Memo": {"MemoType": to_hex(MEMO_TYPE_SUPPORT), "MemoData": to_hex("{}")}}


def test_the_drawing_fills_the_note_and_fits_a_phone():
    memo = support_memo()
    assert bytes.fromhex(memo["Memo"]["MemoData"]).decode("ascii") == THANKS
    assert own_note([memo]) == MEMO_TYPE_THANKS  # así la copia del sitio la guarda
    assert 0.97 * MEMOS_LIMIT <= memos_size([memo]) <= MEMOS_LIMIT
    lines = THANKS.split("\n")
    assert max(map(len, lines)) <= WIDTH and all(line == line.rstrip() for line in lines)


def test_the_size_is_the_one_the_network_measures():
    """Contra el codificador oficial: lo que cuenta es la lista de notas, sin su marca de inicio ni de fin."""
    whole = bytes.fromhex(encode({"Memos": [support_memo()]}))
    assert len(whole) - 2 == memos_size([support_memo()])


def test_the_drawing_only_says_thanks():
    assert THANKS.split("\n")[0].strip() == "Thank you for supporting voteRanking"
    assert not re.search(r"\d|donat", THANKS, re.IGNORECASE)


def test_without_a_good_drawing_the_note_goes_empty(tmp_path):
    assert support_memo(None) == support_memo("") == EMPTY
    room = MEMOS_LIMIT - memos_size([support_memo()]) + len(THANKS)
    assert support_memo("x" * room) != EMPTY and support_memo("x" * (room + 1)) == EMPTY
    bad = tmp_path / "gracias.txt"
    assert thanks_text(bad) is None  # no existe
    for content in (b"", b" \n\n", "¡gracias!".encode(), b"a\tb", b"\xff\xfe"):
        bad.write_bytes(content)
        assert thanks_text(bad) is None
    assert thanks_text(FILE) == THANKS
