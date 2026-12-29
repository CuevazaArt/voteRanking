# voteRanking: plan for the alpha version

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

> Proposal, December 13, 2026. It closes the conceptual stage (tag `v0.1.0-concepto`) and opens the planning of the alpha.
>
> Updated the same day with the founder's decisions (section 3). What is marked **[Recommendation]** is decided by the founder; big architecture decisions are not built without the founder's approval. It builds on `DISENO.md` (v0.6), `RECURSOS_Y_STACK.md` and `MULTICADENA.md`. The topics of legality, copyright and data handling are documented separately, in a private internal document; here they are only named.

## 1. Conclusions of the conceptual stage

1. **What it is:** public and permanent rankings, voted by the fans. Fan communities propose, discuss and vote on rankings of what matters to them; consolidated rankings keep being voted on forever and keep their history.
2. **How it feels:** the "party of colorful charts". Animated and interactive charts, a celebration with cut paper and fanfares on voting. Accessibility and the voting experience come first.
3. **How it is organized:** a **multidimensional network** of classifications, not a fixed tree. The "forest" (field, trees, branches, leaves, subcategories such as voice or dance) is only an example; many ways of organizing and charting fit.
4. **Cycle of a ranking:** proposal in the web forum, curation and discussion, voting on the chain, a consolidated ranking that can be voted on forever.
5. **Chain:** only XRPL, Testnet and Xaman first; a core ready to add chains later. **No token of its own**: voting is done with XRP.
6. **The site is the explorer:** people browse, search and discuss without a wallet; the wallet appears only when voting.
7. **Governance:** centralized at the start; moderation by the fandom and a DAO are noted for later.
8. **Value of the platform:** votes are public on the chain; the private value is off the chain (index, analysis, studies with AI). Market use, if it comes, would be only with aggregated and anonymous data and with consent; it is still under discussion.
9. **Legality and privacy by design:** they are considered in every decision from today; the formal texts are written later with a lawyer.

## 2. Recommended stack, piece by piece

The rule is **few pieces, and each one grows by changing plan, not technology**. The code that already exists is respected (`frontend/` in Next.js and `indexer/` in Python).

```
[Browser] --(explores without a wallet)--> [Site: Next.js on Vercel] --(signs the vote)--> [Xaman] --> [XRPL Testnet]
                                                |                                                      |
                                                v                                                      v
                                      [PostgreSQL on Neon] <------- writes votes -------- [Python reader + API, always on]
                                                |
                                      [Images on Cloudflare R2]
```

