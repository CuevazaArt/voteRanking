# The Galaxy (La Galaxia)

The map for exploring everything that is voted on. Points 48, 49 and 50 of the alpha review. The name was chosen on December 21, 2026; before that it was called "The network" (La red). It lives at `/galaxy`; `/network` and `/red` lead there.

**The metaphor:** each galaxy gathers categories that go together, each topic is a system and each candidate is a star that shines brighter when it receives votes. In Japanese, Korean, Portuguese and German the name (銀河, 은하, A Galáxia, Die Galaxie) is a draft without native review.

> **Provisional.** The map by levels is option A of the proposals document. The choice between it, a drawing made with the graphics card (B), or both (C) has not been made yet.

## By levels

The network can hold thousands of things; drawing them all at once cannot be understood and freezes the browser. The page shows one piece at a time (`lib/mapa.ts`):

- **At first:** up to 24 galaxies, each one with up to 12 topics, the most active first.
- **On tapping something:** it travels to the center with what is joined to it (up to 36 per page) and, if they are few, one more level.

The address says what is being looked at: `/galaxy?at=node:12&show=topic,candidate&active=1&page=2`. That is why every view can be shared, the Back button works and only that piece travels to the browser.

**To move around:** tap, search inside the map, go up the path (The Galaxy › Nature › …), zoom in, zoom out, see everything, "Surprise me", and filters by type and by votes of the week. A finger and the wheel scroll the page while the whole drawing is in view; once close up, a finger moves the map. Ctrl + wheel zooms in.

**Voting from the map:** the card above the drawing leads to the ballot. On a topic that can be voted on, with "Vote in this topic"; on a candidate, with one button for each topic where it competes (`dondeSeVota`, in `frontend/lib/mapa.ts`). It does not depend on the filters: with the topics hidden, voting is still there. A topic that is still a proposal does not offer it.

## What the drawing says

| What is seen | What it means |
|---|---|
| The shape | What it is: galaxy, diamond with an orbit (topic), star or its drawing (candidate), square (category), hexagon (class), triangle (dimension), pin (region) |
| The color | Which galaxy it belongs to |
| A pulsing ring and golden light | A topic with votes in the last 7 days |
| A golden glow | A candidate with votes in those days (it counts the thousand newest votes) |
| The other lights and the dust | Nothing: they are decoration |

Nothing depends on the drawing: below it is **the same thing as a list**, with the same links and with each relation written out. It works with a keyboard, with a screen reader and without JavaScript.

With "reduce motion", with animations paused or with the map off the screen, nothing moves.

## How much it can handle

Measured on December 21, 2026 on a cloud computer, with made-up data:

| Things in the network | Before: arranging the points | Now: page from scratch | Now: tapping something |
|---|---|---|---|
| 400 | 0.6 s | 0.2 s | 0.04 s |
| 2,000 | 16 s | 0.2 s | 0.04 s |
| 10,000 | more than 89 s (with 5,000) | 0.3 s | 0.04 s |
| 40,000 | not measured | 0.5 s | 0.04 s |

These are the times of the site's server; the browser takes about one second to load and draw, the same with 400 as with 40,000, and it stays at 60 frames per second. It was not measured on a real phone.

What is missing to grow further: the reader still sends the whole network to the site's server every minute (7.6 MB with 40,000 things). At that point it should send only the requested piece.

## Where it is

| File | What it does |
|---|---|
| `frontend/lib/mapa.ts` | Which piece is seen, the address and where each thing goes. Pure logic; tests in `mapa.test.ts`. |
| `frontend/lib/marcas.ts` | The shape and the color of each type. |
| `frontend/lib/buscador.ts` | `mapaDe(idioma)`: the prepared network, one minute in memory. |
| `frontend/components/NetworkGraph.tsx` | The drawing, with ECharts. |
| `frontend/app/[lang]/galaxy/page.tsx` | The page and its list. |
