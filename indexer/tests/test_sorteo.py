"""El sorteo de piezas únicas (draws.py, docs/SORTEO.md), con PostgreSQL de verdad, una
red de mentira y un Xaman de mentira. Falta verlo en la Testnet y con el Xaman real."""

from __future__ import annotations

import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone

import psycopg
import pytest
from fastapi.testclient import TestClient

from voteranking_indexer import draws as sorteo
from voteranking_indexer import firma
from voteranking_indexer.api import create_app
from voteranking_indexer.arte import MEMOS_LIMIT, memos_size
from voteranking_indexer.chains import ChainDrawEntry
from voteranking_indexer.chains.xrpl import copy_entry, parse_draw_entry, parse_entry
from voteranking_indexer.draws import DrawRules, Draws
from voteranking_indexer.follows import Follows
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.idiomas import SITE_LANGS
from voteranking_indexer.memo import (MEMO_TYPE_DRAW, MEMO_TYPE_TICKET, VoteMemo, build_draw_memo, build_memo,
                                      is_draw_id, parse_draw_memo, to_hex)
from voteranking_indexer.xaman import WalletRequests

from conftest import load, ts, vote
from test_xaman import FakeXaman

CHAIN = "xrpl-testnet"
PROJECT = "rProyectoXXXXXXXXXXXXXXXXXXXX"
ADMIN = "rFundadorJuanAdminXXXXXXXXXXX"
FAUCET = "rFaucetDeLaTestnetXXXXXXXXXXX"
TOPICS = [f"sky-{i:02d}" for i in range(1, 13)]
# La temporada de prueba va del 1 de diciembre de 2026 al 1 de marzo de 2027, que es lunes.
SEASON_END = datetime(2027, 3, 1, tzinfo=timezone.utc)
WEEK = "weekly-2027-01-04"
BASE = ts("2026-12-01 00:00")


def at(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=timezone.utc)


def fan(n: int) -> str:
    return f"rFan{n:02d}XXXXXXXXXXXXXXXXXXXXXXXX"


def site_seal(draw: str, who: int, secret: str = "el-secreto") -> str:
    """El sello que el sitio le pone a la entrada de una wallet, calculado aparte como lo
    haría cualquiera: la llave del sorteo sale del secreto del servidor, y el sello es
    HMAC-SHA256 de la wallet con esa llave, recortado a 16 caracteres."""
    server = hashlib.sha256(f"voteranking-sorteo:{secret}".encode()).digest()
    draw_key = hmac.new(server, f"draw\n{draw}".encode(), hashlib.sha256).hexdigest()
    return hmac.new(bytes.fromhex(draw_key), fan(who).encode(), hashlib.sha256).hexdigest()[:16]


def tx(kind: str, who: int, n: int = 0) -> str:
    return hashlib.sha256(f"{kind}-{who}-{n}".encode()).hexdigest().upper()


class Ledgers:
    """Una red de mentira: el ledger número i cerró a los 4·i segundos del 1 de diciembre."""

    def __init__(self) -> None:
        self.now = BASE
        self.asked: list[int | None] = []
        self.kept_from = 1  # la red ya no guarda los ledgers anteriores a este

    def at(self, when: str | datetime) -> None:
        self.now = ts(when) if isinstance(when, str) else int(when.timestamp())

    @property
    def latest(self) -> int:
        return (self.now - BASE) // 4

    @staticmethod
    def first_at(when: datetime | int) -> int:
        """El primer ledger que cerró a esa hora o después."""
        seconds = when if isinstance(when, int) else int(when.timestamp())
        return -(-(seconds - BASE) // 4)

    @staticmethod
    def hash(index: int) -> str:
        return hashlib.sha256(f"ledger-{index}".encode()).hexdigest().upper()

    def __call__(self, index: int | None = None) -> dict | None:
        self.asked.append(index)
        index = self.latest if index is None else index
        if index > self.latest or index < self.kept_from:
            return None
        return {"index": index, "hash": self.hash(index), "close_time": BASE + 4 * index}


class FakeSigner:
    """La wallet de actas de mentira: firma, manda y la red valida cuando se le dice."""

    address = "rActasXXXXXXXXXXXXXXXXXXXXXXXX"

    def __init__(self, ledgers: Ledgers) -> None:
        self.ledgers = ledgers
        self.prepared: list[dict] = []
        self.sent: list[str] = []
        self.validated: dict[str, dict] = {}
        self.broken = False

    def prepare(self, memo_type: str, memo_text: str) -> dict:
        if self.broken:
            raise RuntimeError("sin saldo")
        n = len(self.prepared) + 1
        made = {"tx_hash": f"{n:064X}", "last_ledger": self.ledgers.latest + 20, "blob": f"BLOB{n}",
                "tx_json": {"TransactionType": "AccountSet", "Account": self.address,
                            "Memos": [{"type": memo_type, "text": memo_text}]}}
        self.prepared.append(made)
        return made

    def submit(self, blob: str) -> dict:
        self.sent.append(blob)
        return {"result": "tesSUCCESS", "accepted": True}

    def status(self, tx_hash: str) -> dict:
        return self.validated.get(tx_hash, {"validated": False, "result": None, "ledger": None})

    def validate(self, tx_hash: str) -> None:
        made = next(p for p in self.prepared if p["tx_hash"] == tx_hash)
        # Lo que contesta la red de una transacción validada: entera, con su resultado.
        entry = {"hash": tx_hash, "ledger_index": self.ledgers.latest, "validated": True, "close_time_iso": "2027-03-01T01:10:30Z",
                 "tx_json": made["tx_json"], "meta": {"TransactionResult": "tesSUCCESS", "TransactionIndex": 4}}
        self.validated[tx_hash] = {"validated": True, "result": "tesSUCCESS", "ledger": self.ledgers.latest,
                                   "entry": entry, "index": 4, "closed_at": ts("2027-03-01 01:10:30")}


@pytest.fixture
def cielo(pool):
    """Doce temas con dos candidatos cada uno, en su primera temporada."""
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": "sky"}, {"kind": "candidate", "slug": "alpha", "name": "Alpha"},
                      {"kind": "candidate", "slug": "beta", "name": "Beta"}],
            "topics": [{
                "galaxy": "sky", "slug": slug, "title": f"Which star shines brightest in sky {i}?",
                "status": "consolidated", "joined_at": "2026-11-01T00:00:00Z",
                "seasons": [{"number": 1, "starts_at": "2026-12-01T00:00:00Z", "ends_at": "2027-03-01T00:00:00Z"}],
                "candidates": ["alpha", "beta"],
            } for i, slug in enumerate(TOPICS, start=1)],
        })
    return TOPICS


@pytest.fixture
def ledgers():
    return Ledgers()


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), project_account=PROJECT, common_funders=(FAUCET,))


def make(pool, forum, store, ledgers, **kwargs) -> Draws:
    kwargs.setdefault("rules", DrawRules())
    return Draws(pool, forum, enabled=True, cursor=lambda: store.last_block(CHAIN), fetch_ledger=ledgers,
                 common_funders=(FAUCET,), secret="el-secreto", **kwargs)


@pytest.fixture
def draws(pool, forum, store, ledgers, cielo):
    return make(pool, forum, store, ledgers)


def cast(store, who: int, weeks: int = 3, first: str = "2026-12-02 10:00", topics: list[str] = TOPICS) -> None:
    """La wallet `who` sigue temas `weeks` semanas seguidas: vota gratis en uno nuevo cada semana."""
    store.ingest(CHAIN, [vote(tx("vote", who, i), fan(who), "alpha", ts(first) + 7 * 86400 * i, topic=topics[i])
                         for i in range(weeks)], None)


def enter(store, ledgers, who: int, draw: str = WEEK, when: str = "2026-12-29 10:00", *, n: int = 0, amount: int = 1,
          result: str = "tesSUCCESS", seal: str | None = None) -> str:
    """La wallet `who` firma su entrada a un sorteo, y el lector la lee. Sin decir otra cosa,
    es una entrada que armó el sitio, con su sello; con `seal=""`, un pago mandado directo."""
    seconds = ts(when)
    seal = site_seal(draw, who) if seal is None else seal
    found = tx(f"entry-{draw}", who, n)
    entry = ChainDrawEntry(CHAIN, found, Ledgers.first_at(seconds), seconds, fan(who), draw, amount, 0, result, seal)
    store.ingest(CHAIN, [], None, draw_entries=[entry])
    return found


def read_to(store, ledgers, when: str | datetime) -> None:
    """Pasa el tiempo: la red llega a esa hora y el lector la alcanza."""
    ledgers.at(when)
    store.ingest(CHAIN, [], ledgers.latest)


