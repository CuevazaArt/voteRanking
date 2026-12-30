# The QR code inside each vote

> Written on December 26, 2026 as a trial of two forms. **On December 28 one was chosen: the QR in bits.** **On the site it is on for everyone since December 29, 2026.** In the code it comes **switched off by default**, and it is Testnet only. It sits on top of the [art of each vote](ARTE_DEL_VOTO.md). Switching it on or off is a decision for whoever administers the project, and it can change at any time.

On December 26 the request was for a QR pointing to the project's site inside each vote, wherever it fits, so that the links to the network can be seen at a glance. There were two ways to write it, and it was decided to try both for a while, measure them and keep the one that worked best. For the painted QR the marigold background was chosen.

**How the trial ended.** On December 28, a vote with the trial switched on (best-fruit, Banana) carried the QR in letters. In Xaman, on Android, it came out distorted: the half blocks and the spaces do not have the same width, and a software decoder (OpenCV) could not read it in the screenshot. That same day a single form was chosen, the one with the large portrait and the small QR on marigold. That is the form in bits.

Since then **every vote with a QR carries it in bits**. The form in letters is no longer written, but what was left on the network cannot be erased: that vote is still read and Trove still shows it (section 7).

## 1. How the QR is carried

The QR measures 21 x 21 small squares, the smallest size there is, and leads to `voteranking.app/B`.

- **It travels in a third note (memo) of the payment**, `voteRanking/qr/v1`: its 441 squares, one bit each, row by row (56 bytes; with its wrapper, 79).
- **The art is the usual one**, in its note `voteRanking/art/v1`, plain text only: the portrait almost whole, with two fewer lines than without a QR, and its tagline.
- **It looks like a QR where someone paints it**: in Trove. In the wallet, when signing, the third note is letters and digits.

This is the art note (Banana); the QR note goes separately:

```
          I voted for Banana
       What is the best fruit?
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
                    =
                   ;,,
   ,             =@@@@@           ,
,BANAN,         @@@@@@@        ,ABA"N;
ANA"BANAN,     ,@@@@@@@     ,ABAN=;ANA
 BANANABANANA,,]@@@@@@@,,BANANABANANA
   ...doce renglones más de retrato...
It comes in its own wrapper and never
 lets you down. The lunchbox's loyal
               friend.
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
voteRanking.app  season 1  2026-12-28
```

**Why the address is in capital letters.** A QR has a short alphabet of capital letters, digits and a few symbols, which takes less space. `HTTPS://VOTERANKING.APP/B` is 25 characters long, exactly what fits in a 21 x 21 QR. With one more character, or in lowercase, the QR grows to 25 x 25.

**Why it leads to `/B` and not to the home page.** To know which visits the QR brought (section 5). `/B` is not a page: it sends the visitor to the home page.

## 2. The rules

The rules of the art stay the same, and there is one more:

1. **The count does not change.** The reader only reads the note `voteRanking/v2`, which goes first and is not touched.
2. **The vote never fails because of this.** If the piece does not exist, does not fit or something breaks, the vote is requested with the usual art if that wallet has it switched on, and otherwise on its own (`WalletRequests._art`).
3. **Only our own pieces**, made in advance. Nothing written by fans.
4. **Testnet only.**
5. **The QR can only lead to voteranking.app.** On startup, the reader reads the QR from the file (`qr_del_voto.read_url`) and, if it does not say `HTTPS://VOTERANKING.APP/...`, it is not used. When it reads a vote from the chain for Trove, it only returns a QR identical to ours: Trove never paints a QR that leads anywhere else, even if someone writes one in their own payment.
6. **Switched off by default** in the code (section 4). On the site it is on for everyone.

## 3. How much fits and how much it fills

The notes of a payment cannot exceed 1,024 bytes in total ([ARTE_DEL_VOTO.md](ARTE_DEL_VOTO.md), section 4). There is one piece for each of the 393 possible votes (`indexer/voteranking_indexer/arte_del_voto_qr.json`):

| | Notes together, out of 1,024 | The art text |
| --- | --- | --- |
| Art without QR | from 961 to 1,024; 1,011 on average | from 907 to 952 bytes free |
| Art with QR | from 953 to 1,024; 1,012 on average | from 786 to 873 bytes, plus the 79 of the QR note |

