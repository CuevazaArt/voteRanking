# Forum and cycle

> **Words:** those in [GLOSARIO.md](GLOSARIO.md). What is proposed is a **proposal** until curation approves it; what is voted on is a **topic**.

> **Visible name.** Since December 21, 2026 the forum is called **Jury Room** (Sala del jurado), as decided: there the fan is the jury that proposes, discusses and defends their favorite. Here it is still called "forum", which is what part of the code calls it. Since December 24 its address is `/jury-room`; `/forum` redirects. See section 9.

voteRanking's own forum and the life cycle of each topic, from the proposal to the final list with its fingerprint on XRPL. Built in December 2026. What still has to be tested with the real Xaman is in "What is left to verify".

## 1. What was decided (December 13, 2026)

1. **Where it lives.** The forum is in the same Python service as the reader and the same PostgreSQL database. The site talks to it through a bridge at `/api/forum/...`, so the session is a cookie of the site itself (HttpOnly) and never ends up in JavaScript.
2. **Sign-in with a wallet.** The server gives a single-use challenge; the wallet signs it without sending it or paying; the server checks the signature and opens a 30-day session. **Since December 21, 2026, with Xaman the signature that connects the wallet is enough:** see [CUENTA.md](CUENTA.md).
3. **Moderation.** Roles: fan, moderation and admin. The admin is defined by wallet (`VR_ADMIN_WALLETS`) and appoints moderation. Publishing comes first and moderating afterwards: with 3 reports (from wallets with some age, see section 3) a message is hidden until someone reviews it; nothing is deleted, only hidden, and everything stays in a public log. There is a daily limit per wallet.
4. **What goes to the chain.** Only the SHA-256 fingerprint of the final list of each round, signed from Xaman with the project's account. The forum's content never goes to the chain. It is also rule 2 of the [rules for using the ledger](DATOS_EN_RED.md#1-bis-the-three-rules-for-using-the-ledger).

**Important correction:** there was talk of publishing the fingerprint with "a payment of 1 drop to itself", but XRPL rejects a payment to the same account. It is published with an **AccountSet with no changes** that carries the fingerprint in the memo. It only costs the network fee (about 0.00001 XRP on the Testnet) and changes nothing in the account; the reader rejects an AccountSet that changes something.

## 2. Minor decisions (provisional, adjusted with experience)

- **Curation:** 7 days after the 14 of proposal.
- **Daily limits per wallet:** 5 threads, 40 messages, 5 proposals, 20 reports.
- **Founding list:** it needs at least 2 approved candidates.
- **Rounds of new members:** they open by themselves when each season starts (from season 2 on), when someone visits the forum or the topic, not from the chain reader, so that the database can sleep.
- **Practice entry:** only with `VR_FORUM_PRACTICE=1`. Off by default and never on the published server. Without a signature nobody has team powers: the admin cannot enter this way, whoever enters this way is a fan in that session, and when practice is switched off those sessions stop being valid.
- Only signatures with the wallet's **master key** are accepted (no regular keys yet). On sign-in, the reader looks up the account on XRPL: it must exist and must not have the master key disabled.
- **Sign-in challenges:** one live per wallet (asking for another replaces the previous one) and a total cap, so that nobody fills the database by asking for challenges.

## 3. Firmer moderation (December 15, 2026)

The founder's decisions so that moderation does not depend on freshly created accounts or on a moderator who steps out of their role:

1. **Only reports with some age count.** A report adds to the threshold of 3 for hiding only if, at the moment of reporting, the reporter meets one of two conditions: their forum member has existed for **at least 7 days**, or they already have **at least one vote counted** by the reader (an accepted vote from that same wallet on that same chain). Reports from new wallets **are stored all the same**: moderation sees them in the queue (with how many do not add up), but they hide nothing by themselves. The rule is **provisional** and lives in the constants `REPORTER_MIN_AGE_DAYS` and `REPORTER_MIN_COUNTED_VOTES` of `forum.py` (and in `ForumRules`). The automatic hiding stays in the log with how many reports there were and how many counted.
2. **Pauses.** A moderator can pause fans. **Only the admin** pauses a moderator or lifts their pause; nobody pauses the admin. If someone from moderation tries, the server answers `admin_only` (or `is_admin` if it is about the admin).
3. **A paused moderator does not moderate.** While their pause lasts, in their session they count as a fan: they do not see the queue or what is hidden, do not hide, do not curate proposals and do not pause anyone (the server answers `muted`). In the team list they still appear as a moderator, with their pause. When the pause ends they recover their powers.
4. **Hidden proposals.** If the thread of a proposal is hidden (by hand or by reports), its name stops being shown to the public: in the topic's list of proposals it appears hidden, with no short name, no reason and no link to its thread; in the public moderation log, its entries are still there but without the name or the reason (which usually names it). The admin and the moderators still see everything. If the thread is restored, the name is seen again. The schema does not change: it is calculated from whether the thread is hidden.

Each of these actions (pauses, hidings, decisions) still stays in the moderation log, which is append-only.

## 4. The cycle of a topic

1. The admin creates the topic from Moderation, inside a category (if it is new, the admin also says its galaxy). **Round 1 (founding)** opens: 14 days to propose and 7 to curate.
2. Any fan with a session **proposes** candidates (a thread is opened for each one) and **supports** the ones they like. Proposing and supporting are free and do not touch the chain.
3. Moderation **curates**: it approves (with the short name the votes will use), merges duplicates or rejects, always with a public reason.
4. Once curation ends, the admin **closes the list**. The approved ones become candidates and the first season starts; the server stores the text of the list and its fingerprint.
5. The admin **publishes the fingerprint** from Xaman. The server checks the transaction on the Testnet and marks it as verified. Anyone can redo the fingerprint with the text of the list.
6. When each following season starts, a **round of new members** opens. Those who enter start from the bottom of the table.

## 5. Where everything is

- Reader: `indexer/voteranking_indexer/forum.py` (forum and cycle), `auth.py` (challenge and signature), `ciclo.py` (deadlines, fingerprint, review of the transaction), migration `0005_foro_y_ciclo.sql`.
- API: routes `/jury-room/...` in `api.py` (sign-in, threads, messages, reports, moderation, team, cycle, proposals, closing and fingerprint).
- Site: `/jury-room`, `/jury-room/thread/[id]`, `/jury-room/moderation`, the "cycle" section in each topic and the bridge `app/api/forum/[...path]/route.ts`.
- Comments in each topic: they live in the forum as one thread of type `comments` per topic (docs/COMENTARIOS.md).
- Tests: `indexer/tests/test_foro.py`, `test_auth.py`, `test_ciclo.py` and `frontend/lib/forum.test.ts`. The full journey of a topic (propose, curate, close, vote, fingerprint, new round) is in `test_foro.py`.

## 6. New variables

| Variable | Where | What for |
| --- | --- | --- |
| `VR_ADMIN_WALLETS` | The server (reader) | The admin's addresses, separated by commas |
| `VR_FORUM_PRACTICE` | Local only | `1` allows entering without signing, for testing |
| `INDEXER_URL` | The web host (site, optional) | The reader's address for the bridge; if it is missing it uses `NEXT_PUBLIC_INDEXER_URL` |

## 7. What is left to verify

- That Xaman with `submit: false` returns the signed transaction (`hex`) for the sign-in.
- The real publication of the fingerprint from Xaman and its review on the Testnet.
- How the forum's pages and the cycle's strip look on screen.
- Wallets that sign with a regular key: today they cannot sign in.

## 8. Conversations that are easy to follow (December 21, 2026)

Point 47 of the alpha review.

**The forum's home page.** Each thread is a card with the color of its galaxy and the drawing of whoever is on top today in its topic. It shows how it starts, how many people are talking, how many messages there were in the last day and how many are new for whoever is looking. It can be filtered by type and by topic, and sorted by activity, by date or by number of messages.

**A thread.** A message and everything that was answered to it form a **branch**, with a single level of indentation: with more, on a phone there is no width left to read. When someone replies to another reply, it is said in words ("replying to rAbC…wXyZ") with a link. A long branch shows three replies and a button for the rest. Branches fold one by one or all at once, are sorted in three ways, and a button leads from one new message to the next. Each message has its address (`#m123`).

**What changes in the database.** Migration `0020_respuestas.sql` adds two columns to `forum_posts`: `reply_to` (which one it replies to) and `branch_id` (which one opened the branch). It only adds; earlier messages are left with no reply assigned. To remove it, the instructions are inside the file. Replying to the message that opens the thread is replying to the thread.

**What is new since the last visit** is stored only in the browser (`vr-foro-visto`, up to 200 threads). No server knows what each person read.

**Unchanged:** reading without a wallet, the daily limits, the reports, moderation, the reach ladder and translation. It is not possible to reply to a message that is hidden, withdrawn or on hold.

**With an earlier reader** the site keeps working: without `reply_to` replying to a message is not offered, and the browser does the sorting and the filtering.

**Reactions and favorite:** they were approved the same day; see section 10.

Pieces: `lib/conversacion.ts` (branches, order, what is new), `components/Conversacion.tsx`, `components/ThreadCard.tsx`, `ForumHome.tsx`, `ForumThread.tsx`. Tests: `lib/conversacion.test.ts`, `navegador/foro.test.ts` and `indexer/tests/test_conversacion.py`.

## 9. The name: Jury Room

| English | Spanish | Japanese | Korean | Portuguese | German |
| --- | --- | --- | --- | --- | --- |
| Jury Room | Sala del jurado | 審査員ルーム | 심사위원실 | Sala do júri | Jury-Raum |

- The translations are **drafts**: the ear of a native speaker is still missing.
- **Legal texts: pending draft.** The terms, the privacy notice and the content policy (`frontend/lib/legales/` and `docs/legal/`) still say "forum". They were not changed here; whoever reviews them must decide whether they say "Jury Room (the forum)" and where.
- The notices the reader sends in English as a fallback still say "forum"; the site shows its own.

## 10. Reactions and the favorite each message defends (December 21, 2026)

Both parts were approved: the reactions and the favorite.

**Reactions.** Four of our own: Applause, Good point, You convinced me and Fun. **None is negative**; for what does not belong there are the reports. Each person puts one of each type per message and can remove it. How many there are is shown, never whose they are. There is no reacting to one's own messages or to something hidden, withdrawn, on hold or closed.

**The most supported.** The list of threads and each conversation can be sorted this way. This support counts people, not taps: whoever puts three reactions adds one. In a branch its most supported message rules, so a good reply also lifts it. A topic's comments still go from newest to oldest.

**The favorite.** When writing in a thread or in a topic's comments one can choose whom one defends. The message carries the favorite's drawing and color, which mark the favorite and not the person. At the top of the thread it shows who is defended and how many people do so; each one counts with the last one they chose.

**Crossing with the hidden vote.** The favorite always starts empty, can be left that way and **is never filled with anyone's votes**, not even as a suggestion. The field says so.

**Against abuse (provisional).**

| What | Value | Where it is changed |
| --- | --- | --- |
| Reaction changes per day per wallet (putting and removing both count) | 300 | `ForumRules.reactions_per_day` |
| Wallets funded by the same account | They count as a single one | `_SAME_PERSON` in `forum.py` |
| Banned wallets | Their reactions do not count | `BANNED_SQL` |
| Whoever is paused or out | Does not react | `_writer` |

**What changes in the database.** Migration `0022_reacciones_y_favorito.sql` only adds: the column `forum_posts.backs_id` and the tables `forum_reactions` and `forum_reaction_quota`. It carries inside how to remove it. Withdrawing a message deletes its reactions and its favorite.

**Privacy.** The notice already names the reactions and the favorite (sections 2, 3 and 9 of [legal/privacidad.md](legal/privacidad.md)). The lawyer reviews it.

Pieces: `lib/reacciones.ts`, `components/Reacciones.tsx`, `components/Favorito.tsx`. Tests: `indexer/tests/test_reacciones.py`, `lib/reacciones.test.ts` and `navegador/foro.test.ts`.

**How it was written.** Since December 27, 2026, whoever writes can say that they did it in their own words or with the help of an AI. It is optional and changes nothing in the count. That day the report reason "It tries to give orders to an AI assistant" and the cleaning of invisible text were also added. Everything is in [AGENTES.md](AGENTES.md).

## 11. Before inviting fans (December 24, 2026)

After seeing the study of forums it was decided to imitate the features that best served the forums that succeeded. This is the first on the list: that whoever arrives finds conversation and that nobody is left without a reply.

**Withdrawing the message that opens a conversation.** Its title was written by the same person, so it goes with it: the thread stays, with the replies of the others, under "Conversation removed by its author" (or "by moderators"). The title of a proposal is the candidate's name and does not change. Since December 29, 2026.

**Waiting for a first reply.** A button on the Jury Room's home page leaves only the threads in which nobody else has written. The cards say so with "Be the first to reply". What counts is a reply from another person that can be read: replying to oneself does not count, nor does a message that is hidden, withdrawn, folded or on hold. In a topic's comments what waits is each comment, not the topic: the card says so next to the comment it shows, and with the filter on it shows the oldest of those waiting.

**A single square.** The comments of each topic also appear on the home page, with **one card per topic** that shows the newest comment and leads straight to it (`#comment-41`). If that comment is no longer on the first page, it is requested separately (`include`). Those of an archived topic do not appear, nor do sections with nothing to read. The comments still live in the topic.

**Write first, sign afterwards.** The fields are visible without having signed in. What is written is stored in the browser (`vr-borradores`), and on signing in with the wallet it is still there. **Nothing is published by itself**: signing in does not send the text, the button has to be pressed again. If the chosen favorite no longer competes, the draft lets go of it. **On signing out or deleting the account everything is erased**, in the other tabs too, so that whoever uses that phone afterwards does not see it. Saying "Not now" to the age question does not erase it: that person did not finish signing in.

**The rules in plain sight.** Three sentences at the top of the home page and next to each field: defend your favorite, argue with ideas and not with people, welcome whoever arrives. Since December 28, 2026 these are the rules of the room, no longer provisional. On the home page one line below them says that they can change at any time.

**Sharing a conversation.** Each thread has its title, its first sentence and a 1200 × 630 image with the drawing in a medallion, like all the cards (`/{lang}/jury-room/thread/{id}/image`). A thread that is hidden, withdrawn, folded or on hold has neither. Thread pages carry `noindex`: opening the conversations to search engines is an architecture decision that is still pending.

| What (provisional) | Value | Where it is changed |
| --- | --- | --- |
| How long a draft is kept | 7 days, up to 12 | `lib/borradores.ts` |
| Cards per topic on the home page | One | `threads()` in `forum.py` |

**What changes in the database.** Nothing: there is no migration.

**With an earlier reader** the home page stays as it was: without `waiting` the button is not offered and the comments do not appear.

**For the lawyer.** The draft stays in each person's browser and no server receives it until it is published. The privacy notice already says so (section 6, "What stays in your browser"); the lawyer's approval is still missing.

Pieces: `lib/borradores.ts`, `components/Borrador.tsx`, `ForumHome.tsx`, `ThreadCard.tsx`, `TopicComments.tsx`, `app/[lang]/jury-room/thread/[id]/` and, in the reader, `threads`, `shared_thread` and `comments` of `forum.py`. Tests: `lib/borradores.test.ts`, `navegador/foro.test.ts` and `indexer/tests/test_portada_del_foro.py`. The translations into Japanese, Korean, Portuguese and German are drafts.

## 12. The duel of the week and "Someone replied to you" (December 24, 2026)

The second part of what was asked to be imitated from the best forums: an appointment that comes back every week and a reason to return.

**The duel.** Two candidates of the same topic, seven days and a conversation pinned at the top of the Jury Room, with the two face to face, who is ahead and how many people are talking. On closing it says what happened and stays in small size one more week. One at a time.

- **It is not another vote.** It counts the free votes that each one receives in its topic during the week and that are still there at closing. Writing gives no votes, and the card says so.
- **Only totals.** It never says who voted or for whom: some people have hidden it.
- **The admin prepares it** on the moderation page: topic, the two candidates, title, message and day. With no day, it opens next Monday at 00:00 UTC. Preparing and canceling stay in the public log.
- **The conversation is born with the first visit** of the week, in the name of whoever prepared the duel. If the topic was archived or one of the two was withdrawn before that, it does not open, and the moderation page gives notice.
- **On canceling it**, the conversation that already existed stays as one more. If moderation hides the thread, the duel is removed too.
- **The final count is stored one hour after closing**, so that last-minute votes have time to arrive, and it survives a Testnet reset.

**"Someone replied to you".** In the Jury Room half of the bottom bar ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), only for whoever signed in and only inside the site: no email and no system notifications, which are a pending architecture decision. It gives notice when another person replies to a message of theirs or writes in the thread they opened, and leads straight to the reply, or lets them answer it right there. What can no longer be read gives no notice. The reader only says what was replied to them; **what they have already seen stays in their browser** (`vr-respuestas`), so on another device it can come up again.