def row(pool, draw: str = WEEK) -> dict:
    with pool.connection() as conn:
        return conn.execute("SELECT * FROM draws WHERE id = %s", (draw,)).fetchone()


def entrants(pool, draw: str = WEEK) -> dict[str, tuple]:
    with pool.connection() as conn:
        rows = conn.execute("SELECT w.address, n.weeks, n.tickets, n.left_out FROM draw_entrants n "
                            "JOIN wallets w ON w.id = n.wallet_id WHERE n.draw_id = %s", (draw,)).fetchall()
    return {r["address"]: (r["weeks"], r["tickets"], r["left_out"]) for r in rows}


def fails(call, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        call(*args, **kwargs)
    return exc.value.code


def week_with(store, ledgers, draws, people: int = 5) -> None:
    """Una semana con `people` fans con tres semanas que ya entraron, lista para cerrar."""
    draws.tick(at("2026-12-28 12:00"))
    for who in range(1, people + 1):
        cast(store, who)
        enter(store, ledgers, who, when=f"2026-12-29 10:{who:02d}")


def close_week(store, ledgers, draws) -> dict:
    read_to(store, ledgers, "2027-01-04 00:01")
    return draws.tick(at("2027-01-04 00:01"))


def lucky_week(store, ledgers, draws, pool) -> dict:
    when = at("2027-01-04 00:01") + timedelta(seconds=4 * 1000 + 60)
    read_to(store, ledgers, when)
    return draws.tick(when)


# ================= La cuenta que cualquiera puede repetir =================

def test_the_pick_is_plain_sha256_arithmetic():
    listed = sorteo.sha256_hex(sorteo.list_text(WEEK, at("2027-01-04 00:00"), ["B:1", "A:2", "A:1"]))
    ledger = "ab" * 32
    position, found = sorteo.pick(WEEK, listed, ledger, 3)
    seed = f"voteRanking/draw/v1|{WEEK}|{listed}|{ledger.upper()}|1"
    assert found == hashlib.sha256(seed.encode()).hexdigest()
    assert position == int(found, 16) % 3
    # Otro intento es otra cuenta, con el mismo ledger.
    assert sorteo.pick(WEEK, listed, ledger, 3, attempt=2)[1] == hashlib.sha256(f"{seed[:-1]}2".encode()).hexdigest()
    with pytest.raises(ValueError):
        sorteo.pick(WEEK, listed, ledger, 0)


def test_the_list_is_one_ticket_per_line_in_order():
    text = sorteo.list_text(WEEK, at("2027-01-04 00:00"), ["B:1", "A:2", "A:1"])
    assert text == "voteRanking/draw/v1|weekly-2027-01-04|2027-01-04T00:00:00Z|3\nA:1\nA:2\nB:1"
    assert sorteo.ticket_ids("AB", 3) == ["AB:1", "AB:2", "AB:3"] and sorteo.ticket_ids("AB", 0) == []


def test_the_piece_takes_its_name_from_its_hash():
    raw = bytearray(32)
    raw[26], raw[27] = 4, 17
    assert sorteo.piece_name(raw.hex()) == "Golden Lantern"
    assert len(set(sorteo.ADJECTIVES)) == 16 and len(set(sorteo.THINGS)) == 16


def test_the_closing_ledger_is_the_first_one_at_or_after_the_hour(ledgers):
    ledgers.at("2027-01-06 00:00")
    close = ts("2027-01-04 00:00")
    found = sorteo.first_ledger_at_or_after(ledgers, close)
    assert BASE + 4 * found >= close > BASE + 4 * (found - 1)
    # Una hora que cae entre dos ledgers: el siguiente.
    assert sorteo.first_ledger_at_or_after(ledgers, close + 1) == found + 1
    # Lo encuentra con pocas preguntas, no una por ledger.
    assert len(ledgers.asked) < 80
    # La red todavía no llega a esa hora.
    assert sorteo.first_ledger_at_or_after(ledgers, ts("2027-01-07 00:00")) is None
    # La red ya no guarda esos ledgers.
    ledgers.kept_from = found + 5
    assert sorteo.first_ledger_at_or_after(ledgers, close) is None


# ================= La nota y el boleto =================

def test_the_draw_note_goes_and_comes_back():
    memo = build_draw_memo("topic-2027-03-01-sky-01", "0123456789abcdef")
    assert parse_draw_memo([memo]) == ("topic-2027-03-01-sky-01", "0123456789abcdef")
    assert parse_draw_memo([build_draw_memo(WEEK)]) == (WEEK, "")
    # Un sello mal hecho se lee como sin sello; la nota sigue valiendo.
    bad_seal = {"Memo": {"MemoType": to_hex(MEMO_TYPE_DRAW), "MemoData": to_hex(json.dumps({"d": WEEK, "s": "x" * 400}))}}
    assert parse_draw_memo([bad_seal]) == (WEEK, "")
    for wrong in ("", "Weekly", "a" * 97, "week ly", "../x", 7, None):
        assert not is_draw_id(wrong)
        note = {"Memo": {"MemoType": to_hex(MEMO_TYPE_DRAW), "MemoData": to_hex(json.dumps({"d": wrong}))}}
        assert parse_draw_memo([note]) is None
    # La nota de un voto no es una entrada, ni al revés.
    assert parse_draw_memo([build_memo(VoteMemo("sky-01", "alpha"))]) is None
    assert parse_draw_memo(None) is None and parse_draw_memo([{"Memo": {"MemoType": "ZZ", "MemoData": "ZZ"}}]) is None


def chain_entry(memos, *, result="tesSUCCESS", destination=PROJECT, amount="1", kind="Payment") -> dict:
    return {"hash": "E" * 64, "ledger_index": 900, "validated": True, "close_time_iso": "2026-12-29T10:00:00Z",
            "tx_json": {"TransactionType": kind, "Account": fan(1), "Destination": destination, "Amount": amount,
                        "Memos": memos, "date": ts("2026-12-29 10:00") - 946684800},
            "meta": {"TransactionResult": result, "TransactionIndex": 3, **({"delivered_amount": amount} if result == "tesSUCCESS" else {})}}


def test_the_reader_tells_an_entry_from_everything_else():
    memos = [build_draw_memo(WEEK, "0123456789abcdef")]
    entry = parse_draw_entry(chain_entry(memos), PROJECT, CHAIN)
    assert (entry.wallet, entry.draw, entry.seal, entry.amount, entry.block, entry.index) == (fan(1), WEEK, "0123456789abcdef", 1, 900, 3)
    assert entry.close_time == ts("2026-12-29 10:00") and entry.tx_hash == "E" * 64
    # La transacción entera se copia como la de cualquier nota nuestra, con el sorteo encendido o apagado.
    whole = copy_entry(chain_entry(memos), PROJECT, CHAIN)
    assert whole.note == MEMO_TYPE_DRAW and whole.entry["tx_json"]["Memos"] == memos and whole.tx_hash == entry.tx_hash
    # No es un voto para el lector de votos.
    assert parse_entry(chain_entry(memos), PROJECT, CHAIN) is None
    # El pago que falló en la red se guarda con monto 0, y nunca cuenta.
    failed = parse_draw_entry(chain_entry(memos, result="tecUNFUNDED_PAYMENT"), PROJECT, CHAIN)
    assert (failed.amount, failed.result) == (0, "tecUNFUNDED_PAYMENT")
    # A otra cuenta, sin la nota, en otra moneda o de otro tipo: no es una entrada.
    assert parse_draw_entry(chain_entry(memos, destination="rOtraCuenta"), PROJECT, CHAIN) is None
    assert parse_draw_entry(chain_entry([build_memo(VoteMemo("sky-01", "alpha"))]), PROJECT, CHAIN) is None
    assert parse_draw_entry(chain_entry(memos, amount={"currency": "USD", "value": "1", "issuer": "rX"}), PROJECT, CHAIN) is None
    assert parse_draw_entry(chain_entry(memos, kind="AccountSet"), PROJECT, CHAIN) is None


def test_the_ticket_fits_in_one_payment_and_states_the_rules():
    longest = "topic-2027-03-01-" + "a" * 64
    memos = sorteo.entry_memos(draw_id=longest, title="Topic: " + "a" * 64, address=fan(1), weeks=13, tickets=4,
                               closes_at=SEASON_END, wait_ledgers=1000, seal="0123456789abcdef")
    assert memos_size(memos) <= MEMOS_LIMIT and len(memos) == 2
    assert parse_draw_memo(memos) == (longest, "0123456789abcdef")
    ticket = bytes.fromhex(memos[0]["Memo"]["MemoData"]).decode("ascii")
    assert bytes.fromhex(memos[0]["Memo"]["MemoType"]).decode() == MEMO_TYPE_TICKET
    lines = ticket.split("\n")
    assert all(len(line) <= sorteo.WIDTH + 2 for line in lines)
    for said in ("LUCKY DRAW", "I enter this draw of my own will.", "Tickets: 4   My weeks: 13", "List closes Mar 1, 2027, 00:00 UTC",
                 "Lucky ledger: closing ledger +1000", "voteRanking charges nothing.", "The prize has no cash value."):
        assert said in ticket
    # El talón sale de la wallet y del sorteo: otra wallet, otro talón.
    other = sorteo.ticket_text(draw_id=WEEK, title="Week", address=fan(2), weeks=3, tickets=1, closes_at=SEASON_END, wait_ledgers=1000)
    mine = sorteo.ticket_text(draw_id=WEEK, title="Week", address=fan(1), weeks=3, tickets=1, closes_at=SEASON_END, wait_ledgers=1000)
    assert other != mine and "ADMIT ONE FAN  *  1 TICKET" in mine and "1 TICKETS" not in mine


@pytest.mark.parametrize("lang", sorted(SITE_LANGS))
def test_what_is_read_when_signing_fits_in_xaman(lang):
    for kind, extra in (("weekly", {}), ("crown", {"season": 12}), ("topic", {"topic": "Which star shines brightest? " * 20})):
        said = firma.draw_entry(kind, lang=lang, tickets=1234, drops=1, day="2027-03-01", **extra)
        assert 40 < len(said) <= 280, (lang, kind, len(said))
        assert "1234" in said and ("2027-03-01" in said) == (kind == "weekly")
    # Nada se corta a media frase: con muchos boletos, el texto sigue acabando en que es dinero
    # de prueba. (Antes, el semanal en inglés, portugués y alemán perdía el final.)
    for kind, extra in (("weekly", {}), ("crown", {"season": 12}), ("crown", {}), ("topic", {"topic": "Which star shines brightest?", "season": 3})):
        for tickets in (1, 128, 99_999):
            said = firma.draw_entry(kind, lang=lang, tickets=tickets, drops=1, day="2027-03-01", **extra)
            assert said.endswith(firma._TEST[lang]) and len(said) <= 280, (lang, kind, tickets, said)


# ================= Lo que el lector guarda =================

def test_entries_are_kept_and_never_edited(pool, store, ledgers, cielo):
    found = enter(store, ledgers, 1)
    enter(store, ledgers, 1)  # leerla dos veces no la duplica
    with pool.connection() as conn:
        kept = conn.execute("SELECT * FROM chain_draw_entries").fetchall()
    assert len(kept) == 1 and kept[0]["tx_hash"] == found and kept[0]["draw"] == WEEK
    assert kept[0]["seal"] == site_seal(WEEK, 1) and kept[0]["reset_id"] is None
    for change in ("UPDATE chain_draw_entries SET amount = 5", "UPDATE chain_draw_entries SET draw = 'x'",
                   "DELETE FROM chain_draw_entries", "TRUNCATE chain_draw_entries"):
        with pytest.raises(psycopg.errors.RestrictViolation), pool.connection() as conn:
            conn.execute(change)
    # Una entrada no es un voto: no cuenta en ningún ranking.
    assert store.ranking("sky-01")[0]["votes"] == 0


def test_a_network_reset_archives_entries_and_voids_waiting_draws(pool, store, ledgers, draws):
    week_with(store, ledgers, draws)
    assert close_week(store, ledgers, draws)["closed"] == 1
    store.forget_chain(CHAIN)
    with pool.connection() as conn:
        kept = conn.execute("SELECT count(*) AS n, count(reset_id) AS archived FROM chain_draw_entries").fetchone()
    assert (kept["n"], kept["archived"]) == (5, 5)
    assert (row(pool)["state"], row(pool)["void_reason"]) == ("void", "network_reset")
    # Releída de la red de hoy, la misma entrada vuelve a ser de hoy.
    enter(store, ledgers, 1, when="2026-12-29 10:01")
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM chain_draw_entries WHERE reset_id IS NULL").fetchone()["n"] == 1


# ================= Anunciar =================

def test_off_does_nothing_at_all(pool, forum, store, ledgers, cielo):
    off = Draws(pool, forum, enabled=False, fetch_ledger=ledgers)
    assert off.tick(at("2026-12-28 12:00")) == {"announced": 0, "closed": 0, "void": 0, "drawn": 0, "records": 0}
    assert off.overview()["enabled"] is False and off.overview()["open"] == [] and off.detail(WEEK) is None
    assert ledgers.asked == []
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM draws").fetchone()["n"] == 0
    assert fails(off.mine, None) == "draws_off" and fails(off.entry_request, None, WEEK) == "draws_off"


def test_the_weekly_draw_closes_next_monday(pool, draws):
    assert Draws.next_weekly_close(at("2026-12-28 00:00")) == at("2027-01-04 00:00")  # un lunes en punto: el siguiente
    assert Draws.next_weekly_close(at("2027-01-03 23:59")) == at("2027-01-04 00:00")
    assert draws.tick(at("2026-12-28 12:00"))["announced"] == 1
    assert draws.tick(at("2026-12-28 12:05"))["announced"] == 0
    seen = row(pool)
    assert (seen["kind"], seen["state"], seen["closes_at"], seen["season_number"], seen["season_ends_at"]) == \
        ("weekly", "open", at("2027-01-04 00:00"), 1, SEASON_END)
    # Las reglas quedan escritas en el sorteo: cambiar los números después no lo toca.
    assert (seen["weeks_per_ticket"], seen["min_people"], seen["first_vote_days"], seen["wait_ledgers"]) == (3, 5, 7, 1000)
    # Solo valen las entradas del sitio. La huella de la llave de los sellos se publica
    # desde el anuncio; la llave, hasta que cierra la lista.
    assert seen["site_entries_only"] is True and seen["seal_key"] is None
    assert seen["seal_commit"] == hashlib.sha256(draws.draw_key(WEEK).encode()).hexdigest()
    assert draws.detail(WEEK)["seal_commit"] == seen["seal_commit"] and draws.detail(WEEK)["seal_key"] is None


def test_the_season_close_opens_one_draw_per_topic_and_the_crown(pool, draws):
    assert draws.tick(at("2027-02-10 12:00"))["announced"] == 1  # faltan más de 14 días: solo el semanal
    done = draws.tick(at("2027-02-15 00:00:01"))
    assert done["announced"] == 14  # la Season Crown, las doce piezas de tema y el semanal del 22
    with pool.connection() as conn:
        kinds = conn.execute("SELECT kind, count(*) AS n, min(closes_at) AS closes, min(season_number) AS season "
                             "FROM draws WHERE closes_at = %s GROUP BY kind", (SEASON_END,)).fetchall()
        named = {r["id"] for r in conn.execute("SELECT id FROM draws WHERE closes_at = %s", (SEASON_END,)).fetchall()}
    assert {r["kind"]: r["n"] for r in kinds} == {"crown": 1, "topic": 12}
    assert {"crown-2027-03-01", "topic-2027-03-01-sky-01", "topic-2027-03-01-sky-12"} <= named
    assert all(r["season"] == 1 for r in kinds)
    # El lunes en que cierra la temporada no hay sorteo semanal: ese día son los del cierre.
    draws.tick(at("2027-02-22 00:00:30"))
    draws.tick(at("2027-02-23 12:00"))
    with pool.connection() as conn:
        weekly = [r["id"] for r in conn.execute("SELECT id FROM draws WHERE kind = 'weekly' ORDER BY id").fetchall()]
    assert "weekly-2027-03-01" not in weekly and "weekly-2027-02-22" in weekly


# ================= Cerrar la lista =================

def test_who_gets_tickets_and_who_is_left_out(pool, store, ledgers, draws):
    draws.tick(at("2026-12-28 12:00"))
    for who in range(1, 6):
        cast(store, who)
    cast(store, 6, 2)                                   # no junta tres semanas
    cast(store, 7, 1, first="2026-12-29 09:00")         # su primer voto no tiene 7 días al cerrar
    cast(store, 8)                                      # expulsada
    cast(store, 9)                                      # mismo origen que la 1
    cast(store, 10)                                     # firma, pero su pago falla en la red
    cast(store, 11)                                     # firma tarde
    # Los Boosts no dan boletos: la 6 paga dos en otra semana y sigue sin boleto.
    store.ingest(CHAIN, [vote(tx("boost", 6, i), fan(6), "alpha", "2026-12-21 10:00", amount=1000 * (i + 1) ** 2, topic=TOPICS[0])
                         for i in range(3)], None)
    with pool.connection() as conn:
        conn.execute("INSERT INTO wallet_sanctions (chain, address, banned_at, ban_reason) VALUES (%s, %s, now(), 'farm')", (CHAIN, fan(8)))
        for who in (1, 9):
            conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES (%s, %s, 'rMismoOrigen')", (CHAIN, fan(who)))
        for who in (2, 3):  # el faucet fondea a todos: no une a nadie
            conn.execute("INSERT INTO wallet_funders (chain, address, funder) VALUES (%s, %s, %s)", (CHAIN, fan(who), FAUCET))
    for who in range(1, 10):
        enter(store, ledgers, who, when=f"2026-12-29 10:{who:02d}")
    enter(store, ledgers, 1, when="2026-12-30 10:00", n=1)  # una segunda firma de la misma wallet no suma
    enter(store, ledgers, 10, amount=0, result="tecUNFUNDED_PAYMENT")
    enter(store, ledgers, 11, when="2027-01-04 00:00")      # a la hora del cierre ya no entra
    enter(store, ledgers, 5, draw="weekly-2027-01-11", n=2)  # entrar a otro sorteo no cuenta en este

    assert close_week(store, ledgers, draws)["closed"] == 1
    assert entrants(pool) == {
        fan(1): (3, 1, None), fan(2): (3, 1, None), fan(3): (3, 1, None), fan(4): (3, 1, None), fan(5): (3, 1, None),
        fan(6): (2, 0, "no_ticket"), fan(7): (1, 0, "too_new"), fan(8): (3, 0, "banned"), fan(9): (3, 0, "same_person"),
    }
    seen = row(pool)
    closing = Ledgers.first_at(at("2027-01-04 00:00"))
    assert (seen["state"], seen["entries"], seen["people"], seen["tickets"]) == ("closed", 9, 5, 5)
    assert (seen["closing_ledger"], seen["lucky_ledger"]) == (closing, closing + 1000)
    tickets = sorted(f"{tx(f'entry-{WEEK}', who)}:1" for who in range(1, 6))
    assert seen["list_text"] == "\n".join([f"voteRanking/draw/v1|{WEEK}|2027-01-04T00:00:00Z|5", *tickets])
    assert seen["list_hash"] == hashlib.sha256(seen["list_text"].encode()).hexdigest()


def test_every_three_weeks_following_a_topic_is_a_ticket(pool, forum, store, ledgers, draws):
    """Palabras de Juan (27 dic 2026): "Cada tres semanas". Cuenta volver, no cuántos temas."""
    draws.tick(at("2026-12-28 12:00"))
    for who in range(1, 5):
        cast(store, who)
        enter(store, ledgers, who, when=f"2026-12-29 10:{who:02d}")
    # La 6 votó en los doce temas la misma tarde: es una semana.
    store.ingest(CHAIN, [vote(tx("vote", 6, i), fan(6), "alpha", "2026-12-20 10:00", topic=t) for i, t in enumerate(TOPICS)], None)
    # La 5 votó en un solo tema y volvió: movió su voto, escribió y dijo que sigue. Lo que
    # haga de más en la misma semana no suma, y lo de la semana del cierre tampoco.
    store.ingest(CHAIN, [vote(tx("vote", 5), fan(5), "alpha", "2026-12-02 10:00", topic=TOPICS[0]),
                         vote(tx("move", 5), fan(5), "beta", "2026-12-09 11:00", topic=TOPICS[0], move=True)], None)
    ana = session(forum, 5, at("2026-12-09 12:00"))
    follows = Follows(pool, CHAIN, 3)
    assert follows.follow(ana, TOPICS[0], at("2026-12-09 12:00"))["added"] is False
    forum.comment(ana, TOPICS[0], "Beta shines all year", now=at("2026-12-15 10:00"))
    assert follows.follow(session(forum, 5, at("2026-12-23 10:00")), TOPICS[0], at("2026-12-23 10:00"))["added"] is True
    assert follows.follow(session(forum, 5, at("2027-01-04 00:00")), TOPICS[0], at("2027-01-04 00:00"))["added"] is True
    enter(store, ledgers, 5)
    enter(store, ledgers, 6, when="2026-12-29 11:00")
    close_week(store, ledgers, draws)
    assert entrants(pool)[fan(5)] == (4, 1, None) and entrants(pool)[fan(6)] == (1, 0, "no_ticket")
    # Lo que se publica es cuántas semanas, nunca en qué tema ni de qué manera.
    shown = next(e for e in draws.detail(WEEK)["entrants"] if e["wallet"] == fan(5))
    assert set(shown) == {"wallet", "tx", "at", "weeks", "tickets", "left_out", "seal"} and shown["weeks"] == 4


def test_with_fewer_than_five_people_there_is_no_draw(pool, store, ledgers, draws):
    week_with(store, ledgers, draws, people=4)
    assert close_week(store, ledgers, draws) == {"announced": 1, "closed": 0, "void": 1, "drawn": 0, "records": 0}
    seen = row(pool)
    assert (seen["state"], seen["void_reason"], seen["people"], seen["tickets"]) == ("void", "not_enough_people", 4, 4)
    # Nada se acumula: la lista queda publicada, y el sorteo de la semana siguiente empieza en cero.
    assert seen["list_hash"] and row(pool, "weekly-2027-01-11")["state"] == "open"
    assert lucky_week(store, ledgers, draws, pool)["drawn"] == 0
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM treasures").fetchone()["n"] == 0


def test_the_list_waits_for_the_reader(pool, store, ledgers, draws):
    week_with(store, ledgers, draws)
    # La red ya pasó la hora del cierre, pero el lector todavía no lee hasta ahí.
    ledgers.at("2027-01-04 00:01")
    assert draws.tick(at("2027-01-04 00:01"))["closed"] == 0 and row(pool)["state"] == "open"
    store.ingest(CHAIN, [], ledgers.latest)
    assert draws.tick(at("2027-01-04 00:02"))["closed"] == 1


def test_same_origin_is_read_from_the_network_when_the_list_closes(pool, forum, store, ledgers, cielo):
    def account_tx(address: str) -> dict:
        funder = "rMismoOrigen" if address in (fan(1), fan(2)) else FAUCET
        return {"transactions": [{"tx_json": {"TransactionType": "Payment", "Account": funder, "Destination": address},
                                  "meta": {"AffectedNodes": [{"CreatedNode": {"LedgerEntryType": "AccountRoot"}}]}}]}

    draws = make(pool, forum, store, ledgers, fetch_account_tx=account_tx)
    week_with(store, ledgers, draws, people=6)
    close_week(store, ledgers, draws)
    seen = entrants(pool)
    # Entra la wallet que firmó primero; la otra del mismo origen queda fuera.
    assert seen[fan(1)] == (3, 1, None) and seen[fan(2)] == (3, 0, "same_person")
    assert (row(pool)["people"], row(pool)["tickets"]) == (5, 5)


# ================= El ledger de la suerte =================

def test_the_lucky_ledger_picks_the_winner_and_the_piece_is_born(pool, store, ledgers, draws):
    week_with(store, ledgers, draws, people=6)
    close_week(store, ledgers, draws)
    # Antes de que cierre el ledger de la suerte no pasa nada.
    read_to(store, ledgers, "2027-01-04 00:30")
    assert draws.tick(at("2027-01-04 00:30"))["drawn"] == 0
    assert lucky_week(store, ledgers, draws, pool)["drawn"] == 1

    seen = row(pool)
    tickets = seen["list_text"].split("\n")[1:]
    assert seen["ledger_hash"] == Ledgers.hash(seen["lucky_ledger"])
    seed = f"voteRanking/draw/v1|{WEEK}|{seen['list_hash']}|{seen['ledger_hash']}|1"
    found = hashlib.sha256(seed.encode()).hexdigest()
    assert (seen["state"], seen["attempt"], seen["piece_hash"]) == ("drawn", 1, found)
    assert seen["winning_position"] == int(found, 16) % len(tickets) and seen["winning_ticket"] == tickets[seen["winning_position"]]

    detail = draws.detail(WEEK)
    winner = detail["winner"]["wallet"]
    assert winner in {fan(n) for n in range(1, 7)} and detail["seed"] == seed and detail["list"] == tickets
    assert detail["winner"]["ticket"].split(":")[0] in {e["tx"] for e in detail["entrants"] if e["wallet"] == winner}
    assert detail["treasure"] == {"hash": found, "name": sorteo.piece_name(found), "kind": "weekly", "season": 1, "candidate": None}
    assert detail["winner"]["withdrawn"] is False
    with pool.connection() as conn:
        piece = conn.execute("SELECT * FROM treasures").fetchall()
    assert len(piece) == 1 and (piece[0]["address"], piece[0]["piece_hash"], piece[0]["kind"]) == (winner, found, "weekly")
    # Si la wallet que ganó es expulsada después, su pieza se retira.
    with pool.connection() as conn:
        conn.execute("INSERT INTO wallet_sanctions (chain, address, banned_at, ban_reason) VALUES (%s, %s, now(), 'farm')", (CHAIN, winner))
    assert draws.detail(WEEK)["winner"]["withdrawn"] is True


def test_one_weekly_treasure_per_person_each_season(pool, store, ledgers, draws):
    week_with(store, ledgers, draws)
    close_week(store, ledgers, draws)
    lucky_week(store, ledgers, draws, pool)
    first = row(pool)
    # La semana siguiente, con la misma gente: se busca un ledger que señale a quien ya ganó.
    second = "weekly-2027-01-11"
    for who in range(1, 6):
        enter(store, ledgers, who, draw=second, when=f"2027-01-05 10:{who:02d}")
    read_to(store, ledgers, "2027-01-11 00:01")
    draws.tick(at("2027-01-11 00:01"))
    waiting = row(pool, second)
    assert waiting["state"] == "closed"
    tickets = waiting["list_text"].split("\n")[1:]
    with pool.connection() as conn:
        owner = {r["tx_hash"]: r["wallet_id"] for r in conn.execute(
            "SELECT tx_hash, wallet_id FROM draw_entrants WHERE draw_id = %s", (second,)).fetchall()}
    ledger = next(h for h in (hashlib.sha256(f"busca-{i}".encode()).hexdigest().upper() for i in range(500))
                  if owner[tickets[sorteo.pick(second, waiting["list_hash"], h, 5)[0]].split(":")[0]] == first["winner_wallet_id"])
    with pool.connection() as conn:
        done = draws.draw(conn, waiting, ledger, at("2027-01-11 01:10"))
    after = row(pool, second)
    assert done["attempt"] == after["attempt"] >= 2 and after["winner_wallet_id"] != first["winner_wallet_id"]
    # La cuenta sigue siendo repetible: el mismo ledger, con el número de intento que quedó anotado.
    position, found = sorteo.pick(second, waiting["list_hash"], ledger, 5, after["attempt"])
    assert (after["winning_position"], after["piece_hash"], after["winning_ticket"]) == (position, found, tickets[position])
    for earlier in range(1, after["attempt"]):
        skipped = tickets[sorteo.pick(second, waiting["list_hash"], ledger, 5, earlier)[0]].split(":")[0]
        assert owner[skipped] == first["winner_wallet_id"]


def test_a_draw_whose_ledger_is_gone_is_voided_after_three_days(pool, store, ledgers, draws):
    week_with(store, ledgers, draws)
    close_week(store, ledgers, draws)
    lucky = row(pool)["lucky_ledger"]
    ledgers.kept_from = lucky + 1  # la red ya no guarda ese ledger
    when = at("2027-01-04 02:00")
    read_to(store, ledgers, when)
    assert draws.tick(when)["drawn"] == 0 and row(pool)["state"] == "closed"
    when = at("2027-01-07 00:02")
    read_to(store, ledgers, when)
    assert draws.tick(when)["void"] == 1
    assert (row(pool)["state"], row(pool)["void_reason"]) == ("void", "ledger_unavailable")


def test_waiting_does_not_wake_the_database(pool, store, ledgers, draws):
    week_with(store, ledgers, draws)

    class Asleep:
        def connection(self):
            raise AssertionError("la vuelta tocó la base sin que hubiera nada que hacer")

    awake, draws.pool = draws.pool, Asleep()
    try:
        asked = len(ledgers.asked)
        for minute in range(1, 30):
            assert not any(draws.tick(at("2026-12-29 12:00") + timedelta(minutes=minute)).values())
        assert len(ledgers.asked) == asked  # tampoco le pregunta a la red: nada vence todavía
    finally:
        draws.pool = awake
    # Con la lista cerrada espera su ledger de la suerte preguntándole a la red, no a la base.
    close_week(store, ledgers, draws)
    draws.pool = Asleep()
    try:
        assert not any(draws.tick(at("2027-01-04 00:10")).values())
    finally:
        draws.pool = awake


# ================= El cierre de temporada y su acta =================

def season_close(pool, forum, store, ledgers, signer=None) -> Draws:
    """Seis fans con tres semanas (temas 1 a 3) y uno que además votó en el 11 entran a la Season Crown y a
    las piezas de los temas 1 y 11. En el tema 11 solo votó uno: ahí no hay sorteo."""
    draws = make(pool, forum, store, ledgers, signer=signer)
    draws.tick(at("2027-02-15 00:00:01"))
    for who in range(1, 7):
        cast(store, who)
    cast(store, 7, topics=[TOPICS[0], TOPICS[1], TOPICS[10]])
    for who in range(1, 8):
        enter(store, ledgers, who, draw="crown-2027-03-01", when=f"2027-02-20 10:{who:02d}")
        enter(store, ledgers, who, draw="topic-2027-03-01-sky-01", when=f"2027-02-20 11:{who:02d}")
        enter(store, ledgers, who, draw="topic-2027-03-01-sky-11", when=f"2027-02-20 12:{who:02d}")
    read_to(store, ledgers, "2027-03-01 00:01")
    draws.tick(at("2027-03-01 00:01"))
    return draws


def test_topic_treasures_are_one_ticket_each_and_the_crown_takes_them_all(pool, forum, store, ledgers, cielo):
    # Las seis semanas de la wallet 7 son dos boletos en la Season Crown.
    draws = make(pool, forum, store, ledgers)
    draws.tick(at("2027-02-15 00:00:01"))
    for who in range(1, 7):
        cast(store, who)
    cast(store, 7, 6, topics=[*TOPICS[:5], TOPICS[10]])
    for who in range(1, 8):
        enter(store, ledgers, who, draw="crown-2027-03-01", when=f"2027-02-20 10:{who:02d}")
        enter(store, ledgers, who, draw="topic-2027-03-01-sky-01", when=f"2027-02-20 11:{who:02d}")
        enter(store, ledgers, who, draw="topic-2027-03-01-sky-11", when=f"2027-02-20 12:{who:02d}")
    read_to(store, ledgers, "2027-03-01 00:01")
    done = draws.tick(at("2027-03-01 00:01"))
    # Sin sorteo: once piezas de tema y el semanal del 22 de febrero, al que nadie entró.
    assert (done["closed"], done["void"]) == (2, 12)
    crown, topic = entrants(pool, "crown-2027-03-01"), entrants(pool, "topic-2027-03-01-sky-01")
    assert crown[fan(1)] == (3, 1, None) and crown[fan(7)] == (6, 2, None)
    assert row(pool, "crown-2027-03-01")["tickets"] == 8
    # En la pieza de un tema, un boleto por persona, tenga los que tenga.
    assert topic[fan(7)] == (6, 1, None) and row(pool, "topic-2027-03-01-sky-01")["tickets"] == 7
    # La pieza de un tema es para quien votó en ese tema.
    eleven = entrants(pool, "topic-2027-03-01-sky-11")
    assert eleven[fan(1)] == (3, 0, "not_in_topic") and eleven[fan(7)] == (6, 1, None)
    assert row(pool, "topic-2027-03-01-sky-11")["void_reason"] == "not_enough_people"
    assert row(pool, "topic-2027-03-01-sky-05")["void_reason"] == "not_enough_people"  # nadie entró


def lucky_close(store, ledgers, draws) -> dict:
    when = at("2027-03-01 00:01") + timedelta(seconds=4 * 1000 + 60)
    read_to(store, ledgers, when)
    return draws.tick(when)


def test_the_topic_piece_carries_the_candidate_unless_the_winner_hides_votes(pool, forum, store, ledgers, cielo):
    draws = season_close(pool, forum, store, ledgers)
    assert lucky_close(store, ledgers, draws)["drawn"] == 2
    topic = draws.detail("topic-2027-03-01-sky-01")
    assert topic["treasure"]["candidate"] == {"slug": "alpha", "name": "Alpha"} and topic["topic"]["slug"] == "sky-01"
    winner = topic["winner"]["wallet"]
    with pool.connection() as conn:
        token = forum._open_session(conn, winner, "wallet", at("2027-03-02 10:00"))["token"]
    member = forum.session(token, at("2027-03-02 10:00"))
    forum.set_votes_hidden(member, True)
    # En público, la pieza enseña el tema y no al candidato. La wallet que ganó sí se dice: entró con ese aviso.
    hidden = draws.detail("topic-2027-03-01-sky-01")
    assert hidden["treasure"]["candidate"] is None and hidden["winner"]["wallet"] == winner
    assert "alpha" not in json.dumps(draws.overview()["recent"])
    # Su dueño sí ve su pieza completa.
    own = draws.mine(forum.session(token, at("2027-03-02 10:00")), at("2027-03-02 10:00"))
    mine = {t["id"]: t["treasure"] for t in own["treasures"]}
    assert mine["topic-2027-03-01-sky-01"]["candidate"] == {"slug": "alpha", "name": "Alpha"} and own["votes_hidden"] is True


def test_the_record_of_a_season_close_is_signed_once(pool, forum, store, ledgers, cielo):
    signer = FakeSigner(ledgers)
    draws = season_close(pool, forum, store, ledgers, signer)
    lucky_close(store, ledgers, draws)
    with pool.connection() as conn:
        record = conn.execute("SELECT * FROM draw_records").fetchall()
        closed = conn.execute("SELECT * FROM draws WHERE closes_at = %s", (SEASON_END,)).fetchall()
    assert len(record) == 1 and record[0]["closes_at"] == SEASON_END
    text = record[0]["text"].split("\n")
    assert text[0] == "voteRanking/record/v1|season-close|2027-03-01T00:00:00Z|13" and len(text) == 14
    crown = next(d for d in closed if d["kind"] == "crown")
    assert f"crown-2027-03-01|drawn|7|{crown['list_hash']}|{crown['lucky_ledger']}|{crown['ledger_hash']}|{crown['winning_ticket']}" in text
    assert "topic-2027-03-01-sky-05|void|0|" + hashlib.sha256(
        b"voteRanking/draw/v1|topic-2027-03-01-sky-05|2027-03-01T00:00:00Z|0").hexdigest() + "|" + str(crown["lucky_ledger"]) + "|-|-" in text
    assert record[0]["hash"] == hashlib.sha256(record[0]["text"].encode()).hexdigest()
    # La nota cabe en una transacción y dice lo que hace falta para comprobar el acta.
    memo = record[0]["memo"]
    assert memos_size([{"Memo": {"MemoType": to_hex(sorteo.MEMO_TYPE_RECORD), "MemoData": memo.encode().hex()}}]) <= MEMOS_LIMIT
    for said in ("SEASON 1 RECORD", "Season close: 2027-03-01T00:00:00Z", "Draws: 13  Drawn: 2  No draw: 11",
                 f"Record SHA-256: {record[0]['hash']}", f"Season Crown winning ticket: {crown['winning_ticket']}",
                 "Prizes have no cash value. voteRanking charges nothing."):
        assert said in memo
    # Se firmó y se mandó una vez; mientras la red no la valida, no cuenta como escrita.
    assert len(signer.prepared) == 1 and signer.sent == ["BLOB1"] and record[0]["tx_hash"] == signer.prepared[0]["tx_hash"]
    assert record[0]["account"] == signer.address and record[0]["tx"]["blob"] == "BLOB1" and record[0]["validated_at"] is None
    # Lo que se firma: los datos, completos y primero, y debajo la imagen que celebra el cierre.
    [signed] = signer.prepared[0]["tx_json"]["Memos"]
    assert signed["type"] == "voteRanking/record/v1" and signed["text"].startswith(memo + "\n")
    assert "SEASON 1 IS CLOSED" in signed["text"] and "'========================'" in signed["text"]
    assert memos_size([{"Memo": {"MemoType": to_hex(sorteo.MEMO_TYPE_RECORD), "MemoData": signed["text"].encode().hex()}}]) <= MEMOS_LIMIT
    with pool.connection() as conn:
        assert conn.execute("SELECT note FROM draw_records").fetchone()["note"] == signed["text"]
    assert draws.overview()["records"][0]["tx"] is None and draws.overview()["records"][0]["note"] == signed["text"]
    # Mientras sigue en camino no se firma otra. Si el servidor se reinicia, manda la misma firma.
    when = at("2027-03-01 01:10")
    read_to(store, ledgers, when)
    draws.tick(when)
    assert len(signer.prepared) == 1 and signer.sent == ["BLOB1"]
    draws = make(pool, forum, store, ledgers, signer=signer)
    draws.tick(when)
    assert len(signer.prepared) == 1 and signer.sent == ["BLOB1", "BLOB1"]
    signer.validate(record[0]["tx_hash"])
    assert draws.tick(when + timedelta(seconds=30))["records"] == 1
    shown = draws.overview()["records"][0]
    assert shown["tx"] == record[0]["tx_hash"] and shown["account"] == signer.address and shown["text"] == record[0]["text"]
    assert draws.detail("crown-2027-03-01")["record"]["tx"] == record[0]["tx_hash"] and draws.detail(WEEK) is None
    # El acta no pasa por la cuenta del proyecto: su copia completa se guarda al confirmarla,
    # junto a la de las demás transacciones nuestras (tercera regla de uso del ledger).
    with pool.connection() as conn:
        copy = conn.execute("SELECT * FROM chain_transactions WHERE tx_hash = %s", (record[0]["tx_hash"],)).fetchone()
    assert copy["note"] == "voteRanking/record/v1" and copy["tx_index"] == 4 and copy["close_time"] == at("2027-03-01 01:10:30")
    assert copy["entry"]["tx_json"]["Memos"][0]["text"] == signed["text"] and copy["entry"]["meta"]["TransactionResult"] == "tesSUCCESS"
    # Ya validada, no se vuelve a firmar ni a mandar.
    draws.tick(when + timedelta(hours=1))
    assert len(signer.prepared) == 1 and len(signer.sent) == 2


def test_a_record_that_never_got_in_is_signed_again_and_then_left_for_a_person(pool, forum, store, ledgers, cielo):
    signer = FakeSigner(ledgers)
    draws = season_close(pool, forum, store, ledgers, signer)
    lucky_close(store, ledgers, draws)
    when = at("2027-03-01 01:10")
    for attempt in range(2, 9):
        when += timedelta(minutes=5)  # ya pasó su último ledger, con margen
        read_to(store, ledgers, when)
        draws.tick(when)
    with pool.connection() as conn:
        record = conn.execute("SELECT attempts, validated_at FROM draw_records").fetchone()
    assert (record["attempts"], record["validated_at"]) == (sorteo.RECORD_ATTEMPTS, None)
    assert len(signer.prepared) == sorteo.RECORD_ATTEMPTS


def test_without_the_records_wallet_the_record_is_kept_unsigned(pool, forum, store, ledgers, cielo):
    draws = season_close(pool, forum, store, ledgers)
    lucky_close(store, ledgers, draws)
    with pool.connection() as conn:
        record = conn.execute("SELECT * FROM draw_records").fetchone()
    assert record["text"] and record["tx_hash"] is None and record["attempts"] == 0
    assert draws.config()["record_account"] is None and draws.overview()["records"][0]["tx"] is None
    # Sin firmar todavía, el sitio enseña la nota como quedaría, con su imagen.
    assert draws.overview()["records"][0]["note"] == sorteo.record_note(record["memo"], record["hash"], 1)
    # Cuando la wallet exista, el acta que quedó guardada se firma.
    signer = FakeSigner(ledgers)
    later = make(pool, forum, store, ledgers, signer=signer)
    later.tick(at("2027-03-02 10:00"))
    assert len(signer.prepared) == 1 and signer.prepared[0]["tx_json"]["Memos"][0]["text"].startswith(record["memo"] + "\n")


def test_the_record_carries_its_data_first_and_a_picture_in_what_is_left():
    data = "\n".join(["voteRanking  *  SEASON 3 RECORD", "Record SHA-256: " + "ab" * 32, "x" * 400])
    seed = "cd" * 32

    def size(text: str) -> int:
        return memos_size([sorteo.note_memo(sorteo.MEMO_TYPE_RECORD, text)])

    note = sorteo.record_note(data, seed, 3)
    art = note[len(data) + 1:]
    # Los datos van enteros y primero. La imagen llena casi todo lo que sobra, sin pasarse.
    assert note.startswith(data + "\n") and MEMOS_LIMIT - 22 <= size(note) <= MEMOS_LIMIT
    assert "SEASON 3 IS CLOSED" in art and "|________________________|" in art and "Thank you, fans." in art
    # Solo letras ASCII, de 38 de ancho como mucho y sin espacios de sobra al final.
    assert all(" " <= ch <= "~" or ch == "\n" for ch in note)
    assert all(len(line) <= sorteo.WIDTH and line == line.rstrip() for line in art.split("\n"))
    # Sale de la huella del acta: la misma acta, la misma imagen; otra acta, otro confeti.
    assert sorteo.record_note(data, seed, 3) == note and sorteo.record_note(data, "ef" * 32, 3) != note
    parts = sorteo.note_parts(data, note)
    assert parts["data"] == len(data) and parts["art"] == len(art) + 1 and parts["total"] == size(note) and parts["limit"] == 1024
    # Si no cabe todo, se achica la imagen y nunca el dato.
    sizes = []
    for more in (0, 150, 300, 400, 440, 480):
        longer = data + "z" * more
        smaller = sorteo.record_note(longer, seed, 3)
        assert smaller.startswith(longer) and size(smaller) <= MEMOS_LIMIT
        sizes.append(len(smaller) - len(longer))
    assert sizes == sorted(sizes, reverse=True) and sizes[0] > 250 and sizes[-1] == 0
    # Lo que sobra se llena con confeti: con cualquier largo de datos, la nota queda a un renglón corto del tope.
    for more in range(0, 430, 7):
        full = sorteo.record_note(data + "z" * more, seed, 3)
        assert MEMOS_LIMIT - 22 <= size(full) <= MEMOS_LIMIT, more
        assert all(len(line) <= sorteo.WIDTH and line == line.rstrip() and line.strip() for line in full[len(data) + more + 1:].split("\n")), more
    # Con datos que por sí solos no caben, la nota son los datos: firmarla falla y el acta espera a una persona.
    assert sorteo.record_note("y" * 1100, seed, 3) == "y" * 1100
    # Cada imagen posible es más chica que la anterior, y la última es no llevar imagen.
    every = list(sorteo.celebrations(None, seed))
    assert [len(a) for a in every] == sorted((len(a) for a in every), reverse=True) and every[-1] == ""
    assert "THE SEASON IS CLOSED" in every[0]


# ================= La entrada que arma el sitio =================

@pytest.fixture
def x():
    return FakeXaman()


@pytest.fixture
def requests(forum, x, draws):
    asks = WalletRequests(forum, x, secret="el-secreto")
    asks.draws = draws
    return asks


def session(forum, who: int, when: datetime, method: str = "wallet") -> dict:
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, fan(who), method, when)["token"]
    return forum.session(token, when)


