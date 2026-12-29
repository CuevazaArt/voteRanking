# Comments on each ranking

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Requested by the founder (December 15, 2026): a small community that can grow, with no private messages, moderated at first by the team and, later on, by people from the community itself; comments on each ranking, with the option to repost and to take screenshots to social networks easily. On December 16 it was approved to build them in the next PR.

## 1. How it works

- Each ranking has, at the end of its page, a **Comments** section. Reading does not require a wallet and writing can start before signing in; posting requires signing in to the forum with the wallet, the same as in the forum. While it loads, the section keeps its place, and if the server does not answer it says so and offers to try again.
- A comment is a forum post. Each ranking has a single thread of type `comments` that is born with the first comment. That is why it inherits everything from the forum with no new moderation code: session with the wallet, reports (three reports from wallets that are old enough hide it on their own), hiding without deleting, closing, withdrawing one's own posts, the moderation log and the **Translate** button (docs/TRADUCCION.md).
- Comment threads live in the ranking. Since December 24 they also appear on the home page of the Jury Room, one card per ranking that leads to its newest comment (docs/FORO_Y_CICLO.md, section 11). They do **not** appear in "Conversation about this ranking". The team sees them in the moderation queue like any report, and from the section there is a link, "Moderate the whole section" (for moderation only), that opens the thread in the forum to close it or hide it whole.
- Each comment has its own page, `/{lang}/topic/{topic}/comment/{id}`, with the comment, the ranking and a button to go and comment and vote. Its preview when the link is pasted into social networks is a **1200 × 630 screenshot** (`.../comment/{id}/image`) with the comment, the abbreviated wallet and the ranking's title. The same image can be downloaded from that page to upload it as a photo.
- It is possible to **reply to a comment**, with the same branches as a forum thread (docs/FORO_Y_CICLO.md, section 8), to react to it and to say which candidate is being defended (section 10).
- For someone who signed in with their account, the reader says in `defended` which candidates of that topic they have already defended, in a comment or in a thread. Only that person receives it, and it serves to avoid asking them again for a reason they already gave.
- Whoever comments can say that they wrote it in their own words or with the help of an AI. It is optional and does not change the count ([AGENTES.md](AGENTES.md), section 4).
- The **Share** button on each comment opens the same networks sheet as the rest of the site (docs/COMPARTIR.md), with the comment's link.
- Only what is public is shared: a comment that is hidden or withdrawn, or that belongs to a hidden section, has no page and no image (404). The page also does not show a comment if the number does not belong to the ranking in the address.

## 2. Values chosen by default (provisional, all of them can be changed)

| What | Value | Where it is changed |
| --- | --- | --- |
| Length of a comment | 1 to 1000 characters | `COMMENT_MAX` in `forum.py` and `LIMITS.comment` in `lib/forum.ts` |
| Daily limit | They count within the forum's 40 posts a day; they do not use up the limit on new threads | `ForumRules.posts_per_day` |
| Order | From newest to oldest, 20 per page, with "See older comments". The ones that open a branch are counted; each one arrives with all its replies | `TopicComments.tsx` (`POR_PAGINA`) |
| Hidden comment | A notice, "hidden by moderators", is shown in its place; moderation sees the text | `_comment_out` in `forum.py` |
| Reports from fans | A comment is reported, not the whole section | `report()` in `forum.py` (`bad_target`) |
| Archived ranking | The comments can be read, but commenting is closed | `comment()` in `forum.py` (`archived`) |
| Who appears | The abbreviated wallet (`rAbCdE…wXyZ`), as in the forum | `abreviar()` in `lib/comentarios.ts` |
| Ranking that groups regions | It also has comments | `page.tsx` of the ranking |

## 3. Where each thing is

- Reader: `forum.py` (section "Comentarios en cada ranking": `comments`, `comment`, `shared_comment`), routes `GET/POST /jury-room/topics/{topic}/comments` and `GET /jury-room/comments/{id}` in `api.py`, migration `0014_comentarios.sql`.
- Site: `components/TopicComments.tsx`, `lib/comentarios.ts`, `app/[lang]/topic/[topic]/comment/[id]/page.tsx` and its `image/route.tsx`; texts in the `comentarios` section of each dictionary.
- Tests: `indexer/tests/test_comentarios.py` and `frontend/lib/comentarios.test.ts`.

## 4. What is left to decide or verify

- The length, the order and whether hidden comments leave their notice: these are provisional choices.
- Moderation from the community: today only the team (moderation and admin) hides, closes and reviews. Calling for moderators from the community is a later step.
- It has not been seen on a real phone or with a screen reader. The image was tested locally with texts in Spanish and Japanese.
- Fans cannot edit a comment, only withdraw it (as in the forum).
