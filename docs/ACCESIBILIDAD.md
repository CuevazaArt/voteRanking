# Accessibility

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Accessibility and the voting experience come first (docs/DISENO.md, section 1). This document says what is checked automatically, what is checked by hand and what is still missing.

## The automatic test

`frontend/compilado/accesibilidad.test.ts` runs on GitHub on every push and on every pull request, in the step "Revisar la página compilada", after the site is built. It starts the site without the reader (with the sample data from `lib/demo.ts`), requests the main pages and runs **axe-core** on them, Deque's open-source checker, with the WCAG 2.2 level A and AA rules and its best practices. If axe finds something, the test fails and says which rule, on which element and how to fix it.

Pages it checks: the home page in the six languages, a normal ranking (in Spanish and English), the ranking that groups regions and one of its siblings, the "I voted for…" page, Search (empty and with results), The Galaxy, Forum, Trove with its four tabs, Contact, the wallet guide, Support and Identity. It also checks that each page states its language in `<html lang>` and that an address that does not exist answers 404.

To add a page, add it to the `PAGINAS` list of the test.

### What the test does not see

axe runs on jsdom, without a browser, so it checks the HTML that the server sends:

- **Contrast:** axe cannot measure painted colors. `lib/verbena.test.ts` covers it: it checks that each color of the identity meets AA on the three backgrounds.
- **What appears after loading:** the open vote sheet, the expanded language menu, the drawn charts, the forum session. That is checked by hand.
- **The page that does not exist:** Next 15 sends it empty and the browser paints it (docs/DEFECTOS.md, M6: tested by hand on December 23). Its content is checked all the same since December 28, 2026: the closed sample pages (`/es/animations` and `/es/parties` in the list) send that same content already built and with its language.
- **The sample pages themselves:** since that day the server never sends them ([VOTO_Y_FIESTA.md](VOTO_Y_FIESTA.md), "Who can open the sample pages"). They are checked painted, in the browser test, entering as admin.

## The check in a real browser

`frontend/navegador/accesibilidad.test.ts` runs on GitHub right after, in the step "Revisar en un navegador de verdad". It opens the built site in Chromium with Playwright and runs axe on what is already painted, with the same WCAG 2.2 A and AA rules:

- **Painted contrast:** here the `color-contrast` rule does run, on the colors that actually end up on screen.
- **Drawn charts**, on a computer (1280 × 900) and on a phone (390 × 844, with touch), where the size of touch targets is also checked.
- **The open vote sheet:** the focus stays inside, axe checks it, Escape closes it and the focus returns to the Vote button.
- **The expanded language menu.**
- **The search suggestions:** arrow keys, Enter and Escape, with axe on the open list.
- **The Galaxy:** search, filter, zoom in and go back.
- **The keyboard:** the first Tab reaches "Skip to content" and Enter leads to the content.
- **The sample pages:** the parties and the animations samples with the admin's session (`frontend/navegador/admin.ts`), and the theater's address without it, which is the "page not found" page that everyone else sees.

The test uses "reduce motion" to check the page while it is still. To run it on your computer: `npm run build`, `npx playwright install chromium` and `npm run test:navegador`. To add a page, add it to `PAGINAS_ESCRITORIO` or `PAGINAS_CELULAR`.

## Links that leave the site

Rule since December 28, 2026: **every link that leaves the site opens in a new tab**, so the fan does not lose their place in the vote. Internal links do not change.

- **One place draws them:** `frontend/components/EnlaceAfuera.tsx`. It sets `target="_blank"` and `rel="noopener noreferrer"` (the other site gets neither this tab nor where the person comes from) and keeps any extra `rel` value a link already carries, such as `ugc nofollow` on a link written by a fan. The pure logic is in `frontend/lib/afuera.ts`.
- **It says so:** the name of the link ends with a notice for screen readers, "(opens in a new tab)", in the six languages (`compartir.nuevaPestana` in each dictionary). It is hidden text at the end of the link, or the end of its `aria-label` when the link has one. Text links also show a small arrow, drawn from CSS in the color of the link (`.va-afuera` in `app/globals.css`). Links that look like a button or carry their own drawing (the footer badges, the share buttons, "Open my vote in the explorer") keep their look and only get the notice: they pass `sinFlecha`.
- **The trip to Xaman is not one of these links.** The button that opens Xaman or its sign request, the QR and the way back stay exactly as they are (FIRMA_EN_XAMAN.md) and do not go through this component.
- **Not through it either:** links to the same page, downloads of the site's own images, `mailto:` links, and internal links, which use `Enlace`.
- **Text written by fans** (the Jury Room, comments) is shown as plain text: an address in it is not a link. If that changes, those links go through the same component with `rel="ugc nofollow"`.
- **Pending:** the explorer links of the Lucky Draw already open in a new tab with the same `rel`, but do not carry the notice yet. They are listed by hand in the guard test until that part is opened for changes.

