# The Archive (El Archivo): past votes

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Point 44 of the alpha review (December 21, 2026): a historical lookup of all the previous votes.

The page is `/{lang}/archive`. It is called **The Archive** (El Archivo) by a decision of the same day. In Japanese, Korean, Portuguese and German it is アーカイブ, 아카이브, O Arquivo and Das Archiv: **drafts**, still missing the ear of a native speaker. It is reached from the footer of every page and from each ranking.

## 1. What it shows

- **The final results** of each closed season of each ranking: winner (or tie), full order, votes, Boosts if there were any (in their own column, without giving a place), fans and the fingerprint of the snapshot.
- **The archived rankings**, which no longer appear on the home page or in the search, with a link to their page.
- Filters by season and by topic, and pages of 24 results.
- From each result you can go to the chart of how that season moved and to all the seasons of that ranking.

The data are the snapshots the reader already took when closing each season (`season_snapshots`, docs/DATOS_EN_RED.md). Since December 21, 2026 there is also a separate copy for when the Testnet is reset (section 5, migration 0027).

**Today it is empty on purpose.** As of December 21, 2026 no season has closed: the first season of the 43 rankings ends on February 28, 2027 (UTC). Meanwhile the page says when the first result will arrive.

## 2. What is not kept today

| What | Consequence |
| --- | --- |
| The season that is in progress when the Testnet is reset | The season continues from zero and what it had so far does not appear here. Since migration 0038 its votes are archived in the database, without being shown (section 5). |
| The vote-by-vote chart of a preserved result | It is not shown. The final order remains; since migration 0038, the votes are in the archive and the chart could be rebuilt. |
| The snapshots can be redone | A vote read late, `rebuild` or a wallet banned afterwards change a past result, and its fingerprint. Publishing the fingerprint on XRPL is still open. |
| The names of that time | Today's names are shown. |
| Who withdrew in mid-season | It does not appear in the final order. |

## 3. An archived ranking

Its page stays open with its table, its charts and its seasons. It used to keep offering to vote, and the reader rejected that vote: now it says that it no longer receives votes and links to its past votes.

## 4. Where each thing is

- Reader: `indexer/voteranking_indexer/pasadas.py`, route `GET /past-votes`. An earlier reader answers 404 and the page stays in its empty state.
- Site: `app/[lang]/archive/page.tsx`, `lib/pasadas.ts`; texts in the `historico` section of each dictionary.
- Tests: `indexer/tests/test_historico.py`, `lib/pasadas.test.ts` and the accessibility tests.

## 5. If the Testnet is reset

Decision of December 21, 2026: keep the results separately.

When the Testnet is reset, the reader forgets everything it read from the chain and starts over (docs/DATOS_EN_RED.md). Just before that, in the same transaction, `engine.keep_results` copies to `saved_results` and `saved_result_rows` the result of each closed season that had votes, with its fingerprint and its fans, and to `saved_farewells` who ended on top in each archived ranking. Only counts per candidate are copied, the same as in the snapshots: **no wallet**.

- **What is shown.** The `past_results` view uses the snapshot of today's network; if it is missing or was left at zero, it uses the copy. A second reset does not overwrite what was saved with zeros.
- **How it shows.** `GET /past-votes` marks those results with `saved: true` and the page says so: their votes are no longer on the chain and the fingerprint cannot be checked there.
- **A manual `resync`** makes the same copy. If the network had not been reset, rereading it brings its votes back and its snapshot takes precedence.
- **The votes, one by one**, go somewhere else: `archived_votes`, which this page does not read. There the wallet of each vote is kept. Rule 3 on the use of the ledger ([DATOS_EN_RED.md](DATOS_EN_RED.md), sections 1 bis and 7).
- **A later ban** no longer changes a saved result: its votes are not there to be counted again.
