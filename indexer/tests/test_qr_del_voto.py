"""La prueba del QR dentro de cada voto (qr_del_voto.py, docs/QR_DEL_VOTO.md): el arte del voto
con un QR hacia la web, escrito de dos formas que se alternan. No cambia el conteo, nunca hace
fallar el voto y solo puede llevar a voteranking.app."""

from __future__ import annotations

import json
from datetime import date, datetime, timezone

import pytest
from fastapi.testclient import TestClient
from xrpl.core.binarycodec import encode

from voteranking_indexer import qr_del_voto as qr
from voteranking_indexer.api import create_app
from voteranking_indexer.arte import MEMO_TYPE_ART, MEMOS_LIMIT, WIDTH, VoteArt, memos_size, read_art, room_for_art
from voteranking_indexer.config import Settings
from voteranking_indexer.forum import Forum
from voteranking_indexer.ingest import handle_entry
from voteranking_indexer.memo import VoteMemo, build_memo, parse_memos, to_hex
from voteranking_indexer.qr_del_voto import (BLOCKS, FORMS, MEMO_TYPE_ART_QR, MEMO_TYPE_QR, ROWS, SIDE, VoteQr,
                                             matrix_from_bits, matrix_from_rows, read_art_and_qr, read_url)
from voteranking_indexer.xaman import WalletRequests

from test_arte import PIECE, asked_tx, catalog_votes, forum, x  # noqa: F401  (forum y x son fixtures)
from test_votes import PROJECT as CHAIN_PROJECT, payment
from test_xaman import ADMIN, ANA, LEO, enter

pytestmark = pytest.mark.new_accounts

DAY = date(2026, 12, 26)
STAMP = "voteRanking.app  season 2  2026-12-26"
# Un QR de verdad que lleva a otro sitio (HTTPS://EXAMPLE.COM/OTHER), en sus dos formas: no se usa ni se enseña.
OTHER_BITS = bytes.fromhex("FEFBFC10106EBCBB7535DBAA2EC12107FAAFE00900F284EECED47C8D191BCA8AAE4000698BF941704AFCBA3055D67EAEA32105EE8FEC1700")
OTHER_ROWS = ["█▀▀▀▀▀█ ▀▀▀▀▀ █▀▀▀▀▀█", "█ ███ █ █▀▀█▄ █ ███ █", "█ ▀▀▀ █ ▀▄▀   █ ▀▀▀ █", "▀▀▀▀▀▀▀ ▀▄▀ █ ▀▀▀▀▀▀▀",
              "██▀█▄ ▀▄█▄ ▄▄▀▄ █▀▀ █", "█▀▀▀▄▄▀▄▄▄█▀ █ ▄ █▀", "▀ ▀ ▀ ▀ ██▀▄ ▀▄▄   ▄", "█▀▀▀▀▀█  █ █ ▄▄▄▄█▄▀▀",
              "█ ███ █ ▄▄▀▀▄▄▄▄▄█ █", "█ ▀▀▀ █ █▄▄▄▀█▄▄▀▄", "▀▀▀▀▀▀▀ ▀▀     ▀ ▀▀▀"]


def real() -> dict:
    return qr.load()


def small(letters_piece: str | None = None, bits_piece: str = PIECE) -> dict:
    """Los QR de verdad con una sola pieza chica por forma, para un voto de prueba."""
    data = real()
    rows = data["letters"]["rows"]
    if letters_piece is None:
        letters_piece = "\n".join(["         I voted for Merlin", "", *("  MERLIN" + " " * 9 + row for row in rows)])
    return {"letters": {"rows": rows, "pieces": {"most-powerful/merlin": letters_piece}},
            "bits": {"data": data["bits"]["data"], "pieces": {"most-powerful/merlin": bits_piece}}}


def memo_of(memos: list[dict], kind: str) -> bytes | None:
    for wrapper in memos:
        if bytes.fromhex(wrapper["Memo"]["MemoType"]).decode() == kind:
            return bytes.fromhex(wrapper["Memo"]["MemoData"])
    return None


