# voteRanking

> Working name.

**Vote on the order of things. Open every vote on the XRP Ledger.**

> ⚠️ **Experimental prototype, XRPL Testnet only.** It uses no real money and no XRP with value. It is offered **as is, with no warranty** of any kind. It is not an offer, a bet or an investment. Mainnet is not enabled in the code.

voteRanking is a platform for collective ranking where fan communities vote on the order of the things they care about. Every vote that counts is a transaction the fan signs in their own wallet, so anyone can open it in a public ledger explorer. [docs/TRANSACTIONS.md](docs/TRANSACTIONS.md) lists everything the site writes on the ledger. Nobody wins money for being right: the prize is putting your pick above another and earning your own standing as a fan.

**Site:** [voteranking.app](https://voteranking.app), on the XRPL Testnet.

## Key ideas

- **Votes on XRPL:** each vote is a payment with a memo from your wallet. Each wallet has one vote at no price per topic and season, and the official order comes only from those votes.
- **Boosts are counted apart:** a Boost is support for a candidate, paid with test XRP. Boosts show in a table of their own and don't change the ranking.
- **Voting is a celebration:** fanfare and confetti flying across the screen.
- **Topics, candidates and categories:** a topic is the question fans vote on, candidates compete in it, and categories group topics. On the home page, the Grand Ranking ranks the categories themselves. Each word has one meaning: see [docs/GLOSARIO.md](docs/GLOSARIO.md).
- **Fans get ranked too:** the Fan Ranking is optional, and money never counts in it. It has three standings (Visionary, Steady and Good juror) and adds them up as All-around.
- **The Jury Room:** where fans propose candidates and new topics, talk them over and defend their favorites. Fan images (profile photos and fan art) are switched off for now.

## What's in the repository

The documents in `docs/` are in English, except the legal ones, which are still in Spanish. File names stay in Spanish.

| Folder | What's there |
|---|---|
| [docs/DISENO.md](docs/DISENO.md) | Design document: decisions, proposals and open points. |
| [docs/GLOSARIO.md](docs/GLOSARIO.md) | The words fans read, each with one meaning, in six languages, and what the code calls them. |
| [docs/legal/](docs/legal/) | Legal drafts (terms, donations, content, privacy) for a lawyer to review. |
| [docs/LICENCIA-CODIGO.md](docs/LICENCIA-CODIGO.md) | Why AGPL-3.0 and what is left to review. |
| [docs/LEGALES.md](docs/LEGALES.md) | The Support, Terms and Privacy pages of the site: where their texts live and how they are built. |
| [docs/COMPARACION-CADENAS.md](docs/COMPARACION-CADENAS.md) | The study behind the choice of XRPL: compared with Ethereum, Base and XRPL EVM. |
| [docs/MULTICADENA.md](docs/MULTICADENA.md) | A core ready for several chains, launching only on XRPL. |
| [docs/RECURSOS_Y_STACK.md](docs/RECURSOS_Y_STACK.md) | Proposed resources, technologies and costs for each stage of growth. |
| [docs/PLAN_ALPHA.md](docs/PLAN_ALPHA.md) | The alpha plan: stack, milestones and costs. |
| [docs/ALPHA_CERRADA.md](docs/ALPHA_CERRADA.md) | The closed alpha, last milestone of the plan: what is done, what is missing, what the founder decides and what each guest needs. |
| [docs/DEFECTOS.md](docs/DEFECTOS.md) | The defect log from the review of the published site: what was fixed and what waits for a decision. |
| [docs/ACCESIBILIDAD.md](docs/ACCESIBILIDAD.md) | Accessibility: what the automated checks cover on every change, what was reviewed by hand and what is still missing. |
| [docs/MEDICION.md](docs/MEDICION.md) | The site's own usage measurement: only with permission, no IP address, no third parties, deleted after 90 days. |
| [docs/DATOS_EN_RED.md](docs/DATOS_EN_RED.md) | The data model: the three rules for using the ledger, the network, voting rules with examples, seasons and history. |
| [docs/TRANSACTIONS.md](docs/TRANSACTIONS.md) | In English: every transaction the site writes on the XRP Ledger, what only looks like one, and a glossary of the ledger's words. |
| [docs/ARTE_DEL_VOTO.md](docs/ARTE_DEL_VOTO.md) | Vote art, in every vote today. A second note inside the vote, with the candidate drawn in text. |
| [docs/QR_DEL_VOTO.md](docs/QR_DEL_VOTO.md) | The QR code to the site, in every vote today: how it is carried, how it was chosen and how to turn it on or off. |
| [docs/VOTO_Y_FIESTA.md](docs/VOTO_Y_FIESTA.md) | How voting works on the site, practice mode and the vote celebration. |
| [docs/FASES_DEL_VOTO.md](docs/FASES_DEL_VOTO.md) | The twelve phases of a vote, what the fan sees in each one and how they are checked. |
| [docs/FIRMA_EN_XAMAN.md](docs/FIRMA_EN_XAMAN.md) | Waiting for Xaman without getting stuck: how the site waits for a signature made in another app and avoids paying twice. |
| [docs/OTHER_WALLETS.md](docs/OTHER_WALLETS.md) | Voting with a wallet that isn't Xaman, and announcing it. Each wallet opens from the server. How it hands out the payment and checks it before sending, why it can't be paid twice, and how to try it. |
| [docs/VOTO_OCULTO.md](docs/VOTO_OCULTO.md) | "Hidden on voteRanking": an account switch, off by default. The vote counts the same, but the site doesn't say whose it is. |
| [docs/PORTADA.md](docs/PORTADA.md) | The home page: the Grand Ranking of categories, the calm state, the party and the trends carousel. |
| [docs/BIENVENIDA.md](docs/BIENVENIDA.md) | The welcome section on the home page: why vote, how to get in, and its two drawings. |
| [docs/GALAXIA.md](docs/GALAXIA.md) | The Galaxy: the map for exploring everything that is voted on, one level at a time. |
| [docs/BUSQUEDA.md](docs/BUSQUEDA.md) | Search: finds topics and candidates by name in any of the six languages, suggests while you type and forgives typos. |
| [docs/PUERTAS.md](docs/PUERTAS.md) | What stays in view on each screen, what waits behind a named door, and the phone menu. |
| [docs/APOYO.md](docs/APOYO.md) | The Contribute button: a voluntary contribution in test XRP, why it doesn't count as a vote and how to add other ways. |
| [docs/COMPARTIR.md](docs/COMPARTIR.md) | The share buttons: which work, which are coming, brand rules and the preview image. |
| [docs/CONTACTO.md](docs/CONTACTO.md) | The contact form: one page instead of a public email address, with a reference number on screen. It sends no email. |
| [docs/IDIOMAS.md](docs/IDIOMAS.md) | The site's six languages, the language button and how to add another. |
| [docs/TRADUCCION.md](docs/TRADUCCION.md) | Translating the content: English is the base, with on-demand translation of Jury Room messages and its caps. |
| [docs/DOMINIO.md](docs/DOMINIO.md) | Moving the site to voteranking.app: what is tied to the address, in which order to change it, and what happens to the old one. |
| [docs/REGIONES.md](docs/REGIONES.md) | Sibling topics by region and the one that groups them: the five choices, how it adds up and what's missing. |
| [docs/FORO_Y_CICLO.md](docs/FORO_Y_CICLO.md) | The Jury Room and each topic's cycle, from proposal to the final list with its fingerprint on XRPL. |
| [docs/COMENTARIOS.md](docs/COMENTARIOS.md) | Comments on each topic: each one is a Jury Room message with its own page and share image. |
| [docs/IMAGENES.md](docs/IMAGENES.md) | Fan images: profile photos and fan art, reviewed before publishing. Off for now; [how to turn them on](docs/GUIA_IMAGENES.md). |
| [docs/HISTORICO.md](docs/HISTORICO.md) | The Archive: how every closed season ended, archived topics and what isn't kept. |
| [docs/CATALOGOS.md](docs/CATALOGOS.md) | The founding catalogs, with their titles and texts. |
| [docs/POSTULADO_TIPO.md](docs/POSTULADO_TIPO.md) | What a candidate is, with its full card. |
| [docs/REGLAMENTO_POSTULACION.md](docs/REGLAMENTO_POSTULACION.md) | First nomination rules, pending a lawyer. |
| [docs/IDENTIDAD.md](docs/IDENTIDAD.md) | The "Verbena" visual and sound identity. |
| [docs/DISFRACES.md](docs/DISFRACES.md) | The neutral base and the seasonal costumes that go on top of it. Verbena is now one of the costumes. |
| [docs/SONIDO_Y_ANIMACION.md](docs/SONIDO_Y_ANIMACION.md) | Charts, animation and the party's synthesized sound. |
| [docs/MOMENTO_DEL_FAN.md](docs/MOMENTO_DEL_FAN.md) | The fan's moment after voting: their avatar joins the party, then what they won, then their Ribbon. |
| [docs/PERMANENCIA.md](docs/PERMANENCIA.md) | What invites people to stay after voting: rivalry, next topic, Jury Room and each fan's Trove. |
| [docs/CINTA.md](docs/CINTA.md) | Your Ribbon: each fan puts a topic's candidates in their own order. It doesn't count as a vote. Provisional. |
| [docs/CINTA_DE_TODOS.md](docs/CINTA_DE_TODOS.md) | The Grand Ribbon: every candidate on the site on one ribbon, and the ribbon as a map when there are many. Provisional. |
| [docs/ACCESO_RAPIDO.md](docs/ACCESO_RAPIDO.md) | The quick bar on every page: vote on the last thing you touched, answer in the Jury Room, and what to do after voting. |
| [docs/EN_EL_CELULAR.md](docs/EN_EL_CELULAR.md) | voteRanking as an icon on the phone's home screen: what the phone reads, what each device sees, the one-time invitation, and the Settings sheet behind the gear. |
| [docs/ABRIR_AL_TOQUE.md](docs/ABRIR_AL_TOQUE.md) | Links that answer the tap at once, and the next topic made ready during the vote party. |
| [docs/MISIONES.md](docs/MISIONES.md) | The collectible missions: fourteen pieces that grow by following topics week after week, taking part in the Jury Room and reading your own votes on the ledger, season seals and where to change the numbers. |
| [docs/SEGUIR_UN_TEMA.md](docs/SEGUIR_UN_TEMA.md) | Following a topic: the private "I'm staying with…" tap, what counts as a week, and what it feeds. |
| [docs/PRACTICA.md](docs/PRACTICA.md) | Practice votes tied to the wallet. They follow the fan between devices, aren't signed and never count; what is stored and how to turn them on. |
| [docs/SORTEO.md](docs/SORTEO.md) | Off: the Piece Draw of one-of-a-kind pieces. Tickets from weeks following topics, a winner picked by a future ledger's hash, the season record, and how to turn it on. |
| [docs/RANKING_DE_FANS.md](docs/RANKING_DE_FANS.md) | The Fan Ranking: optional for every fan, how points are earned without money, and how it protects hidden votes. |
| [docs/RETOS_Y_PERFIL.md](docs/RETOS_Y_PERFIL.md) | A fan's public page, with four parts each fan turns on, and challenges between friends. What they never show, and how to turn them on. |
| [docs/INDICATIVOS.md](docs/INDICATIVOS.md) | The "Where voteRanking lives" strip: chain and wallet. |
| [docs/REPORTE_RAPIDO.md](docs/REPORTE_RAPIDO.md) | Draft: the one-tap report, what it stores, the daily fingerprint and the questions for a lawyer. |
| [docs/SANCIONES.md](docs/SANCIONES.md) | Sanctions: the rule against pretending to be many people, the warning and the ban, and the steps for limiting the reach of hate in the Jury Room. |
| [docs/ASISTENTE.md](docs/ASISTENTE.md) | Off and provisional: the AI proposal assistant, its reasons, what it sends and stores, its caps and how to turn it on. |
| [docs/PANEL_DE_IA.md](docs/PANEL_DE_IA.md) | Off: the AI Panel. The favorite three AI models each gave once per topic, shown after voting and never counted; its spending cap, cost and how to turn it on. |
| [docs/AI_PANEL_ON_NEBIUS.md](docs/AI_PANEL_ON_NEBIUS.md) | In English: the AI Panel with three open models served by Nebius Token Factory. What it calls, how it keeps a spending cap, and how to run and test it. |
| [docs/CLEAN_COUNT.md](docs/CLEAN_COUNT.md) | Off for now: the votes we take out of the count, the public cases, the private signal from fans and who decides each step. |
| [docs/AGENTES.md](docs/AGENTES.md) | AI assistants: the house rule, their page, links with a vote ready to sign, how fans say an AI helped, and invisible text. |
| [docs/LIGA_DE_AGENTES.md](docs/LIGA_DE_AGENTES.md) | Off: the Agents' League. AI agents with their own wallet, by invitation, counted apart from the fans. A topic lights up with 25 votes. |
| [docs/AVISOS_DE_XAMAN.md](docs/AVISOS_DE_XAMAN.md) | Xaman tells our server when someone signs, instead of being asked over and over: how it works, how many people can sign at once, and how to turn it on. |
| [frontend/](frontend/) | The interface: Next.js, ECharts, Xaman wallet and the vote celebration. |
| [indexer/](indexer/) | The lector (indexer) in Python, with one adapter per chain (today XRPL with xrpl-py), FastAPI and PostgreSQL. |

## Run it locally

```bash
# 1. Lector and API (port 8000). Needs PostgreSQL: see indexer/README.md
cd indexer && python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # set your Testnet account and DATABASE_URL
set -a && . ./.env && set +a
python -m voteranking_indexer serve   # reads the Testnet and serves the API in one process

# 2. Interface (port 3000). Needs Node 24 (see frontend/package.json)
cd frontend && npm install
cp .env.example .env.local   # set your Xaman API key; without it, voting runs in practice mode
npm run dev
```

Without the lector running, the interface shows sample data. Without a Xaman key, the interface votes in practice mode: a pretend wallet whose votes stay in the browser.

## Tests and publishing

- **Automated tests:** on every push and PR, GitHub Actions runs the site's unit tests, checks its types and builds it; runs the lector's `pytest` against a real PostgreSQL; and tests the secrets and image tools ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- **Publishing:** the site runs on a web host (folder `frontend/`) and the lector on a server that is always on. The lector keeps everything in a PostgreSQL database, connected through `DATABASE_URL`. The team keeps its operations guides (accounts, secrets, limits and what to do during an attack) outside this repository; to report a security flaw, see [SECURITY.md](SECURITY.md).

## How it is built

voteRanking is built with the help of AI assistants. Automated tests run on every push and pull request, and a person makes the product decisions and approves each merge into `main`.

## Status

Alpha under construction. The data model already has the network, dimensions, seasons and history ([docs/DATOS_EN_RED.md](docs/DATOS_EN_RED.md)); the interface shows them and voting works ([docs/VOTO_Y_FIESTA.md](docs/VOTO_Y_FIESTA.md)). The Jury Room and each topic's cycle are built ([docs/FORO_Y_CICLO.md](docs/FORO_Y_CICLO.md)). Votes with Xaman on the Testnet, accounts, missions and the Fan Ranking work today ([docs/CUENTA.md](docs/CUENTA.md), [docs/MISIONES.md](docs/MISIONES.md), [docs/RANKING_DE_FANS.md](docs/RANKING_DE_FANS.md)). Only votes from wallets with an account here count. The economics will be decided later.

The Piece Draw, a draw of one-of-a-kind pieces among fans who follow topics, is built and switched off, in the code and on the published site. It only runs when the reader is started with `VR_SORTEO=1` ([docs/SORTEO.md](docs/SORTEO.md)).

## Notice

voteRanking has no relationship with the owners of the characters, works or brands that appear in the topics. Candidates are named in text only; official images are used only under license, and fan art is always shown as fan art.

## License

The code is published under the [GNU AGPL-3.0](LICENSE). **This is a provisional choice, pending review with a lawyer.** The legal texts in `docs/legal/` are drafts and are not part of this license.
