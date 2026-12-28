"""El arte de cada voto (arte.py, docs/ARTE_DEL_VOTO.md): una segunda nota que no cambia
el conteo, nunca hace fallar el voto y llena lo que la red deja libre."""

from __future__ import annotations

import json
from datetime import date, datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from xrpl.core.binarycodec import encode

from voteranking_indexer import arte
from voteranking_indexer.api import create_app
from voteranking_indexer.arte import MEMO_TYPE_ART, MEMOS_LIMIT, WIDTH, VoteArt, memos_size, read_art, room_for_art
from voteranking_indexer.forum import Forum
from voteranking_indexer.ingest import handle_entry
from voteranking_indexer.memo import VoteMemo, build_memo, parse_memos, to_hex
from voteranking_indexer.xaman import WalletRequests

from test_votes import PROJECT as CHAIN_PROJECT, payment
from test_xaman import ADMIN, ANA, LEO, NOW, PROJECT, SITE, FakeXaman, enter

pytestmark = pytest.mark.new_accounts

DAY = date(2026, 12, 25)
FUNDACION = Path(arte.__file__).with_name("fundacion")
PIECE = "\n".join(["         I voted for Vanilla", "\\/" * 19, "  .VANILLA.", "  'VANILLA'", "   Plain and proud."])


def catalog_votes() -> list[tuple[str, str]]:
    """Cada voto posible de los catálogos fundadores: (tema, candidato)."""
    pairs, categories = [], []
    for name in ("cripto-y-codigo.json", "opinion-general.json", "gran-ranking.json"):
        data = json.loads((FUNDACION / name).read_text(encoding="utf-8"))
        categories += [n["slug"] for n in data["nodes"] if n["kind"] == "category"]
        for topic in data["topics"]:
            pairs += [(topic["slug"], c) for c in topic.get("candidates", [])]
            if topic.get("members_from") == "categories":
                grand = topic["slug"]
    return pairs + [(grand, c) for c in categories]


def memo_text(memo: dict) -> str:
    return bytes.fromhex(memo["Memo"]["MemoData"]).decode("ascii")


# ================= El tamaño, como lo mide la red =================

