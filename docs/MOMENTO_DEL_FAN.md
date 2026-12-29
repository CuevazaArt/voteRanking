# The fan's moment: after voting

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

It comes from points 41 and 20 of the alpha review (December 21, 2026). From point 41:

When the vote ends, the user's avatar comes out on the stage or the piñata and joins the party; then what they won is shown, if they won anything, and last the Ribbon is presented.

And from point 20: the voter's comment and avatar near their choice, in the chart, the theater and the Ribbon.

It can be seen without voting on the test page **`/parties`**, section "After the vote", with invented data. Since December 28, 2026 that page opens only for the admin, with the administration wallet connected ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md), "Who can open the sample pages").

## What is decided and what is not

| Point | Status |
| --- | --- |
| The avatar joins the party and then what was won appears; after that, the Ribbon | Requested |
| The hidden vote ("Hidden on voteRanking") is respected | Decided |
| The exact order and the timings | **To be confirmed** |
| The short version from the fifth vote of the day | **To be confirmed** (it came in the proposal) |
| That the phrase to the favorite is a public comment of the ranking | **To be confirmed** |
| Who appears next to a candidate: the fan, and those who spoke for it in the comments | **To be confirmed** |

## The sequence

Everything happens inside the vote sheet, with the party on top.

1. **The party** starts when the vote is confirmed, as before.
2. **The avatar comes in** (at 1.6 seconds): it jumps onto the stage, under the spotlight, and hugs its favorite. Below it reads "Violet Axolotl joins the party for Merlin."
3. **What was won** (when the party is 62% through): the mission pieces that moved up a stage with that vote, each one changing from the earlier drawing to the new one. It does not say which stage it reached or how much is left until the next one: the evolution is secret ([MISIONES.md](MISIONES.md), "The secret"), and the new drawing is the surprise. If it is the fan's first vote in that ranking, the new stamp too. If a piece was finished, the party goes up a level instead of another one starting on top of it.
4. **A phrase for the favorite** (optional, behind "More" since December 28, 2026, [PUERTAS.md](PUERTAS.md)): a short field, "Say something to Merlin".
5. **Your Ribbon**, when the party ends ([CINTA.md](CINTA.md), section 5).

Rules:

- **It never says "you didn't win".** If no piece moved up, it shows the one that came closest to changing, with a hint without numbers ("It's about to change!").
- **Short version**: from the fifth vote of the day in that browser, the party lasts four seconds, with half the confetti, and the avatar and the prize arrive right away.
- **With animations paused** everything appears at once, without moving: it is information, not decoration. A tap or Escape cuts the party short and the prize appears immediately.
- **In practice mode** the avatar comes in the same way, and instead of the prize it reads that practice votes do not make pieces grow.
- **Without an open account** there is no shelf to read: the fan is invited to see it.
- When a piece grows and the site's sound is on, its tune plays ([MISIONES.md](MISIONES.md), "The art").

## How it knows what was won

The sheet reads the fan's shelf when it opens and again when the vote is confirmed (`GET /jury-room/account/missions`, with the fan's session), and compares the two (`frontend/lib/misiones/premio.ts`). There is nothing new in the reader or in the database. If the first read failed, a stage whose date is from minutes ago counts as won now.

What the fan already saw here is not announced again as new when they open their shelf.

**The preview of a pull request uses the published reader**, which does not have the missions yet: there the avatar comes in, but the prize does not appear until publishing to `main`. That is why the sample at `/parties` exists.

## The avatar and the voices next to the favorite (point 20)

| Where | What appears | Who sees it |
| --- | --- | --- |
| The table where votes are cast | The fan's avatar, attached to the image of the candidate they voted for | Only the voter |
| The table where votes are cast | The faces of up to three people who spoke for that candidate in the comments, a "+2" if there are more, and the latest phrase. It leads to the comment | Everyone |
| The stage of the vote sheet | The fan's avatar hugging the favorite and, if they wrote one, their phrase in a speech bubble | Only the voter |
| The theater on the home page | "You're with Merlin", with the fan's avatar, if they voted for one of the two contenders | Only the voter |
| The Ribbon | The fan's avatar over their candidates (it was already there, [CINTA.md](CINTA.md)) | Only the voter |

### The hidden vote is not broken

Nobody appears next to a candidate for having voted for it. The **voices** come from the ranking's comments that choose to stand up for someone ([FORO_Y_CICLO.md](FORO_Y_CICLO.md), section 10): the writer decides to publish it, with their nickname. The fan's own avatar is painted with the state that the reader gives only to its owner.

**The phrase is public.** It is a comment of the ranking with the favorite marked. The field says so before sending ("It shows in this ranking's comments, with your nickname"), and it also warns anyone who has their votes hidden that this comment is visible. It goes through the same rules as any comment: reports, moderation and the Translate button. It can be up to 140 characters long.

The 20 most recent comments are read: the voices are the current ones, not a historical count.

## What it does not do

- **There are no avatars of other voters next to the candidates** apart from those who commented. Showing "three recent fans" who only voted would need a new permission ("show me") and a new read from the reader: it belongs to block 2 and is a pending decision.
- **The ECharts bar chart** further down has no avatars; the table where votes are cast has them, since it is the one that has each candidate's bars at hand.
- In the theater, practice votes do not count for "You're with…".
- It does not vibrate differently: haptics are still pending ([MISIONES.md](MISIONES.md), "Haptics").

## Where it is

- `frontend/lib/momento.ts`: the clock (when the avatar comes in, when the prize does, the short version). A test makes sure it matches the party (`lib/fiesta/voto.ts`).
- `frontend/lib/misiones/premio.ts`: what was won. `frontend/lib/voces.ts`: each candidate's voices.
- `frontend/components/MomentoDelFan.tsx`: the stage, the prize and the phrase. `Voces.tsx`, `TuLado.tsx` and `MomentoDeMuestra.tsx` (the sample at `/parties`).
- `frontend/app/arte.css`: how it looks.
- Tests: `lib/momento.test.ts` and, in Chromium, `navegador/momento.test.ts` (with screenshots on GitHub).

Not tested: a real account with Xaman, a real phone, the sound on a real device and the native review of the texts in Japanese, Korean, Portuguese and German, which are drafts like the rest ([IDIOMAS.md](IDIOMAS.md)).
