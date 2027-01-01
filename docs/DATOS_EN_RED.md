# Data as a network: how voteRanking stores votes and topics

> Milestone 1 of [PLAN_ALPHA.md](PLAN_ALPHA.md). Written on December 13, 2026.
>
> This model is a **starting point**. The founder accepted it on those terms, to adjust it with experience. That is why it is built to change: the rules live in one place, and everything derived can be erased and computed again from the chain (section 7).

## 1. The idea on one page

The database (PostgreSQL) has three layers:

| Layer | What it stores | Can it be changed? |
|---|---|---|
| **Chain log** | Every vote payment, exactly as it was read from XRPL, and the whole copy of each of our transactions (section 1 bis) | Never. Rows are only added; the database refuses edits and deletes. If the test network is reset, the whole log moves to the archive and a new one starts (section 7). |
| **Catalog** | The network of nodes and relations, the topics, their members and their seasons | Yes, with history. Today the team loads it; later, the forum will. |
| **Derived data** | Which votes count, positions, position history and season snapshots | It is erased and computed again whenever needed. |

The chain is the source of truth for the votes. The catalog is the source of truth for **what can be voted on**. The derived data comes from applying the rules to those two things, and it always gives the same result.

## 1 bis. The three rules for using the ledger

Adopted on December 26, 2026, one by one. **Every new build that writes to XRPL or reads from it follows them**; changing them takes a new decision.

### Rule 1. When a transaction is created

> Every transaction exists because someone did something worth checking: a vote, a support payment, an entry to the draw, the final list of a round or the close of a season. The one that already exists is filled with quality, and none is ever created only to store more data.

Support and the final list were added the same day, on seeing that they already existed. The rule leaves out, for example, splitting a large drawing across several payments or writing as a routine just to look active.

### Rule 2. What is never written

> Personal data, fans' free text and Jury Room content never go on the ledger. Only what the site writes in a fixed format goes there: the topic, the candidate, the ticket, the fingerprint and the art.

What goes on the ledger cannot be erased, even if a fan asks. The fan's wallet does stay in view, because every transaction carries it.

### Rule 3. Our own copy

> The site keeps a whole copy of each of its transactions and works from it. If the copy and the network differ, the network rules. If the network is reset, the copy is archived and not erased.

Archiving is in section 7. Archiving does not change the count: after a reset it still starts from zero, as was decided on December 15, 2026.

### How they are met today

| Transaction | Who signs it | What it carries |
|---|---|---|
| Vote, `voteRanking/v2` | The fan | Topic and candidate; also, when they are switched on, as they are today, its drawing ([ARTE_DEL_VOTO.md](ARTE_DEL_VOTO.md)) and the QR to the site ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)) |
| An agent's vote, `voteRanking/league/v1` ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)). **Switched off** | The agent, with its own wallet | Topic, candidate and who chose it. It is counted apart from the fans, in the `league_*` tables |
| Support, `voteRanking/apoyo/v1` ([APOYO.md](APOYO.md)) | The fan | A thank-you drawing, the same for everyone and with nothing about who gives. If it cannot be added, an empty note (`voteRanking/apoyo/v0`) |
| Fingerprint of a round's final list, `voteRanking/lista/v2` ([FORO_Y_CICLO.md](FORO_Y_CICLO.md)) | The team | The fingerprint |
| Entry to the draw, `voteRanking/ticket/v1` and `voteRanking/draw/v1` ([SORTEO.md](SORTEO.md)). **Switched off** | The fan | The ticket, with the rules it enters under, and which draw it enters, with the site's seal |
| Record of the season close, `voteRanking/record/v1` ([SORTEO.md](SORTEO.md)). **Switched off** | The server, with the records wallet | The fingerprints of the lists and of the results, and an image that celebrates the close |

**The whole copy** (migration 0040, decided on December 26, 2026). `chain_transactions` stores the network's response as is: the transaction with all its notes, its fee and its signature, and the result the network gave it. That is enough to compute its identifier again, so anyone can check that nothing in it was changed.

