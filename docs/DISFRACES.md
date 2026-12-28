# Neutral base and seasonal costumes

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**. A "proposal" that already competes is a **candidate**, and its "label" is the **card**.

Point 17 of the alpha review: the interface looked tied to a single country. Decision of December 21, 2026: **a neutral base, with seasons**. Night background, bright colors and confetti all year, without the symbols of one country; the decorations change with the time of year, and Verbena (the identity chosen on December 15) becomes one of the costumes.

Decision of December 22, 2026 (01:06 UTC): Verbena comes out twice a year, around May 5 and September 16. Before that it ran through all of September.

Everything in this document is **provisional and easy to change**: the dates, the names and the drawings await confirmation in the second review of the alpha.

## 1. What belongs to the base and what belongs to the costume

| Stays all year (the base) | Changes with the costume |
| --- | --- |
| The night background and the colors (`lib/verbena.ts`, `app/globals.css`) | The garland over the title of the main pages, the theater's garland and the vote party's garland |
| The two typefaces | The two lights in the sky and their specks |
| The brand mark: the podium with gems, the same as the site's icon | The colors of the band of your ribbon (Your Ribbon) |
| The contrast of all text | The frame of the proposals' drawings |
| Buttons, cards, charts and the rest of the parties | |

A costume **never** changes a text, a text color or where things are. A test watches over this (`lib/disfraces.test.ts`): the costumes' style sheet cannot touch `--text`, `--muted`, `--bg`, `--link`, `--gold` or `--tinta`.

## 2. The calendar

| Costume | When | What hangs | Language that feels it as its own |
| --- | --- | --- | --- |
| Confetti night (the base) | The rest of the year | Party bunting | None in particular |
| Winter lights | December 1 to January 6 | Colored bulbs that twinkle and snowflakes | German |
| Carnival | February | Streamers and eye masks | Portuguese |
| Cherry blossom | March 15 to April 20 | Cherry blossoms and petals | Japanese |
| Verbena | May 2 to 6 and September 13 to 17 | Cut-paper banners | Spanish |
| Harvest moon | October 1 to 14 | Full moon, persimmons and ears of grain | Korean |
| Halloween | October 15 to 31 | Bats, pumpkins and ghosts | English |

- Verbena comes out on its two decided dates. How many days it lasts was not decided: provisionally, it runs from three days before to one day after each date. A possible third date was left out, so as not to overdo it.
- The idea of the cycle comes from the proposals document: one festival for each language of the site, so that no country is "the normal one".
- The date is that of the person looking (the time on their device).
- Carnival and the harvest moon fall on different days each year; here they carry fixed, approximate dates.
- They are festivals told without religious content. **Still missing:** a review of each costume by a person from that culture.
- To change a date: `TEMPORADAS` and `GUION_DE_DISFRAZ` in `frontend/lib/disfraces.ts` (the test warns if they do not match) and the text `disfraces.fechas` in the six dictionaries.

## 3. How it works

1. The pages are built once and do not know on which day they will be opened. A minimal script in the `<head>` (`GUION_DE_DISFRAZ`) gives `<html>` the attribute `data-disfraz` before painting.
2. `frontend/app/disfraces.css` does the rest with that attribute.
3. The garland (`components/Banderines.tsx`, with the drawings from `lib/guirnaldas.ts`) arrives from the server with the base one; the style sheet hides it until the page puts on its own, so that the change is not seen.
4. With animations paused, the garland stays still, like everything else.

The drawings of the proposals and the emblems were traced as cut-paper sheets with a round window. That sheet belongs to Verbena. In the base and in the other costumes only the window is seen, as a **medallion** with a ring in the proposal's color. It is a crop done by style sheet on the same file: none of the 219 drawings was redone.

**The share cards** (the images seen when a link is pasted in social networks and messengers) always wear the base: party bunting, the brand mark with gems and the drawings as medallions. They do not change with the season, because a card pasted in a chat stays there for months.

## 4. The fitting room

In `/identity` there is a wardrobe ("The wardrobe") with the seven costumes. Tapping one puts it on **only in that browser** (`localStorage`, `vr-disfraz`), to see it without waiting for its season. "Back to today's costume" returns to the one for the date.

## 5. The theater's garland and the vote party's garland

Until December 23, 2026 they hung cut-paper banners all year, even though the base was already neutral. That day (22:06 UTC) it was decided that they change. Now both follow the costume that is on: party bunting in the base, bulbs in Winter lights, and cut-paper banners **only with Verbena**.

- They are the same hanging pieces from `lib/guirnaldas.ts`, carried to the canvas by `lib/fiesta/colgantes.ts`. With Verbena the usual cut-paper banners are drawn, unchanged.
- The party takes the costume when it starts (`disfrazPuesto()`) and does not change clothes halfway through.
- The bulbs twinkle slowly and never go out: they are not flashes.
- The vote party's garland is also the one for the thanks for a Support, the farewell of a topic and the close of the season: it is a single piece (`lib/fiesta/guirnalda.ts`).
- In `/parties`, party 4 ("Here comes the marimba") follows the costume because it is the same one that closes the theater. The other six are samples, await evaluation and keep their cut-paper banners.
- The help text of "Try the party" used to say that with animations paused no "cut paper" falls; now it says confetti, in the six languages.

### What was not touched

- **The piñata and the marimba.** They stay the same, as was decided. Point 45 of the review asks for ten times as many parties and piñatas.
- **The bank's animations** (`lib/escenas`): they stay in cut-out paper style.
- **The sound.** It stays the same; the proposals document suggested that each costume change the timbre. Nobody has heard the sound yet.
- **The dishes.** The proposals document noted that half of the dishes in the traditional food ranking come from the same cuisine. Changing them means changing the published catalog and needs a separate decision.
- **The internal names** of the variables (`--cempasuchil`, `--jacaranda`, `VERBENA`): they are not seen on the site. In `/identity` those colors are already called Gold and Violet.
