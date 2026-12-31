# The welcome: why vote, how to get in and the two drawings

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Points 1, 2, 21, 30, 31 and 34 of the alpha review (December 21, 2026). Built on December 22, 2026. What is marked "provisional" awaits confirmation in the second review.

## 1. What is on the home page

Between the theater and the Grand Ranking goes the welcome section (`components/Bienvenida.tsx`):

| Part | What it says |
|---|---|
| Headline | "Your vote moves the list. Everyone sees it move." |
| The drawing | Someone votes for the axolotl on their phone; its bar grows and ends one vote from the top |
| Three steps | Pick, Vote, Watch |
| Where it lives | On a web page, and each vote in a public notebook |
| Why take part | It counts, it can be checked, you keep something, it is a party |
| Buttons | "Pick your favorite" leads to the topics at the front; "Set up a wallet" opens the guide |

- The third reason ("You keep something") talks about the missions shelf ([MISIONES.md](MISIONES.md)), which already exists.
- The second one says "Today, on its test network": as long as the site lives on the Testnet, it has to be said.
- It can be folded with "Hide the welcome". The browser remembers it (`lib/bienvenida.ts`, key `vr-bienvenida`) and whoever comes back finds it folded, with the title and the "How voteRanking works" button.
- Provisional: the headline, the four reasons, the three candidates of the example (axolotl, octopus and jaguar, original drawings) and that the section is open for everyone the first time.

## 2. Fun first, the wallet later (provisional)

Before, to feel anything you had to install Xaman, create the test account and get test XRP. Now:

1. **Pick.** Without a wallet, tapping Vote saves the pick in the browser. The sheet celebrates it in a small way: a stamp, four notes if the sound is switched on and a short vibration.
2. **The truth.** The sheet says "Not counted yet. One signature in Xaman makes it count." The row is marked with "Your pick · not counted yet", in another color and with a dotted border, different from a vote that does count.
3. **Vote and connect.** With a single signature in Xaman the vote counts and the account is opened ([CUENTA.md](CUENTA.md), section 2). The wallet guide is one tap away. The pick waits: the home page, the guide and the ranking itself remember it, with the "Make it count" button.
4. **Come back.** When the vote in that ranking is confirmed, the pick is forgotten automatically and the first piece of the shelf is born.

Rules:

- The pick **never enters the count**: it does not go to the reader or to the chain, and it does not change the table. It lives in `localStorage` (key `vr-eleccion`), at most 12 picks, and it is forgotten after 90 days or when the season changes.
- With a wallet connected, no new pick is saved.
- It is removed with "Remove my pick".
- Celebrating something that does not count yet is a pending decision. It is switched off with `ELECCION_SIN_WALLET = false` in `lib/eleccion.ts`: the site goes back to asking for the wallet as before.
- Measurement: there is no new event. `vote_open` already counts every time the sheet is opened, with a wallet or without one ([MEDICION.md](MEDICION.md)). A dedicated event would require changing the allowed list in the database.

## 3. "Your vote" and "Boost" instead of "free"

Decision of December 21, 2026 (point 21): the word "free" no longer names the vote.

| | English | Spanish | Japanese | Korean | Portuguese | German |
|---|---|---|---|---|---|---|
| Each wallet's vote | Your vote | Tu voto | あなたの1票 | 내 한 표 | Seu voto | Deine Stimme |
| The paid support | Boost | Empujón | ひと押し | 밀어주기 | Empurrão | Schub |
| In tables | Fan votes / Boosts | Votos de fans / Empujones | ファンの票 / ひと押し | 팬 투표 / 밀어주기 | Votos de fãs / Empurrões | Fan-Stimmen / Schübe |

- Where the cost matters it is stated in full: "Your vote has no price. Just the network's tiny fee."
- Since December 27, 2026 a Boost is no longer presented as "an extra vote": it is paid support, it does not change the ranking, and this is said where it is bought ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). The votes table just says "Votes".
- Section 4 of the terms also changed, in the six languages and in `docs/legal/terminos-de-uso.md`. It is still a draft for the lawyer.
- The uses of "free" that talk about the price of something else stay: the Xaman app, the test XRP, signing to sign in, proposing and the site itself.
- The internal names do not change (`free_vote`, `kind: "free"`, `paid_votes`): they belong to the reader and to the chain.
- The translations are drafts without native review ([IDIOMAS.md](IDIOMAS.md)).

## 4. The two drawings

`components/Diagramas.tsx`. They are not fixed images: the words are text from each language's dictionary and the shapes are our own HTML and SVG, with the site's colors. That way they translate themselves, follow the season's style, and a screen reader hears a description of each one.

| Drawing | Where | Idea |
|---|---|---|
| `EscenaDelVoto` | Home page, inside the welcome | What happens when you vote |
| `DiagramaDeWallet` | Start of the wallet guide | "Your wallet writes. The blockchain remembers." The secret key is drawn outside the vote's path: it never travels |

- On a computer (1000 px or more) the long guides carry an "On this page" index beside them, which marks the section in view (`components/ConIndice.tsx`): the wallet guide, the AI assistants' page and the league guide. Under the wallet guide's index, whoever already has Xaman goes straight to picking a favorite.
- The eight words of the guide are still written as text; now each one has a small drawing, and XRPL has its official symbol (`INDICATIVOS.md`).
- Under the guide's drawing goes the warning: "If anyone asks for your secret key, it's a trap."
- The sketches they came from are in the project's shared folder (`revision-alpha/muestras/`); they do not go on the site.

## 5. The note that the wallet is good for more (point 34)

It was already in the guide, next to the six steps (`guia.mas`, "Good to know"). The site does not announce more wallets: in the alpha and the beta only Xaman works (decision of December 21, 2026).

## 6. Where each thing is

| What | Where |
|---|---|
| Home page section | `frontend/components/Bienvenida.tsx`, `BienvenidaViva.tsx` |
| Drawings | `frontend/components/Diagramas.tsx` |
| Styles | `frontend/app/bienvenida.css` (separate from `globals.css`) |
| Pick without a wallet | `frontend/lib/eleccion.ts` and its test; `VoteSheet.tsx`, `VoteArena.tsx` |
| Folding and remembering | `frontend/lib/bienvenida.ts` |
| Texts | `portada.bienvenida`, `voto.mesa`, `voto.hoja.conectar` and `guia.diagrama` in each dictionary |
| Browser tests | `frontend/navegador/bienvenida.test.ts` |

## 7. Pending

- Confirming what is provisional in sections 1 and 2.
- Native review of the new texts in Japanese, Korean, Portuguese and German.
- Seeing it on a real phone and with the real Xaman.
