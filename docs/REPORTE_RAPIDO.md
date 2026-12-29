# The one-tap report

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

> **DRAFT.** Switched off until a lawyer reviews what is stored and for how long. It is switched on with `VR_REPORTE_RAPIDO=1` on the server.

Requested on December 21, 2026 (point 29 of the alpha review): a quick report button, with no reply to the user, with a record of origin and associates, as a fast indicator. For the origin the **daily fingerprint** was chosen.

## 1. What the person sees

A flag with the word **Report** on every candidate, comment, post, thread, ranking and published fan art. It asks for no wallet and no reason.

- One tap sends it and the word changes to **Sent**. There is no other response: no notice, no reference number, no follow-up.
- If it could not be sent (no connection, or past the day's cap) it says **Report** again. It never says "Sent" unless that is true.
- One's own content cannot be reported, and neither can what is already hidden.
- Nearby goes the link **"Need an answer? Write to us."**, to the contact form. In lists it goes only once, at the end, so that it is not repeated in every row. It is the formal notice, the one that does get an answer; the tap does not replace it.

It does not appear on the home page: there the rows are topics, and each topic has its flag on its own page. It also does not appear in the example data.

**Not to be confused with the forum report.** The one that asks for a reason stays the same and only signed-in accounts see it; with the flag switched on it is called **Report with a reason**. Three of those, from wallets that are old enough, hide a post (`SANCIONES.md`, section 4). The flag does not add to that count.

## 2. What is stored

Table `quick_reports` (migration `0026_reporte_de_un_toque.sql`):

| Data | What for |
| --- | --- |
| What was reported and on which page (without what follows `?`) | To know where to look |
| Time and language of the page | To see whether it is a spike |
| The wallet, if the account is signed in; if not, the day's fingerprint. **Never both** | To count people, not taps |
| Whether the team already saw it, and who | To empty the list |

**It does not store** the internet address, the browser, or anything the person writes.

### The daily fingerprint

It is the one from the contact form, now in a single place (`indexer/voteranking_indexer/huella.py`) for contact, translations and this report. When it was reviewed a weakness appeared and it was fixed for all three:

- **Before:** the date changed the fingerprint every day, but the key was always the same. There are about 4 billion IPv4 addresses: whoever had the key could try them all and undo any old fingerprint.
- **Now:** a random number for each day (the salt) also goes in, and it is deleted after two days at most. Without it, not even the server itself can calculate that fingerprint again. The daily backup does not copy the salts.
- Each use has its own fingerprint: a report cannot be joined with the name and email of a contact message.
- On IPv6 the home network (/64) counts, not the full address, which the same device changes whenever it wants.

**Limits that remain.** While the salt exists (two days at most), whoever has the database and the key at the same time can undo the fingerprints of those days; the database can also be taken back a few hours. Two people on the same connection count as one; a person who changes networks, or who reports without an account on different days, counts more than once. Without `VR_BRIDGE_KEY`, a program that calls the reader directly can invent addresses and inflate the count.

### How long: proposal for the lawyer

| What | Proposed period |
| --- | --- |
| Each report, with its fingerprint or its wallet | **30 days** |
| Each day's salt | 2 days at most |
| Copies in the encrypted daily backup | 14 more days, which is how long each copy lasts |

It deletes itself: with each report, when the team's view is opened and every hour even if nobody comes in (`housekeeping.py`). Whoever deletes their account also deletes their reports.

## 3. What the team sees

In **Moderation → Quick signals** (`/jury-room/moderation`), moderators and admin only. The most reported of the last 24 hours goes first. For each thing:

- how many people, how many in the last 24 hours and in the last hour, and how many without an account;
- who the author is (for a candidate, whoever proposed it), and whether other things of theirs also have signals;
- how many reports with a reason it has open;
- which wallets reported it and **whether they share a funding account** among themselves or with the author. The funding account is read from the chain in "Wallet farms"; the accounts in `VR_FONDEADORES_COMUNES` do not group anyone;
- languages, pages, and the first and last time.

The link leads to what was reported, where the moderation tools already are. **"Mark as seen"** takes it off the list; if someone reports it again, it appears again. None of this goes into the public log.

**It is a signal, not a punishment:** it hides nothing, does not count as a strike and does not notify the author.

## 4. Caps (provisional)

In `QuickReportRules`: 30 reports per person per day and 2,000 among everyone. In addition, the general write limit applies (60 every 10 minutes per visitor). A paused wallet cannot report.

## 5. Fan art

Images are switched off (`IMAGENES.md`). When they are switched on, each published fan art carries its own flag at the bottom; what waits for review does not, because nobody else sees it. The avatar photo has no flag of its own: it appears everywhere, and it is reported with the post of whoever uses it.

## 6. Questions for the lawyer

1. Is the daily fingerprint personal data, and on what legal basis is it stored? Is it enough to say so in the privacy notice, or does it have to be stated next to the button?
2. Are the 30 days reasonable, and the 14 more of the backup?
3. Can the wallet of the person who reports be stored, if on XRPL it is public?
4. Is the link to Contact enough as the channel for the formal notice? Article 16 of the European digital services regulation asks to confirm that a notice with contact details was received and to say what was decided.
5. What happens if the team sees a signal of something illegal and does not act? From what moment is it considered to know?

## 7. Where each thing lives

- Server: `quick_reports.py`, `huella.py`, `housekeeping.py`; routes `/jury-room/quick-reports` and `/jury-room/moderation/signals` in `api.py`.
- Site: `components/BotonDeReporte.tsx`, `components/Senales.tsx`, `lib/reporte.ts`. The server says in `/jury-room/me` whether it is switched on and the site shows the button by itself.
- Texts: `reporte` and `moderacion.senales` in each dictionary. The translations are drafts.
- Tests: `indexer/tests/test_reporte_rapido.py`, `indexer/tests/test_huella.py`, `frontend/lib/reporte.test.ts`, `frontend/navegador/reporte.test.ts`.