### 2.1 Flagship site: Next.js on Vercel
- **What it does:** the explorer (home page with trends, search, each ranking's pages), the charts, the voting flow with Xaman and the forum.
- **Why:** it is already written in Next.js, React and TypeScript with ECharts. Vercel is the natural home of Next.js: every change in GitHub is published by itself, with a preview per branch.
- **How it scales:** the ranking pages are stored in the CDN and refreshed every few seconds; more traffic means a bigger plan, not another technology. Each read is kept for 15 seconds; the first visit after that waits for the new one instead of seeing the old one, and if the reader does not answer it sees the last one there was (`lib/alDia.ts`).
- **Charts:** ECharts covers bars, timeline, radar and **network graphs** (for the multidimensional network). The celebration already exists in `lib/celebrate.ts`.

### 2.2 Chain reader and API: Python on a small always-on server
- **What it does:** it reads the payments with a memo that arrive at the project's account on XRPL, validates each vote, recalculates rankings and answers the site with FastAPI.
- **Why:** it already exists (`indexer/`, with xrpl-py, FastAPI and tests). It must always be reading, which is why it does not go in functions that switch off.
- **How it scales:** first the reader is separated from the API; then one reader per chain and several copies of the API.

### 2.3 Database: managed PostgreSQL
- **What it stores:** indexed votes, rankings and their history, season snapshots, trends, search, forum, roles and the moderation log.
- **Why:** with a forum, the site and the reader write at the same time, and that calls for a real database. Since milestone 1 the reader already stores everything in PostgreSQL; the model is explained in [DATOS_EN_RED.md](DATOS_EN_RED.md).
- **A network data model, not a tree:** elements (nodes) and relations (edges with a type: "belongs to", "is a subcategory of", "competes in"). This way the forest and any other way of organizing fit without redoing tables.
- **How it scales:** increase the size; read-only replicas for the explorer; a dedicated search engine (Meilisearch or Typesense) when Postgres is no longer enough.

### 2.4 Images: Cloudflare R2
- Donated art and cards for social networks. It is paid by storage space and data egress costs nothing.

### 2.5 Wallet: Xaman on Testnet
- Already connected in `lib/wallets/xaman.ts`. It serves to vote and to sign in to the forum by signing a message, without passwords.

### 2.6 What does not go in yet
A dedicated cache (Redis), a dedicated search engine, job queues, an XRPL node of our own, smart contracts and other chains. They are added when a measurement calls for it.

## 3. The six decisions: what the founder decided

| Decision | Status | Detail |
|---|---|---|
| Neon or Supabase | **[Decided] Neon** | The founder asked about the classic account with email to collect voluntary data. It was decided: in the alpha, the voluntary data (age, country, interests) is tied to the wallet with consent, and the database is left ready to add accounts with email later. |
| Own forum or Discourse | **[Decided] Own forum** | To have more power and control. |
| Where the reader lives | **[Decided] Render** | It takes work off a small team. A $7 per month service in the alpha. |
| Writing in the forum | **[Decided] Only with a wallet until maturity is reached** | Reading and exploring stay without a wallet. |
| When to move to PostgreSQL | **[Decided] From the start** | It makes transitions and costs easier later, and leaves experience in its use. In milestone 1 SQLite was removed completely: the tests also run against PostgreSQL. |
| New members in a consolidated ranking | **[Decided] Yes, by periodic rounds, entering from the bottom** | No inherited votes; their history starts that day. How often there are rounds: [Open]. |

### 3.1 Accepted vote model

When discussing the new members the question came up of whether the fan can move their vote. This model was accepted: [Decided]

- **Movable free vote.** It is a chip that the fan can change from one candidate to another. On moving it, the previous one drops exactly what that vote was worth and the new one rises the same.
- **How it works on XRPL:** a vote on the chain is never erased. Moving the vote means sending a new vote that the count takes as the one in force; the previous one stays in the history. The reader only has to keep the last free vote of each wallet per ranking and season.
- **Waiting time** between one change and the next, to prevent abuse (duration [Open]).
- **Paid votes fixed per season.**
- **Two views of the ranking:** **today's** (votes in force) and the **all-time historical** one (everything that was voted).

Implications for the alpha: the schema stores each vote with its moment and marks which one is in force; the reader rejects a change made before the waiting time passes; the ranking pages show the two views and the timeline shows how votes move.

## 4. Scope of the alpha

**Goal:** to test with a small group of fans the full cycle of a ranking and the voting experience, on Testnet.

**In:**
- XRPL **Testnet** with **Xaman**; test XRP from the faucet, no real money.
- Explorer without a wallet: home page with trends, search, ranking pages.
- Charts: bars, timeline, radar per candidate and a first **network** view (graph) for the multidimensional organization.
- Voting with Xaman and a celebration in two beats (on signing and on confirmation), with the option to turn off sound and respect for "reduce motion".
- Forum with sign-in by wallet: proposals, curation by the team, discussion, report button, moderation queue and log, roles (fan, moderator, admin).
- Full life cycle: proposal, curation, fingerprint of the final list on XRPL, voting, consolidated ranking with history and a season snapshot.
- Movable free vote with waiting time, paid votes fixed per season and the two views of the ranking (today and historical).
- A few fixed dimensions per ranking (without voting on dimension changes yet).
- Image to share on social networks after voting.
- Accessibility review (WCAG 2.1 AA guidelines) and a design thought out first for phones.
- Privacy notice and terms in draft visible on the site, with a clear prototype notice.
- Basic and respectful measurement of use, with consent, to learn (without selling or sharing data).
- The fan's voluntary data (age, country, interests) tied to their wallet, only with consent; the database is left ready to add accounts with email later. **It changed with the account:** today only an age range and three interests are stored, with no country and no exact age ([CUENTA.md](CUENTA.md)).

**Out:**
- XRPL Mainnet and real money; other chains; smart contracts.
- Own token (discarded), DAO and moderation by the fandom.
- Full Fan Ranking (at most a simple "visionary" view).
- Market data products and AI analysis (only the data model is left prepared and consent is in the design).
- Participation of rights holders (IP), native mobile apps and paid advertising.

## 5. Development plan by milestones

Each milestone ends with something that can be used. No dates are set: the pace depends on the founder's available time.

| Milestone | Deliverables | Ready when |
|---|---|---|
| **0. Foundations** | PR from `primera-version` to `main`; automatic tests on GitHub; preview on Vercel; reader on Render; database on Neon | Every change is published by itself and the tests pass |
| **1. Data as a network** | Schema in Postgres with nodes and relations, seasons, season snapshots, history of positions and vote in force versus historical; migration from SQLite. **Built in December 2026:** see [DATOS_EN_RED.md](DATOS_EN_RED.md) | The reader stores votes in Postgres and everything can be rebuilt by reading the Testnet |
| **2. Explorer** | Home page with trends, search, ranking pages with bars, timeline, radar and network view. **Built in December 2026**, with the provisional paradigm of quarterly seasons and 7 days of waiting (see [DATOS_EN_RED.md](DATOS_EN_RED.md), 4.8) | Someone without a wallet finds a ranking and understands its history |
| **3. Vote and party** | Polished voting flow with Xaman, moving the free vote with waiting time, guide to create a test wallet, celebration in two beats, image to share. **Built in December 2026.** Since December 17 voting works with Xaman on the Testnet on the published site ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)). "Practice mode" remains only for when the Xaman key is missing, as when working locally (see [VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md)). Sub-milestone: a visual identity of its own and sounds with files on the base of [SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md) | A new fan votes in a few taps from the phone |
| **4. Forum and cycle** | Sign-in with wallet, proposal, curation, moderation, fingerprint of the final list on XRPL, rounds for new members. **Built in December 2026:** the fingerprint goes in an AccountSet with no changes (a payment to itself is not possible on XRPL). What is left to verify with the real Xaman is in [FORO_Y_CICLO.md](FORO_Y_CICLO.md), section 7 | A ranking goes through the full cycle end to end |
| **5. Closed alpha** | Accessibility review, legal notices in draft, measurement with consent, test with a small group of fans. **Started in December 2026:** what is done, what is missing and what the founder decides in [ALPHA_CERRADA.md](ALPHA_CERRADA.md) | There are measured lessons to decide the beta |

