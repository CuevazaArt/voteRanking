# The collectible missions

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Fourteen pieces that start as a sketch and grow when the fan follows topics week after week ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)), with what the fan does in the Jury Room, and with the fan's own votes that the fan goes to read on the ledger. They live on the fan's shelf, at `/trove/missions`, a tab of Trove ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)). The season seals and the topic stamps are the tab next to it, `/trove/trophies`. `/missions` redirects permanently.

It comes from points 9, 14, 15 and 37 of the alpha review (December 21, 2026).

## What is decided and what is not

| Point | Status |
| --- | --- |
| **The pieces reward following and taking part, not voting in many topics** | Decided on December 27, 2026: see [SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md) |
| Boosts no longer add to any piece. This replaces the rule that paying only speeds things up | Decided on December 27, 2026 |
| Up to three topics per week count | Decided on December 27, 2026 |
| One single rule for the week that counts: the "I'm staying with…" tap counts in the Fan Ranking the same as here | Decided on December 28, 2026: see "How a piece grows" |
| One own vote per ranking and season, with no limit per day, as it already was | Decided |
| The Jury Room adds progress in the missions and never votes | Decided |
| When the season closes: a seal and the image of the whole shelf. What is earned is not taken away | Decided |
| **Progress is calculated off-chain**, from the votes and the messages the reader already stores | **Provisional: it still has to be confirmed on seeing the preview** |
| All the numbers (`misiones.json`) | The table approved on December 27, 2026, calculated with a simulation and not measured with fans |
| The drawings, their movement and their tune | Made on December 22, 2026 (point 8). **The style is confirmed on seeing them**: see "The art" |
| **The evolution is secret and each piece has its own number of stages** (from 4 to 9) | Requested on December 22, 2026: see "The secret" |
| **Between one evolution and the next, at least about 5 votes** | Requested on December 24, 2026. Since December 27, the brake is the week: see "The pace" |
| **The reading test**: the fan reads their vote on the ledger and recognizes its number. Each vote, once; it only makes its piece grow, with no tickets for any draw; in a new branch | Decided on December 26, 2026: see "The reading test" |
| The number is chosen among three, it is not typed | Decided on December 26, 2026 |
| That the question rests for one hour after a miss; the name and the drawing of the key; how many stages it has | **Proposal: it still has to be confirmed on seeing it** |

**Why off-chain, until it is confirmed.** There is no token of our own and NFTs are on hold, so on XRPL there would be nowhere to put a piece. The votes, however, are on the network: their owner can check a piece made with votes by redoing the count with them and with these rules. The Jury Room pieces depend on our data. If a piece is stored on the network later on, today's calculation would serve to know who gets which one.

## How a piece grows

Each piece collects **steps**. With a certain number it moves to the next stage. **Each piece has its own number of stages, from 4 to 9**, and none goes at the same pace as another: see "The secret".

- The measure is **a topic's week**: the first three topics the fan followed each week count. Boosts give no steps.
- Up to 10 steps per day and piece come in (UTC). The extra ones **are not lost**: they come in on the following days, and the page says how many are waiting.
- The first vote opens the five branches at once. In each branch, the next piece opens when the previous one reaches its third stage. What was done before it opened already counts.
- The page **does not say how many steps are missing or how many stages are left**: it gives a hint without numbers ("Something is stirring…", "It's getting restless…", "It's about to change!"). There are still no random boxes, no deadlines for losing something and no reward for sharing: what counts as a step is written on each piece, and with the same steps the same thing always happens.

| Branch | Piece | What gives a step |
| --- | --- | --- |
| Root | Evolve | Each topic followed in a week |
| Explore | Arrive | Each topic the fan followed for two weeks in the same season |
| Explore | Complete | Each topic the fan followed for four weeks in the same season |
| Explore | Open | Each galaxy where the fan followed a topic, once per season |
| Back | Climb | The fan's favorite moves up **because of other people's votes**, once per topic and season |
| Back | Repair | Each week the fan followed a topic and stayed with their favorite even though it was not first |
| Back | Build | Another person's proposal that the fan supported and that was approved; the fan's first two supports in each round count |
| Back | Sculpt | Closed for now: meant to count the ribbons a fan arranges, once it is decided how that counts (see "The closed piece") |
| Community | Distill | A message that is still visible after 48 hours and that 3 different people with a counted vote supported |
| Community | Help | Replying to someone whose account is 14 days old or less, also by answering the conversation that person opened; each person counts once, at 48 hours |
| Community | Design | A candidate the fan proposed and that was approved |
| Come back | Fill | Each different week with a vote, a tap or a message. It is not a streak: being absent erases nothing |
| Come back | Cook | Each day with a vote, a tap or a message in the first or the last 7 days of a season |
| Ledger | Read | Each own vote the fan went to read on the ledger, only once per vote |