- The proper portrait drops from 17 lines to no fewer than 15. Seven long names without a drawing of their own (Visual Studio Code and six categories) no longer fit in large letters: they go in spaced capital letters inside the same frame.
- The QR uses the pattern that the library chooses: in bits they all weigh the same, 56 bytes.

`indexer/tests/test_qr_del_voto.py` checks that each vote has its piece, that it also fits when the vote is moved, how much it fills, and that the size is the one given by the network's official encoder.

## 4. How it is switched on

With the reader's variable `VR_QR_DEL_VOTO`, on the server. It is not in the server's configuration file, the same as the art's variable. **On the site its value is `1` since December 29, 2026:** every vote made on the site carries the QR. Until that day only one test wallet did.

| Value | What happens |
| --- | --- |
| empty or not set | The default. Switched off: nothing changes. |
| one or more wallets, separated by commas | The votes of those wallets carry the art with its QR in bits. |
| `1` | All votes carry it. This is how the site runs today. |

- **There is no need to switch on the art as well.** A wallet with QR carries its art even if `VR_ARTE_DEL_VOTO` is empty. If both variables name the wallet, the QR wins.
- Like the art, it only goes when the server requests the signatures (`VR_XAMAN_API_SECRET`).
- **Whoever signs in by voting** (their first vote, with one signature, [CUENTA.md](CUENTA.md)) is not on any list: their wallet is not known until they sign. That vote carries a QR only when it is on for everyone.

## 5. What is measured

With our usual [own measurement](MEDICION.md): only from those who said yes, with no IP address and no wallet, deleted after 90 days. **There are no events of its own and no changes in the database**: the same events carry the form of the QR at the end of their detail. With a single form, that ending no longer compares two: it tells the votes with a QR apart from the rest.

| Event | Detail in a vote with QR | What it says |
| --- | --- | --- |
| `vote_open` | `qr-bits` | The signature request is ready, with QR. (Without a detail it still means "the vote sheet was opened".) |
| `vote_signed` | `free-bits`, `move-bits`, `paid-bits` | It was signed. |
| `vote_failed` | `cancelled-bits`, `late-bits`, `rejected-bits`, `error-bits` | It did not arrive, and at which step. |
| `vote_free` / `vote_paid` | `free-bits`, `paid-bits` | The chain confirmed it. |
| `page_view` | path `/B` | Someone arrived through the QR of a vote. |

Votes without a QR are measured as always, without that ending. A query that looks for `detail = 'free'` does not see the votes with a QR: use `detail LIKE 'free%'` instead. What was measured with the letters while the trial lasted (`-letters`, path `/A`) stays in the database until it reaches its 90 days.

**The visit through the QR.** `voteranking.app/B` sends the visitor to the home page, in the language of the person arriving ([IDIOMAS.md](IDIOMAS.md)), with a mark (`?qr=b`, `middleware.ts`). The page sets the mark aside in memory, cleans the address and, if the person already accepted the measurement or accepts it during that visit, counts one view of the page `/B`. If the person does not accept, nothing is counted and nothing is stored. **`/A` keeps working the same way**: it is the address of the QR in letters that was left written on the network.

To read it in the database:

```sql
-- Votos con QR: cuántas solicitudes quedaron listas, cuántas se firmaron y cuántas se cancelaron
SELECT right(detail, position('-' in reverse(detail)) - 1) AS forma,
       count(*) FILTER (WHERE name = 'vote_open')   AS listas,
       count(*) FILTER (WHERE name = 'vote_signed') AS firmadas,
       count(*) FILTER (WHERE name = 'vote_failed' AND detail LIKE 'cancelled-%') AS canceladas
FROM measure_events
WHERE detail ~ '-(letters|bits)$'
GROUP BY 1;

-- Visitas que trajo el QR
SELECT path, count(*) AS vistas, count(DISTINCT visitor_hash) AS visitantes
FROM measure_events WHERE name = 'page_view' AND path IN ('/A', '/B') GROUP BY path;
```

The fact that a vote carries a QR is also recorded on the chain, with or without permission to measure: the payment has a note `voteRanking/qr/v1`.

### What this data does not say

- **Who scans when signing.** At that moment the QR is on the same phone that would scan it, and in the wallet it does not even look like a QR.
- **Much, with few fans.** With the first guests the numbers will be small, and only those who accepted the measurement count.
- **An advantage from the visit.** The QR is seen painted in Trove, which only shows a person's own votes. Until it appears in something that gets shared, almost nobody else will see it: the visits through `/B` will be few.

