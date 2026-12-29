# Chain reader (indexer)

A Python service that reads the payments with a memo that reach the project's account on XRPL, decides which ones count as votes and serves the rankings over HTTP. It stores everything in PostgreSQL. The model and the rules are explained in [docs/DATOS_EN_RED.md](../docs/DATOS_EN_RED.md).

## Running it on your computer

You need a PostgreSQL. Two simple ways:

- **With Docker:** `docker run -d --name vr-postgres -e POSTGRES_PASSWORD=pruebas -e POSTGRES_DB=voteranking -p 5432:5432 postgres:18` and use `postgresql://postgres:pruebas@localhost:5432/voteranking`.
- **With a hosted PostgreSQL:** create a separate database for development and copy its connection string. Do not use the main one for testing.

```bash
cd indexer
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # set your Testnet account and DATABASE_URL
set -a && . ./.env && set +a

python -m voteranking_indexer serve  # creates the tables, reads the chain and serves the API at http://localhost:8000
```

The versions are pinned: `requirements.txt` and `requirements-dev.txt` say what is used, and `requirements-constraints.txt` gives the exact version of each package, including the ones that others bring along. That way, what is published is the same as what passed the tests.

Other commands: `sync` (only reads), `api` (only answers), `migrate`, `seed`, `check` (reviews catalogs without a database, see [docs/CATALOGOS.md](../docs/CATALOGOS.md)), `rebuild` and `resync` (see [docs/DATOS_EN_RED.md](../docs/DATOS_EN_RED.md), section 7).

For a test account with Testnet XRP, use XRPL's official faucet.

## Tests

The tests run against a real PostgreSQL. Put an empty, separate database in `TEST_DATABASE_URL` (with Docker it can be the same one as above; with a hosted one, another separate database). Each test creates its own schema and deletes it when it ends.

```bash
TEST_DATABASE_URL=postgresql://postgres:pruebas@localhost:5432/voteranking pytest
```

Without `TEST_DATABASE_URL`, the tests that need a database are skipped. On GitHub they all run.

**Two shortcuts worth knowing** (`tests/conftest.py`). Almost all the tests take each wallet's account as opened and its age as answered (18 or over), to test everything else without opening them one by one. The rule that only the votes of wallets with an account count is tested with real accounts in `tests/test_solo_con_cuenta.py`, with the `real_accounts` mark.

## Where each thing is

| File | What it does |
|---|---|
| `voteranking_indexer/migrations/` | The tables, in plain SQL. They are applied on their own at startup. |
| `voteranking_indexer/engine.py` | The rules: which vote counts, moving the free vote, positions, history and season snapshots. |
| `voteranking_indexer/catalog.py` | The network, the topics, their members and seasons. |
| `voteranking_indexer/store.py` | Stores what was read and answers the API's queries. |
| `voteranking_indexer/xaman_watch.py` | Xaman's notices and when to look at each signature request ([docs/AVISOS_DE_XAMAN.md](../docs/AVISOS_DE_XAMAN.md)). |
| `voteranking_indexer/chains/` | One adapter per chain; today, XRPL. |
