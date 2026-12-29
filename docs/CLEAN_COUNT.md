# Clean Count: the votes taken out of the count, and who decides

Decided by the founder on December 27, 2026. **It is switched off** until `VR_CLEAN_COUNT=1` is set on the server. Turning it on and publishing a case are separate decisions, and both are the founder's.

The penalty for pretending to be many people is still in [SANCIONES.md](SANCIONES.md). This document covers what changes with Clean Count.

**These rules can change at any time.** The published version is the one in force. A change counts from the day it is published and does not punish what someone did before ([AGENTES.md](AGENTES.md), section 9). Version of December 28, 2026.

## 1. From the report to the public page

| Step | Who takes it | What happens |
| --- | --- | --- |
| 1. A fan reports | The fan, from the topic | Nobody else sees it. It changes no vote |
| 2. An invitation to stop | The team | Private and **only once**. Good until the season closes. The votes keep counting |
| 3a. They stopped | The admin | The whole group is left with **one vote per topic**. Nothing is published |
| 3b. They did it again | The admin | Ban and log entry, as SANCIONES.md says |
| 4. The case is published | The admin, in a separate step | Its page (Unmasked) stays in view until the season closes |
| At any time: it was a mistake | The admin | The votes come back. If it was already public, the correction is read at the same address |

**Nothing happens by itself.** Every step asks for a reason and a confirmation. Banning and publishing are two buttons on purpose.

The next season starts clean: the previous season's invitation no longer counts as a warning.

## 2. What is published and what never is

`/clean-count` has the totals, the gallery of tricks, the cases and the corrections. `/clean-count/<number>` is one case.

- **The gallery makes fun of the trick, not of a person.** It says "we already know these and this is how they end". It does not say how many people cheat or how it is done.
- **A case shows no address.** It says the trick, the topics, the candidates and how many banned wallets there were. The number is always given, in a small case too. Wallets that only got the invitation are not counted. Decided by the founder on December 27, 2026: the trick is what gets pointed at, and the rule is the same for every wallet in the case.
- **It names the topic and the candidate**, with the line "The candidate and its fans had nothing to do with it". Votes are added up per candidate: it never says what each wallet voted for ([VOTO_OCULTO.md](VOTO_OCULTO.md)).
- **There are no nicknames, comments, reactions or share button**, and search engines do not store it.
- **It is taken down when the season closes.** A correction lasts at least as long as the mistake did.

**The other public routes do not say who it is either**, because comparing them would be enough:

| Where | With Clean Count on |
| --- | --- |
| The verdict of a payment (`/votes/{chain}/{tx}`) | It only says the payment was already read (`private`), the same whether it counted or not |
| A wallet in a topic (`/topics/{topic}/wallet/{wallet}`) | It answers as if the owner hid their votes |
| A topic's history and the pulse of votes (`/topics/{topic}/history`, `/timeline`) | They go by day, without the payment or the wallet. With the exact time, the ledger would tell which payment counted |
| The time of the last vote (`/home`, `/trends`) | It is that of the last payment that arrived, whether it counted or not |
| The wallet in `/wallets/{wallet}/votes` | It does not say whether it is banned |
| The mark next to its messages | Only the team sees it |
| The moderation log | It says how many wallets, with no addresses or reason. It says nothing about an invitation or a one-vote-per-topic decision |

**Whether a vote counted, and why not, is read only by its owner.** Decided by the founder on December 28, 2026. They read it with their session: when voting (the vote sheet asks `/jury-room/account/payments/{tx}`) and in Trove ("Your standing"). For someone who votes and signs in with the same signature nothing changes, because that signature opens their session. A banned wallet can no longer sign in: it reads it when it tries. Whoever publishes their fan page, a challenge or their entry to a draw shows what they themselves decided to show.

**The price:** someone from outside can no longer redo the whole count ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1). Opening it again is easy; taking back what was already seen is not.

**What cannot be avoided:** the payments are on the ledger and each topic's totals are public. Whoever compares them can see that more payments arrived in a topic than the ones that count. When there are few votes, or by watching the total just as a payment arrives, they can tell which one did not count. They never read why. They can also look up where a wallet was born.

## 3. A fan's signal

"See something odd? Tell the team", on every topic. The fan picks one of four options; nothing is written and nobody is named.

- It is open to anyone with **an account 7 days old and one counted vote**, **3 times a week**, and only one open per topic (`SignalRules`, in `clean_signals.py`).
- The team reads how many people reported and what they saw, **never who**. Wallets with the same origin count as one.
- The answer shows in Trove: it is being reviewed, it was confirmed or it could not be verified.
- Whoever gets it right earns the **Keen Eye** seal: one per season, with no points, votes or tickets. Nobody earns it by reporting their own group.
- It is kept for up to 120 days, and it is deleted with the account.

## 4. "Your standing", in Trove

Only its owner sees it: whether they have an invitation, how many of their votes count, which do not and why, how the count is looked after, and how their signals ended. **There is no trust score:** every vote weighs the same.

The invitation shows there, in the Jury Room and when voting. It says until when it is good, how to carry on properly, what happens if it is repeated, and how to explain a mistake, through Contact.

## 5. The count

The rule is in `engine.py` and it is counted the same way when rebuilding from the chain ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1):

- A group with "one vote per topic" keeps the **first** vote any of its wallets cast in that topic. The others are left with the reason `group_one_vote`, **Boosts included**. The first one can be moved with the usual wait.
- With the mistake mark, the votes come back.
- Whoever is in no case is not changed in any way.

**The money from Boosts that stop counting is not moved:** it stays in the project account, the same as today with a banned wallet. Since the official order no longer adds them in, they are not part of a case's "removed votes" either. The team's panel says how many there are and how much they add up to. What to do with that money is still to be decided.

## 6. What is said about detection

The repository and the public guides tell only the idea: the origin of the wallets is looked at, and it is a signal, not proof. **From how many wallets a group is formed lives on the server**, in `VR_GRUPO_MINIMO`. Do not write it here, in a PR or in a comment. While it is missing, the team sees every group that shares an origin, and the panel says so.

## 7. Variables (on the server, in the reader)

| Variable | Without it | What it is for |
| --- | --- | --- |
| `VR_CLEAN_COUNT` | Off | With `1`, everything on this page turns on |
| `VR_GRUPO_MINIMO` | Every group is shown | From how many wallets a group is shown. It also works with Clean Count off |

Turning it off again hides the pages, the signal and the panel. The cases stay stored, and a group with one vote per topic keeps it until it is marked as a mistake.

## 8. Where it is

| What | Where |
| --- | --- |
| Cases, publishing and corrections | `indexer/voteranking_indexer/clean_cases.py` |
| Signals, account standing and seals | `clean_signals.py` |
| The admin's decisions | `sanciones.py`, `decide` |
| Tables | `migrations/0070_clean_count.sql` and `0071_casos_sin_direcciones.sql` |
| What only the owner reads | `store.py`, `only_owner` |
| Pages | `frontend/app/[lang]/clean-count/` |
| Drawings, original | `frontend/components/DibujosDeCleanCount.tsx` |
| Texts in six languages | `limpio`, in `frontend/lib/i18n/` |
| Tests | `tests/test_clean_count.py`, `lib/cleanCount.test.ts`, `navegador/cleanCount.test.ts` |
