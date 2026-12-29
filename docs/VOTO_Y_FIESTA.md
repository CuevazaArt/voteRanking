# Vote and party

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

How a fan votes on the site and how it is celebrated. Built in December 2026. Since December 17 voting works with Xaman on the Testnet on the published site ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)); what still has to be tested with the real Xaman is in "What is left to verify".

## 1. The rules, in short

On December 13, 2026 the middle proposal was chosen:

- Each wallet has **one free vote** per season in each ranking, and can **move** it respecting the wait (7 days, provisional).
- Extra votes are **paid**: vote number *n* costs `unidad × (n-1)²` and stays fixed all season.
- There is a **cap of 10 paid votes** per wallet, ranking and season.
- **The order comes only from the free votes** (decided on December 27, 2026). The paid ones, the Boosts, appear in their own table and move no places.
- An **archived** ranking receives no votes from the moment it is archived; if someone pays anyway, the sheet tells them that the ranking has already been archived. Its topic says goodbye to the general ranking with a countdown that starts at that moment ([PORTADA.md](PORTADA.md)).

The rules are applied by the reader (`indexer/voteranking_indexer/engine.py`); the values live in `paradigma.py` and are changed with environment variables. Each season stores its rules when it opens and keeps them: a change in the environment only counts for the seasons that open afterwards. Detail and examples in [DATOS_EN_RED.md](DATOS_EN_RED.md), sections 4 and 4.9.

## 2. The fan's journey

1. **Explores without a wallet.** A ranking's page shows "Vote" at the top, with the season's table and one button per candidate.
2. **Taps Vote.** A sheet comes up from the bottom (on the phone) with three steps: choose, sign, confirm.
3. **Chooses.** The sheet only offers what that wallet can do with that candidate: give its free vote; move it here (or how long until it can); add a Boost, with its price and how many it has left. Before the button it says what it does and what it does not: it is paid support, it appears in its table and it does not change the ranking.
4. **Signs.** On the phone, a button opens Xaman; on the computer a QR code is shown. First beat of the party: a flash and two notes.
5. **It is confirmed.** The site asks the reader about that payment (`/votes/{chain}/{tx}`; with Clean Count switched on, with its owner's session). Second beat: the garland of the costume that is on (docs/DISFRACES.md), three waves of paper and streamers, rockets, fanfare, vibration and the "Vote confirmed" seal. The table rearranges itself. If the payment did not count, the sheet says why. After a Boost it says "Boost confirmed" and how many the candidate has, with no place and no lead, because it does not change them.
6. **Shares.** "Share" opens the phone's menu with the image, or the buttons of the social networks and "Copy link", all with a link to `/vote/…`, which carries the "I voted for X" image (see `COMPARTIR.md`).

Meanwhile the sheet says where the vote stands and whose turn it is, and if it is closed, a strip on the page keeps following it: [FASES_DEL_VOTO.md](FASES_DEL_VOTO.md).

Anyone who has never used a wallet has the guide at `/guide/wallet`.

## 3. Practice mode

While there is no Xaman key (`NEXT_PUBLIC_XAMAN_API_KEY` empty), the site votes in **practice mode**: a make-believe wallet, with nothing to install and without touching any chain. The votes are stored only in that browser and the page always says so. It serves to try the whole journey and the party.

Practice mode uses a small copy of the reader's rules (`frontend/lib/vote.ts`), with the same tests as the reader, to give the same verdicts. When the Xaman key is set, practice mode disappears by itself.

## 4. Where everything is

| What | Where |
|---|---|
| Rules for the screen and practice mode, with tests | `frontend/lib/vote.ts`, `vote.test.ts` |
| Wallets: Xaman and the practice one | `frontend/lib/wallets/` |
| Connected wallet, shared by the whole site | `frontend/components/WalletProvider.tsx` |
| Table where the voting happens | `frontend/components/VoteArena.tsx` |
| Vote sheet in three steps | `frontend/components/VoteSheet.tsx` |
| A link that opens the sheet with the candidate already chosen, without signing ([AGENTES.md](AGENTES.md), section 3) | `frontend/lib/votoPreparado.ts` |
| Party in two beats | `frontend/lib/celebrate.ts`, `frontend/lib/sound.ts` |
| Page and image to share | `frontend/app/[lang]/vote/[topic]/[candidate]/` |
| Guide to create the test wallet | `frontend/app/[lang]/guide/wallet/page.tsx` |
| Verdict of a payment and cap on paid votes | `indexer/voteranking_indexer/store.py`, `engine.py`; tests in `indexer/tests/test_voto.py` |

## 5. Accessibility

- The sheet is a native dialog: it traps focus, closes with Escape and returns focus to the button that opened it.
- When the sheet opens and at each change of step, focus goes to the title, so the screen reader announces it and the keyboard is never left on a button that no longer exists.
- The step already done carries a check mark besides the color.
- Buttons of at least 44 pixels; everything can be done with the keyboard.
- With animations paused (by the header button or by the system's "reduce motion") there is no confetti, garland or vibration: the sound (if it is on) and the still seal remain.
- Sound starts switched on, for now, and is switched off with the header button ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)).
- No message depends on color alone.

