# Where the vote stands

A vote goes through twelve phases and through four hands: the fan's, the site's, Xaman's and the network's. This document says which they are, what the fan is shown in each one and how it is checked. On December 24, 2026 it was chosen that the checker lives in the site.

## 1. The phases

The list is in `frontend/lib/fases.ts`, and the texts, the tests and the details that the fan can copy come from there.

| # | Phase | Who finishes it | What is seen |
|---|---|---|---|
| 1 | Choosing | The fan | The vote sheet with its options |
| 2 | Preparing the connection | The site | "Connecting with Xaman" |
| 3 | Approving in Xaman | The fan | "Your turn: approve in Xaman. Nothing is charged." |
| 4 | Opening the session | The reader | "Connecting with Xaman. Almost there." |
| 5 | Stating the age | The fan | The question, and that their choice is saved |
| 6 | Checking whether another vote is on its way | The site | "Preparing your vote in Xaman" |
| 7 | Requesting the signature | The site | "Preparing your vote in Xaman" |
| 8 | Signing | The fan | "Your turn: open Xaman", and once it is opened "It's open in Xaman" |
| 9 | Sending the payment | Xaman | "Signed! Writing your vote on the chain." |
| 10 | Getting into the chain | The network | The same, or that it is in the queue |
| 11 | Counting | The reader | The same, or that the counter is running behind |
| 12 | Celebrating | The site | The party |

Whoever votes and signs in with one signature ([CUENTA.md](CUENTA.md), section 2) goes through the same phases in another order: choosing, stating the age, requesting the signature and signing. The session opens on signing, while the payment is on its way. If the reader reads the payment before the account is open, it answers that the vote is waiting (`waiting`); the sheet keeps asking for up to 30 seconds before saying that it did not count (`RITMO.cuenta`). The separate connection (2 and 3) does not happen. `frontend/lib/wallets/unaFirma.test.ts` walks through that path.

## 2. The states

Each state has a number, which is also the number of its drawing and its vibration (section 5). It is conveyed with a text and a colored line, and color is never the only signal.

| # | State | When |
|---|---|---|
| 1 | `cargando` | The request is being prepared, or the person came back from Xaman and the page is asking what happened |
| 2 | `conectando` | The site or the reader is opening the connection |
| 3 | `te_toca` | The fan still has to do something in Xaman |
| 4 | `abierto` | The fan already opened the request (`meta.app_opened`) |
| 5 | `conectado` | The fan has just signed in |
| 6 | `escribiendo` | Signed: the network is receiving it |
| 7 | `en_fila` | The network answered `terQUEUED`: there is a queue |
| 8 | `tarda` | One minute passed, the reader is not advancing, or the wallet does not have enough test XRP |
| 9 | `exito` | The vote counts |
| 10 | `cancelado` | The fan said no, or the request expired |
| 11 | `no_entro` | The payment can no longer get in. Nothing was charged |
| 12 | `falla` | Something broke, or there is no internet |
| 13 | `no_conto` | The payment got in, but the rules do not count it as a vote |

States 11, 12 and 13 interrupt the screen reader (`role="alert"`). The others wait their turn.

## 3. The rules

1. **The site says who has the ball.** "Your turn" appears only when it really is the fan's turn.
2. **If the wallet cannot pay, the site says so.** When XRPL answers that the account does not exist on the Testnet or that its XRP is not enough (`terNO_ACCOUNT`, `terINSUF_FEE_B`, `tecINSUFF_FEE`, `tecUNFUNDED_PAYMENT`), the sheet and the bar say that test XRP is missing and link to the steps of the wallet guide. Before December 31, 2026 the sheet stayed on "Signed!" for about 5 minutes and then said, with no reason, that the vote had not made it. It keeps the drawing and the sound of `tarda`: rules 3 and 4 still hold.
3. **A vote is given up as lost only when the reader knows it**, from the last ledger of the payment ([FIRMA_EN_XAMAN.md](FIRMA_EN_XAMAN.md)). Whatever Xaman or the network answers only changes the text of the wait.
4. **While that is not known, the fan is asked not to sign again.**
5. **The network and the reader are told apart.** If the reader has gone 30 seconds without advancing, the site says that the one running behind is our counter.
6. **Closing the sheet does not leave the fan in the dark.** With the vote signed, the bottom bar follows it ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), also when the fan goes to another page of the site, and says how it ended. Tapping it opens the full journey. On reload, the sheet resumes the vote.
7. **The times that are promised are the ones that are known:** a few seconds when it goes normally, about 5 minutes in the queue, which is how long the payment lives.

