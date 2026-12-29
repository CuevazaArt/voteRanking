# The Piece Draw: draws for one-of-a-kind pieces

> Written on December 27, 2026. **Switched off by default, and only on Testnet.** Switching it on, creating the records wallet and anything that is written to the network are decisions for whoever administers the project, each one separately.
>
> On December 28, 2026 the draw was named **Piece Draw**: the name says what it is, a draw of pieces, and its texts say nothing of luck. Its page is `/piece-draw`. The terms (the third part of `/terms`) still carry the earlier name until they are revised.

On December 26 a draw was asked for whose prizes would be one-of-a-kind pieces inside the site, its 18 design points were chosen (`sorteo-de-piezas-unicas.html`, in the project files) and it was asked to be built right away. On December 27 three more things were chosen: the record carries the necessary data and is itself an image to celebrate it, only entries from the site are valid, and the season close goes in two transactions.

In one sentence: every 3 weeks of following some topic give one ticket; with one signature in Xaman the fan enters a draw; the fingerprint of a ledger that does not exist yet picks the winning ticket, and from that same fingerprint comes a **Treasure**: a drawing and a tune that nobody else has.

**The prize has no economic value** (it is not money, XRP, a token or an NFT; it is not transferred, sold or redeemed) **and entering costs nothing more than what the network asks for** (a payment of 1 drop and the fee). This is stated by the ticket the fan signs, the text the fan reads in Xaman, the page and the terms.

## 1. The rules

| Rule | Value | Where it comes from |
|---|---|---|
| Ticket | 1 for every 3 weeks of the season in which the fan followed some topic ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)), when the list closes. Following one topic or three in a week counts the same. Boosts give no tickets | Decided on December 27. Before, it was 10 own votes, and with 8 topics at the front nobody collected even one |
| Entering | One signature per draw: a payment of 1 drop to the project account, with two notes | Decided |
| Which entries are valid | Only the ones that come from a request by the site (section 3) | Decided on December 27 |
| Seniority | The first counted vote must be 7 days old when the list closes | Decided |
| Minimum | 5 people. With fewer, there is no draw and nothing accumulates | Decided |
| One person | Wallets with the same origin count as one: the one that signed first enters | Decided |
| Sanctioned | A banned wallet does not enter; if it already won, its Treasure is withdrawn | Decided |
| Weekly | It closes every Monday at 00:00 UTC. Each person wins, at most, one per season | Decided |
| Season close | One draw per topic (one ticket per person, among those who voted there) and the Season Crown (all the tickets). They are announced 14 days before. That Monday there is no weekly draw | Decided; the 14 days come from whoever built it |
| Draw ledger | The closing ledger plus 1,000 | Decided |
| Age | From the site, only accounts that said they are 18 or older enter | **A precaution by whoever built it: it is still to be confirmed** |

The numbers live in `DrawRules` (`indexer/voteranking_indexer/draws.py`). Each draw stores its own when it is announced and they no longer change: they are written on the ticket each fan signs.

**Two assumptions** that should be confirmed: the weeks that count are those of the current season, and in a topic's draw each person carries a single ticket.

## 2. What is written to the network

It follows the three rules for using the ledger ([DATOS_EN_RED.md](DATOS_EN_RED.md), section 1 bis): each transaction exists because someone did something worth checking, it is filled with quality, it carries no personal data or free text, and the site keeps a whole copy.

### The entry, which the fan signs

A payment of 1 drop to the project account with two notes. The first one is the ticket, which is what is read when signing; the second one says which draw it enters, and it is the one the reader reads.

```
.--------------------------------------.
|  voteRanking  *  PIECE DRAW          |
|  Weekly Treasure                     |
|--------------------------------------|
|  I enter this draw of my own will.   |
|  Tickets: 3   My weeks: 10           |
|  List closes Jan 11, 2027, 00:00 UTC |
|  Draw ledger: closing ledger +1000   |
|  voteRanking charges nothing.        |
|  The prize has no cash value.        |
|--------------------------------------|
|   **+...+ **.: o.::.o :.** +...+**   |
| +o*:***  **...:. ++ .:...**  ***:*o+ |
| * o.:  . :* .. :o**o: .. *: .  :.o * |
| ..o : +:::..  :++oo++:  ..:::+ : o.. |
| +** + **.:o::*+* ++ *+*::o:.** + **+ |
| .*..*...*.*+o.+.oooo.+.o+*.*...*..*. |
| : .*+.*o :oo: o.*oo*.o :oo: o*.+*. : |
|--------------------------------------|
|     ADMIT ONE FAN  *  3 TICKETS      |
'--------------------------------------'
    Signed by my wallet. Good luck!
```