@pytest.mark.parametrize("data", [0, 1, 192, 193, 500, 908])
def test_the_size_is_the_one_the_network_codec_gives(data):
    memos = [build_memo(VoteMemo("best-dessert", "baklava")),
             {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": "41" * data}}]
    # La lista serializada trae 2 bytes más: el que la abre y el que la cierra.
    assert memos_size(memos) == len(encode({"Memos": memos})) // 2 - 2


@pytest.mark.parametrize("vote", [VoteMemo("a", "b"), VoteMemo("best-dessert", "baklava", move=True),
                                  VoteMemo("greatest-ancient-wonder", "hanging-gardens-of-babylon", move=True)])
def test_the_room_is_exactly_what_is_left(vote):
    memo = build_memo(vote)
    room = room_for_art(memo)
    full = {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": "41" * room}}
    assert memos_size([memo, full]) == MEMOS_LIMIT
    over = {"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": "41" * (room + 1)}}
    assert memos_size([memo, over]) > MEMOS_LIMIT


# ================= Las piezas hechas de antemano =================

def test_every_possible_vote_has_its_piece_and_it_is_plain_text_that_fits_xaman():
    pieces = arte.load_pieces()
    votes = catalog_votes()
    assert len(votes) > 300 and {f"{t}/{c}" for t, c in votes} == set(pieces)
    for key, text in pieces.items():
        lines = text.split("\n")
        assert all(" " <= ch <= "~" for line in lines for ch in line), key
        assert max(len(line) for line in lines) <= WIDTH, key
        assert all(line == line.rstrip() for line in lines) and lines[-1].strip(), key  # sin espacios ni renglones de sobra
        assert lines[0].strip().startswith("I voted for "), key


def test_every_vote_fits_and_fills_what_the_network_leaves_free():
    """La regla del proyecto (25 de diciembre de 2026): usar cada recurso hasta su límite. Todas
    las piezas caben junto a su voto, también al mover el voto, y llenan al menos el 92%."""
    art = VoteArt("1")
    fill = []
    for topic, candidate in catalog_votes():
        for move in (False, True):
            vote = build_memo(VoteMemo(topic, candidate, move))
            memo = art.memo(ANA, topic, candidate, vote, season=12, day=DAY)
            assert memo is not None, (topic, candidate)
            assert memos_size([vote, memo]) <= MEMOS_LIMIT
            text = memo_text(memo)
            assert text.split("\n")[-1].strip() == "voteRanking.app  season 12  2026-12-25"
            assert max(len(line) for line in text.split("\n")) <= WIDTH
            fill.append(len(text) / room_for_art(vote))
    assert min(fill) >= 0.92, min(fill)
    assert sum(fill) / len(fill) >= 0.97


# ================= Armar la nota =================

def test_it_is_off_until_someone_turns_it_on():
    vote = build_memo(VoteMemo("flavors", "vanilla"))
    off = VoteArt("", {"flavors/vanilla": PIECE})
    assert not off.enabled and off.pieces == {} and off.memo(ANA, "flavors", "vanilla", vote, season=1, day=DAY) is None
    some = VoteArt(f" {ANA}, no-es-una-wallet ", {"flavors/vanilla": PIECE})
    assert some.enabled and some.wants(ANA) and not some.wants(LEO)
    assert some.memo(LEO, "flavors", "vanilla", vote, season=1, day=DAY) is None
    assert some.memo(ANA, "flavors", "vanilla", vote, season=1, day=DAY) is not None
    assert VoteArt("1", {}).wants(LEO) and VoteArt("sí", {}).everyone


def test_the_note_carries_the_piece_a_garland_and_the_stamp():
    art = VoteArt("1", {"flavors/vanilla": PIECE})
    vote = build_memo(VoteMemo("flavors", "vanilla"))
    memo = art.memo(ANA, "flavors", "vanilla", vote, season=3, day=DAY)
    assert bytes.fromhex(memo["Memo"]["MemoType"]).decode() == MEMO_TYPE_ART and "MemoFormat" not in memo["Memo"]
    lines = memo_text(memo).split("\n")
    assert "\n".join(lines[:-2]) == PIECE
    assert lines[-2] == "\\/" * 19 and lines[-1].strip() == "voteRanking.app  season 3  2026-12-25"
    # Sin temporada conocida, el sello no la inventa.
    assert memo_text(art.memo(ANA, "flavors", "vanilla", vote, season=None, day=DAY)).endswith("voteRanking.app  2026-12-25")


def test_the_garland_takes_only_what_is_left():
    assert arte.garland(38) == arte.garland(500) == "\\/" * 19
    for room in range(23, 38):
        line = arte.garland(room)
        assert room - 1 <= len(line) <= room and line.strip() == "\\/" * (len(line.strip()) // 2)
        assert abs((len(line) - len(line.lstrip())) - (WIDTH - len(line))) <= 1  # centrada
    assert arte.garland(22) is None and arte.garland(0) is None


def test_a_vote_never_fails_because_of_its_art():
    vote = build_memo(VoteMemo("flavors", "vanilla"))
    room = room_for_art(vote)
    cases = {
        "sin pieza": {}, "vacía": {"flavors/vanilla": ""}, "no cabe": {"flavors/vanilla": "A" * (room + 1)},
        "no es ASCII": {"flavors/vanilla": "Baklava · ñ"}, "no es texto": {"flavors/vanilla": 7},
    }
    for why, pieces in cases.items():
        assert VoteArt("1", pieces).memo(ANA, "flavors", "vanilla", vote, season=1, day=DAY) is None, why
    # Justo lo que cabe, sin lugar para el sello: va la pieza sola.
    exact = VoteArt("1", {"flavors/vanilla": "A" * room}).memo(ANA, "flavors", "vanilla", vote, season=1, day=DAY)
    assert memo_text(exact) == "A" * room and memos_size([vote, exact]) == MEMOS_LIMIT
    # Y con el archivo roto o ausente, simplemente no hay piezas.
    assert arte.load_pieces(Path("/no/existe.json")) == {}


def test_the_counter_only_reads_the_vote_note():
    vote = build_memo(VoteMemo("flavors", "vanilla", move=True))
    art = VoteArt("1", {"flavors/vanilla": PIECE}).memo(ANA, "flavors", "vanilla", vote, season=1, day=DAY)
    assert parse_memos([vote, art]) == parse_memos([art, vote]) == VoteMemo("flavors", "vanilla", move=True)
    assert parse_memos([art]) is None
    assert read_art([vote, art]) == memo_text(art) and read_art([vote]) is None and read_art(None) is None
    # Una nota con ese nombre que no es texto limpio no se enseña.
    for data in ("00FF", "C3B1", ""):
        assert read_art([{"Memo": {"MemoType": to_hex(MEMO_TYPE_ART), "MemoData": data}}]) is None


# ================= En la solicitud de firma =================

@pytest.fixture
def x():
    return FakeXaman()


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), project_account=PROJECT, sites=("voteranking.app", SITE))


def asked_tx(x, asked) -> dict:
    return x.made[asked["uuid"]]["body"]["txjson"]


def test_the_vote_request_carries_the_art_after_the_vote_note(forum, x, magos):
    requests = WalletRequests(forum, x, secret="el-secreto", art=VoteArt(ANA, {"most-powerful/merlin": PIECE}))
    ana = enter(requests, x)
    when = datetime(2026, 12, 25, 2, 30, tzinfo=timezone.utc)
    tx = asked_tx(x, requests.create(ana, "vote", topic="most-powerful", candidate="merlin", amount=1, now=when))
    assert tx["Memos"][0] == build_memo(VoteMemo("most-powerful", "merlin")) and len(tx["Memos"]) == 2
    assert parse_memos(tx["Memos"]) == VoteMemo("most-powerful", "merlin")
    text = read_art(tx["Memos"])
    assert text.startswith(PIECE) and text.endswith("voteRanking.app  season 2  2026-12-25")
    assert memos_size(tx["Memos"]) <= MEMOS_LIMIT
    # Lo demás de la solicitud no cambia.
    assert {k: tx[k] for k in ("TransactionType", "Destination", "Amount", "LastLedgerSequence")} == {
        "TransactionType": "Payment", "Destination": PROJECT, "Amount": "1", "LastLedgerSequence": 100}
    # Mover el voto y el Empujón llevan la misma pieza; un candidato sin pieza va sin arte.
    moved = asked_tx(x, requests.create(ana, "vote", topic="most-powerful", candidate="merlin", move=True, amount=1, now=when))
    assert parse_memos(moved["Memos"]).move is True and read_art(moved["Memos"]).startswith(PIECE)
    assert len(asked_tx(x, requests.create(ana, "vote", topic="most-powerful", candidate="faust", amount=1))["Memos"]) == 1
    # El apoyo no es un voto: no lleva este arte, sino su dibujo de gracias (gracias.py).
    support = asked_tx(x, requests.create(ana, "support", amount=2_000_000))["Memos"]
    assert len(support) == 1 and read_art(support) is None


def test_who_votes_and_signs_in_with_one_signature_gets_the_art_only_when_it_is_for_everyone(forum, x, magos):
    """De quien entra votando no se sabe la wallet hasta que firma: la lista de prueba no lo alcanza."""
    def first_vote(mode):
        requests = WalletRequests(forum, x, secret="el-secreto", art=VoteArt(mode, {"most-powerful/merlin": PIECE}))
        return asked_tx(x, requests.start_vote_sign_in("most-powerful", "merlin", 30))["Memos"]
    for mode in ("", ANA):
        assert len(first_vote(mode)) == 1
    memos = first_vote("1")
    assert parse_memos(memos) == VoteMemo("most-powerful", "merlin") and read_art(memos).startswith(PIECE)
    assert len(memos) == 2 and memos_size(memos) <= MEMOS_LIMIT


def test_only_the_wallets_on_the_list_get_it_and_a_broken_piece_never_stops_the_vote(forum, x, magos):
    requests = WalletRequests(forum, x, secret="el-secreto", art=VoteArt(ANA, {"most-powerful/merlin": PIECE}))
    leo = enter(requests, x, LEO)
    assert len(asked_tx(x, requests.create(leo, "vote", topic="most-powerful", candidate="merlin", amount=1))["Memos"]) == 1

    class Broken(VoteArt):
        def text(self, *_, **__):
            raise RuntimeError("se rompió el arte")

    requests.art = Broken("1", {"most-powerful/merlin": PIECE})
    tx = asked_tx(x, requests.create(leo, "vote", topic="most-powerful", candidate="merlin", amount=1))
    assert parse_memos(tx["Memos"]) == VoteMemo("most-powerful", "merlin") and len(tx["Memos"]) == 1
    # Sin arte configurado (como hasta hoy), nada cambia.
    plain = WalletRequests(forum, x, secret="el-secreto")
    assert len(asked_tx(x, plain.create(leo, "vote", topic="most-powerful", candidate="merlin", amount=1))["Memos"]) == 1
    assert not plain.has_art(leo) and not plain.has_art(None)


def test_the_site_knows_whose_votes_carry_art_and_the_season_is_asked_once(forum, x, magos):
    requests = WalletRequests(forum, x, secret="el-secreto", art=VoteArt(ANA, {"most-powerful/merlin": PIECE}))
    ana, leo = enter(requests, x), enter(requests, x, LEO)
    assert requests.has_art(ana) and not requests.has_art(leo) and not requests.has_art(None)
    assert WalletRequests(forum, x, secret="el-secreto", art=VoteArt("1", {})).has_art(None)
    # La temporada del sello se pregunta una vez y se recuerda: el arte no le suma una consulta a cada voto.
    asked = []
    original = forum.pool.connection

    def counted(*a, **k):
        asked.append(1)
        return original(*a, **k)

    assert requests._season("most-powerful") == 2
    forum.pool.connection = counted
    try:
        assert requests._season("most-powerful") == 2 and asked == []
        # Si la base no contesta, el sello va sin temporada y el voto sigue.
        forum.pool.connection = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("sin base"))
        assert requests._season("otro-tema") is None
    finally:
        forum.pool.connection = original


