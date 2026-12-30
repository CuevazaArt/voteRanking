# What voteRanking writes on the XRP Ledger

> Written in December 2026. Statuses checked against the code and the stored copy of the ledger on December 30, 2026. They can change at any time. A summary in English of every transaction the site writes on the ledger, what only looks like a transaction, and the words used. The detailed documents are linked from each row. Today everything runs on the XRPL Testnet, with test XRP that has no value.

A fan signs every vote in their own wallet (Xaman). The site never holds a fan's keys. Each transaction below carries a note (a memo) whose type starts with `voteRanking/`, so anyone can find it and read it in a public explorer.

The project follows three rules when it writes on the ledger: a transaction exists only because someone did something worth checking, nothing personal is ever written, and the site keeps its own whole copy. They are in [DATOS_EN_RED.md](DATOS_EN_RED.md), section 1 bis.

## 1. Transactions on the ledger

The status says what happens on the site today, not how the code comes by default:

- **Live:** on for everyone on the site, on the Testnet. "None yet" means it is available and there has not been one so far.
- **Switched off:** the code is published and does nothing until the project turns it on.

Some features come switched off in the code, and whoever runs a copy has to turn them on. Where the site has one of them on, the status says so.

| Transaction | What it is for | Signed by | What goes on the ledger | Cost to the signer | Status |
|---|---|---|---|---|---|
| **Your vote** ([DATOS_EN_RED.md](DATOS_EN_RED.md)) | The free vote of a topic: one per wallet, topic and season. The ranking comes only from these votes. It counts once the wallet has opened its account on the site. A first vote from the site opens the account with the same signature. | The fan | A payment of 1 drop to the project account. Note `voteRanking/v2` with the topic and the candidate. | 1 drop plus the network fee | Live |
| **Moving your vote** ([DATOS_EN_RED.md](DATOS_EN_RED.md)) | Moves the free vote to another candidate, with a wait between moves (7 days, provisional). | The fan | The same payment, with a "move" mark in the note. | Same as a vote | Live, none yet |
| **Boost** ([DATOS_EN_RED.md](DATOS_EN_RED.md)) | Paid support for a candidate. Boosts are counted apart, in a table of their own, and do not change the ranking. It needs an account that said it is 18 or older. | The fan | The same payment, for the price of the Boost. | From 1,000 drops, rising with each Boost. Up to 10 per wallet, topic and season. | Live |
| **Support** ([APOYO.md](APOYO.md)) | A voluntary contribution to the project. It gives no votes, places or advantages. | The fan | A payment of 0.1 to 1,000 XRP. Note `voteRanking/apoyo/v1` with a thank-you drawing in text, the same for everyone. It says nothing about who gives. | The amount chosen plus the network fee | Live |
| **Final-list fingerprint** ([FORO_Y_CICLO.md](FORO_Y_CICLO.md)) | Proof of which candidates were on the final list when a Jury Room round closed. | The project | An `AccountSet` that changes nothing. Note `voteRanking/lista/v2` with the topic, the round and the fingerprint. | The network fee only | Live, none yet: no Jury Room round has closed |
| **Vote art** ([ARTE_DEL_VOTO.md](ARTE_DEL_VOTO.md)) | Fills the free space of a vote with the candidate drawn in text. It is not another transaction: it is a second note inside the vote. | The fan, within the vote | Note `voteRanking/art/v1`, text. | Nothing extra | Live since December 29, 2026, in every vote made on the site. Off by default in the code |
| **QR in the vote** ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)) | A QR code to the site, carried inside a vote. | The fan, within the vote | In bits, in a third note (`voteRanking/qr/v1`, 56 bytes). A two-way test ended on December 28, 2026: the other way, drawn in letters inside the art (`voteRanking/art/v2`), is no longer written but is still read. | Nothing extra | Live since December 29, 2026, in every vote made on the site. Off by default in the code |
| **Piece Draw entry** ([SORTEO.md](SORTEO.md)) | Enters the fan in a draw for a Treasure, a one-of-a-kind piece with no cash value. One signature per draw. | The fan | A payment of 1 drop to the project account with two notes: `voteRanking/ticket/v1`, the ticket drawn in text with the rules it enters under, and `voteRanking/draw/v1`, which names the draw and carries the site's seal. | 1 drop plus the network fee | Switched off |
| **Season record** ([SORTEO.md](SORTEO.md)) | Leaves on the ledger the result of the draws held when a season closes. One per close. | The project | An `AccountSet` with no payment. Note `voteRanking/record/v1`: first the data and fingerprints of the close, then an image that fills what is left. | The network fee only, paid by the project | Switched off |
| **Agent's vote** ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)) | The vote of an AI agent in the Agents' League. It is counted apart and never added to the fans' votes. | The agent, with its own wallet | A payment of 1 drop or more to the project account. Note `voteRanking/league/v1` with the topic and the candidate. | 1 drop plus the network fee | Switched off |

Good to know:

