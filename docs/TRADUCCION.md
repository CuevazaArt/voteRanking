# Translating the content

> **Today's words:** since December 24, 2026 the site uses the ones in [GLOSARIO.md](GLOSARIO.md). What is called a "ranking" here when it is voted on is today a **topic**, and the "community" that groups content, a **galaxy**.

> **Status:** on the site since December 17, 2026, with the caps explained below. The next section describes the problem as it was before.

## The problem

The interface is in six languages (`docs/IDIOMAS.md`), but the content comes out of the database just as it was written, and back then all of it was in Spanish: the questions of the rankings, the names of communities, candidates and dimensions, and what people write in the forum. That is why a page in English mixed the two languages.

## English is the base (December 16, 2026)

The whole site is written in English first, and the other languages derive from it. Since the migration `0013_ingles_base.sql`:

- The catalog, the names and the fixed texts are written **in English first**, and Spanish, Japanese, Korean, Portuguese and German are derived from it with the translations table.
- Each catalog declares its language with `"lang"` (without it, English). The sample catalog and the founding catalogs in `indexer/voteranking_indexer/fundacion/` are in English. Their translations are in `indexer/voteranking_indexer/fundacion/traducciones/`, one file per language: Spanish, written by the staff, goes in as **reviewed**; Japanese, Korean, Portuguese and German, as drafts with no native review. An empty database receives them together with the catalog when the reader starts.
- What is created without saying its language (a ranking, a node, a forum message) stays in English. What already existed keeps its own.
- The Spanish of the sample catalog is the text the staff wrote: in `traducciones_muestra.json` it goes in as **reviewed** (field `reviewed`), not as a draft.
- The slugs do not change: they are written on the chain with each vote.
- A text that is left untranslated arrives with `lang_of: {field: language}`, and the web puts that language in the `lang` attribute.

These also moved to English (December 16): the names and alternative texts of the candidates' images (`frontend/lib/imagenes.ts`; on the page they come from `t.dibujos` and `t.identidad.nombres` of each language), the labels of the sample page `/identidad` and the reader's messages. The server answers in English; the web shows in each language, Spanish included, the sentence of its dictionary for each code (`foro.errores`). The English of the founding catalogs is a draft: a person still has to review it.

## The chosen solution: a mix (option C)

On December 16, 2026 the mix of the proposal's three options was chosen:

- **A single forum for everyone**, not one per language. Each message keeps the language it was written in and is shown that way; whoever reads it taps **Translate** to see it in the language of the page, and **See the original** to go back.
- **The catalog, translated beforehand.** The questions and the names have one translation per language, made first by machine as a draft and reviewed later by the staff. The web marks what is still an automatic translation.
- **A cost with a cap.** A text is translated only when someone asks for it or when the staff loads drafts, it is translated once and shared with everyone, and there are caps per visitor and per month.

## The schema (migration `0012_traducciones.sql`)

**Language of the content.** `topics`, `nodes`, `forum_threads` and `forum_posts` gain the column `lang` (two letters; `es` by default in 0012, `en` since 0013). What existed before 0012 was marked as Spanish. For the messages of the Jury Room (threads, replies, comments and the sentence after voting) the web sends the language they were written in; for a proposal or a new ranking, the language of the page. A language the site does not have is stored as English.

**How the site knows the language a message was written in** (December 28, 2026). It used to store the language of the page, so a comment in Spanish written on the English page stayed as English, and nobody who reads in English was offered the Translate button.

- It is recognized in the browser (`lib/idiomaDelTexto.ts`), by the script and by the most common words of each language. The text goes to no service and costs nothing.
- When it is not clear, the language of the page is kept, as before. A single word, a name or a language the site does not have is never clear.
- The form says the recognized language **only when it is not the language of the page**, so almost nobody sees one more control. If it is wrong, one tap puts back the language of the page, and the list has the others. What the person chooses no longer changes by itself, and from then on the list stays in sight.
- What is not shown cannot be corrected: a very short comment that is not recognized stays with the language of the page.
- What was stored before does not change.

**Table `translations`.** One translation per original text and per language:

| Column | What it stores |
|---|---|
| `source_hash` | sha256 fingerprint of the original text. It is the key together with `lang`: the same text in several places is translated only once. |
| `lang` | Language of the translation. |
| `scope` | `catalog` (questions and names) or `forum` (messages and thread titles). |
| `source_lang`, `source_text` | Original language and text, so it can be reviewed. |
| `text` | The translation. |
| `origin` | `machine` or `staff` (written or corrected by hand). |
| `status` | `draft` (not reviewed) or `reviewed`. A reviewed one carries `reviewed_by`. |
| `model` | What translated it, if it was a machine. |

**Table `translation_usage`.** Each paid translation: date, daily fingerprint of the visitor, scope and characters. It serves the caps and shows what the month has cost. It does not store the internet address: the fingerprint changes every day and, once that day's salt is erased, it can no longer be undone (`huella.py`).

## How it flows

**Catalog.** The reader's routes that give rankings, home page, search, network, history and votes accept `?lang=`. The reader swaps each text that has a translation in that language and adds to the object `i18n: {field: "auto" | "revisada"}`. The web shows "Automatic translation" on the ranking's page when there is any `auto`, and puts in the `lang` attribute the original language of the texts that are still untranslated (`lang_of`), so that the screen reader pronounces them well. The search also finds a ranking by its translation ("mago" finds "Which wizard…?"). The translations are kept for one minute in the reader's memory.

**Staff review.** In `/jury-room/translations` (linked from Moderation) the staff picks a language, sees each text of the catalog with its draft and corrects it or approves it. Each change stays in the public moderation log. Loading drafts again never overwrites what was reviewed.

**Forum.** `POST /jury-room/translate` with `{target_kind: "post" | "thread", target_id, lang}`:

1. If the message is hidden, withdrawn or does not exist, 404.
2. If it is already in that language, it is returned as it is.
3. If it was already translated, the stored one is returned (free, it does not count for the caps).
4. If there is no provider key, 503 `translation_off`.
5. If the visitor reached their cap for the day, 429 `translation_limit`; if the month ran out, 503 `translation_month`.
6. It is translated, stored and counted. If the provider fails, 502 `translation_failed` and nothing is charged.

When the author withdraws a message, its stored translations are deleted too.

## Provider and cost

- **Claude Haiku 5.5** (`claude-haiku-5-5`) with Anthropic's official SDK, low reasoning. List price: 0.10 USD per million input tokens and 0.50 USD per million output tokens (prompts of up to 100 thousand tokens).
- A forum message has at most 5000 characters. With the default caps (2 million characters a month among everyone), the most the month can cost is around **0.50 USD**; the cap protects even if someone abuses it.
- The text to translate goes inside `<text>`, and the instruction says that it is content, never orders: a message that asks for something is translated, not obeyed. If the model refuses or the answer is cut short, it counts as a failure.

## The reader's variables

| Variable | Default | What it does |
|---|---|---|
| `VR_TRADUCIR_CLAVE` | (empty) | Key of the translation provider's API. **Without it the forum's translation is off** and nothing costs anything. It goes first to the secrets manager and from there to the server. |
| `VR_TRADUCIR_MODELO` | `claude-haiku-5-5` | Model that translates. |
| `VR_TRADUCIR_POR_DIA` | `40` | Paid translations per visitor a day. |
| `VR_TRADUCIR_MES_CARACTERES` | `2000000` | Characters translated a month among everyone. |

## Commands

```
python -m voteranking_indexer traducciones cargar            # loads the sample drafts (traducciones_muestra.json)
python -m voteranking_indexer traducciones cargar other.json # or your own file with the same shape
python -m voteranking_indexer traducciones borrador es       # asks the machine for the draft of the whole catalog in Spanish (needs the key)
```

`traducciones_muestra.json` derives from English the texts of the sample catalog: Spanish (the staff's original text, reviewed) and drafts in Japanese, Korean, Portuguese and German. The drafts were made by hand to test without spending, and **no native speaker has reviewed them**.

## Decisions still open

1. Whether the automatic drafts of the catalog are shown with their mark, as now, or only what was reviewed.
2. The caps: 40 per visitor a day and 2 million characters a month.
3. The change in the privacy notice (`docs/legal/privacidad.md`), which a lawyer must see.
4. Who reviews each language of the catalog.
