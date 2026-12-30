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
| Sound | Two notes on signing, a fanfare when the vote is confirmed and short interface sounds, made with Web Audio. Since December 15, 2026 they sound with the marimba, the claps and the rattle of the identity (`IDENTIDAD.md`) | `frontend/lib/sound.ts` |
| Cut paper | The celebration of the vote in two beats, on canvas: a flash on signing; garland, paper, streamers and rockets on confirmation ([section 8](VOTO_Y_FIESTA.md#8-the-big-parties)) | `frontend/lib/celebrate.ts` |
| Seal | "Vote confirmed", on the vote sheet; with animations paused it appears still | `VoteSheet.tsx`, `globals.css` |
| The two buttons | Sound and animations, together in the header of every page | `frontend/components/Ambiente.tsx`, `frontend/lib/animaciones.ts` |
| The switches | The same two, inside Settings, the gear's sheet ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)), and two more, **Low volume** and **Tap sounds**. The first two say and change the same as the buttons | `frontend/components/HojaDeAjustes.tsx` |
| Every tap answers | One place listens to the taps of the whole page and answers each one with a marimba key | `answerTouches` in `frontend/lib/sound.ts`, `frontend/lib/toques.ts` |

## Rules

- **Music and sounds start switched on, for now.** This was requested on December 24, 2026. Before that the site started in silence (decision 8 of the general review, December 15, 2026). To go back to that, it is enough to set to `false` the two values of `SOUND_DEFAULTS` (`frontend/lib/sound.ts`) and the two lines of its test.
- **Whoever has already chosen, on or off, keeps their choice** in that browser. It is switched off with one tap on the header button, on every page and also with the keyboard; whatever is playing goes quiet at that moment. On switching it on, a short marimba greeting plays. The tap sounds are a second setting (**Tap sounds** in Settings, and the checkbox in "Try the party" on the home page) and only play if the site's sound is on.
- **Nothing sounds before the first tap.** No browser allows it. Until then the site does not ask for audio, the button shows as on but with faint waves, and its label says that sound starts with the first tap or key. What tried to play before is lost: it does not pile up. The exception is the vote's party: if the tap comes while the paper is still falling (5 seconds), the fanfare plays. If the tap comes in the middle of a theater show, the music comes in right there, in time with what is seen. If the first thing tapped is the sound button, it switches off without anything sounding.
- **A sign in the theater says how to hear it, twice** (requested on December 29, 2026). The sound still starts on. On the first two visits a small sign under the stage says "Tap to hear it"; once the music is in, it says so and lets the person make it softer or turn it off right there, and it answers with where to change it later. It never says the music is playing before the first tap. It sits where the result is still waiting to be revealed, so it covers neither the show nor anything that can be tapped, and nothing moves. A visit is one browser tab, and it counts only if the sign was on screen. Whoever has already chosen how they want the sound never sees it. `components/LetreroDelSonido.tsx`, `lib/letrero.ts`.
- **Two volumes.** "Low volume", in Settings and in the sign, lowers the music, the party and the taps together to about half as loud (-10 dB). It is remembered in that browser. Everything goes through one last output (`out` in `sound.ts`), so it changes at that moment.
- **What plays by itself:** the theater's music (on the home page, on each visit with a show), the party of the general ranking when votes arrive, the countdown of the last 10 seconds and the closing and farewell parties. With animations paused the theater has no show and no music. In another tab, the theater's music goes quiet.
- **Every tap answers with a sound, from a single place.** Until December 29, 2026 each component asked for its own sound, and most buttons were silent because nobody had asked. Now `answerTouches` listens to the whole page: buttons, links, menus and lists play one key (`tap`); what stays changed after the tap (checkboxes, switches, tabs, filters) plays two (`switch`). Which one is decided in `lib/toques.ts`. **A new button does not have to do anything.** A component calls `cue` only to say something more than "I heard you", such as `rise` on publishing a comment; then that one plays and the tap's is cut, so one tap is always one sound. Dragging is not tapping, and disabled buttons stay quiet. Anything marked `data-sin-sonido` is left out.
- **The party waits for whoever is in Xaman.** The vote is often confirmed while the person is still in the wallet and nobody is looking at the page. Sound, paper and the fan's moment wait until the page is seen again (`lib/alVerse.ts`), as the vibration already did. Only the latest one waits: whoever comes back to a confirmed vote sees the big party, not the two on top of each other.
- **The audio is kept awake.** Phones put it to sleep when another app opens, on a call or with the screen off. On coming back to the page it is woken up at once (`wakeOnTouch`), without waiting for the next sound. A sound that finds it asleep waits for it: a tap up to 0.7 seconds, the party up to 5. If it says it is playing but its clock does not move (a known defect on iPhone, [WebKit 263627](https://bugs.webkit.org/show_bug.cgi?id=263627)), it is shaken, and replaced if that is not enough.
- **The first sound of a page is as loud as the rest.** A compressor that was just created starts tight and lets go in 0.2 seconds; measured in Chromium, whatever plays in between comes out 12 dB lower. It was created with the first sound, so the first one always lost. Now it is created with the audio, taps do not go through it, and the party waits for it (`LOOSE` in `sound.ts`). Besides, every note is asked for 0.03 seconds ahead (`AHEAD`), like the theater and the parties already did: asked for "now", it can reach the speaker late and lose its strike, which in a tap is almost all there is to hear.
- **Switching off silences everything**, also a fanfare that was already playing, and also from another tab.
- **The party lowers the music.** Music and sounds leave through two separate outputs (`musicOutput`), and the theater's music drops while a fanfare plays and then comes back.
- **If the party stays quiet, the button says so.** Only when the site starts in silence, so for now it is not seen. The first time a fanfare does not sound because the sound is still off by default, a golden ring surrounds the sound button. It happens once per visit and never to someone who has already chosen, on or off.
- **Animations are paused with a visible button** in the header, next to the sound one. It pauses the whole site: ECharts turns off its animations, Motion leaves only opacity changes, the CSS shortens animations and transitions, the carousel does not advance by itself and there is no cut paper and no vibration. If the party is falling when it is paused, the paper goes away at that moment.
- **Reduce motion is respected everywhere:** whoever asked for it in their system finds the site already paused. After that the button rules in both directions, only on this site and in that browser: it can resume here even if their system asks for less motion. If they choose the same as their system, the site goes back to following the system.
- **A single place decides whether things animate:** `lib/animaciones.ts`. No component asks about "reduce motion" on its own; a test watches over it. In the CSS, each `prefers-reduced-motion` rule has its twin for `html[data-animaciones="pausadas"]`; another test watches that they say the same.
- **Every tap answers:** a short label ("Sound on", "Animations paused") appears under the buttons and is heard by those who use a screen reader. On narrow screens the buttons show only their drawing; the name is still there for the screen reader.
- **Only transform and opacity are animated**, so that it looks smooth on simple phones too.
- Each chart comes with its text summary and its table, for those who cannot see it.

## What the browser decides, and the site cannot change

- **A page nobody has touched is silent.** Scrolling does not count as a tap. That includes the new tab that Xaman sometimes opens on returning, and a page that was reloaded, also when the phone reloads it on its own because it ran out of memory. In those cases the vote's fanfare is heard only if the person taps in the first seconds; the vibration and the "Vote confirmed" seal are always there.
- **From the icon on the home screen, Chrome on Android lets the page play without a tap** ([Chrome's rules](https://developer.chrome.com/blog/autoplay)). The vote's party uses that; the music and the taps still wait for the first touch.
- **On iPhone, silent mode silences the site**, like other web pages. It can be avoided since iOS 17 (`navigator.audioSession.type = "playback"`), but whoever silenced their phone asked for silence.
- **The volume is the media one**, not the ringtone's.

## How it is checked

`lib/sonidoParejo.test.ts`, `lib/sonidoPasmado.test.ts`, `lib/sonidoDesdeElIcono.test.ts` and `lib/celebrate.test.ts` go through the cases above with an invented audio (`lib/pruebas/audio.ts`). `navegador/sonido.test.ts` does it in real Chromium: it taps through eight pages looking for anything silent, and measures the signal that reaches the speaker. No test hears: how it sounds on a phone is checked by ear.

## Pending sub-milestone, for "Vote and party"

- A visual identity of its own (palette, typography, illustrations).
- More polished sounds with files, commissioned or with a clear license. There is already a place to put them: `loadSample("signed" | "confirmed" | "tap" | …, dirección)` in `sound.ts` makes the file play instead of the synthesized one, without changing whoever uses it.

The celebration of the vote in two beats is already built (see [VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). It uses the current colors; when the project's own identity exists, they are changed in `celebrate.ts` (`COLORS`) and in `globals.css`.
