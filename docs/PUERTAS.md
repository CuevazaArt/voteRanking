# The doors: the tidied-up page

Built on December 28, 2026. With a sample of what could be tidied away in view, the choice was **to tidy up the page and nothing more** (the "next step" button of that sample waits until 20 people have voted) and **to tidy it up for everyone** (with no separate setting: everyone sees the tidied-up page). The reason: the possible interactions in the app were already so many that they were starting to overwhelm.

The rule: **nothing is deleted and no address stops working.** Whatever is not the main step of a screen waits behind a door with its name.

## 1. What a door is

`frontend/components/Puerta.tsx`: a section with a browser `<details>` element. The whole row can be tapped, measures at least 60 px and carries its name as a heading and a note about what is inside.

- **With a keyboard and a screen reader** it works with nothing of ours: Enter or Space open it, and the screen reader says its name and whether it is open.
- **Without JavaScript** it also opens.
- **For search engines**, what it holds travels in the page, with its links. Two things do not fit that way, because they are live tables: the Grand Ranking leaves its list of categories with links, and the ribbon belongs only to whoever arranges it.
- **With its address**: `#party`, `#my-ribbon` or the address of something that is inside (`#historia-titulo`) open it and scroll down to that point. So does a link on the same page (`lib/puertas.ts`).
- **Less to load**: a `perezosa` door requests its code when the finger gets close. The charts (ECharts) are not requested until they are about to be seen (`components/Chart.tsx`).

## 2. What stayed in view and what went behind a door

| Screen | In view | Behind its door |
| --- | --- | --- |
| Home page | The theater with its topic, the search box, the eight topics at the front and the welcome | `#more-topics`, `#tendencias`, `#grand-ranking`, `#pulse`, `#party`; the size of the party, under the theater |
| A topic | The topic, **the voting table**, the podium (on a phone, the first three in one low row), the comments and the conversation | `#how-voting-works` (the full voting rules, under the list), `#my-ribbon` and `#charts` (the charts, the Boosts, the all-time total and the seasons) |
| After voting | The party and what was won, the link to see the vote on the ledger, "Share" (once) and the next topic | "More", closed at every width: why the person voted that way, the Jury Room of the topic, challenging a friend, the phrase and the shelf, its place in the ribbon, "Keep voting" with the other topics, Trove and voting again. The question about counting visits stays in view, below, because it is asked only once |
| Jury Room | Its name, "Start a thread", connecting, the duel of the week and the conversations | `#house-rules` (the three rules, that they can change at any time, and the public moderation log); the thread type, the order and the topic, under "Filter", which says next to it what is being shown |
| The footer | The notices, Help, Terms and Privacy | The other links of the site |

`#charts` comes open when that is what the visitor came for: the all-time total, another season, a topic by regions or one that cannot be voted on.

A topic nobody has voted on invites the first vote: above the list it says "The crown is free", and the rows carry neither place nor count until a vote arrives (`components/VoteArena.tsx`).

What was decided before stays the same: the home page opens with a real topic, with theater, party and music, and with the eight topics at the front; after voting, the order is comment, share and next topic. Since December 28, 2026 commenting waits behind "More" in the vote sheet, so there the shine starts at "Share"; the bottom bar still points to commenting first ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)). A challenge from a friend is still answered at the top of "What's next".

## 3. The phone menu

`frontend/components/Menu.tsx`. Below 720 px the header is one row: the name, the pause, Trove, the Settings gear ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)) and the menu button. The sound is in the bar at the foot since December 30, 2026 ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)). Inside go the six links, Support, the language, the account and the rest of the site. It is a browser popover: it opens without JavaScript, closes with Escape, by tapping outside or on choosing, and returns the focus.

Since December 30, 2026 "Sign out" is next to the account in the menu, one tap away: before, it was at the end of the account sheet. The sheet has it at the top, under the name, on a phone and on a computer ([CUENTA.md](CUENTA.md)).

Since December 29, 2026 the rest of the site includes Help there, before Contact: on a phone it was only in the footer.

On a computer there is no menu and the header is the usual one, measured the same way in the six languages from 720 to 1280 px.

The account sheet and the age sheet, and the notices on connecting, hang from `<body>`: inside a closed menu they would not be seen.

## 4. What was repeated and no longer is

- **Share on every row** of the table: it lives in each candidate's sheet, next to the Jury Room, and at the top of the topic.
- **The social networks after voting**: "Share", in "What's next", opens the same ones, with the image already prepared.
- The second "Close" of the sheet at the end (the ✕ remains), "See the other topics" under the ones at the front, and the closing date in the header of a topic that can be voted on (the table says it).

## 5. The count

What can be tapped without opening anything, at 390 px, without a wallet, on the site built with the 43 topics of the alpha:

| Screen | Before | After |
| --- | --- | --- |
| Home page | 183 | 46 |
| A topic | 66 | 32 |
| After voting | 21 | 7 |
| Trove | 36 | 21 |
| Jury Room | 39 | 24 |
| The header, on all of them | 13 | 5 |

`frontend/navegador/puertas.test.ts` guards these numbers with the sample data, as well as the keyboard, the addresses, the page without JavaScript and WCAG 2.2 AA with the doors closed and open. **Before adding something that can be tapped to a screen, decide what leaves or behind which door it goes.**
