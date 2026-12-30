# The fan's account

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Connecting the wallet opens the account. Looking, searching and reading never ask for it.

**Only votes from wallets with an open account count** (decided on December 26, 2026). The vote of a wallet that has never signed in waits, and counts from the moment the account is opened. The rules are in [DATOS_EN_RED.md](DATOS_EN_RED.md), section 4.1.

## 1. What was decided (December 21, 2026)

1. **One signature.** The same signature, with no payment, connects the wallet and opens the session. It used to be two. Voting still asks for its own payment signature, except for the first vote of someone who has not signed in yet: since December 25 that signature votes and signs in (section 2).
2. **Xaman for now.** In the alpha, Xaman checks the signature and our server checks the receipt Xaman issues. Having our own server check the signature is left **for before Mainnet**.
3. **Nickname and avatar** instead of the address. A photo of one's own is optional; it is ready but switched off: [IMAGENES.md](IMAGENES.md).
4. **13 and 18.** 13 years old to have an account and 18 to pay, **subject to a lawyer's review**.
5. **Three interests and language**, and **the minimum** in the profile. No email, country, gender, exact age, location or how they heard about the site is stored, and nothing is inferred from the votes.

## 2. Who asks Xaman for the signatures

There are two paths. The server says which one is in use in `/me` (`server_requests`), and the site follows it by itself.

### Our server (since December 24, 2026)

On connecting, a blank Xaman page used to open for a moment. The request was that the user **never see it**. That page was what gave the browser permission to ask for signatures, so removing it means the server has to request the sign-in **and also** the votes and the support payments. That was decided the same day.

1. The person taps "Connect wallet". The reader creates the request with Xaman's "API Secret" (`xaman.py`) and the site shows the "Open Xaman" button. No window opens. On a computer, whichever button was used, a sheet of its own opens with a large QR code and what to do with it in three steps (`components/HojaDeConexion.tsx`). If the image of the code does not load, the sheet says so and offers "Open Xaman instead". Escape and "Cancel" cancel the request.
2. The person signs in their Xaman. It is free and does not touch the chain.
3. The site asks how it is going. Once it is signed, the reader opens the session in that same response. Xaman tells the reader that it was signed ([AVISOS_DE_XAMAN.md](AVISOS_DE_XAMAN.md)); the notice opens nothing by itself.
4. Votes and support payments go the same way. The site says what it wants ("a vote for mango in this topic") and **the server builds the transaction**: destination, note, network and deadline.

**What the server can request, and nothing more:** signing in; signing in and voting with the same signature; a payment to the project account with the note of a vote or of a support payment; and the fingerprint of a list, if the admin asks for it. It can never sign for anyone: that only happens in the wallet.

| Risk | What stops it |
| --- | --- |
| Someone sees another person's link or code and picks up their session | The number that opens it stays in the browser that asked to sign in. It is not in the link, in the code or in the page address |
| Another site creates requests with our public key and passes them off as ours | Every request carries a seal made with the secret |
| Someone looks at or cancels another person's vote | The seal says which wallet it belongs to. Everyone else is told it does not exist |
| Xaman sends the person to another site when it finishes | The server sets the domain, from its list |
| A minor pays | The server does not create the payment if the account did not say it is 18 or older |

**What cannot be closed completely:** someone can ask to sign in from their browser and send that link to another person. If that person approves it, the sender gets into their account: they can write in their name, but not vote or move funds. It is the risk of any sign-in by QR code. It is reduced by the request expiring after 5 minutes and by Xaman showing which site it is for and saying to approve only if you yourself just tapped "Connect". For the team it weighs more, because their session moderates: **nobody on the team should approve a sign-in they did not ask for.**

#### Voting and signing in with one signature (since December 25, 2026)

A new fan left one app for the other four times on their first vote: to Xaman to sign in, back, to Xaman to sign the vote, and back. That day the choice was to make it **one signature**: the payment of the vote with no price also opens the account. Two jumps remain, there and back.