Two tests watch it. `frontend/lib/afuera.test.ts` reads the code: a hand-written `<a>` fails unless it is on its short list with a reason (the Xaman buttons, the internal exceptions, `mailto:`), and so does an outside address given to `Enlace`. `frontend/navegador/accesibilidad.test.ts` opens the built site: a footer link, one inside Help and the one in Contact open a new tab, say so in their name and leave the page where it was, and a page in each language has no outside link without it. `frontend/navegador-cuenta/lectura.test.ts` checks the explorer links of a vote.

To add a link to another site, use `<EnlaceAfuera href="https://…">`; never write `target` or `rel` by hand.

## One confirmation sheet, and deleting always asks first

Rule since December 28, 2026: **the site confirms in one single style, and everything that deletes asks before deleting.** Before that date some places asked with the browser's own `window.confirm`, deleting the account had its own box inside the account sheet, and several actions deleted without asking.

**Where it lives.** The sheet is `frontend/components/HojaDeConfirmar.tsx`. It is mounted once, in the page template (`frontend/app/[lang]/layout.tsx`), and any component opens it with `confirmar()` from `frontend/lib/confirmar.ts`, which answers `true` only if the person pressed the button that does it:

```ts
if (!(await confirmar({ accion: t.quitar, texto: t.confirmar }))) return;
```

- `accion` is the label of the button that does it. It says what it does ("Delete photo"), never "OK". Unless `titulo` is given, it is also the title of the sheet.
- `texto` says what happens next: one short sentence or, for deleting the account, the list of what goes and what stays.
- `quedarse` replaces "Cancel" on the button that does nothing. It is used when the action itself is called "cancel" (cancel a challenge, call off a duel, cancel a reply), so that the two buttons never say the same thing.

**How it behaves.** It is a native modal `<dialog>`, like the other sheets, with `role="alertdialog"`: its name is its title and its description is its text. When it opens, the focus goes to the button that does nothing, never to the one that deletes. Tab does not reach the page behind. Escape, the button that does nothing and a tap outside close it without doing anything, and the focus returns to the control that opened it. With "reduce motion" it appears already in place. Its two buttons stay pinned to the bottom, so a long text never pushes them out of view, and it fits a phone 320 px wide. Going to another page answers "no".

**What asks.** For a fan: removing a comment or a post, withdrawing a proposal, canceling a challenge, taking back an answer to a challenge, deleting the photo or a fan-art image, deleting the nickname, the interests, the saved language or the account, "Start over" on the ribbon, deleting the practice votes, discarding what was written and not posted (also when "Cancel" would throw away a reply that already has text), and taking an agent out of the league. For the team: removing a post, rejecting or taking down an image, calling off a duel, canceling an invitation, taking an agent out, opening the league, banning, lifting a sanction, taking a funder off the blacklist, removing a moderator, resetting a nickname, each step of a Clean Count case and closing the final list. Where the team writes a reason first, the question comes after the reason.

**What does not ask.** Switches that the same control turns back with one tap (following a topic, hiding the votes, the Fan Ranking, the public page and its parts, a reaction, each interest), asking for another automatic nickname, taking a notice or a not-yet-cast choice out of view, signing out, and stopping the visit count on the Privacy page, which stays one tap like giving the permission.

**Tests.** `frontend/lib/confirmar.test.ts` reads the source and fails if `window.confirm(` comes back to `frontend/components` or `frontend/app`, if a screen sends a `DELETE` without calling `confirmar()`, or if the sheet is mounted more than once. In a real browser, `frontend/navegador/foro.test.ts` opens the sheet by removing a comment, on a computer and on a 320 px phone: axe, the size of the buttons, Tab, Escape, Enter, "Cancel", the focus back on the control and, only with the button that says so, the removal. The other browser tests answer the sheet with the helpers in `frontend/navegador/confirmar.ts`, which check on every question that it is an alert dialog with a name, a description and the focus on the button that does nothing.

**New questions** go in the `confirmar` section of each dictionary (`frontend/lib/i18n/`), right after `comun`: a short question that says what will be done and what happens next.

## What is already done by hand

- A "Skip to content" link, named regions (header, navigation, main, footer) and a single `h1` per page.
- Visible focus on everything that can be pressed (a 3 px marigold outline), and in Windows high contrast mode.
- Each chart comes with a summary in words and its data in a table (`components/ChartFigure.tsx`).
- The vote sheet is a native `<dialog>`: it traps the focus, closes with Escape, moves the focus to the title at each step and announces the state with `role="status"`.
- One confirmation sheet for the whole site, also a native `<dialog>`: everything that deletes asks there first (see above).
- Sound switched off on arrival, a button to pause animations, and respect for "reduce motion".
- A trends carousel with pause, named buttons and keyboard arrow keys.

## What is still to be checked by hand

- A real screen reader (NVDA on Windows, VoiceOver on iPhone and Mac, TalkBack on Android) through the complete voting flow.
- A real phone: size of touch targets and zoom at 200%.
- Deque's Axe plugin (guided keyboard review) once it is set up. The automatic check in a browser already runs on every change.
