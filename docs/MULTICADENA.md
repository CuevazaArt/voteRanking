# voteRanking on several chains

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

> Decision of the founder (December 13, 2026): **a core ready for several chains, launching only on XRPL.** [Decided]
>
> This document explains what was prepared, what is missing and what risks adding chains brings. Earlier comparison in `COMPARACION-CADENAS.md`.

## 1. What "a core ready for several" means

- **Today only XRPL works** (Testnet and Devnet). No other chain is activated, and neither is Mainnet.
- The code no longer assumes that there is only one chain. Adding a new one means writing an adapter and a wallet, not rebuilding the system.
- The vote format is the same on all of them: community, ranking and candidate (`{"c", "r", "k"}`), see `DISENO.md` §3.

## 2. What was prepared in the code

| Piece | Where | What it does |
|---|---|---|
| Common vote | `indexer/voteranking_indexer/chains/__init__.py` (`ChainVote`) | A single format for a vote read from any chain |
| Adapters | `chains/__init__.py` (`ChainAdapter`, `REGISTRY`) | One reader per chain; the registry only has Testnets |
| XRPL | `chains/xrpl.py` | Reads the payments with a memo to the project's account, and says which is the last validated ledger (`latest_block`) |
| Testnet resets | `ingest.py` (`RestartWatch`) | If the network stayed behind the cursor for several rounds in a row, it was reset: the reader archives the votes it had read and resynchronizes by itself, the same as `resync`, and notes it in the log ([DATOS_EN_RED.md](DATOS_EN_RED.md), section 7). A new adapter must implement `latest_block` to have this |
| Whole copy | `ChainCopy`, table `chain_transactions` | Stores each of our transactions whole ([DATOS_EN_RED.md](DATOS_EN_RED.md), section 1 bis). `fetch_since` returns the votes and the copies |
| Store | `store.py` | Each vote stores its chain; one read cursor per chain |
| Configuration | `VR_CHAINS` in `.env` | Which chains to read; it rejects those that are not registered. Today there is a single node (`VR_XRPL_URL`), so the reader accepts a single chain and requires the node to belong to its network |
| API | `/config` and `?chain=` in `/topics/.../wallet/...` | Says which chains there are and counts the votes of a wallet on its chain |
| Chains on the site | `frontend/lib/chains.ts` | Name, family and smallest unit of each chain |
| Wallets | `frontend/lib/wallets/` | One connector per family; today only Xaman for XRPL. The base for other XRPL wallets is built and off ([OTHER_WALLETS.md](OTHER_WALLETS.md)) |

The [three rules for using the ledger](DATOS_EN_RED.md#1-bis-the-three-rules-for-using-the-ledger) also apply to any chain that is added.

## 3. How a chain would be added

1. Write its adapter in `indexer/voteranking_indexer/chains/` and add it to `REGISTRY`, only with its Testnet. Before reading two chains at once, give each one its own node (today `config.py` prevents it on purpose).
2. Add it in `frontend/lib/chains.ts` and, if it is from another family, its connector in `frontend/lib/wallets/`.
3. On Ethereum-type chains (Base, XRPL EVM, Ethereum and others), write a contract that receives the votes and **audit it** before using it with real money.
4. First resolve the open points of section 4.

A single adapter of the Ethereum family would serve several chains at once. Chains of other families, such as Solana, require their own adapter and wallet.

## 4. Risks and open points [Open]

- **Antispam across chains.** A person can have wallets on several chains. Today the free vote and the quadratic cost are counted per wallet **within its chain**, so with several chains a person could vote for free several times. It is the hardest thing to resolve before adding another chain. Ideas to evaluate: limit the free vote to one chain, link wallets from different chains to one same account, or accept the risk with a higher cost outside XRPL.
- **XRPL reserve.** The reserve of 1 XRP per account slows down the mass creation of wallets on XRPL. The other chains do not have that brake.
- **Fair cost.** The vote would cost a different amount depending on the chain. The cost would have to be set in a common measure, not in the unit of each chain.
- **Treasury.** There would be funds on each chain, with more accounting and more legal matters.
- **Goal of the project.** Adding chains dilutes the aim of growing the XRPL ecosystem.
- **Security.** Each chain and each contract adds points of attack.

## 5. What does not change

- Testnets only. The reader and the site reject Mainnet.
- No custody of funds and no keys in the repository.
- Big architecture decisions are consulted with the founder before they are built.