# ================= Los dos QR llevan a la web, y a ningún otro lado =================

def test_each_form_has_its_own_code_and_both_lead_to_the_site():
    data = real()
    assert set(data) == set(FORMS)
    assert read_url(matrix_from_rows(data["letters"]["rows"])) == "HTTPS://VOTERANKING.APP/A"
    assert read_url(matrix_from_bits(data["bits"]["data"])) == "HTTPS://VOTERANKING.APP/B"
    # En letras: once renglones de 21 de ancho, solo medios bloques y huecos. En bits: 56 bytes.
    rows = data["letters"]["rows"]
    assert len(rows) == ROWS == 11 and all(len(r) <= SIDE and set(r) <= set(BLOCKS + " ") and r == r.rstrip() for r in rows)
    assert len(data["bits"]["data"]) == 56
    # Las tres esquinas de todo QR están donde deben.
    for matrix in (matrix_from_rows(rows), matrix_from_bits(data["bits"]["data"])):
        for top, left in ((0, 0), (0, SIDE - 7), (SIDE - 7, 0)):
            assert all(matrix[top][left + i] and matrix[top + 6][left + i] and matrix[top + i][left] and matrix[top + i][left + 6] for i in range(7))


def test_a_code_that_leads_elsewhere_is_never_used(tmp_path):
    assert read_url(matrix_from_bits(OTHER_BITS)) == read_url(matrix_from_rows(OTHER_ROWS)) == "HTTPS://EXAMPLE.COM/OTHER"
    good = real()
    bad = tmp_path / "otro.json"
    bad.write_text(json.dumps({
        "letters": {"rows": OTHER_ROWS, "pieces": {"a/b": "x"}},
        "bits": {"data": good["bits"]["data"].hex(), "pieces": {"a/b": "y"}}}), encoding="utf-8")
    assert set(qr.load.__wrapped__(bad)) == {"bits"}
    bad.write_text(json.dumps({
        "letters": {"rows": good["letters"]["rows"], "pieces": {}}, "bits": {"data": OTHER_BITS.hex(), "pieces": {}}}), encoding="utf-8")
    assert set(qr.load.__wrapped__(bad)) == {"letters"}
    # Roto, vacío o ausente: no hay prueba, y nada falla.
    bad.write_text("{", encoding="utf-8")
    assert qr.load.__wrapped__(bad) == {} and qr.load.__wrapped__(tmp_path / "no-existe.json") == {}
    # Lo que no es un QR de los nuestros no se lee como dirección.
    assert read_url(None) is None and read_url([[False] * SIDE] * SIDE) is None and matrix_from_bits(b"\x00" * 55) is None
    assert matrix_from_rows(["#" * SIDE] * ROWS) is None and matrix_from_rows(OTHER_ROWS[:-1]) is None


# ================= Las piezas hechas de antemano =================

def test_every_possible_vote_has_a_piece_in_each_form():
    data, votes = real(), {f"{t}/{c}" for t, c in catalog_votes()}
    assert len(votes) > 300
    assert set(data["letters"]["pieces"]) == set(data["bits"]["pieces"]) == votes
    rows = data["letters"]["rows"]
    for key, text in data["letters"]["pieces"].items():
        lines = text.split("\n")
        assert all(" " <= ch <= "~" or ch in BLOCKS for line in lines for ch in line), key
        assert max(len(line) for line in lines) <= WIDTH and lines[0].strip().startswith("I voted for "), key
        # El QR entero cierra la pieza, con un renglón vacío arriba y dos letras de aire a su izquierda.
        block = lines[-ROWS:]
        col = min(next(i for i, ch in enumerate(line) if ch in BLOCKS) for line in block)
        assert [line[col:].rstrip() for line in block] == rows and lines[-ROWS - 1] == "", key
        assert all(line[col - 2:col] == "  " for line in block) and col >= 2, key
        assert not any(ch in BLOCKS for line in lines[:-ROWS] for ch in line), key
    for key, text in data["bits"]["pieces"].items():
        lines = text.split("\n")
        assert all(" " <= ch <= "~" for line in lines for ch in line), key
        assert max(len(line) for line in lines) <= WIDTH and lines[0].strip().startswith("I voted for "), key
        assert all(line == line.rstrip() for line in lines) and lines[-1].strip(), key


