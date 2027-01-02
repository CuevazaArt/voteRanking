# Voting with a wallet that isn't Xaman

> Decision of the founder (December 30, 2026): **one base of our own, and each wallet behind it.** Joey went first, on the computer. On January 1, 2027 the founder asked for the rest, starting with the ones that remove a barrier, and on January 2, to open them to everyone and announce it, with GHOSTSIG shown as under maintenance. [Decided]
>
> **It opens from the server.** Without `VR_WALLETS_ABIERTAS` or `VR_OTRAS_WALLETS` on the server, the site names no other wallet, downloads nothing new and works exactly as before.

| Wallet | Where it signs | What the fan installs | Phone |
| --- | --- | --- | --- |
| Xyra | A web window of its own | Nothing | Yes |
| GHOSTSIG | A web window of its own, with a passkey | Nothing | Yes |
| Joey | Browser extension | The extension | No |
| Crossmark | Browser extension | The extension | No |
| Otsu | Browser extension | The extension | No |
| MetaMask | Browser extension | The extension, and the XRPL Snap it offers the first time | No |

Xaman stays as it was, and it is still the first option on a phone.

## 1. What the fan sees

1. On a computer, **Connect wallet** opens a small window. It groups the wallets by what they ask for: nothing to install, on the computer, on the phone. It only shows the wallets that are open, and next to each one, before tapping it, what it asks for: an extension set to the Testnet, a window of its own, or the device's fingerprint, face, or PIN.
2. With **Xaman**, the window closes and everything goes on as always.
3. With another wallet, the window stays open and says which step they are on. The first time there are **two approvals** in the wallet: sharing the account, and signing to come in. The second one is free and is never sent to the ledger.
4. After that, **each vote is one approval**, with no code to scan and no other app.
5. **The account says which wallet they are in with**: "Connected with Joey".

While a wallet has the vote, the sheet shows which one to go to, and says that the page moves on by itself as soon as it is signed: if the page still waits, the wallet hasn't answered. With **Crossmark** it also says beforehand that its window may show a long code, which is the signature, and then stay on its logo, and that it can be closed once the page has moved on.

Each wallet goes with its name, and with its logo where its rules allow it ([INDICATIVOS.md](INDICATIVOS.md), "Wallets").

While the wallet waits for an answer, the site says where the request is: with Joey open in the side panel, its window may not come up, and the request waits behind the icon in the browser's toolbar. If the fan cancels on the page while connecting, the site also withdraws what was left waiting in Joey. If Joey stops taking requests, the site says to answer the one that is waiting, or to wait a couple of minutes.

**If connecting fails, the notice appears right under the wallet that was picked.** The list goes back to where it was, the notice is scrolled into view, and the keyboard focus returns to that wallet's button. Until January 2, 2027 the notice went at the top of the window, away from the wallet. In the first try with MetaMask the list was scrolled down, it failed for lack of test XRP, and what we heard was "nothing happens".

On Testnet, **Joey shows a warning on every signature**, "You are not on Mainnet", with a box to tick before signing. It is right: a signature doesn't say which network it is for. The site tells the fan before they sign, and only says what we guarantee: signing to come in has no payment and we don't send it anywhere, and we only send the vote to Testnet. Why that vote can't enter Mainnet is in section 2.

With **Xyra** and **GHOSTSIG** there is one more tap before each signature: **Open Xyra**. Browsers only let a page open a window right after a tap, and by the time the payment is ready the first tap is too old. GHOSTSIG keeps its window open for a moment after sharing the account, so signing to come in needs no extra tap if our server answers in time.

**GHOSTSIG signs with a passkey**, so the device asks for the fingerprint, face, or PIN that unlocks it, when creating the account and again on every vote. A Windows computer without a PIN, a fingerprint, or a face set up asks for a USB key instead, and the fan is stuck there. The page can find out beforehand: the browser answers `isUserVerifyingPlatformAuthenticatorAvailable()` without showing anything to the person. If it says no, a line under GHOSTSIG warns about the USB key and suggests setting up a PIN, the phone, or another wallet. The wallet stays in the list, because the answer can be wrong: a password manager or a USB key may do the job. The answer stays in the page. Phones aren't asked: Android offers to set up a screen lock by itself, and some iPhone browsers say no when it is there.

