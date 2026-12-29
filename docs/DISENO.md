# voteRanking: design document

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**. A "proposal" that already competes is a **candidate**, and its "label" is the **card**.

> Version 0.7, December 13, 2026. Provisional name of the project.
>
> Convention: **[Decided]** was agreed by the founder; **[Proposal]** is suggested and still has to be confirmed; **[Open]** is yet to be decided.

## 1. Vision

voteRanking is a platform for **collective classification and ordering**: fans vote on the order of things and each vote is a public transaction on the XRP Ledger. [Decided] Its opening line is "Vote on the order of things. Open every vote on the XRP Ledger.", chosen on December 28, 2026. That day the comparison with a prediction market that used to open this document was removed: here nobody wins money for guessing right.

- **Fan communities** create rankings about what matters to them. The subject can be trivial ("which memorabilia wizard is more powerful?"): the fan provides the relevance.
- Fans **propose** candidates in the site's forum during a period, they are **curated and discussed**, and afterwards they are **voted on** on the chain (section 3 bis). [Decided on December 13, 2026; it replaces the earlier rule of "anyone proposes at any time"]
- Unlike a prediction market, **no money is paid to anyone for guessing right**. The only prize is **placing your element above another** and, for the fan, **earning their own position in another ranking** (section 6).

## 1 bis. Priorities

The project's success depends on, in this order: [Decided]

1. **Accessibility and the voting experience.** This comes first. Ideas to achieve it [Proposal]: voting in a few taps, a design thought out first for phones, a guide to create a wallet, the first free vote clearly visible and accessibility according to the WCAG guidelines (contrast, keyboard, screen readers).
2. **Decorations and rewards** (celebration, cut paper, haptic feedback): secondary, but also important.
3. **The integration of each ranking into the ecosystem** and the **publicity** around the project (section 8).

## 2. Why XRPL

It is built on the **XRP Ledger** to boost the use of its ecosystem. [Decided]

**Several chains:** the core is left ready to add other chains later, but it launches only on XRPL. [Decided on December 13, 2026; detail and risks in `MULTICADENA.md`]

- Participation is with XRPL **wallets**. We put up no barriers to entry: we want to **encourage the creation of wallets**.
- Votes are paid in **drops** of XRP (1 XRP = 1 000 000 drops).
- We start on the **Testnet** so that nobody spends real XRP while it is being built. The code **only accepts Testnet or Devnet**; there is no path to Mainnet enabled. [Decided]
- Smart contracts may come later; the first version does not need them.

**No token of its own.** [Decided on December 13, 2026] No token is created: XRP's is used. Votes are paid in XRP; if the XRPL EVM Sidechain is used some day, also with its XRP. The rewards to the fan remain non-tradable things (position in the Fan Ranking, badges), not a token.

## 3. How a vote works

1. The fan connects their wallet (first **Xaman**; later GemWallet, Crossmark or others).
2. They choose a candidate (and, when they exist, the dimension being voted on; section 5).
3. They sign an **XRPL payment** to the project's account with a **memo** that identifies the vote.
4. The **chain reader** (Python) sees the payment, validates it and recalculates the rankings.