def test_every_vote_fits_in_both_forms_and_fills_what_is_left():
    """La regla de Juan (25 de diciembre de 2026): usar cada recurso hasta su límite. Con el QR
    también: las dos formas caben junto a su voto, también al moverlo, y llenan casi todo."""
    test = VoteQr("1")
    fill: dict[str, list[float]] = {form: [] for form in FORMS}
    for topic, candidate in catalog_votes():
        for move in (False, True):
            vote = build_memo(VoteMemo(topic, candidate, move))
            for form in FORMS:
                memos = test.memos(form, topic, candidate, vote, season=12, day=DAY)
                assert memos is not None, (form, topic, candidate)
                size = memos_size([vote, *memos])
                assert size <= MEMOS_LIMIT and size == len(encode({"Memos": [vote, *memos]})) // 2 - 2
                kind = MEMO_TYPE_ART_QR if form == "letters" else MEMO_TYPE_ART
                text = memo_of(memos, kind).decode("utf-8")
                assert text.split("\n")[-1].strip() == "voteRanking.app  season 12  2026-12-26", (form, topic, candidate)
                assert max(len(line) for line in text.split("\n")) <= WIDTH
                fill[form].append(size / MEMOS_LIMIT)
    assert min(fill["letters"]) >= 0.95 and sum(fill["letters"]) / len(fill["letters"]) >= 0.98, min(fill["letters"])
    assert min(fill["bits"]) >= 0.88 and sum(fill["bits"]) / len(fill["bits"]) >= 0.97, min(fill["bits"])


# ================= Armar las notas =================

def test_it_is_off_until_someone_turns_it_on(monkeypatch):
    off = VoteQr("")
    assert not off.enabled and off.data == {} and not off.wants(ANA)
    assert off.memos("letters", "most-powerful", "merlin", build_memo(VoteMemo("most-powerful", "merlin")), season=1, day=DAY) is None
    some = VoteQr(f" {ANA}, no-es-una-wallet ", small())
    assert some.enabled and some.wants(ANA) and not some.wants(LEO)
    assert VoteQr("1", small()).wants(LEO) and VoteQr("todos", small()).everyone
    monkeypatch.delenv("VR_QR_DEL_VOTO", raising=False)
    assert Settings.from_env().vote_qr == ""
    monkeypatch.setenv("VR_QR_DEL_VOTO", f" {ANA} ")
    assert Settings.from_env().vote_qr == ANA


def test_in_letters_the_code_travels_inside_the_art_with_air_around_it():
    test = VoteQr("1", small())
    vote = build_memo(VoteMemo("most-powerful", "merlin"))
    memos = test.memos("letters", "most-powerful", "merlin", vote, season=2, day=DAY)
    assert [bytes.fromhex(m["Memo"]["MemoType"]).decode() for m in memos] == [MEMO_TYPE_ART_QR]
    assert "MemoFormat" not in memos[0]["Memo"]
    lines = memo_of(memos, MEMO_TYPE_ART_QR).decode("utf-8").split("\n")
    rows = real()["letters"]["rows"]
    at = lines.index("  MERLIN" + " " * 9 + rows[0])
    assert [line[17:] for line in lines[at:at + ROWS]] == rows
    # Arriba y abajo del QR, un renglón vacío; después, los banderines y el sello.
    assert lines[at - 1] == "" and lines[at + ROWS] == "" and lines[at + ROWS + 1] == "\\/" * 19 and lines[-1] == STAMP
    # Lo que se lee de ese texto es nuestro QR, y dice dónde está.
    read = read_art_and_qr([vote, *memos], real())
    assert read == {"text": "\n".join(lines), "qr": {"form": "letters", "line": at, "col": 17, "side": 21}}
    # El arte de siempre no entiende esta nota: quien no sepa de la prueba la ignora.
    assert read_art([vote, *memos]) is None