def test_the_site_builds_the_entry_and_the_fan_only_signs(pool, forum, store, ledgers, draws, requests, x):
    now = at("2026-12-29 12:00")
    draws.tick(at("2026-12-28 12:00"))
    cast(store, 1)
    ana = session(forum, 1, now)
    asked = requests.create(ana, "draw", draw=WEEK, lang="es", now=now)
    body = x.made[asked["uuid"]]["body"]
    sent = body["txjson"]
    assert {k: sent[k] for k in ("TransactionType", "Account", "Destination", "Amount", "LastLedgerSequence")} == {
        "TransactionType": "Payment", "Account": fan(1), "Destination": PROJECT, "Amount": "1", "LastLedgerSequence": 100}
    assert memos_size(sent["Memos"]) <= MEMOS_LIMIT
    assert parse_draw_memo(sent["Memos"]) == (WEEK, site_seal(WEEK, 1))
    ticket = bytes.fromhex(sent["Memos"][0]["Memo"]["MemoData"]).decode("ascii")
    assert "Week of Jan 4, 2027" in ticket and "Tickets: 1   My weeks: 3" in ticket
    # El lector la reconoce cuando llega a la red.
    read = parse_draw_entry({"hash": "E" * 64, "ledger_index": 5, "validated": True, "close_time_iso": "2026-12-29T12:00:10Z",
                             "tx_json": {**sent, "date": 1}, "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": "1"}},
                            PROJECT, CHAIN)
    assert (read.wallet, read.draw, read.seal) == (fan(1), WEEK, draws.seal(WEEK, fan(1)))
    said = body["custom_meta"]["instruction"]
    assert said == firma.draw_entry("weekly", lang="es", tickets=1, drops=1, day="2027-01-04", season=1) and len(said) <= 280
    assert body["options"]["force_network"] == "TESTNET"


