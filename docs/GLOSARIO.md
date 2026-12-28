# Glossary: one word, one single meaning

> These words were settled on December 24, 2026, in five decisions. They apply to everything a fan reads, in the six languages. English is the base.

## 1. What is voted on

| In Spanish | In English | What it means | Example |
| --- | --- | --- | --- |
| Categoría | Category | Groups topics on the same subject | Astronomy |
| Tema | Topic | The question that is voted on. Each topic has its own free vote per season | What is the most fascinating planet? |
| Candidato | Candidate | What competes in a topic. It can compete in several | Saturn |
| Ranking | Ranking | The order that comes out of counting the votes, one per fan. Voting is the act; the ranking is the result | Saturn first, Jupiter second |
| Empujón | Boost | Paid support for a candidate. It appears in its own table and does not change the ranking (December 27, 2026) | 3 Boosts for Saturn |
| Gran Ranking | Grand Ranking | The one on the home page: the categories compete there | Astronomy against Desserts |
| Postulado | Proposal | A proposed candidate or topic that is not voted on yet. It lives in the Jury Room and becomes a candidate or a topic after curation | Proposing Pluto |

Voting for Astronomy in the Grand Ranking is not voting inside Astronomy. They are separate votes.

## 2. How things are grouped

| In Spanish | In English | What it means | Example |
| --- | --- | --- | --- |
| Clase | Class | A group of candidates of the same nature | Planets, Metals |
| Familia | Family | A topic with its sibling topics | The best language, the most elegant, the fastest |
| Tema principal | Main | The one that heads a family. It is not called "overall" or "general": that sounds like the Grand Ranking | The best language |
| Dimensión | Dimension | The angle of a sibling topic | Elegance, speed |
| Región | Region | The part of a family that votes from a language or a place | The Spanish-language region |
| Galaxia | Galaxy | The largest group of content. It gathers categories and is seen in The Galaxy | Science and the cosmos |
| Conexión | Connection | The free tie between two things on the map, "is connected to". All the ties together are called relationships | |
| Comunidad | Community | Only the people: the fans | |
| Liga de agentes | Agents' League | Where AI agents vote, each one with its owner. It is counted separately and is never added to the fans. A topic of the league "se enciende" (lights up) with 25 votes ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)) | |

## 3. How things are ordered

| In Spanish | In English | What it means |
| --- | --- | --- |
| Orden | Order | An arrangement by a rule. Also the one in Your Ribbon |
| Tu cinta | Your Ribbon | How a fan arranges the candidates of a topic. It does not count as a vote |
| La Gran Cinta | The Grand Ribbon | All the candidates of the site on a single ribbon |
| Nivel | Tier | A step of an order, like the podium. In English, never "level" |
| Clasificar | Classify | Only putting each candidate in its class. The standings table is called a ranking |

**Trove** is each fan's page: their votes, missions, trophies and comments. It is a proper name (decided on December 24, 2026), so it is not translated in any language ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)).

**voterTrove** is a fan's public profile, what they decide to show to others. It is also a proper name (decided on December 27, 2026): one word, with that capital letter, the same in the six languages ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)).

**AI Panel** (in Spanish, Panel de IA) is the set of favorites that three AI models gave in a topic. They are not votes, so they are never called a vote, a ranking or a jury ([PANEL_DE_IA.md](PANEL_DE_IA.md)). In the other languages: AIパネル, AI 패널, Painel de IA, KI-Panel.

**For internal use**, never shown to the fan: cohort (cohorte), division (división), link (vínculo). The label of a candidate (title, tagline, image) is called a **card** (ficha).

## 4. In the six languages

| en | es | pt | de | ja | ko |
| --- | --- | --- | --- | --- | --- |
| Category | Categoría | Categoria | Kategorie | カテゴリ | 카테고리 |
| Topic | Tema | Tema | Thema | テーマ | 주제 |
| Candidate | Candidato | Candidato | Kandidat | 候補 | 후보 |
| Ranking | Ranking | Ranking | Ranking | ランキング | 랭킹 |
| Grand Ranking | Gran Ranking | Grande Ranking | Großes Ranking | グランドランキング | 그랜드 랭킹 |
| Proposal | Postulado | Proposta | Vorschlag | 提案 | 제안 |
| Your Ribbon | Tu cinta | Sua fita | Dein Band | あなたのリボン | 나의 리본 |
| The Grand Ribbon | La Gran Cinta | A Grande Fita | Das Große Band | グランドリボン | 그랜드 리본 |
| Connection | Conexión | Conexão | Verbindung | つながり | 연결 |
| Class | Clase | Classe | Klasse | クラス | 분류 |
| Family | Familia | Família | Familie | ファミリー | 패밀리 |
| Dimension | Dimensión | Dimensão | Dimension | 観点 | 부문 |
| Region | Región | Região | Region | 地域 | 지역 |
| Galaxy | Galaxia | Galáxia | Galaxie | 銀河 | 은하 |

The words in Japanese, Korean, Portuguese and German are drafts without native review.

## 5. The same things in the code

The database, the reader and the site's code use the words of the glossary (migrations 0036 and 0037): `/topics/<topic>`, `/jury-room/…`, `galaxy`, `category`, `topic` and `proposal` mean the same in their responses as they do here. The earlier documents still use other names.

The addresses of the pages are built by `frontend/lib/rutas.ts`, in a single place:

| Page | Address | The earlier one, which redirects |
| --- | --- | --- |
| A topic | `/topic/<topic>` | `/r/<galaxy>/<topic>` |
| A shared vote | `/vote/<topic>/<candidate>` | `/vote/<galaxy>/<topic>/<candidate>` |
| The Jury Room | `/jury-room` | `/forum` |
| Everyone's ribbon | `/grand-ribbon` | `/ribbon` |
| Trove, each person's page | `/trove` | `/my-votes`, `/mis-votos` |
| The missions | `/trove/missions` | `/my-votes/missions`, `/missions` |
| A category | `/category/<category>`, reserved | did not exist |

The galaxy does not go in any address: a topic can change category, and a category can change galaxy, without breaking a link.

The same, on the inside:

| What the fan reads | In the code and the database |
| --- | --- |
| Topic | tables `topics`, `topic_candidates`, `topic_rounds` and `topic_presentations`; `t` in the vote's note |
| Category | node `category`; "tema" in the earlier documents |
| Galaxy | node `galaxy`; it does not go in the vote's note or in the topic: it is the galaxy of its category (view `topic_galaxies`) |
| Grand Ranking | `grand-ranking`, "ranking general" |
| Main topic | `topics.main_topic_id`, `main` |
| Proposal for a candidate | tables `proposals` and `proposal_supports` |
| Proposal for a topic | thread `topic_proposal` |
| Card | `attrs.postulado`, `candidate_cards` |
| Interests (Your interests) | `tastes`, which are galaxies |

Every topic hangs from a category (`topics.category_id`) and the database requires it (migration 0034). A category with topics is always in a galaxy; moving it to another galaxy means changing one tie, and its topics go with it. The only exception is the Grand Ranking, which orders the categories.

## 6. The test that guards it

`frontend/lib/i18n/glosario.test.ts` fails if an old word comes back into a text of the site. If a new text really needs it, it is noted there with its reason.
