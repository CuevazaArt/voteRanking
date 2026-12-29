# The search

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Point 46 of the alpha review (December 21, 2026). It finds topics and characters by their name in any of the six languages, suggests while you type and forgives typos.

> **Provisional.** The choice among the three ways to grow (below) has not been made yet. This is the first one: it was built on what already existed, with no new service, no extension in the database and no migration.

## How it works

1. The site's server requests the network (`/network`) in the six languages and builds a **light list of names** (`lib/nombres.ts`). It lives 5 minutes in memory (`lib/buscador.ts`): searching does not wake the database, and a new topic takes up to that long to become searchable.
2. The browser receives it through `/api/names`, once per visit and only if someone touches a search box. The suggestions are produced right there, without sending what is typed anywhere.
3. The results page (`/search`) searches with the same code on the server and asks the reader for the details of what was found (`/search?q=…&ids=node:12,ranking:3`): what place it is in and how many votes it has. A reader that does not know `ids` ignores it; then the page says where it competes, without the place.

Without JavaScript, the search box is still a normal form.

## What it finds

| Case | Example |
|---|---|
| A name in a language other than the page's | "gato" on the English page: Cat, *also "Gato"* |
| Hiragana or katakana, full-width or half-width letters, with or without the long vowel mark | ねこ, ネコ, ﾈｺ |
| Korean with a half-typed syllable, without spaces or with only the initial consonants | 고야 → 고양이; ㅎㄹㅍㅌ → 해리 포터 |
| German with an umlaut, without it or with two letters | Käse, kase, kaese |
| Words in another order, and a ranking by its community | "dessert best" |
| Typos: one letter (two in long words) | "pyton", "octopsu" |

Near matches only appear **if nothing matches exactly**, and the page says so ("Nothing is called exactly…").

Next to each group the page says **how many rankings it has**: the ones that hang from it and, if it is a category or a class, also those where what is inside it competes, without repeats and without the archived ones. "Flowers" has no rankings of its own, but its flowers do compete. A community counts only its own. The site (`lib/nombres.ts`) and the reader (`store.search`) use the same rule.

What it does not do: Japanese written in kanji is not found by its reading (ねこ does not find 猫 if the stored name is 猫), it does not know nicknames and it does not search inside the forum.

## How much it can handle

Measured on December 21, 2026 on a cloud computer, with made-up data:

| Things in the network | List downloaded by the browser (uncompressed) | First suggestion |
|---|---|---|
| 373 real ones, in six languages | 56 KB (23 KB compressed) | instantly |
| 2,000 | 0.2 MB | 0.1 s |
| 10,000 | 1 MB | 0.2 s |
| 40,000 | 4.3 MB | 0.4 s |

The made-up names carry no translations; with them the list weighs about two or three times more. The comfortable limit is near **5,000 things**. When it gets close, it is time to choose:

- **A. This list in the browser** (what exists today).
- **B. Search in the database** with text similarity (`pg_trgm`, which our database offers). It grows much further and also works for the forum; it is slower, and weak with very short names in Japanese and Korean.
- **C. An external service.** The most complete option, with a monthly cost and another provider that sees the searches.

## Where it is

| File | What it does |
|---|---|
| `frontend/lib/busqueda.ts` | Folds the text, measures similarity and sorts. Pure logic; tests in `busqueda.test.ts`. |
| `frontend/lib/nombres.ts` | The light list and where each suggestion leads. |
| `frontend/lib/buscador.ts` | The list in the server's memory. |
| `frontend/lib/resultados.ts` | Joins what the site found with the reader's details. |
| `frontend/components/SearchBox.tsx` | The box with suggestions (ARIA combobox: arrows, Enter and Escape). |
| `indexer/voteranking_indexer/store.py` | `search(…, ids)`. |