After the alpha: public beta on Testnet or Mainnet, depending on what was learned, with prior legal review and the pending tax decisions.

## 6. Associated costs

Prices reviewed on December 13, 2026 on official pages (sources at the end). In dollars, without taxes; they change often, so it is advisable to review them before contracting.

### 6.1 Monthly infrastructure by stage

| Piece | Alpha (Testnet, few fans) | Public beta (thousands of users) | Mainnet and growth |
|---|---|---|---|
| Site (Vercel) | $0, Hobby plan | $20, Pro plan (includes $20 of usage) | $20 + extra usage; hundreds at large scale |
| Reader + API (Render) | $7 (512 MB) | $7 to $25 | Several machines, hundreds |
| Database (Neon) | $0, Free plan (1 GB per project) | By usage: $0.106 per compute hour and $0.35 per GB-month; tens of dollars | Hundreds, with replicas |
| Images (R2) | $0 (10 GB free) | Cents to a few dollars | Tens |
| Error alerts | Free plan of a tool such as Sentry (not verified today) | The same or a few dollars | Tens |
| **Approximate total** | **about $7 per month** | **$30 to $80 per month** | **$150 and up, depending on traffic** |

Notes:
- With Hetzner instead of Render, the alpha drops to about €5.49 per month.
- Vercel Hobby does not allow buying more usage and Vercel presents Pro as the plan for businesses; it is advisable to move to Pro before receiving real money.
- If Neon Free falls short, its paid plan has no monthly minimum.

### 6.2 One-time or yearly costs
- **Domain:** `voteranking.app` was bought on December 23, 2026 at Cloudflare ([DOMINIO.md](DOMINIO.md)). Cloudflare Registrar charges the registry price with no markup; what was paid is not recorded in the guides.
- **Legal review** (terms, privacy, license, legal form): to be quoted with a lawyer; there is no reliable reference price.
- **Trademark registration** of the name, if it is decided: to be quoted.

### 6.3 XRP: Testnet versus Mainnet
- **Testnet:** free. The test XRP comes from the faucet and is worth no money.
- **Mainnet (after the alpha):** the project's account must hold the XRPL reserve, today **1 XRP per account plus 0.2 XRP per object** it owns. Each fan pays the reserve of their own wallet.
- **Network fee:** the minimum is **10 drops (0.00001 XRP)** per transaction and can rise with the network's load. If the project pays the fee of the free vote or publishes fingerprints of lists, the cost per transaction is very low.

### 6.4 Development
Development is done with **an AI assistant** while the available credit lasts, and afterwards with **an AI coding tool**. Their prices are not included here.

### 6.5 What could not be verified
- **Xaman for developers:** its page and its documentation mention API usage limits, but they publish no prices or plans. It is advisable to review it in Xaman's developer console before the beta.
- Exact price of the domain and of the free plan for error alerts.

## 7. What the founder decides

1. How often there are rounds of new members and how long the waiting time to move the vote lasts.
2. The scope of the alpha (section 4): what to add or remove.
3. Whether the PR from `primera-version` to `main` (milestone 0) is opened now. Done: it was merged on December 13, 2026 (PR 1).

## Sources (consulted on December 13, 2026)

- Vercel, pricing: https://vercel.com/pricing
- Neon, pricing: https://neon.com/pricing
- Supabase, pricing: https://supabase.com/pricing
- Render, pricing: https://render.com/pricing
- Hetzner Cloud, Regular Performance: https://www.hetzner.com/cloud/regular-performance/
- Cloudflare R2, pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare Registrar, `.com`: https://www.cloudflare.com/application-services/products/registrar/buy-com-domains
- XRPL, reserves: https://xrpl.org/docs/concepts/accounts/reserves
- XRPL, transaction cost: https://xrpl.org/docs/concepts/transactions/transaction-cost
- Xaman, developers: https://xaman.app/developers and https://docs.xaman.dev/