- **What is copied:** every transaction that reaches the project account, or leaves it, with a note that starts with `voteRanking/`. That includes the three in the table, the votes that did not count, the old notes (`v0` and `v1`) and any new note of the project, with nothing touched. A payment without one of our notes is not copied.
- **A transaction that does not pass through that account does not get in by itself.** The record of the season close is signed by another wallet: its copy is stored separately, when the network confirms it ([SORTEO.md](SORTEO.md)). Any other transaction signed with that wallet, such as the fingerprint of the final result, has to store its own copy the same way.
- **What was read before migration 0040** is completed once: on startup, the reader reads the chain again from the beginning, copies what is missing and counts no vote twice (`cursors.whole_copy`). It only reaches as far back as the node keeps history.
- **If the network is reset**, the copy stays where it is and `reset_id` says in which reset that network was lost (section 7).
- **The site uses it:** Trove reads a vote's art from this copy, and only if it is not there does it ask the network.
- **It is not shown whole.** It carries each fan's wallet and signature, which are already public on the network. A future public read would have to respect [VOTO_OCULTO.md](VOTO_OCULTO.md).
- **How much room it takes:** a few kilobytes per transaction.

## 2. The network

- **Nodes:** anything with a name. Each node has a kind: galaxy, category, class, type, cohort, candidate, dimension or region. New kinds can be created without touching the tables.
- **Relations:** typed arrows between two nodes: "belongs to" and "is related to". New types can be created too.
- **It is a network, not a tree:** a node can hang from several parents. Prospero belongs to "wizards" and also to "classical theater".
- **A class groups only by nature** (Planets, Systems languages). What groups by era or by round, such as the veteran languages, is a **cohort**: it exists on the inside (`node_kinds.internal`) and is not shown to the fan. Decided on December 24, 2026.
- **With history:** a relation is not erased. When it ends, it gets an end date and stays stored. That way the network can be drawn as it was at any moment.
- **No loops in hierarchies:** the database rejects a cycle such as "A belongs to B, B belongs to A". Relations that are not a hierarchy ("is related to") can go both ways.
- **Identifiers do not change after their first vote:** the short name of a topic and of a candidate (its *slug*, for example `most-fascinating-planet`) is written on the chain with every vote, so from then on the database does not allow changing it. A topic's slug is unique across the whole site. Those of galaxies, classes and cohorts travel in no vote. The visible name ("Which wizard is the most powerful?") can be corrected.

The forest (field, trees, branches, leaves) is one way of using this network, not the only one.

## 3. Topics

- Each topic **hangs from a category**, and has its **list of members**: the nodes that compete in it, each with its entry date.
- **The category rule** is enforced by the team's form, by the catalog checker (`check`) and by the database (migration 0034). Which kinds of node a topic can hang from is set by a single column, `node_kinds.holds_topics`: adding another layer later means changing one row (and `postulado.TOPIC_KINDS`). The only exception is the Grand Ranking, which ranks the categories themselves and accepts only them. Decided on December 24, 2026: the rule is enforced, and it is left ready to take more layers when the platform grows.
- **Only what is in the catalog counts.** A vote for a topic or a candidate that did not go through proposal and curation is stored in the log, but does not count. This follows the cycle decided on December 13 (propose and curate in the forum, vote on the chain) and replaces the prototype's rule, where any name written in a memo became a candidate.
- **Dimensions as sibling topics.** The main topic "best driver in history" can have siblings: "fastest" (the speed dimension) and "most consistent" (the consistency dimension). Each sibling is a complete topic, with its own votes, seasons and history, and it is voted on with the same memo as always. The main topic is **not** computed from its dimensions: it is its own vote. How to mix overall positions and positions by dimension in one view is left for the explorer.
- **Stage of the topic:** proposal, curated, voting, consolidated or archived. Today it is an informative label; what really opens and closes voting are the seasons.
- **Rounds of new members:** each round is recorded, with room to store the fingerprint of the final list if it is decided to publish it on XRPL.

While the forum does not exist, the catalog is loaded from a file. The reader ships a sample one (`indexer/voteranking_indexer/catalogo_ejemplo.json`) with wizards, monsters and charioteers from public-domain myths and legends. It is only for local testing: on the server it is switched off (`VR_SEED_EXAMPLE` set to `0`).

## 4. The voting rules, with examples

All times are the chain's (when XRPL closed the payment), never the server's.

### 4.1 When a payment counts

A payment with a vote memo counts if all four hold:

1. The topic exists in the catalog and was not archived at that time.
2. A season of that topic is open at that time.
3. The candidate was already a member of the topic at that time.
4. Its wallet opened its account on the site with a signature made by hand (see "Only wallets with an account count", below).

