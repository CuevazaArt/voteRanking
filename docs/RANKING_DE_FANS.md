# The Fan Ranking

Here the one who climbs is the fan. It lives at `/fans`, and the card with each person's place also appears in Trove, with their trophies.

It is point 5 of the alpha review (December 21, 2026).

## What is decided and what is not

| Point | Status |
| --- | --- |
| It is optional for each fan | Decided |
| Money spent does not count | Decided |
| The place never gives the vote more weight | Decided |
| Whoever hides their votes is not exposed | Follows from the decision on the hidden vote |
| One single rule for the week that counts: saying "I'm staying with…" adds to "Steady" the same as in the missions | Decided on December 28, 2026: see "One rule for the week" |
| The three measures and their numbers | **Provisional**: a starting point, not measured |
| The points are calculated off the chain, when asked | **Provisional**, the same as the missions |
| The name "Fan Ranking" and the drawings | **Provisional**, until the block of texts and design |

## How points are earned

Each thing is worth one point. "All-around" is the sum of the three.

| Measure | One point for | What protects it |
| --- | --- | --- |
| **Visionary** | Each of the fan's own votes that is still in place, if at least 3 more people arrived afterwards and the candidate ended up higher | Its place before and its place now are looked at without counting the fan: nobody raises their favorite with their own vote |
| **Steady** | Each week (Monday to Sunday, UTC) in which the fan voted or moved their own vote, tapped "I'm staying with…" ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)) or wrote a message that is still in view | Many things in one week count once. Missing a week takes nothing away. It is the same rule as in the missions |
| **Good juror** | Each message that 3 people with a counted vote supported, and each newcomer the fan replied to | They count after 48 hours if the message is still in view, and up to 3 a day |

- **By season or all-time.** The season is the one shared by the most open rankings. Between seasons the all-time view is shown.
- **Ties:** the same place for everyone (1, 1, 3), as on the rest of the site. The podium never splits a tie.
- Whoever has no points yet does not appear. The top 100 are published.

The numbers are in `FanRules`, in `indexer/voteranking_indexer/fans.py`. Since everything is calculated when asked, a change also applies to what was already done. The Jury Room numbers come from `misiones.json`, so that there are not two different rules.

### One rule for the week

Until December 28, 2026 there were two rules for which week counts. In the missions, a week counted when the fan voted, moved their vote, wrote or tapped "I'm staying with…". In "Steady", the tap did not count. The decision of December 28, 2026 was to have one single rule: **the tap counts in the Fan Ranking the same as in the missions.**

- **One calculation.** `active`, in `indexer/voteranking_indexer/follows.py`, lists every time the fan came back: each vote of their own, each tap and each message in view, inside a topic or outside one. The piece Fill ([MISIONES.md](MISIONES.md)) and "Steady" count their weeks with that same list. Only the span differs: "Steady" by season counts from the day the season started, and Fill counts every week.
- **It only adds.** A week that already had a vote or a message counts once, as before. The week that is new is the one in which the fan only tapped. Nobody loses a point; a fan can move down a place only because another one moved up.
- **It applies to what was already done.** The points are calculated when asked, so the taps stored before this change count from the moment it is published. Nothing was converted or recalculated in the database.
- **What the table shows.** One more point. It never says in which topic the fan tapped, nor on which day: that stays with its owner. Whoever hides their votes is not in this ranking, so the count says nothing about them.
- **It is seen at once.** A tap that is stored discards the reader's saved copy of the table, like a vote does. A tap that stores nothing discards nothing.
- **An older difference is still there.** After a confirmed strike in the Jury Room, a fan's later messages stop counting for "Steady", and they still count for Fill. It was already like that before this decision, and it is not decided.

## No money

Boosts do not enter any calculation, neither the fan's own nor other people's. To know whether a candidate went up, the count is run again with only each person's own vote. Since December 27, 2026 the official order does the same ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.2). The test `test_money_moves_nothing` pays for ten Boosts and checks that the table stays the same.

## Only those who want to

- Nobody appears until they ask to, at `/fans` or in their account. Before asking, they see their points, the place they would have and what the others would see.
- The nickname, the avatar, the place and the points are published. It does **not** say who they voted for: the list "Where you got there first" belongs only to its owner.
- Leaving, hiding the votes or deleting the account removes the fan instantly. The site does not keep the table in the CDN and the reader discards its own.
- **Hidden vote:** switching it on takes the fan out of the ranking, and switching it off does not bring anyone back. The database does not allow both things at once (migration `0029`). To someone who has their votes hidden, the page shows their points only to them, and it does not say how many fans are missing from the table.
- The page asks search engines not to keep it, so that whoever leaves does not stay in their results.
- A banned wallet, or an account outside the Jury Room, does not appear.

The public response carries the address of each fan who joined, as already happens in the Jury Room: the avatar is drawn with it.

## One person, once

Wallets funded by the same account are a single person: they do not give each other points. The Testnet faucet funds everyone, so its address must be in `VR_FONDEADORES_COMUNES` (on the server). **Without it, after the funding accounts are read from Moderation, almost nobody would have Visionary or Good juror points.**

While building this, two earlier things were fixed:

- The supports in the Jury Room and the "Distill" mission did not respect that list either: once the funding account was read, five fans from the faucet counted as one. Reports still count by funding account, on purpose, so that nobody hides messages as a group.
- Replying to the conversation that a newcomer opened did not count as helping them, not in the "Help" mission either.

## To be confirmed

- **Lawyer:** today any account with an answered age can join, including ages 13 to 17. What is published is the same as what is already seen in the Jury Room plus their points; the age range never appears.
- The texts in Japanese, Korean, Portuguese and German are drafts without native review.
- **Size:** with 200 fans who vote on everything, the calculation takes less than a second, and with 500 about three. The reader's cache repeats it only when something changes. If it grows further, it will be better to store the points once a day.

## Where it is

- `indexer/voteranking_indexer/fans.py` and `tests/test_fans.py`. Routes: `GET /fans?by=&period=` (public) and `GET` and `POST /jury-room/account/fan-ranking` (its owner only). The week that counts is in `follows.py` (`active`), shared with the missions.
- `frontend/lib/fans.ts`, `components/TablaDeFans.tsx`, `MiLugarDeFan.tsx`, `MarcaDeMedida.tsx` and `app/[lang]/fans`.
- `frontend/navegador/fans.test.ts`: the page in Chromium, with accessibility and mobile.
- `frontend/lib/i18n/semana.test.ts`: the Fan Ranking and the missions name the same four things that make a week count, in the six languages.

When a fan on the list has opened their public page, their name leads to it ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md), switched off).
