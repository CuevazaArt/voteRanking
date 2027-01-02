# Our own measurement, only with permission

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

For the closed alpha (milestone 6) we count visits and actions to learn what
works and what does not. The founder decided it on December 17, 2026: our own
measurement in our database, with no IP address, deleted after 90 days, with no third parties. Nothing is counted
until the person says yes.

## What the person sees

- A notice **at the end of the page**, inside `<main>` and before the footer (it does not float and does not cover the focus):
  "Help us improve the alpha?" with **Yes** and **No thanks**
  (in Spanish: "¿Nos ayudas a mejorar la alpha?", "Sí", "No, gracias"), one line that says what is
  counted, and "What we count", a link to section 5 of the privacy notice, where the 90 days are.
- It is a quiet strip, by the founder's decision of December 28, 2026: both buttons look the same and
  neither is orange, because orange belongs to the vote. A screen reader hears the whole name of the
  button ("Yes, count my visits") and what is counted. **What it costs:** perhaps fewer people say yes.
- **The same question appears on the vote sheet, after the first vote that counts**, at the end and without
  interrupting the party. Once per visit: if the person does not answer, the next vote does not ask again.
  Practice votes do not bring it up.
- On answering, the question is replaced by what was chosen, with a link to change it, and the
  focus moves there. Answering in one place counts for the other.
- `MedicionProvider` wraps the whole site, not only `<main>`, because the vote sheet also opens from the quick
  access bar, which sits outside it. Until January 2, 2027 that sheet was left out: its two buttons did nothing, and
  it asked people who had already answered.
- If the browser does not let the site store anything, the answer still counts, only for that visit.
- The notice does not appear on `/privacy` or on `/alpha`: those pages have the
  choice inside (the "Your measurement choice" card), with the current state and a button
  to switch it on, or to stop counting and delete what was stored.
- If the browser asks not to be tracked (Global Privacy Control or Do Not Track),
  nothing is asked and nothing is counted; the card explains it.
- The answer is stored in the browser itself (`localStorage`, key
  `vr_medicion`: `si:<código>` or `no`). Saying no after a yes deletes the
  code and asks the reader to delete everything under that code.

It used to be at the very top. It was moved down on December 27, 2026: together with the menu it filled more than half
of the first screen of a phone. **What it costs:** someone who arrives and leaves without voting almost never sees it,
so the visits counted are mostly from people who have already voted. The vote that brings up the question is not
counted either: counting starts from the moment the person says yes.

## What is counted

Only these events (a closed list in `measure.py` and in the latest migration that touches it, today number 0080):

| Event | When |
|---|---|
| `page_view` | On each page change |
| `alpha_welcome` | On arriving at `/alpha` with permission |
| `wallet_connected` | On connecting a wallet |
| `vote_open` | On opening the vote sheet |
| `vote_signed` | On signing in the wallet (detail: `free`, `move` or `paid`) |
| `vote_failed` | If the vote does not arrive (detail: `cancelled` if the signature was cancelled, `rejected` if the reader rejected it, `late` if the confirmation took too long, `error` if the wallet or the network failed) |
| `vote_free` / `vote_paid` | When the chain confirms the vote (detail: the type) |
| `share` | On sharing (detail: the network, `copy`, `menu`, or `image` if the card was saved) |
| `comment_post` | On posting a comment on a ranking |
| `forum_post` | On starting a thread or replying in the forum |
| `contact_sent` | On sending the contact form |
| `ai_panel_open` | On opening the AI panel of a topic (detail: `voted`, or `closed` if the topic no longer receives votes; [PANEL_DE_IA.md](PANEL_DE_IA.md)) |

For the QR inside the vote ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)) there are no events of its own: the events of a vote with a QR carry its form at the end of the detail (`free-bits`, `cancelled-bits`), `vote_open` with detail `qr-bits` says that the signature request is ready, and someone who arrives through the QR of a vote counts as a `page_view` of `/B`. While two forms were being tried there were also `-letters` and `/A`; since December 28, 2026 only the form in bits is written.

With each event go: the clean path (without `?` or `#`; XRPL addresses
come out as `:wallet` and hashes as `:tx`), the language of the site and the group
(`alpha` if the person arrived through the invitation, empty if not). **Never** the wallet
address, the IP address, the text written or the browser.

## How it is stored

- The browser creates a random code of 32 hexadecimal digits and sends it
  with each batch. The reader **does not store the code**: it stores a signed fingerprint
  (HMAC) made with the server's key. Without the key there is no way back to the code.
- The key is `VR_CONTACT_SECRET` (the same one as the contact form). If it is not
  set, it is derived from the database URL: changing the database password changes
  the fingerprints and everyone looks like a new visitor from that day on.
- The IP address is used only by the in-memory rate limiter (40 batches per window per
  visitor, separate from the forum's quota). It is not written anywhere.
- Daily caps that cut off silently, with no error for the person: 2000 events
  per visitor and 50 000 in total. At most 25 events per batch.
- Every time a batch arrives, the rows older than 90 days are deleted. If none arrives, the reader deletes them every hour (`housekeeping.py`).

## Routes of the reader

| Route | What for |
|---|---|
| `POST /jury-room/measure` | Stores a batch `{visitor, events, lang, cohort}` |
| `POST /jury-room/measure/forget` | Deletes everything under a code `{visitor}` |
| `GET /jury-room/measure/summary?days=30` | Summary, admin only (admin wallet session) |

From the site they are reached through the bridge: `/api/forum/measure`,
`/api/forum/measure/forget` and `/api/forum/measure/summary`.

## Reading it

The summary gives visitors, alpha visitors, how many came back on another day,
visitors and events per day, events by name, the 20 most viewed pages and, of those who voted, how many
opened the AI panel (`ai_panel`).
There is no screen yet: it is requested with the admin session or read in the database, for
example:

```sql
-- Visitors per day over the last two weeks
SELECT date_trunc('day', created_at)::date AS dia,
       count(DISTINCT visitor_hash) AS visitantes,
       count(DISTINCT visitor_hash) FILTER (WHERE cohort = 'alpha') AS alpha
FROM measure_events
WHERE created_at > now() - interval '14 days'
GROUP BY 1 ORDER BY 1;

-- At which step of the vote people stop
SELECT name, detail, count(DISTINCT visitor_hash) AS visitantes FROM measure_events
WHERE name IN ('page_view', 'wallet_connected', 'vote_open', 'vote_signed',
               'vote_failed', 'vote_free', 'vote_paid')
GROUP BY name, detail ORDER BY name, detail;
```

## Code

- Reader: `indexer/voteranking_indexer/measure.py`, routes in `api.py`,
  table in `migrations/0015_medicion.sql`, tests in `tests/test_medicion.py`.
- Site: pure logic in `frontend/lib/medicion.ts` (with tests),
  components in `frontend/components/Medicion.tsx`, welcome page in
  `frontend/app/[lang]/alpha/page.tsx`.
- Privacy notice: section 5 in the six languages
  (`frontend/lib/legales/*.ts`) and in `docs/legal/privacidad.md`.

## Pending

- Review by the lawyer before leaving the alpha (it goes together with the rest of the
  privacy notice).
- An admin screen for the summary, if reading the database is not enough.