```
{"d":"weekly-2027-01-11","s":"8e73b9f5f7cc3b13"}
```

Types: `voteRanking/ticket/v1` and `voteRanking/draw/v1`. This example fills almost completely the 1,024 bytes the network allows. The stub in the middle comes from the wallet and the draw; if the ticket does not fit, lines are taken away from the stub, never from the rules.

### The season-close record, which the server signs

One per close, **alone in its transaction and with no payment** (an `AccountSet` from the records wallet, type `voteRanking/record/v1`). The fingerprint of the season's final result will go in another transaction, which the witness mission builds with the same signing piece (`actas.RecordSigner.prepare`).

The data goes first, complete and checkable; the image fills what is left over. If not everything fits, the image is made smaller and never the data.

```
voteRanking  *  SEASON 1 RECORD
Season close: 2027-03-01T00:00:00Z
Draws: 4  Drawn: 3  No draw: 1
Entries: 65  Tickets: 118
Draw ledger: 14203871
Ledger hash: A640DFF43662CC8D19462FF2FEED6424745F401555CE6CA92B307C5514925249
Record SHA-256: 6bb5af4b8c520e7eabd20867957cc731296af87b48753163f9801706e93dd702
Season Crown list SHA-256: 91d2d974dd756a9d4cc85123dd7698bce045e7e3e184be9071149021c487c502
Season Crown winning ticket: DE71690DBCBA1FF45B7C287F24C13387A8DBDB587FB465E5DCC26EDBBD4CE2F8:2
Prizes have no cash value. voteRanking charges nothing.
 ..     +  '   '      '   '  +     ..
      o       <>      <>       o
      |\      /\      /\      /|
      | \    /  \    /  \    / |
      |  \  /    \  /    \  /  |
      |   \/      \/      \/   |
      |  +    x   <>   x    +  |
      |________________________|
      '========================'
   ~ * ~  SEASON 1 IS CLOSED  ~ * ~
 Thank you, fans. On to the next one!
oo     o  '+' *        * '+'  o     oo
       *.*'o              o'*.*
```

| Part | Bytes |
|---|---|
| The data (10 lines) | 549 |
| The image: the crown, its sign and the confetti (13 lines) | 447 |
| The note type | 21 |
| The wrapper the network puts on it | 7 |
| **Total** | **1024 of 1024** |

The crown is a drawing of our own made with letters. Its jewels and its confetti come from the record's fingerprint, so each close has its own. `Record SHA-256` is the fingerprint of the record's text: one line per draw, with the fingerprint of its list, its ledger and its winning ticket. The site publishes that text, so anyone can redo the fingerprint.

### The copy

Each entry is copied whole into `chain_transactions` (migration 0040), **whether the draw is switched on or not**: it carries a project note and reaches the project's account. The record does not pass through that account, so its copy is stored when it is confirmed.

## 3. Only the entries from the site are valid

A payment with the draw's note sent directly to the network **does not take part. It is not deleted or sanctioned**: it stays on the ledger, it stays in the copy and it appears on the public list marked as "wasn't made on the site".

How it is told apart, without anyone having to take the site's word for it:

1. When a draw is announced, the server derives a key of its own for that draw and **publishes its fingerprint** (`seal_commit`).
2. Each entry the site builds carries a **seal**: the first 16 characters of the HMAC-SHA256 of the wallet with that key. It goes in the note, in plain view.
3. When the list closes, the server **publishes the key** (`seal_key`). From then on anyone can check that the key is the announced one, recalculate each wallet's seal and see which entries carried it. The "Check it yourself" button does it in the browser.

**The limit, stated plainly.** The seal proves that the entry went through a request from the site, with an open session. It does not prevent someone from asking the site for their request and signing it with another tool: it raises the bar, it does not make it absolute. After the close the key is public, but the list is already closed.

With `VR_SORTEO_SOLO_DEL_SITIO=0` any payment with the note would be valid. It is a decision for whoever administers the project; what was built leaves the rule switched on.

## 4. How the winner is chosen

1. **Close.** The closing ledger is the first one whose time is equal to or later than the close of the list. The entries read up to that point go in.
2. **List.** One line per ticket, `<entry transaction>:<number>`, in order. The first line says `voteRanking/draw/v1|<draw>|<close>|<tickets>`. It is published with its SHA-256 fingerprint.
3. **Luck.** When the closing ledger plus 1,000 exists, its fingerprint is taken.
4. **Calculation.** The SHA-256 fingerprint of `voteRanking/draw/v1|<draw>|<list fingerprint>|<LEDGER FINGERPRINT>|<attempt>`, read as a number, divided by the number of tickets: the remainder is the position of the winning ticket.
5. **Piece.** That same fingerprint is the Treasure's fingerprint. Its name (two words in English, such as "Midnight Kite"), its drawing and its nine notes come from it.

