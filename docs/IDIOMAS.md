# Languages

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**. A "proposal" that already competes is a **candidate**, and its "label" is the **card**.

The site can be read in six languages. Everyone opens it in their browser's language if it is one of the six, and otherwise in English. The language button in the header switches to any of them.

| Code | Language | Address |
|---|---|---|
| `en` | English (the base) | `/en` |
| `es` | Español | `/es` |
| `ja` | 日本語 | `/ja` |
| `ko` | 한국어 | `/ko` |
| `pt` | Português (Brasil) | `/pt` |
| `de` | Deutsch | `/de` |

Decisions of December 15, 2026: a language button with English by default and this list of six. The list was chosen by judgment, thinking of where there is more fan and crypto community; it did not come from a market study.

Decision of December 27, 2026: an address without a language opens in the browser's language, to remove friction for whoever arrives for the first time. It replaces the English by default of December 15. What is shown to the world is still written first in English ([TRADUCCION.md](TRADUCCION.md)).

> **The translations are drafts.** English is the base language: what is shown to the world is written first in English. The file `es.ts` is still the code's source dictionary, the one that defines the shape the others copy, because the texts were born in Spanish. The other five languages, English too, were translated in a single pass, had a polishing pass on December 15, 2026 and have not yet been reviewed by a native speaker. Before announcing the site in a language it is advisable that someone who speaks it goes through it. The specific doubts for that review are at the end of this page.

## How it works

- **One address per language.** Each page lives under its language: `/en/jury-room`, `/ja/jury-room`, `/de/topic/best-fruit`. The rest of the address is not translated (it is still `/jury-room`, `/search`, `/guide/wallet`). This way each language can be shared and search engines find it; each page declares its equivalents in the other languages (`hreflang`).
- **An address without a language opens in the person's language.** That is the bare domain, an old link or the QR of a vote (`/A` and `/B`). It leads to the same page, and the language is decided in this order:
  1. The one they chose with the button in that browser.
  2. The first of their browser's languages (the `Accept-Language` header) that is among the six, in their order of preference. Of a variant, the language is what counts: `es-MX` is Spanish and `pt-PT`, Portuguese.
  3. English, if none of them is there or the browser says nothing, as happens with search engines.
- **An address that already carries a language does not change.** A link shared in `/ja` opens in Japanese for everyone.
- **Nothing from the browser is stored.** Neither the region nor the internet address is looked at, and the browser's language only serves for that redirect, which no cache stores. It is decided in `frontend/middleware.ts`, with `idiomaDeLlegada` (`lib/i18n/idiomas.ts`).
- **The button remembers the choice.** On choosing a language it is stored in the cookie `vr-idioma` (one year; it only stores the language code). From then on the addresses without a language go to that language, whatever the browser says.
- **With an account.** Whoever signs in to their account in a browser where they never used the button moves to the language their account stores ([CUENTA.md](CUENTA.md), section 7).
- **The button** (`components/SelectorDeIdioma.tsx`) shows each language written in its own tongue and leads to the same page in the chosen language, along with whatever follows in the address (`?view=alltime`). It is a list of links inside a `<details>`: it works with a keyboard, with a screen reader and without JavaScript. Each option carries its `lang` attribute, the current one is announced as "current language", and it closes with Escape or by tapping outside. On tapping a language, the texts and the page start downloading at the same time (`components/idiomas/precargar.ts`) and the row says "Switching…" until it arrives. The same list (`ListaDeIdiomas`) also appears in Settings, the gear's sheet ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)).
- **The typeface.** The identity's two typefaces only carry the Latin alphabet. Japanese and Korean are shown with each person's system typeface (`--letras-cjk` in `app/globals.css`), without downloading anything else.

## Where the texts live

Everything in `frontend/lib/i18n/`:

| File | What is there |
|---|---|
| `idiomas.ts` | The list of languages and the logic of the addresses with a language. |
| `es.ts` | The source dictionary: all the site's texts, in Spanish. It defines the shape (`Textos`). |
| `en.ts`, `ja.ts`, `ko.ts`, `pt.ts`, `de.ts` | The same dictionary in each language. Each one brings its rules for plurals, ordinals and numbers. |
| `index.ts` | `textos("ja")` gives that language's dictionary. |
| `rico.ts` | The phrases with pieces inside: `"Va primero {lider}"`, `"Lee la {guia:guía de wallet}"`. Each language puts the marks where it sounds natural. |
| `comparar.ts` | Compares a dictionary with the source one; the tests use it. |

