# Voting with a wallet that isn't Xaman

> Decision of the founder (December 30, 2026): **one base of our own, and each wallet behind it.** Joey goes first, on the computer. The others come later through a shared library, `xrpl-connect`, when fans ask for them. [Decided]
>
> **Off.** Without `VR_OTRAS_WALLETS` on the server, the site names no other wallet, downloads nothing new and works exactly as before.

## 1. What the fan sees

1. On a computer, **Connect wallet** opens a small window. It groups the wallets by the device where the fan signs, with their own device first.
2. With **Xaman**, the window closes and everything goes on as always.
3. With another wallet, the window stays open and says which step they are on. The first time there are **two approvals** in the wallet: sharing the account, and signing to come in. The second one is free and is never sent to the ledger.
4. After that, **each vote is one approval**, on the same page: no code to scan and no other app.

On a phone nothing changes: **Connect wallet** goes straight to Xaman. The vote sheet has a small "Use another wallet" link, and the window says that the others work from a computer.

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

Nothing is stored in the database, so there is no migration.

### Only on Testnet

With Xaman, each request says its network and Xaman enforces it (`force_network`). A bare signed payment can't say it: XRPL forbids the `NetworkID` field on networks whose number is 1024 or less, and Testnet is number 1. So the same signed bytes could be copied to another network where that account exists with the same sequence number. This is what prevents it:

| Where | What prevents it |
| --- | --- |
| In the wallet | Before each signature, the page asks the wallet which network it is on. If it isn't Testnet, nothing is requested and the site says to switch. The request also names Testnet, so Joey refuses if the person switches at that moment |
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
- **It expires.** The payment may enter within 100 ledgers, about 5 minutes. After that it never can.

If there is any doubt about whether the network took a payment, the server treats it as sent, and the reader says what happened. "You didn't pay anything" is only said when it is certain.

## 3. What each wallet has to do

A wallet is one small file that knows how to say five things (`Firmante`, in `frontend/lib/wallets/otras/tipos.ts`): whether it is installed, where to get it, share the account, whether it is on Testnet, and sign without sending. A wallet that can't say which network it is on can't be added. Everything else is the same for all of them (`conector.ts`, `VentanaDeWallets.tsx`).

**Joey** (`joey.ts`) is spoken to through the object its extension puts on the page, with the method names and error codes of its public documentation. No package of theirs is installed.

**To add another one:** write its `Firmante`, add it to `FIRMANTES` in `otras/index.ts`, and add its case to `lib/wallets/otras.test.ts`. Wallets that come through `xrpl-connect` would use one `Firmante` that wraps the library. The server doesn't change.

**Loaded only when needed.** The window, the wallets and their texts travel in their own files. They are downloaded when the window opens, or if this browser was already using one of them. `lib/wallets/otras.test.ts` and `navegador-cuenta/otraWallet.test.ts` watch this.

## 4. How to switch it on

1. On the server, `VR_OTRAS_WALLETS=<address>`: a trial for that account only. With several, separate them with commas.
2. On a computer with the extension installed and set to **Testnet**, open the site with `?wallets=try` at the end of the address. That browser remembers it. Nobody else sees the window.
3. Connect, vote, cancel one vote in the wallet and another on the page, and look at the vote on the ledger.
4. `VR_OTRAS_WALLETS=1` opens it to everyone, and the window appears by itself.

Empty, it is off on restart. Whoever had connected with another wallet keeps their account and their votes. To vote again they connect with Xaman, or wait until it is back on. A payment that was waiting for a signature is not sent.

An account needs test XRP before it can connect this way. If it has none, the site says so before asking for a signature, and links to the guide.

## 5. What it doesn't cover yet

- **Support payments, the Piece Draw and publishing a list's fingerprint:** still only with Xaman. The site says so when someone tries.
- **Phones:** the other wallets reach a phone through WalletConnect, which is a separate decision. Nothing is prepared for it.
- **Voting and connecting with a single approval:** only with Xaman, for now.
- **Accounts that sign with a regular key or with several keys:** not accepted, the same as when connecting with Xaman's own signature.

## 6. Still to be verified

The tests use a fake extension that answers like the documentation says. With the real one, still to be seen: how it shows the notes of the vote, whether it keeps the payment exactly as handed out, and what it says when it is locked or on another network. If it changed anything, the vote would not be sent and the server log would say which fields came back.

Sources (read on December 30, 2026): https://joeywallet.xyz/docs/browser-extension/api-reference, https://joeywallet.xyz/docs/browser-extension/errors, https://xrpl.org/docs/references/protocol/transactions/common-fields (`NetworkID` and what a copied transaction needs to be valid on another network) and https://xrpl.org/docs/references/http-websocket-apis/public-api-methods/server-info-methods/server_info (a Mainnet ledger number)