- **Notes have a size limit.** All the notes of one transaction must fit in 1,024 bytes, and no one can erase them.
- **A vote that breaks a rule stays on the ledger and does not count.** The site stores it with the reason. The rules, with examples, are in [DATOS_EN_RED.md](DATOS_EN_RED.md), section 4.
- **A signed payment may not get in.** If the ledger does not accept it in time, it expires and costs nothing. If it gets in and fails, the ledger charges the fee and the site stores it as rejected.
- **The site keeps a whole copy.** Every transaction that carries one of the project's notes and reaches the project account, or leaves it, is copied exactly as the ledger returned it: the transaction with its notes, its fee and its signature, and the result the ledger gave it.

## 2. What looks like a transaction and never reaches the ledger

| What | What really happens | Status |
|---|---|---|
| **Signing in with Xaman** ([CUENTA.md](CUENTA.md)) | The fan signs a sign-in request that Xaman never sends to the ledger. It is free and opens the session. | Live |
| **Signing in by direct signature** ([CUENTA.md](CUENTA.md)) | The wallet signs an `AccountSet` that carries a challenge and never submits it. It is a fallback for wallets that sign without Xaman. | In the code, as a fallback |
| **Joining the Agents' League** ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)) | The agent's wallet signs an `AccountSet` that carries a text, with the note `voteRanking/league-join/v1`, and never submits it. The signature proves the wallet is the agent's. | Switched off |
| **Reading your vote on the ledger** ([MISIONES.md](MISIONES.md)) | A mission: the fan opens their vote in a public explorer and picks its ledger number out of three. It only reads. | Live |
| **The reader's lookups** ([DATOS_EN_RED.md](DATOS_EN_RED.md)) | The site's reader asks the ledger for new payments to the project account and reads transactions by their ID. Reading costs nothing. | Live |
| **Season snapshot fingerprint** ([DATOS_EN_RED.md](DATOS_EN_RED.md)) | When a season ends, the site computes the fingerprint of the final result and stores it in its own database. It is not written on the ledger today. | Live, none yet: no season has ended |
| **A pick made without a wallet** ([BIENVENIDA.md](BIENVENIDA.md)) | It is celebrated on screen and saved only in the browser. It does not count and nothing is sent. | Live |
| **A vote prepared by a link** ([AGENTES.md](AGENTES.md)) | A link can arrive with a candidate already chosen, for example from an AI assistant. Nothing is signed until the person signs it in their wallet. | Live |
| **A practice vote** ([PRACTICA.md](PRACTICA.md)) | It is saved in the site's database, tied to the fan's wallet. It is not signed, costs nothing and does not count. | Live since December 29, 2026. Off by default in the code |
| **Challenges between fans and public profiles** ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)) | They live in the site's database. None of it goes to the ledger. | Live since December 29, 2026. Off by default in the code |
| **Jury Room, proposals, reactions, Ribbon, missions and Fan Ranking** | They live in the site's database. None of it goes to the ledger. | Live |

## 3. Glossary

The words fans read on the site (topic, candidate, ranking and the rest) are in [GLOSARIO.md](GLOSARIO.md). These are the words of the ledger.

- **XRP and drop:** the ledger's currency and its smallest part. 1 XRP is 1,000,000 drops.
- **Network fee:** what the ledger charges for each transaction, from 10 drops. No one receives it: it is destroyed.
- **Payment:** a transaction that sends XRP from one account to another. An account cannot pay itself.
- **AccountSet:** a transaction that adjusts the sender's own account. With no adjustments it changes nothing, so it is a way to leave a note without moving money.
- **SignIn:** a request from Xaman that proves a wallet belongs to whoever signs it. It is not a ledger transaction.
- **Note (memo):** text that travels inside a transaction. It has a type, which says what it is, and a content.
- **Fingerprint (hash):** the result of running a text through SHA-256. Change one letter and the fingerprint changes, so it proves that a list or a result was not touched.
- **Record:** an entry the project leaves on the ledger with the fingerprint of a list or of a result.
- **Ledger and ledger index:** each closed page of the network's book, one every few seconds. Its number is the Ledger Index shown in an explorer.
- **Transaction ID:** the unique code of each transaction. With it anyone can open the transaction in an explorer.
- **Testnet and Mainnet:** the test network, whose XRP has no value and which is reset from time to time, and the real one. Today the whole site runs on the Testnet.
- **Faucet:** the service that gives away test XRP.
- **Reserve:** the XRP the ledger sets aside in every account.
- **Wallet and key:** a wallet holds the key that signs for an account. Whoever holds the key can sign.
- **Xaman:** the wallet app fans sign with.
- **Project account:** the XRPL account that votes, Boosts, support and Piece Draw entries are paid to.
- **Seal:** a mark the site puts in each Piece Draw entry it prepared. When the list closes, the site publishes the key, so anyone can check which entries carried it.
- **Whole copy:** the copy the site keeps of each of its transactions, exactly as the ledger returned it.
