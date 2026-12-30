# Visual and sound identity

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**. A "proposal" that already competes is a **candidate**, and its "label" is the **card**.

**Since December 21, 2026 the identity is a neutral base with seasonal costumes** (decision on point 17 of the alpha review; see [DISFRACES.md](DISFRACES.md)). The base is what this document describes, without the symbols of one country: night, bright colors and confetti all year. **Verbena**, the direction chosen on December 15, 2026 among three proposals (Verbena, Open gala and Arcade board), is now a costume: its cut-paper banners and its bunting come out around May 5 and September 16.

The living sample is on the site, at `/identity` (link in the footer of every page): the costume wardrobe, colors, typeface, brand mark, all the sounds each with its button, the project's own images and the emblems.

## The colors

| Name | Value | What for |
| --- | --- | --- |
| Night | `#1a1430` | The background of the whole site |
| High night | `#251d45` and `#30265a` | What opens on top: sheets, notices, cards |
| Line | `#40337a` | Borders |
| Paper | `#fff4e4` | The text |
| Faint | `#c4b9dd` | The secondary text |
| Gold (in the code, `cempasuchil`) | `#ffb52e` | First place and the main button (with night ink on top) |
| Turquoise | `#2fd6c3` | Second place and the links |
| Pink | `#ff5fa8` | Third place and the error notices |
| Violet (in the code, `jacaranda`) | `#b794ff` | The cards and the guides of the charts |
| Lime | `#bde84a` | What went well: vote signed, vote confirmed |

- They live in two places that must match: the variables in `frontend/app/globals.css` (for the styles) and `frontend/lib/verbena.ts` (for the charts, the brand mark, the cut paper and the share image). The test `verbena.test.ts` fails if they stop matching.
- All text meets AA contrast (4.5 or more) on the three night tones; the same test watches it, as it does the ten colors of the charts (`frontend/lib/palette.ts`).
- Color is never the only signal: places carry a number, states carry text.

## The typeface

- **Bricolage Grotesque**, condensed (75 % width) and heavy, for the titles, the brand mark and the place numbers.
- **Atkinson Hyperlegible Next** for everything that is read. It is drawn so that no letter is mistaken for another, which looks after the accessibility priority.
- Both have a free license (SIL Open Font License). They are loaded with `next/font` in `frontend/app/[lang]/layout.tsx` and served from the site itself, so whoever comes in makes no request to Google. Next downloads the reading one at build time.
- **The title typeface has a single width** (decided on December 29, 2026). The full file brought every width and weighed 76 KB; the one in `frontend/letras/` keeps only the 75 % that the site uses, with all its weights, and weighs 39 KB. It is made with `herramientas/letras/angosta.py`, and its license goes next to it. That is why no title can be drawn wider: `font-stretch` no longer changes anything in this typeface.
- The charts (ECharts) are painted on a canvas and do not inherit the typeface: `components/Chart.tsx` passes it to them.

## The brand mark

A podium with gems: three bars on a base, the tallest in the center (first place), with a diamond, rubies and emeralds. It is the same drawing as the site's icon (`lib/iconos.ts`). It lives in `frontend/components/Marca.tsx`, it is the project's own drawing and it does not change with the costume; the name "voteRanking" is always written in the title typeface. Until December 21, 2026 the bars carried cut-out diamonds, like cut-paper banners.

## The motifs

- **The garland** of the main pages (`components/Banderines.tsx`): party bunting in the base and, with each costume, its own decorations ([DISFRACES.md](DISFRACES.md)). With animations paused it stays still.
- **Pill buttons** with a hard shadow: they sink when tapped.
- **Medallions:** the drawings of the proposals are seen in a round window with a ring in their color. With the Verbena costume the whole cut-paper sheet is seen.
- **Cut paper** in the vote party (`lib/celebrate.ts`), with the identity's colors. It belongs to Verbena and stays there all year: the parties were not touched in this change.
- Every decoration is hidden from screen readers and says nothing that is not written somewhere else.

## The sound

Everything is synthesized in the browser (`frontend/lib/sound.ts`), with no audio files to license. The exception is the piece for the theater's verdict, also the project's own ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)). Three voices:

- **Marimba:** the note, a short harmonic two octaves up and the strike of the mallet.
- **Claps:** three bursts of noise almost together, like several hands.
- **Rattle:** high, short noise.

All the music is in **G major** and the marimba sings in **parallel thirds**. Only one sound has a note from outside, and it clashes on purpose: the one for something that stopped working. The meter is 6/8; votes with weight roll in hemiola (three beats where the meter expected two).

