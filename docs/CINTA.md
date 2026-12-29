# Your Ribbon: each fan's ribbon

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

> **PROVISIONAL.** The ribbon was asked for on December 21, 2026 (points 3, 4 and 42 of the alpha review). What the order means was left provisional, to be discussed in more depth later. What follows is a choice made by the AI assistant that built it, so that it can be tried.

## 1. What was asked for

- A horizontal ribbon that shows the order of the places: the best on the left and, toward the right, the rest in descending order.
- That it can be dragged in both directions, to give each piece a precise place: whoever has several favorites knows that they do not all go in the same place.
- After voting: show the ribbon up close, where the person's candidates are, and then zoom out to see their place in the overall context.

## 2. What is provisional

1. Each fan arranges and saves **their own ribbon**, one per ranking. It is not signed, it is not paid for and **it does not count as a vote**.
2. The community is still counted with the same votes as always. The memo, the count, the price and the rules do not change.
3. The ribbon belongs **only to its owner**: no read from the reader shows it to another person, not even added together with the others.
4. The first place of the ribbon offers **"Make this my vote"**, which opens the normal vote sheet. Next to the button is the price that vote would have. If the fan's vote is already there, it offers a Boost.

**What is still to be decided, once it has been tried:** whether the full order counts as a vote and how, and whether there will be an overall position for all the items on the site. The options are in point 4 of the document "Alpha review: observations and proposals".

## 3. How it is used

It is on the page of every ranking with an open season, behind its door, below the podium (`#my-ribbon`, [PUERTAS.md](PUERTAS.md)).

| With | What to do |
| --- | --- |
| Mouse | Drag the piece, or click once to pick it up |
| Finger | Press and hold it for a quarter of a second, then drag. Swiping without waiting scrolls the ribbon. A piece that is already picked up can be dragged right away |
| Buttons | With a piece picked up: to the start, one place up, one place down, to the end |
| Keyboard | Arrow keys to move along, Enter to pick up, arrow keys, Home and End to move, Enter to drop, Escape to put it back |
| Search box | Takes the ribbon to the piece and lights it up; Enter picks it up |

Dragging is never the only way (WCAG 2.5.7). Every move is announced to the screen reader and can be undone.

- **Sound:** each place is a key; the higher the place, the higher the note. First place sounds with a chord. It follows the sound button in the header.
- **Animations paused:** the pieces reach their place without flying and without sparks, and nothing vibrates.

### The look, the touch and the juice (point 3, December 22, 2026)

The sketch asks for a design with haptics and juice. This is what is seen, heard and felt; it does not change what dropping a piece means, the count or the price.

| Moment | What happens |
| --- | --- |
| At rest | The band is woven satin, with topstitching along the edges and a glint that runs along it. It comes out of a **prize rosette** on the side of the best and ends in a pointed cut. Its colors change with the season's costume ([DISFRACES.md](DISFRACES.md)) |
| Each piece | Has an enamel shine. The top three places wear a medal; the others show their number in a pill of the piece's color |
| When it is picked up | It rises, grows and is surrounded by a glow of its color. Its gap stays in the band, and the gap breathes |
| While it is carried | It tilts toward where it is going, its neighbors make room for it and each one's number jumps when it changes: the row does the wave |
| When it is dropped | It falls with weight and squashes against the band, sparks fly out from behind it, a wave runs along the band and the two neighbors move aside |
| In first place | More sparks, golden ones, and the rosette spins |
| At the edge | If it is asked to go further, the piece says no with a shake |
| When searching | The ribbon dims its light and the piece that was found stays under the spotlight |

**The touch** (`lib/tacto.ts`): each gesture has its own vibration, short and distinct, so that the fan knows what happened without looking.

| Gesture | Vibration (milliseconds: vibrate, pause, vibrate) |
| --- | --- |
| Pick up | 12 |
| Pass over another place | 5 |
| Drop | 18, 28, 8 |
| Land in first place | 20, 36, 26, 36, 44 |
| Hit the edge | 34 |
| Go back to where it was | 8, 44, 8 |

- None lasts more than 200 ms or has a pulse longer than 60 ms; a test watches this.
- It only vibrates where the browser supports it. **Safari on iPhone does not offer it**: there the touch is movement and sound.
- They are **provisional**: the haptics project for the whole site is still waiting for evaluation (December 15: it was decided to leave haptics for later and to document the project). These are only the ones for the ribbon.

**After voting** (point 42): the camera has a spotlight vignette, the favorite pulses and its marker bounces once the whole ribbon is in view.
- A piece that entered the ranking after the ribbon was saved goes to the end, with the "New" mark. One that left is no longer drawn.

## 4. Where it is saved

- **With an open account**, in the account, by itself, a moment after each move.
- **Without an account**, in that browser (`localStorage`, `vr-cintas`). When the account is opened it moves to the account and is removed from the browser.
- If there was a different one on each side, the page asks which one to keep and overwrites neither before that.
- If the account does not answer, whatever is arranged stays in the browser.

"Start over" really deletes it. Closing the account deletes all of them.

In the reader: the table `fan_ribbons` (migration `0025`), `cintas.py` and the routes `GET`, `POST` and `DELETE /jury-room/account/ribbons/{topic}`. The site first asks whether the reader has them (`ribbons` in `/jury-room/me`); with an earlier reader, the ribbon lives in the browser and nothing breaks. Saving a ribbon does not empty the read cache, and it has its own quota so that it does not use up the forum's.

**For the missions (Sculpt):** `cintas.complete_count(conn, member_id)`, or in SQL `SELECT count(*) FROM fan_ribbons WHERE member_id = … AND complete`. `complete` says that the ribbon held everyone who was competing when it was saved.