1. Without having signed in, the vote sheet asks first: **"Have you voted here before?"** (since December 30, 2026, `components/PrimeraVez.tsx`). "It's my first time" goes on with one signature. "I've voted here before" connects first.
2. For someone on their first time, the sheet asks the age right there, **before** opening Xaman: after signing, the vote is already on its way and cannot be undone.
3. The server asks Xaman for the vote's payment (`start_vote_sign_in`), for the network minimum and without saying which wallet it is for. It ties it to that browser's single-use number, the same as a sign-in.
4. The person signs. On learning of it, the server opens the session of the wallet that signed, and the vote carries on by its payment number like any other. "Vote confirmed!" appears only when the reader has already counted it.

| What can happen | What is done |
| --- | --- |
| They are under 13 | No signature is requested and nothing is recorded. That browser does not offer to open an account for one day, the same as in section 6 |
| That wallet already had an account | They sign in to it. Their age and language do not change |
| That wallet had already voted in the topic | The payment goes in, but does not count as a vote. The sheet says so, and once inside they can see their vote or move it |
| They are on the team (they moderate) | Their vote goes through, but **their session is not opened this way**: they are asked to sign in separately |
| Xaman comes back in another tab | That tab signs in, opens the sheet by itself and follows the vote. The one that was waiting does the same |
| It was signed, but the session could not be opened | The vote carries on and the site says how it is going. The response brings both things (`refused`) |
| One wallet signed it and another one signed in from that browser | It is not treated as theirs: the server says who signed it, and the other person is asked for their own signature |
| They sign and do not come back to the browser, or the reader reads the payment before the browser reads the signature | The reader asks Xaman about the vote-and-sign-in requests of those minutes. If one is the request for that payment, it opens the account (not the session) and the vote counts (`settle_votes`) |
| The site answers something that cannot be understood (an error page) | It keeps asking. Dropping it would leave a live payment that nobody follows |

**The age range is not stored until there is an account.** It goes inside the request's seal (`_vote_entry`), which is computed with the secret and with the browser's number. Only that seal reaches Xaman, and it says nothing, and the browser does not keep it either.

**The risk, stated plainly.** It is the same as in the table above, with one difference: a link to vote gets shared and approved with less care than a link to sign in. If someone asks to vote from their browser, sends that link to another person and that person signs it, the vote comes from that person's wallet and the account opens in the sender's browser. The sender could write in their name; not vote again or move funds. It is reduced by the request expiring after 5 minutes, by working only once, by Xaman showing that it **also signs in** and on which site, and by not working with the team's account. Xaman's 280 characters are not enough for very long names: the names get trimmed, never the warning (`firma.vote_sign_in`).

It is turned off with `VR_VOTAR_AL_ENTRAR=0` on the server, without publishing anything: the site reads it in `/me` (`vote_sign_in`) and goes back to the two signatures by itself. With an older reader, or without the secret, it is not offered either.

**Why it asks first.** Until someone signs, nobody knows which wallet they will use, and with one signature the vote is already paid by then. In a real test on a phone, a person who had voted came back without a session, was asked the age again and paid for a second vote for the same candidate, which did not count. Whoever connects first sees where their vote is before paying anything, and their age is already with their wallet. The browser remembers that a wallet was connected in it (`vr-ya-conecto`, without saying which one, and it stays after signing out): there, "I've voted here before" goes first. Someone who has voted and says it is their first time can still pay for a vote that does not count; the sheet says so afterwards, as before.

The server stores only one new thing: the request's number, next to the single-use number, so it can ask about the request if the person does not come back. It does not say which wallet it is for, and it is deleted one day after it expires. The data Xaman uses to notify the phone stays in each person's browser (`vr-xaman`) and is deleted on signing out.

### Straight from the browser (as before)