def test_in_bits_the_code_goes_in_a_third_note_and_the_art_stays_plain():
    test = VoteQr("1", small())
    vote = build_memo(VoteMemo("most-powerful", "merlin", move=True))
    memos = test.memos("bits", "most-powerful", "merlin", vote, season=2, day=DAY)
    assert [bytes.fromhex(m["Memo"]["MemoType"]).decode() for m in memos] == [MEMO_TYPE_ART, MEMO_TYPE_QR]
    assert memo_of(memos, MEMO_TYPE_QR) == real()["bits"]["data"] and memos_size(memos[1:]) == 79
    text = memo_of(memos, MEMO_TYPE_ART).decode("ascii")
    assert text.startswith(PIECE) and text.endswith(STAMP) and read_art([vote, *memos]) == text
    assert read_art_and_qr([vote, *memos], real()) == {
        "text": text, "qr": {"form": "bits", "side": 21, "data": real()["bits"]["data"].hex().upper()}}


def test_the_room_counts_every_note_of_the_payment():
    vote = build_memo(VoteMemo("greatest-ancient-wonder", "hanging-gardens-of-babylon", move=True))
    code = {"Memo": {"MemoType": to_hex(MEMO_TYPE_QR), "MemoData": real()["bits"]["data"].hex()}}
    assert qr._room([vote], MEMO_TYPE_ART_QR) == room_for_art(vote)  # los dos nombres miden lo mismo
    room = qr._room([vote, code], MEMO_TYPE_ART)
    assert room == room_for_art(vote) - 79
    full = {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": "41" * room}}
    assert memos_size([vote, full, code]) == MEMOS_LIMIT == len(encode({"Memos": [vote, full, code]})) // 2 - 2


def test_a_vote_never_fails_because_of_its_code():
    vote = build_memo(VoteMemo("most-powerful", "merlin"))
    room = room_for_art(vote)
    for why, piece in {"vacía": "", "no cabe": "A" * (room + 1), "no es texto": 7}.items():
        for form in FORMS:
            broken = VoteQr("1", small(letters_piece=piece, bits_piece=piece))
            assert broken.memos(form, "most-powerful", "merlin", vote, season=1, day=DAY) is None, (why, form)
    test = VoteQr("1", small())
    assert test.memos("letters", "most-powerful", "gandalf", vote, season=1, day=DAY) is None  # sin pieza
    assert test.memos("otra-forma", "most-powerful", "merlin", vote, season=1, day=DAY) is None
    # Con el archivo vacío no hay ninguna forma, y tampoco falla.
    assert VoteQr("1", {}).memos("bits", "most-powerful", "merlin", vote, season=1, day=DAY) is None
    # Justo lo que cabe, sin lugar para el sello: va la pieza sola.
    exact = VoteQr("1", small(letters_piece="A" * room)).memos("letters", "most-powerful", "merlin", vote, season=1, day=DAY)
    assert memo_of(exact, MEMO_TYPE_ART_QR) == b"A" * room and memos_size([vote, *exact]) == MEMOS_LIMIT


def test_the_counter_only_reads_the_vote_note():
    test = VoteQr("1", small())
    vote = build_memo(VoteMemo("most-powerful", "merlin", move=True))
    for form in FORMS:
        memos = test.memos(form, "most-powerful", "merlin", vote, season=1, day=DAY)
        assert parse_memos([vote, *memos]) == parse_memos([*memos, vote]) == VoteMemo("most-powerful", "merlin", move=True)
        assert parse_memos(memos) is None


def test_the_votes_of_a_wallet_take_turns():
    test = VoteQr("1", small())
    ana = [test.turn(ANA) for _ in range(6)]
    assert ana[0] in FORMS and ana == [ana[0], FORMS[1 - FORMS.index(ana[0])]] * 3
    # Cada wallet lleva su propia cuenta: los votos de otra no le cambian el turno.
    leo = [test.turn(LEO) for _ in range(3)]
    assert leo[0] != leo[1] == FORMS[1 - FORMS.index(leo[0])] and test.turn(ANA) == ana[0]
    # Entre muchas wallets, la primera forma se reparte entre las dos.
    first = [VoteQr("1", small()).turn(f"rWallet{i}") for i in range(40)]
    assert 10 <= first.count("letters") <= 30


# ================= En la solicitud de firma =================

def test_the_vote_request_alternates_the_two_forms_and_says_which_one_it_carries(forum, x, magos):
    requests = WalletRequests(forum, x, secret="el-secreto", qr=VoteQr(ANA, small()))
    ana = enter(requests, x)
    when = datetime(2026, 12, 26, 23, 30, tzinfo=timezone.utc)
    seen = {}
    for _ in range(4):
        asked = requests.create(ana, "vote", topic="most-powerful", candidate="merlin", amount=1, now=when)
        tx = asked_tx(x, asked)
        form = asked["vote_qr"]
        seen.setdefault(form, []).append(tx)
        assert tx["Memos"][0] == build_memo(VoteMemo("most-powerful", "merlin"))
        assert parse_memos(tx["Memos"]) == VoteMemo("most-powerful", "merlin") and memos_size(tx["Memos"]) <= MEMOS_LIMIT
        kinds = [bytes.fromhex(m["Memo"]["MemoType"]).decode() for m in tx["Memos"][1:]]
        assert kinds == ([MEMO_TYPE_ART_QR] if form == "letters" else [MEMO_TYPE_ART, MEMO_TYPE_QR])
        assert read_art_and_qr(tx["Memos"], real())["qr"]["form"] == form
        assert read_art_and_qr(tx["Memos"], real())["text"].endswith(STAMP)
        # Lo demás de la solicitud no cambia.
        assert {k: tx[k] for k in ("TransactionType", "Destination", "Amount", "LastLedgerSequence")} == {
            "TransactionType": "Payment", "Destination": forum.project_account, "Amount": "1", "LastLedgerSequence": 100}
    assert {form: len(txs) for form, txs in seen.items()} == {"letters": 2, "bits": 2}
    # Mover el voto también lleva su QR. El apoyo no es un voto: va sin arte y sin decir forma.
    moved = requests.create(ana, "vote", topic="most-powerful", candidate="merlin", move=True, amount=1, now=when)
    assert moved["vote_qr"] in FORMS and parse_memos(asked_tx(x, moved)["Memos"]).move is True
    support = requests.create(ana, "support", amount=2_000_000)
    assert "vote_qr" not in support and len(asked_tx(x, support)["Memos"]) == 1


def test_only_the_wallets_of_the_test_get_it_and_the_site_knows(forum, x, magos):
    requests = WalletRequests(forum, x, secret="el-secreto", qr=VoteQr(ANA, small()))
    ana, leo = enter(requests, x), enter(requests, x, LEO)
    asked = requests.create(leo, "vote", topic="most-powerful", candidate="merlin", amount=1)
    assert "vote_qr" not in asked and len(asked_tx(x, asked)["Memos"]) == 1
    # Trove ofrece ver el arte a quien está en la prueba, aunque el arte de siempre esté apagado.
    assert requests.has_art(ana) and not requests.has_art(leo) and not requests.has_art(None)
    assert WalletRequests(forum, x, secret="el-secreto", qr=VoteQr("1", small())).has_art(None)
    # Sin la prueba, todo sigue como en el arte de siempre.
    plain = WalletRequests(forum, x, secret="el-secreto", art=VoteArt(ANA, {"most-powerful/merlin": PIECE}))
    asked = plain.create(ana, "vote", topic="most-powerful", candidate="merlin", amount=1)
    assert "vote_qr" not in asked and read_art(asked_tx(x, asked)["Memos"]).startswith(PIECE)


def test_if_the_code_cannot_go_the_vote_keeps_its_plain_art_or_goes_alone(forum, x, magos):
    art = VoteArt("1", {"most-powerful/merlin": PIECE, "most-powerful/gandalf": PIECE})
    requests = WalletRequests(forum, x, secret="el-secreto", art=art, qr=VoteQr(ANA, small()))
    ana = enter(requests, x)
    # Un candidato sin pieza con QR: va con el arte de siempre, y no dice ninguna forma.
    asked = requests.create(ana, "vote", topic="most-powerful", candidate="gandalf", amount=1)
    assert "vote_qr" not in asked and read_art_and_qr(asked_tx(x, asked)["Memos"], real()) == {
        "text": read_art(asked_tx(x, asked)["Memos"])}

    class Broken(VoteQr):
        def memos(self, *_, **__):
            raise RuntimeError("se rompió el QR")

    requests.qr = Broken(ANA, small())
    tx = asked_tx(x, requests.create(ana, "vote", topic="most-powerful", candidate="merlin", amount=1))
    assert parse_memos(tx["Memos"]) == VoteMemo("most-powerful", "merlin") and len(tx["Memos"]) == 1
    # Sin arte de respaldo y sin pieza: el voto va con su sola nota.
    alone = WalletRequests(forum, x, secret="el-secreto", qr=VoteQr(ANA, small()))
    asked = alone.create(enter(alone, x), "vote", topic="most-powerful", candidate="gandalf", amount=1)
    assert "vote_qr" not in asked and len(asked_tx(x, asked)["Memos"]) == 1


def test_who_votes_and_signs_in_with_one_signature_is_in_the_test_only_when_it_is_for_everyone(forum, x, magos):
    """De quien entra votando no se sabe la wallet hasta que firma: la lista de la prueba no lo alcanza."""
    def first_vote(mode):
        requests = WalletRequests(forum, x, secret="el-secreto", qr=VoteQr(mode, small()))
        asked = requests.start_vote_sign_in("most-powerful", "merlin", 30)
        return asked, asked_tx(x, asked)["Memos"]
    for mode in ("", ANA):
        asked, memos = first_vote(mode)
        assert "vote_qr" not in asked and len(memos) == 1
    asked, memos = first_vote("1")
    assert asked["vote_qr"] in FORMS and asked["nonce"]
    assert parse_memos(memos) == VoteMemo("most-powerful", "merlin") and memos_size(memos) <= MEMOS_LIMIT
    assert read_art_and_qr(memos, real())["qr"]["form"] == asked["vote_qr"]


# ================= Leerlo de la cadena para Trove =================

def test_trove_reads_the_art_and_the_code_of_both_forms(store, magos, pool):
    test = VoteQr("1", small())
    vote = build_memo(VoteMemo("most-powerful", "merlin"))
    notes = {form: test.memos(form, "most-powerful", "merlin", vote, season=2, day=DAY) for form in FORMS}
    txs = {"letters": "AB" * 32, "bits": "CD" * 32}

    def fetch_tx(tx_hash: str) -> dict:
        form = next(f for f, tx in txs.items() if tx == tx_hash)
        return {"validated": True, "tx_json": {"Memos": [vote, *notes[form]]}}

    for n, tx in enumerate(txs.values()):
        assert handle_entry(payment(tx, f"rFan{n}", "merlin", 1), store, CHAIN_PROJECT)
    client = TestClient(create_app(store, forum=Forum(pool, admin_wallets=(ADMIN,), project_account=CHAIN_PROJECT, fetch_tx=fetch_tx)))
    letters = client.get(f"/votes/xrpl-testnet/{txs['letters']}/art").json()
    assert letters["found"] is True and letters["qr"] == {"form": "letters", "line": 2, "col": 17, "side": 21}
    assert letters["text"] == memo_of(notes["letters"], MEMO_TYPE_ART_QR).decode("utf-8")
    bits = client.get(f"/votes/xrpl-testnet/{txs['bits']}/art").json()
    assert bits == {"found": True, "text": memo_of(notes["bits"], MEMO_TYPE_ART).decode("ascii"),
                    "qr": {"form": "bits", "side": 21, "data": real()["bits"]["data"].hex().upper()}}
    # La segunda vez sale de memoria, igual.
    assert client.get(f"/votes/xrpl-testnet/{txs['bits']}/art").json() == bits


def test_a_code_that_is_not_ours_is_never_shown():
    known = real()
    vote = build_memo(VoteMemo("most-powerful", "merlin"))
    art = VoteArt("1", {"most-powerful/merlin": PIECE}).memo(ANA, "most-powerful", "merlin", vote, season=2, day=DAY)
    # En bits: el arte se enseña, el QR ajeno no.
    alien = {"Memo": {"MemoType": to_hex(MEMO_TYPE_QR), "MemoData": OTHER_BITS.hex()}}
    assert read_art_and_qr([vote, art, alien], known) == {"text": read_art([vote, art])}
    for data in ("", "00", "ZZ"):
        odd = {"Memo": {"MemoType": to_hex(MEMO_TYPE_QR), "MemoData": data}}
        assert "qr" not in read_art_and_qr([vote, art, odd], known)
    # En letras: un texto con otro QR, con el QR a medias o con signos de más no se enseña.
    ours = small()["letters"]["pieces"]["most-powerful/merlin"]
    rows = known["letters"]["rows"]

    def note(text: str) -> dict:
        return {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART_QR), "MemoData": text.encode().hex()}}

    assert read_art_and_qr([vote, note(ours)], known)["qr"]["form"] == "letters"
    other = "\n".join(["I voted for Merlin", "", *OTHER_ROWS])
    half = "\n".join(ours.split("\n")[:-3])
    twice = ours + "\n\n" + "\n".join(rows)
    for why, text in {"otro QR": other, "a medias": half, "dos veces": twice, "con otros signos": ours + "\n\u2591",
                      "muy ancho": ours + "\n" + "x" * 39, "vacío": ""}.items():
        assert read_art_and_qr([vote, note(text)], known) is None, why
    assert read_art_and_qr([vote, {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART_QR), "MemoData": "FF00"}}], known) is None
    assert read_art_and_qr([vote], known) is None and read_art_and_qr(None, known) is None