What the page can't find out is whether that passkey can hold an account. GHOSTSIG needs an extra called PRF, and, by the table we read, Windows only gives it since an update of Windows 11 from February 2026. On an older Windows the account would fail after the PIN, and GHOSTSIG's page says so. We haven't seen that happen: on the computer we tried, the PIN was enough.

**MetaMask learns XRPL the first time**, with an add-on that its window calls "XRP Ledger" and asks about twice. The second time comes with "Proceed with caution" and a box to tick, because the add-on manages the keys of the XRPL account. Then it asks to switch to the Testnet. The window says all of this before the fan picks MetaMask, and again while it connects, because that warning with no explanation is a good reason to stop. MetaMask translates its own warning, so each language describes it and quotes the English.

Someone without a wallet can create one in Xyra's window or GHOSTSIG's right there, so the first step waits up to ten minutes. The account still needs test XRP before it can vote, and the site says so.

**If our server turns an account down when connecting**, because it has no test XRP or isn't on the trial list, the window shows the whole address that arrived, with a button to copy it. It may not be the one the person had in mind: in the first trials someone made a second, empty account without noticing, and the wallet's window didn't show which address it was about to share. With **MetaMask** it is the only way to get that address: its XRPL add-on makes one account from MetaMask's own words, has no page of its own, and gives the address to the site without showing it. A new one starts empty, so without this nobody could send it test XRP.

On a phone, **Connect wallet** goes straight to Xaman for whoever already came in with it. If a wallet that works on phones is open, everyone else picks in the window first. The wallets that only work on a computer are named in one line.

## 2. How a vote travels

Xaman creates the payment, shows it and sends it. The other wallets only sign what the page hands them, so our server does both ends (`indexer/voteranking_indexer/signed_votes.py`):

| Step | Who | What happens |
| --- | --- | --- |
| 1 | Server | `POST /jury-room/signed-votes` builds the **whole** payment: account, destination, amount, notes, sequence number, fee and the last ledger it may enter. It adds a seal |
| 2 | Wallet | Shows it and signs it. It has nothing left to fill in |
| 3 | Server | `POST /jury-room/signed-votes/send` takes the signature off, checks the seal and the signature, and sends it to XRPL |
| 4 | Reader | Counts it like any other vote. Nothing changes in the rules or in what is stored |

The sequence number, the fee and the last ledger are read from the network each time a payment is built; none is written by hand. The fee is what the network asks for at that moment, with a ceiling of 0.001 XRP (`MAX_FEE_DROPS`): if the network gets more expensive than that, the vote waits instead of paying more.

The page never sends a payment. The notes, the art and the QR of the vote are built in the same place as for Xaman (`WalletRequests`, `xaman.py`).

### Only what we handed out

The seal is an HMAC of the exact bytes of the payment. When it comes back signed, the server removes the signature and computes the seal again. If one drop, one letter of a note, the destination, the account, the sequence, the fee or the last ledger is different, the seal doesn't match and **nothing is sent**. The only thing a wallet may add is the harmless flag that says the signature is in its canonical form.

It also checks that the signature is valid, that it was made with the master key of the account, and that the account is the one connected here.

**The one exception is Crossmark's deadline.** Crossmark replaces the last ledger it is given with its own and shows it to the person as a risk, with a box to tick. So it gets the payment without that field (`OWN_DEADLINE`), and puts its own. Everything else is checked the same way, and the deadline is checked apart:

- It must be there. Without one, that signature would never expire and nothing would tie it to Testnet.
- It can't be further than 200 ledgers after we handed out the payment, about 10 minutes. That limit travels inside the seal, in plain sight and signed, so nobody can stretch it.
- If either fails, nothing is sent and nothing is paid, the site says so, and our log notes which deadline came.
- A seal made for Crossmark doesn't work for another wallet, nor the other way around.

What this gives up: before, the payment already had its deadline when it reached the wallet. Now that part depends on Crossmark, and we only check it when it comes back. If Crossmark signed without one, our server wouldn't send it, but that signed text would exist in the person's browser. It is worth 0.000001 XRP plus the fee.

Nothing is stored in the database, so there is no migration.

### Only on Testnet

With Xaman, each request says its network and Xaman enforces it (`force_network`). A bare signed payment can't say it: XRPL forbids the `NetworkID` field on networks whose number is 1024 or less, and Testnet is number 1. So the same signed bytes could be copied to another network where that account exists with the same sequence number. This is what prevents it:

| Where | What prevents it |
| --- | --- |
| In the wallet | Before each signature, the page asks the wallet which network it is on. If it isn't Testnet, nothing is requested and the site says to switch. Xyra and GHOSTSIG keep no network: each request names Testnet (section 3). Joey gets both, so it refuses if the person switches at that moment |
| On our server | It is only offered with Testnet, and it only sends to a test node (`ensure_test_network`). A payment without its last ledger, or with a `NetworkID`, doesn't match the seal and is refused |
| Mainnet (0) | The payment expires at a Testnet ledger that Mainnet passed long ago, so it can never enter there. If Testnet ever got near that number (`MAINNET_IS_PAST`), the server would stop handing out payments |
| Xahau (21337) and every network above 1024 | They require `NetworkID`, and our payment doesn't have it |
| Devnet (2) | It could enter if the account existed there with the same sequence. It is test money, and the reader doesn't read that network |

If all of that failed, the payment moves 0.000001 XRP plus the fee.

**If one day there is a QR of our own for other wallets, it must carry the network.** Today there is none: the page talks to the extension directly.

### Never twice

- **The sequence number is fixed.** XRPL accepts each sequence of an account once. Two signatures of the same payment can never both get in, even if the server restarts in the middle.
- **One vote at a time per topic.** While a vote of that account in that topic is on its way, asking for another one answers which one it is, and the site waits for it instead of asking for a new signature.
- **Sending again is safe.** If the connection drops after signing, the page hands over the same signed payment again. The server recognizes it and answers what happened the first time; if it was restarted in between, the network says it already has it. The database also keeps one row per chain and transaction, so the reader can never count it twice.
- **Canceling here is final.** If the fan cancels on the page and then signs in the wallet, that signature is not sent.
- **It expires.** The payment may enter within 100 ledgers, about 5 minutes. After that it never can. With Crossmark the deadline is its own, and never more than 200.
- **Another deadline is another signature, not another vote.** If Crossmark signed the same payment twice with different deadlines, both would carry the same sequence number, so only one can go in. The other is answered with "your wallet made another payment", and the first one stays as the one on its way.

If there is any doubt about whether the network took a payment, the server treats it as sent, and the reader says what happened. "You didn't pay anything" is only said when it is certain.

## 3. What each wallet has to do

A wallet is one small file that knows how to say five things (`Firmante`, in `frontend/lib/wallets/otras/tipos.ts`): whether it can be used here, where to get it, share the account, whether it is on Testnet, and sign without sending. Everything else is the same for all of them (`conector.ts`, `VentanaDeWallets.tsx`).

No package of theirs is installed: the page speaks to each one with the names and messages that its authors publish. The six together, with the code that is common to all, weigh about 6 KB compressed.

| Wallet | How the page speaks to it | How it is kept on Testnet |
| --- | --- | --- |
| Joey (`joey.ts`) | The object its extension puts on the page | We ask which network it is on, and each request names Testnet |
| Crossmark (`crossmark.ts`) | Messages inside the same page, as in `@crossmarkio/sdk` 0.4.0 | We ask which network it is on, and look at the type and the node, not the name (below) |
| Otsu (`otsu.ts`) | The object its extension puts on the page. We ask for permission to look and sign, never to send | We ask which network it is on |
| MetaMask (`metamask.ts`) | EIP-6963, and the Snap `npm:xrpl-snap` with its version fixed to `^1.0.3` | We ask its Snap. It starts on Mainnet and has no switch of its own, so the site requests the change and the person approves it |
| Xyra (`xyra.ts`) | A window on `wallet.xyra.now` and messages between the two pages, as in `@xyrawallet/sdk` 0.3.2 and its manual. Each address carries a random number that its page repeats and ours answers, so it can show which site is asking even if the browser hides it | It keeps no network: each request names Testnet, and the answer repeats it when connecting |
| GHOSTSIG (`ghostsig.ts`) | A window on `ghostsig.dev` and messages between the two pages, as in the client that `xrpl-connect` 1.1.0 publishes | It keeps no network: each request names Testnet |

**How Crossmark says its network.** Its window shows the name of the node, not of the network: "ripple" is a Testnet node and also a Devnet one, and people can add nodes with any name. The protocol doesn't tell them apart either, because Xahau's nodes carry "XRPL" too. So a Testnet of the XRP Ledger is one whose type is Testnet and whose node is one of the three that Crossmark ships for it (`@crossmarkio/typings` 0.0.6), or, with a node the person added, one that names the XRP Ledger and doesn't look like Xahau or Devnet. If the direct question comes back empty, we use what its own piece keeps in the page, or what came with the account. When it is refused, the message shows what the wallet said, so a mistake of ours can be seen. Found on January 2, 2027 (UTC), when the real extension, on Testnet, was told that it was on another network.

