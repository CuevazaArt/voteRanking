# Defect log

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

It came out of the review of the published site on December 16, 2026 (main at `c6e8115`): link by link, form by form and button by button, on desktop (1440 px) and on a phone (500 px), with the practice wallet. It is for tackling them in order.

How to read it:

- **Effort:** small (text or style, less than an hour), medium (logic or data, a few hours), large (a change of architecture or of dependencies, days).
- **Status:** *fixed in PR N* (open, not merged), *pending* (nobody has touched it), *pending decision* (a choice is needed before touching it), *to confirm* (seen once, and it has to be reproduced).
- **Second pass on December 23, 2026**, on `revision-alpha` (`422692a`): the ones still open were tried again in Chromium (1440, 1280, 500 and 390 px) with the sample data, and against the real relations in the database (read only). What is already in main was marked that way. `frontend/navegador/defectos.test.ts` watches P11, P12, M2 and M3.
- When a PR is merged, it is marked here as *in main* and removed in the next cleanup.

## Small

| # | Page | What happens | Status |
|---|--------|----------|--------|
| P1 | Rankings and podium | While the number counts up to its value it reads "0 voto" or "1 votes": the unit was computed with the final value and not with the one shown. | In main (PR 52) |
| P2 | Forum | The chosen filter (All, Conversations…) looks the same as the others: the style only covered the chips that are links. | In main (PR 52) |
| P3 | Forum | On signing in with the practice wallet, the notice says "Connect Xaman", but Xaman is not ready on the site yet. Now it says that Xaman will be needed and that reading stays open. | In main (PR 52) |
| P4 | Contact inbox | Next to the button it says "Not needed for reading", but only the admin reads the inbox. | In main (PR 52) |
| P5 | My votes | "Since your last visit (37 minutes ago) Nothing moved…": two sentences stuck together. Now it is a single sentence. | In main (PR 52) |
| P6 | Wallet guide | The link to the XRPL faucet uses an old address that redirects. | In main (PR 52) |
| P7 | The network | The legend at the bottom covers some nodes. That strip is left free. | In main (PR 52) |
| P8 | Page that does not exist | The tab says "Not found" without the site's name. | In main (PR 51) |
| P9 | Search and 404 on a phone | The search box's example text is cut off. | In main (PR 51) |
| P10 | Footer | The footer is about 8 px out of line with the content on desktop. | In main (PR 51) |
| P11 | Support | If you type an amount out of range (for example 5000) no notice appears while you type; only the hint "Between 0.1 XRP and 1,000 XRP". The notice after pressing could not be tried because pressing pays. It was still there on December 23. Now it warns while typing, without scolding halfway through a number ("0" on the way to "0.5"), and on leaving the field. | In main (PR 118) |
| P12 | Home page in English | A short text on the home page breaks into two lines. The log did not say which; in the second pass one showed up: at 1440 and 1280 px "on-chain" was left as "on-" and "chain" on two lines of the intro. Short hyphenated words no longer break there. | In main (PR 118) |
| P13 | Wizards catalog | "Merlín" with an accent in Charisma and "Merlin" without one in Most powerful. | It no longer happens: there is only one name ("Merlin", and "Merlín" in Spanish) and the wizards are not in the published catalog |
| P14 | Ranking, after voting | Right after voting, the panel said "you can move it in 8 days" and the sheet "in 7 days": the page's clock ran up to 30 seconds behind. | In main (PR 55) |
| P15 | Home page | With a screen reader there were two regions called "Trends": the section and its carousel. The carousel becomes a group inside the section. The accessibility test found it (docs/ACCESIBILIDAD.md). | In main (PR 64) |
| P16 | Preview when sharing | Every preview card (home page and rankings) answered 500: Satori does not accept `transform: none` in the confetti. In addition, the third step cut off its votes, the confetti showed behind the drawings and Korean broke in the middle of a word. The local screenshots found it; now `frontend/compilado/imagenes.test.ts` watches it. | In main (PR 66) |
| P17 | Account | On signing out from the account sheet and connecting again without reloading, that sheet opened by itself, under the age question. | Fixed (December 27, 2026) |
| P18 | Sheets, without motion | With "reduce motion" the sheet came out 28 px lower and jumped into place: a tap at that instant landed outside the button. It was also the flaky failure of `navegador-cuenta/cuenta.test.ts`. | Fixed (December 27, 2026) |
| P19 | Preview when sharing | If Google Fonts delivered no font within 1.5 s, the image was not drawn and the site cut the connection: the social network was left without a preview. Now it comes out with the generic font. It was also the flaky failure of `compilado/imagenes.test.ts`. | Fixed (December 27, 2026) |

