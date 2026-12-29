# Founding catalogs

> Version 0, December 14, 2026. Structure, official titles, mottos and alternative texts. The texts were written at the end, with AI help, as requested, and await review.

Two catalogs pre-curated by the staff to start the alpha with topics that have no intellectual property protection (idea of December 14: start with free elements and concepts while the framework for pop culture is put together).

The files live inside the reader, in `indexer/voteranking_indexer/fundacion/`, because the server receives only the `indexer` folder. **An empty database fills itself:** on startup, the reader loads there the Grand Ranking (`gran-ranking.json`), the two catalogs and their translations (`catalog.found`). If the database already holds something, it touches nothing.

| Catalog | File | For whom | Galaxies | Topics | Candidates |
|---|---|---|---|---|---|
| Crypto and code | `fundacion/cripto-y-codigo.json` | Programmers, developers and the crypto community | languages, dev-craft, blockchain-ideas, computing-history | 20 | 116 |
| General opinion | `fundacion/opinion-general.json` | Everyone | science, nature, flavors, shapes-and-colors, classical-culture, everyday-life | 22 | 160 |

## 1. Crypto and code

- **Languages:** "What is the best programming language?" with 18 languages and four sibling dimensions (most elegant, fastest, most readable, most dreaded). Its five topics hang from the category Programming languages, inside the galaxy Languages. The languages are in five classes (systems, web, functional, general-purpose, smart contract) and "C family" is a type within the systems ones. The veterans are a cohort for internal use; Fortran and COBOL, which were only there, hang directly from the category. Decided on December 24, 2026.
- **Dev craft:** best editor, best operating system, best version control, tabs or spaces, the most fearsome bug, best debugging method, the programmer's drink, the most dreaded phrase.
- **Blockchain ideas:** the most elegant cryptographic idea, the best consensus mechanism, the most iconic crypto phrase, the worst crypto nightmare.
- **History of computing:** the most legendary machine, the most beautiful algorithm, the favorite data structure.

**Left out on purpose:** coins, tokens, crypto projects and companies. Voting for them can be read as an investment recommendation, and XRPL is the network where the voting happens. There are no living people either.

## 2. General opinion

- **Science:** the most fascinating element, the most fascinating planet, the loveliest sight in the night sky.
- **Nature:** "What is the most amazing animal?" with dimensions of intelligence and beauty, the most majestic tree, the most beautiful flower.
- **Flavors:** the most iconic dish, the best dessert, the favorite fruit.
- **Shapes and colors:** the most beautiful color, the most perfect shape, the most fascinating number.
- **Classical culture:** the most powerful mythical being, the wonder of the ancient world, the most impressive archaeological site, the classic literary work, the classical musical work (only composers who died more than a hundred years ago).
- **Everyday life:** the loveliest sound, the best season of the year, the best day of the week.

## 3. Notices for the staff

A candidate with notices stays in `borrador` until the staff resolves them.

| Notice | How many | What to review |
|---|---|---|
| `marca-por-revisar` | 28, all in crypto and code | Names that are also trademarks: Rust, Go, Zig, Python, JavaScript, TypeScript, PHP, Java, C#, Haskell, Elixir, Solidity, Vim, Neovim, Emacs, Nano, Helix, Visual Studio Code, Linux, FreeBSD, OpenBSD, macOS, Windows, Plan 9, Git, Mercurial, Subversion, Fossil. Proposal: only the name in text, never a logo or a mascot, with the non-affiliation notice |
| `cultura-viva` | 12 | Ceiba, Cempasúchil, Pan de muerto, Quetzalcóatl, Nahual, Teotihuacan, Chichén Itzá, Palenque, Monte Albán, Machu Picchu, Angkor Wat, Popol Vuh. They are the heritage of living peoples: motto and image with respect, without caricature |
| `imagen-por-revisar` | 8 | Archaeological sites: the commercial reproduction of their image may be subject to the country's own rules; confirm with the lawyer before drawing them |
| `obra-de-dominio-publico` | 16 | Literary and musical works: confirm that the work (and the translation or recording used) is in the public domain |

## 4. How they relate to the forum cycle

[FORO_Y_CICLO.md](FORO_Y_CICLO.md) says that the first round of each topic is the **founding round**: 14 days to propose and 7 to curate. In a catalog topic the staff has already done that round:

- The list comes curated, with no deliberation and no pre-vote (that is how it was decided).
- Each topic arrives with `"status": "voting"` and the mark `ronda_fundadora` (origin `catalogo-precurado`, curated by the staff, no deliberation, 0 initial votes).
- All the candidates enter when season 1 starts (December 1, 2026) and start at 0 votes.
- From season 2 on, each topic opens its new-member rounds like any other: the community proposes and curates, and for now the staff has the last word.

Today the loader stores the structure but does not record round 1; the proposal is in [POSTULADO_TIPO.md](POSTULADO_TIPO.md), section 6.

## 5. Format and commands

Each file is a normal `catalog.load` catalog (`node_kinds`, `edge_types`, `nodes`, `edges`, `topics`) with extra keys: `presentacion` (each topic's animation preset and timbre, stored with history in `topic_presentations`), and `_catalogo` (name and version) and `ronda_fundadora`, which the loader ignores today. The candidate goes in `attrs.postulado` of each node and on loading moves to `candidate_cards`, with history ([POSTULADO_TIPO.md](POSTULADO_TIPO.md)).

```
cd indexer
python -m voteranking_indexer check voteranking_indexer/fundacion/*.json
python -m voteranking_indexer seed voteranking_indexer/fundacion/cripto-y-codigo.json   # needs DATABASE_URL
python -m voteranking_indexer traducciones cargar voteranking_indexer/fundacion/traducciones/es.json
```

The catalogs are written in English, the site's base language (`docs/TRADUCCION.md`). Their translations are in `fundacion/traducciones/`, one file per language.

The tests in `indexer/tests/test_catalogos.py` check the two catalogs, that they do not clash with each other or with the example catalog, that each candidate has a place in the glossary, and that they load into PostgreSQL with 0 votes.

## 6. The official texts

Written on December 14, 2026. In each candidate, `"textos": "listos"` means that it already has a title, a motto and an alternative text; the status stays `borrador` until the staff's review.

- **Title (up to 48 characters):** the plain name, the way it is searched for and said. Almost all the working titles became official. Changes: "Mercury (element)" and "Mercury (planet)", to tell them apart as the rulebook asks; the musical works carry their author ("Ninth Symphony, by Beethoven"); in Spanish the consensus mechanisms carry an article, like the cryptographic ideas ("La prueba de trabajo", proof of work); and "Paying more in fees than you sent".
- **Motto (up to 140 characters; the longest has 109):** one or two original sentences that say what the candidate is and why it deserves a vote. It does not quote other people's texts or the lyrics of works.
- **Trademarks:** the motto speaks of the tool's character, with no commercial slogans and no claims of affiliation. The alternative text describes an object or a scene, never the logo or the mascot.
- **Living culture:** descriptive and respectful mottos, which name the people or the tradition of origin (Ceiba, Quetzalcóatl, Nahual, Popol Vuh). The topic is titled "What is the most powerful mythical being?", because it includes a deity; its slug did not change.
- **Blockchain ideas:** no motto recommends buying, selling or holding anything; the consensus topic asks to vote for the idea, not for a network or a coin.
- **Alternative text:** describes in one sentence the image that will be drawn, and serves as a guide for whoever draws it. It is adjusted when the file exists.
- **Text of each topic:** the official question in `title` and an introduction of one or two sentences in `description`, which invites people to vote.

## 7. Pending

- **Review of the texts [To be decided]:** the titles, the mottos and the alternative texts are already written (section 6). All the candidates stay in `borrador` until the staff approves them and resolves their notices.
- **Images:** each candidate describes the image it needs; all of them the project's own or in the public domain.
- **Initial order with everything at 0 [To be decided]:** if all start at 0, the first on the list has an advantage. Suggested: random order on each visit, or alphabetical.
- **Example catalog in the alpha:** switched off. `catalogo_ejemplo.json` is only for testing locally. Until December 28, 2026 it carried characters from other people's works and real people; since then it carries figures from public-domain myths and legends (Merlin, Circe, Grendel…). It was switched off in the server's settings on December 17, 2026, but its configuration file still said `VR_SEED_EXAMPLE="1"` and on the 24th it was loaded again when that file changed. Now it says `"0"` and a test guards it (`indexer/tests/test_deploy.py`).
- **Which topic debuts [To be decided].**