It was reviewed against the code with the WCAG 2.1 AA list. The review with a browser, a screen reader and the Axe tool is still missing; it is planned for the closed alpha.

## 6. What is left to verify

On December 17, 2026 the first real votes, one free and one paid, were signed with Xaman on the Testnet on the published site ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)). What has no recorded test yet:

- Each way of reaching **the real Xaman**, one by one: link on the phone, QR on the computer, notice to the phone.
- That the payment identifier Xaman hands over is the one the reader stores, to confirm the vote.
- The share image seen in real social networks and messengers (it needs `NEXT_PUBLIC_SITE_URL` with the public address).

## 7. Pending from other milestones

- Sounds with files: the project's own visual identity already exists ([IDENTIDAD.md](IDENTIDAD.md), "Verbena") and the party sounds with synthesized sound; if audio files arrive some day, there is already a place to receive them.
- Antispam between wallets and between chains: whoever spreads their money over many wallets dodges the rising price. It is still open in [MULTICADENA.md](MULTICADENA.md).
- The value of the price unit, before Mainnet, together with the tax matters.

## 8. The big parties

On December 21, 2026 it was requested that the parties and the piñatas grow ten times, look more saturated and last longer. All of them can be seen, each with its button, on the test page **`/parties`** (in each language: `/en/parties`, `/es/parties`…); the theater's piñata, at **`/theater`** and on the home page. Both test pages open only for the admin (next section).

### Who can open the sample pages

**Rule since December 28, 2026:** the three sample pages, `/animations`, `/parties` and `/theater`, open only for the admin, with the administration wallet. Everyone else gets the site's "page not found" page at those addresses. Until that day they opened for anyone who knew the address; no page of the site links to them.

How the admin opens one:

1. Open the site and press **Connect wallet** in the header.
2. Sign in Xaman with the administration wallet (one of the addresses in `VR_ADMIN_WALLETS`, the same one that opens the moderation console and the contact inbox).
3. Open the address, for example `/en/theater`. If the address was already open and showing "page not found", it changes to the sample by itself as soon as the session is in; there is no need to reload.

If the header shows the wallet connected and the page stays closed, the session is not open yet: this happens while the site connects and signs in with two signatures ([CUENTA.md](CUENTA.md)). Enter once at the console (`/jury-room/moderation`, its button to enter) and open the address again.

How it works, and what it does not do:

- It is the same check that guards the console, not a new one: who is signed in comes from `useForum()` and the role is checked with `can(member, "admin")` (`frontend/components/SoloElAdmin.tsx`). A fan and a moderator see "page not found", the same as someone who is not signed in. Without the forum server nobody can be recognized as admin, so the pages stay closed.
- The session is known in the browser, not on the server that builds the page (its cookie only travels to `/api/forum`). So the server sends the same thing to everybody: the "page not found" content, in the language of the address, with that title in the tab, and `noindex, nofollow`. Nothing of the sample is in that HTML: not its title, its texts or its made-up data. The sample is drawn in the browser, and only once the session says admin; while the session is still loading, the page stays on "page not found".
- **The address answers 200, not 404**, also for visitors. A real 404 would need the server to know who is asking, and with today's session it cannot. Search engines are told not to index or follow these pages, and they are not in the site map.
- The code of the samples and their texts still travel in the site's public script files, like the console's own code and like every text of the dictionaries. The rule closes the pages; it does not make them a secret.
- The old Spanish addresses (`/teatro`, `/animaciones`) still redirect to the new ones, and are just as closed.

