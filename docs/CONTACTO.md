# Contact

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

The voteRanking contact form: a page instead of a public email address. Whoever writes gets a **reference number on screen** and the message is stored for the admin to read. Built in December 2026. **Whoever writes gets no email**: the automatic reply is still pending. The admin can get a notice by email when a message arrives (section 5); it is off until it is configured.

It was asked for on December 15, 2026: a real and valid form, cautious enough to discourage spam, pranksters and anyone without a legitimate reason. The choice was to start right away with the reference number on screen and, on scope, to keep the form to just what is needed. That is why it is a single step, with no accounts, no wallet and no new parts.

The three legal drafts that asked for a contact already point here: privacy (access to, correction or deletion of data), content and takedown, and terms of use (`docs/legal/`). Security flaws do **not** go through here: they have their own private report on GitHub (`SECURITY.md`), and the form says so.

## 1. What the person sees

1. In the footer of every page there is a link, **Contact**, that leads to `/contact` (in the six languages).
   The page says at the top that no wallet or account is needed (Help says the same when it sends people to this form).
2. They choose what they are writing about: **My data**, **Take content down**, **Press and partnerships**, **Something isn't working** or **Something else**. Each reason explains in one line what it is for.
3. They write their name, their email (only to reply to them; it is not published) and the message. If they ask for a takedown, they also say which content: its link, or the ranking and the candidate.
4. They tick a box: they confirm that what they write is true and that it is a real matter.
5. On sending, the "Received" seal appears with their **reference number**, in the form `VR-7K2M-9QXD`, and a button to copy it. The page says that a person will read it and that there are no guaranteed deadlines. **No text promises a response time.**

Before sending, the page says what is stored and that there are no trackers or third-party services. Below the form it says what does not go through here: ideas and opinions (to the forum) and security flaws (to the private report).

## 2. What holds abuse back

Everything lives on the server (`indexer/voteranking_indexer/contact.py`), with no captcha, no trackers and no third-party services. The page repeats some rules only to warn earlier (`frontend/lib/contacto.ts`).

| Brake | What it does |
|---|---|
| **Ticket** | When it opens, the form asks for a ticket signed by the server. It works only once, expires after 2 hours and is not valid before 8 seconds: nobody writes about a serious matter that fast. Without a ticket nothing is sent. |
| **Trap field** | A field that people do not see and cannot reach with the keyboard. Whoever fills it in does not get through. |
| **Daily limits** | 3 messages per visitor, 3 per email address and 200 in total, every 24 hours. |
| **Minimum detail** | Required reason, name of 2 to 80 characters, email shaped like an email address, message with at least 40 characters of detail (Japanese, Korean and Chinese count more per character) and at most 4,000. |
| **Confirmation box** | Without ticking it, nothing is sent. |
| **Duplicates** | A message identical to another one from the last 24 hours is not stored twice. |
| **Tests** | What the admin sends while signed in is a test (see below). |
| **Same site** | Sending is only accepted from voteRanking's pages (the `app/api/forum` bridge already required this for the forum). |

**Test mode** (decided on December 29, 2026). A message sent with the admin's session open is stored as a test. The page replaces the confirmation box with a notice, the receipt says that it was a test, and the inbox and the email notice show it too.

- The server decides it from the session, never from anything in the form: a form that claims to be a test is treated like any other (`api.py`).
- Tests do not count towards anyone's daily limits, and a test with the same text can be repeated. They have their own cap of 10 in 24 hours, for messages and for email notices.
- The ticket, the trap field and the minimum detail still apply, so a test follows the same path as a real message.
- If the session has expired, the server asks for the confirmation and the page shows the box again.

All the numbers are provisional, like the rest of the paradigm: they are in `ContactRules` and are adjusted with experience.

**Known limits.** This discourages automatic spam and pranksters in a hurry; it does not stop someone who takes the trouble to write three fake messages a day by hand. The per-visitor limit relies on the address reported by the site's server; someone who calls the reader directly with a program, skipping the site, can fake that address and skip that limit; that person is stopped by the ticket, the per-email limit and the total cap of 200 a day, which protects the database. If one day more is needed, the next step is a key shared between the site and the reader, or an anti-bot service: both are pending decisions.

## 3. What is stored and what is not

In the `contact_messages` table (migration `0008_contacto.sql`): reference number, reason, name, email, content in question, message, language of the page, date and status. Since migration `0150_contacto_de_prueba.sql` it also says whether it was a test.