def test_who_cannot_ask_for_an_entry(pool, forum, store, ledgers, draws, requests, x):
    now = at("2026-12-29 12:00")
    draws.tick(at("2026-12-28 12:00"))
    cast(store, 1)
    cast(store, 2, 2)
    cast(store, 3, 1, first="2026-12-29 09:00")
    ana = session(forum, 1, now)
    assert fails(requests.create, None, "draw", draw=WEEK, now=now) == "login_required"
    assert fails(requests.create, session(forum, 2, now), "draw", draw=WEEK, now=now) == "draw_no_ticket"
    assert fails(requests.create, session(forum, 3, now), "draw", draw=WEEK, now=now) == "draw_too_new"
    assert fails(requests.create, session(forum, 4, now), "draw", draw=WEEK, now=now) == "draw_no_ticket"  # nunca votó
    assert fails(requests.create, ana, "draw", draw="weekly-2027-02-01", now=now) == "no_draw"
    assert fails(requests.create, ana, "draw", draw="../x", now=now) == "no_draw"
    assert fails(requests.create, ana, "draw", draw=WEEK, now=at("2027-01-04 00:00")) == "draw_closed"
    # Menores de 18: no desde el sitio (regla prudente, por decidir).
    with pool.connection() as conn:
        conn.execute("UPDATE forum_members SET age_range = 'teen' WHERE address = %s", (fan(1),))
    assert fails(requests.create, session(forum, 1, now), "draw", draw=WEEK, now=now) == "draw_adults_only"
    with pool.connection() as conn:
        conn.execute("UPDATE forum_members SET age_range = 'adult' WHERE address = %s", (fan(1),))
    # Quien ya entró no firma dos veces.
    enter(store, ledgers, 1)
    assert fails(requests.create, session(forum, 1, now), "draw", draw=WEEK, now=now) == "draw_entered"
    assert x.made == {}
    # Sin el sorteo en el servidor, no se pide nada.
    requests.draws = None
    assert fails(requests.create, ana, "draw", draw=WEEK, now=now) == "draws_off"


