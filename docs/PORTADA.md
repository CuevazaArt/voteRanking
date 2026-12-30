# The home page

The main page of voteRanking. Built on December 14, 2026. Everything marked "provisional" is adjusted with experience: that was the agreement for starting.

## 0. What it opens with: a real topic and eight at the front

Decided on December 26, 2026: it opens with a real topic, instead of the sample contest that used to open the home page when no topic had a close race; and with eight topics up front, so that the first guests, who are XRPL people, find eight topics and not 43. The others stay open, further down, under "More topics".

On December 28, 2026 it was decided that the crypto phrases topic does not go at the front, and that the front carries the topics closest to the communities where the outreach starts, which are technical XRPL people. Today's eight, in their order:

| # | Topic | Why it goes |
|---|---|---|
| 1 | `best-consensus` | It is the debate of anyone who builds on a network; validator-list consensus is among its candidates |
| 2 | `most-elegant-crypto-idea` | Signatures, multisignature and Merkle trees are that audience's daily work |
| 3 | `worst-crypto-nightmare` | Scares known to anyone who uses a wallet, like forgetting the destination tag |
| 4 | `most-fearsome-bug` | It speaks to people who hunt for flaws |
| 5 | `best-programming-language` | The longest argument of the trade |
| 6 | `best-data-structure` | Fundamentals every programmer defends |
| 7 | `most-beautiful-algorithm` | The same, with classic algorithms |
| 8 | `tabs-or-spaces` | Four options: the quickest first vote |

The crypto phrases, the planets and the desserts left the front. They stay in the catalog and under "More topics", with their votes.

**The list is changed in one place only:** `TEMAS_AL_FRENTE`, in `frontend/lib/frente.ts`. They are the short names of the topics and the order matters. The home page, its theater, the alpha welcome and the sheet for choosing a topic all come from there. There is no need to touch data.

**Which one opens** (`temaQueAbre`, provisional): of the eight that can be voted on, the one with the most votes in the season; if they tie, the first in the list. If none in the list is open, the most voted of the others.

**What the theater tells**, always with today's votes (`lib/teatro/disputa.ts`):

| How the topic stands | Scene | What happens |
|---|---|---|
| Two at the top, very close or tied, with votes in the week | The duel | The two clash and the crown goes to whoever is ahead. With a tie, it stays in the middle |
| Nobody has voted | The parade (`lib/teatro/desfile.ts`) | Everyone passes by in order of name, the crown comes down to look for an owner, and it stays free |
| Only one has votes, or the first is far ahead | The parade | The crown lands on whoever is ahead |
| Three or more tied | The parade | A crown comes out for each one |
| The reader does not answer | There is no show | It says so and offers to try again (`components/TeatroSinDatos.tsx`). No vote is shown in the theater |

- No vote in the theater is made up. The sample lives only on the test page, `/theater`, with its sign; `?view=calm`, `none`, `one` and `tie` show the other moments. Since December 28, 2026 that page opens only for the admin, with the administration wallet connected; everyone else sees "page not found" ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md), "Who can open the sample pages").
- "They overtook each other twice" is counted vote by vote with the topic's history, not by days.
- Who wins is not seen until the show ends. A screen reader and anyone who has animations paused read it from the start.
- **The candidate strip** (`components/EligeFavorito.tsx`) goes above the stage: each candidate opens the vote sheet with that candidate already chosen. They go by name and not by votes, so as not to give away the result or give an advantage to whoever is already ahead.
- **The strip does not invite whoever already voted** in that topic, since December 30, 2026: instead of "Tap your favorite to vote" it says who their vote is with and whether they can move it now. Only its owner sees it, with their session, and it arrives after the page, so it does not delay it; with no session, or while it is not known, the invitation stays. The theater asks once for the strip and for the avatar on the stage (`useMiVotoEn`), and asks again when the vote changes. On the stage the label "You're with…" sits at the foot, on the left, next to Skip, since that same day: at the top it covered the day, the question and the name of whoever won. It shows during the duel or the parade and leaves when the scoreboard comes in, which writes in that corner; the strip above keeps saying it.
- On a phone, the topic and the strip fit on the first screen: the header takes one line and the tagline two large ones, since December 28, 2026. Below the tagline goes "New here? See how it works", which scrolls down to the welcome ([BIENVENIDA.md](BIENVENIDA.md)); whoever folded the welcome no longer sees it.