## 5. After voting

When the vote is confirmed, the sheet has the **community's** ribbon (`components/CintaTrasVotar.tsx`) behind "More" since December 28, 2026 ([PUERTAS.md](PUERTAS.md)), held in close-up on the candidate that was voted for. Once "More" is open and the party has ended, the camera starts:

1. It stops on each of the fan's favorites, from the best placed to the last, up to three.
2. It zooms out until the whole ranking fits, with a marker (the fan's avatar and the place) over each favorite.
3. Below it there is a line of text, for example: "Tea is 2nd of 10, 1 vote from the top."

It lasts less than five seconds. One tap ends it, and another repeats it. With reduced motion it is two still images: the close one and the full one. It zooms out to the ranking that was voted on, not to the whole site: that depends on the overall position.

## 6. The ribbon in the theater on the home page

> **PROVISIONAL.** It was asked for on December 23, 2026 to see the idea: build it for now and review it afterwards.

The idea: in the space of that image, an interactive ribbon where the earlier competitors take their place, which the person can reorder as they like while what that move would take in votes is calculated. Suggestions and other useful comments fit there too.

**The three moments** (`components/Teatro.tsx`). Requested the same day: the ribbon built into the marimba animation, with the marimba smaller and in a corner. Afterwards another order was proposed: that the second moment come first, that the first and the third merge into a single one with the data and the marimba, and that the ribbon be the final moment, to end up with three main moments.

| Moment | What is seen | Lasts (full) |
| --- | --- | --- |
| 1 · The duel, or the parade if there is no fight ([PORTADA.md](PORTADA.md), section 0) | The two rivals, with no votes and no crown until they clash. What tells who is winning (the phrase and the data below the stage) is not visible yet | 10 s |
| 2 · The scoreboard | Everyone's bars with today's votes, from last to first, and the small marimba in its corner. The phrase and the data appear | 5 s |
| 3 · The ribbon | The marimba keeps playing, the rivals fly to their place and each piece lands with a note of the melody (`lib/teatro/compas.ts`). It closes with confetti and fireworks, and stays there | 12 s |

- The phrase and the data are in the page from the start for the screen reader. They are also visible right away without JavaScript, with animations paused, with the party set to "Still" and when the show is skipped.
- The "Light" party has the same three moments, shorter and without the engine's confetti and fireworks.
- With more than 24 candidates the ribbon becomes a map: [CINTA_DE_TODOS.md](CINTA_DE_TODOS.md), section 3.
- With many candidates the entrance does not get longer: they all land before the melody ends.
- Party 4 of `/parties` keeps the big marimba and its poster.

**What can be done** (`components/CintaDelTeatro.tsx`):

1. The ribbon can be used as soon as the pieces land, even if the marimba is still playing.
2. It is the same ribbon as on the ranking page (`components/CintaRiel.tsx` is the rail they share): mouse, finger, buttons and keyboard.
3. When a piece is moved, and while it is in the hand, the phrase below says what it would take. Each piece that needs votes shows how many, for example "+5".
4. Below is what the person can do: their vote today, how many fans to invite, and the buttons to vote, share and go to the Jury Room. **Voting goes first and is the only orange button**, since December 28, 2026; trying the suggested move, sharing, the Jury Room, "Watch again" and "Back to the stage" are quiet buttons.
   - On a phone (under 720 px) those quiet buttons and "Adjust the party" wait behind **"More"**, right below the vote. "Back to today's order" shows by itself as soon as a piece has been moved. While the marimba plays, "Skip" takes the place of "More".
   - With more room everything is in view and "More" does not exist.
5. "Back to the stage" returns to the stage and "See the ribbon" goes back to the ribbon. With animations paused or with the party set to "Still" there is no flight: that button is the way to get there.

**The calculation** (`lib/cintaVotos.ts`, with tests):

- With the same votes the place is shared, so passing someone takes the difference **plus one**: with a difference of 4, 5.
- There are no votes against. Moving a piece down is counted as the votes the others need to overtake it.
- It is the least that order would take, counted from the bottom up.
- If the person already voted for someone else and can move their vote, moving it counts double against that other one: one vote that arrives and one that leaves.
- "Invite 4 fans" assumes one vote per fan.

**What it does not do:** it does not count as a vote, it is not saved (not in the fan's own ribbon either) and it sends nothing. The memo, the count and the price do not change.

**Open, to be discussed.** It is left for a longer discussion, because it can create biases and unwanted behaviors. None of this is decided:

- How to say that moving someone down means that others overtake them, and whether it is a good idea to offer it.
- Votes versus price: today the ribbon only talks about votes; it shows no price and does not mention Boosts.
- The biases: setting a vote target can push people to vote against someone, to pay for a place or to join whoever is winning.
- Whether what is arranged here should pass to the fan's own ribbon.

To remove it without touching the rest: in `Teatro.tsx`, make `vista` always "duelo".

**Sharing and talking, together** (`components/CompartirYForo.tsx`). Requested the same day: put the buttons to go to the forum and to share on social networks close by, in that interface. They go in the theater, in its ribbon and in the vote sheet before voting. After voting, since December 28, 2026, "Share" stays in view and the Jury Room waits behind "More". They lead to the ranking of that contest. They do not appear on the test page.

## 7. What is missing

- Trying it on real phones: vibration on Android, and dragging in Safari on iPhone.
- Feeling the juice and the vibration on a phone: it was reviewed in screenshots and with tests in Chromium, not by hand.
- The texts in Japanese, Korean, Portuguese and German are drafts without native review.