def test_what_each_fan_sees(pool, forum, store, ledgers, draws):
    now = at("2026-12-29 12:00")
    draws.tick(at("2026-12-28 12:00"))
    cast(store, 1, 4)
    ana = session(forum, 1, now)
    seen = draws.mine(ana, now)
    assert (seen["weeks"], seen["tickets"], seen["weeks_per_ticket"], seen["banned"], seen["treasures"]) == (4, 1, 3, False, [])
    assert [(d["id"], d["mine"]) for d in seen["draws"]] == [
        (WEEK, {"entered": False, "tx": None, "tickets": 1, "can_enter": True, "why_not": None})]
    found = enter(store, ledgers, 1)
    again = draws.mine(ana, now)["draws"][0]
    assert again["mine"] == {"entered": True, "tx": found, "tickets": 1, "can_enter": False, "why_not": None} and again["entries"] == 1
    # Quien todavía no vota ve por qué no puede entrar, sin error.
    new = draws.mine(session(forum, 5, now), now)
    assert (new["weeks"], new["tickets"]) == (0, 0) and new["draws"][0]["mine"]["why_not"] == "no_ticket"
    assert fails(draws.mine, None) == "login_required"


def test_only_entries_born_on_the_site_count(pool, forum, store, ledgers, draws):
    draws.tick(at("2026-12-28 12:00"))
    for who in range(1, 9):
        cast(store, who)
    for who in range(1, 6):
        enter(store, ledgers, who, when=f"2026-12-29 10:{who:02d}")
    assert all(draws.seal(WEEK, fan(who)) == site_seal(WEEK, who) for who in range(1, 9))
    enter(store, ledgers, 6, when="2026-12-29 10:06", seal="")                    # mandada directo a la red
    enter(store, ledgers, 7, when="2026-12-29 10:07", seal=site_seal(WEEK, 1))    # con el sello de otra wallet
    # Primero un pago directo y después la entrada del sitio: cuenta la del sitio.
    enter(store, ledgers, 8, when="2026-12-29 10:08", seal="")
    sealed = enter(store, ledgers, 8, when="2026-12-29 10:09", n=1)
    close_week(store, ledgers, draws)
    seen = entrants(pool)
    # El pago directo no participa. No se borra ni se sanciona: sale en la lista de quienes firmaron, marcado.
    assert seen[fan(6)] == (3, 0, "not_from_site") and seen[fan(7)] == (3, 0, "not_from_site")
    assert seen[fan(8)] == (3, 1, None) and f"{sealed}:1" in row(pool)["list_text"]
    assert (row(pool)["tickets"], row(pool)["people"], row(pool)["entries"]) == (6, 6, 8)
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM chain_draw_entries").fetchone()["n"] == 9
        assert conn.execute("SELECT count(*) AS n FROM wallet_sanctions").fetchone()["n"] == 0
    # Al cerrar se publica la llave de los sellos, y es la que se anunció con su huella.
    detail = draws.detail(WEEK)
    assert detail["seal_key"] == draws.draw_key(WEEK) and hashlib.sha256(detail["seal_key"].encode()).hexdigest() == detail["seal_commit"]
    # Con ella, cualquiera rehace desde el ledger qué entradas valieron.
    for entrant in detail["entrants"]:
        expected = hmac.new(bytes.fromhex(detail["seal_key"]), entrant["wallet"].encode(), hashlib.sha256).hexdigest()[:16]
        assert (entrant["seal"] == expected) == (entrant["left_out"] != "not_from_site"), entrant
    assert sorteo.seal_of(detail["seal_key"], fan(8)) == site_seal(WEEK, 8)


