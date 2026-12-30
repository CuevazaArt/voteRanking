# Sound and animation: the base of the party

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

On December 14, 2026 this base was chosen: **ECharts** for the charts, **Motion** to animate the interface and **our own sound**, synthesized in the browser. This way the charts that already exist are enriched without redoing them and there are no audio files to license.

**A single audio file.** The piece for the theater's verdict (`frontend/public/music/teatro-veredicto.ogg` and `.mp3`, since December 17, 2026) is the only recorded music on the site. It is the project's own: it was composed for voteRanking and synthesized from scratch with code, with no samples or melodies from anyone else. Everything else sounds in the browser.

## What each piece does

| Piece | What for | Where |
|---|---|---|
| ECharts | Bars, positions, radar, network and vote pulse, with their entry and change animations | `frontend/components/*Chart*.tsx`, `RankingBars.tsx` |
| Motion | Springs when buttons are tapped, the podium that rearranges itself when the view changes, numbers that count | `MotionRoot.tsx`, `Podium.tsx`, `AnimatedNumber.tsx` |
| CSS | Entrances of cards and podiums, which are seen even if JavaScript does not load | `frontend/app/globals.css` |
| Sound | The start of a fanfare on signing, the whole fanfare when the vote is confirmed, short interface sounds and one sound for each thing that can happen ([The language of sound](#the-language-of-sound)), made with Web Audio. Since December 15, 2026 they sound with the marimba, the claps and the rattle of the identity (`IDENTIDAD.md`) | `frontend/lib/sound.ts` |
| Cut paper | The celebration of the vote in two beats, on canvas: a flash on signing; garland, paper, streamers and rockets on confirmation ([section 8](VOTO_Y_FIESTA.md#8-the-big-parties)) | `frontend/lib/celebrate.ts` |
| Seal | "Vote confirmed", on the vote sheet; with animations paused it appears still | `VoteSheet.tsx`, `globals.css` |
| The two buttons | Sound and animations, on every page: together in the header, and on a phone the sound in the bar at the foot ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)) | `frontend/components/Ambiente.tsx`, `frontend/lib/animaciones.ts` |
| The switches | The same two, inside Settings, the gear's sheet ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)), and two more, **Low volume** and **Tap sounds**. The first two say and change the same as the buttons | `frontend/components/HojaDeAjustes.tsx` |
| The language of sound | Which family each state, error code and notice belongs to, and what says it | `frontend/lib/lenguaje.ts`, `say` in `frontend/lib/sound.ts`, `frontend/lib/avisos.ts` |
| Every tap answers | One place listens to the taps of the whole page and answers each one with a marimba key | `answerTouches` in `frontend/lib/sound.ts`, `frontend/lib/toques.ts` |

## Rules

- **Music and sounds start switched on, for now.** This was requested on December 24, 2026. Before that the site started in silence (decision 8 of the general review, December 15, 2026). To go back to that, it is enough to set to `false` the two values of `SOUND_DEFAULTS` (`frontend/lib/sound.ts`) and the two lines of its test.
- **Whoever has already chosen, on or off, keeps their choice** in that browser. It is switched off with one tap on the speaker button, on every page and also with the keyboard; whatever is playing goes quiet at that moment. On switching it on, a short marimba greeting plays. The tap sounds are a second setting (**Tap sounds** in Settings, and the checkbox in "Try the party" on the home page) and only play if the site's sound is on.
- **Nothing sounds before the first tap.** No browser allows it. Until then the site does not ask for audio, the button shows as on but with faint waves, and its label says that sound starts with the first tap or key. What tried to play before is lost: it does not pile up. The exception is the vote's party: if the tap comes while the paper is still falling (5 seconds), the fanfare plays. If the tap comes in the middle of a theater show, the music comes in right there, in time with what is seen. If the first thing tapped is the sound button, it switches off without anything sounding.
- **A sign in the theater says how to hear it, twice** (requested on December 29, 2026). The sound still starts on. On the first two visits a small sign says "Tap to hear it"; once the music is in, it says so and lets the person make it softer or turn it off right there, and it answers with where to change it later. It never says the music is playing before the first tap. It hangs from the header, over the garland: on a phone that is what shows on arrival. On a computer it comes out of the speaker. On a phone the speaker is in the bar at the foot, and a sign above it would cover the show and its Skip button: the sign stays at the top and the speaker wears a golden ring while it is up. With the header out of view it sits under the stage instead, where the result is still waiting to be revealed. In both places it covers neither the show nor anything that can be tapped, and nothing moves. A visit is one browser tab, and it counts only if the sign was on screen. Whoever has already chosen how they want the sound never sees it. `components/LetreroDelSonido.tsx`, `lib/letrero.ts`.
- **Two volumes.** "Low volume", in Settings and in the sign, lowers the music, the party and the taps together to about half as loud (-10 dB). It is remembered in that browser. Everything goes through one last output (`out` in `sound.ts`), so it changes at that moment.
- **What others do is not announced.** A place that changes in a table because someone else voted makes no sound. The exception is the party of the general ranking, on the home page.
- **What plays by itself:** the theater's music (on the home page, on each visit with a show), the party of the general ranking when votes arrive, the countdown of the last 10 seconds and the closing and farewell parties. With animations paused the theater has no show and no music. In another tab, the theater's music goes quiet.
- **Every tap answers with a sound, from a single place.** Until December 29, 2026 each component asked for its own sound, and most buttons were silent because nobody had asked. Now `answerTouches` listens to the whole page: buttons, links, menus and lists play one key (`tap`); what stays changed after the tap (checkboxes, switches, tabs, filters) plays two (`switch`). Which one is decided in `lib/toques.ts`. **A new button does not have to do anything.** A component calls `say` only to say how something ended, such as a comment that was published; then that one plays and the tap's is cut, so one tap is always one sound. Dragging is not tapping, and disabled buttons stay quiet. Anything marked `data-sin-sonido` is left out.
- **The party waits for whoever is in Xaman.** The vote is often confirmed while the person is still in the wallet and nobody is looking at the page. Sound, paper and the fan's moment wait until the page is seen again (`lib/alVerse.ts`), as the vibration already did. Only the latest one waits: whoever comes back to a confirmed vote sees the big party, not the two on top of each other.
- **The audio is kept awake.** Phones put it to sleep when another app opens, on a call or with the screen off. On coming back to the page it is woken up at once (`wakeOnTouch`), without waiting for the next sound. A sound that finds it asleep waits for it: a tap up to 0.7 seconds, the party up to 5. If it says it is playing but its clock does not move (a known defect on iPhone, [WebKit 263627](https://bugs.webkit.org/show_bug.cgi?id=263627)), it is shaken, and replaced if that is not enough.
- **The first sound of a page is as loud as the rest.** A compressor that was just created starts tight and lets go in 0.2 seconds; measured in Chromium, whatever plays in between comes out 12 dB lower. It was created with the first sound, so the first one always lost. Now it is created with the audio, taps do not go through it, and the party waits for it (`LOOSE` in `sound.ts`). Besides, every note is asked for 0.03 seconds ahead (`AHEAD`), like the theater and the parties already did: asked for "now", it can reach the speaker late and lose its strike, which in a tap is almost all there is to hear.
- **Switching off silences everything**, also a fanfare that was already playing, and also from another tab.
- **The party lowers the music.** Music and sounds leave through two separate outputs (`musicOutput`), and the theater's music drops while a fanfare plays and then comes back.
- **If the party stays quiet, the button says so.** Only when the site starts in silence, so for now it is not seen. The first time a fanfare does not sound because the sound is still off by default, a golden ring surrounds the sound button. It happens once per visit and never to someone who has already chosen, on or off.
- **Animations are paused with a visible button** in the header; on a computer, next to the sound one. It pauses the whole site: ECharts turns off its animations, Motion leaves only opacity changes, the CSS shortens animations and transitions, the carousel does not advance by itself and there is no cut paper and no vibration. If the party is falling when it is paused, the paper goes away at that moment.
- **Reduce motion is respected everywhere:** whoever asked for it in their system finds the site already paused. After that the button rules in both directions, only on this site and in that browser: it can resume here even if their system asks for less motion. If they choose the same as their system, the site goes back to following the system.
- **A single place decides whether things animate:** `lib/animaciones.ts`. No component asks about "reduce motion" on its own; a test watches over it. In the CSS, each `prefers-reduced-motion` rule has its twin for `html[data-animaciones="pausadas"]`; another test watches that they say the same.
- **Every tap answers:** a short label ("Sound on", "Animations paused") appears under the buttons and is heard by those who use a screen reader. On narrow screens the buttons show only their drawing; the name is still there for the screen reader.
- **Only transform and opacity are animated**, so that it looks smooth on simple phones too.
- Each chart comes with its text summary and its table, for those who cannot see it.

## The language of sound

Requested on December 29, 2026: success sounds one way, a failure another and an error another, in keeping with what the fan is living through in the ledger, in the vote and on the page. Every family is played by the same marimba, and what tells them apart is the shape of the melody.

| Family | What it says | How it sounds |
|---|---|---|
| `toca` | Something is missing from you: sign in Xaman, say your age, a choice that does not count yet | Two equal strikes and one that goes up: a question |
| `camino` | You signed, and the vote is on its way | The start of the fanfare, left open |
| `sigue` | It is still on its way: a queue, or more than a minute | The last note of `camino`, again and slowly |
| `chico` | Something of yours was saved or published | Four keys that climb to the home note |
| `exito` | **Your vote counts.** Only when the ledger counted it, never on signing | The whole fanfare |
| `vuelta` | You left it on purpose, and nothing changed | Two keys that go down to the home note and rest |
| `fallo` | Everything worked, but what you tried was not achieved | The mirror of `toca`: two equal strikes and one that goes down |
| `error` | Something stopped working: here, in Xaman, in the ledger or in your connection | Two neighboring notes that clash, twice, and something that falls |

- **One question separates a failure from an error: did something stop working?** A request that expired, a vote for the candidate you already backed, a wallet with no funds or a comment that is too short are failures: the text says why and what can be done. Xaman not answering, a server that is down or a lost connection are errors: the person did nothing wrong.
- **The text, the drawing, the vibration and the sound come out together and from the same place.** Nothing is announced with sound alone. For the vote it is the state (`sentir` in `lib/tactoDelVoto.ts`); for the rest of the page, the written notice (`role="alert"`) that follows a tap (`lib/avisos.ts`).
- **A new notice does not have to do anything.** `useDecir` remembers the family of the phrase it gives, by its code. A phrase that comes from no code was checked by the page itself, so it is a failure. A fixed phrase that says something is down carries `data-suena="error"`. A new code sounds as a failure unless it is added to `lib/lenguaje.ts`, and a test lists them all.
- **What fails without anyone asking is read and not heard,** such as a list that did not load on opening a page.
- **The same news, said twice in less than 0.7 seconds, is heard once.** Different news cuts the one before.
- **What happens while the person is in Xaman waits for them,** and only the latest is heard.
- **"Tap sounds" does not turn it off,** because it does not answer a tap: it tells how something ended. The sound button does.
- **It has to be heard on a phone.** Its speaker hardly gives low notes, so whatever goes down also carries the same note an octave up.

## What the browser decides, and the site cannot change

- **A page nobody has touched is silent.** Scrolling does not count as a tap. That includes the new tab that Xaman sometimes opens on returning, and a page that was reloaded, also when the phone reloads it on its own because it ran out of memory. In those cases the vote's fanfare is heard only if the person taps in the first seconds; the vibration and the "Vote confirmed" seal are always there.
- **From the icon on the home screen, Chrome on Android lets the page play without a tap** ([Chrome's rules](https://developer.chrome.com/blog/autoplay)). The vote's party uses that; the music and the taps still wait for the first touch.
- **Whoever asks for silence gets it** (decided on December 29, 2026). The sound starts on, and whoever turns it off, with the speaker, in Settings or in the sign, does not hear it again until they turn it on. A new version of the site does not change that: the keys `vr-sound` and `vr-sound-low` keep their names. When that is the first touch of the page nothing plays either: between lifting the finger and the click, the browser already allows sound, and the theater could slip its music in. The site waits for that click (fixed on December 30, 2026).
- **On iPhone, silent mode silences the site**, like other web pages. It can be avoided since iOS 17 (`navigator.audioSession.type = "playback"`), but whoever silenced their phone asked for silence.
- **On Android, silent mode does not silence web pages, and a page cannot know it is on.** Silent mode lowers the ringtone; web pages play at the media volume, which is separate ([Firefox looked into it and left it that way](https://bugzilla.mozilla.org/show_bug.cgi?id=1290684)). The only browser interface that deals with this, the Audio Session API, [exists only in Safari](https://web-platform-dx.github.io/web-features-explorer/features/audio-session). So on Android silence is asked for on the site or with the media volume, and no text on the site may promise otherwise.
- **The volume is the media one**, not the ringtone's.

## How it is checked

`lib/sonidoParejo.test.ts`, `lib/sonidoPasmado.test.ts`, `lib/sonidoDesdeElIcono.test.ts` and `lib/celebrate.test.ts` go through the cases above with an invented audio (`lib/pruebas/audio.ts`). `lib/lenguaje.test.ts` goes through every state and every error code, `lib/avisos.test.ts` through the notices, and `lib/wallets/unaFirma.test.ts` listens to whole votes: signing never sounds like success. `navegador/sonido.test.ts` does it in real Chromium: it taps through eight pages looking for anything silent, and measures the signal that reaches the speaker. No test hears: how it sounds on a phone is checked by ear.

## Pending sub-milestone, for "Vote and party"

- A visual identity of its own (palette, typography, illustrations).
- More polished sounds with files, commissioned or with a clear license. There is already a place to put them: `loadSample("signed" | "confirmed" | "tap" | …, dirección)` in `sound.ts` makes the file play instead of the synthesized one, without changing whoever uses it.

The celebration of the vote in two beats is already built (see [VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). It uses the current colors; when the project's own identity exists, they are changed in `celebrate.ts` (`COLORS`) and in `globals.css`.