## Medium

| # | Page | What happens | Status |
|---|--------|----------|--------|
| M1 | Rankings, Search, vote to share, vote image, confirmation | With ties the internal order was shown (1st, 2nd, 3rd, 4th) instead of the shared place. | In main (PR 50) |
| M2 | Search | A category of the sample catalog says "0 rankings" although there are rankings of its candidates. How the reader counts has to be looked at. Cause: the site and the reader only added up the rankings that hang from the group, not those where what it contains competes. In the published catalog it happened to 15 groups (Flowers, Trees, Planets, Birds, Web languages…). Now they add up both, without repeating and without the archived ones. A community still counts its own. In the sample catalog, the drivers and the kaiju were not inside Formula 1 or Monster movies: now they are. | In main (PR 118) |
| M3 | Identity | "See the farewell" showed nothing visible in the screenshot; the other two samples did. | It does not happen again: on December 23 the garland comes down and the paper falls, on a computer and on a phone. With animations paused none of the three shows anything, on purpose |
| M4 | Rankings (practice mode) | On pressing Sign out and connecting again, the practice wallet is a different one, but the practice votes are still there because they are saved per browser and not per wallet. It is still the same. | Pending decision (per browser or per wallet?) |
| M5 | Contact | The linked security policy asks to press "Report a vulnerability", but that button did not appear because private vulnerability reporting was off on GitHub. | Resolved on December 24: it is now on |
| M6 | Page that does not exist | Next 15 sends it as an empty shell, with no language or content, and the browser paints it on loading. With JavaScript it looks fine; without it, or for a reader that arrives before it loads, the page is blank and has no language. It has to be tried by hand in a browser before changing how the 404 is built. Tried on December 23: with JavaScript it shows complete and in its language; without it, blank. It comes from Next, not from the site: Next 16 does the same, so G1 does not close it. See "M6, in detail". | Pending decision |
| M7 | Connecting, on a slow device | With the processor slowed down 4 times and several pages at once, 5 of 30 taps on "Connect wallet" did nothing. That was it: the button was already visible before the page loaded its program. Now the tap is saved and answered when loading finishes, on "Connect wallet" and on "Vote" ([ABRIR_AL_TOQUE.md](ABRIR_AL_TOQUE.md), "The first tap"). `frontend/navegador-cuenta/unaFirma.test.ts` watches it. | Fixed (December 27, 2026) |

### M6, in detail

- **Who it affects:** only someone who arrives without JavaScript at an address that does not exist. The response is already 404 and tells search engines not to store it.
- **The way out tried locally:** that the page that catches unknown addresses be written out complete, in its language, and that `middleware.ts` give it the 404 by comparing with the list of pages, which is produced automatically at build time.
- **What it does not cover:** a ranking, a candidate, a thread or a comment that does not exist. Only its page knows that, and Next empties it all the same.
- **The risk:** it cannot be confirmed locally that the web host respects the 404 set from `middleware.ts`. If it does not, those addresses would answer 200.
- **Recommendation:** leave it as it is for now.

## Large

