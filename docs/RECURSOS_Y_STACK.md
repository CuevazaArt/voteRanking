# voteRanking: resources and technologies to grow

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**. A "proposal" that already competes is a **candidate**, and its "label" is the **card**.

> **Historical document.** It is the proposal of December 13, 2026, from before the alpha was built, and it is kept as it was. What was decided and built is in [PLAN_ALPHA.md](PLAN_ALPHA.md) and in the [README](../README.md): PostgreSQL from the start (SQLite was removed in milestone 1), with the site on Vercel, the reader on Render and the database on Neon.
>
> **Proposal**, December 13, 2026. None of this is decided or changed in the code. The final choice of the stack is a big architecture decision and the founder makes it.
>
> The founder's request: a sum of resources and technologies that is sufficient, elastic and, above all, scales in a natural and simple way. Prices reviewed on December 13, 2026 on the official pages cited at the end; they change often, so it is advisable to review them again before contracting.

## 1. Principles

1. **Few pieces at the start.** One site, one chain reader and one database. Each new piece is added only when a measurement calls for it (slowness, cost, load), not before.
2. **Grow without redoing.** Each piece is chosen so that scaling means changing plan or size, not technology.
3. **The chain is the truth of the votes.** Each vote is a public transaction on XRPL. The forum, the accounts and the count live on the server: only the votes of wallets with an account on the site and without a sanction count, and the site publishes the result of each payment ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1).
4. **Respect what already exists:** Next.js, React, TypeScript and ECharts in `frontend/`; Python with xrpl-py and FastAPI in `indexer/`. Only SQLite changes, for a database that can handle several users at once, when it is needed. (Done: PostgreSQL since milestone 1.)
5. **Accessibility first** (`DISENO.md` §1 bis): browsing without a wallet, fast pages on phones.

## 2. Map of pieces

```
[Browser]
   |  pages, search, trends, forum (no wallet)
   v
[Flagship site: Next.js]  ---- vote signature ----> [Xaman wallet] --> [XRP Ledger]
   |  reads and writes (forum, accounts, moderation)                     |
   v                                                                     |
[PostgreSQL: forum, vote index, search, trends]  <-- writes -- [Python reader (xrpl-py)]
   |                                                                     + FastAPI API
   +-- images (donated art, cards for social networks) --> [Object storage + CDN]
```

## 3. Piece by piece

| Piece | Recommendation | How it grows without being redone | Brief alternatives |
|---|---|---|---|
| **Flagship site** (pages, explorer, forum) | Next.js on **Vercel** | More traffic = a bigger plan; the ranking pages are cached in the CDN | Cloudflare Pages / Workers; Netlify; the same server as the reader |
| **Chain reader** | Today's, Python + xrpl-py, on a small **always-on server** | One process per chain; if it grows, the reader is separated from the API | Render (worker), Hetzner, Fly.io, Railway |
| **Read API** | The current FastAPI, next to the reader at the start | Several copies behind a load balancer; the database is shared | Reading the database directly from Next.js |
| **Database** | **Managed PostgreSQL** (Neon or Supabase) instead of SQLite when there is a forum | Increase the size; then read-only replicas for the explorer | Staying with SQLite in the prototype; own Postgres on a server |
| **Forum** (proposal, curation, discussion) | **Own and simple**, in Next.js + Postgres | Tables of threads, messages and reports; they are indexed with the search | Self-hosted **Discourse** (open source) with its own sign-in |
| **Search** | **PostgreSQL** text search (with trigrams for typos) | Past hundreds of thousands of elements: Meilisearch or Typesense | Algolia (paid) |
| **Trends** | A table of aggregates per hour and day calculated by a periodic task | Cache in Redis (Upstash) when they are read a great deal | Postgres materialized views |
| **Accounts** | Browsing without an account. To vote: a wallet. To write in the forum: **sign-in with the wallet** (Xaman signature) | Other methods are added without changing the model | Email or social networks to write in the forum without a wallet [Open] |
| **Images** (donated art, cards for social networks) | **Cloudflare R2** + CDN | Paid per GB; data egress costs nothing | Supabase Storage, Vercel Blob |
| **Background tasks** | A table of jobs in Postgres (trends, season snapshots, hash of proposals) | A managed queue only if there are many jobs | Upstash QStash, Redis |
| **XRPL node** | Public Testnet servers | On Mainnet: a node provider or a node of our own when the volume calls for it | — |
| **Observability** | Hosting logs + error alerts (Sentry or another) + a check of `/health` | Metrics and dashboards when there is a team | Grafana, Better Stack |
| **Protection** | Rate limits per IP and per wallet; CDN in front | Firewall rules of the CDN; anti-bot verification in the forum | Cloudflare in front of everything |

## 4. Moderation

