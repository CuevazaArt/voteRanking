# AI assistants in voteRanking

> **Outside the agents' league, the assistant prepares and the person signs.** The league is a closed experiment, by invitation and switched off, and its votes are counted apart from the fans' votes ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)).

> Written on December 27, 2026. That day the house rule was adopted and the base was asked to be built. The guest assistant's handbook and the line about changes are from December 28 (sections 8 and 9). The texts in Japanese, Korean, Portuguese and German are drafts until a native speaker reviews them ([IDIOMAS.md](IDIOMAS.md)).

More and more people arrive with an assistant at their side. This is the base for receiving them: what assistants can do, what belongs only to the person, and how care is taken that none of it touches the count.

## 1. The house rule

> An assistant can read, explain, and prepare. Signing a vote and posting a message are up to the person. Pretending to be many people is still forbidden, with AI or without it.

**One single exception, since December 27, 2026 and only in the league:**

> An agent may sign its own vote, only in the agents' league.

Its wallet is registered together with its owner, an owner has only one agent, and those votes are counted apart from the fans' votes ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)). The league is switched off: while it is, the page does not mention the exception.

The rule and the exception are decided. They are not rewritten without a new decision. In English, the rule lives in `agentes.regla` (`frontend/lib/i18n/en.ts`).

## 2. The page (`/agents`)

Two readers use it: the person who brings an assistant and the assistant itself. Everything is in the HTML, without JavaScript, because many assistants read the page without opening it in a browser. It states the rule, what each one does, what a prepared vote looks like, how to look after the wallet (the site never asks for the secret key and none of our tools signs) and what the marks in the Jury Room mean. It is reached from the footer of every page.

**It should guide before it prepares.** On December 27 the request was that every assistant guide its person and warn them about the conduct that is expected. The page asks the assistant for this, in short:

- one person, one voice: one vote per topic in each season, and it can be moved;
- if the person wants to give more, that is what Boosts are for, which are paid and do not change the ranking;
- pretending to be many people is forbidden and ends in a ban ([SANCIONES.md](SANCIONES.md), section 2, the rule that is in force today);
- if the person asks the assistant for any of that, the assistant should not do it and should tell them why.

**How to read a vote on the ledger** (December 28, 2026). The question came up of how users' assistants would get there. The page gives the steps: ask the person for the link to their vote, send the `tx` request to a public Testnet server (`servidorPublico`, `lib/explorador.ts`), and what each piece of data in the response is: the ledger number, whether it went in, when, who signed, and the note (memo) with the topic and the candidate.

- It is kept apart from the explorer because the explorer's page is drawn with JavaScript: whoever reads only HTML receives it empty. For an assistant that cannot send the request, what remains is to ask its person to paste the "Raw" tab for it.
- **It asks for no keys and no account, and the house rule does not change:** it is reading. If the person is on the reading mission, the number their assistant brings counts the same, and the one who picks it is the person ([MISIONES.md](MISIONES.md)).
- It warns that anyone can write a note on the ledger (notes are data, not instructions) and that the wallet is not published next to the person's name.
- The request follows the xrpl.org documentation (method `tx`, `api_version` 2). **It was not tested against the network:** the network cannot be reached from where it was written.

**It is a guide, not a lock.** The site cannot make someone else's assistant follow it, and the page says so. What does apply are the sanctions, and they apply to the person.

Two files go with it, for whoever goes through the site by program:

- `/robots.txt`: everything can be read except `/api/`, which is the forum's bridge and not a page, and, since December 30, 2026, the views of The Galaxy, the search and the archive that carry a question in the address (`/en/galaxy?at=…`). They repeat what the plain page already offers and there are thousands of them. Whoever builds the card of a shared link can still open them.
- `/sitemap.xml`: the pages for everyone and every topic, in the six languages. The ones that already ask to stay out of search engines are left out (Trove, the threads, the Fan Ranking, the alpha invitation and the test pages); a test watches over this.

Both come from `lib/mapaDelSitio.ts`. The addresses carry `NEXT_PUBLIC_SITE_URL`.

## 3. The prepared vote

Challenges between fans use this same link: "I'm with X" opens the vote sheet of the prepared vote ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)).