If the winner already won a weekly draw in the season, the calculation is repeated with the next attempt. If the network no longer keeps the needed ledger after 3 days, or the Testnet is reset, the draw is voided.

**Each person's tickets are also checked.** The public list says, for each wallet, how many weeks it has and how many tickets it got. "Check it yourself" repeats the division (weeks divided by 3) and checks that the list has exactly that number of tickets for each entry. **What cannot be checked from outside is how many weeks each wallet followed:** the site counts them, because the "I'm staying with…" tap and the messages are not on the network. Before, with votes, anyone could count them on the ledger. The page says so in those words.

The same calculation is written twice, in the reader (`draws.py`) and in the browser (`frontend/lib/sorteo.ts`), and the tests use the same examples on both sides.

## 5. Where it lives

- **Reader:** `draws.py` (rules, list, draw, record), `actas.py` (the records wallet), `memo.py` and `chains/xrpl.py` (reading the entry), `firma.py` (what is read in Xaman), `xaman.py` (the request), `api.py` (`GET /draws`, `GET /draws/<draw>`, `GET /jury-room/account/draws`).
- **Database:** migration 0110 (the weeks instead of the votes) and migration 0041, five new tables: `draws`, `chain_draw_entries`, `draw_entrants`, `treasures` and `draw_records`. It does not touch any table that already exists. Migration 0130 renames the column that keeps the draw ledger (`draws.draw_ledger`); the table was empty.
- **Site:** `/piece-draw` and `/piece-draw/<draw>` (`components/Sorteo.tsx`, `SorteoDetalle.tsx`, `Treasure.tsx`), the shelf in Trophies (`components/Tesoros.tsx`) and the third part of `/terms`.
- **Terms:** [legal/sorteo.md](legal/sorteo.md), in six languages in `frontend/lib/legales/`.

What is public on purpose: the wallet of whoever enters, how many weeks and tickets it has, and the wallet that won. **Whom the fan voted for and which topics the fan follows is never said** ([VOTO_OCULTO.md](VOTO_OCULTO.md)); whoever hides their votes reads this before signing. The pages do not appear in search engines.

## 6. Switched off, and how it is switched on

Without `VR_SORTEO=1` no draw is announced, no entries are read, the routes answer that it does not exist, the pages give 404, the shelf does not appear and the terms do not show their part. The migration does run on publishing: it creates the five tables, empty.

| Variable (on the server) | What for | Secret |
|---|---|---|
| `VR_SORTEO` | `1` switches the draw on | No |
| `VR_SORTEO_SOLO_DEL_SITIO` | `0` would let any payment with the note be valid. If it is not set, only the ones from the site | No |
| `VR_ACTAS_SEMILLA` | The seed of the records wallet. Without it, the records are written and published on the site, but they are not signed | **Yes: the secrets manager first** |
| `VR_ACTAS_CUENTA` | The address of that wallet. If it is given, the seed has to be that wallet's | No |

**Steps for whoever administers the project, each one with its own approval:**

1. Merge the PR into main.
2. Create the records wallet on Testnet, fund it with the faucet and store its seed in the secrets manager. Never in a chat, the repository or the PR.
3. Set the variables on the server.
4. Confirm or change the age rule and the two assumptions of section 1.

The records wallet only signs `AccountSet` with notes: the code that uses it does not know how to build a payment, only works on the Testnet, does not pay more than 1,000 drops per record and never writes the seed to a log.

## 7. Tests

- **Reader:** `tests/test_sorteo.py` and `tests/test_actas.py`: the rules, the list, the calculation, the seals, the reset of the network, the record with its image, the signature without a network and the routes.
- **Site:** `lib/sorteo.test.ts` (the same calculation, with the same examples), `lib/legales/legales.test.ts` (the terms), `compilado/sorteo.test.ts` (the pages against a fake reader, switched off and switched on) and `navegador/sorteo.test.ts` (session, "Check it yourself", shelf, accessibility and mobile).

## 8. What nobody has seen yet

- **Real Xaman.** An entry was never signed on a phone. The request fixes the wallet that signs (`Account`); it still has to be seen that Xaman respects it and how it shows the ticket.
- **The records wallet on the network.** Signing and sending were tested with a fake network.
- **Screen and ear.** The pages were reviewed through their HTML and, on GitHub, in a test browser. The tune has not been heard.
- **The translations** are drafts, like those of the rest of the site.
- **The terms** are a draft without a lawyer. Section 0 says that nothing on the platform is a game of chance; here luck decides, with no bet and no prize of value. It was left as it is.