**Everything else waits behind doors with their names**, since December 28, 2026: the other topics, the trends, the Grand Ranking, the pulse and the party test ([PUERTAS.md](PUERTAS.md)).

## 1. What the Grand Ranking orders

Form **B** was chosen on December 14, 2026: **fans vote on which category matters most to them.**

- The competitors are the **categories** that have at least one topic hanging from them that is not a dimension: Astronomy, Desserts, Programming languages. Nothing else: the database rejects in the Grand Ranking any node that is not a category (migration 0034).
- The Grand Ranking is a topic like any other: it lives in the `voteranking` galaxy with the slug `grand-ranking`, and it has seasons, a movable free vote and paid votes with the same memo as always. Its order, as in every topic, comes only from the free votes. There are no new rules.
- Each category carries its own drawing, so the 25 can be told apart at a glance ([IDENTIDAD.md](IDENTIDAD.md)).
- Next to each category, the home page shows its most voted topic of the season and who is first in it, with a link.
- **Who enters:** every category starts at 0 votes. The founding categories enter together at the start of the season; a new category enters later, from the bottom. It enters automatically: every time any catalog is loaded (`seed`), or when a forum topic opens its voting (on closing its founding list), the reader adds to the Grand Ranking the categories it is missing (`catalog.sync_grand_ranking`). A forum topic that is still receiving proposals or being curated does not add its category, so that the home page does not show categories without candidates (decision of December 14, 2026).
- **Who leaves:** when all the topics of a category are archived, its **farewell countdown** begins (decision of December 15, 2026: the category leaves by itself when a countdown ends, perhaps with a farewell party). The countdown **starts at the instant of archiving**: it is stored in `archived_at` and the exit is calculated from there at that same moment (`catalog.archive_topic`, or the catalog with `"status": "archived"`), not when the Grand Ranking is recalculated. If for some reason it were calculated late, the category leaves at that moment, never in the past. While it runs, the category stays on the home page, it can be voted for and its row carries `leaves_at` (when it leaves); the archived topic, on the other hand, no longer receives votes from the moment it was archived (reason `archived_ranking`). When it ends, the category leaves the Grand Ranking automatically, no longer receives votes, and at that instant the positions of the Grand Ranking are recalculated and its history records that those below moved up, without waiting for the next vote. `GET /home` remembers it in `departed` for 24 hours (with its last place and its votes) for the farewell party. If one of its topics comes back before it ends, the farewell is canceled; a category that already left does not come back automatically. The duration is provisional (72 hours) and is changed with `VR_DESPEDIDA_HORAS`; it lives in `paradigma.FAREWELL_HOURS`. The visual and sound part of the farewell belongs to the visual and sound identity.
- **Ties:** with the same votes, the same place. Each row carries `rank` (the number that is shown: 1, 1, 3) and `tied`; `position` is still the unique order, which breaks ties by who arrived first. With everyone at 0 votes, everyone is in first place and without medals.
- The names of the galaxy and of the topic are in `indexer/voteranking_indexer/paradigma.py` (`SITE_GALAXY`, `GRAND_RANKING`). The slugs stay on the chain with every vote: they are not changed.

## 2. From B to C, season by season (proposal)

The request was to start with B and move forward in stages toward something like **C, champion of champions**: the first places of each topic compete. Each step needs approval and is decided with what the previous season shows.