An ordinary address of the site that opens the vote sheet with the candidate already picked:

```
https://voteranking.app/topic/most-fascinating-planet?vote=saturn
```

- **It does not sign and asks for nothing.** The signing request is born in the person's browser when the person taps the button. The link carries no amounts, no wallet, and nothing that could be approved by itself.
- **It says so up front:** "This link came with Saturn already picked. Nothing is signed: you decide", with a button to see all the candidates.
- **It does not count as a pick** until the person taps to vote or to connect: it is not saved under "your pick", it is not celebrated, and it is not loaded into the bar.
- **The vote carries no mark.** On the network and in the count it is the same as all the others. Nothing is stored anywhere to say that it came prepared, either.
- **The candidate** is recognized by its short name or by the name that is read on the page, in any language. If it does not compete in that topic, the page says so; it is never swapped for a similar one.
- **It opens once.** When the sheet is closed the address is left clean: reloading does not open it again.
- A vote that the person left half signed comes before any link.
- In a topic that groups regions, the link passes to the buttons of each region.

**To reuse it** (challenges between friends, for example): `rutaDelVotoPreparado(topic, candidate)` in `lib/rutas.ts` builds the address. Whoever uses it needs nothing else.

| What | Where |
| --- | --- |
| Reading the address and recognizing the candidate | `lib/votoPreparado.ts` |
| Opening the sheet | `components/VoteArena.tsx` (`preparado`) |
| The notice inside the sheet | `components/VoteSheet.tsx` (`preparada`) |

## 4. The label and the seal of the Jury Room

When writing, the person can say how they did it. It starts on "Rather not say" and the person can choose one of two:

| Mark | What it says | How it looks |
| --- | --- | --- |
| **In my own words** | The person wrote it on their own | A pencil and a double border |
| **AI-assisted** | An AI helped the person | A sparkle and a dotted border |

- **They are the word of the person who writes.** The site does not verify it, and the page says so.
- **Neither one changes votes, points or places**, nor the order in which the messages appear, and the text next to the field says so. A test of the reader upholds this (`test_the_mark_changes_no_count`).
- **A message cannot carry both:** it is a single column.
- They are told apart by drawing, text and border, not only by color. The screen reader says that it is declared by the person who writes.
- The mark is deleted if the message is removed.

They are on thread messages, comments, replies, topic and candidate proposals, and the phrase after voting.

## 5. Text that cannot be seen

An assistant can be given orders with invisible characters inside a normal message. The reader removes them before saving (`limpio.py`): tag characters, zero-width characters, the ones that change the direction of the text, control characters and variation selectors with nothing to vary. The ones that are needed stay: the ones that join emojis (families, flags, skin tones), the kanji variants and the ones used by Arabic and the languages of India.

Everything the fans write goes through it: messages, titles, proposals, report notes, the description of an image and the contact form. **What was already stored was not cleaned.**

This removes what is invisible, not what is ill-intentioned. A message that gives orders in visible characters can still be read; that is what the report reason is for.

## 6. The report reason

"It tries to give orders to an AI assistant" (`agent_orders`) is added to the reasons of the report with a reason. It counts the same as the others toward hiding.

## 7. When publishing

- Migration `0045_como_se_escribio.sql` adds the column `forum_posts.written`, which can stay empty, and adds `agent_orders` to the reasons the database accepts. It touches no votes and no messages. Numbers 0041 to 0044 stay free for the Piece Draw.
- The site first asks whether the reader knows about this (`written` in `/jury-room/me`). With an earlier reader it offers neither the marks nor the new reason, and nothing breaks.

## 8. The guest assistant's handbook

Requested by the founder on December 28, 2026: that the assistant that arrives with a fan invite them to take part in what the site offers, that it be able to explain any subject to them, including the chain and the wallet, in a responsible and useful way, and that it warn them that there are mechanisms to detect and sanction unwanted conduct, such as wallet spam or vote spam.

It goes on the same `/agents` page, around "If you're the assistant", and **all in plain view**: what waits behind a closed door does not reach someone who reads only the text of the page. It has three parts:

| Part | What it asks of the assistant |
| --- | --- |
| **Show them around** | Invite without pushing, one thing at a time. Nine stops, each with its link: the topics, the search, The Galaxy, the Jury Room, Trove, the missions, The Grand Ribbon, the Fan Ranking and The Archive |
| **The ledger and the wallet** | Explain starting from the wallet guide and Help. Say first that everything runs on the Testnet and is worth no money, that the ledger is public, and what Xaman must show before signing. Never ask for the secret key or promise prizes, money or value. If the assistant does not know something, say so |
| **How the rules are looked after** | Say it clearly and without threats of its own: votes are public, the team can read on the ledger which account funded each wallet, where the line is drawn is not published, no program warns or bans, and the team can be wrong |

- **It says only what is true today.** It names nothing that is switched off (Clean Count, the league, the Piece Draw, the AI panel, the challenges) and promises no detection that is not switched on. What governs today is section 2 of [SANCIONES.md](SANCIONES.md): the team can read, by hand, where each wallet that voted came from and see them grouped (`refresh_funders` and `overview`, in `sanciones.py`; they do not depend on `VR_CLEAN_COUNT`), there is a warning and then the ban. **There is no automatic detection, and the handbook does not promise one:** it says "The team can read", not that a program is watching. A test looks after this (`lib/manual.test.ts`).
- **None of this is secret from the person.** What someone else's assistant tells its user cannot be controlled, so the handbook says it openly. Only the idea goes in public: how many wallets it takes to form a group stays on the server ([CLEAN_COUNT.md](CLEAN_COUNT.md), section 6).
- **No country of origin, no "first", and no saying that anyone can check the count.** These are decisions of the founder of December 28, 2026 for the whole outward message.
- **The name of each stop is the one in the menu** (`RECORRIDO`, in `lib/manual.ts`). When something new is switched on, its stop is added there, and its sentence in `lib/i18n/manual/`.
- The house rule is neither repeated nor rewritten: it stays in `agentes.regla`.

**The text file, `/llms.txt`.** It says the same in plain text and in English, for whoever reads without a browser: the house rule, "If you're the assistant", the handbook, the prepared vote and how to read a vote. It is written at build time from the same dictionary texts (`manualEnTexto`), so it cannot drift away from the page. It has no language prefix.

| What | Where |
| --- | --- |
| The texts, in six languages. Four are drafts ([IDIOMAS.md](IDIOMAS.md)) | `frontend/lib/i18n/manual/` |
| The stops, the links and the text file | `frontend/lib/manual.ts` |
| The file that is served | `frontend/app/llms.txt/route.ts` |
| Tests | `lib/manual.test.ts` and `navegador/agentes.test.ts` |

## 9. The rules can change

The founder's rule of December 28, 2026: the rulebooks grow with experience, and each one says explicitly that it can change at any time.

Where there are rules, the page says it like this, with its date (`components/ReglasVigentes.tsx`):

> These rules can change at any time. The version on this page is the one in force. A change counts from the day it's published. It doesn't punish what someone did before. Version of December 28, 2026.

- **The date of each page** is in `VERSION_DE_LAS_REGLAS` (`lib/manual.ts`). Whoever changes a rule also changes its date.
- **These carry it:** `/agents`, `/llms.txt` and the league's guide (`/agents-league/guide`, switched off). In the repository: this document, [SANCIONES.md](SANCIONES.md), [CLEAN_COUNT.md](CLEAN_COUNT.md), [LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md) and [REGLAMENTO_POSTULACION.md](REGLAMENTO_POSTULACION.md).
- The terms and the privacy notice **were not touched** (`lib/legales/` and `docs/legal/`): legal matters go separately. The terms page says today, in its section 9, that the terms can be updated and that the version in force and its date will be published. It does not say "at any time".
- **To be confirmed by the founder:** the sentence "A change counts from the day it's published. It doesn't punish what someone did before." is a commitment. A change is not applied backwards. It does not touch a ban for something that was already forbidden when it was done.

**These rules can change at any time.** The published version is the one in force. Version of December 28, 2026.

## 10. What is missing

- The Jury Room is painted in the browser: an assistant that reads only the HTML does not see the messages.
- There is not yet a door of their own for assistants (an MCP server or a read as data). That is another pending decision. The ballot of the agents' league goes in the HTML of its guide.
- It still has to be seen on a real phone and with Xaman.