def test_with_the_rule_off_a_direct_payment_counts_too(pool, forum, store, ledgers, cielo):
    draws = make(pool, forum, store, ledgers, rules=DrawRules(site_entries_only=False))
    draws.tick(at("2026-12-28 12:00"))
    assert row(pool)["site_entries_only"] is False
    for who in range(1, 6):
        cast(store, who)
        enter(store, ledgers, who, when=f"2026-12-29 10:{who:02d}", seal="")
    close_week(store, ledgers, draws)
    assert all(seen == (3, 1, None) for seen in entrants(pool).values()) and row(pool)["tickets"] == 5
    assert DrawRules().site_entries_only is True  # lo que eligió Juan


# ================= La API =================

@pytest.fixture
def site(pool, forum, store, ledgers, draws, x):
    asks = WalletRequests(forum, x, secret="el-secreto")
    client = TestClient(create_app(store, forum=forum, wallet_requests=asks, draws=draws))
    client.forum = forum
    return client


def bearer(forum, who: int) -> dict:
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, fan(who), "wallet", datetime.now(timezone.utc))["token"]
    return {"Authorization": f"Bearer {token}"}


def test_the_public_routes(pool, store, ledgers, draws, site):
    week_with(store, ledgers, draws, people=6)
    seen = site.get("/draws").json()
    assert seen["enabled"] is True and seen["project_account"] == PROJECT and seen["memo_type"] == "voteRanking/draw/v1"
    assert seen["rules"]["weeks_per_ticket"] == 3 and seen["record_account"] is None
    assert [(d["id"], d["entries"], d["state"]) for d in seen["open"]] == [(WEEK, 6, "open")]
    one = site.get(f"/draws/{WEEK}").json()
    assert [e["wallet"] for e in one["entrants"]] == [fan(n) for n in range(1, 7)] and one["list"] == []
    assert site.get("/draws/weekly-1999-01-04").status_code == 404
    assert site.get("/draws/..%2Fx").status_code == 404
    close_week(store, ledgers, draws)
    lucky_week(store, ledgers, draws, pool)
    site.app.state.read_cache.clear()
    after = site.get("/draws").json()
    assert [d["id"] for d in after["recent"]] == [WEEK] and after["recent"][0]["winner"]["wallet"].startswith("rFan")
    done = site.get(f"/draws/{WEEK}").json()
    assert len(done["list"]) == 6 and done["seed"].startswith(f"voteRanking/draw/v1|{WEEK}|")
    # Lo de cada quien pide sesión.
    assert site.get("/jury-room/account/draws").status_code == 401


