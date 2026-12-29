# Retention: what invites people to stay and to come back

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Before, when a vote was confirmed there were only three paths: share, vote again or close. Here are the six ideas that give a reason to stay on the site and to come back.

Request of December 15, 2026: add all the ideas of medium and small effort, and link each ranking to its conversation in the forum. One more idea, notices by email or notification, is left out: it needs a pending architecture decision (see "What is not here").

## What there is

| Idea | Where it is seen | What it says |
| --- | --- | --- |
| Rivalry | Above the table of each ranking; in the row of each candidate where I have votes; in the vote sheet, before and after voting; in Trove | How many votes a candidate is from catching the one above, by how much it leads, or that it is tied and one vote decides it |
| Next ranking | In the vote sheet, when the vote is confirmed ("Keep voting"). On wide screens it goes next to the confirmation, so that it is seen without scrolling; on a phone, behind its name, because "What's next" already suggests the first one ([PUERTAS.md](PUERTAS.md)) | Up to three invitations: the ranking of the topic that was voted for on the home page, the general one and the other dimensions of the same ranking, and what is trending |
| Conversation in the forum | On the page of each ranking ("Conversation" section), in the vote sheet and in Trove | The last three threads linked to that ranking and the door to the forum already filtered by it |
| Trove, in its votes | Page `/trove`, the first of its four tabs. It is reached from the person's avatar in the bottom bar and its button in the computer header ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), from the account sheet, from the summary of the table, from the vote sheet and from the footer | The rankings where the wallet has votes in force this season, how each favorite is doing, its rivalry and what changed since the last visit. With a button, the open rankings where the person still has to vote. And the invitation to defend their favorite |
| Missions | The `/trove/missions` tab | Fourteen pieces that grow by following topics ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)), with the Jury Room and the reading of one's own votes on the ledger, how much is left for each stage and the seal of each season ([MISIONES.md](MISIONES.md)) |
| Fan Ranking | `/fans`, the trophies tab (`/trove/trophies`) and the account sheet | The fan's place, if the fan wants to appear, and how much it rose since the last visit ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)) |

The phone header does not grow. In the computer header, Trove has its button next to the account.

## How it is calculated

All the calculation is pure logic with its tests, without React:

- `frontend/lib/rivalidad.ts`: a candidate's rivalry and the closest race in a table. A lone candidate, or a table without votes, has no rivalry.
- `frontend/lib/siguiente.ts`: which rankings are suggested and in what order, without repeats and without suggesting the one being viewed. The sample trends (when the reader does not respond) are not suggested alongside real data.
- `frontend/lib/misVotos.ts`: what Trove shows, practice mode and the comparison with the previous visit.

The texts are in the `permanencia` section of each dictionary (`frontend/lib/i18n`). The translations into English, Japanese, Korean, Portuguese and German are drafts, like the rest.

## The reader's new route

`GET /jury-room/account/votes?limit=100` returns, for the session's wallet, each ranking where it has votes in force in the current season: the wallet's status there and the table of that season. `limit` cuts only that detail, with 100 as the maximum (`MY_VOTES_MAX`); `voted` always lists all the rankings where it has already voted. It does not count the free votes that were already moved, or the closed seasons. `left_out_boosts` carries the paid votes that do not count because of the account's age, with the exact reason ([CUENTA.md](CUENTA.md), section 6).

The site calls it only from the browser, through the bridge, when someone opens Trove with their session, and does not cache it. At first it was a public route per wallet; since December 21, 2026 it belongs only to its owner ([VOTO_OCULTO.md](VOTO_OCULTO.md)).

## Your vote in the sheet, what is left and the invitation

Request of December 24, 2026. On voting for a second candidate it looked as if the charge was more than it should be: the sheet opened with the price of a Boost and left for the end, in small print, that the vote was already with another candidate. The request was to guide the fan on how they stand in each ranking where they have taken part, with a record, in their section, of what they have already voted on and what they still have left, and also to invite them to take part with quality in the Jury Room. The price and season rules did not change.