How many steps each stage of each piece asks for is in `misiones.json` (below) and not in this document, on purpose.

**One rule for the week** (decided on December 28, 2026). The weeks that Fill counts are the same ones that give a point in "Steady" in the Fan Ranking ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)): a week counts if the fan voted or moved their vote, tapped "I'm staying with…" or wrote a message that is still in view. Before, the Fan Ranking did not count the tap. Both read the same list, `active` in `follows.py`, so there are not two rules to keep equal.

### The closed piece

There are fourteen pieces and one of them, Sculpt, cannot be started today. The decision of December 28, 2026 was to keep saying "Fourteen pieces" and to mark that piece instead of counting thirteen:

- In the tree it carries the label "Closed for now" next to its name, and its line says why it is closed and what opens it: it is meant to grow when a fan arranges their ribbon in a topic, how that counts is not decided yet, and it opens once it is. The shelf shows the same label under its sketch.
- The label and the line are shown with and without an open account, in the six languages (`misiones.pieza.pronto` and `misiones.piezas.sculpt.como`).
- In the rules file the piece carries `"soon": true`, and the reader answers `state: "soon"` for it: it earns no steps and it never opens by itself. Opening it means taking that mark off and writing what gives it a step.

## The pace

On December 24, 2026, after voting several times from a phone, it was seen that the pieces changed form too soon, and the request was for at least about 5 votes between one evolution and the next. That day the votes each form asked for were spaced apart. With the new measure, the brake is the week:

- **A piece changes form at most once a week**, and **at most two pieces change in the same week**. A piece that has already earned its form and is waiting loses nothing: it changes on Monday at 00:00 UTC, in the order of the tree, and the page says so without telling what is coming.
- **Being born does not wait in line.** The first vote opens the five branches at once, as before. The week in which a piece is born already counts as its change.
- **What was already seen stays**, because what is earned is never taken away: whoever was ahead under the earlier count keeps their forms, and the piece waits without changing until its steps reach what the next form asks for. A test guards this with an account that had already voted (`test_the_new_count_takes_nothing_from_who_already_voted`).
- **How long it takes.** Whoever follows three topics a week finishes Evolve in 14 weeks; before, with eight topics at the front, it was 66. It is a calculation, not a measurement.

**Which order Climb and Repair come from.** They read each candidate's place in `position_history`, the same order the site shows. It is the official order, which comes only from the free votes (migration 0120): a Boost does not move anyone up (`test_a_boost_lifts_nobody`).

## The reading test

Decision of December 26, 2026: anyone can look up the ledger if they want to, and it is worth encouraging that so the technology is adopted; the mission rewards legitimate participation and discourages taps made carelessly or mechanically, without taking part. The reading test that was chosen is the one in which each vote counts once, which only makes its piece grow, in a new branch and built before the witness of the close.

**What the fan does.** In Trove, each favorite with an unread vote carries the button "Read it on the ledger". It opens a sheet with three steps: see in a drawing where the number is, go to that payment in the public explorer, and choose its ledger number among three. If it is the one that sealed that payment, the key takes a step.

- **Each vote counts once.** Moving one's own vote is not another vote: if the fan already read it, it stays read even though it now lives in another payment. Only own votes count: a Boost can be looked up on the ledger, but it does not make the key grow.
- **No clock and no streak.** Each vote can be read at any time. Up to 10 steps per day come in, as with the other pieces, and the extra ones come in later.
- **It gives no votes, no points in the Fan Ranking, and no tickets for a draw.**
- **The number is chosen among three**, as in the approved sample (December 26, 2026). The three appear after the vote is opened in the explorer from the sheet, and choosing does not answer: the fan has to tap "Check it", so that an accidental tap costs nothing.
- **A miss takes nothing away, but the question rests for one hour** (`reading_rest_minutes` in `misiones.json`), for all of that fan's votes. The key keeps its steps, the vote can be read later, and during the rest the fan can keep going to the explorer. Without a rest, with three options a person gets it right in one or two more taps without having read anything, and that would reward exactly the careless or mechanical taps. It is per fan and not per vote because, with thirty votes, trying one's luck on each would give ten steps in one pass. The hour is a starting value: it still has to be confirmed.
- **The numbers do not give themselves away.** The real one appears in any position, the others are within a few hours of it and never share its last four digits. They are the same every time the sheet is opened (with new ones each time, the one that repeats would be the right one) and they change after a miss. The sheet does not say which one it was.
- **What it does not prevent:** whoever taps at random gets it right one time out of three. With the rest, that gives one step every three hours on average to whoever insists every hour.
- **A program can also read the network.** The test separates whoever went from whoever only tapped; it does not claim to tell people from programs, and that is why it gives nothing worth hoarding.
- **A fan's AI assistant can read the number and bring it to the fan**, and the reading counts the same (decided). The one who chooses it on the sheet is the person. How to read it is in `/agents` ([AGENTES.md](AGENTES.md), section 2).