| Season | What is on the home page | What is needed |
|---|---|---|
| 1 (Dec 2026 to Feb 2027) | **B**: the ranking of categories, each one with its leader. | Done in this version. |
| 2 (Mar to May 2027) | B, plus a gallery of **season 1 champions**: the first place of each topic at the close, taken from the season snapshot. It is only shown, not voted on. | Read the season snapshots (DATOS_EN_RED.md, 4.7) and show them. |
| 3 (Jun to Aug 2027) | **C in parallel**: a sibling topic in the `voteranking` galaxy whose candidates are the champions of the previous season, one per category. It is voted on the same way. B stays on top. | A topic whose members come from the snapshots; decide what happens if a category has several topics. |
| 4 onward | **C on top** at the start of each season, with B as the entry point for discovering categories. | Enough categories and votes for C to mean something (for example, eight categories or more). |

Open: if C mixes very different things (a wizard against a kaiju), it may be better to group by families of categories before the grand prize.

## 3. Rest and party levels (provisional)

| State | When | What is seen and heard |
|---|---|---|
| Rest | No votes in any topic in 10 minutes. | The bars breathe slowly and the leader glows a little. No sound. |
| Lively | There were votes in the last 10 minutes. | The color band at the top runs. |
| 1 · Spark | A vote arrives at the Grand Ranking. | The row that received it flashes. A short sound, if the interface sounds are switched on. |
| 2 · Wave | A category overtakes another that already had votes, or 10 votes or more arrive in 10 minutes. | The rows light up one after another, a burst of confetti and two notes. |
| 3 · Party | A new category takes first place, or the topic reaches 100 votes, 1,000 or every 1,000 more. | The topic dresses in gold, with cut-paper banners, confetti and a fanfare. |
| 4 · Grand party | Season close. | Reserved: the logic knows it, and when it is shown is still to be decided. |

- At most **one party of level 2 or higher per minute**: if another arrives sooner, it drops to a spark.
- Your own vote already has its party in the vote sheet (VOTO_Y_FIESTA.md); the home page does not celebrate it twice.
- The data is requested again every 15 seconds while the tab is in view (the same as the page cache). While a finger, the mouse or the keyboard focus is on a list that reorders, it waits, for up to three rounds, so that the button about to be tapped does not change places.
- The party sounds follow the sound button in the header, which for now starts switched on: nothing sounds until the first tap ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)).
- What happens at levels 2 to 4 is announced quietly to the screen reader ("Kaiju took 1st place").

## 4. Trends and carousel (provisional)

**Trend score** of each topic (the reader calculates it in `store.trends`; the site has a copy for the sample data in `lib/portada.ts`, with tests). The votes and the fans are those of the free vote: a Boost does not heat up a topic.

```
calor   = Σ votos × 0.5^(horas desde el voto / 24)
        + 2 × Σ fans distintos × 0.5^(horas desde su último voto / 24)
puntaje = calor × (1.5 si cambió el primer lugar en las últimas 24 horas)
        + 3 × (1 − días desde que se creó el ranking / 7)   ← first week only
```

The Grand Ranking does not enter the trends: it has its place at the top.

**Carousel:** the 6 trends with the highest score. Each slide lasts 4 seconds plus a share of 40 seconds proportional to its score, with a cap of 12 seconds. That way the strongest stays about 12 and the rest passes more briefly. The dots below are wider for the slides that stay longer.

### The countdown to the close

`components/CierreDeTemporada.tsx` and `lib/cierre.ts`. It says how much time is left until voting closes, with the date the reader sends (`season_ends_at` or `ends_at`). A topic without a date shows no countdown. It is attached to the home page theater, in the Grand Ranking, in each topic, in the vote sheet and in Trove. Its stages can be seen at `/parties` (admin only since December 28, 2026).

| Time left | What it says |
|---|---|
| More than 7 days | The days, discreetly |
| 7 days or less | Days and hours, with color; if it has not been used, "Your free vote is still waiting for you" |
| One day or less | Hours and minutes, in large type |
| One hour or less | Minutes and seconds, and that the vote counts at the time the network confirms it |
| The last 10 seconds | One marimba stroke per second, if the sound is switched on |
| Zero | "The season is closed" and the closing party, for whoever watched it arrive |