| Moment | What sounds |
| --- | --- |
| Tapping, changing view | One or two short keys, softer than the party. Every tap on the site answers ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)) |
| How something ended: saved, left, failed, broken, or your turn | A short melody for each one ([The language of sound](SONIDO_Y_ANIMACION.md#the-language-of-sound)) |
| Vote signed | The first two thirds of the fanfare, which leave the phrase open |
| Vote confirmed | Thirds that go up and a clap. The fanfare closes the phrase |
| Vote with more weight | It goes higher, rolls with the rattle and closes with a chord. Those with a lot of weight roll twice as much |
| Countdown of a topic that says goodbye | One beat per second in the last ten; the last one, higher and with a clap |
| Farewell | The marimba goes down the scale in thirds, slower and slower, and rests on a chord |
| Thanks for a Support | The marimba climbs the G chord key by key, lets it ring in full and there is applause; with a larger Support there is more applause (see [APOYO.md](APOYO.md)) |

## A topic's farewell

When all the rankings of a topic are archived, the topic leaves the general ranking after a countdown (`docs/PORTADA.md`; idea of December 15, 2026, which also suggested a farewell party). The identity provides what is seen and heard:

- **The countdown** goes in the topic's row: "Says goodbye in 2 days and 5 hours". It is jacaranda violet; on the last day it turns cempasúchil gold and in the last hour pink. In the last ten seconds one marimba beat sounds per second (`components/CuentaAtras.tsx`).
- **The farewell party:** when the topic has already left, the garland comes down one last time and the paper falls slowly, without bursting, while the marimba goes down the scale. It happens only once per browser and per exit. With "reduce motion" it only sounds.
- **The farewell card** stays 24 hours under the general ranking: "See you soon", with the place and the votes it left with (`components/Despedidas.tsx`).
- The timings and the rules are in `lib/despedida.ts`, with tests; the texts, in the dictionaries of `lib/i18n/` ([IDIOMAS.md](IDIOMAS.md)). The farewell can also be seen and heard at `/identity`.

The tests (`sound.test.ts`) watch that everything but that note is in G major, that no two families have the same melody, that nothing clips, that the fanfare grows with the vote's weight and that the farewell goes down and slows.

## The project's own images

On December 15, 2026 original images were requested to see the complete paradigm, as a first pass to keep working on them.

On December 17 the drawings of the founding candidates, made in the content bank, were added: today there are 219 images (the first 20 and 199 of founding candidates). There are 256 candidates drawn in 35 rankings; the 57 that have notices in their catalog await their review and are not published.

- **Where their figures live:** each topic has its module in `herramientas/imagenes/` (`figuras_animales.py`, `figuras_cripto.py` and the others); `registro.py` stores the color, the title and the alternative text of each one, and `candidatos.py` says which are published (`PUBLICADAS`). `dibujar.py` adds them to `IMAGENES`.
- **Their names and texts** are in the six dictionaries (`dibujos` and `identidad.nombres`). The translations are drafts, like the rest ([IDIOMAS.md](IDIOMAS.md)).

- **The style:** each image is a cut-paper sheet (round corners at the top, five waves at the bottom, cut-outs in the frame) with a round window. Inside, the figure in cut paper: flat colors, no outlines, no gradients.
- **They are original drawings of the project** (source `propia` in `docs/POSTULADO_TIPO.md`). No logo, mascot, character, poster, photo or real person.
- **The first 20:** the nine of the solar system (Mercury to Pluto), octopus, monarch butterfly, axolotl, blue whale, hummingbird, sunflower, dahlia, lotus flower, watermelon, strawberry and avocado.
- **Which are not drawn yet:** the proposals with notices in their catalog (`cultura-viva`, `imagen-por-revisar`, `marca-por-revisar`, public-domain works) await their review, and the lawyer's where it applies. The test `imagenes.test.ts` does not allow registering the image of a proposal with notices. The example catalog never carries a drawing.
- **The 25 categories of the Grand Ranking** have a drawing of their own too (`herramientas/imagenes/categorias.py` → `frontend/public/categories/`): only the round window with its ring, without the sheet. They are drawn for this project and carry no logo, flag or sign of a country. A new category keeps the emblem until its drawing is added there, in `lib/imagenes.ts` and in the six dictionaries.
- **The emblem:** while a proposal has no drawing, the site gives it an emblem: the same sheet with a cut-out rosette that comes from its slug (`lib/emblema.ts`), in the color that proposal has in the charts. The same proposal always carries the same emblem.
- **Alternative text:** each image carries it in `frontend/lib/imagenes.ts`; without it the image is not shown. When the name is already written beside it, the image only accompanies and screen readers do not repeat it.

### How to add an image

1. Write its figure as a function in `herramientas/imagenes/dibujar.py` and register it in `IMAGENES`, with the color of its sheet. For a founding candidate, write it in its topic's module with `registrar(...)` and add its slug to `PUBLICADAS` in `candidatos.py`.
2. From the root of the repo: `python herramientas/imagenes/dibujar.py`. It writes the SVGs to `frontend/public/candidates/`. With `--vista lamina.png` it also saves a sheet to review them all together (it needs Pillow).
3. Add its name and its alternative text in `frontend/lib/imagenes.ts`, and its texts in the six dictionaries of `frontend/lib/i18n/`.
4. Run the tests: `npm test` in `frontend` and `python -m unittest discover -s herramientas/imagenes`.

The SVGs are not edited by hand: the tool's test fails if a file is not equal to what the tool draws.

## What is missing

- **That the reader delivers each proposal's image.** Today the site looks it up by slug in `lib/imagenes.ts`. When the API delivers the label (`docs/POSTULADO_TIPO.md`), that registry moves to the catalogs, with `imagen.archivo` and `imagen.estado`.
- **More images** and the polishing of these, according to what comes out of reviewing them.
- **Seeing a real farewell:** the countdown and the party were tested with test data, not yet with a topic that leaves on the site.
- **Seeing the site with real people**, above all on small phones and with a screen reader.