In the server pages the texts are requested with `textos(lang)`; in the browser components, with `useTextos()` (`components/Idioma.tsx`). Only the dictionary of the page's language travels to the browser: each language has its provider in `components/idiomas/` (one piece of JavaScript per language), and no browser component imports `lib/i18n/index.ts`, which brings the six (the tests in `lib/carga.test.ts` watch over it). Internal links use `<Enlace>` (or `useRuta()`), which keep the language. The errors of the forum and of the wallet travel as a code and are said with `useDecir()` (`lib/problemas.ts`).

## What is translated and what is not

**What is translated** is the whole interface: header and footer, home page, ranking page and its charts, the vote and the party, the page to share a vote and its image, The Galaxy, the search, the forum, the proposal cycle, moderation, the wallet guide, the identity page, the wallet's error notices, the descriptions of the drawings and the summaries for screen readers.

**What is not translated yet** is what is content, not interface:

- The titles and descriptions of the rankings, and the names of candidates, communities and dimensions come from the database just as they were written (today, in English, the base language). With the translation layer (`docs/TRADUCCION.md`) the reader sends them translated when there is a stored translation, and the site marks those that are automatic and not yet reviewed.
- What people write in the forum is shown in its original language, with a **Translate** button (`docs/TRADUCCION.md`).
- The sample data seen when the reader does not respond (`lib/demo.ts`).
- The notices of the forum's server: the server answers in English, the base language, with a code for each notice. Each language, Spanish too, says its own phrase per code (`foro.errores` in the dictionaries). A notice with a new code would be seen in English until it is added to the dictionaries.
- **The crypto phrases stay in English in the six languages** (decided on December 29, 2026): “Not your keys, not your coins”, “Few understand”, “To the moon” and the rest of the topic on the most iconic crypto phrase are written the way they are said. Each language keeps its quotation marks, and the descriptions are still translated. Migration `0160_frases_cripto_en_ingles.sql` corrected the ones already stored.
- The names of Xaman's menus in the guide are left in English in all languages, because that is how they appear in the app.

## To add a language

1. One line in `IDIOMAS` (`lib/i18n/idiomas.ts`): code, name in its own tongue and locale.
2. Its dictionary in `lib/i18n/`, copying `es.ts` and translating. Same keys, same `{marcas}`, same functions.
3. Its entry in `DICCIONARIOS` (`lib/i18n/index.ts`).
4. Its provider for the browser: `components/idiomas/<code>.tsx` (copying `es.tsx`) and its line in `components/idiomas/index.tsx`.

Nothing else: the routes, the button, the `hreflang` and the tests come from the list. TypeScript warns if the dictionary is missing something or has something extra.

## To change or add a text

It is changed in `es.ts` and in the other five dictionaries at the same time. If it is a new text, the build fails until it is in all of them.

## Tests

`npm test` (in `frontend/`) watches, among other things, that:

- each language has the same shape as Spanish: same keys, same marks in each phrase and functions that receive the same (`diccionarios.test.ts`);
- no text is empty or broken, or uses other people's registered trademarks;
- the titles fit on a phone and the description in a search result;
- there is a phrase for each error code of the forum and of the reader, and a description for each drawing;
- no language has been left with phrases in Spanish;
- the addresses with a language are built correctly, the browser's language is read in its order, and an odd cookie or header does not send anyone anywhere odd (`idiomas.test.ts`).

`npm run test:compilado` checks on the compiled site where each address without a language sends, and `npm run test:navegador`, the first visit and the button in Chromium (both in their `idiomas.test.ts`).

The tests do not judge whether a translation sounds right: that is decided by a person who speaks the language.

## Words that are said the same in the six languages

Agreements of the polishing pass of December 15, 2026, so that the six dictionaries say the same:

- **Whoever competes in a ranking is a "candidate"** (candidate, 候補, 후보, candidato, Kandidat), never a "member". The round at the start of each season is called on screen "Round for new candidates".
- **The chain reader is not named to the public.** It is an internal piece: the notices say "the site", "the count" or "the chain".
- **The "Today" view shows the season's votes in force.** When a text gives a total from that view it says "in the season", not "today".
- **The free vote is one per wallet and season in each ranking**, and that is what the guide says.
- **What says goodbye is a topic**, not a ranking ("Farewell of a topic").
- **The site speaks in the plural** when something fails ("We couldn't read your votes"), not in the first person.

## Names that are always the same

Decided on December 28, 2026, in the six languages:

- **Entering with the wallet has one name, "Connect wallet"**, everywhere. Connecting is one signature that also opens the account, so there is no second name for signing in. Whoever has to enter again reads "Connect again".
- **"Support" is giving XRP to the project. "Help" is the help page.** They are never swapped.
- **The network has two names: "XRPL" and "the ledger"** (es "el ledger", pt "o ledger", de "das Ledger", ja 台帳, ko 원장). "The chain", "on-chain" and "the network" are not used for it. "Blockchain" stays only where the wallet guide and the glossary teach the word. The practice network is "Testnet", and in Spanish "la Testnet".
- **In Spanish** a place carries its period, "5.º", and before "lugar" the short form, "1.er lugar". Where what a vote costs is said on its own, it is "Votar es gratis".

`frontend/lib/i18n/nombresDeLaRed.test.ts` and `frontend/lib/i18n/diccionarios.test.ts` guard them.

## How numbers are written

Decided on December 29, 2026:

- **Spanish** writes numbers the way the XRPL's own texts do: a point for the decimals and a comma for the thousands, "12,345.5".
- **XRP amounts** read the same in the six languages, "0.0015 XRP" and "1,000 XRP", so what the site says matches what the network's pages show. The text that a fan reads when signing does the same (`firma.py`).
- **The other numbers** in Portuguese and German keep the form of their language, "12.345,5".
- **Whoever types an amount** can use a comma or a point.

This is how numbers are shown to people. The network's data format has no thousands separator at all. The wallet formats its own numbers with the separators that the phone is set to, so there an amount can still show a decimal comma.

Everything goes through `frontend/lib/numeros.ts` (`escribirNumero` and `escribirMonto`), and a test rejects any number or amount written another way.

## Doubts for the native review

What the polishing pass left noted for whoever reviews each language. They are not confirmed errors: they are the points where a native speaker's ear is needed.

**The tagline, in the six languages**

- On December 21, 2026 "Rank what you love. Together, live." and "Ordena lo que amas. Entre todos, en vivo." were chosen. In Japanese, Korean, Portuguese and German it is a draft: 「好きなものを、みんなで、ライブでランキング。」, "좋아하는 것을 다 함께, 실시간으로 랭킹하세요.", "Ordene o que você ama. Juntos, ao vivo." and "Ordne, was du liebst. Gemeinsam, live.".

**The three phrases of the challenges**

- On December 27, 2026 "Who's with me?", "You in?" and "Same pick?" were chosen. In the other five languages they are drafts: the list is in [RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md).

**English**

- "Check the box" and the serial commas follow United States usage; confirm that this is the variant that is wanted.
- The party tone of the home page.

**Japanese**

- 「定着済み」 as the "consolidated" stage and 「グランドランキング」 for the grand ranking.
- 「応援」 serves at once for supporting a proposal and for supporting the project.
- 「ノミネート」 versus 「推薦」 (the form says 推薦理由).
- Titles in the plain volitional (投票しよう, 作ろう) and 「読むのは誰でもOK。」 next to the rest in です/ます.
- 「入れてから7日たつと動かせます」 and 「無料票を動かせるのは7日ごと」: whether they express the wait well.
- 「パペルピカド（切り紙飾り）」 and センパスーチル on the home page.
- 「銀河」 as the name of the map page and 「星系」 for the rankings (December 21, 2026).

**Korean**

- Particle after the candidate's name: "에" was left throughout the file; with characters the natural one would be "에게".
- Counter for candidates "개" (odd if the candidates are characters: "명").
- "오늘" as the name of the view that actually shows the season; perhaps "현재".
- "자리 잡음" and "큐레이션 중" as stage labels; "버림 / 버리기" for discarding a message.
- "응원하기" serves at once for supporting the project and for backing a proposal.
- "포셋(faucet)": confirm the term the Korean XRPL community uses.
- "은하" as the name of the map page and "항성계" for the rankings (December 21, 2026).

**Portuguese (Brazil)**

- "Temporada 1 rolando" and "Valeu" (colloquial) next to "Obrigado" on the support page.
- "movê-lo" and "abri-lo": correct, but somewhat formal for the party voice.
- "indicado / indicação" for a proposal; "curadoria" as a stage; "protocolo" for the reference number; "treino" for practice mode.
- "tópico" for thread and "denúncia" for report: they can sound strong in a fan forum.
- "Animações em andamento" as the button's state; "Limão" for the color lime.

**German**

- The vote button went from "Stimmen" to "Abstimmen" (two more letters): look at it in the row of candidates on a phone.
- "Kandidat / Kandidaten" in the generic masculine, while the roles are neutral ("Moderation").
- "Allzeit" as the name of a view; "Kuratierung" as a stage; "Folie" for each slide of the carousel.
- "Papel picado" left untranslated.
- "Knopf" versus "Button" and "Handy": register.