- The exact date is shown in UTC and, next to it, in the visitor's own time. Season 1 closes on March 1, 2027 at 0:00 UTC: February 28 at 6:00 PM US Central time.
- In the last two days it is corrected with the server's time (`/api/clock`), in case the device's clock is wrong.
- The screen reader only hears it when crossing one day, one hour, ten minutes, one minute and the close.
- Trove also says in how many topics the free vote is still unused.

## 5. Accessibility

- The carousel has previous, next and pause buttons, and dots to jump to each slide; all of them measure at least 44 pixels.
- It pauses when the pointer or the keyboard focus is over it, and when the tab is not visible. The left and right arrows change the slide.
- While it advances automatically, each change is not announced; when paused, the screen reader announces the new slide.
- With animations paused (by the header button or by the system's "reduce motion" setting) the carousel does not advance automatically, and there are no breathing bars, no confetti and no vibration; the leader is marked with its color, its crown and its border.
- Nothing depends on color alone: the leader has a crown and the place as a number.

The review with a browser, a screen reader and Axe is still missing; it is planned for the closed alpha.

## 6. Where each thing is

| What | Where |
|---|---|
| Provisional values (Grand Ranking and trend) | `indexer/voteranking_indexer/paradigma.py` |
| Grand Ranking categories | `catalog.sync_grand_ranking` (when loading catalogs and when a forum topic opens its voting), `catalog.sync_categories`, `"members_from": "categories"` in the catalog |
| Farewell of categories | `catalog.archive_topic` and `catalog.add_topic` (they start the countdown on archiving), `catalog.farewell_categories`, `engine.settle_retirements` (records the exit at its moment), migration `0007_despedida_de_temas.sql`; tests in `indexer/tests/test_despedida.py` |
| Home page and trends in the API | `store.home`, `store.trends`; `GET /home`, `GET /trends`; tests in `indexer/tests/test_portada.py` |
| Rest, party, score and carousel timings | `frontend/lib/portada.ts`, `portada.test.ts` |
| Grand Ranking in the site | `frontend/components/GrandRanking.tsx` (uses `VoteArena`), behind `PuertaDelGranRanking.tsx` |
| Requesting the data every 15 seconds | `frontend/components/PortadaAlDia.tsx` |
| Carousel | `frontend/components/TrendCarousel.tsx` |
| The topics at the front and which one opens | `frontend/lib/frente.ts`, `frente.test.ts`; they are shown in `frontend/components/AlFrente.tsx`; with the real catalog, `frontend/navegador/frente.test.ts` |
| Theater | `frontend/components/Teatro.tsx`, `EligeFavorito.tsx`, `TeatroSinDatos.tsx`; `frontend/lib/teatro/`, with `disputa.test.ts`; in a browser, `frontend/navegador/teatro.test.ts` |

## 7. Pending

- **Texts and titles:** written for the alpha on December 14, 2026, pending review. They live in `frontend/lib/i18n/es.ts` and, translated, in the other dictionaries in that folder ([IDIOMAS.md](IDIOMAS.md)), with tests in `diccionarios.test.ts`. The home page title no longer uses a name that is another party's registered trademark: the site's own texts do not use other parties' trademarks.
- The catalogs (another task): when they exist, their topics add their categories with `seed`.
- The grand party of the season close (level 4): when and how it is shown.

## Lists with no votes yet

Decided on December 28, 2026. A candidate with no votes has no place to announce: the row, the podium and the cards say "No votes yet", with no place, no "0 votes" and no race against others at zero. The race of a topic is told only between candidates that already have votes (`carreraConVotos` in `lib/rivalidad.ts`). The order of the list does not change, and the ribbon keeps its numbers because it is an order the person arranges.