## 6. Where it is seen

- **In Xaman, when signing.** The second note is the art, plain text only. The third, the QR, comes out as lines of letters and digits. It has not been seen on a phone (section 9).
- **In Trove**, under "See the art in this vote" (`components/ArteDelVoto.tsx`): the large drawing and, below it, **the small QR painted with real squares, in the ink color on a marigold background**, with a label beside it: "Scan to open", "voteRanking.app" and "Painted from the QR note written with this vote." The QR has two squares of empty margin on each side and is never smaller than 132 px per side, which makes squares of more than 5 px; on a phone 360 px wide the QR and its label fit side by side. The reader tells Trove that the vote has a QR and passes it the bytes (`GET /votes/{chain}/{tx}/art`, field `qr`).
- **In an explorer**, like any note.

## 7. The form in letters, which is no longer written

While the trial lasted, the votes of the test wallet alternated between two forms. The other one was `letters`:

- The QR went **inside the art text**, drawn with half blocks (`▀ ▄ █`): eleven lines of 21 characters, to the right of a small 15 x 11 portrait, with no tagline. It took 549 bytes.
- The art was no longer ASCII only, so it traveled in a different note: `voteRanking/art/v2`.
- It led to `voteranking.app/A`.

**Why it was dropped.** It looked like a QR in the wallet only if the wallet draws the half blocks with the same width as the other characters. Xaman's font (Ubuntu Mono Bold) includes the full block `█` but not the half blocks: another font on the phone supplies them. On the test phone they came out with a different width and the QR ended up distorted.

**What is kept, and why.** There is one vote written this way on Testnet (December 28, 2026, best-fruit, Banana), and what is written on the network is not changed:

- The reader **still reads it**: it recognizes the note `voteRanking/art/v2` by the lines of that QR, which are still in the pieces file (`letters.rows`), and tells Trove where the QR is.
- **Trove still paints it** in the exact place that its characters occupy, with real squares on marigold, without depending on how each font draws the half blocks.
- **`voteranking.app/A` still opens the home page.**
- Its tests use the text of that vote exactly as it was written (`indexer/tests/test_qr_del_voto.py`, `frontend/lib/pruebas/votoEnLetras.ts`).

What was removed: building notes in that form, alternating between the two, and the 393 pieces in letters, which were no longer needed. Testnet is reset from time to time and erases what was written; when that vote no longer exists, the reading of `letters` can be removed too.

## 8. How the pieces are rebuilt

With `herramientas/arte/arma_qr.py` (its [README](../herramientas/arte/README.md)), by hand, when the catalog, a drawing or the address of the QR changes. It needs the same as the art workshop, plus `qrcode`. A new candidate without a piece gets its votes with the usual art, or without art.

## 9. What is still to be checked

- **A real vote with the QR in bits.** The only vote with a QR that has been signed carried letters. Still to be seen: in Xaman, how the third note comes out and how much the signing screen grows, and in Trove, the painted QR of a real vote.
- **A real camera.** The readings were made with two software decoders (ZXing and OpenCV) on 24 simulated photos of the QR painted as in Trove: 24 and 23 out of 24.
- **A payment with three notes in each explorer.**
- **Trove in a browser.** Its browser tests run only on GitHub (`navegador-cuenta/estado.test.ts`, `navegador/qr.test.ts`) and save screenshots.

## 10. What was not done, and what is still to be decided

- **The vote card with its QR.** That is where others would see it. It is not built.
- **The names** `voteRanking/qr/v1` and the address `/B` were created for the trial. On Testnet nothing stays forever: the network is reset and erases it. What is written on Mainnet does stay, and a QR written there makes it necessary to keep alive the address it leads to. Before Mainnet it is worth deciding whether the QR leads to `/B` or to another address.

## 11. Code

- Reader: `indexer/voteranking_indexer/qr_del_voto.py`, the pieces in `arte_del_voto_qr.json`, the form in `xaman.py` (`_art`, `vote_qr` in the response), the reading in `api.py`, the switch in `config.py`. Tests: `tests/test_qr_del_voto.py`.
- Site: `frontend/lib/qrDelVoto.ts` (with tests), `components/ArteDelVoto.tsx`, `components/VoteSheet.tsx` (the form in what is measured), `components/Medicion.tsx` and `middleware.ts` (the arrival through the QR).
- Workshop: `herramientas/arte/qr.py` and `arma_qr.py`.
