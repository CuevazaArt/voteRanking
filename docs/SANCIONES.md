# Sanctions: pretending to be many people, and the reach ladder

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Decided by the founder on December 19, 2026, in the review of attacks and weaknesses. Both measures were approved, subject to adjustment in later reviews, because the project is still in alpha. Everything here is a starting point: the numbers get adjusted with experience.

**These rules can change at any time.** The published version is the one in force. A change counts from the day it is published and does not punish what someone did before ([AGENTES.md](AGENTES.md), section 9). Version of December 28, 2026.

## 1. The public line

- **Allowed:** spending a lot from your own wallet. The price rises with each paid vote (a brake per wallet and a brake per candidate, see `DATOS_EN_RED.md`).
- **Forbidden:** pretending to be many people. Wallet farms, bots, fake accounts and votes spread across wallets controlled by the same person or group. Also attacks on the platform and exploiting flaws.

The terms of use (section 4) say so in the site's six languages.

**Each wallet opens its account with a signature made by hand** before its vote counts (December 26, 2026, [DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1). That does not prove there is a different person behind each one: it makes a farm slower and more expensive, and it does not replace what follows.

## 2. The penalty for pretending to be many people (`sanciones.py`, migration 0017)

> **New rule of December 27, 2026, switched off until `VR_CLEAN_COUNT` is turned on** ([CLEAN_COUNT.md](CLEAN_COUNT.md)). The warning becomes **a single private invitation to stop, good until the season closes**, which says how to carry on properly and how to explain a mistake. If the group stops, nothing is published and it keeps **one vote per topic among all its wallets**. If it does it again before the close: a ban, the log entry and its public page, with no addresses. The wallet's public mark and the reason `sanctioned_wallet` are no longer shown in public: only the team and the wallet's owner read them. Points 2 and 3 below describe what applies while it stays off.

1. **Detection (a signal, not proof).** The team opens *Moderation → Wallet farms*. The button "Read funding accounts from the chain" asks XRPL which account activated each wallet that voted (or that used the one-tap report, `REPORTE_RAPIDO.md`). This is public: on XRPL every account is born from a payment by another one. Wallets with the same funding account form a group. From how many wallets a group is shown is set on the server (`VR_GRUPO_MINIMO`, on Render), not in this guide, so nobody can stay just under it. Decided by the founder on December 27, 2026.
   - The Testnet faucet and the exchanges fund thousands of real fans. Their addresses go in `VR_FONDEADORES_COMUNES` (Render, separated by commas): they form no group and cannot go on the blacklist. **Before the alpha opens, the Testnet faucet's address has to be put there**; otherwise every test wallet shows up as one single group.
   - A Testnet node keeps little history: if it no longer has the transaction that created the account, the origin stays empty and that wallet forms no group.
2. **Warning (only one).** A moderator warns the group, with a reason. Each wallet sees it when it enters the forum, with the rule it broke. Its votes keep counting. **In public nobody is told who was warned**, because nothing is proven yet: the public log (`GET /jury-room/moderation/log`) says how many wallets there were, with no addresses, no funding account, no reason and no case name. Removing a warning reads the same way. The team sees everything in full.
3. **Ban, with no second chance.** Only the admin. It requires that each wallet already has its warning (unless the admin marks an obvious case through the API, `skip_warning`). On a ban:
   - Its free and paid votes stop counting **from the very start**: the reader recomputes everything from the chain log (`rebuild`). The reason in the verdict is `sanctioned_wallet`.
   - It cannot sign in or write in the forum; its open sessions are closed.
   - Its address carries a public mark ("Sanctioned") next to its comments and in its Trove.
   - The account that funded the group can go on the **blacklist**: the votes of every wallet funded by it stop counting, including wallets that arrive later (when their origin is read, everything is recomputed).
4. **Mistakes by the team.** The admin can lift a sanction or take an account off the blacklist, with a reason, and it stays in the public log. This is for errors (a group put together wrongly), not for pardoning someone who does deserve it. The terms invite anyone who believes they were marked by mistake to say so through the contact form.

**What is not stored:** no IP address and no browser fingerprint. The decision in force (December 17, 2026) is to measure without IP addresses; using them for the blacklist is the founder's decision and needs a lawyer.

**The money from the paid votes of a banned wallet stays in the project account** (decided by the founder on December 26, 2026: it stays, and the site says so beforehand; [DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1). It will be decided again before real money is used.

## 3. The reach ladder for hate (`forum.py`, migration 0018)

The founder's position: everyone publishes in their own name; the site disclaims responsibility in its terms and cuts the reach of anyone who engages in hate as far as it can.

| Confirmed strike | What happens |
| --- | --- |
| 1st | The message is folded (it can be read by opening it) and loses its share card. |
| 2nd | Anything new they write is seen only by them and the team until someone approves it. They cannot open threads or proposals. |
| 3rd | They no longer write in the forum. |

- The team confirms a strike with **"Confirm a strike"** on the message (fans' messages only).
- **Immediate removal:** threats, personal data, child abuse or other illegal content are removed with **"Remove now"** as soon as the report comes in: the text is truly erased (not even the team keeps it) and it counts as a strike. In almost every country this is a legal obligation; a disclaimer is not enough.
- Restoring a message unfolds it, but the strike stays counted.

## 4. Firmer reports (finding A1)

- For a report to count toward automatic hiding, the wallet needs **7 days in the forum and at least one counted vote** (before, one of the two was enough).
- Wallets funded by the same account count as **one single** reporter.
- Reports hide by themselves **at most 10 messages a day** (`ForumRules.auto_hide_per_day`). Past that cap, what was reported waits in the queue without being hidden.

## 5. Transparency of the vote

The order comes only from the free votes, one per fan, and the chart shows only those. Boosts go in **a table of their own, next to the ranking**, with no places or medals and in the ranking's order, not by how many each candidate has (decided on December 27, 2026; before, the bar added them in, striped). The table appears only if the topic has any. The kind of vote is labeled, never the person.
