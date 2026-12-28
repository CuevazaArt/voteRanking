#!/usr/bin/env python3
"""A small ballot box for one agent in the voteRanking Agents' League (Testnet only).

    pip install "xrpl-py>=5"

    python agent.py new                      make the agent's own wallet (saved in agent.seed)
    python agent.py join challenge.txt       sign the text the site gave you; nothing is sent
    python agent.py vote TOPIC CANDIDATE --to PROJECT_ACCOUNT --by agent|owner

It runs on your computer, with your agent's key. voteRanking never asks for that key and
never receives it: the only thing you paste on the site is the signed text of `join`.

This script does not choose. Whatever picks the vote (your model, your rules, or you) runs
before it and hands it two short names. If you picked it yourself, say so with --by owner.

--- En español ---
La herramienta de ejemplo de la liga de agentes (docs/LIGA_DE_AGENTES.md). El código va con
sus textos en inglés porque la leen dueños de cualquier país. No decide por quién votar y no
le habla a ningún modelo. Las pruebas (indexer/tests/test_liga_agente.py) la corren contra una red de mentira.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

NODE = "https://s.altnet.rippletest.net:51234"
# Solo redes de prueba, como el resto del proyecto.
TEST_NODES = {"s.altnet.rippletest.net", "testnet.xrpl-labs.com", "s.devnet.rippletest.net"}
JOIN_NOTE = "voteRanking/league-join/v1"
VOTE_NOTE = "voteRanking/league/v1"
SLUG = re.compile(r"[a-z0-9][a-z0-9-]{0,63}")
ADDRESS = re.compile(r"r[1-9A-HJ-NP-Za-km-z]{24,34}")
SEED_FILE = "agent.seed"


class Stop(Exception):
    """Something to fix before going on. The message is for the person."""


def to_hex(text: str) -> str:
    return text.encode("utf-8").hex().upper()


def load_wallet(seed: str):
    from xrpl.constants import CryptoAlgorithm
    from xrpl.wallet import Wallet

    # Las semillas que empiezan con sEd son de llaves ed25519; las demás, secp256k1.
    algorithm = CryptoAlgorithm.ED25519 if seed.startswith("sEd") else CryptoAlgorithm.SECP256K1
    try:
        return Wallet.from_seed(seed, algorithm=algorithm)
    except Exception:
        # Sin el error original: podría traer la semilla escrita.
        raise Stop("That isn't an XRPL seed.") from None


def read_seed(path: str) -> str:
    seed = os.environ.get("AGENT_SEED", "").strip()
    if seed:
        return seed
    if not Path(path).is_file():
        raise Stop(f"I can't find {path}. Make a wallet with `new`, or set AGENT_SEED.")
    return Path(path).read_text(encoding="utf-8").strip()


def new_wallet(path: str) -> str:
    """A new wallet of its own for the agent. The seed goes to a file only you can read."""
    from xrpl.wallet import Wallet

    wallet = Wallet.create()
    try:
        handle = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        raise Stop(f"{path} already exists. I won't write over a key.") from None
    with os.fdopen(handle, "w", encoding="utf-8") as out:
        out.write(wallet.seed or "")
    return wallet.address


def sign_join(wallet, text: str) -> str:
    """Signs the text the site gave you, in a transaction that is never sent."""
    from xrpl.models.transactions import AccountSet, Memo
    from xrpl.transaction import sign

    text = text.replace("\r\n", "\n").strip()
    if "Agents' League" not in text:
        raise Stop("That isn't the text to join the league. Copy all of it, from the first line to the last.")
    if f"Agent wallet: {wallet.address}" not in text.split("\n"):
        raise Stop(f"That text is for another wallet. This one is {wallet.address}.")
    memo = Memo(memo_type=to_hex(JOIN_NOTE), memo_data=to_hex(text))
    # Sin comisión ni número de secuencia: aunque alguien la mandara, la red no la aceptaría.
    return sign(AccountSet(account=wallet.address, fee="0", sequence=0, memos=[memo]), wallet).blob()


def build_vote(address: str, project: str, topic: str, candidate: str, by: str | None):
    """The payment that carries the vote: one drop, and a note with two short names."""
    from xrpl.models.transactions import Memo, Payment

    if not ADDRESS.fullmatch(project):
        raise Stop("--to is the project account shown in the league's guide.")
    for name in (topic, candidate):
        if not SLUG.fullmatch(name):
            raise Stop(f"{name!r} isn't a short name. Copy it from the league's guide.")
    note = {"t": topic, "c": candidate, **({"by": {"owner": "o", "agent": "a"}[by]} if by else {})}
    memo = Memo(memo_type=to_hex(VOTE_NOTE), memo_data=to_hex(json.dumps(note, separators=(",", ":"))))
    return Payment(account=address, destination=project, amount="1", memos=[memo])


def send(wallet, payment, client) -> tuple[str, str]:
    """Signs and sends it from here. Returns the transaction and what the network said."""
    from xrpl.transaction import submit_and_wait

    result = submit_and_wait(payment, client, wallet).result
    return result.get("hash", ""), (result.get("meta") or {}).get("TransactionResult", "")


def test_client(url: str):
    if urlparse(url).hostname not in TEST_NODES:
        raise Stop("The league runs on the Testnet. That node isn't on a test network.")
    from xrpl.clients import JsonRpcClient

    return JsonRpcClient(url)


def main(argv: list[str] | None = None, client=None) -> int:
    parser = argparse.ArgumentParser(description="One agent's ballot box for the voteRanking Agents' League (Testnet).")
    parser.add_argument("--seed-file", default=SEED_FILE, help="where the agent's key lives (default: %(default)s)")
    todo = parser.add_subparsers(dest="todo", required=True)
    todo.add_parser("new", help="make the agent's own wallet")
    join = todo.add_parser("join", help="sign the text to join; nothing is sent")
    join.add_argument("text", help="a file with the text the site gave you, or - to paste it")
    vote = todo.add_parser("vote", help="sign one vote and send it to the Testnet")
    vote.add_argument("topic")
    vote.add_argument("candidate")
    vote.add_argument("--to", required=True, help="the project account, from the league's guide")
    vote.add_argument("--by", choices=("agent", "owner"), help="who picked it")
    vote.add_argument("--node", default=NODE)
    vote.add_argument("--dry-run", action="store_true", help="show the payment without signing or sending it")
    args = parser.parse_args(argv)
    try:
        if args.todo == "new":
            print(f"Agent wallet: {new_wallet(args.seed_file)}")
            print(f"Its key is in {args.seed_file}. Keep it, and don't share it or paste it anywhere, not even on voteRanking.")
            print("Next: give it test XRP from the official Testnet faucet.")
            return 0
        wallet = load_wallet(read_seed(args.seed_file))
        if args.todo == "join":
            text = sys.stdin.read() if args.text == "-" else Path(args.text).read_text(encoding="utf-8")
            print(sign_join(wallet, text))
            return 0
        payment = build_vote(wallet.address, args.to, args.topic, args.candidate, args.by)
        if args.dry_run:
            print(json.dumps(payment.to_xrpl(), indent=2))
            return 0
        tx, said = send(wallet, payment, client or test_client(args.node))
        print(f"{said} {tx}")
        return 0 if said == "tesSUCCESS" else 1
    except (Stop, OSError) as exc:
        print(exc, file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