# ================= Lo que se mide =================

def test_the_measurement_takes_the_form_without_new_events(pool):
    """La forma viaja en el detalle de los eventos de siempre, y la llegada por un QR es una vista
    de /A o /B: no hace falta cambiar la lista de eventos ni la base (docs/QR_DEL_VOTO.md, sección 5)."""
    from voteranking_indexer.measure import Measure

    measure = Measure(pool, secret="llave-de-prueba")
    events = [
        {"name": "vote_open", "path": "/en/topic/most-powerful", "detail": ""},
        {"name": "vote_open", "path": "/en/topic/most-powerful", "detail": "qr-letters"},
        {"name": "vote_failed", "path": "/en/topic/most-powerful", "detail": "cancelled-letters"},
        {"name": "vote_open", "path": "/en/topic/most-powerful", "detail": "qr-bits"},
        {"name": "vote_signed", "path": "/en/topic/most-powerful", "detail": "free-bits"},
        {"name": "vote_free", "path": "/en/topic/most-powerful", "detail": "free-bits"},
        {"name": "page_view", "path": "/B", "detail": ""},
    ]
    assert measure.record(visitor="0123456789abcdef0123456789abcdef", events=events, lang="en") == {"saved": 7, "full": False}
    with pool.connection() as conn:
        by_form = {r["forma"]: (r["listas"], r["firmadas"], r["canceladas"]) for r in conn.execute(
            "SELECT right(detail, position('-' in reverse(detail)) - 1) AS forma, "
            "count(*) FILTER (WHERE name = 'vote_open') AS listas, count(*) FILTER (WHERE name = 'vote_signed') AS firmadas, "
            "count(*) FILTER (WHERE name = 'vote_failed' AND detail LIKE 'cancelled-%%') AS canceladas "
            "FROM measure_events WHERE detail ~ '-(letters|bits)$' GROUP BY 1")}
        arrivals = conn.execute("SELECT path, count(*) AS n FROM measure_events WHERE name = 'page_view' AND path IN ('/A', '/B') GROUP BY path").fetchall()
    assert by_form == {"letters": (1, 0, 1), "bits": (1, 1, 0)}
    assert [(r["path"], r["n"]) for r in arrivals] == [("/B", 1)]
