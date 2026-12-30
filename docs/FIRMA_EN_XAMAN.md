# Waiting for Xaman without getting stuck

Connecting and voting depend on another app. On a phone the tab goes to sleep when the person switches to Xaman, and sometimes Xaman comes back in a new tab. This document says how the site waits and how it avoids paying twice.

What the fan is told at each moment is in [FASES_DEL_VOTO.md](FASES_DEL_VOTO.md).

## 1. What happened (December 24, 2026)

On a real Android phone, the vote sheet was left with no way out three times. The causes were reproduced with the real Xaman libraries:

| What was seen | Why |
| --- | --- |
| "Connecting…" forever | Xaman came back in another tab and that tab opened the session. The original tab waits for a message from a window that no longer exists: `authorize()` of `xumm` never finishes. |
| "Preparing the signature request…" forever | The payments of `xumm` wait for the library to finish connecting, and that does not happen if it started without a receipt, if another tab deleted the receipt or if its `ping` fails. The same happens if the second query, after the request is created, does not answer: the request exists in Xaman and the sheet does not know it. |
| "Waiting for your signature" with the vote already counted | The notice arrives over a WebSocket. If the tab was asleep, the notice is lost, and the library reconnects but does not ask what happened. |

That same day, on the new database and with a newly made account, the server opened the session but the page on screen was left without a wallet and without asking the age. When connecting there are two tabs, and Xaman can answer both: the one that was waiting, through the window that opens and closes, and the one that Xaman opens when it comes back. Both use the same challenge, which works once. The one that arrived second received "was already used" and disconnected, and disconnected the other tab too.

## 2. The rules

1. **No wait is endless.** Connecting releases the button after 3 minutes; preparing, after 20 seconds; the signature request expires in Xaman after 10 minutes (`expire`; it used to last one day).
2. **It can be canceled from the first moment**, and canceling here cancels in Xaman. Closing the sheet without signing does too.
3. **On coming back, the page asks.** When it regains focus, when it becomes visible, when it is unfrozen, and every few seconds while the page is visible (`lib/espera.ts`).
4. **Never two live requests for the same payment** (`lib/wallets/solicitud.ts`). The one that is on its way is noted in the browser (`vr-solicitud:voto`, `vr-solicitud:apoyo`). Before another one is created, the site looks at what happened to it: signed, that is the vote; open and the same, it is resumed; open and different, it is canceled; no answer, no other one is requested until it expires.
   - **A signed payment may not get in.** Xaman sends it, and if the network asks for a higher fee it leaves it in the queue ("Transaction queued"). Each payment carries inside it the last ledger in which it is accepted (`LastLedgerSequence`): past that one, it never gets in. The vote asks for 100 ledgers, about 5 minutes (`lib/wallets/limite.ts`); without that request, Xaman set 18, one minute. The queue and the fee depend on the network and on Xaman, not on the site.
   - **Only then is another signature requested.** The reader says up to which ledger it had read before looking for the payment (`read_until` in `/votes/{chain}/{tx}`). If it is already past the last one and the payment is not there, the sheet says that the vote did not get in and lets the person vote again. While that is not known, no other one is requested (`lib/veredicto.ts`).
   - **Counting sooner.** The page asks about the vote as soon as it is signed, and then every second (every 2 from 20 seconds on, every 5 from one minute on). Asking about a payment that the reader does not see yet brings forward its next read of the network (`Bell` in `ingest.py`): without that, the vote waited for the round that comes every 5 seconds. At least one second passes between two reads, and there are 30 early reads per minute shared among everyone; past that number, the reader reads at its usual pace. If the last read failed, or the Testnet looks as if it was reset, nobody hurries it. Bringing a read forward counts nothing: "confirmed" still appears only when the reader has already counted the vote.
   - **"Signed!" is only for what was just signed.** If what was signed was an earlier vote, the sheet says that that one is still on its way and that the new one was not sent.
   - Still to be seen with a real phone: that Xaman adds the 100 ledgers to the current one, as its documentation says.