# ================= Leerlo de la cadena para Trove =================

def test_trove_can_read_the_art_of_a_vote_the_reader_knows(store, magos, pool):
    vote = build_memo(VoteMemo("most-powerful", "merlin"))
    art = VoteArt("1", {"most-powerful/merlin": PIECE}).memo(ANA, "most-powerful", "merlin", vote, season=2, day=DAY)
    tx, plain, unknown = "AB" * 32, "CD" * 32, "EF" * 32
    asked: list[str] = []

    def fetch_tx(tx_hash: str) -> dict:
        asked.append(tx_hash)
        if tx_hash == tx:
            return {"validated": True, "tx_json": {"Memos": [vote, art]}}
        return {"validated": True, "tx_json": {"Memos": [vote]}}

    assert handle_entry(payment(tx, "rFan1", "merlin", 1), store, CHAIN_PROJECT)
    assert handle_entry(payment(plain, "rFan2", "merlin", 1), store, CHAIN_PROJECT)
    forum = Forum(pool, admin_wallets=(ADMIN,), project_account=CHAIN_PROJECT, fetch_tx=fetch_tx)
    client = TestClient(create_app(store, forum=forum))
    assert client.get(f"/votes/xrpl-testnet/{tx}/art").json() == {"found": True, "text": memo_text(art)}
    # La segunda vez sale de memoria: un pago validado no cambia.
    assert client.get(f"/votes/xrpl-testnet/{tx.lower()}/art").json()["found"] is True and asked == [tx]
    assert client.get(f"/votes/xrpl-testnet/{plain}/art").json() == {"found": False}
    # No lee para cualquiera cualquier transacción: solo votos que el lector conoce, de su cadena.
    for path in (f"/votes/xrpl-testnet/{unknown}/art", f"/votes/otra-cadena/{tx}/art", "/votes/xrpl-testnet/no-es-un-pago/art"):
        assert client.get(path).json() == {"found": False}
    assert asked == [tx, plain]
    # El veredicto del voto sigue en su dirección de siempre.
    assert client.get(f"/votes/xrpl-testnet/{tx}").json()["found"] is True


def test_if_the_chain_cannot_be_read_it_says_so(store, magos, pool):
    def fetch_tx(_: str) -> dict:
        raise OSError("sin red")

    tx = "AB" * 32
    assert handle_entry(payment(tx, "rFan1", "merlin", 1), store, CHAIN_PROJECT)
    client = TestClient(create_app(store, forum=Forum(pool, project_account=CHAIN_PROJECT, fetch_tx=fetch_tx)))
    assert client.get(f"/votes/xrpl-testnet/{tx}/art").status_code == 503
