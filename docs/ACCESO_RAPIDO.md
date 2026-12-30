# Quick access: voting and talking from any page

A bar fixed at the foot, a single row, with the two actions that are repeated the most and each person's own page. It appears on every page.

Request of December 24, 2026: that Missions sit inside My votes, and that the two most frequent actions, voting and then taking part in the Jury Room, are always within reach from almost any part of the app. The bar must bring, ready to vote, the last votable thing the person touched, show whether they already voted or not, and show the most relevant Jury Room comment, preferably their own. About what follows the vote: a guide that points to the next optional button or action with a discreet flash, which can come with a pleasant sound. The aim is for the person to vote again and again and, between one vote and the next, to comment and share.

## The nine decisions

| Question | What was chosen |
| --- | --- |
| Shape | Compact one-row bar |
| The person's page in the bar | With their avatar, which opens My votes (now Trove) |
| Missions inside My votes | Tabs: Votes, Missions and Trophies |
| Where the last thing the person touched is remembered (architecture) | Only in the browser |
| What counts as touching | Everything: opening a topic, tapping a candidate, voting or commenting. The most recent wins |
| Which comment appears | Replied to you, your own, the best defense, the latest |
| Without a wallet | The same bar, without saying whether the person already voted |
| The Missions address | It leads to its tab, permanently |
| The guide after voting | Comment, share, next topic |

Since December 28, 2026 the mobile header is one row with a menu ([PUERTAS.md](PUERTAS.md)).

**On a phone, Trove and the sound trade places** (decision of December 30, 2026: Trove matters more). Below 720 px Trove goes up to the header, next to the gear, and the sound button takes its place at the end of the bar, drawn the same way: its sign and its name. The header still scrolls away with the page; keeping it fixed was offered and turned down. Both places are in the page and the styles show only one, so nothing jumps on arrival (`TroveConAvatar` in `components/EnlaceATrove.tsx`, `AltavozDeLaBarra` in `components/Ambiente.tsx`). From 720 px up nothing changed.

## The vote half

It comes loaded with the topic and candidate pair. Tapping it opens **the same vote sheet** as on the topic page (`VoteSheet`), with that candidate set and a button to pick another one. There is no second way of voting: the rules, the signature and the wait are the usual ones.

| State | When | How it looks |
| --- | --- | --- |
| `nuevo` | The person has not touched anything yet | A plus sign, "Pick a topic" |
| `neutro` | Without a wallet, or while it is being found out | A ballot, "Vote for X" |
| `libre` | The person has not voted there yet | Golden, with a pulse. It is the main call to action |
| `aqui` | Their vote is there | Green seal with a check mark |
| `otro` | Their vote is with another candidate of that topic | Turquoise arrows and who it is with |
| `camino`, `contado`, `problema` | A signed vote, with the sheet closed | What the strip used to say ([FASES_DEL_VOTO.md](FASES_DEL_VOTO.md)). Tapping it opens the full journey |

Each state changes its drawing, its color and its words: none depends on color alone.

If the topic is no longer open to votes, the sheet says so, and the bar lets go of it and offers another one.

If the person signs away from the topic page, Xaman sends them back to where they were and the bar opens the sheet there to resume that vote. As on the topic page, if the reader already counts it, it appears confirmed even if Xaman does not answer ([FIRMA_EN_XAMAN.md](FIRMA_EN_XAMAN.md)). The count of each topic is kept for fifteen seconds, and is discarded as soon as the person votes there.

## The Jury Room half

The face of whoever is speaking, what it is about and the start of the message. Tapping it opens a sheet with that message and the field to reply or to write one's own, without leaving the page. They are the same forms and the same draft as on the topic page.

"Replied to you" ([FORO_Y_CICLO.md](FORO_Y_CICLO.md), section 12) lives here, with a dot that says how many replies are still unseen.

## The last thing you touched

`vr-ultimo`, in the browser's storage: the topic, the candidate, their names and when. It is written by a topic page, its ribbons, The Grand Ribbon, the theater ribbon, The Galaxy, the "I voted for X" page and the bar itself; voting and commenting write it too. Each tab reads it once, when it opens, and goes on with what is touched in it: another tab does not change its bar. If the names were stored in another language, the bar waits without text until they arrive in the language of the page, and keeps the old ones only if the server does not answer.

- **No server knows what anyone looked at.** The reader only receives the same questions as when a topic page is opened: its comments, its best defense and, with a session, how the person's vote stands.
- **It does not store whether the person already voted.** The reader says that only to its owner ([VOTO_OCULTO.md](VOTO_OCULTO.md)).
- **It is deleted on signing out of the account**, like unpublished text, and it is forgotten on its own after ninety days.
- It does not follow the person to another device.

## The after-voting guide

When the vote is confirmed, and when the party ends, a flash points to **only one step at a time**: saying why they voted, sharing and the next topic where they have not voted yet. It appears in the vote sheet ("What's next") and, when the sheet is closed, in the bar.

