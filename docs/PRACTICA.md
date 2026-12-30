# Practice votes

**On the site it is on for everyone since December 29, 2026. In the code it comes switched off by default.** Without `VR_PRACTICA` in the reader, the site shows nothing about practice, the three routes return 404 and nothing is requested or stored.

> Decided on December 28, 2026: practice votes are tied to the fan's wallet and follow it from one device to another, instead of living in one browser. These rules can change at any time.

A practice vote lets a fan try voting before doing it for real. It is not signed, it costs nothing and it does not count.

## How it works

1. With the wallet connected, the vote sheet offers **Practice with X** below the real options.
2. One tap saves it. The sheet says who it is with, that it does not count, and that in a real vote this is where Xaman asks for the signature.
3. The topic's voting table shows a line with the fan's practice vote and a dashed mark next to the candidate. **No place and no number changes.**
4. In Trove, practice votes have their own section below the votes, with **Vote for real** and **Remove my practice vote**, which asks first like everything that deletes ([ACCESIBILIDAD.md](ACCESIBILIDAD.md)).

| Rule | Value |
| --- | --- |
| How many | One per wallet, topic and season |
| Changing it | At any time. The seven-day wait is only for real votes |
| Boosts | There are none in practice |
| When the season ends | They are no longer shown, and the hourly cleanup deletes them |
| Who can | Whoever has their account open and has answered their age, like the rest of the account |

Someone with no wallet cannot practice. Their pick is still saved in the browser, as before ([BIENVENIDA.md](BIENVENIDA.md)).

**It is announced before connecting** (decided on December 29, 2026). With practice open to everyone, one line in the vote sheet and in the wallet guide says that connecting the wallet lets the fan cast a practice vote. It goes away once the wallet is connected, and with practice switched off, or open only to a list of wallets, it does not appear.

## What it never touches

The table `practice_votes` is separate from `votes` and `chain_votes`. The count, the season tables, the missions, the Fan Ranking, the Piece Draw, "I'm staying with…" and the AI Panel do not read it. Nothing is written on the ledger. A test saves a practice vote and checks that the public routes, and the fan's own votes and missions, answer exactly the same as before.

## What is stored and who sees it

The account, the season, the candidate and the time it was saved (migration 0140). Only its owner sees it, with their session. It is deleted with the account, when the fan removes it, or after the season ends.

## How to turn it on

1. On the server, `VR_PRACTICA=<your wallet>`: only that wallet sees it. With several wallets, separate them with commas.
2. `VR_PRACTICA=1` opens it to everyone.
3. Empty, everything switches off on restart and what was stored stays where it was until the season ends.

## The other practice

A site without a Xaman key (development) still has its own **practice mode**: a made-up wallet and votes kept in that browser (`lib/practice.ts`). It is a different thing and the two never appear together. Neither is `VR_FORUM_PRACTICE`, the sign-in without a signature that only exists in development.

## Where it is

- **Reader:** `practice.py`. Routes `GET` and `POST /jury-room/account/practice` and `DELETE /jury-room/account/practice/{topic}`; the three answer with the whole list. `GET /jury-room/me` says `practice_votes`.
- **Site:** `components/Practica.tsx`, `components/usePractica.ts`, `lib/practica.ts`, `app/practica.css` and the texts in `lib/i18n/practica/`.
- **Tests:** `tests/test_practica.py`, `lib/practica.test.ts` and `navegador-cuenta/practica.test.ts`, which takes the screenshots.
