# Sibling topics by region

> Version 1, December 16, 2026. Built in the reader and in the site; no family has been loaded into the real catalog yet.

One topic can have **one sibling per region** and **one topic that groups them**. Each region votes among its own candidates, and the grouping topic shows the sum of all of them. Everything stays available to everyone: the region only decides what is shown first.

The idea dates from December 15, 2026: sibling topics and one topic that groups them. On December 16 the five choices below were accepted, as they were proposed.

## 1. The five choices

| # | Choice | What it means |
|---|---|---|
| 1 | The grouping topic **adds up** its siblings | It receives no votes of its own and has no seasons. Its table is the sum of its siblings' tables. |
| 2 | It adds up **vote by vote** | Every vote weighs the same, whatever region it comes from. A region with more votes weighs more; there is no averaging by region. |
| 3 | **One region per language** of the site | The regions are `region-en`, `region-es`, `region-ja`, `region-ko`, `region-pt` and `region-de`. The language in the address (`/es`, `/ja`…) decides which one goes first. |
| 4 | What already exists **does not change** | The earlier topics and votes stay the same. A family by region is created new in the catalog. |
| 5 | **One free vote per region** | Each sibling is a complete topic, with its seasons and its rules. A wallet has its free vote in each one, and all of them add up in the grouping topic. |

## 2. How it works

**In the database (migrations 0011 and 0036).** A topic can say which region it belongs to (`region_id`) and which main topic groups it (`main_topic_id`). The database guards the shape:

- A sibling has a region, its catalog is the one of the same galaxy as the grouping topic, and there is only one per region.
- The grouping topic has no region, is not a sibling of another topic and is not a dimension. Regions and dimensions do not mix.
- The grouping topic **has no seasons**: the database refuses to open one for it. And a topic that already has seasons cannot become the grouping topic, so no earlier topic changes role by accident.

**In the reader.**

- A vote payment addressed to the grouping topic does not count. It stays in the chain log with the verdict *rejected* and the reason `grouping_topic`, and the site tells the fan that voting happens in each region's topic.
- The grouping topic's table for today adds up the current season of each sibling that is not archived. The all-time table adds up the all-time totals of all of them, including the archived ones.
- A candidate that is in several regions appears only once, with the sum and with the breakdown by region.
- Fans are counted only once: a wallet that voted for the same candidate in two regions is one fan, not two.
- A tie is decided the same way as in each sibling: whoever entered the topic first, and then whoever received its first vote earlier.
- In the list of topics, the grouping topic's votes are the sum of its siblings. The search says which region each topic belongs to and which topic groups it. The grouping topic does not appear in the trends (its siblings appear there, which is where voting happens).
- In the forum, rounds of new candidates cannot be opened for it: they are opened in each sibling.

**In the site.**

- On the page of any topic in the family there are chips to jump between regions: first your region (marked "your region"), then "All regions" and finally the others.
- The grouping topic's page has no vote button. Instead it invites people to vote in each region, yours first. Its chart splits each bar by region, with a fixed color per region and a legend; the data table has one column per region.
- A sibling's page is a normal topic, with a line that says which region it belongs to and links to the grouping topic. After voting, "Keep voting" suggests the same topic in other regions, where the wallet has another free vote.
- The search puts the topics of your region first, then the ones that are for everyone and finally those of the other regions. Next to each one it says its region.

## 3. How it is written in a catalog

The grouping topic goes first and has no candidates or seasons. Each sibling says its region and which topic it belongs to:

```json
{
  "topics": [
    { "category": "frutas", "slug": "mejor-fruta", "title": "¿Cuál es la mejor fruta?" },
    { "category": "frutas", "slug": "mejor-fruta-es", "title": "¿Cuál es la mejor fruta?",
      "region": "region-es", "main": "mejor-fruta", "candidates": ["mango", "fresa", "guayaba"] },
    { "category": "frutas", "slug": "mejor-fruta-ja", "title": "いちばんの果物は?",
      "region": "region-ja", "main": "mejor-fruta", "candidates": ["mango", "kaki", "yuzu"] }
  ]
}
```

`python -m voteranking_indexer check archivo.json` warns if the region is missing, if the region does not exist, if two siblings share a region, if the grouping topic has candidates or seasons, or if regions are mixed with dimensions.

## 4. What is missing and what is still to be decided

- **Loading the first family into the real catalog.** Today there is none, so the screens of a family can only be seen with the sample data (the "desserts" family in `frontend/lib/demo.ts`, which appears in a local copy without a reader; the published site does not show that data). Which topic debuts the family and which candidates each region has is a pending decision.
- **The home page was not touched.** It was decided to leave it on hold. When a family exists, the "All rankings" list on the home page will show the siblings and the grouping topic as separate topics, without the "your region first" order, and the topic count of its category will go up. Ordering the home page by region is left for when the discussion about the home page is closed.
- **Choosing the region by hand.** Today the language in the address decides it. If a dedicated region selector is wanted, only `regionDeIdioma` in `frontend/lib/regiones.ts` changes.
- **The names of the regions** are the names of the languages (English, Español, 日本語, 한국어, Português, Deutsch). The translations of the new texts are drafts, like the others.

## 5. Tests

- Reader: `indexer/tests/test_regiones.py` (the shape in the database, the vote-by-vote sum, the repeated candidate, the vote rejected in the grouping topic, the archived sibling, the lists and the catalog checker). They run on GitHub against a real PostgreSQL.
- Site, logic: `frontend/lib/regiones.test.ts` and `frontend/lib/familia.test.ts` (the order of the chips, the chart series and the sum).
- Site, compiled site: `frontend/compilado/regiones.test.ts` starts the already compiled site and checks the pages of the sample family in Spanish, Japanese and Portuguese.