- **Everything is optional.** Each step can be skipped or done in another order.
- In the vote sheet commenting is behind "More" since December 28, 2026, so the sheet points to sharing and then to the next topic. The bar still starts at commenting.
- Whoever already said why that one is their favorite is not asked again: the guide starts at sharing.
- Pointing is a shine that crosses three times and a spark that stays. With animations paused only the spark remains.
- Each step sounds with two marimba keys, a little higher each time (`guideNotes` in `lib/sound.ts`). It follows the sound switches that already existed. It does not vibrate: the vote already did.
- The vote at no cost is one per topic, so voting again happens in another topic: first the nearby ones and then the one that moves the most.
- It ends on going to the next topic, on leaving for another one or on signing out of the account. It lives in the page's memory: it is not saved.

## Trove, each person's own page

It was born as "My votes". The name was chosen on December 24, 2026, after seeing several options: Trove, because it is original and little used, with Loot in second place. It stays for now, waiting to see how it works in other languages. It is a proper name and stays the same in the six languages ([GLOSARIO.md](GLOSARIO.md)). What it holds: each person's achievements, trophies and vote history, and access to their comments and replies in the Jury Room.

**Its sign is a chest** (`components/Cofre.tsx`), with the same stroke as the drawings in the bar. The lid lifts when the pointer passes over its button and stays open inside Trove. It is reached from:

- the avatar with the small chest, the dot of new challenge answers and the name below: in the header on a phone, in the bar from 720 px up;
- the header's own button, only from 900 px wide, where it fits without adding a row in any language: a button with the chest and the name (the request was that this section be in the app's header);
- the account sheet, the footer, the topic's table, the vote sheet and the help page.

At the top of the page go the avatar, the name and the nickname. Below, four tabs each with its own address, two by two on a phone:

| Tab | Address | What is there |
| --- | --- | --- |
| Votes | `/trove` | Where their votes are, how much they have left to go and a button to vote in the next one ([PERMANENCIA.md](PERMANENCIA.md)) |
| Missions | `/trove/missions` | The shelf, the paths and the rules ([MISIONES.md](MISIONES.md)) |
| Trophies | `/trove/trophies` | The season seals, the stamps of their topics and their place in the Fan Ranking |
| Comments | `/trove/comments` | The replies they got and what they said in the Jury Room, with the link to its place in each conversation |

`/my-votes`, its tabs, `/mis-votos` and `/missions` redirect permanently to their own tab (`next.config.mjs`).

### The comments tab

- **The replies they got** are the same that the bar shows ([FORO_Y_CICLO.md](FORO_Y_CICLO.md), section 12): those of the last few days, seen or not. What is still unseen is marked, and marking it as seen in one place removes it from the other.
- **What they said** is put together in the browser (`lib/misComentarios.ts`), because the reader does not serve a list of what one person wrote: it says which conversations exist and, in each one, which messages belong to whoever is asking. When the tab is opened, the list and six conversations are requested, first the ones the person started and then the most active ones. If nothing of theirs shows up, another six are read; after that, a button continues with the rest. The other pages request none of this.
- The comments of an archived topic do not appear: the reader does not put them in the list.
- It belongs to its owner: without signing in, the page only invites the person to sign in.

**Proposal not built:** a route of the reader that serves what the person asking wrote, in one go. With it the tab would make a single request and the button to keep searching would no longer be needed.

## Accessibility

- It is a `nav` with a name. The buttons measure 44 px or more and the focus is visible on the inside.
- What changes on its own (where the vote stands, that something was published, which step comes next) is said in a live region. With a sheet open, the sheet says it.
- When a sheet is closed the focus returns to the bar.
- The page leaves its height free (`--barra`), also when arriving with the keyboard, so that it never covers what has the focus.
- On a phone it is removed while the person types: with the keyboard open it would be in the way.

## Where it is

- `frontend/lib/ultimo.ts`, `barra.ts`, `guiaDelVoto.ts`, `mesa.ts`: the rules, without React and with tests. `hojaDeLaBarra.ts` says which sheet is open.
- `frontend/components/BarraRapida.tsx` and the sheets it opens: `VotoRapido.tsx`, `HojaDelJurado.tsx`, `HojaDelRecorrido.tsx`, `PasoCompartir.tsx`. They do not travel with the page: they arrive when the person comes close to the bar.
- `frontend/components/LoQueSigue.tsx`: the three steps in the vote sheet. `useVotar.ts`: what the topic page and the bar share for voting.
- Trove: `frontend/components/MiPagina.tsx`, `EnlaceATrove.tsx`, `Cofre.tsx`, `MisComentarios.tsx`, `Trofeos.tsx`; `frontend/lib/misComentarios.ts`; `frontend/app/barra.css`.
- Tests: `lib/barraRapida.test.ts` walks through the whole bar in a simulated page; `navegador/barra.test.ts`, in Chromium, with accessibility and screenshots; `navegador/trove.test.ts` and `lib/misComentarios.test.ts`, Trove; `navegador-cuenta/atasco.test.ts`, with a signed vote.

## Provisional: proposals seen in the sample and not decided one by one

That it is deleted on signing out of the account, the ninety days, the three passes of the flash, that the bar's sheet is the vote sheet, and that the bar is removed while typing. It has also not been seen on a real phone, and the sound has not been heard.
