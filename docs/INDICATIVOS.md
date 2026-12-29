# Indicators: where voteRanking lives

In the footer of every page there is a strip, **"Where voteRanking lives"**, that says on which chain and with which wallet the project runs. They are indicators, not sponsorships: they name the technology that is used and nothing more.

Request of December 15, 2026: to indicate that the project lives on XRP Ledger and is signed with Xaman, and to show what comes later as "Coming soon".

## What is shown

| Indicator | Text | Written status | Logo |
| --- | --- | --- | --- |
| XRP Ledger | "Runs on XRP Ledger" | "On the test network (Testnet)" | No. It carries an emblem of its own with the letters XRP, provisional |
| Xaman, with signing connected | "Votes are signed with Xaman" | "On the test network (Testnet)" | No, text only |
| Xaman, with no key configured | "Signing with Xaman" | "Coming soon" | No, text only |
| XRPL EVM Sidechain | "XRPL EVM Sidechain" | "Coming soon" | Official symbol, white version |

Below goes the notice: "The names and logos belong to their respective projects and appear only to show where voteRanking runs. There is no sponsorship, partnership, or affiliation with them."

## The rules

1. **Do not say more than what is true.** Today everything happens on the Testnet, and that is why XRP Ledger says so. While `NEXT_PUBLIC_XAMAN_API_KEY` is missing the site votes in practice mode (nothing goes to the chain), so Xaman appears as "Coming soon"; as soon as the key is set, it changes by itself to "Votes are signed with Xaman". The EVM sidechain is not active (see `MULTICADENA.md`), so it appears as "Coming soon".
2. **The status is written.** "Coming soon" is read; the dotted border and the empty dot only accompany it. Nothing depends on color.
3. **A logo only goes in if its brand kit allows it**, with the official file untouched: no recoloring, cropping, distorting or dimming. That is why what comes later is not painted gray with a filter: the XRPL EVM guide asks not to use colors other than the ones in its files. Its official version is already a single color (white).
4. **No sponsorship.** No text says "official", "partner" or "partnership". Each indicator links to its project's site.

The tests in `frontend/lib/indicativos.test.ts` watch over all four.

## Where each thing comes from

- **XRPL EVM Sidechain.** The file `frontend/public/brands/xrpl-evm-simbolo.svg` is `logo_vector_mini.svg` from the brand kit linked at https://www.xrplevm.org/brand-kit, downloaded on December 15, 2026 and copied without changes (the test compares its SHA-256 fingerprint). The guide on that page says that the logo exists in white or in black, in two variants (symbol and full lockup), and asks to respect the space that the files come with, not to crop it, not to create variations and not to use other colors. The symbol is used with the name written next to it because the full lockup, at the size of the footer, leaves the word "Sidechain" too small to read.
- **XRP.** Ripple wrote in 2018 that no entity has legal rights over the XRP symbol and offered a kit to download it (https://ripple.com/insights/growing-support-xrp-symbol/). **The symbol is not on the site yet**: the kit's file could not be downloaded from the environment where this change was prepared. To add it, that file is needed, exactly as it is; it is not redrawn.
- **Provisional XRP emblem.** While the symbol is missing, XRP Ledger carries an emblem of its own (request of December 15, 2026: a placeholder made here): the cut-paper sheet of the identity (`IDENTIDAD.md`), in turquoise, with the letters "XRP". It is a voteRanking drawing, not the XRP symbol or an imitation of its outline, and the strip's notice says so. It is drawn in `frontend/components/Indicativos.tsx` and is marked as provisional in `EMBLEMA_XRP` (`frontend/lib/indicativos.ts`). When the official file is available: copy it to `frontend/public/brands/` untouched, give `logo` to XRP Ledger and remove `EMBLEMA_XRP` with its note.
- **XRP Ledger and Xaman.** Their names go as text. No published policy on the use of the XRP Ledger logo was found; Xaman publishes its logos, but no written usage rules.

All of this is a good-faith reading of what each project publishes. **A lawyer confirms it before Mainnet**, together with the rest of the legal framework (`docs/legal/`).

## How to add or change an indicator

- The texts live in the dictionaries of the six languages (`frontend/lib/i18n/`, key `indicativos`; see `IDIOMAS.md`): they are changed in all six at once. Like the rest of the translations, they are drafts not yet reviewed by a native speaker. The names of the projects are not translated (`NOMBRES` in `frontend/lib/indicativos.ts`); in each sentence the `{nombre}` marker says where the name goes.
- The list and the status of each one come from `indicativos()` in the same file. The strip is drawn in `frontend/components/Indicativos.tsx` and its styles are in `frontend/app/globals.css`, under "Indicativos".
- To add a logo: copy the official file to `frontend/public/brands/` without modifying it, note here where it came from and what its guide asks for, and record its SHA-256 fingerprint as in `LOGO_XRPL_EVM`.
- When a chain is really activated, its indicator goes from "Coming soon" to active in `indicativos()`, with the name of the network it runs on.