## 4. "Copy details"

When something does not go as usual, the fan can copy the phases, their times (in UTC) and the payment number to ask for help. It is in English and **does not include the wallet**; the payment number is public on the chain.

It also includes what explains why the network did not take a payment: the code it answered with, the name of the server that Xaman sent it to, and the sequence, the fee and the last ledger it was signed with. On December 24, 2026 two votes stayed at "Transaction queued" and did not get in, with the network almost empty: Xaman only says that when its server answers `terQUEUED`, and neither of the two reached a ledger. With this data, the next one will tell whether it is that server.

It lives in the page's memory: it is not saved, it is not sent anywhere and it is deleted on signing out of the account. That is why it does not change what is measured ([MEDICION.md](MEDICION.md)).

## 5. The drawing and the vibration

The sample was approved on December 24, 2026 and it went in that way, without changing the drawing or the patterns. It is **a single scene** with three places (this page, Xaman and the chain) and a ballot, the vote, that travels between them: `components/EscenaDelVoto.tsx` draws it and `app/estados.css` moves it.

| # | State | The ballot | Vibration (ms: vibrates, pauses, vibrates) |
|---|---|---|---|
| 1 | `cargando` | It waits with a clock and a light runs along the path | No vibration |
| 2 | `conectando` | It moves toward the phone, and the phone toward it | 12 |
| 3 | `te_toca` | It waits; the phone jumps with a notice | 20, 60, 20 |
| 4 | `abierto` | It is inside the phone, above an unsigned line | No vibration |
| 5 | `conectado` | It stays joined to the phone by a lit path | 20 |
| 6 | `escribiendo` | Already signed, it reaches the chain and a pencil writes | 20 |
| 7 | `en_fila` | It is the last of three in front of the chain | 10 |
| 8 | `tarda` | The same as when writing, halfway through the step and with the clock advanced | No vibration |
| 9 | `exito` | It enters the block and the seal lands | 30, 50, 60 |
| 10 | `cancelado` | It returns to its place and goes dark | 8, 44, 8 |
| 11 | `no_entro` | It comes back whole, with a circular arrow | 60, 80, 60 |
| 12 | `falla` | It stays whole; what is cut is the path | 60, 80, 60 |
| 13 | `no_conto` | It stays to one side of the block, with a notice | 60, 80, 60 |

- **Where it appears.** Large and with labels in the vote sheet, where it is the same scene from beginning to end. Also in the journey that the bar opens. Small and without labels next to the other connect buttons. In practice mode without a wallet it does not appear.
- **The text says things.** The drawing always goes next to the text of the state, and the screen reader does not hear it.
- **With animations paused** the still pose of each state remains, which is understood on its own, and it does not vibrate.
- **It vibrates only once on entering a state** (`lib/tactoDelVoto.ts`), even if the sheet and the bar say the same thing one after the other. In the sheet, states 6 and 9 vibrate with the party, which already did so.
- **It also sounds, with the same rule and at the same moment.** Each state has its family in [the language of sound](SONIDO_Y_ANIMACION.md#the-language-of-sound). State 12 sounds as a failure or as an error depending on its cause. A request that ran out of time is a failure, and the text says so instead of saying that it was canceled.
- **While the fan is in Xaman the page cannot vibrate.** The haptic tap waits for the fan, who on coming back feels the one of the state they find.
- Safari on iPhone does not let pages vibrate: there the drawing and the text remain.

## 6. How it is checked

`frontend/lib/wallets/recorrido.test.ts` walks through a whole vote with a fake Xaman, a fake network and a fake reader. There is one test for each phase and one for each failure, and the last test fails if a phase that nobody tests is added to the list. `frontend/navegador-cuenta/atasco.test.ts` repeats it in a real browser, with the bar and the accessibility check. `frontend/lib/escenaDelVoto.test.ts` guards the drawing and the vibration: that each state has its pose, that only transform and opacity move, and that nothing vibrates twice or while paused.

The failures tested: the network queue, the payment that expired without getting in, the sheet closed in the middle of a vote, the reader stopped, no internet, the payment that does not count, canceling, an earlier vote on its way and the session that was opened in another tab.

## 7. What is missing

- **Seeing it with Xaman and a real phone.** That Xaman reports that the request was opened and that it says `terQUEUED` comes from its documentation. If it does not say so, the fan sees the normal text of the wait and, after one minute, the text that says it is taking long.
- Feeling the vibration on a real Android phone: each motor is different, and the patterns are changed in `lib/fases.ts`.
- Support (`SupportPanel`) and the Jury Room signature still have their earlier waiting texts.
