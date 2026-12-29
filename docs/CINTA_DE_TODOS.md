# The ribbon of all the candidates, and the ribbon as a map

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

> **PROVISIONAL.** It was approved on December 23, 2026, first to see it and then to publish it in the alpha. What is in section 4 is still open.

## 1. What was asked for

- On December 21: an overall position with all the items on the platform, and seeing the ribbon up close and then from afar, to place each spot in the overall context.
- On the 23rd, among three options (everyone's ribbon, the champions' ribbon and a single votable ranking): in time all three, but first only everyone's ribbon. The other two are left for later.
- The same day the question came up of what happens when there are hundreds or even thousands of pieces on the ribbon. The proposal of the map was accepted: build it and show how it looks.

## 2. Everyone's ribbon (`/grand-ribbon`)

All the candidates on a single ribbon, the best on the left. **It is only for looking:** it is not a vote, it cannot be arranged and it does not change the count.

**The rule.** The votes of two rankings are not compared with each other: one can have ten times more people. Each candidate is placed by **the share of the votes of its own ranking** that it holds. One with 9 of 12 votes (75%) goes before one with 60 of 100 (60%).

- The same share shares a place. Shares are compared by cross-multiplying, without dividing (`lib/todos.ts`).
- The main rankings are included. Dimensions, the general ranking of topics and archived rankings are left out. Sibling rankings by region are added together, in the ranking that groups them.
- Whoever competes in two rankings appears twice, once for each.
- **Minimum of 10 votes** (`MINIMO`, in `lib/todos.ts`; approved on December 23). Until a ranking gathers them, its candidates do not take a place: they go in a separate stretch, "Few votes yet", with their share and their votes in view. That way the only vote of a ranking does not put its candidate at 100%, above everyone. The 10 counts the votes of the ranking, not those of the candidate.
- If nobody has a place yet, instead of the podium the page shows its three empty steps and the phrase that says what is missing.
- Those who have no votes go at the end, without a place.

The data comes from `GET /everyone` in the reader: the same current votes as each table. If the reader is older than this page, does not respond, or there is no vote at all, a **sample with invented votes** appears and the page says so. It only links to rankings that exist.

## 3. The ribbon as a map (`components/CintaMapa.tsx`)

With more than 24 pieces (`CABEN`, in `lib/mapaDeCinta.ts`) the ribbon becomes a map. `/grand-ribbon` and the theater's ribbon use it.

| | What is seen |
| --- | --- |
| **From afar** | The podium and stretches: from 4 to 10, from 11 to 100, from 101 to 1,000… With a thousand or with a hundred thousand pieces it is only a few stops |
| **Up close** | A stretch opened up into pieces. Only the ones in view and a few more on each side exist in the page |
| **Your votes** | Buttons that lead to each candidate the person voted for. Only that person sees them |
| **Ties** | Those who share a place go in a pile. Tapping it shows them 24 by 24 |
| **To get there** | Search by name, or type a place |
| **To move** (only in the theater) | The piece is chosen and the place is typed. The vote calculation says the same as in the short ribbon |

- With the keyboard, the stretch is a single stop: arrow keys, Home, End and Page keys move through the pieces. The screen reader knows how many there are.
- With a mouse, dragging also scrolls. Nothing forces anyone to drag.
- With the map the rivals do not fly: in the theater, the map appears already in place.
- The fan's own ribbon on the ranking page (`Cinta.tsx`) did not change: its rankings have 4 to 18 candidates.

**To try it with many** (invented candidates; the page says so and is not offered to search engines): `/grand-ribbon?sample=368`, `/grand-ribbon?sample=1000` and `/theater?pieces=1000`. Limit: 5,000. The theater one opens only for the admin since December 28, 2026 ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md), "Who can open the sample pages"); the two of the Grand Ribbon open for everyone.

## 4. Open, to be discussed

- **Small rankings.** With four candidates it is easier to hold a large share than with eighteen.
- **The name.** "Everyone's ribbon" is provisional.
- **From how many pieces** the ribbon becomes a map, and where the stretches are cut.
- The other two options: the champions' ribbon and a single votable ranking.

## 5. What is missing

- Trying it on real phones.
- The texts in Japanese, Korean, Portuguese and German are drafts without native review.
- The reader already has `/everyone`: with votes, the ribbon shows the real data. If the reader does not answer or there are no votes yet, the sample is shown, with its note.
- With thousands of real candidates it will be better for the reader to send the list in parts: today it goes whole in the page (about 200 KB with 1,000).