**What is written to the chain and when** is stated by the [three rules for using the ledger](DATOS_EN_RED.md#1-bis-the-three-rules-for-using-the-ledger). [Decided on December 26, 2026]

### Format of the memo

`MemoType` = `voteRanking/v2` (in hexadecimal) and `MemoData` = JSON:

```json
{"t": "most-fascinating-planet", "c": "saturn"}
```

`t` topic, `c` candidate. **The note does not name the galaxy or the category** [Decided on December 24, 2026]: this way a topic can change category, and a category can change galaxy, without touching a vote. That is why a topic's short name is unique across the whole site, and is permanent from its first vote (migration 0035).

**Moving the free vote.** [Decided on December 13, 2026] To change the free vote to another candidate, the note asks for it explicitly: it also carries `"a": "m"`. Without that mark, a second vote is always a paid vote.

```json
{"t": "most-fascinating-planet", "c": "mars", "a": "m"}
```

**Earlier notes no longer count.** [Decided on December 24, 2026] `voteRanking/v0` and `v1` also named the community. They are still on the chain, where nobody can erase them, and the reader ignores them.

**Dimensions do not change the memo.** [Decided on December 13, 2026] Each dimension (voice, dance) is a sibling ranking of the general one, with its own name; it is voted on like any ranking. Detail and examples in `DATOS_EN_RED.md`.

### Cost and rules of the vote

- **One free vote per wallet, per ranking and per season.** [Decided] No requirement of wallet age for now, because there are still few wallets. [Decided]
- **Voting again costs quadratically** in drops, which holds back spam. [Decided] In the test code vote *n* costs `UNIDAD × (n-1)²` drops; the real formula is [Open].
- **Against multi-wallets** we put up no barriers of our own. Three things that already exist discourage them: the **XRP reserve** that XRPL locks when each account is activated, the **quadratic cost** and the fan's **earned weight** (section 6). [Decided]
  - Technical note: quadratic voting by itself rewards spreading votes over several wallets; the real counterweight is each account's reserve. It is worth measuring when there is data.
  - Update (December 19, 2026, attack review): the **brake per candidate** was approved (the price also rises with the paid votes the candidate already has, from any wallet) and the public line: pretending to be many people is forbidden (farms, bots, fake accounts), spending a lot from one's own wallet at a rising price is allowed. Penalty: a warning and then a ban with a blacklist. See DATOS_EN_RED.md and SANCIONES.md.
- **The free vote is movable.** [Decided on December 13, 2026] It is like a chip that the fan can change from one candidate to another. On moving it, the previous candidate drops exactly what that vote was worth and the new one rises the same. On XRPL a vote is never erased: moving it is a new vote that the count takes as the one in force, and the previous one stays in the history. Between one change and the next there is a **waiting time** to prevent abuse (duration [Open]).
- **Paid votes (re-votes) are fixed per season.** [Decided on December 13, 2026]
- **The official order comes only from the free votes, one per fan; the paid ones go in a table beside it.** [Decided on December 27, 2026] See DATOS_EN_RED.md, 4.2.
- **Two views of each ranking:** **today's** (votes in force) and the **all-time historical** one. [Decided on December 13, 2026]
- Who pays the network fee of the free vote: [Open].
- Length of a season: [Open].

## 3 bis. Life cycle of a ranking

[Decided on December 13, 2026] Discussion flows for free on the site and only what is worth paying for stays on the chain.

1. **Proposal:** in the forum of the conventional website (off the chain), open for a period of time.
2. **Curation and discussion:** also in the forum; duplicates are merged, spam is filtered and each proposal is discussed.
3. **Opening vote:** in due course, now on the chain, with the wallets.
4. **Consolidated ranking:** it is voted on with no end date, according to the rules. Its members go up or down in position over time, and that history is recorded.

Proposals from the AI assistant, not decided yet: [Proposal]
- **Fingerprint of the final list:** store on XRPL a hash of the final list of proposals before voting, so that nobody can say it was changed.
- **Season snapshots:** each vote already stays on the chain; in addition, store a snapshot of the ranking at the close of each season, which is easier to read and to chart.

**New members in consolidated rankings:** [Decided on December 13, 2026] yes, by **periodic proposal rounds**. The new member **enters from the bottom** of the ranking, with no inherited votes; their history starts that day and that of the others is not touched. They can rise with new votes or with free votes that fans move toward them (section 3).

Open: [Open]
- How often there are rounds of new members.
- Who curates at the start (the project's team is assumed, see section 10 bis) and the length of each phase.

## 4. Feedback on the vote: voting is celebrated

Besides the FOMO, the immediate reward is **celebrating the act of voting**: fanfares and bursts of **cut paper** flying across the screen. [Decided]

- **Two beats:** one celebration on signing and a bigger one when the vote is confirmed on the ledger. [Proposal]
- **Bigger the more the vote weighs** (more expensive re-votes, streaks). [Proposal]
- It must be possible to turn off the sound, and the system's "reduce motion" preference must be respected.

## 5. Multidimensional classification

Based on the founder's organization glossary (order, category, class, type, degree, level, ranking).

### 5.1 Where a candidate lives (taxonomy)

`Community → Category → Class → Type → Candidate (individual)`

Example: Fantasy → Characters → Wizards → Memorabilia wizards → Merlin.

### 5.2 What is voted on (dimensions)

- **A hybrid model that the community carries forward.** [Decided]
- Each ranking starts with **a few fixed minimum dimensions** proposed (for example: power, charisma, cultural impact).
- Dimensions can **mutate or evolve** and **subdivide**, increasing the nuances of each participant.
- From all the dimensions a **general ranking** is drawn.
- Each candidate shows a **radar chart** with its dimensions.
- Creating, renaming or splitting a dimension is decided **also by a vote** of the community. [Proposal]
- How the dimensions are aggregated in the general ranking (average, voted weights, etc.): [Open].

### 5.3 Vocabulary

| Term | Meaning in voteRanking |
|---|---|
| Order | Arrangement according to a rule: the result of a ranking. |
| Category, class, type | Grouping levels of the taxonomy. |
| Degree | Intensity of a candidate in a dimension. |
| Level | A step within a ranking (top 10, top 100). |
| Ranking | Ordering produced by the votes. |
| Season | Period after which the free vote is renewed. |

## 6. The fan is ranked too

What the fan earns is **their own position in a ranking of fans**. [Decided]

- It is **optional** for each fan, **money does not count** and it **never gives more weight to the vote**: a fan is still one vote. [Decided, December 21, 2026. It closes the earlier idea that the place earned would give more reach to future votes]
- The fan's dimensions: **visionary** (supported early someone who later rose), **steady** (comes back week after week) and **good juror** (their messages helped). "Good juror" replaces "influential", because measuring whom people follow would force tracking them. [Built with starting numbers: [RANKING_DE_FANS.md](RANKING_DE_FANS.md)]

## 7. Interface

**The website is voteRanking's flagship page and explorer.** [Decided on December 13, 2026] It is the most accessible way to explore voteRanking: almost all the interaction happens there and community is built there, with a search and the trends of what is most popular.

- **Browsing needs no wallet:** searching, reading and discussing do not ask to connect anything; the wallet appears only at the moment of voting. It looks after the accessibility priority (section 1 bis). [Decided]
- **Search and trends** of what is most popular. [Decided]
- **Index off the chain:** the search and the trends need a fast database, fed by the Python reader reading XRPL; anyone could check the data against the chain. [Proposal; detail in `RECURSOS_Y_STACK.md`]
- Interactive, **colorful and full of charts**.
- **Visual paradigm: "Verbena"**, a fair night with cut-paper banners, bunting and marimba. [Decided on December 15, 2026, among three directions; it replaces the Darcula-style palette of December 14] A purple night background; paper-colored text; cempasúchil gold, turquoise and pink for the first three places. All text meets AA contrast. The detail is in `IDENTIDAD.md`.
- Main screen: a **timeline** with all the participants voted on and their world ranking.
- Per ranking: bars with the current order, the evolution of votes and a radar per candidate.
- Celebration with cut paper on voting (section 4).

## 8. Community and outreach

- **A general discussion forum**, financed with the project's own resources. [Decided] It lives on the conventional website, off the chain, and that is where proposals, curation and discussion happen (section 3 bis). [Decided on December 13, 2026]
- **Non-profit social networks for outreach**, created and maintained with whatever resources are obtained. [Decided]
- **Publicity in two stages** [Decided]:
  1. At first, social networks with a free approach.
  2. Later, if it is viable, more sophisticated campaigns aimed at each ranking's community.
- **Each ranking shares itself** [Proposal]:
  - Its own link per ranking, with an image for social networks that shows the current order.
  - After voting, an image ready to publish with the position and an "I voted for X".
  - Rankings that can be embedded in other sites of the XRPL ecosystem.
- **Initiative for the voluntary and free donation of material** [Decided]:
  - **Donated official material:** for example, an image that the rights holder donates to the project for development or charity purposes, with written permission.
  - **Donated fan art:** always with credit to the author and **never presented as official**.
  - Each donation is recorded with the author's credit. [Proposal; the idea was to do it on the chain, but rule 2 for using the ledger does not allow writing names or aliases there ([DATOS_EN_RED.md](DATOS_EN_RED.md))]
  - Terms in `docs/legal/licencia-donaciones.md`.

## 9. Economy (designed little by little)

Notes, not code. The drops arrive at an account of the project and are allocated, in this order:

1. Maintaining and developing the project and paying a modest salary to the team.
2. If there is a surplus: publicity, non-profit social networks, the forum and small intellectual property licenses to show official art.
3. If there is still some left: charity or the development of new technologies.

## 10. Legal scaffolding

It must be **self-protective but at the same time permissive**. [Decided] The texts in `docs/legal/` are **drafts** for a lawyer's review:

- `terminos-de-uso.md`: voting is not betting; the prize is only the position.
- `licencia-donaciones.md`: how official material and fan art are donated.
- `contenido-y-retiro.md`: what content is allowed and how to ask for it to be taken down.
- `privacidad.md`: what data is processed (wallets and votes are public on XRPL).

**Code license:** GNU AGPL-3.0, on a **provisional basis and pending review with a lawyer**; see `docs/LICENCIA-CODIGO.md`. [Decided, provisional]

## 10 bis. Governance: progressive decentralization (noted idea)

[Idea noted on December 13, 2026, not implemented] It is recorded to be taken up again when its time comes.

- **At the start everything is centralized**, until the second- and third-order effects of the project and how the community tends to behave are understood. Each vote is a public transaction that anyone can open on the chain from day one; the count is done by the server ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1).
- **Eventually**, moderation passes to the fandom, which sees to it that topics and proposals are discussed with civility.
- **The reward model for those moderators is pending.** [Open]
- Ideas from the conversation, for when it is taken up again: the community's first power could be proposing and approving new rankings; the treasury and the project's decisions stay with the founder until it matures. Risks to review then: legal form, that a governance token counts as a security, capture by large holders, slowness, accessibility, and that XRPL does not have smart contracts like Ethereum.

## 11. Architecture

```
[Browser: Next.js + React + ECharts]
        |  connects the wallet (Xaman) and signs the payment
        v
[XRP Ledger (Testnet at the start); other chains later]
        |  payments with a memo to the project's account
        v
[Reader in Python: one adapter per chain]  -->  [PostgreSQL: chain log, network and rankings]
        |  HTTP API (FastAPI)
        v
[Browser: rankings, timeline, celebration]
```

| Piece | Technology | Folder |
|---|---|---|
| Interface | Next.js, React, TypeScript, ECharts | `frontend/` |
| Wallet | One connector per family of chains; today Xaman | `frontend/lib/wallets/` |
| Chain adapters | Python; today XRPL | `indexer/voteranking_indexer/chains/` |
| Reader and ranking | Python, xrpl-py, FastAPI, PostgreSQL | `indexer/` |
| Design and legal | Markdown | `docs/` |

Resources and technologies to grow: `RECURSOS_Y_STACK.md`. Stack of the alpha and decisions of December 13, 2026 (own forum, reader on an always-on server, PostgreSQL from the start, forum only with a wallet until it matures): `PLAN_ALPHA.md`. Database: managed PostgreSQL; voluntary data tied to the wallet with consent, email later. [Decided]

The data model (network of nodes and relations, dimensions as sibling rankings, seasons, vote in force versus historical, history of positions and season snapshots) **is already in the code** and is explained in `DATOS_EN_RED.md`. It is a starting point: the rules can be adjusted with experience and everything is recalculated from the chain. The Fan Ranking (`RANKING_DE_FANS.md`) and the Jury Room (`FORO_Y_CICLO.md`) are also in the code.

## 12. Open points

- Exact quadratic formula and its unit in drops.
- Length of the season and who pays the fee of the free vote.
- How the dimensions are aggregated in the general ranking.
- Whether dimensions are created and split by a vote.
- Moderation of proposals and of the forum: centralized at the start; when and how it passes to the fandom, and how its moderators are rewarded (section 10 bis).
- How often there are rounds of new members and how long the waiting time to move the free vote lasts (sections 3 and 3 bis).
- The fingerprint on XRPL of the final list of proposals (section 3 bis) is already in the code ([FORO_Y_CICLO.md](FORO_Y_CICLO.md)). The season snapshots are already taken in the database, with a fingerprint that anyone can recalculate; publishing that one on XRPL is still open.
- Legal review of the AGPL-3.0 license and of whether the content carries another license (for example Creative Commons).
- Jurisdiction and legal form of the project.
- When smart contracts come in.
- **Antispam between chains** before adding another chain: how to prevent one person from voting for free with wallets of several chains. See `MULTICADENA.md` §4.
- Which chain is added first after XRPL, if any is added (comparison in `COMPARACION-CADENAS.md`).