**The drawn guide** (December 28, 2026). When the mission was tested, it was seen that going to see the vote is unclear for someone who is not technical, and a guide with a drawing was chosen instead of showing the number inside the site. The first step of the sheet, before opening the explorer, carries a drawing of our own of the explorer's page, with the number circled (`components/GuiaDelLedger.tsx`).

- **It shows the place, never the answer.** The number in the drawing is made up (123456) and the guide says so. It does not depend on the vote being read.
- **It is where the explorer puts it.** On a screen narrower than 900 px, its data goes one item under another: send, destination, date and, right below, the ledger number. From 900 px up, the date and the number go on the right. The drawing changes at the same width.
- **It carries the name that person is going to see.** The explorer sets it according to the browser's languages, not the site's language: someone who reads voteRanking in English may find "Índice del Libro Contable". `lenguaDelExplorador` (`lib/explorador.ts`) repeats its way of choosing it. The explorer is available in English, Spanish, Japanese, Korean, French, Catalan and Burmese; not in Portuguese or German, where it appears in English. If the person changed it there, the site does not know: that is why the guide also says the place and the name in English.
- **It warns about the one that looks like it.** A few lines further down is the sequence number, also several digits long.
- **What knowing this is good for** is in the help, `/help#read-the-ledger-section`, where the sheet and the wallet guide lead: checking without depending on us, not falling for a fake screenshot, reading any payment on the XRP Ledger, and that there are other ledgers and other explorers. What concerns the future is stated as what we believe, without promising anything.
- All of this was read in the explorer's public code (version 1.5.0, December 28, 2026) and in the screenshots from a test computer. **It still has to be seen on a real phone.** If the explorer changes its page, `HABLA_DEL_EXPLORADOR` and the drawing are changed.

**What is stored.** Two new pieces of data per account: which of its payments the fan read and when (`fan_ledger_reads`), and when the fan last missed (`fan_ledger_misses`), both in migration `0039`. Only their owner sees them, the sheet says so right there, and they are deleted with the account. The number the fan chose, the vote on which the fan missed and how many times are not stored. That the fan opened the explorer is remembered only in that browser tab and does not reach the reader. Nothing is written to the network.

**If the Testnet is reset**, the earlier votes can no longer be read and stop adding, but the form the key already had stays, because what is earned is never taken away. If the same network is only read again, the fan's readings keep counting.

**What comes next in this branch: the witness of the close.** It was chosen too and it is not built. It hangs from the key: one more entry in `misiones.json` with `"after": "read"` and its drawing in `arte/ledger.ts`. It needs the fingerprint of the close published on the network.

It is in `missions.py` (`ledger_choices`, `read_vote`, `mark_reads`), `GET` and `POST /jury-room/account/ledger-reads`, `components/LecturaDelVoto.tsx` and `lib/lecturas.ts`. Tests: `tests/test_lectura.py`, `lib/lecturas.test.ts`, `lib/explorador.test.ts` (the names in the guide) and `navegador-cuenta/lectura.test.ts`, which takes the screenshots.

## The secret

Request of December 22, 2026: the evolution of the pieces is secret, because if it is known it loses its charm; and the number of evolutions is irregular, different in each piece (some with 9, others with 4, 7 or 8), so that it is a mystery.

What was done:

- **Each piece has its own stages**, between 4 and 9. How many there are is the length of its `stages` list in `misiones.json`; how each one looks is in `frontend/lib/misiones/arte/caminos.ts`. A test requires the two lists to have the same length.
- **The page does not show what is coming.** Whoever has not connected a wallet sees the fourteen pieces as sketches and nothing else. Each fan sees only the stage they are at: "4th form", without "of how many". The rungs under the piece are the ones it has already climbed; while it is not finished, there is one at the end that pulses, and nobody knows whether the next one is the last.
- **No bar and no step count**: a hint with three levels, and the piece itself gets restless when it is about to change.
- **When it is finished, the page does say so**: "Finished!", with its party. It is the only stage that looks like a party.
- **What is shared** is the piece as its owner has it that day: the card no longer carries the row with all the stages. Whoever shares decides to show off their own; nobody sees other people's.
- **The test page for the parties** (`/parties`) was public until December 28, 2026; since then it opens only for the admin ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md), "Who can open the sample pages"). The pieces that have already grown still appear there as shadows: the page is closed, but its code travels with the site's.
- **This document does not tell it either**: it does not describe what each piece turns into.

What is **not** truly secret: the repository is public, so whoever reads the code in `frontend/lib/misiones/arte/` can see the drawings and the lists. Keeping them outside the repository (a private store that the site reads when drawing) is a pending architecture decision, and it was not done.

To be confirmed: how many stages each piece has; that there is no bar and no numbers; that the page says so when a piece is finished; that the shared cards show the real drawing and not a shadow.

## Where the numbers are changed

In a single file: `indexer/voteranking_indexer/misiones.json`. The site carries a copy in `frontend/lib/misiones/reglas.json` to draw the tree even if the reader does not answer. Both are changed: a test fails if they are not equal. Because progress is recalculated, a change also applies to what was already done.

## What is earned is never taken away

The `fan_stages` table (migration `0024`) stores each stage its owner has already seen earned, with its date. It is a floor: if a rule gets stricter, someone withdraws their reaction or a message is deleted, the stage stays.

The seals already seen are stored the same way, in `fan_seals`. So, if the Testnet is reset and its votes are erased, the shelf and the seals are still there.

Both things are recorded when the person opens their shelf. What nobody has seen yet may never come to exist if the fact that granted it disappears first: a deleted message, or a reset of the Testnet.

There are two exceptions. When **the account is deleted**, the stages, the seals and the votes read are deleted too; if the person comes back, their shelf is calculated again with the votes that are still on the network and the messages they left. The other is a wallet banned for pretending to be many people ([SANCIONES.md](SANCIONES.md)): its votes do not count and its shelf appears empty. If the sanction is lifted, it comes back as it was. Whoever has a confirmed strike in the Jury Room keeps what is theirs, but from that day their messages no longer add to Distill, Help or Design.

## Seals

- **One per ranking** where the fan voted, with their most recent favorite.
- **One per closed season** in which the fan voted: how many rankings, how many votes and the shelf as it stood that day. The first one closes on March 1, 2027 at 00:00 UTC (February 28, 6:00 PM US Central time).

The seal is put together by itself once the close has passed; nobody has to run anything. The seasons are grouped by their closing date, because a new ranking is in its season 1 when the others are in another one.

## What others see

Nothing, except what the fan shares. Only its owner reads the shelf, with their session (`GET /jury-room/account/missions`); `GET /missions` gives the rules, which belong to everyone. Whoever has not signed in sees the fourteen sample pieces, with nobody's data.

- **The card appears only when it is asked for.** It is drawn with its owner's session, it is not stored in any cache and it carries the nickname and the avatar, never the wallet.
- **The link** leads to the ranking that made the piece grow, with `?piece=…&via=…`. It does not open anybody's shelf.
- **With hidden votes** ([VOTO_OCULTO.md](VOTO_OCULTO.md)), the card does not name the ranking and the link leads to `/trove/missions`. The card does say the piece and its stage: sharing it is the fan's decision.

On December 21 it was also chosen that the missions can be seen on the profile when the fan wants that. It is built and switched off ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)): the shelf has its own switch, and whoever looks sees only the forms the fan has already reached.

## The art

Request of December 21, 2026: each piece starts out very primitive and, as the fan votes, gains detail, complexity and maturity; it can even carry animation, sound, music or haptics.

### The five aspects

A piece matures by passing through five aspects. Not all pieces pass through all of them, nor do they stay the same time in each one: that depends on its path ("The secret").

| Aspect | How it looks | What sounds on tapping ♪ |
| --- | --- | --- |
| 1 Sketch | A few shapes in pencil, with their guide lines | A single knock on wood |
| 2 Paper | Paper cutouts without color, with their shadow | A few notes |
| 3 Color | The whole drawing, inked | Half the tune |
| 4 Life | More detail, and it moves | Almost all of it, and a clap |
| 5 Party | The mature piece, with sparkles. Only the last stage | The whole tune (9 notes), in two voices, with claps and a rattle |