This is the path used while the secret is missing, and with an older reader. In the browser, Xaman only accepts our requests after the person has already signed with them (their OAuth2 sign-in). Asking for our challenge on top of that would be two signatures.

1. The site asks the reader for a **challenge**: a single-use number that expires in 10 minutes.
2. The Xaman window opens with the challenge and the test network in the request. The person signs once.
3. Xaman hands over a **receipt** (a JWT signed with its private key). The site sends it to the reader.
4. The reader checks it with Xaman's **public keys** and opens the session. The receipt is not stored: only its fingerprint, so it cannot be used twice.

Once the server path has been tried with a real phone, this one can be deleted, along with the `xumm` and `xumm-sdk` libraries.

## 3. What is checked in the receipt (`receipts.py`)

This belongs to the direct path. On the server path, who signed is what Xaman's API says, asked with the secret.

| What is checked | What it stops |
| --- | --- |
| The signature, RS256 only and with Xaman's public keys | A receipt that was made up, changed or signed with another method |
| The issuer and the app it was issued for | One from another site that also uses Xaman |
| The expiry, and that it is **later** than the challenge | An old one, or one stolen from the browser (they last 24 hours) |
| The challenge, if the receipt carries it | One from another attempt |
| Single use of the challenge and of the receipt | Repeating a signature |
| The network | One from Mainnet |
| The account: well formed, confirmed by Xaman and existing on the network | An account the person does not control |

On the site, a link with another person's receipt does nothing: only the response to a signature that this same browser asked for is handled.

The **direct signature** (`auth.py`) is still in place for wallets that sign without an intermediary. Its text is now in English and names the site and the network, so a signature made for another domain does not get in.

**What is accepted by trusting Xaman:** if someone controlled Xaman's sign-in, they could sign in as any wallet, the admin's included. They could not vote or move funds: the wallet always signs that.

### Changing the checker

`Forum` only knows the shape `SignInProof` (a `check` function). To have our own server do the checking: write another class with that shape and return it in `Settings.sign_in_proof()`. The routes, the database and the screens do not change. On the site's side, the connector changes what `signInOnce` does.

## 4. The session

- It lasts 30 days (12 hours for the team). Whoever is named a moderator has the sessions they had as a fan closed: they sign in again, with the short one. The cookie belongs to the site and the page's code cannot read it.
- On the direct path, Xaman forgets the signature after **24 hours**. The account stays open for reading and writing, and the header says "Sign in again": to vote, they sign once more. When the server requests the signatures that limit does not exist: the wallet lasts as long as the session.
- **Signing out** is a single action: it closes the session and disconnects the wallet in that browser. The votes stay.

## 5. Avatar and nickname

- **Avatar** (`frontend/lib/avatar.ts`): an original creature derived from the address. The same wallet always gets the same one. It is not stored anywhere. It does not show the address, but anyone who already has the address can compute the drawing: it is not a disguise.
- **Nickname** (`account.py`): it comes out at random ("Violet Axolotl"), it is unique and it can be changed once a day. Deleting it is always possible: it is truly deleted and another random one comes out.
- Two nicknames that read the same count as the same one ("Ana Luz", "ana-luz", "4na Luz"). Names of the team are not accepted, nor those on a short list of famous people, which **cannot be complete**: whatever is missing, the team changes in Moderation, "Reset a nickname".
- It is convenience, not anonymity. The account sheet says so: the votes are public on XRPL.

**To show a person on any page:**

```tsx
<Identidad address={post.author} />      // avatar and nickname, inline
<Avatar address={wallet} size={88} />    // the drawing only
avatarSvg(wallet)                        // for share images
```

`Identidad` gathers the lookups of the whole page and, if someone has no account, shows the shortened address.

## 6. Age

