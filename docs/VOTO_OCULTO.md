# The hidden vote: "Hidden on voteRanking"

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Decided on December 21, 2026. One switch for the whole account, **switched off by default**. The vote counts the same, but the site does not say whose it is.

It is not called "secret" in any language, because it is not: on the XRP Ledger anyone who knows the address can see it. The switch says so right there.

## What changes when it is switched on

It covers the earlier votes and the ones to come. Switching it off shows them again.

It also takes the person out of the Fan Ranking ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)), because their points come from their votes. Switching it off does not bring them back: joining again is another decision of theirs.

With the public page and the challenges ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md), switched off), it switches off the parts that come from the votes and deletes the person's challenges and answers. They can challenge again, but only after reading that this vote will be seen.

| Where | What happens with the hidden vote |
| --- | --- |
| Tables, history, trends, home page, "The Galaxy" | Nothing: it counts the same |
| `GET /timeline` (the pulse of votes) | The point stays and `wallet` is empty |
| `GET /votes/{chain}/{tx}` | The verdict stays and `wallet` is empty |
| `GET /topics/…/history` | `tx_hash` is empty, because with it XRPL reveals the wallet |
| `GET /topics/…/wallet/{wallet}` | Only `hidden: true`: neither votes nor price, which would tell how many votes were paid for |

With Clean Count switched on, those routes answer this way for all wallets, and the history and the pulse are also given by day ([CLEAN_COUNT.md](CLEAN_COUNT.md), section 2).

What does **not** change, on purpose: the sanction of a banned wallet is still public ([SANCIONES.md](SANCIONES.md)), except with Clean Count switched on, and the team still sees the groups of wallets with the same funding account and how many votes they add up to, without the detail of who they voted for. A published Clean Count case says which candidate received the group's votes, added together, and not which wallets they were or what each one voted ([CLEAN_COUNT.md](CLEAN_COUNT.md)). In the Agents' League the votes are public when a topic lights up, but they belong to the agent's wallet: the owner appears only if they choose to, and if they have their votes hidden they are warned beforehand ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)).

The share images never carried the wallet of the voter: the "I voted for X" image names the candidate, and sharing it is each person's decision.

## The list of votes belongs only to its owner

This applies to all accounts, with the switch on or off:

- `GET /jury-room/account/votes` and `GET /jury-room/account/votes/{topic}` answer with the data of whoever opened the session, and of nobody else. They do not accept another address.
- `GET /wallets/{wallet}/votes`, which used to give that list to anyone, now answers 403 (`owner_only`) and the public sanction, if there is one.
- Which votes each person read on the ledger ([MISIONES.md](MISIONES.md), "The reading test") appears only in `GET /jury-room/account/votes`, and which numbers they choose between, only in `GET /jury-room/account/ledger-reads`, both with their session. No public read says it.
- The "I'm staying with…" tap ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)) appears only in `GET /jury-room/account/follows` and in `GET /jury-room/account/votes`, with its owner's session. It would say in which topics they voted, so no public read says it, not even the list of a draw. Since December 28, 2026 the Fan Ranking counts the week of a tap as one more point in "Steady": a number, without the topic or the day, and only for fans who asked to be there. Whoever hides their votes is not in that ranking ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)).
- `GET /jury-room/account/missions` gives the shelf only to its owner. With the hidden vote, the card of a piece does not name the ranking and its link leads to `/trove/missions` ([MISIONES.md](MISIONES.md)).

The home page no longer sends the address of the voter either: the chart does not use it.

## What it cannot cover

- **XRPL.** Whoever has the address sees the payments, each with its ranking and its candidate.
- **Connecting the dots.** The pulse shows the time of each vote. Someone who compares those times with the chain reaches the same answer they already had on XRPL.
- **What was already copied** before it was switched on.
- If the person deletes their account, the switch is deleted with it and their votes stop being hidden here.

## How it is built

`forum_members.votes_hidden` (migration `0021`). In `store.py`, `HIDDEN` and `VISIBLE_WALLET` are the only place that decides whether to say whose a vote is: **every new public read that carries the wallet or the payment of a vote must use them**.

The Fan Ranking also has a lock in the database: with `votes_hidden` switched on, `fan_ranking_at` has to be empty (migration `0029`).

The test `test_no_public_read_says_who_voted` goes through all the reader's sessionless reads by itself, including the ones that are added later, and fails if one says the wallet or the payment of someone who is hidden.

With the session, the site asks whether the reader announces it (`owner_votes` in `/jury-room/me`). With an earlier reader it uses the old route and does not show the switch.

If someone hides their votes and their session closes, the vote sheet asks them to sign in before offering them a vote: without knowing what they already have, it could offer as free a vote that no longer is.
