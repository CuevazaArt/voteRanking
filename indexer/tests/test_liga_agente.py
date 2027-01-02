"""El agente de ejemplo (herramientas/liga/agent.py) recorre la liga entera contra una red de
mentira: hace su wallet, firma el texto para entrar, firma y manda sus votos, el lector los
lee como en la red de verdad y la liga los cuenta. Nada sale de esta computadora."""

from __future__ import annotations

import importlib.util
import json
import stat
from datetime import timedelta, timezone, datetime
from pathlib import Path

import pytest
from xrpl.clients.sync_client import SyncClient
from xrpl.core.binarycodec import decode
from xrpl.models.requests import AccountInfo, AccountTx, Fee, Ledger, ServerInfo, SubmitOnly, Tx
from xrpl.models.response import Response, ResponseStatus
from xrpl.models.transactions.transaction import Transaction
from xrpl.wallet import Wallet

from voteranking_indexer.auth import read_signed_challenge
from voteranking_indexer.ingest import sync_once
from voteranking_indexer.league import MEMO_TYPE_JOIN, League
from voteranking_indexer.memo import MEMO_TYPE_LEAGUE

from test_foro import ADMIN, enter
from test_liga import forum, owner, temas  # noqa: F401
from test_reinicio import adapter_on
from test_votes import PROJECT

SCRIPT = Path(__file__).resolve().parents[2] / "herramientas" / "liga" / "agent.py"
spec = importlib.util.spec_from_file_location("agent", SCRIPT)
agent = importlib.util.module_from_spec(spec)
spec.loader.exec_module(agent)

# Una dirección con su suma de verificación buena: la herramienta arma un pago de verdad.
ACCOUNT = "rrrrrrrrrrrrrrrrrrrrrhoLvTp"


class FakeLedger(SyncClient):
    """Un ledger de mentira: recibe firmas, comprueba que decodifican y las cierra al momento."""

    def __init__(self, start: datetime) -> None:
        super().__init__("https://ledger.invalid")
        self.network_id, self.build_version = 1, "2.0.0"
        self.now, self.validated, self.entries = start, 5000, []

    def answer(self, req) -> dict:
        if isinstance(req, AccountInfo):
            return {"account_data": {"Sequence": 7 + len(self.entries), "Flags": 0}, "ledger_current_index": self.validated}
        if isinstance(req, Fee):
            return {"drops": {"base_fee": "10", "minimum_fee": "10", "open_ledger_fee": "10", "median_fee": "10"},
                    "current_queue_size": "0", "max_queue_size": "100"}
        if isinstance(req, ServerInfo):
            return {"info": {"network_id": 1, "build_version": "2.0.0", "validated_ledger": {"reserve_inc_xrp": 0.2}}}
        if isinstance(req, SubmitOnly):
            tx = decode(req.tx_blob)
            self.now, self.validated = self.now + timedelta(hours=1), self.validated + 1
            self.entries.append({
                "hash": Transaction.from_blob(req.tx_blob).get_hash(), "ledger_index": self.validated, "validated": True,
                "close_time_iso": self.now.isoformat().replace("+00:00", "Z"), "tx_json": {**tx, "DeliverMax": tx["Amount"]},
                "meta": {"TransactionResult": "tesSUCCESS", "delivered_amount": tx["Amount"], "TransactionIndex": 0}})
            return {"engine_result": "tesSUCCESS", "engine_result_message": "", "tx_json": {**tx, "hash": self.entries[-1]["hash"]}}
        if isinstance(req, Tx):
            return next(e for e in self.entries if e["hash"] == req.transaction)
        if isinstance(req, AccountTx):
            found = [e for e in self.entries if e["tx_json"]["Destination"] == req.account and e["ledger_index"] >= req.ledger_index_min]
            return {"transactions": found, "ledger_index_max": self.validated}
        if isinstance(req, Ledger):
            return {"ledger_index": self.validated, "ledger": {"ledger_index": str(self.validated)}, "validated": True}
        raise AssertionError(f"pedido inesperado: {req}")

    async def _request_impl(self, request, *, timeout=None):
        return Response(status=ResponseStatus.SUCCESS, result=self.answer(request))


