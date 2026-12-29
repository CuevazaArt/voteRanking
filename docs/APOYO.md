# Supporting the project

The "Support" button: a voluntary contribution to voteRanking, signed with the wallet just like a vote. Built in December 2026 with **only XRP on the Testnet**. What depends on Xaman and on the Testnet is written but **still has to be tested for real** (see section 7).

On December 15, 2026 the request was to start with this button, to leave the door open to other cryptos and to the main payment methods, and to treat the subject of money as a whole subject of its own, after the project works. That is why there is a single form of support switched on here and none of the rest.

## 1. What the fan sees

1. In the header there is a pink button, **♥ Support**, and a link in the footer. Both lead to `/contribute`.
2. The page offers three amounts (1, 5 and 20 XRP; 5 comes selected) and "Other amount", between 0.1 and 1,000 XRP.
3. If no wallet is connected, the button connects it first. After that it says exactly what is going to happen: "Support with 5 XRP".
4. It is signed in Xaman: a button on a phone, a QR code on a computer.
5. When it is sent, the thank-you marimba plays, cut paper flies and the "Thank you" seal appears, with a link to see the Support payment in the public explorer.

The page always says four things: it is voluntary and gives no votes, places or advantages; it stays in plain view of everyone; it cannot be undone; and for now it is test XRP, which is not worth any money.

In **practice mode** (without a Xaman key) the path is the same, but nothing is sent and the page says so before and after.

## 2. A Support payment is not a vote

Votes and Support payments arrive at the same project account. What tells them apart is the payment's note (memo):

| Payment | Note type | Data |
|---|---|---|
| Vote | `voteRanking/v2` | topic and candidate |
| Support | `voteRanking/apoyo/v1` | A thank-you drawing, the same for everyone |
| Support without a drawing | `voteRanking/apoyo/v0` | `{}` (empty) |

The reader only counts as a vote a payment with a vote note (`indexer/voteranking_indexer/memo.py`). A Support payment adds no votes, does not use up the free vote and does not enter the vote log. Its transaction is, however, stored whole in the site's copy ([DATOS_EN_RED.md](DATOS_EN_RED.md), section 1 bis). There are tests for both parts: on the site (`frontend/lib/apoyo.test.ts`) and in the reader (`indexer/tests/test_memo.py`, `test_votes.py`, `test_gracias.py`).

### The thank-you drawing