- It is asked with an empty field: "How old are you, in years?". No text says which answer lets someone through. Beside it goes one line of atmosphere, the same in the three places where it is asked: "It's a complex world, and every age sees it differently." It is ordinary text before the field, not part of its label or its note.
- **Once per season, and it goes with the wallet** (decided on December 30, 2026). The first time, when the account is opened. In each later season, before the first vote (`components/EdadDeTemporada.tsx`), not on arrival. Signing out, changing browsers or phones does not bring it back: the server knows when that wallet answered (`age_set_at`) and which season is running (`catalog.season_now`), and says so only to its owner (`age_due`).
- Until they answer in the new season, their earlier range still holds, so nothing they had stops working.
- **Nobody gets younger.** An answer below the earlier one is not saved (`age_lower`): it is almost always a mistyped number, and the page asks to check it. If the wrong one was the earlier answer, the person says so there and it is corrected under the usual rule, 30 days after answering. Someone who turned 18 between seasons does not wait those 30 days.
- Whoever votes and signs in with one signature answers it on the vote sheet, before opening Xaman, and the question is the same (`components/EdadParaVotar.tsx`). If their account already had a range from this season, the new one does not change it; if it was from another season, it counts as this season's answer, unless it is lower. That person is not offered the topics on signing in, so as not to interrupt their vote: they are in their account sheet.
- **The range** is stored (13 to 17, or 18 or older), never the age or the date. It can be corrected 30 days after the last answer.
- **It is a private part of the fan's profile.** It is not on their public page, in a challenge, in any public answer of the server or on the ledger. What can be deduced: a public page and a challenge only exist for those who answered 18 or older, so having one says it. The terms and the privacy notice say what is stored.
- Under 13 there is no account. The answer is not stored: the session is closed and the newly created account is deleted. That browser does not offer to open another one for one day.
- From 13 to 17 they vote for free and write, but do not pay: no paid votes and no support payments.

**What the site manages to stop and what it does not.** Before each payment, the site asks the server for permission, and the server refuses if the account did not say it is 18 or older. That stops payments made **from our site**. It does not stop a payment sent straight to the project account from any wallet, because that goes through XRPL and does not pass through us. It does not check that the age is true either. Those direct payments arrive, but the reader does not count them as votes if the account said it is 13 to 17 (decided on December 26, 2026):

| What the account said | Its free vote | A paid vote sent straight on XRPL |
| --- | --- | --- |
| 18 or older | Counts | Counts |
| 13 to 17 | Counts | Does not count |
| Has not answered yet | Counts | Waits: on answering 18 or older, it counts from that moment; with 13 to 17, it does not count |

- It is decided once per payment and stored with it (`vote_admissions.boost`). Correcting the age after 30 days applies to the payments that come later; deleting the account does not change what was decided either.
- **In public the reason does not mention age.** `/votes/{chain}/{tx}` answers `boost_unavailable` the same for an account of 13 to 17 as for one that has not answered, and it does not say that one of the two is waiting either. The exact reason appears only in the owner's session, in Trove (`left_out_boosts` in `/jury-room/account/votes`). With Clean Count on, in public it does not even say whether it counted ([CLEAN_COUNT.md](CLEAN_COUNT.md), section 2).
- **What cannot be avoided.** The rules and the payments are public, so whoever works through a payment can rule out the other reasons and be left with two: the account is 13 to 17, or it has not answered. If that account also writes in the Jury Room, which asks for the age, one is left. The site does not say it, but it cannot prevent that deduction. It only happens with someone who pays outside the site.
- In our database the mark that this payment does not count stays, also after the account is deleted: without it the count would change.

Hiding one's votes on the site is another switch of the account: [VOTO_OCULTO.md](VOTO_OCULTO.md). The account also stores the ribbon each fan arranges, which only they see: [CINTA.md](CINTA.md).

Appearing in the Fan Ranking is a third switch, off by default: [RANKING_DE_FANS.md](RANKING_DE_FANS.md).

Opening a public page and choosing what it shows is a fourth, only for those who answered 18 or older and switched off across the whole site today: [RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md).

## 7. Topics, language and deleting the account

