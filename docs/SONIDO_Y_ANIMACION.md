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
| The two switches | The same, inside Settings, the gear's sheet ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)). They say and change the same as the buttons | `frontend/components/HojaDeAjustes.tsx` |

## Rules

- **Music and sounds start switched on, for now.** This was requested on December 24, 2026. Before that the site started in silence (decision 8 of the general review, December 15, 2026). To go back to that, it is enough to set to `false` the two values of `SOUND_DEFAULTS` (`frontend/lib/sound.ts`) and the two lines of its test.
- **Whoever has already chosen, on or off, keeps their choice** in that browser. It is switched off with one tap on the header button, on every page and also with the keyboard; whatever is playing goes quiet at that moment. On switching it on, a short marimba greeting plays. The short interface sounds are a second setting (the checkbox in "Try the party", on the home page) and only play if the site's sound is on.
- **Nothing sounds before the first tap.** No browser allows it. Until then the site does not ask for audio, the button shows as on but with faint waves, and its label says that sound starts with the first tap or key. What tried to play before is lost: it does not pile up. If the tap comes in the middle of a theater show, the music comes in right there, in time with what is seen. If the first thing tapped is the sound button, it switches off without anything sounding.
- **What plays by itself:** the theater's music (on the home page, on each visit with a show), the party of the general ranking when votes arrive, the countdown of the last 10 seconds and the closing and farewell parties. With animations paused the theater has no show and no music. In another tab, the theater's music goes quiet.
- **If the party stays quiet, the button says so.** Only when the site starts in silence, so for now it is not seen. The first time a fanfare does not sound because the sound is still off by default, a golden ring surrounds the sound button. It happens once per visit and never to someone who has already chosen, on or off.
- **Animations are paused with a visible button** in the header, next to the sound one. It pauses the whole site: ECharts turns off its animations, Motion leaves only opacity changes, the CSS shortens animations and transitions, the carousel does not advance by itself and there is no cut paper and no vibration. If the party is falling when it is paused, the paper goes away at that moment.
- **Reduce motion is respected everywhere:** whoever asked for it in their system finds the site already paused. After that the button rules in both directions, only on this site and in that browser: it can resume here even if their system asks for less motion. If they choose the same as their system, the site goes back to following the system.
- **A single place decides whether things animate:** `lib/animaciones.ts`. No component asks about "reduce motion" on its own; a test watches over it. In the CSS, each `prefers-reduced-motion` rule has its twin for `html[data-animaciones="pausadas"]`; another test watches that they say the same.
- **Every tap answers:** a short label ("Sound on", "Animations paused") appears under the buttons and is heard by those who use a screen reader. On narrow screens the buttons show only their drawing; the name is still there for the screen reader.
- **Only transform and opacity are animated**, so that it looks smooth on simple phones too.
- Each chart comes with its text summary and its table, for those who cannot see it.

## Pending sub-milestone, for "Vote and party"

- A visual identity of its own (palette, typography, illustrations).
- More polished sounds with files, commissioned or with a clear license. There is already a place to put them: `loadSample("signed" | "confirmed" | "tap" | …, dirección)` in `sound.ts` makes the file play instead of the synthesized one, without changing whoever uses it.

The celebration of the vote in two beats is already built (see [VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). It uses the current colors; when the project's own identity exists, they are changed in `celebrate.ts` (`COLORS`) and in `globals.css`.