def test_the_fan_routes(pool, store, ledgers, draws, site, x):
    draws.tick(at("2026-12-28 12:00"))
    draws.clock = lambda: at("2026-12-29 12:00")  # las rutas miran el reloj del servidor
    cast(store, 1)
    ana = bearer(site.forum, 1)
    assert site.get("/jury-room/me", headers=ana).json()["draws"] is True
    mine = site.get("/jury-room/account/draws", headers=ana).json()
    assert (mine["weeks"], mine["tickets"], mine["draws"][0]["mine"]["can_enter"]) == (3, 1, True)
    asked = site.post("/jury-room/wallet-requests", headers=ana, json={"kind": "draw", "draw": WEEK, "lang": "en"})
    assert asked.status_code == 200 and parse_draw_memo(x.made[asked.json()["uuid"]]["body"]["txjson"]["Memos"])[0] == WEEK
    refused = site.post("/jury-room/wallet-requests", headers=ana, json={"kind": "draw", "draw": "weekly-1999-01-04"})
    assert refused.status_code == 404 and refused.json()["error"] == "no_draw"
    assert site.post("/jury-room/wallet-requests", headers=ana, json={"kind": "draw", "draw": "x" * 97}).status_code == 422


def test_switched_off_the_server_says_so_and_asks_nothing(pool, forum, store, cielo, x):
    asks = WalletRequests(forum, x, secret="el-secreto")
    client = TestClient(create_app(store, forum=forum, wallet_requests=asks))
    seen = client.get("/draws").json()
    # Ni las reglas: apagado no se enseña nada del sorteo.
    assert seen == {"enabled": False, "open": [], "waiting": [], "recent": [], "records": []}
    assert client.get(f"/draws/{WEEK}").status_code == 404
    ana = bearer(forum, 1)
    assert client.get("/jury-room/me", headers=ana).json()["draws"] is False
    assert client.get("/jury-room/account/draws", headers=ana).status_code == 404
    asked = client.post("/jury-room/wallet-requests", headers=ana, json={"kind": "draw", "draw": WEEK})
    assert asked.status_code == 404 and asked.json()["error"] == "draws_off" and x.made == {}
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM draws").fetchone()["n"] == 0