5. **Reloading resumes** the vote that was halfway through signing.
   - **The reader is always asked with the current session** (`components/useVotar.ts`). On returning, the wallet is sometimes known before the session. Until December 29, 2026 the sheet kept asking without it, so with Xaman not answering, someone who hides their votes kept reading "Your turn: open Xaman" with the vote already counted.
   - **Xaman returns to the topic page.** On a phone, the request carries the address of the page where it was requested (`return_url`, `lib/wallets/regreso.ts`). Without it, Xaman only offers "Close" and the person stays there: that is what happened on December 24. Xaman usually opens it in another tab, and that tab resumes the vote on its own.
   - **If Xaman does not answer on the way back, it is not an error of the vote.** The new page asks the reader whether the vote with no price is already with that candidate, and asks Xaman three more times; if nobody knows yet, it shows the same request again and keeps waiting. Before, it said "We couldn't check your last request" with the vote already counted (December 24). The reason Xaman gave stays in "Copy details".
   - **Connecting also returns to the current page.** The Xaman library remembers the page where it was created, and changing the language or the topic does not reload it: with the site switched to Spanish, connecting came back in English (December 24). The address is set when Xaman is opened (`lib/wallets/hiloDeXaman.ts`).
   - **Xaman may return in another browser** (December 30, 2026). It opens the address in the phone's default browser, which may not be the one where the request was made: the installed icon, a link opened inside another app or a second browser. The session and the vote stay where they were asked for, so there the site appeared without a wallet, asked the age again and let the person vote a second time. That is what the records of a real test on a phone suggest: four sessions opened in twenty minutes, none closed, and two payments for the same candidate, the second one not counted. In the test copy, returning in the same browser always keeps the session. Now the return address carries a mark that opens nothing (`?back=xaman`), the browser notes the time of its last request (`vr-pidio`) and, if the page arrives with the mark in a browser that asked for nothing and has no session, a notice at the top says where the vote is and how to avoid it (`components/OtroNavegador.tsx`, `lib/wallets/otroNavegador.ts`). The mark is removed from the address on arrival. Still to be seen on a real phone.
   - On a computer it is not sent: whoever scans the code has the page on the other screen.
   - Only the vote returns this way. Support and the Jury Room signature are not resumed in another tab, and there the person has to go back by hand.
   - **Inside Xaman the person reads what is being signed** (`indexer/voteranking_indexer/firma.py`): who the vote is for, in which topic and how much it costs, in the language of the page. It appears at the very top, under the name voteRanking (Xaman's public code, `AppInfo.tsx`), and it allows 280 characters (API reference, `custom_meta.instruction`). If it cannot be built, the vote is requested anyway. The "Transaction JSON" box is seen only by those who have Xaman's developer mode switched on. **Before Mainnet, "This is test money" has to be removed.**

6. **No trace is left on a shared phone.** The entry holds the wallet and the candidate. On signing out, on deleting the account or on signing in with another wallet they are removed right away, and the open request is canceled in Xaman. If it can still be signed, only its number and the amount remain until it expires, so that two payments are not requested.
7. **What has expired is deleted when the site loads.** If it had been signed, the site first checks that the reader already counts the vote. After one hour it is always deleted.
8. **A challenge that was already used does not disconnect without asking.** First the server is asked whether another tab of this browser opened the session of that same wallet, for about 4 seconds. The same happens when the page loads with a receipt that does not have a session yet.
9. **The latest thing known wins.** If the person signs in, signs out or answers the age while the page is asking who is signed in, that answer is discarded and the question is asked again. A notice that arrives in the middle of a question is handled when the question finishes.

## 3. What did not change

- **One signature** to connect and sign in, with its single-use challenge and its expiry.
- The tab that was waiting **opens no session**: it only reads the one the server already opened, and only if it belongs to the same wallet as the saved receipt.
- A signature that arrives after canceling connects nothing. One that arrives after the time limit does, if no other one was started.

`xumm` stays for the single signature. Payments go through `xumm-sdk`, the piece that it uses internally, with the receipt of that moment.

## 4. The window that opens and closes when connecting

It belongs to Xaman (`oauth2.xumm.app`) and `xumm` opens it. On a phone it is a blank tab, and sometimes it stays open. On December 24 it was decided that the user never sees it: our server creates the requests and the page only shows the "Open Xaman" button (`docs/CUENTA.md`, section 2). It appears again only if `VR_XAMAN_API_SECRET` is missing.

The rules above apply the same way on that path (`lib/wallets/servidor.ts` uses the same wait, `solicitud.ts`). This changes:

- The half-finished sign-in is noted in `vr-entrada`, with the number that opens the session. The tab that Xaman opens on the way back finishes it with that entry: nothing is read from the page address.
- Xaman's immediate notice (the WebSocket) only serves to ask sooner. Who signed and what happened is stated by our server.
- Since December 27, 2026 the server answers from memory, and Xaman notifies the server when someone signs. The page tells it when it is worth looking again (`getNow`): on coming back, if the WebSocket said something, and whenever requesting another payment depends on the answer. Everything is in [AVISOS_DE_XAMAN.md](AVISOS_DE_XAMAN.md).
- On signing out, what is still open in Xaman is canceled **before** the session is closed: afterwards it would no longer be possible.
- **The session is opened once and can be handed over again (December 30, 2026).** On a phone, Xaman can come back to the very tab, or home-screen icon, that asked for the signature. That page reloads while the answer carrying the session is on its way, and the answer is lost. The server had already opened the session, so the new page was told the signature was used and stayed disconnected, with no notice. In a real test on a phone, from the icon, four signatures in a row were accepted and none stayed. Now, whoever holds the single-use number gets **the same** session again for ten minutes (`_open` in `xaman.py`). It is kept only in the server's memory, no second session is opened, and it is not handed over once the person has signed out. If the server restarts in between, the person signs again.

- Whoever votes and signs in with one signature uses the same entry as any vote (`vr-solicitud:voto`), with the number that opens the session and without a wallet, because it is not yet known which one it is. Once signed, it belongs to the wallet that signed, and from there on it is a vote like the others: the rule of not requesting two payments is the same. The new tab asks about it for as long as it is alive, not only for a few seconds, because once the request is signed the vote has already gone out.

## 5. What is still to be verified

With Xaman and a real phone: that on signing it opens the topic page (its documentation says so), that it accepts `expire` from the browser, that it allows canceling and querying the request with a new receipt, and how it returns on iPhone. The tests use a fake Xaman.

With the site added as an icon on the phone ([EN_EL_CELULAR.md](EN_EL_CELULAR.md), section 5): that on Android Xaman returns to the icon, and what happens on iPhone, where the icon shares nothing with Safari.

## 6. When Xaman opens without showing the request (December 29, 2026)

**What was seen.** On a real Android phone, a fan tapped "Open Xaman to sign", Xaman opened, and the request was not there. After leaving Xaman and going back in, it appeared, was signed and counted. The next vote, minutes later, opened normally with about one second of loading.

**What the site does.** The button only appears once Xaman has answered with the request, so the site never opens Xaman before the request exists.

**The most likely cause is in Xaman for Android.** Its authors reproduced the same symptom on December 5 and 6, 2026: if Android had ended the app in the background, opening a request, from a notification or from a **link**, starts the app, asks for the passcode and stays on Home without the request (with a link, 0 of 2 tries showed it; 2 of 2 with the correction). The correction is in the code of version 5.5.0. The newest version seen in the stores on December 29 was 5.4.0, from late November. It cannot be proven for that vote: nothing recorded the state of the app on that phone.

The second of loading in the normal case is Xaman fetching the request and, since 5.4.0, checking the account before it enables "Slide to accept".

**The way out.** On a phone, whoever tapped the button and comes back without having seen the request finds, after 3 seconds, "Open Xaman again" and one line that explains it (`components/AbrirXaman.tsx`). It is the same link to the same request: rule 4 still holds and no second payment is requested. If Xaman says that the request was opened, the line is removed. It is used when connecting, voting, supporting, in the Piece Draw and in the Jury Room.

**Still to be verified** with a real phone whose Xaman was ended by Android, because the tests use a fake Xaman.

Sources (read on December 29, 2026): https://github.com/WietseWind/Xaman-App/issues/728, https://github.com/WietseWind/Xaman-App/pull/736 and https://help.xaman.app/app/current-version/current-release

## 7. Only the connected account signs (December 30, 2026)

**Switched on for everyone** since December 30, 2026, after a trial on a real phone. Without `VR_SOLO_LA_CONECTADA` in the reader, requests go out as before and the site says nothing new.

**What happened.** In Xaman the person picks the account that signs. Whoever had another account open signed with that one, and the vote belonged to an account that was not the one connected here. The site says so afterwards ("You signed with another account in Xaman"), but the vote is already cast.

**What was decided.** Only the connected account can sign. The request tells Xaman who may sign it (`options.signers`, with that one address), and Xaman enforces it.

| Request | Does it carry it? |
| --- | --- |
| Free vote, moving the vote, Boost, support and entry to the Piece Draw, with the wallet connected | Yes. The server builds them all in one place (`WalletRequests.create`, `xaman.py`) |
| Connecting the wallet | No: until it is signed, nobody knows which account it will be |
| Voting and signing in with one signature | No, for the same reason. The account that signs is the one that gets connected |
| The fingerprint of a list | No: the project account signs it, not the admin's |
| Requests made from the browser, if the server did not ask for signatures | No. The published site does not use them |

**What the person sees in Xaman:**

- With another account open, Xaman offers only the connected one. There is nothing to switch. Seen on a real phone on December 30, 2026: the vote was signed with the connected account and it counted.
- Read in its public code and not yet seen on a phone: if Xaman does not have that account, or has it as read-only, it does not let them sign: "This request can only be signed by (the address). This accounts are not present with signing access."

**What the site says.** Next to the button that opens Xaman: "Only (the account), the account you connected here, can sign this. If Xaman says it doesn't have it, sign out here and connect with the one you use there." (`components/AbrirXaman.tsx`). It appears only when the request carries it. The notice after signing with another account stays, in case Xaman ever lets one through.

**How to switch it on**

1. On the server, `VR_SOLO_LA_CONECTADA=<your wallet>`: only the requests of that wallet carry it. With several wallets, separate them with commas.
2. On a real phone with two accounts in Xaman: open the other one, vote here and see that Xaman offers only the connected one.
3. `VR_SOLO_LA_CONECTADA=1` extends it to everyone. Empty, it is switched off on restart.

**Still to be verified** with a real Xaman: what it says when it does not have the connected account, or has it as read-only. The tests use a fake one.

Sources (read on December 30, 2026): https://raw.githubusercontent.com/XRPL-Labs/Xaman-App/main/src/screens/Modal/ReviewTransaction/Steps/Preflight/PreflightStep.tsx, https://github.com/WietseWind/Xaman-App/issues/504 and the request types of `xumm-sdk`. Xaman's guide for grouped transactions writes the option as `signer`, with a single address: https://docs.xaman.dev/concepts/special-transaction-types/batch-multiple-inner-signers
