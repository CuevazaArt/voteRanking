"""La liga de agentes (league.py, league_count.py, league_signals.py, migración 0100;
docs/LIGA_DE_AGENTES.md).

Lo que tiene que cumplirse siempre: el conteo de los fans sale idéntico con liga y sin
ella, también al reconstruir; antes del voto 25 nadie más que su dueño lee por quién votó
un agente; y todo lo de la liga se puede volver a calcular desde la copia de la red.
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from xrpl.models.transactions import AccountSet, Memo
from xrpl.transaction import sign
from xrpl.wallet import Wallet

from voteranking_indexer import league as league_module, league_count
from voteranking_indexer.api import create_app
from voteranking_indexer.chains.xrpl import copy_entry, parse_entry
from voteranking_indexer.forum import Forum, ForumError
from voteranking_indexer.league import MEMO_TYPE_JOIN, League
from voteranking_indexer.memo import build_league_memo, build_memo, parse_league_memo, parse_memos, to_hex, VoteMemo
from voteranking_indexer.sanciones import Sanctions

from conftest import load, vote
from test_foro import ADMIN, PROJECT, at, enter
from test_rebuild import derived
from test_sanciones import FakeAccountTx

XRPL = "xrpl-testnet"
NOW = at("2026-12-20 12:00")
CLOSE = at("2027-03-01 00:00")
FAUCET = "rFaucetDeLaTestnetXXXXXXXXXXX"


def b58(n: int) -> str:
    return "ABCDEFGHJKLMNPQRSTUVWXYZ"[n // 24] + "ABCDEFGHJKLMNPQRSTUVWXYZ"[n % 24]


def owner(n: int) -> str:
    return f"rDuenoDeAgente{b58(n)}XXXXXXXXXXX"


@pytest.fixture
def temas(pool):
    seasons = [{"number": 1, "starts_at": "2026-12-01T00:00:00Z", "ends_at": "2027-03-01T00:00:00Z"},
               {"number": 2, "starts_at": "2027-03-01T00:00:00Z", "ends_at": "2027-06-01T00:00:00Z"}]
    with pool.connection() as conn:
        load(conn, {
            "nodes": [{"kind": "galaxy", "slug": "food"}] + [
                {"kind": "candidate", "slug": s, "name": s.title()} for s in ("coffee", "tea", "mate", "flan", "churros")],
            "topics": [
                {"galaxy": "food", "slug": "hot-drink", "title": "Best hot drink?", "status": "consolidated",
                 "joined_at": "2026-11-01T00:00:00Z", "seasons": seasons, "candidates": ["coffee", "tea", "mate"]},
                {"galaxy": "food", "slug": "dessert", "title": "Best dessert?", "status": "consolidated",
                 "joined_at": "2026-11-01T00:00:00Z", "seasons": seasons, "candidates": ["flan", "churros"]}],
        })


@pytest.fixture
def forum(pool):
    return Forum(pool, admin_wallets=(ADMIN,), project_account=PROJECT, common_funders=(FAUCET,))


@pytest.fixture
def league(pool, forum, store, temas):
    return League(pool, forum, enabled=True, recount=store.recount_league, move_cooldown_seconds=7 * 86400)


@pytest.fixture
def admin(forum, league):
    who = enter(forum, ADMIN, NOW)
    league.open(who, NOW)
    return who


def signed(wallet: Wallet, message: str, memo_type: str = MEMO_TYPE_JOIN) -> str:
    memo = Memo(memo_type=to_hex(memo_type), memo_data=message.encode().hex().upper())
    return sign(AccountSet(account=wallet.address, fee="0", sequence=0, memos=[memo]), wallet).blob()


class Player:
    """Un dueño con su agente registrado de verdad: invitación, firma y wallet propia."""

    count = 0

    def __init__(self, league, admin, n: int, when=NOW, **text) -> None:
        self.wallet = Wallet.create()
        self.owner = enter(league.forum, owner(n), when)
        code = league.invite(admin, 1, when)["codes"][0]
        ask = league.challenge(self.owner, self.wallet.address, when)
        self.mine = league.join(self.owner, code=code, nonce=ask["nonce"], signed_blob=signed(self.wallet, ask["message"]),
                                name=text.pop("name", f"Robot {b58(n)}"), now=when, **text)
        self.id = self.mine["agent"]["id"]

    def votes(self, candidate: str, when, topic: str = "hot-drink", by: str | None = "a", drops: int = 1, result="tesSUCCESS") -> dict:
        """El pago como lo contesta la red."""
        Player.count += 1
        moment = when if isinstance(when, datetime) else at(when)
        return {"hash": f"{Player.count:064X}", "ledger_index": int(moment.timestamp()) // 4, "validated": True,
                "close_time_iso": moment.isoformat().replace("+00:00", "Z"),
                "tx_json": {"TransactionType": "Payment", "Account": self.wallet.address, "Destination": PROJECT,
                            "DeliverMax": str(drops), "Memos": [build_league_memo(topic, candidate, by)]},
                "meta": {"TransactionResult": result, "TransactionIndex": Player.count,
                         **({"delivered_amount": str(drops)} if result == "tesSUCCESS" else {})}}


def read(store, *entries, until=None, fans=()):
    """El lector lee estas transacciones como lo hace de verdad: votos de fan y copias."""
    votes = [v for v in (parse_entry(e, PROJECT, XRPL) for e in entries) if v is not None]
    copies = [c for c in (copy_entry(e, PROJECT, XRPL) for e in entries) if c is not None]
    store.ingest(XRPL, [*votes, *fans], None, read_at=until or at("2026-12-28 00:00"), copies=copies)


def crowd(league, admin, n: int, start: int = 0) -> list[Player]:
    return [Player(league, admin, start + i) for i in range(n)]


def fails(run, *args, **kwargs) -> str:
    with pytest.raises(ForumError) as exc:
        run(*args, **kwargs)
    return exc.value.code


def small(pool, needed: int) -> None:
    """Una edición que valida con menos votos, para no registrar a 25 en cada prueba."""
    with pool.connection() as conn:
        conn.execute("UPDATE league_editions SET votes_to_validate = %s", (needed,))


# ================= La nota =================

def test_the_league_note_is_never_a_fan_vote():
    note = build_league_memo("hot-drink", "tea", "o")
    assert parse_league_memo([note]) == ("hot-drink", "tea", "owner")
    assert parse_league_memo([build_league_memo("hot-drink", "tea")]) == ("hot-drink", "tea", None)
    assert parse_memos([note]) is None
    assert parse_league_memo([build_memo(VoteMemo("hot-drink", "tea"))]) is None
    strange = json.dumps({"t": "hot-drink", "c": "tea", "by": "x"})
    assert parse_league_memo([{"Memo": {"MemoType": to_hex("voteRanking/league/v1"), "MemoData": to_hex(strange)}}]) is None


# ================= El conteo de los fans no se entera =================

def test_the_fans_count_is_identical_with_and_without_the_league(store, league, admin, pool):
    fans = [vote(f"F{i}", f"fan{i}", c, f"2026-12-21 1{i}:00", topic="hot-drink") for i, c in enumerate(("tea", "tea", "mate"))]
    read(store, fans=fans)
    before, public = derived(pool), store.ranking("hot-drink")
    with pool.connection() as conn:
        wallets = conn.execute("SELECT * FROM wallets ORDER BY id").fetchall()
    small(pool, 2)
    players = crowd(league, admin, 3)
    read(store, *(p.votes("coffee", f"2026-12-22 1{i}:00", drops=50_000) for i, p in enumerate(players)))
    assert league.topic("hot-drink", NOW)["table"][0]["votes"] == 3
    assert derived(pool) == before and store.ranking("hot-drink") == public
    counted = store.rebuild()
    assert counted["votes"] == 3 and derived(pool) == before
    with pool.connection() as conn:
        assert conn.execute("SELECT * FROM wallets ORDER BY id").fetchall() == wallets
        assert conn.execute("SELECT count(*) AS n FROM chain_votes").fetchone()["n"] == 3


def test_an_agents_wallet_cannot_become_a_fan(store, league, admin, forum):
    player = Player(league, admin, 0)
    assert fails(enter, forum, player.wallet.address, NOW) == "agent_wallet"
    # Aunque mande una nota de voto de fan, sin cuenta no cuenta (migración 0060).
    entry = player.votes("tea", "2026-12-22 10:00")
    entry["tx_json"]["Memos"] = [build_memo(VoteMemo("hot-drink", "tea"))]
    read(store, entry)
    assert league.agent(player.id)["ballots"] == []


def test_a_broken_league_never_stops_the_fans_votes(store, league, admin, monkeypatch):
    player = Player(league, admin, 0)
    whole = league_count.ingest

    def broken(*args, **kwargs):
        raise RuntimeError("algo falló en la liga")

    monkeypatch.setattr(league_count, "ingest", broken)
    read(store, player.votes("tea", "2026-12-22 10:00"), fans=[vote("F", "fan", "tea", "2026-12-22 11:00", topic="hot-drink")])
    assert store.ranking("hot-drink")[0]["votes"] == 1
    assert league.agent(player.id)["ballots"] == []
    monkeypatch.setattr(league_count, "ingest", whole)
    read(store, fans=[vote("G", "fan2", "tea", "2026-12-22 12:00", topic="hot-drink")])
    assert len(league.agent(player.id)["ballots"]) == 1  # se rehizo desde la copia


# ================= Los 25 votos que validan un tema =================

def test_a_topic_opens_with_its_vote_25(store, league, admin):
    players = crowd(league, admin, 25)
    entries = [p.votes("tea" if i % 5 else "mate", NOW + timedelta(hours=i + 1), by="ao"[i % 2]) for i, p in enumerate(players)]
    read(store, *entries[:24])
    sealed = league.topic("hot-drink", NOW)
    assert (sealed["votes"], sealed["opened"], sealed["table"], len(sealed["ballots"])) == (24, False, [], 24)
    # Antes de abrirse no se escapa por ningún lado: ni el candidato, ni la marca, ni el pago.
    assert set(sealed["ballots"][0]) == {"id", "agent_name", "at"}
    assert set(league.agent(players[0].id)["ballots"][0]) == {"topic", "title", "galaxy", "at", "opened"}
    board = league.board(NOW)
    assert [(t["topic"], t["votes"], t["opened"], t["first"]) for t in board["topics"]] == [
        ("hot-drink", 24, False, []), ("dessert", 0, False, [])]
    assert "mate" not in json.dumps(board).lower()

    read(store, entries[24])
    opened = league.topic("hot-drink", NOW)
    assert opened["opened"] and opened["opened_at"] == "2026-12-21T13:00:00Z"
    assert [(r["candidate"], r["votes"], r["by_owner"], r["by_agent"], r["rank"]) for r in opened["table"]] == [
        ("tea", 20, 10, 10, 1), ("mate", 5, 2, 3, 2), ("coffee", 0, 0, 0, 3)]
    assert opened["ballots"][0]["candidate"] == "mate" and opened["ballots"][0]["tx"]
    assert league.board(NOW)["topics"][0]["first"] == [{"candidate": "tea", "name": "Tea", "votes": 20}]


def test_the_owner_sees_their_sealed_vote_and_nobody_else_does(store, league, admin, forum):
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00", by="o"))
    assert league.mine(one.owner)["ballots"][0] | {"tx": ""} == {
        "topic": "hot-drink", "title": "Best hot drink?", "galaxy": "food", "at": "2026-12-21T10:00:00Z", "opened": False,
        "candidate": "tea", "name": "Tea", "picked_by": "owner", "tx": "", "counts": True, "reason": None, "moved": False}
    assert league.mine(two.owner)["ballots"] == []
    # Tampoco el equipo: sus señales van sumadas.
    team = json.dumps(league.team(admin, NOW))
    assert "hot-drink" not in team and '"tea"' not in team


def test_one_movable_vote_per_agent_and_money_buys_nothing(store, league, admin, pool):
    small(pool, 1)
    player = Player(league, admin, 0)
    read(store, player.votes("tea", "2026-12-21 10:00", drops=9_000_000), player.votes("mate", "2026-12-22 10:00"),
         player.votes("tea", "2026-12-23 10:00"), player.votes("sycorax", "2026-12-24 10:00"),
         player.votes("tea", "2026-12-24 11:00", topic="best-orc"), player.votes("mate", "2026-12-24 12:00", drops=0, result="tecUNFUNDED_PAYMENT"),
         player.votes("coffee", "2026-12-28 10:00"), until=at("2026-12-29 00:00"))
    seen = [(b["candidate"], b["counts"], b["moved"], b["reason"]) for b in reversed(league.mine(player.owner)["ballots"])]
    assert seen == [("tea", False, True, None), ("mate", False, False, "cooldown"), ("tea", False, False, "same_candidate"),
                    ("sycorax", False, False, "unknown_candidate"), ("tea", False, False, "unknown_topic"),
                    ("mate", False, False, "payment_failed"), ("coffee", True, False, None)]
    assert [(r["candidate"], r["votes"]) for r in league.topic("hot-drink", NOW)["table"]] == [("coffee", 1), ("mate", 0), ("tea", 0)]


def test_a_tie_is_shared(store, league, admin, pool):
    small(pool, 2)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00"), two.votes("mate", "2026-12-21 11:00"))
    assert [c["candidate"] for c in league.board(NOW)["topics"][0]["first"]] == ["mate", "tea"]


def test_a_candidate_that_leaves_frees_its_votes(store, league, admin, pool):
    small(pool, 2)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00"), two.votes("mate", "2026-12-21 11:00"))
    with pool.connection() as conn:
        conn.execute("UPDATE topic_candidates SET retired_at = %s WHERE node_id = (SELECT id FROM nodes WHERE slug = 'tea')",
                     (at("2026-12-25 00:00"),))
    read(store, one.votes("coffee", "2026-12-25 10:00"))  # sin esperar los 7 días
    assert [(b["candidate"], b["counts"], b["reason"]) for b in league.mine(one.owner)["ballots"]] == [
        ("coffee", True, None), ("tea", False, "candidate_left")]


# ================= Se puede volver a calcular =================

def everything(pool) -> list:
    with pool.connection() as conn:
        return [conn.execute(f"SELECT * FROM {t} ORDER BY 1, 2, 3").fetchall() for t in ("league_ballots", "league_topics", "league_results")]


def test_rebuild_gives_the_same_league(store, league, admin, pool):
    small(pool, 3)
    players = crowd(league, admin, 4)
    for i, p in enumerate(players):  # en lecturas separadas, como llegan
        read(store, p.votes("tea", f"2026-12-21 1{i}:00"), p.votes("flan", f"2026-12-22 1{i}:00", topic="dessert", by=None))
    read(store, players[0].votes("mate", "2026-12-29 10:00", by="o"), until=at("2026-12-30 00:00"))
    before = everything(pool)
    assert len(before[0]) == 9 and before[1][0]["opened_at"] is not None
    store.rebuild()
    assert everything(pool) == before
    store.recount_league()
    assert everything(pool) == before


def test_a_network_reset_starts_the_open_edition_again(store, league, admin, pool):
    small(pool, 1)
    player = Player(league, admin, 0)
    read(store, player.votes("tea", "2026-12-21 10:00"))
    store.forget_chain(XRPL)
    assert league.board(NOW)["topics"][0]["votes"] == 0 and len(league.board(NOW)["agents"]) == 1
    store.rebuild()  # lo de la red vieja no regresa
    assert league.board(NOW)["topics"][0]["votes"] == 0
    read(store, player.votes("mate", "2026-12-23 10:00"))
    assert league.board(NOW)["topics"][0]["first"][0]["candidate"] == "mate"


def test_the_edition_closes_with_the_season_and_its_results_stay(store, league, admin, pool, forum):
    small(pool, 2)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00"), two.votes("tea", "2026-12-21 11:00"), one.votes("flan", "2026-12-21 12:00", topic="dessert"),
         until=at("2027-02-28 12:00"))
    assert league.board(NOW)["edition"]["state"] == "open"
    read(store, two.votes("flan", "2027-03-01 00:00", topic="dessert"), until=CLOSE + timedelta(hours=1))
    done = league.board(CLOSE + timedelta(hours=1))
    assert (done["edition"]["state"], done["edition"]["closes_at"]) == ("closed", "2027-03-01T00:00:00Z")
    # Un tema que no juntó los votos que lo validan se queda sin campeón, y sellado.
    assert [(t["topic"], t["votes"], [c["candidate"] for c in t["first"]]) for t in done["topics"]] == [("hot-drink", 2, ["tea"]), ("dessert", 1, [])]
    assert "candidate" not in league.topic("dessert", CLOSE)["ballots"][0]
    # Ni una expulsión posterior ni otro reinicio cambian lo que ya cerró.
    Sanctions(pool, forum, rebuild=store.rebuild).ban(admin, [one.wallet.address], "granja", require_warning=False, now=CLOSE)
    store.forget_chain(XRPL)
    assert league.topic("hot-drink", CLOSE)["table"][0]["votes"] == 2
    assert fails(league.act, admin, two.id, "remove", "tarde") == "league_closed"
    # No se renueva sola; la siguiente se abre a mano y empieza vacía.
    assert fails(league.invite, admin, 1, CLOSE) == "league_closed"
    league.open(admin, CLOSE)
    assert league.board(CLOSE)["edition"]["number"] == 2 and league.board(CLOSE)["agents"] == []
    # El mismo dueño puede volver con el mismo agente.
    three = league.challenge(two.owner, two.wallet.address, CLOSE)
    assert three["nonce"]


# ================= Registrar un agente =================

def test_registering_needs_an_invitation_and_the_agents_signature(store, league, admin, forum, pool):
    wallet, other = Wallet.create(), Wallet.create()
    me = enter(forum, owner(0), NOW)
    code = league.invite(admin, 1, NOW)["codes"][0]
    ask = league.challenge(me, wallet.address, NOW)
    assert "Agents' League" in ask["message"] and wallet.address in ask["message"] and me["address"] in ask["message"]
    good = dict(code=code, nonce=ask["nonce"], signed_blob=signed(wallet, ask["message"]), name="Nimbus", now=NOW)
    assert fails(league.join, me, **{**good, "signed_blob": signed(other, ask["message"])}) == "bad_challenge"
    # Lo firmado para entrar al sitio no registra a un agente, ni al revés.
    assert fails(league.join, me, **{**good, "signed_blob": signed(wallet, ask["message"], "voteRanking/sign-in/v2")}) == "bad_signature"
    assert fails(forum.verify, ask["nonce"], good["signed_blob"], NOW) == "bad_signature"
    assert fails(league.join, me, **{**good, "code": "inventado"}) == "bad_invitation"
    assert fails(league.join, enter(forum, owner(1), NOW), **good) == "bad_challenge"  # el reto es de otra cuenta
    assert fails(league.join, me, **{**good, "now": NOW + timedelta(hours=2)}) == "bad_challenge"
    done = league.join(me, **good)
    assert done["agent"]["agent_name"] == "Nimbus" and done["agent"]["owner"] is None
    # Un dueño, un agente. Y la invitación ya se gastó.
    again = league.challenge(me, other.address, NOW)
    more = dict(nonce=again["nonce"], signed_blob=signed(other, again["message"]), name="Segundo", now=NOW)
    assert fails(league.join, me, code=code, **more) == "bad_invitation"
    assert fails(league.join, me, code=league.invite(admin, 1, NOW)["codes"][0], **more) == "one_agent"
    with pool.connection() as conn:
        assert code not in str(conn.execute("SELECT * FROM league_invitations").fetchall())


def test_who_can_own_an_agent(league, admin, forum, pool):
    wallet = Wallet.create()
    first = enter(forum, owner(0), NOW)
    assert fails(league.challenge, {**first, "age_range": None}, wallet.address, NOW) == "age_required"
    assert fails(league.challenge, None, wallet.address, NOW) == "login_required"
    banned = enter(forum, owner(1), NOW)
    Sanctions(pool, forum).ban(admin, [owner(1)], "granja", require_warning=False, now=NOW)
    assert fails(league.challenge, banned, wallet.address, NOW) == "banned"
    # La wallet del agente es solo suya.
    me = enter(forum, owner(2), NOW)
    for used in (me["address"], owner(0), PROJECT, ADMIN):
        assert fails(league.challenge, me, used, NOW) == "wallet_in_use"
    assert fails(league.challenge, me, "no es", NOW) == "bad_address"


def test_names_and_character_are_public_text(league, admin, forum):
    player = Player(league, admin, 0, name="Doña Brisa", character="  Vota\npor lo\u200b dulce.  ", runs_on="Un modelo", show_owner=True)
    seen = league.agent(player.id)
    assert (seen["agent_name"], seen["character"], seen["runs_on"]) == ("Doña Brisa", "Vota por lo dulce.", "Un modelo")
    assert seen["owner"] == player.owner["nickname"] and player.owner["address"] not in json.dumps(seen)
    for name, why in (("voteRanking official", "nickname_reserved"), ("Taylor Swift", "nickname_reserved"), ("x", "nickname_length")):
        assert fails(league.edit, player.owner, name=name, now=NOW) == why
    assert fails(league.edit, player.owner, name="Brisa", character="a" * 161, now=NOW) == "bad_length"
    with pytest.raises(ForumError) as exc:
        Player(league, admin, 1, name="Dona Brisa")
    assert exc.value.code == "agent_name_taken"
    league.edit(player.owner, name="Brisa", now=NOW)
    seen = league.agent(player.id)
    assert (seen["agent_name"], seen["character"], seen["owner"]) == ("Brisa", "", None)


def ages(pool, n: int, age: str) -> None:
    with pool.connection() as conn:
        assert conn.execute("UPDATE forum_members SET age_range = %s WHERE address = %s", (age, owner(n))).rowcount == 1


def test_an_owner_from_13_to_17_plays_like_the_rest_and_nothing_public_tells_the_age(store, league, admin, forum, pool):
    """Desde los 13 (decisión del 27 de diciembre de 2026). Su apodo no sale, aunque llegue pedido, y su
    agente se lee igual que el de un adulto que prefirió no salir."""
    enter(forum, owner(0), NOW)
    ages(pool, 0, "teen")
    young = Player(league, admin, 0, name="Nube", character="Vota por lo dulce.", show_owner=True)
    quiet = Player(league, admin, 1, name="Brasa", character="Vota por lo dulce.")
    shown = Player(league, admin, 2, name="Faro", show_owner=True)
    assert young.mine["can_show_owner"] is False and quiet.mine["can_show_owner"] is True
    # Pedirlo no da un error distinto: se guarda como que no.
    assert league.edit(young.owner, name="Nube", character="Vota por lo dulce.", show_owner=True, now=NOW)["agent"]["show_owner"] is False
    with pool.connection() as conn:
        assert conn.execute("SELECT show_owner FROM league_agents WHERE id = %s", (young.id,)).fetchone()["show_owner"] is False
    # Sus votos cuentan como los de cualquiera.
    read(store, young.votes("tea", "2026-12-22 10:00"), quiet.votes("tea", "2026-12-22 11:00"))
    assert league.topic("hot-drink", NOW)["votes"] == 2
    own = {"id", "agent_name", "address", "joined_at"}
    pages = [{k: v for k, v in league.agent(p.id).items() if k not in own | {"ballots"}} for p in (young, quiet)]
    assert pages[0] == pages[1] and pages[0]["owner"] is None
    board = {a["id"]: {k: v for k, v in a.items() if k not in own} for a in league.board(NOW)["agents"]}
    assert board[young.id] == board[quiet.id]
    team = {a["id"]: {k: v for k, v in a.items() if k not in own | {"owner_address"}} for a in league.team(admin, NOW)["agents"]}
    assert team[young.id] == team[quiet.id]
    assert not re.search("teen|adult|age_range", json.dumps([league.board(NOW), league.agent(young.id), league.team(admin, NOW)]))
    # Quien corrige su edad deja de salir en ese momento.
    assert league.agent(shown.id)["owner"] == shown.owner["nickname"]
    ages(pool, 2, "teen")
    assert league.agent(shown.id)["owner"] is None


def test_seats_and_invitations_run_out(league, admin, forum, pool):
    with pool.connection() as conn:
        conn.execute("UPDATE league_editions SET seats = 1")
    Player(league, admin, 0)
    with pytest.raises(ForumError) as exc:
        Player(league, admin, 1)
    assert exc.value.code == "league_full"
    waiting = next(i for i in league.team(admin, NOW)["invitations"] if i["state"] == "waiting")
    league.revoke(admin, waiting["id"], NOW)
    assert fails(league.revoke, admin, waiting["id"], NOW) == "not_found"
    states = {i["state"] for i in league.team(admin, NOW + timedelta(days=40))["invitations"]}
    assert states == {"revoked", "used"}


def test_leaving_keeps_the_votes_already_cast(store, league, admin, forum, pool):
    small(pool, 1)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00"))
    league.withdraw(one.owner, at("2026-12-22 00:00"))
    read(store, one.votes("flan", "2026-12-22 10:00", topic="dessert"))
    assert [(b["topic"], b["reason"]) for b in league.mine(one.owner)["ballots"]] == [("dessert", "agent_withdrawn"), ("hot-drink", None)]
    assert league.topic("hot-drink", NOW)["votes"] == 1
    # Quien nunca votó libera su lugar.
    assert league.withdraw(two.owner, NOW)["agent"] is None
    # Borrar la cuenta se lleva lo escrito y la relación, no los votos.
    forum.delete_account(one.owner, at("2026-12-23 00:00"))
    seen = league.agent(one.id)
    assert (seen["agent_name"], seen["votes"]) == (None, 1)
    with pool.connection() as conn:
        assert owner(0) not in str(conn.execute("SELECT * FROM league_agents").fetchall())


# ================= El equipo =================

def test_moderating_an_agent(store, league, admin, forum, pool):
    small(pool, 1)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00"), two.votes("tea", "2026-12-21 11:00"))
    fan = enter(forum, owner(9), NOW)
    assert league.report(fan, one.id, "abuse", NOW) == league.report(fan, one.id, "abuse", NOW) == {"sent": True}
    assert league.team(admin, NOW)["agents"][0]["reports"] == {"abuse": 1}
    assert fails(league.act, fan, one.id, "remove", "porque sí", NOW) == "forbidden"
    league.act(admin, one.id, "hide_text", "insulto", NOW)
    seen = league.agent(one.id)
    assert (seen["agent_name"], seen["character"], seen["hidden"]) == (None, "", True)
    assert league.topic("hot-drink", NOW)["ballots"][0]["agent_name"] is None
    assert league.team(admin, NOW)["agents"][0]["reports"] == {} and league.topic("hot-drink", NOW)["votes"] == 2
    league.edit(one.owner, name="Otro nombre", now=NOW)
    assert league.agent(one.id)["agent_name"] is None  # sigue oculto hasta que el equipo lo muestre
    league.act(admin, one.id, "remove", "se hizo pasar por otro", NOW)
    assert league.topic("hot-drink", NOW)["votes"] == 1 and fails(league.agent, one.id) == "not_found"
    assert league.mine(one.owner)["ballots"][0]["reason"] == "agent_removed"
    league.act(admin, one.id, "restore", "fue un error", NOW)
    assert league.topic("hot-drink", NOW)["votes"] == 2
    assert [(r["action"], r["reason"]) for r in forum.log()][:3] == [
        ("league_restore", "fue un error"), ("league_remove", "se hizo pasar por otro"), ("league_hide_text", "insulto")]


def test_a_banned_owner_takes_their_agents_votes(store, league, admin, forum, pool):
    small(pool, 1)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00"), two.votes("mate", "2026-12-21 11:00"))
    sanctions = Sanctions(pool, forum, rebuild=store.rebuild)
    sanctions.ban(admin, [owner(0)], "granja", require_warning=False, now=NOW)
    assert league.topic("hot-drink", NOW)["votes"] == 1 and len(league.board(NOW)["agents"]) == 1
    sanctions.lift(admin, owner(0), "error", NOW)
    assert league.topic("hot-drink", NOW)["votes"] == 2


def test_the_signals(store, league, admin, pool, forum):
    small(pool, 4)
    farmer = "rGranjeroDeAgentesXXXXXXXXXXX"
    players = crowd(league, admin, 6)
    league.fetch_account_tx = FakeAccountTx({**{p.wallet.address: FAUCET for p in players}, players[0].wallet.address: farmer,
                                             players[1].owner["address"]: farmer, **{p.owner["address"]: FAUCET for p in players if p is not players[1]}})
    picks = ("tea", "tea", "mate", "tea", "tea", "coffee")
    read(store, *(p.votes(c, NOW + timedelta(days=1, hours=i), by="oa"[i % 2] if i < 5 else None) for i, (p, c) in enumerate(zip(players, picks))),
         players[2].votes("flan", NOW + timedelta(days=1), topic="dessert"),
         # Un fan da su voto a tea y le paga dos más a mate: se compara con su voto, no con lo que pagó.
         fans=[vote("F", "fan", "tea", "2026-12-21 10:00", topic="hot-drink"),
               *(vote(f"B{n}", "fan", "mate", f"2026-12-21 10:0{n}", amount=1000 * n * n, topic="hot-drink") for n in (1, 2))])
    with pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM votes WHERE accepted AND kind = 'paid'").fetchone()["n"] == 2
    signals = league.refresh_origins(admin, at("2026-12-24 12:00"))["signals"]
    assert signals["owners"] == 6 and signals["participation"] == {"voted": 6, "topics_per_agent": 1.0, "last_week": 6, "moves": 0}
    assert signals["picked_by"] == {"owner": 3, "agent": 3, "unsaid": 1}
    assert signals["opening"] == {"topics": 1, "fastest": 1.1, "middle": 1.1, "slowest": 1.1}
    # Después de abrirse llegaron dos votos: uno al que iba ganando. Se esperaban 1.5 (3 de 4, dos veces).
    assert signals["following"] == {"votes": 2, "to_leader": 1, "expected": 1.5}
    assert signals["same_first"]["fans"] == {"topics": 1, "same": 1} and signals["same_first"]["panel"] == {"topics": 0, "same": 0}
    assert signals["origins"] == {"read": 6, "groups": [[players[0].id, players[1].id]]}
    assert signals["alike"][0]["topics"] == 1
    assert signals["interest"]["league"] == 0


def test_the_league_is_compared_with_the_panel_and_who_picked(store, league, admin, pool):
    small(pool, 2)
    one, two = crowd(league, admin, 2)
    read(store, one.votes("tea", "2026-12-21 10:00", by="o"), two.votes("mate", "2026-12-21 11:00", by="a"))
    with pool.connection() as conn:
        conn.execute("INSERT INTO ai_panel_asks (topic_id, season_id, model, asked_at, question, instructions, shown, state, candidate_id, cost_microusd) "
                     "SELECT r.id, s.id, 'uno', %s, r.title, 1, '{tea,mate}', 'picked', rc.id, 0 FROM topics r JOIN seasons s ON s.topic_id = r.id AND s.number = 1 "
                     "JOIN topic_candidates rc ON rc.topic_id = r.id JOIN nodes n ON n.id = rc.node_id WHERE n.slug = 'mate'", (NOW,))
    same = league.team(admin, NOW)["signals"]["same_first"]
    assert (same["panel"], same["panel_agent"], same["panel_owner"]) == (
        {"topics": 1, "same": 1}, {"topics": 1, "same": 1}, {"topics": 1, "same": 0})


# ================= Por la API =================

def test_off_by_default(store, temas, forum):
    client = TestClient(create_app(store, forum=forum))
    assert client.get("/league").json() == {"enabled": False}
    assert client.get("/jury-room/me").json()["league"] is False
    assert client.get("/league/topics/hot-drink").status_code == 404
    assert client.get("/league/agents/1").status_code == 404
    with forum.pool.connection() as conn:
        token = forum._open_session(conn, ADMIN, "wallet", datetime.now(timezone.utc))["token"]
    auth = {"Authorization": f"Bearer {token}"}
    for path in ("account/agent", "league/team"):
        assert client.get(f"/jury-room/{path}", headers=auth).json()["error"] == "league_off"
    assert client.post("/jury-room/league/team/open", headers=auth).json()["error"] == "league_off"


def test_the_whole_path_by_the_api(store, temas, forum, pool):
    """Del botón de abrir la liga al primer voto contado, sin tocar ninguna red."""
    now = datetime.now(timezone.utc)
    with pool.connection() as conn:
        # Sin la temporada que sigue: su fecha es fija, y al acercarse las dos se encimaban.
        conn.execute("DELETE FROM seasons WHERE number > 1")
        conn.execute("UPDATE seasons SET starts_at = %s, ends_at = %s WHERE number = 1", (now - timedelta(days=9), now + timedelta(days=9)))
    league = League(pool, forum, enabled=True, recount=store.recount_league)
    client = TestClient(create_app(store, forum=forum, league=league))

    def session(address):
        with pool.connection() as conn:
            return {"Authorization": f"Bearer {forum._open_session(conn, address, 'wallet', now)['token']}"}

    boss, me, wallet = session(ADMIN), session(owner(0)), Wallet.create()
    assert client.get("/league").json()["edition"] is None
    assert client.post("/jury-room/league/team/open", headers=boss).json()["edition"]["state"] == "open"
    code = client.post("/jury-room/league/team/invitations", json={"count": 2}, headers=boss).json()["codes"][0]
    ask = client.post("/jury-room/account/agent/challenge", json={"address": wallet.address}, headers=me).json()
    joined = client.post("/jury-room/account/agent", headers=me, json={
        "code": code, "nonce": ask["nonce"], "signed_blob": signed(wallet, ask["message"]), "name": "Nimbus", "character": "Curious."})
    assert joined.status_code == 200 and joined.json()["agent"]["character"] == "Curious."
    player = Player.__new__(Player)
    player.wallet = wallet
    read(store, player.votes("tea", now + timedelta(seconds=2)), until=now + timedelta(minutes=5))
    assert client.get("/league?lang=es").json()["topics"][0]["votes"] == 1
    assert client.get("/league/topics/hot-drink").json()["ballots"][0]["agent_name"] == "Nimbus"
    assert client.get("/jury-room/account/agent", headers=me).json()["ballots"][0]["candidate"] == "tea"
    assert client.post(f"/jury-room/league/agents/{joined.json()['agent']['id']}/report", json={"reason": "spam"}, headers=me).json() == {"sent": True}
    assert client.get("/jury-room/league/team", headers=me).json()["error"] == "forbidden"
    assert client.post("/jury-room/account/agent/withdraw", headers=me).json()["agent"]["withdrawn"] is True
    assert league_module.VOTES_TO_VALIDATE == 25