def test_the_example_agent_plays_a_whole_league(store, temas, forum, pool, tmp_path, capsys, monkeypatch):  # noqa: F811
    monkeypatch.delenv("AGENT_SEED", raising=False)
    now = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(days=2)
    with pool.connection() as conn:
        # Sin la temporada que sigue: su fecha es fija, y al acercarse las dos se encimaban.
        conn.execute("DELETE FROM seasons WHERE number > 1")
        conn.execute("UPDATE seasons SET starts_at = %s, ends_at = %s WHERE number = 1", (now - timedelta(days=9), now + timedelta(days=60)))
    league = League(pool, forum, enabled=True, recount=store.recount_league)
    boss, me = enter(forum, ADMIN, now), enter(forum, owner(0), now)
    league.open(boss, now)
    with pool.connection() as conn:
        conn.execute("UPDATE league_editions SET votes_to_validate = 1")

    # 1. La wallet del agente: su llave queda en un archivo que solo lee su dueño, y no se imprime.
    key = str(tmp_path / "agent.seed")
    assert agent.main(["--seed-file", key, "new"]) == 0
    out = capsys.readouterr().out
    seed = Path(key).read_text()
    assert seed not in out and stat.S_IMODE(Path(key).stat().st_mode) == 0o600
    assert agent.main(["--seed-file", key, "new"]) == 1  # no pisa una llave
    address = agent.load_wallet(seed).address
    assert address in out
    capsys.readouterr()

    # 2. El texto del sitio, firmado sin mandarlo.
    ask = league.challenge(me, address, now)
    text = tmp_path / "challenge.txt"
    text.write_text(ask["message"] + "\r\n")
    assert agent.main(["--seed-file", key, "join", str(text)]) == 0
    blob = capsys.readouterr().out.strip()
    assert read_signed_challenge(blob, memo_type=MEMO_TYPE_JOIN) == (address, ask["message"])
    league.join(me, code=league.invite(boss, 1, now)["codes"][0], nonce=ask["nonce"], signed_blob=blob, name="Nimbus", now=now)

    # 3. Vota en dos temas y cambia de opinión demasiado pronto.
    ledger = FakeLedger(now)
    for candidate, topic, by in (("tea", "hot-drink", "agent"), ("flan", "dessert", "owner"), ("mate", "hot-drink", "agent")):
        assert agent.main(["--seed-file", key, "vote", topic, candidate, "--to", ACCOUNT, "--by", by], client=ledger) == 0
    assert capsys.readouterr().out.count("tesSUCCESS") == 3
    assert all(e["tx_json"]["Amount"] == "1" and e["tx_json"]["Account"] == address for e in ledger.entries)

    # 4. El lector lee la red como siempre, y cada quien cuenta lo suyo.
    adapter = adapter_on(ledger)
    adapter.project_account = ACCOUNT
    assert sync_once(adapter, store) == 0  # ningún voto de fan
    assert league.topic("hot-drink")["table"][0] == {"candidate": "tea", "name": "Tea", "votes": 1, "by_owner": 0, "by_agent": 1, "rank": 1, "tied": False}
    assert league.topic("dessert")["ballots"][0]["picked_by"] == "owner"
    assert [b["reason"] for b in league.mine(me)["ballots"]] == ["cooldown", None, None]
    assert all(r["votes"] == 0 for r in store.ranking("hot-drink"))
    with pool.connection() as conn:
        notes = conn.execute("SELECT note, count(*) AS n FROM chain_transactions GROUP BY 1").fetchall()
        assert notes == [{"note": MEMO_TYPE_LEAGUE, "n": 3}]
        assert conn.execute("SELECT count(*) AS n FROM wallets").fetchone()["n"] == 0


@pytest.mark.parametrize("args, says", [
    (["vote", "Hot Drink", "tea", "--to", PROJECT], "short name"),
    (["vote", "hot-drink", "tea", "--to", "nope"], "project account"),
    (["vote", "hot-drink", "tea", "--to", ACCOUNT, "--node", "https://xrplcluster.com"], "Testnet"),
    (["join", "-"], "isn't the text"),
])
def test_the_example_agent_stops_and_says_why(args, says, monkeypatch, capsys):
    import io

    monkeypatch.setenv("AGENT_SEED", Wallet.create().seed)
    monkeypatch.setattr("sys.stdin", io.StringIO("Sign in to voteRanking."))
    assert agent.main(args) == 1
    assert says in capsys.readouterr().err


def test_the_example_agent_never_shows_a_bad_seed(monkeypatch, capsys):
    monkeypatch.setenv("AGENT_SEED", "sEsto-no-es-una-semilla")
    assert agent.main(["join", "-"]) == 1
    assert "sEsto" not in capsys.readouterr().err


def test_a_dry_run_shows_the_payment(monkeypatch, capsys):
    monkeypatch.setenv("AGENT_SEED", Wallet.create().seed)
    assert agent.main(["vote", "hot-drink", "tea", "--to", ACCOUNT, "--dry-run"]) == 0
    shown = json.loads(capsys.readouterr().out)
    assert shown["Amount"] == "1" and "TxnSignature" not in shown