Between one aspect and the next there can be an intermediate stage: it is drawn like the lower one and already shows half of what the upper one brings. That way a piece with nine stages changes a little each time, and one with four makes big jumps.

The piece does not only change technique: it **matures**, and ends up being something else. What that is, is not written here.

Choices of taste that **still have to be confirmed** (the pieces were already seen in the screenshots of December 22): the style of the five aspects, what each piece ends up as, and the tunes.

### Where it is and how it is changed

- `frontend/lib/misiones/arte/`: a list of layers per piece (`raiz.ts`, `explorar.ts`, `respaldar.ts`, `comunidad.ts`, `volver.ts`, `ledger.ts`) and the shared shapes and colors (`formas.ts`). Each layer says from which stage it appears (`desde`), up to which one (`hasta`) and how it moves (`anima`).
- `frontend/lib/misiones/arte/caminos.ts`: each piece's path, a list with the maturity of each stage (from 1 to 5, sometimes with a half). To give a piece more or fewer stages, this list and the one in `misiones.json` are changed.
- `frontend/lib/misiones/dibujos.ts`: turns the layers into strokes according to the maturity of the stage (pencil, paper or color). The page, the shelf, the moment after voting and the cards ask `trazosDePieza(pieza, etapa)` for the drawing: changing the layers is enough for the new art to appear everywhere.
- `frontend/lib/misiones/sonidos.ts`: each piece's tune, nine keys of the party scale. It is synthesized with the site's voices; there are no audio files.
- `frontend/app/arte.css`: the movements, the tree and the fan's moment. The colors come from the site's variables: a season costume changes them without touching the shapes.
- The tests (`lib/misiones/misiones.test.ts`) make sure that each piece has from 4 to 9 stages and that they do not all have the same number, that each stage looks different from the previous one, that the sketch is pencil only, that the paper carries no color, that no two tunes are the same and that no text on the site says how many stages there are or what they are called.

The movement is switched off with "reduce motion" and with the site's pause; when it is still, the piece looks complete. The tune plays on tapping the piece's ♪ button, and by itself only when a piece grows after a vote and the site's sound is switched on.

### The tree and the cards (point 37)

- **The pedestal matures with the piece**: graph paper for the sketch, a cutting table for the paper, the color of its branch, a halo when it has life and golden rays when it is finished. Below it go the rungs it has already climbed; the ones still missing are not painted.
- **The branches** carry their emblem (compass, shield, speech bubbles, returning arrow, open book) and a vine that is painted when the piece below has already opened. The trunk goes down from the root to the first two.
- **A piece's card** shows the piece as it is today and how many forms it has reached, without the earlier stages or the ones still missing. The ring of the medallion changes color with its aspect.

### Haptics: a plan, not built

On December 15 haptics were left for later, documented. What is proposed for the pieces, when it is taken up again: a short vibration on moving up a stage (20 ms), two when the piece comes to life (20, 40, 20) and the party pattern on finishing it (30, 50, 30, 50, 90, the same one as the paid vote). Today the only thing that vibrates is the vote, as before. None of this is in the code.

## What it does not do

- **It does not count whoever arrives through a shared link.** A new fact would have to be measured, and that changes the measurement permission and the privacy text ([MEDICION.md](MEDICION.md)). It is a pending decision.
- **Sculpt and the complete shelf** wait for the decision on what a fan's ribbon counts for ([CINTA.md](CINTA.md), section 2).
- **It does not notify** when a piece grows: it is seen on coming back ("Since your last visit, this grew", saved in the browser).
- Practice mode does not make pieces grow, because its votes live only in the browser.

## Where it is

- `indexer/voteranking_indexer/missions.py` and `tests/test_misiones.py`: the calculation and its tests.
- `frontend/lib/misiones/`: rules, art, tunes and logic without React, with tests. `premio.ts` says what a fan earned with a vote ([MOMENTO_DEL_FAN.md](MOMENTO_DEL_FAN.md)).
- `frontend/components/Misiones.tsx`, `Estanteria.tsx`, `Trofeos.tsx`, `PiezaDeMision.tsx`, `ArteDelArbol.tsx`, `TarjetaDeMision.tsx`.
- `frontend/compilado/misiones.test.ts` (the cards) and `frontend/navegador/misiones.test.ts` (the page in Chromium, with accessibility and mobile).

The texts in Japanese, Korean, Portuguese and German are drafts, like the rest ([IDIOMAS.md](IDIOMAS.md)).