# ================= El lector, de punta a punta =================

def test_the_reader_reads_entries_only_when_the_draw_is_on(pool, store, cielo):
    from voteranking_indexer.chains.xrpl import XrplAdapter
    from voteranking_indexer.ingest import RestartWatch, sync_once

    from test_reinicio import FakeNode

    def paid(found: str, wallet: str, memos: list, ledger: int) -> dict:
        return {"hash": found, "ledger_index": ledger, "validated": True, "close_time_iso": "2026-12-29T10:00:00Z",
                "tx_json": {"TransactionType": "Payment", "Account": wallet, "Destination": PROJECT, "DeliverMax": "1", "Memos": memos},
                "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": "1", "TransactionIndex": 0}}

    node = FakeNode(1000, [paid("E1", fan(1), [build_draw_memo(WEEK)], 100),
                           paid("V1", fan(1), [build_memo(VoteMemo("sky-01", "alpha"))], 200),
                           paid("E2", fan(2), [build_draw_memo(WEEK, "0123456789abcdef")], 300)])
    adapter = XrplAdapter(CHAIN, "https://falso.invalid", PROJECT)
    adapter.client = node

    def kept() -> list[tuple]:
        with pool.connection() as conn:
            return [(r["tx_hash"], r["address"], r["draw"], r["seal"], r["block"]) for r in conn.execute(
                "SELECT e.tx_hash, w.address, e.draw, e.seal, e.block FROM chain_draw_entries e JOIN wallets w ON w.id = e.wallet_id "
                "ORDER BY e.block").fetchall()]

    def copied(found: str) -> dict | None:
        with pool.connection() as conn:
            return conn.execute("SELECT note, entry FROM chain_transactions WHERE tx_hash = %s", (found,)).fetchone()

    # Apagado: el voto cuenta como siempre y ninguna entrada entra a un sorteo. Su transacción
    # sí queda copiada entera, como la de cualquier nota nuestra (migración 0040).
    assert sync_once(adapter, store, RestartWatch()) == 1 and kept() == []
    assert adapter.take_draw_entries() == []
    assert copied("E1")["note"] == MEMO_TYPE_DRAW
    # Encendido: se guardan como entradas, y no cuentan como votos.
    store.forget_chain(CHAIN)
    adapter.read_draws = True
    assert sync_once(adapter, store, RestartWatch()) == 1
    assert kept() == [("E1", fan(1), WEEK, "", 100), ("E2", fan(2), WEEK, "0123456789abcdef", 300)]
    whole = copied("E2")["entry"]
    assert whole["tx_json"]["Memos"] == [build_draw_memo(WEEK, "0123456789abcdef")] and whole["meta"]["TransactionResult"] == "tesSUCCESS"
    assert store.last_block(CHAIN) == 1000
    # Leer otra vez lo mismo no duplica nada.
    node.validated = 1100
    assert sync_once(adapter, store, RestartWatch()) == 0 and len(kept()) == 2


@pytest.mark.real_accounts
def test_votes_waiting_for_an_account_earn_no_tickets(pool, store, ledgers, draws, forum):
    """El sorteo cuenta los mismos votos que el ranking: los de una wallet sin cuenta esperan
    (migración 0060) y valen desde que la abre, así que juntos son una sola semana."""
    forum.on_account_opened = store.open_account
    cast(store, 1)

    def weeks() -> int:
        with pool.connection() as conn:
            wallet = conn.execute("SELECT id FROM wallets WHERE address = %s", (fan(1),)).fetchone()["id"]
            return draws._standing(conn, [wallet], datetime.now(timezone.utc) + timedelta(days=1))[wallet]["weeks"]

    assert weeks() == 0
    forum.open_signed(forum.new_sign_in_nonce()["nonce"], fan(1), "huella")
    assert weeks() == 1
