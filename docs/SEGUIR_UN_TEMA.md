# Following a topic

> Written on December 27, 2026. It is the measure by which the pieces of [MISIONES.md](MISIONES.md) grow and by which the tickets of the [Piece Draw](SORTEO.md), which is still switched off, are earned. Since December 28, 2026 the tap also counts the week in the [Fan Ranking](RANKING_DE_FANS.md).

The prizes used to count votes in many topics. With eight topics up front that no longer works: finishing the first piece took 41 votes and a ticket took 10. The request was that they reward **following and taking part**, and four things were chosen:

| What | Choice |
| --- | --- |
| How the fan says they are staying with a topic without voting again | With a tap |
| How many topics make the pieces grow in a week | Three per week |
| How much a ticket costs | One ticket every three weeks |
| Boosts in the pieces | They no longer add |

## What counts

A week runs from Monday to Sunday, in UTC. A topic counts that week if the fan did **one** of these things there:

- voted or moved their own vote (a Boost does not count);
- tapped **"I'm staying with…"**;
- wrote a message that is still in view. Proposing a candidate opens its thread with a message, so that counts too.

Opening the page does not count. Doing several things in the same week counts once. Missing a week takes nothing away: it is not a streak.

- **For the pieces**, the first three topics of each week count.
- **For the tickets**, the week counts, with one topic or with three. Every three weeks of the current season give one ticket.
- **For the Fan Ranking**, the week counts, with one topic or with three: it gives one point in "Steady". Decided on December 28, 2026: there is one single rule, and saying "I'm staying with…" counts there the same as in the missions. Before, "Steady" counted only votes and messages. A message outside any topic also counts the week there, as it does for the piece Fill.

## The tap

Someone who already voted in a topic and comes back another week sees, above the voting table, what changed since their last time: whether their favorite went up or down, who received more votes and how many new messages there are. All of that was already public. Below there are three ways out: "I'm staying with X", "Move my vote" and "I have something to say". The same button is on each topic in Trove.

- **It is not signed, it costs nothing and it is not a vote.** It moves no table.
- **It requires a current vote of the fan's own in the topic.** Without one, it answers `no_vote_here`.
- **It is recorded only if it adds something.** If the topic already counts that week, or if the fan already has their three, nothing is stored (`week_full`).
- **What it prevents and what it does not.** Tapping without reading is possible: nobody can know whether someone read. That is why it yields little (three topics per week, two pieces per week, one ticket every three) and repeated accounts still count as one person in the draw.

## What is stored and who sees it

The table `fan_follows` (migration 0110) stores the account, the topic, the week and the **day** of the tap, without the time. The day is needed to know which of the topics came first and what had changed since then.

- Only its owner sees it, with their session.
- It is deleted with the account.
- **It does not appear in any public response**, because it would say in which topics someone who hides their votes voted ([VOTO_OCULTO.md](VOTO_OCULTO.md)). A test goes through the public routes looking for it.
- For a draw, what is published is how many weeks each wallet that enters has, never in which topics.
- The Fan Ranking is public and, since December 28, 2026, **it counts the weeks of the tap** in "Steady" ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)). What it publishes is a number of points, never in which topic or on which day the fan tapped. Only those who asked to be there appear, and whoever hides their votes cannot be there, so the tap of someone with hidden votes still shows nowhere.
- From outside, someone who adds up a fan's votes and messages, which are public, can tell that one of that fan's weeks came from a tap. They cannot tell in which topic.

## Where it is

- **Reader:** `follows.py` (what counts, the tap and the news), `missions.py`, `draws.py`, `fans.py`. Routes `GET` and `POST /jury-room/account/follows`; `GET /jury-room/account/votes` also says `followed` on each topic and how the week is going.
- **Site:** `components/SeguirTema.tsx` (the topic card and the Trove button) and `lib/seguir.ts`.
- **Tests:** `tests/test_seguir.py`, `lib/seguir.test.ts` and `navegador-cuenta/seguir.test.ts`, which takes the screenshots. The week of the tap in the Fan Ranking: `tests/test_fans.py`.

## What is left to decide

- Approving a proposed **topic** is not recorded anywhere, so "Design" only counts approved candidates.
- The card of the tap says "Only you see this", and the privacy text says the tap is kept "to count your missions and your tickets". Both were written before the tap counted in the Fan Ranking: whether they should mention it is not decided.