Otherwise it is stored with the reason: unknown topic, archived topic (from the instant it was archived, `archived_at`; votes from before keep counting), no season, unknown candidate, not a member yet, withdrawn candidate (a withdrawn member leaves the season's table at the moment of withdrawal; its votes stay on the chain), insufficient payment, asked to move the vote to where it already was, asked to move it too soon, the payment failed on the network, or the wallet has not opened its account.

**Payments that failed on the network.** A payment can be recorded on the ledger with a result other than success (on XRPL, the `tec*` codes, for example for lack of funds): the network charges the fee, but the payment delivers nothing. If it carries a valid vote memo, the reader stores it in the log with its result (`tx_result`) and amount 0, and gives it the verdict *rejected* with the reason `payment_failed` ("the payment failed on the network"). It does not count, it does not use up the free vote and nothing is refunded. That way the site always gets an answer. Decided by the founder on December 15, 2026.

**Votes for the topic that groups by region.** A topic that groups its siblings by region ([REGIONES.md](REGIONES.md)) receives no votes: it adds up those of its siblings. A vote payment addressed to it stays in the log with the verdict *rejected* and the reason `grouping_topic`. It does not count or use up the free vote, and the site tells the fan that voting happens in each region's topic. Accepted by the founder on December 16, 2026.

**A group that counts as one person.** If the team decided that a group of wallets acted as one single person and the group stopped ([CLEAN_COUNT.md](CLEAN_COUNT.md)), it is left with one vote per topic for all of them: the first one, from any of them, that started to count. The others, paid ones too, are left with the reason `group_one_vote`. Rebuilding gives the same result. If it was a mistake, they come back. Decided by the founder on December 27, 2026.

**Only wallets with an account count** (decided on December 26, 2026; migration 0060). Opening the account asks for one signature by hand per wallet, and that makes a farm more expensive. For someone who votes from the site nothing changes: their first vote already opens it with the same signature ([CUENTA.md](CUENTA.md), section 2).

- **The vote of a wallet with no account waits.** It is stored in the log with the reason `no_account`. It adds nothing, does not use up the free vote and does not make anyone's Boosts more expensive.
- **If it opens the account before the season ends, it counts from that moment**, without voting again. It is judged as if it had just arrived: its place in ties, the price and the cap are those of that moment. That way nothing already counted changes. Paying for a hundred Boosts at the first price and opening the accounts afterwards does not work either.
- **If the season has already ended, it never counts.** Closed results do not move.
- **The wait to move the vote** runs from signature to signature, also if both payments waited.
- **Deleting the account does not remove what already counted.** What that wallet signs afterwards waits, until it opens the account again. This is what this build proposes; it is still to be confirmed.
- **These do not open an account:** practice mode, which signs nothing, and the team naming as moderator someone who has never signed in.
- **From when each payment counts** is kept in `vote_admissions`. It is stored per payment so that `rebuild` and `resync` always give the same result. Everything read before the migration was admitted with its own time.

> **Example.** On Monday, Beto pays for a vote for Merlin straight from his wallet, without having signed in to the site: it waits. On Wednesday he connects that wallet. His vote counts from Wednesday, and in a tie it goes behind those that already counted on Tuesday.

**The paid vote of an account aged 13 to 17 does not count** (decided on December 26, 2026, migration 0061). The site does not let it pay; this is for payments that arrive straight through XRPL. Its free vote counts all the same. The paid vote of an account that has not answered its age waits until it answers. In public both cases are given the same reason, `boost_unavailable`, which does not mention age: [CUENTA.md](CUENTA.md), section 6.

**With Clean Count on, whether a vote counted is read only by its owner**, with their session. `/votes/{chain}/{tx}` answers nothing more than that the payment was already read ([CLEAN_COUNT.md](CLEAN_COUNT.md), section 2).

**The money of a paid vote that does not count stays in the project account** (decided on December 26, 2026), whatever the reason. The site gives the notice on the vote sheet, before signing. Whoever pays straight on XRPL does not see that notice. **It will be decided again before real money is used:** today it is test XRP. Refunding it would require someone to sign each refund, or the server to hold a key with access to the money.

#### How to redo the count from outside

**It is only possible with Clean Count off.** With it on, the verdict of each vote belongs to its owner and the whole count can no longer be redone from outside. This was chosen on December 28, 2026, so as not to point at anyone.

The network does not say which wallets have an account, so **reading the chain is no longer enough**: the site's verdict is needed too. The steps:

1. Read from XRPL the payments to the project account that carry a vote note.
2. Ask about each one at `/votes/{chain}/{tx}`. It says whether it counts, why not and from when (`counts_from`), with no session or permission. With the hidden vote it does not say the wallet.
3. Put them in `counts_from` order and apply the rules of this section.
4. For the official order, count only those the verdict calls `kind: "free"`. The `paid` ones are the Boosts and are added up apart (4.2).

What it guarantees and what it does not:

- **The site cannot make up a vote:** each one that counts is a signed payment that anyone can find on the network.
- **It could leave one out** by saying its wallet has no account, and from the network that cannot be disproved. It stays in view: that it does not count is public, and the wallet's owner reads why. With Clean Count on only the owner sees it, and they can complain.

`test_anyone_can_redo_the_count_from_the_chain_and_the_verdicts` walks that path.

### 4.2 The free vote and the paid ones

- A wallet's **first vote** in a season of a topic is its **free vote**.
- The following ones are **paid**. Vote number *n* costs `unit × (n-1)²`: with unit 1000, the second costs 1000 drops, the third 4000, the fourth 9000. If the payment falls short, it does not count.
- **Brake per candidate** (approved on December 19, 2026, migration 0016): in addition, the next paid vote for a candidate costs `unit × (1 + P/k)²`, where *P* is the number of paid votes that candidate has already gathered in the season, whichever wallet they come from, and *k* is the season's scale (50 by default, `VR_PRICE_SCALE`; it started at 10 and it was left at 50 on December 24, 2026, to be reviewed if abuse shows). **The more expensive** of the two prices is charged. With k = 50: P = 0 costs 1 unit, 10 costs 1.44, 50 costs 4, 100 costs 9 and 200 costs 25; a hundred paid votes for one candidate from a hundred wallets cost about 430 units (with k = 10 it was about 4,400, and with no brake, 100). The season that was already open went from 10 to 50 with migration 0032, as a one-time exception to the rule that an open season does not change. If two fans pay the same price at the same time, the season's grace margin (2 votes by default, `VR_PRICE_GRACE`) lets the second one count. The site asks `/topics/…/wallet/…` for each candidate's price (`next_cost_by_candidate`).
- **The official order comes only from the free votes, one per fan** (decided on December 27, 2026, migration 0120). Paid votes are accepted, charged and counted apart: they move no places, ties or champions, nor the list of topics, the trends, the home page or the duel of the week. In the API, `votes` is the official number and `paid_votes` is the number of Boosts; they are never added together. With few fans, a handful of payments used to buy first place.
- Paid votes **stay** with their candidate for the whole season.
- There is a **cap of 10 paid votes** per wallet in each season of a topic (`VR_MAX_PAID_VOTES`). The free vote is separate. A payment beyond the cap does not count, even if it overpays. This proposal, the "middle" one, was chosen on December 13, 2026: the price rises with each vote and money weighs within a limit.

> **Example.** Ana votes for Merlin: free. She votes for Merlin again paying 500 drops: it falls short and does not count. She pays 1000: it counts. Merlin has 1 vote from Ana, which is the one that gives his place, and 1 Boost apart. Ana's next Boost would cost 4000.

### 4.3 Moving the free vote

- It has to be **asked for in the memo** (with `"a": "m"`). A second vote without that mark is always a paid vote, even if it is for another candidate. That way nobody moves their vote by accident.
- The moved vote **is worth the same**: the previous candidate goes down exactly what the new one goes up.
- The previous vote **is not erased**: it stops being in force and stays in the history, with a reference to the vote that replaced it.
- Between one change and the next there is a **wait**, which runs from the last time the vote was placed. Today it is **7 days, provisional** (`VR_MOVE_COOLDOWN_SECONDS`, see 4.8); it will be adjusted with experience. Each topic can have its own.
- Moving the free vote does not affect the paid ones or make the next one cheaper.
- The database itself guarantees that a wallet has **only one free vote in force** per season, even if the code failed.

> **Example.** Monday 10:00: Ana gives her free vote to Merlin (Merlin 2, Faust 1). Monday 10:30: she asks to move it to Faust; the wait has not passed, it does not count and nothing changes. Tuesday 10:05: she asks again; this time it works: Merlin 1, Faust 2. The history keeps both moments.

**Effects to keep in mind** (to adjust with experience):

- A payment that asks to move and is rejected does **not** turn into a paid vote: it simply does not count. The fan spent the network fee, nothing more.
- If someone sends two votes without the mark for different candidates believing it "changes" their vote, the second one is a paid vote and, with the minimum payment, it will not count. The interface must make very clear which button moves and which one adds.
- Many fans can move their free vote at the same time toward one candidate (a "wave"). The wait limits how often, not how many.

### 4.4 Seasons: today versus all time

- Each topic has its seasons, which cannot overlap. A season can stay **open, with no end date**. The sample catalog follows the provisional paradigm (4.8): quarterly seasons from December 1, 2026.
- In each new season **the free vote is renewed and the cost starts over**.
- Each season **stores its rules** (price unit, wait and cap on paid votes) when it starts, and they do not change afterwards (4.9).
- Outside a season nobody can vote.
- **Today's ranking:** the free votes in force in the current season.
- **All-time ranking:** the sum of the free votes left in force in each season. One that was moved counts only once, where it ended up.

> **Example.** Season 1: Merlin 2, Faust 2. Season 2 (under way): Faust 2, Circe 1. Today: Faust 2, Circe 1, Merlin 0. All time: Faust 4, Merlin 2, Circe 1.

### 4.5 Ties and new members

- A tie is won by **whoever joined the topic first**; if they joined together, by whoever got their first free vote of the season earlier. A Boost puts nobody ahead.
- A **new member comes in from the bottom**: with no votes, and by the tie rule it goes behind everyone who was already there with zero. Its history starts the day it joins; a vote for it from before that date does not count.

### 4.6 Position history

Every time a member changes position or votes (free ones: a Boost leaves no row) a row is stored: when, which position it ended up in, with how many votes and which vote caused it. The start of each season, the entry of each new member and the exit of each withdrawn member are recorded too, at their own time and with no vote causing them. The exit is recorded as soon as the reader passes that time, even if no votes arrive: those below move up at that instant and the withdrawn member leaves the stored positions (its history stays). With that, how each one rises and falls over time can be drawn.

### 4.7 Season snapshots

When a season ends and the reader has already read the chain past that moment, its **snapshot** is stored: the final result, with a **fingerprint** (SHA-256). Anyone can compute it again with the final table, which is public, from this text:

```
voteRanking/foto/v3|mas-poderoso|1|2026-06-01T00:00:00+00:00|2026-07-01T00:00:00+00:00
1|faust|2|0
2|merlin|1|1
3|circe|0|0
```

The first line identifies the season; each following line is `position|candidate|votes|paid`, with the free votes that give the place and the Boosts apart. Version 2 added them together; no season had closed with it. If a vote of that season is read late, the snapshot is redone. Publishing the fingerprint on XRPL is still open.

### 4.8 Initial paradigm, provisional

An initial paradigm was asked for, to be adjusted with experience. These values live in one place, `indexer/voteranking_indexer/paradigma.py`, and the API publishes them at `/config` (`paradigm`) so the site can show them as provisional.

| Setting | Provisional value | Where it is changed |
|---|---|---|
| Length of a season | 3 months (season 1: from December 1, 2026 to February 28, 2027) | `SEASON_MONTHS`, or each topic's `season_plan` in the catalog |
| Wait to move the free vote | 7 days | `VR_MOVE_COOLDOWN_SECONDS` (604800) |
| Rounds of new members | one at the start of each season, with 2 weeks to propose | `NEW_MEMBER_ROUND_DAYS`; rounds are run in the forum milestone |
| Cost formula | chosen (the "middle" proposal): `unit × (n-1)²`, with a cap of 10 paid votes per wallet, topic and season. The unit is still provisional: 1000 drops. Since December 19, 2026, the more expensive of that and the brake per candidate `unit × (1 + P/k)²`; k = 50, chosen on December 24, 2026 (before, 10), to be reviewed if abuse shows | `cost.py`, `VR_COST_UNIT_DROPS`, `VR_MAX_PAID_VOTES`, `VR_PRICE_SCALE`, `VR_PRICE_GRACE` |

The environment variables in this table (`VR_MOVE_COOLDOWN_SECONDS`, `VR_COST_UNIT_DROPS`, `VR_MAX_PAID_VOTES`) only decide the rules of seasons that **open** after they change; those already open keep theirs (4.9).

In the catalog, a topic can ask for `"season_plan": {"first_starts_at": "2026-12-01T00:00:00Z"}` and the reader creates the quarterly seasons one after another (4 by default; `count` changes it). An open season that already exists gets its end date without being duplicated. Seasons always start on day 1 at midnight UTC.

### 4.9 Rules fixed per season

Decided by the founder on December 15, 2026: the rules with numbers (price unit, wait to move the free vote and cap on paid votes) stay **fixed in each season**.

- A season stores its rules **when it starts**: on the reader's startup, if it has already started, or with the first vote that falls in it. It takes the topic's own, if the catalog gives it `cost_unit` or `move_cooldown_seconds`, and otherwise those of the environment variables at that moment. The cap on paid votes always comes from the environment.
- Once stored they **are not changed**: the database does not allow it. Each vote is judged with the rules of its season.
- Changing an environment variable, or a topic's own rules in the catalog, only affects seasons that open afterwards. `rebuild` does not erase the stored rules, so it **does not change the verdicts or the positions** of a season already open or closed.
- The seasons that already existed when this change arrived (migration `0010`) took the environment's rules on the reader's first startup; those that had not started yet take them when they open.

> **Example.** Season 1 opened with unit 1000 and a cap of 2 paid votes; Ana's third paid vote did not count. Later the cap is raised to 10 and the unit to 5000, and everything is rebuilt. Ana's vote still does not count and the snapshot of season 1 gives the same fingerprint. Season 3, which opens after the change, charges 5000 for the second vote.

## 5. What the API offers

In addition to what was already there (`/health`, `/config`, `/topics`, `/timeline`):

| Address | What it gives |
|---|---|
| `/topics/{topic}` | Today's positions: `votes` gives the place and `paid_votes` are the Boosts, apart. With `?view=alltime`, the all-time ranking. With `?season=1`, a past season. |
| `/topics/{topic}/info` | The topic's data: stage, sibling dimensions, seasons and the fingerprints of their snapshots. Each season brings `rules`, the rules it stored when it opened (empty if it has not opened yet); the rules at the top are those of the current season. |
| `/topics/{topic}/history` | Position history of a season. |
| `/topics/{topic}/wallet/{wallet}` | How many votes that wallet has, how many paid ones out of its cap, how much the next one costs, where each vote in force is, where its free vote is and from when it can move it. |
| `/votes/{chain}/{tx}` | The verdict of a vote payment: whether it counted, of which kind it was, where it was moved from and how its candidate stood (`candidate_votes`, and `candidate_boosts` apart); or why it did not count. `waiting` says whether it can still count when its wallet opens the account, and `counts_from`, from when it counts (4.1). `found: false` while the reader has not read it, with `read_until`: up to which ledger it has read. The site uses it to confirm the vote just signed. With Clean Count on it only says the payment was already read, and the verdict is at `/jury-room/account/payments/{tx}`, for its owner. |
| `/past-votes` | The final results of all closed seasons and archived topics. It accepts `?period=2026-12-01` (the day it started), `galaxy`, `topic`, `limit` and `offset`. See [HISTORICO.md](HISTORICO.md). |
| `/network` | The whole network: nodes, topics and relations in force. |
| `/topics/{topic}/radar` | The topic and its sibling dimensions side by side: what share of each axis's votes each candidate has. It accepts `?view=alltime`. |
| `/everyone` | Every candidate of the main topics with their votes in force, for the ribbon of everyone ([CINTA_DE_TODOS.md](CINTA_DE_TODOS.md)). |
| `/search?q=` | Search for topics, candidates and nodes. It ignores accents and capital letters; what starts with the typed text comes first. With `&ids=node:12,ranking:3` it adds the card of what the site already found in another language or with a typo ([BUSQUEDA.md](BUSQUEDA.md)). |
| `/trends?days=7` | The home page trends, ordered by their score (recent free votes and fans, which cool down; a change of leader; new topics), with their podium and who rose the most in those days. See [PORTADA.md](PORTADA.md). |
| `/home` | The home page: the Grand Ranking, each category with its most voted topic and its leader, and the pulse of the latest votes. A category that is saying goodbye brings `leaves_at`; those that left recently come in `departed`. |

The site's explorer (home page, search, topic pages and [The Galaxy](GALAXIA.md)) uses all of this. While no reader is running, the site shows demo data and says so.

## 6. Letting the database sleep

The database goes to sleep after a few minutes without use, and the hours it spends awake are limited. A reader that touched it every 5 seconds would keep it awake all month and use them up.

That is why:

- The read progress lives in memory and is saved only when votes arrive or, if none arrive, once an hour (`VR_CURSOR_SAVE_SECONDS`).
- `/health`, which the server checks every few seconds, does not touch the database.
- The database wakes up with each vote, with each thing someone writes, with each signed-in visit and once an hour. Visits without an account read from memory (below). A daily check reads the hours and the data sent out this month, and warns when either goes past half its limit or is on its way to run out (`herramientas/neon/cuota.py`).

**What changed on December 30, 2026.** Since December 27 the database had not slept: about once a minute someone opened a view of The Galaxy without an account, day and night, most likely robots following its links (about 2,270 addresses in the six languages). Each of those visits also read far more than it needed. Three fixes, and none changes what a fan sees:

- **One question, one read.** The site asks again for what has expired, with a mark of its own in the address (`vuelta`, `frontend/lib/alDia.ts`). The reader took it for a different question and went back to the database. It now ignores that mark, and if the same question arrives twice at once, the second waits for the first (`cache.py`).
- **What only changes when someone writes is kept until someone writes.** The translated catalog, about 100 KB for each language, was read again every minute. It and the map (`/network`) now stay in memory until a write discards them, with one hour as the limit in case someone edits the database by hand. Votes still show right away.
- **Robots are asked to skip the repeated views** of the map, the search and the archive ([AGENTES.md](AGENTES.md), section 2).

### What is public is answered from memory

Decided on January 1, 2027. The traffic was solved, but the hours were not: visits to public pages still woke the database every few minutes, and it spent about 80% of that day awake. At that pace the month's free hours would run out around the 21st.

Now whatever anyone can read without signing in stays in the reader's memory, and the database sleeps until there is something new (`indexer/voteranking_indexer/public_memory.py`).

| What happens | When it shows |
|---|---|
| A vote is counted | In the next read. Everything kept is discarded as soon as the vote is saved |
| Someone writes: a comment, a topic, a translation, a moderation decision, a change to their public page | In the next read, for the same reason |
| A date of the catalog arrives: a season starts or ends, a candidate joins or leaves, a round or a duel opens or closes | On time. The reader asks the database for the next date and keeps nothing beyond it |
| Only the clock moves, as in the trends, which lose strength by the hour | Up to an hour late |
| Someone edits the database by hand, or loads a catalog from another computer | Up to an hour late, or right away by restarting the reader |

How it works:

- **What is kept is what came out of the database, not translated.** The six languages of a page cost a single read.
- **Reading ahead.** When things have been quiet for a minute and a half after a change, and once an hour when the progress is saved, the reader reads again what the pages ask for, while the database is still awake. Without this, the first visit to each page would wake it again. It is about 320 small reads, some 700 KB.
- **Nothing that belongs to a person is kept.** A read that carries a session goes to the database, and so does the verdict of a payment.
- **The home page** is read every minute while the Grand Ranking has votes from the last ten minutes, because it counts them for the party.
- **A restart empties it.** Nothing is lost: it is a copy. The pages read from the database, as before, and for the first three minutes nothing is kept more than one minute, because while a new version is being published the previous one may still be receiving comments. After that it fills up by itself.
- **It only works where the reader of the chain and the API are the same process** (`serve`). In another process nobody would say that a vote arrived, so there it stays off.
- **To switch it off:** `VR_MEMORIA_SEGUNDOS=0`. The number is how late what depends on the clock may be; it is an hour.

**What still wakes it:** a search nobody had made in the last day, and a page nobody had opened, such as a conversation or a past season, the first time. After that they are also read ahead. What is switched off today (the AI panel, the league of agents, the draw and Clean Count) is not kept: switching one on means looking at this again.

**A new public read** goes through `public(...)` in `api.py`, and a new page's questions are added to `front_reads` there. A write that changes something public must not be in `QUIET_WRITES`. `tests/test_memoria_de_lo_publico.py` watches over this.

## 7. Rebuilding everything

From the `indexer/` folder, with `DATABASE_URL` set:

| Command | What it is for |
|---|---|
| `python -m voteranking_indexer rebuild` | Erases the derived data and computes it again by going over the log. Use it after changing the code of a rule or correcting the catalog with past dates. Each season's rules with numbers are not erased: changing them in the environment does not re-judge seasons already open (4.9). |
| `python -m voteranking_indexer resync` | Archives the votes read and forgets the log, so the reader reads the Testnet again from the beginning. The catalog is not touched and the results of closed seasons are stored apart. After a Testnet reset it no longer needs to be run by hand (see below). |
| `python -m voteranking_indexer seed [file.json]` | Loads a catalog (with no file, the sample one) and recomputes. It can be repeated without duplicating anything. |

The tests check that reading vote by vote and rebuilding in one go give exactly the same result, also with votes that waited for an account: they are gone over in the order in which they started to count.

**When the Testnet is reset, the reader resynchronizes by itself.** XRPL's Testnet (and Devnet) are wiped from time to time and their ledgers start again from low numbers. The stored cursor is then ahead of the network and the node rejects every read. Before, the reader stayed stuck until someone ran `resync`. Now, on every read error, it asks the node for its latest validated ledger; if that is lower than the cursor on 3 passes in a row (`RESTART_CHECKS` in `ingest.py`, about 15 seconds with `VR_POLL_SECONDS=5`; someone waiting for a vote does not hurry those passes), it does the same as `resync` (it stores apart the results of closed seasons, [HISTORICO.md](HISTORICO.md), and every vote read; then it forgets the log, the derived data and the cursors; the catalog is not touched), writes it in the log with both numbers, and on the next pass reads the new network from the beginning. An error while the network is up to date, or a node that does not answer, never erases anything. A node that is up to 5 ledgers behind what was already read (`NODE_LAG_BLOCKS`) does not count either: the public address spreads requests across several nodes, and one of them falls a few seconds behind. Decided by the founder on December 15, 2026.

What this does not notice: if the reader was off for so long that the new network has already passed the old cursor's number, the numbers do not give the reset away. In that case `resync` still has to be run by hand.

**The vote archive** (migration 0038, rule 3 of section 1 bis). Right before forgetting the log, and in the same database transaction, `engine.archive_votes` copies to `archived_votes` every payment read, from the open season and from the closed ones, whether it counted or not: what the chain said and the verdict it had that day. If the copy fails, nothing is forgotten and the reader tries again.

- `chain_resets` records each time the chain was forgotten: when, up to which ledger had been read, where the already reset network was and how many payments there were. After a `resync` by hand, the two numbers are empty.
- **It is not counted or shown.** No position, price, mission or page reads the archive. It stores the wallet of each vote, the same as the log, so a future public read would have to respect [VOTO_OCULTO.md](VOTO_OCULTO.md).
- **It is not erased or edited:** the database rejects it. Only the verdict is brought up to date when a `resync` by hand forgets and reads the same network again; each payment is there only once.
- **It does not take double the room:** the votes move from the log to the archive. The daily backup includes it, and it has to: unlike the log, the archive can no longer be rebuilt from the chain.

To see what was archived in each reset:

```sql
SELECT r.reset_at, r.read_to, r.network_block, r.votes AS pagos, count(a.tx_hash) FILTER (WHERE a.accepted) AS contaban
FROM chain_resets r LEFT JOIN archived_votes a ON a.reset_id = r.id GROUP BY r.id ORDER BY r.id;
```

**Where to change the rules:** `indexer/voteranking_indexer/engine.py` (which vote counts and how) and `cost.py` (the cost formula). The tables live in `indexer/voteranking_indexer/migrations/`, in plain SQL; the reader creates and updates them by itself on startup.

## 8. What is still open

The founder's, not decided yet (the code uses provisional values that are easy to change):

- The exact cost formula and its unit. Today: `1000 × (n-1)²` drops.
- Adjusting with experience the provisional paradigm of 4.8: 3-month seasons, a 7-day wait to move the free vote and one round of new members at the start of each season.

Technical, for later:

- The count is per wallet within its chain. Preventing one person from voting for free with wallets on several chains is still open ([MULTICADENA.md](MULTICADENA.md)).
- If votes arrive from several chains with crossed times, the correct order is recovered with `rebuild`.
- The vote weight field exists (today every vote is worth 1) for when the fan's earned weight is defined.
- Publishing on XRPL the fingerprint of the snapshots and of the final list of proposals.