| # | Where | What happens | Status |
|---|-------|----------|--------|
| G1 | Dependencies | The four postcss advisories, which arrive through Next 15, were closed without upgrading Next: `overrides` in `frontend/package.json` gives it a version without them, and the CSS comes out identical. The one from ECharts 5 ("lines" series with a tooltip and a name, which the site never had) was closed by moving to ECharts 6.1. | Fixed; Next 16, pending decision |

No new large defect showed up in this review.

## Final review of December 28, 2026

Before inviting the first voters the whole site was reviewed again: the code (texts in English and Spanish, the six translations, links and routes, every button, leftovers) and the published site in a browser (67 addresses, six languages, 1280 and 500 px). Nothing was found that loses a vote or charges for it twice. What was fixed goes in a single change:

| Where | What happened | Status |
|-------|------------|--------|
| The whole site, with the reader down | With no saved copy, the published site showed the sample catalog from `lib/demo.ts` (characters that are not the project's) and the real topics answered "not found". | Fixed: on the published site that read fails (`lib/lectorCaido.ts`), Next keeps serving the last good copy and, if there is none, `app/[lang]/error.tsx` says so in the page's language and lets the person retry. `navegador/caida.test.ts` watches it. |
| Any page that fails while being built | Next's generic screen came out, in English. | Fixed: `app/[lang]/error.tsx` and `app/global-error.tsx`. |
| `/guia`, `/guide` | They ended in "not found". | Fixed: they lead to `/guide/wallet`. |
| Vote sheet, signing step | Tapping the background or Escape canceled the request in the middle of signing; the screen reader repeated the link, the QR and the button on every change; two waits only had the ✕. | Fixed. |
| Trove, trophies, comments, my place, draw, bar | Six failure notices with no button to retry. | Fixed: "Try again". |
| Home page, welcome | "Every vote builds a piece": that is no longer so since the prizes for following a topic. | Fixed in the six languages. |
| Vote sheet, after voting | "Vote again" led to paying for a Boost without saying so. | Fixed: "Back to the options". |
| Wallet guide and deleting the account | They said that what is written cannot be erased; the Testnet is reset. | Fixed. |
| Boost prices | Several appeared without saying that it is test XRP; the text read in Xaman did not say that it does not change the ranking. | Fixed, on the site and in `firma.py`. |
| Pulse chart | Internal short names, the browser's time, and a Boost drawn as a vote. | Fixed. |
| Screen reader summary of the topic | It said "2nd and 3rd" for two that were tied. | Fixed: the same shared place as the list. |
| Japanese | Titles and cards cut in the middle of a word. | Fixed where the browser knows how to break by phrases. |
| Team forms | They could be sent twice. | Fixed. |
| Texts in Spanish, Portuguese and German | Twelve errors of meaning or grammar in Spanish, "wallet" in Portuguese, "Vor 1 Tagen" in German. | Fixed. |

Still open, to be decided (the report of that review lists it with its options): what is offered on arrival (the measurement notice, the theater on a phone, the ties at zero), the "XRPL EVM Sidechain · Coming soon" notice in the footer, the word "forever" in the site's description, the names for connecting and for "Support", and the test comments and votes that show today. The public sample pages (`/animations`, `/parties`, `/theater`) were decided on December 28, 2026: they open only for the admin, and everyone else sees "page not found" ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md), "Who can open the sample pages"). Not fixed because they need a new text or a test on a phone: the vote details box with no name for the screen reader (`Recorrido.tsx`), the quick bar that paints the previous language's names for a moment, and the topic sections that appear late and push the page.

## Button-by-button review of December 29, 2026

Every page, button, sheet, filter and link, with and without a session, on a phone and on a computer, in the six languages. The published site was only looked at; everything that writes was tried on a test copy with a simulated wallet and sample data. Nothing serious showed up on the published site. No internal link or anchor is broken.

| Where | What happened | Severity | Status |
|---|---|---|---|
| Write first, connect later (Jury Room and comments) | "Connect wallet to post" gave no way to open Xaman again or to cancel. | High | Fixed: the same waiting notice as everywhere else. |
| Vote sheet | With another account active in Xaman, the vote counts for that account and the page called it "your vote". | Medium | Fixed: the sheet says which account it counts for. |
| Vote sheet | Closing it while connecting left a connection waiting out of sight. | Medium | Fixed: closing it with ✕ cancels it; Escape and a touch outside do not close it halfway. |
| Vote sheet | "Keep voting" could offer a topic already voted. | Low | Fixed. |
| Quick bar, ribbon | A Boost with no free vote was announced as "Your vote is here". | Medium | Fixed. |
| Charts, archive, vote page, Trove, ribbon | A candidate with no votes still had a place ([PORTADA.md](PORTADA.md): no votes, no place). | Medium | Fixed in all of them. |
| Search | A candidate with no votes still had a place ("1st in… 0 votes"). Seen on the published site right after the review. | Low | Fixed. |
| Trove | A rival appeared by its short name in English. | Low | Fixed. |
| Topic | If history, radar or trends failed, the whole page fell; the podium vanished between seasons. | Medium | Fixed: each part fails on its own. |
| Vote sheet, on a slow phone | Opened with a tap just as the page finished loading and then closed, it opened again by itself. | Medium | Fixed: a tap the button already answered is not repeated. |
| Header, on a phone | The menu, opened before the page finished loading, closed by itself. | Medium | Fixed: it only closes on changing pages. |
| Header | The notice of a failed connection could not be closed and followed the person around. | Low | Fixed: it closes, and it goes away when changing pages. |
| Several sheets | Keyboard focus was lost after canceling, signing out, removing or reporting. | Low | Fixed: `lib/foco.ts` and `FocoDeVuelta`. |
| Data tables | On a phone they scroll sideways and the keyboard could not reach them. | Low | Fixed. |
| Korean and Japanese | Korean words were cut in half at the end of a line; Japanese used two words for "topic". | Medium | Fixed. |
| Thread with one message, on a phone | An empty box. | Low | Fixed. |
| Jury Room | Withdrawing the message that opens a conversation left its title public. | Medium | Fixed: the title and its translation go with it. |
| Jury Room | Several requests at once could go past the daily limits. | Medium | Fixed: one at a time per person. |
| Jury Room | A post withdrawn while it waited for review could still be approved, and one withdrawn while it was being translated kept its translation. | Low | Fixed. |
| Grand Ranking | From March 1 it would have invited people to propose candidates that cannot be accepted. | Medium | Fixed: it opens no round. |
| Moderation | Some reasons and the title of a proposal were stored in Spanish. | Low | Fixed: in English, the base language. |
| Account | A moderator who deleted the account kept the role on returning. | Medium | Fixed. |
| Search | One or two letters kept the database busy for 0.8 s. | Medium | Fixed: 0.014 s, with the same results. |
| Vote art | In the first ten minutes of a season it could carry the number of the previous one. | Low | Fixed. |
| Reader's cache | Asking to sign in or signing out emptied it for everyone. | Low | Fixed. |

Left as they are, all minor: a vote with a single signature sent in the last seconds of a season; the daily cap of contact notices, which junk could use up; the supports and reports of a deleted account, which stay without a name; and "Didn't the request show up?", which can appear even though Xaman did open.

## Seen and fine (not defects)

- Practice votes appear in the list but not in the header's total or in the chart: that is on purpose, because they do not go to the chain.
- The Contact counter does not count spaces ("Prueba corta" asks for 29 more with a minimum of 40).
- "Delete my practice votes" deletes those of all rankings, not only the one on the page.

## Could not be tested

- A real vote with Xaman, the forum with a session and the inbox with the admin's wallet: in that review the Xaman key was missing. On December 17, 2026 the first real votes with Xaman were made on the published site ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)). The inbox has still not been seen end to end ([CONTACTO.md](CONTACTO.md), section 6).
- Real sending of Contact and of support: they would send data or pay.
- Sound: the test browser cannot be heard.
- A physical phone and a screen reader.
- Family screens by region: no family is loaded.
