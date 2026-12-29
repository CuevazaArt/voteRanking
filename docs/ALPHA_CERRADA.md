# Closed alpha (last milestone of the plan)

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

The alpha plan (docs/PLAN_ALPHA.md, section 5) closes with the **closed alpha**: an accessibility review, legal notices in draft, measurement with consent and a test with a small group of fans. It is ready when "there are measured lessons to decide the beta".

This document says what is already done, what is missing and what the founder decides. Reviewed on December 17, 2026 and brought up to date on December 28 with what changed since then.

## 1. Where we are

On December 17, 2026 the first real free vote and the first real paid vote were cast on the published site, with Xaman on the Testnet. The founding catalog (42 rankings in English and the general ranking) is loaded and open for voting. The translation of forum messages works.

| What the plan asks for | Status |
|---|---|
| Accessibility review | **Automatic on every change:** axe on the server's HTML and axe in a real Chromium (painted contrast, charts, vote sheet, language menu, phone and keyboard). See docs/ACCESIBILIDAD.md. **Still to do by hand:** a real screen reader and a real phone. |
| Legal notices in draft | **Done:** terms, privacy and help at /en/terms, /en/privacy and /en/help (and in the other languages), and a notice on the site that it is a prototype on the Testnet. A lawyer's review is pending before the beta. |
| Measurement with consent | **Done:** only from those who accept the notice, with no wallet and no IP address, and it is deleted after 90 days. See [MEDICION.md](MEDICION.md). |
| The fan's voluntary data | **Partly done:** up to three interests, language, nickname and avatar, all optional. Of the age range only the range is stored. Country is not asked. See [CUENTA.md](CUENTA.md). |
| Test with a small group of fans | **Ready to start:** the invitation link leads to the welcome page at `/alpha` (`/en/alpha` or in their language). It closes nothing: anyone with the link gets in and the whole site stays open, as in option 1 of decision 1. Who is invited and when is decided by the founder. |

## 2. What the founder decides

### Decision 1. Who gets in and how they are invited

The site is already public and on the Testnet, with no real money.

1. **Private link, no lock.** 10 to 20 people are invited by message with the site's link and the wallet guide. Anyone who arrives can vote. It is the simplest option and the one that gets least in the way of measuring the voting experience.
2. **Wallet list.** Browsing stays open to everyone, but voting and writing in the forum work only with the wallets on a list kept by the reader (a variable on the server). Each guest sends their Testnet address beforehand. It protects the forum from spam, but it adds a step.
3. **Invitation codes.** Each guest receives a code that activates their wallet the first time. It is the most closed option and the one that takes the most building.

Recommendation: option 1, because it is the Testnet with no money and what we want to learn is whether a new fan votes in a few taps. If spam appears, option 2 can be added later without changing anything else.

### Decision 2. How use is measured (architecture decision)

The plan asks for "basic and respectful measurement of use, with consent, to learn (without selling or sharing data)".

1. **Our own measurement in the database.** A notice asks for permission the first time; only if the fan accepts, the site sends the reader a few events with no IP and no name (page viewed by type, vote sheet opened, vote signed, vote confirmed, vote failed and at which step, share). They are stored in our database with a date and deleted after 90 days. There are no third parties. It has to be built and added to the privacy notice.
2. **The web host's own analytics.** It comes with the hosting and uses no cookies, but it counts only visits per page (not the path of the vote) and the data stays with the host. It has an event limit that was not checked today.
3. **No automatic measurement.** We learn from the chain (votes), from the forum and from a short survey of the guests.

Recommendation: option 1, because it is the only one that measures at which step of the vote people stop, which is exactly what has to be decided for the beta.

### Decision 3. The fan's voluntary data

The plan says that in the alpha the voluntary data (age, country, interests) is tied to the wallet with consent. It is personal data. When this decision was written, the provisional terms allowed children under 13 with their parents' permission; since there are accounts, the site does not open one for anyone under 13 and stores only an age range, with no country ([CUENTA.md](CUENTA.md)).

1. **Leave it for after the alpha**, when the lawyer reviews privacy.
2. **The minimum now:** country and age range (for example, 13 to 17, 18 to 24...), optional, deletable by the fan.
3. **Everything in the plan now:** age, country and interests.

Recommendation: option 1, because it is not needed to learn about the vote and it touches the legal review that is still pending.

### Decision 4. What the beta is decided with

Proposal of what is looked at at the end of the alpha (the founder adjusts the figures):

- Of the guests who come in, how many finish their first free vote.
- How long they take from opening the site until the vote is confirmed.
- At which step those who do not finish stop (creating a wallet, faucet, signing, confirming).
- How many votes fail and why.
- What they say in a short survey: how easy it was, what confused them, whether they would come back.

### Other pending decisions that do not hold back the alpha

They are still open and do not need to be settled to start, because on the Testnet there is no real money: the value of the price unit, antispam between wallets, the price curve and the debut ranking per region. The project's own domain is done: `voteranking.app` was bought on December 23, 2026 ([DOMINIO.md](DOMINIO.md)).

## 3. For the guests

What each guest needs:

1. The invitation link, `voteranking.app/en/alpha` (or in their language), and the wallet guide (/en/guide/wallet or in their language). The welcome opens by saying how to vote in three steps on one line, "Get Xaman ready, Tap a favorite, Sign it", above the theater; the first one leads to the wallet guide.
2. Xaman on their phone with a Testnet account and test XRP from the faucet.
3. A place to tell what they saw: for now, Contact with the reason "Something isn't working" (in Spanish, "Algo no funciona"), or the survey that is decided on.

## 4. What is reviewed by hand during the alpha

- A real screen reader through the whole voting flow: NVDA on Windows, VoiceOver on iPhone, TalkBack on Android.
- A real phone: size of the tap targets, zoom at 200 %, the Xaman button and the return to the site after signing.
- The podium image when sharing on a real social network.
- The sounds and the music, which nobody has heard on the site yet.