For the two that open a window (`ventanaWeb.ts`), only the messages of that window and that origin count, and the window gets a new name each time so that no other page can take it over. Canceling here also closes it.

**To add another one:** write its `Firmante`, add it to `FIRMANTES` in `otras/index.ts` and its name to `WALLETS` in `signed_votes.py`, and add its case to `lib/wallets/otras.test.ts`.

**Loaded only when needed.** The window, the wallets and their texts travel in their own files. They are downloaded when the window opens, or if this browser was already using one of them. `lib/wallets/otras.test.ts` and `navegador-cuenta/otraWallet.test.ts` watch this.

## 4. How to switch it on

There are two switches on the server. **Each wallet opens and closes on its own.**

| Variable | What it says |
| --- | --- |
| `VR_OTRAS_WALLETS` | Which accounts try the wallets that are not open yet, separated by commas. With `1`, anyone who comes in through the door of the trial |
| `VR_WALLETS_ABIERTAS` | Which wallets anyone can use, by name and separated by commas: `joey`, `xyra`, `ghostsig`, `crossmark`, `otsu`, `metamask`. With `:paused` after the name, the site shows that wallet as under maintenance and nobody can pick it |

1. `VR_OTRAS_WALLETS=<address>`, with one address for each wallet that is going to be tried.
2. Open the site with `?wallets=try` at the end of the address. That browser remembers it and sees all the wallets. Nobody else sees them.
3. With each one: connect, vote, cancel one vote in the wallet and another on the page, and look at the vote on the ledger.
4. `VR_WALLETS_ABIERTAS=joey` opens that one to everyone, and the window appears by itself. The others are added as they pass: `joey,xyra`.

**Under maintenance.** `VR_WALLETS_ABIERTAS=xyra,joey,ghostsig:paused` opens the first two and shows GHOSTSIG, with nothing to press. What is on hold is our connection with that wallet, not its service, and the site says it that way. The accounts on trial can still use it.

**The announcement.** The home page, the guide and the footer say which wallets are open, where each one works and which one is on hold (`MasWallets.tsx`, `AnuncioDeWallets.tsx`). It comes from the server's answer, so the site never announces one that isn't open, and with everything closed it downloads and names nothing. It weighs about 4 KB compressed and arrives after the page. It doesn't appear for the accounts on trial.

**To see it before opening.** While `VR_OTRAS_WALLETS` is set, open the site with `?wallets=fans` at the end of the address. That browser sees the site as everyone will see it, with the list in `otras/ensayo.ts`. `?wallets=try` goes back to the trial, and `?wallets=no` to the site as it is for the rest.

To close one, take its name off the list. Whoever had connected with it keeps their account and their votes. To vote again they connect with another wallet, or wait until it is back on. A payment that was waiting for a signature is not sent. With both empty, everything is off. A name or a state that the server doesn't know opens nothing and is noted in its log.

An account needs test XRP before it can connect this way. If it has none, the site says so before asking for a signature, and links to the guide.

## 5. What it doesn't cover yet

- **Support payments, the Piece Draw and publishing a list's fingerprint:** still only with Xaman. The site says so when someone tries.
- **Joey and other apps on a phone:** they are reached through WalletConnect, which is a separate decision. Nothing is prepared for it.
- **GemWallet:** its extension and its library ask for a written permission for public use, so it isn't included.
- **Ledger:** it can sign these votes, but it has no network to ask about and it needs its own code to talk over USB. It goes separately.
- **Voting and connecting with a single approval:** only with Xaman, for now.
- **Accounts that sign with a regular key or with several keys:** not accepted, the same as when connecting with Xaman's own signature.

## 6. Still to be verified

**Joey voted for real on January 1, 2027**, on Testnet: it connected, signed the payment exactly as handed out, and the vote was counted. Still to be tried with it: canceling in the wallet, canceling on the page and being on another network.

**Xyra voted for real on January 2, 2027** (UTC), on a computer. Its phone side hasn't been tried.