- **The internet address is not stored.** Only a fingerprint that changes every day and that serves to count the submissions; with it nobody can be followed from one day to the next.
- **After two days at most, the fingerprint cannot be undone.** Since December 21, 2026 it carries a random salt for that day (`huella.py`, table `daily_salts`), which is then deleted. While the salt exists, whoever has the database and the server's key at the same time could undo it ([REPORTE_RAPIDO.md](REPORTE_RAPIDO.md)). Before, whoever had the server's key could try all the addresses until hitting the right one; the fingerprints stored before that change still have that limit.
- The messages **never** go into the public moderation log.
- The `contact_tickets` table keeps the tickets already used for one day, so that they do not work twice.
- **Pending with the lawyer:** how long the messages are kept. Today they are not deleted automatically.

## 4. How the admin reads the messages

While the email notice of section 5 is off, nothing says that a message arrived: someone has to go in and look.

1. **The inbox**, at `/contact/inbox`. Only the admin sees it (the wallet in `VR_ADMIN_WALLETS`), who signs in by signing with Xaman the same as in the forum's moderation. It shows the new, handled and discarded messages; each one can be marked, and the "Reply by email" button opens the mail program with the reference number in the subject. It depends on the site having its Xaman key (`NEXT_PUBLIC_XAMAN_API_KEY` on the web host): **while it is missing, the inbox cannot be opened.**
2. **Meanwhile, in the database**, with this query:

```sql
SELECT folio, reason, name, email, content_ref, body, created_at
FROM contact_messages
WHERE status = 'new'
ORDER BY created_at DESC;
```

## 5. The email notice to the admin

Decided on December 29, 2026: one email per message, sent through the email service of the company that manages the domain. **It is off** until its five variables are in place on the server.

- **What it carries:** the reference number, the reason and the time in UTC. **Never** the name, the email address or the text of whoever wrote: those stay in the inbox. It has no link either; it says to open the inbox on the site.
- **When it is sent:** after the message is stored and the person already has their reference number. Nobody waits for the email. If sending fails, the message is there all the same.
- **If the service does not answer**, or says it cannot do it right now, it is tried up to three times in about 20 seconds. If it still fails, the server log says so, with the reference number and the error number, and never the address or the key. A restart of the server at that moment loses the notice, never the message.
- **A test says so** in the subject and in the first line, and does not use up the notices of real messages.
- **Daily cap:** 20 notices in 24 hours. The last one says that no more will arrive for now and to look in the inbox. The count is kept in memory, so it starts again when the server restarts.
- **One recipient only.** It is a variable on the server, it is not in the code and the form cannot change it.

To switch it on: set up the sending domain and verify the recipient address in the email service, create a key that can only send email, store it first in the password manager, and then add the five variables of section 6 on the server. If one is missing or malformed, the notice stays off, the server log says which one, and the form works as usual. Removing `VR_AVISO_CONTACTO` switches it off.

## 6. Where each thing lives

- Server: `indexer/voteranking_indexer/contact.py`, the notice in `contact_notice.py` and the `/jury-room/contact...` routes in `api.py`. They live under `/jury-room` to use the bridge that already exists, with no new parts.
- Site: `/contact` (`components/ContactForm.tsx`), `/contact/inbox` (`components/ContactInbox.tsx`), the footer link and the logic in `lib/contacto.ts`.
- Texts: the `contacto` section of each dictionary (`frontend/lib/i18n/`). The translations are drafts, like the others.
- Tests: `indexer/tests/test_contacto.py`, `indexer/tests/test_aviso_de_contacto.py` and `frontend/lib/contacto.test.ts`.

| Variable | Where | What for |
| --- | --- | --- |
| `VR_CONTACT_SECRET` | The server (reader), optional | The key that signs the tickets. If it is missing, it is derived from `DATABASE_URL`, which is already secret: nothing needs to be configured. |
| `VR_AVISO_CONTACTO` | The server, optional | With `1`, and the other four in place, each message sends a notice. Empty: off. |
| `VR_AVISO_PARA` | The server, optional | The only address that receives the notice. It has to be verified in the email service. |
| `VR_AVISO_DE` | The server, optional | The address it is sent from, on the domain set up for sending. |
| `VR_AVISO_CUENTA` | The server, optional | The account identifier in the email service: 32 letters and digits. |
| `VR_AVISO_CLAVE` | The server, optional, **secret** | A key that can only send email. |

## 7. What is missing

- **Seeing it really work**: sending a message from the published site and opening the inbox with the admin's wallet. The automated tests cover the server and the page's logic, not the path through a browser.
- **Reply by email**: the reference number could also arrive by email, and the email address could be confirmed before the message is delivered.
- **Seeing the email notice really arrive**: the tests use a stand-in for the email service. No real email has been sent with this code.
- **Retention time** of the messages and final legal text (lawyer).
- **Native review** of the texts in the five translated languages.