At the start it is **centralized** (`DISENO.md` §10 bis). The minimum for the forum:

- A **report** button and a **moderation queue** for the team.
- **Roles** stored in the database (fan, moderator, admin), so that later they can be given to members of the fandom without redoing anything.
- **A log of every moderation action** (what was hidden, who and why). It serves trust today and handing moderation over to the fandom tomorrow.
- A brake on spam: a limit of messages per account and per period, a word list, and writing requires signing in with a wallet.
- The reward model for fandom moderators is pending. [Open]

## 5. Approximate costs by stage

Estimates in dollars per month, without taxes. Stages 2 and 3 depend a lot on real traffic; they are orders of magnitude, not budgets.

| Piece | 1. Prototype (Testnet, few users) | 2. Growth (thousands of users) | 3. Large scale (hundreds of thousands or more) |
|---|---|---|---|
| Site (Vercel) | $0 (Hobby) | $20 (Pro, includes $20 of usage) + extra usage | Hundreds; or Enterprise |
| Reader + API | $0 to $7 (Render) or €5.49 (Hetzner CPX02) | $7 to $25 (Render) or €9.99 to €16.99 (Hetzner) | Several machines; hundreds |
| Database | $0 (Neon Free or Supabase Free) | $25 (Supabase Pro) or Neon by usage | Hundreds to thousands, with replicas |
| Images (R2) | $0 (10 GB free) | Cents to a few dollars | Tens |
| Cache (Upstash) | Not needed | $0 to a few dollars | Tens |
| Dedicated search engine | Not needed | Not needed | Tens to hundreds |
| **Approximate total** | **$0 to $10** | **$50 to $150** | **$500 to several thousand** |

Notes:
- **Vercel Hobby** pauses the account if its limits are exceeded and does not allow buying more usage; Vercel presents Pro as the plan for businesses. Before receiving real money it is advisable to move to Pro and review its terms.
- **Supabase Free** pauses projects after a week without activity; **Neon Free** does not mention a pause for inactivity on its pricing page, but it limits to 1 GB per project.
- **Render** has a free plan for services; a reader that must always be reading fits better in a paid plan or on a small server of our own.
- The **XRPL reserve** (1 XRP per account plus 0.2 XRP per object) is paid by each fan when activating their wallet, not by the project.

## 6. How each piece grows

1. **Prototype:** what there was on December 13, 2026. SQLite was enough while only the reader wrote; it was removed in milestone 1.
2. **When the forum arrives:** move to managed PostgreSQL, because site and reader write at the same time. The current schema of `store.py` moves over almost unchanged.
3. **More reads:** cache in the CDN for ranking pages and trends; a read replica of the database.
4. **More search:** add Meilisearch or Typesense fed from Postgres.
5. **More votes:** separate reader and API; one reader per chain; an XRPL node of our own or from a provider.
6. **More community:** moderation roles to the fandom, with the action log that already exists.

## 7. Recommendation and what you decide

Recommendation: **Next.js on Vercel + Python reader on a small always-on server + managed PostgreSQL + R2 for images**, with an own forum on the same database. They are four pieces, all with a free or very cheap plan to start, and each one grows by changing plan.

Update of December 13, 2026: the founder decided on an own forum, the reader on Render, writing in the forum only with a wallet until maturity is reached, and PostgreSQL from the start. The founder also chose Neon: in the alpha the voluntary data is tied to the wallet with consent and accounts with email come later. Detail in `PLAN_ALPHA.md` §3.

Decisions that were put to the founder:
- Neon or Supabase (Supabase brings accounts and storage; Neon is only a database and is not paused for inactivity).
- Own forum or self-hosted Discourse.
- Render or a server of our own (Hetzner or another) for the reader.
- Whether writing in the forum is possible without a wallet (email or social networks) or only with a wallet.
- When to move from SQLite to PostgreSQL. (Settled: from the start, [PLAN_ALPHA.md](PLAN_ALPHA.md).)

## Sources (consulted on December 13, 2026)

- Vercel, pricing and Hobby plan: https://vercel.com/pricing and https://vercel.com/docs/plans/hobby
- Neon, pricing: https://neon.com/pricing
- Supabase, pricing: https://supabase.com/pricing
- Cloudflare R2, pricing: https://developers.cloudflare.com/r2/pricing/ (the standard storage price goes up from $0.015 to $0.0185 per GB-month for new subscriptions from January 1, 2027)
- Render, pricing: https://render.com/pricing
- Hetzner Cloud, Regular Performance: https://www.hetzner.com/cloud/regular-performance/ (prices in euros, without VAT, location HEL1)
- Upstash Redis, pricing: https://upstash.com/pricing/redis
- Discourse, pricing: https://www.discourse.org/pricing
- XRPL, reserves: https://xrpl.org/docs/concepts/accounts/reserves