The tests that need the samples enter as admin the way the console's tests do: the forum bridge is answered from the test (`frontend/navegador/admin.ts`). `frontend/navegador/muestras.test.ts` watches the rule itself.

### How much they grew

| Party | Before | Now |
|---|---|---|
| Free vote confirmed | 220 pieces, 3.2 s | about 3,900 pieces, 5.2 s |
| Largest paid vote | 600 pieces, 5.2 s | about 13,000 pieces, 8.2 s |
| 1 · First garland | 130, 4 s | about 1,400, 6 s |
| 2 · Drumroll | 298, 6 s | about 3,600, 8.4 s |
| 3 · Lanterns and rockets | 318, 9 s | about 6,000, 12 s |
| 4 · Here comes the marimba | 476, 13.6 s | about 7,800, 17 s |
| 5 · The fair | 704, 20.6 s | about 13,700, 25 s |
| 6 · The grand street party | 1,158, 31.5 s | about 24,000, 37 s |
| 7 · The great piñata (the biggest) | 1,742, 11.2 s | about 27,000, 14.8 s, with the fullest sky of all |

`lib/fiesta/fiesta.test.ts` watches that each one brings at least ten times what it had before, lasts longer and beats the previous one.

### How the intensity is adjusted

Everything is in `frontend/lib/fiesta/ajustes.ts`:

- `intensidad`: multiplies all the pieces. `1` is today's amount, `0.5` half, `1.5` one and a half.
- `ligera`: what part remains in the "light" quality (one tenth, as they were before).
- `NIVELES`: how much is drawn on a fast, medium or modest device.

### How it is made

- **Bursts** (`lib/fiesta/rafagas.ts`): a party is a list of handfuls of pieces (paper, streamers, sparks, smoke, rings). Each piece flies by a formula: the same time always gives the same place.
- **Engine** (`lib/fiesta/motor.ts`): the graphics card (WebGL) draws thousands of pieces at once. Where there is no WebGL, a 2D drawing puts out up to 700 per frame. No dependency was added, and none of this is downloaded until it is needed.
- **It eases off by itself**: it starts according to the device, measures its own frames and, if it cannot keep up, drops to half, to a quarter or (without a graphics card) to a seventh, with larger pieces, so that it still looks full.
- **On top of everything**: the canvas goes in the browser's top layer. Before, the party was hidden behind the vote sheet.
- A tap or Escape ends it; that Escape does not close the vote sheet, the next one does. When paused nothing comes out; the theater's "light" and "still" qualities apply to all of them.

### Flashes

WCAG 2.3.1 asks not to exceed three flashes per second over a large area. The large flashes space themselves out (`espaciaDestellos`) and a test guards it. Our own measurements, frame by frame, on December 21, 2026: no full-screen flash, and no 10° zone of the visual field flashes entirely more than twice per second. In 1° patches, the area that flickers more than three times per second stays at 24% or less of the field in the seven parties and the vote ones. What that measurement does not cover:

- The paper that crosses fast does change the light a lot point by point, as in any shower of confetti.
- In the theater's duel, before the piñata bursts, the two medallions come and go with each hit: there the area that changes reaches 49%. It was already like that before they grew.
- It is not a certified tool (PEAT or the Harding analysis). It is advisable to run one before leaving the alpha.

### What hangs from the party (points 41 and 42)

- `celebrateConfirmed()` and the others in `lib/celebrate.ts` return a promise that resolves when the party ends: `"completa"`, `"cortada"` (the person closed it) or `"quieta"` (no animation). **Your Ribbon** comes in there ([CINTA.md](CINTA.md), section 5).
- Each script carries `momentos` (`lib/fiesta/voto.ts`): at which second **the avatar** comes in and at which **its prize**. They are already built: [MOMENTO_DEL_FAN.md](MOMENTO_DEL_FAN.md). The cannons fire from the edges and leave the center free for them.
- With `"quieta"` and `"cortada"` the avatar, the prize and the Ribbon are shown all the same, without moving: they are information, not decoration.
- `celebrateConfirmed(fuerza, true)` brings out the short version: four seconds and half the paper, for those who have already voted several times today.