| Data | Who sees it | What it is for | How it is deleted |
| --- | --- | --- | --- |
| Up to three topics from the catalog | Only the person | Their trends and their rankings come first on the home page | "Clear my interests", or by tapping each one |
| Language | Public, next to the nickname (`/identities`) | Opening the site in it on a device where they have not chosen another | "Delete my language" |

- The topics are offered once, when the account is opened, with nothing ticked and with "Skip". They are the catalog's communities with at least one open ranking.
- The language comes from the one the site is already using, without asking. What is chosen with the header button rules in that browser and updates the account. If the person deleted it, it does not come back by itself.
- The missions shelf belongs only to its owner ([MISIONES.md](MISIONES.md)). On their public page it appears only if they turn that part on ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)).

**Deleting the account** removes the nickname, avatar, topics, language, reactions, ribbons, mission stages and seals, which votes they read on the ledger and when they last failed, their place in the Fan Ranking, the hidden vote, the signals and the Keen Eye seals of Clean Count ([CLEAN_COUNT.md](CLEAN_COUNT.md)) and the images (photo and fan art), and it closes the session on every device. Before confirming, the site says what stays:

- The **votes**, because they are on XRPL, and the ones that already counted keep counting. What that wallet signs afterwards waits until it opens the account again.
- The **messages**, with no nickname and with the shortened address. Whoever has no account appears with a silhouette that is the same for everyone, not with their creature.
- The **age range**, for up to 30 days after answering it. Otherwise, deleting the account would be a way to answer another age and pay.
- Moderation pauses and strikes: deleting the account does not remove them. Neither does it remove a sanction for pretending to be many people.

Whatever another feature stores per member must be deleted here too: `ON DELETE CASCADE` toward `forum_members` and one line in `Forum._close_account`.

## 8. Turning it on

1. **On the server**, `VR_XAMAN_API_KEY`, with the same value as `NEXT_PUBLIC_XAMAN_API_KEY` on the web host. It is not secret.
2. **On the server too**, `VR_XAMAN_API_SECRET`: that app's "API Secret". **It is secret**: first into the secrets manager and from there to the server, never in a chat or in the repository. With it, the server requests the signatures (section 2). To go back to the direct path it is enough to delete it. It is left out of the server's configuration file on purpose: every change to that file applies its values again.
3. Publish the reader (by merging into `main`). The migrations apply themselves.

Without the first one, or with an older reader, the site uses the two-signature method: nothing breaks. The challenge of that method names the domain where the person is, if it is on the reader's list: by default `voteranking.app` and the site's earlier address, or the list in `VR_SITE_DOMAIN`, separated by commas. A signature made on one does not open a session on the other. See [DOMINIO.md](DOMINIO.md).

## 9. What is still to be verified

- **That a vote counts without coming back to the browser**, with the real Xaman: that the request's `response.txid` is that of the payment that reached the network. The tests use a fake Xaman.
- **Voting and signing in with one signature, with the real Xaman**: that it accepts the payment without saying which wallet it is for, that `response.account` brings the one that signed, that the text can be read in full, and how it comes back on iPhone. This comes from its documentation; the tests use a fake Xaman.
- **The server path with the real Xaman**, on a phone: that "Open Xaman" opens the app directly, that it returns to the page after signing, that the notice reaches the phone and that a vote counts. The tests use a fake Xaman built from its documentation.
- **With the real Xaman**, on Testnet: that the receipt carries `state`, `client_id` and `network_type` as its documentation says. The tests use fake keys and a fake Xaman. If something is missing, the reader writes it in its log ("Comprobante de Xaman sin el dato…") and does not let the person in.
- On a phone, the return from the Xaman app to the page.
- The nicknames and texts in Japanese, Korean, Portuguese and German, with a native speaker.
- The lawyer: ages, the question, and the draft [legal/borrador-cuenta-y-edad.md](legal/borrador-cuenta-y-edad.md).