- **The sheet first says how your vote stands** (`EstadoDelVoto.tsx`): whether you already used it in that ranking, who it is with, from when it can be moved and how many Boosts you have. The Boost comes afterwards, as a secondary button, and it first says that it is paid support and that it does not change the ranking.
- **While the reader has not answered how you stand, the sheet offers nothing to sign.** Before, at that moment it offered the vote to someone who had already used it, and that payment would not have counted.
- **The votes in Trove are two lists** with their number and a progress bar: where you already voted and where you still have to (`PorVotar.tsx`), in the reader's order. The rankings that group their siblings by region do not count: there is no voting there.
- **A vote whose candidate withdrew stays in the list.** Before, that ranking disappeared and was counted as pending.
- **The invitation to the Jury Room** (`InvitacionAlJurado.tsx`) asks for a reason for the favorite of your latest vote, with three tips. If the favorite already has a best defense, it shows it so that you can support it or beat it; if not, it says that yours can appear next to the favorite. It leads to the ranking's comments with the favorite already chosen (`?defend=…#comments`). It also appears in the sheet, for someone who already has their vote there. **Someone who already gave their reason is not asked again**, not here, not in the sheet and not in the after-voting guide: the reader says which candidates of that topic the person already defended (`defended`, [COMENTARIOS.md](COMENTARIOS.md)). If the person moves their vote to another candidate, or withdraws what they wrote, the invitation comes back.
- The cap of 30, which was in the site and in the reader, was fixed: with 43 open rankings, someone who voted in more than 30 saw the list cut off and nobody told them how many were left.

It stores no new data: everything comes from the votes that are already on the chain and from the catalog. Tests: `lib/misVotos.test.ts`, `lib/vote.test.ts`, `indexer/tests/test_mis_votos.py` and `navegador-cuenta/estado.test.ts`, which also takes the screenshots.

## Seeing the vote on the chain

Request of December 21, 2026 (point 32 of the alpha review): that there be some link to explore the chain. Three links, each one where curiosity arises (`frontend/lib/explorador.ts`):

- **"See your vote on the ledger"**, when the vote is confirmed and on each favorite in Trove: the vote payment in the network's public explorer. In Trove the most recent payment in force appears (`last_tx`, which the reader sends in `by_candidate`). A practice vote has no payment and does not show it. While the person still has to read a vote there, "Read it on the ledger" goes in its place, which leads to the same payment and asks for its number ([MISIONES.md](MISIONES.md), "The reading test").
- **"See the votes on the ledger"**, on each ranking: the account that receives the votes. It does not appear with sample data.
- **"Curious?"**, in the wallet guide: the XRPL glossary and basic course, and the explorer. Since December 28, 2026 it also leads to the help for reading one's own vote there ([MISIONES.md](MISIONES.md), "The drawn guide").

The explorer shows the wallet's address and everything it has signed: a one-line notice says so before opening it. This has to be thought through again together with hiding the wallet and with the hidden vote (points 24 and 28 of the review).

## Privacy

- Each person's list of votes is seen only by its owner. The votes are still public on the chain, and ranking by ranking in the reader if the person does not hide them.
- "What changed since your last visit" is compared in the browser. The snapshot of how the favorites were doing is stored only there (`localStorage`, key `vr-mis-votos:{wallet}`); no server knows when the last visit was. Within the same tab the previous snapshot is kept, so that reloading the page does not erase the changes.
- In practice mode, Trove is built with the votes stored in the browser and does not call the new route.
- The `/trove` page asks search engines not to index it: without a wallet it says nothing of its own.

## The forum by ranking

`/jury-room?topic=…` shows only the threads linked to that ranking and says which one it is, with a link to see the whole forum. A conversation opened from there stays linked to the ranking; a proposal for a new ranking does not. The reader already knew how to link a thread to a ranking and filter by it: it did not change.

The "Conversation" section of each ranking does not appear when the forum has no server.

## What is not here

- **Notices** (when a favorite is overtaken or a season closes). Notifying outside the site requires an email or notification permission, a sending service and storing whom to notify: a pending architecture and privacy decision.
- **Comments on each ranking.** The "Conversation" section is the natural place for them; today it only links to the forum.
- **Rewards for participation milestones.** They are handled separately.
- **A record of a test with a real Xaman wallet on a phone.** The automated tests open Trove and the missions in a browser; what a person saw on a phone is not written down here for any of the six ideas.