| What (provisional) | Value | Where it is changed |
| --- | --- | --- |
| How long a duel lasts | 7 days | `DAYS` in `duels.py` |
| When it opens if not said | Next Monday, 00:00 UTC | `next_monday` in `duels.py` |
| How long the result is shown | 7 days | `SHOW_RESULT` in `duels.py` |
| How many days back it gives notice | 14, up to 20 replies | `ForumRules.answers_days` and `answers_shown` |
| How often it asks again | 5 minutes at least | `PAUSA_ENTRE_PREGUNTAS` in `lib/respuestas.ts` |

**What changes in the database.** Migration `0033_duelo_de_la_semana.sql` only adds: the table `weekly_duels` and an index on `forum_posts`. It carries inside how to remove it.

**With an earlier reader** there is no duel and no notice, and everything else stays the same.

Pieces: `duels.py` and `answers_to` in the reader; `components/Duelo.tsx`, `PrepararDuelo.tsx`, `useTeContestaron.ts` and `lib/respuestas.ts` on the site. Tests: `indexer/tests/test_duelo_y_respuestas.py`, `lib/respuestas.test.ts` and `navegador/foro.test.ts`. The translations into Japanese, Korean, Portuguese and German are drafts.

## 13. The best defense next to each candidate (December 24, 2026)

On a topic's page, next to each candidate, goes the message that the most people supported among those that defend it, with who wrote it and how many people support it. It leads straight to it. Where there is one, it takes the place of the voices (docs/MOMENTO_DEL_FAN.md); where there is not, the voices stay.

- **Three different people are needed.** Several wallets of the same account are a single one, whoever wrote it does not count, not even with another wallet, and neither does a banned wallet. Several reactions from the same person add one.
- **It comes from the comments and the threads of that topic**, and only if whoever writes chose whom they defend. It never comes from their votes.
- **Only what anyone can read:** not hidden, not folded, not on hold, not withdrawn. A withdrawn candidate or an archived topic carries none.
- It says how many people support it, never who. With the same support the oldest one stays.

| What (provisional) | Value | Where it is changed |
| --- | --- | --- |
| People needed | 3 | `ForumRules.defense_people` |

It does not change the database. With an earlier reader the voices stay. Pieces: `best_defenses` in `forum.py`, `MejorDefensa` in `components/Voces.tsx`. Tests: `indexer/tests/test_mejor_defensa.py` and `navegador/momento.test.ts`.
