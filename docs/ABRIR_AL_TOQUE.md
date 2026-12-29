# Opening at a tap: every link responds right away

A topic page is built on the server on each visit (on December 24, 2026, 1.4 seconds on a good network). Meanwhile nothing happened: it looked as if the tap had not worked.

Request of December 24, 2026: find how to make the app and the whole cycle faster. Afterwards it was set that speed and reliability come first, because they improve the experience of whoever uses the site.

## What is seen

| When | What happens |
| --- | --- |
| On the tap | The link pulses, on the next frame (`a:has(> .en-camino)`) |
| At 12 hundredths of a second | If the page has not arrived yet, its silhouette appears. A topic has its own; the other pages share another one |
| On arrival | The silhouette goes away on the same frame in which the page appears |
| After 8 seconds without arriving | The silhouette is removed and the previous page can be used again. The link stays marked |

- **A page that was already ready shows no silhouette**: it arrives sooner.
- **Another view, another season or an anchor of the same page** only mark the link. What is already visible is not covered.
- The silhouette goes on top and moves nothing: whoever changes their mind and goes back finds the page where it was. The header, the bottom bar and the sheets stay in front.
- The screen reader hears "Loading…". With animations paused, nothing pulses.

**Why not `loading.tsx`.** It is what Next offers for this, but it answers the page in pieces: a topic that does not exist would say 200 instead of 404, and whoever arrives without JavaScript would see the silhouette and not the topic.

## The first tap

On a slow phone the page is visible before its program loads, and a tap during that time was lost. Decided on December 27, 2026: **the tap is saved and answered when loading finishes**. It applies to "Connect wallet" and to "Vote" on the table.

- A minimal script in `<head>` notes the tap; each part, on loading, replays its own (`lib/toqueGuardado.ts`, `components/useToqueGuardado.ts`).
- **Only one is saved, the last one.** Tapping three times is asking for it once, and if the button already responded, the saved tap is deleted: two signatures never come up.
- "Connect wallet" waits to know who is signed in. Whoever had already signed in does not connect again.
- "Vote" only opens its sheet. If there was a vote halfway through signing, that one goes first.
- After 30 seconds it is forgotten: the person has already moved on to something else.
- While it loads, the button does not change its appearance.

## The next topic, ready during the party

With the vote counted, the sheet invites the fan to other topics. While the party lasts, the first one on that list is requested in advance (`components/Precarga.tsx`), and when it is tapped it is already there.

- It is requested 2.5 seconds after confirming. Not before: the page refreshes with the new vote, and that refresh empties what Next had ready. There is a second refresh at 17 seconds, so it is checked again every 5 until 45; if it is still ready, nothing is requested.
- **An old count never stays.** If on arrival the copy is more than 15 seconds old, the page is requested again silently.
- With data saver on, or on a 2G network, nothing is requested in advance.
- It costs one more page per vote. It counts no vote and does not ask about the wallet.

**From the bar** ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), "Next topic" opens the vote sheet without changing pages. What that sheet needs is requested during the party, again when the guide points to it and again when the finger comes close (`components/useAdelantarVoto.ts`): it is valid for 15 seconds. Before, when the finger came close the topic that had just been voted on was requested and not the next one.

## What is not requested in advance

Next requests the page of each link as soon as the link is on screen. Decided on December 29, 2026: **the pages almost nobody opens from there wait until the finger, the pointer or the focus comes close** (`EnlaceAlTocar`, in `components/Idioma.tsx`). They are Help, Terms, Privacy, the wallet guide, the rest of the site's list and the way back to the home page. Trove, the topics and the bottom bar are still requested in advance.

With it, a topic page downloads 21 KB less of data the first time and the Jury Room 39 KB less. With data saver on, or on a 2G network, coming close requests nothing either: the page is requested on the tap.

## A topic page requests everything at once

Before, it waited for the topic's details and then requested the rest. Now everything goes out together. Only a season requested in the address (`?season=`) waits for the details, which say whether it exists.

## Where it is

| File | What it does |
| --- | --- |
| `lib/abrir.ts` | The timings, which silhouette applies and when a copy is old. It is tested in `abrir.test.ts` |
| `components/AbrirAlToque.tsx` | The link's mark and the silhouette |
| `lib/toqueGuardado.ts`, `components/useToqueGuardado.ts` | The first tap: saving it and answering it |
| `components/Idioma.tsx` | `Enlace` carries the mark: all internal links have it |
| `components/Precarga.tsx` | The page of the next topic |
| `components/useAdelantarVoto.ts` | The sheet for voting in the next topic |
| `navegador/abrir.test.ts` | In a real browser: it responds right away, it does not trap, 404 is still 404 |

The buttons that navigate without being links (the search box, The Galaxy) do not carry the mark yet.