**GHOSTSIG created its account on a Windows computer only after a PIN was set up** (January 2, 2027, UTC). Before that, Windows asked for a USB key, and a common USB drive is not one. Setting up the PIN kept the usual password working. Its window names our site and the Testnet, and saying no there comes back to the site well. It is still to be tried on a phone. Nobody has voted with it yet: later that day, on the same computer, Windows turned down the PIN several times in the window opened from our site, we don't know why, and the trial was left there. It stays closed to the public. An account restored from its backup shares doesn't help: GHOSTSIG keeps it only in the memory of the page where it was restored, and the window our site opens is another page.

**Crossmark voted for real on January 2, 2027** (UTC), on a computer, once the site learned to tell its Testnet (section 3). After signing, its window shows the signed text and can stay on its logo: it can be closed, because the page already has the answer. At first it said that it had no account: "No users available. Try opening Crossmark and creating an account", to someone who had already created one. It went away after opening Crossmark from its icon and reloading the page. Its authors don't publish the extension's code, so the cause isn't confirmed. The site now says what to do, both while it waits and if that error comes back, and to pick another wallet if it goes on. Crossmark sends its errors with a sentence and `isError` (seen in a public report, below). That same report, from October 2026 and still open, says that accounts imported from a seed can't sign at all, not even to sign in.

**Two things about Crossmark are still open.** Its window stayed on its logo after both times of signing in. By then our site had nothing left to ask it, and the piece that its authors publish asks for the network on every page load, so our question about the network doesn't look like the cause. And on a second vote, which was canceled, it warned that it had replaced `LastLedgerSequence`. Its release notes say that its window asks for the ledger when it opens, but not when it replaces what it was given; in the first vote it kept ours. Since January 2, 2027 we don't give it a deadline, and the server accepts the one it puts (section 2). **Not tried with the real extension yet:** we haven't seen whether it fills in a deadline when it gets none, nor how far. If it doesn't, the vote is turned down (`vote_changed`) and nothing is paid. It stays closed to the public until someone votes that way.

**MetaMask voted for real on January 2, 2027** (UTC), on a computer, with its add-on installed that same day. What we say about that add-on comes from there and from reading its published package, `xrpl-snap` 1.0.3. Its account starts empty, so someone has to send it test XRP before it can vote.

Otsu hasn't been tried. The tests use fake ones that answer like their code or their documentation says. With Otsu, still to be seen: how it shows the notes of the vote, whether it keeps the payment exactly as handed out, and what it says when it is locked or on another network. If it changed anything, the vote would not be sent and the server log would say which fields came back.

With Xyra and GHOSTSIG, also how the phone comes back to the site after signing, and whether their window can answer when the site was opened from its icon on the home screen. Before opening them to everyone, two facts that their own pages say today: Xyra's security audit is not done yet, and GHOSTSIG is beta software without an audit. Otsu isn't in any extension store: today it is installed by building its code.

MetaMask, Otsu and GHOSTSIG add a `Flags` field with a zero, or may add it: the server already accepts it.

Sources (read on January 1, 2027): the code of https://github.com/XRPL-Commons/xrpl-connect (1.1.0), https://github.com/RomThpt/otsu-wallet and https://github.com/Peersyst/xrpl-snap, the published packages `@xyrawallet/sdk` 0.3.2 and `@crossmarkio/sdk` 0.4.0, and the pages https://www.xyra.now/developers and https://ghostsig.dev (its connect window, `src/connect.js`, and its cookies page, read again on January 2, 2027). Read on December 30, 2026: https://joeywallet.xyz/docs/browser-extension/api-reference, https://joeywallet.xyz/docs/browser-extension/errors, https://joeywallet.xyz/docs/browser-extension/permissions (its limits: five requests waiting per site, and a pause after many rejections), https://xrpl.org/docs/references/protocol/transactions/common-fields (`NetworkID` and what a copied transaction needs to be valid on another network) and https://xrpl.org/docs/references/http-websocket-apis/public-api-methods/server-info-methods/server_info (a Mainnet ledger number). Read on January 2, 2027, about passkeys: https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/isUserVerifyingPlatformAuthenticatorAvailable and https://www.corbado.com/blog/isUserVerifyingPlatformAuthenticatorAvailable (when it says no), and https://www.corbado.com/blog/passkeys-prf-webauthn (which systems give PRF; it is a company's own table, not checked against Microsoft), and about Crossmark: https://github.com/crossmarkio/crosskit/issues/1 (the report with its error answers), https://docs.crossmark.io/changelog and https://t.me/s/crossmark_wallet (its release notes: 0.2.19 patched how its window and its background part keep the same state)