Until December 26, 2026 the note was empty. That day it was decided to put a thank-you drawing in it: it meets two of the [ledger rules](DATOS_EN_RED.md#1-bis-the-three-rules-for-using-the-ledger) at once, because it fills with quality the space of a transaction that already exists (rule 1) and says nothing about whoever supports (rule 2).

```
 Thank you for supporting voteRanking
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
 *   .   *   .   *  *   .   *   .   *
   .       .      /\      .       .
 *    ,,=THA=,_   \/   _,=NKY=,,    *
   _OUTHANKYOUTH,    ,ANKYOUTHANKY_
  )OUTHANKYOUTHANK  YOUTHANKYOUTHAN(
 ,KYOUTHANKYOUTHANKYOUTHANKYOUTHANKY,
 OUTHANKYOUTHANKYOUTHANKYOUTHANKYOUTH
 )ANKYOUTHANKYOUTHANKYOUTHANKYOUTHAN(
  KYOUTHANKYOUTHANKYOUTHANKYOUTHANKY
   OUTHANKYOUTHANKYOUTHANKYOUTHANKY
 .  "OUTHANKYOUTHANKYOUTHANKYOUTH"  .
  *   "ANKYOUTHANKYOUTHANKYOUTH"   *
     .  "ANKYOUTHANKYOUTHANKY"  .
  .    *  `OUTHANKYOUTHANKY`  *    .
   /\        "OUTHANKYOU"        /\
   \/   .      "THANKY"      .   \/
 *    .    *     OUTH     *    .    *
        /\        ""        /\
   . *  \/   .          .   \/  * .
 *          *  .      .  *          *
 .   *   .   *   .  .   *   .   *   .
The same heart for everyone who lends
   a hand. It beats because of you.
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
           voteRanking.app
```

- **It is the same for everyone.** It carries no name, amount, date, message or candidate. The amount and the wallet are visible in the payment, as in any XRPL payment.
- **It fills the note.** The drawing weighs 987 bytes of the 997 that fit: the network allows 1,024 and 27 belong to the wrapper and the type.
- **It is read when signing.** It is ASCII text 38 characters wide, like the [art of each vote](ARTE_DEL_VOTO.md#2-why-it-is-text-38-characters-wide), so that Xaman shows it as it is on a phone.
- **The Support payment never fails because of the drawing.** If it is missing, does not fit or is not ASCII, the payment goes out with the earlier empty note.
- **It has no switch.** It goes in every Support payment as soon as it is published. The variable for the art of the votes (`VR_ARTE_DEL_VOTO`) does not touch it.

**To change it:** write the new one in a text file and run `python herramientas/arte/gracias.py archivo.txt`. The script checks it and leaves it in the two places that use it: the server, which builds the payment (`gracias.txt`), and the site, which builds it when the server does not ask for the signatures (`gracias.ts`). Support payments that are already signed keep their own.

## 3. How to add another form of support

The forms of support live in a list, `FORMAS_DE_APOYO`, in `frontend/lib/apoyo.ts`. Today it has one entry:

```ts
{ id: "xrp-testnet", tipo: "wallet", cadena: "xrpl-testnet", moneda: "XRP", ... activa: true }
```

The page does not name XRP or the Testnet in its logic: it reads the list. To add another form, this is what has to be done:

1. **Another currency on a chain with a wallet** (for example another XRPL network, or later on another chain): add an entry with `tipo: "wallet"`, its chain (it must exist in `frontend/lib/chains.ts`), its smallest unit, its amounts and its limits. If the chain is not XRPL, its own way of building the transaction is also needed (today `transaccionDeApoyo` builds an XRPL payment) and a wallet connector for that chain (`frontend/lib/wallets/`).
2. **A payment method that is not a wallet** (card, bank transfer, a payment processor): add a new `tipo` to `FormaDeApoyo` and its own step in `SupportPanel.tsx`. The rest of the page (amounts, texts, thanks, party) is reused.
3. Setting `activa: false` switches a form off without deleting it.

With more than one active form, the page will need a form selector; today it does not exist because there is only one.

**None of this is integrated or decided.** Adding a chain or a payment processor is a pending decision, with a tax review and a lawyer's review before Mainnet.

## 4. Where each thing is

| What | Where |
|---|---|
| Forms of support, reading the amount, note and transaction, with tests | `frontend/lib/apoyo.ts`, `apoyo.test.ts` |
| All the Support texts, in the six languages, with tests | the `apoyo` section of each dictionary in `frontend/lib/i18n/` (`es.ts` is the source one), `i18n/apoyo.test.ts` |
| Page, one per language (`/en/contribute`, `/es/contribute`…) | `frontend/app/[lang]/contribute/page.tsx` |
| Panel to choose, sign and give thanks | `frontend/components/SupportPanel.tsx` |
| Header button and footer link | `frontend/app/[lang]/layout.tsx` |
| Thank-you sound and party | `thanks` in `frontend/lib/sound.ts`, `celebrateSupport` in `frontend/lib/celebrate.ts` |
| Styles | the "Apoyar al proyecto" block in `frontend/app/globals.css` |
| The thank-you drawing and the note the server builds, with tests | `indexer/voteranking_indexer/gracias.txt`, `gracias.py`, `indexer/tests/test_gracias.py` |
| The same drawing, for the site | `frontend/lib/gracias.ts` (written by `herramientas/arte/gracias.py`) |
| The note types of a Support payment, on the reader's side | `MEMO_TYPE_THANKS` and `MEMO_TYPE_SUPPORT` in `indexer/voteranking_indexer/memo.py` |

The texts live in the language system ([IDIOMAS.md](IDIOMAS.md)): the `apoyo` section of each dictionary, plus two texts of the identity's sample page (`identidad.sonidos`): "Thank-you for support" and "See the thank-you for support". To change a text, it is changed in `es.ts` and in the other five languages. The translations are drafts, like those of the rest of the site: someone who speaks each language still has to review them. In no language is the word equivalent to "donation" used; `i18n/apoyo.test.ts` watches over this. Amounts are written as in the page's language ("2.5 XRP" or "2,5 XRP") and the field accepts a point or a comma.

## 5. Accessibility

- It is a page with its own address, not a window on top of another one: it can be linked to, and it works with a keyboard and a screen reader without focus traps.
- The amounts are a native group of options (a `fieldset` with radio buttons): they are moved through with the arrow keys and the screen reader says which one is selected. The selected one carries a check mark in addition to the color.
- The "Other amount" field has a visible label, says its limits and, if something is wrong, explains what to do; the error is announced. It warns while the person types if typing more will no longer fix it ("5000"), and otherwise on leaving the field ("0").
- At each change of step, the focus goes to the step's title.
- Controls of at least 44 pixels. The heart on the button only beats on hover or focus, and it does not beat with "reduce motion".
- With "reduce motion" there is no cut paper and no vibration: the sound (if it is switched on) and the fixed seal remain.
- The pink of the button with night ink on top passes AA contrast (the identity's colors have their tests in `frontend/lib/verbena.test.ts`).

It was reviewed on the code. It still has to be seen in a real browser, with a screen reader and with Axe.

## 6. Open decisions

What was built uses reasonable values so that it can be tested. None of this is decided:

1. **Which account the Support payment reaches.** Today it reaches the project account, the same one as the votes. Separating a treasury account is a decision about money and accounting.
2. **Whether a tally of the Support payments is kept.** Today the reader ignores them: there is no total received, no list of Support payments and no thank-you wall. The payments are public on the chain, so it can be built later without losing any of them.
3. **Other cryptos and payment methods.** Which ones, in what order and with which provider.
4. **The word.** The site says "Support" and "to support". "Donación" and "donativo" (donation) have tax consequences, so they were left out until a lawyer looks at it (there is a test that guards this).
5. **The legal text.** What the page must say with real money: refunds, minors, receipts, taxes.
6. **Amounts and limits.** 1, 5 and 20 XRP, between 0.1 and 1,000, are provisional.
7. **Everything before Mainnet.** The button only works on test networks. Switching it on with real money needs a tax review and a lawyer's review.

## 7. What still has to be verified

None of this could be tested from where it was built:

- The page in a real browser and on a phone.
- A real Support payment with Xaman on the Testnet: that the signature request arrives, that the payment goes out to the project account with its note and that the reader does not count it as a vote in the real database.
- How the thank-you drawing looks in Xaman, on a real phone, before signing.
- That the link to the explorer (`https://testnet.xrpl.org/transactions/…`) opens the transaction. The address was written according to the official XRPL explorer, but it could not be opened.
- The site does not wait for the chain's confirmation: it says "signed and sent" when Xaman reports it, and leaves the link to check it. If confirmation on the page is wanted, the reader would have to read the Support payments (point 2 of the previous section).
- A person could build by hand a payment with a Support note and a vote note at the same time. That payment is read as a vote, with the usual rules (the amount must be enough). The site never builds a payment like that.
