# Indicators: where voteRanking lives

In the footer of every page there is a strip, **"Where voteRanking lives"**, that says on which chain and with which wallet the project runs. They are indicators, not sponsorships: they name the technology that is used and nothing more.

Request of December 15, 2026: to indicate that the project lives on XRP Ledger and is signed with Xaman, and to show what comes later as "Coming soon".

## What is shown

| Indicator | Text | Written status | Logo |
| --- | --- | --- | --- |
| XRP Ledger | "Runs on XRP Ledger" | "On the test network (Testnet)" | Official symbol, white version |
| Xaman, with signing connected | "Votes are signed with Xaman" | "On the test network (Testnet)" | Its own icon |
| Xaman, with no key configured | "Signing with Xaman" | "Coming soon" | Its own icon |
| Each other wallet that is open to everyone | "Also with" and its name | "From a computer, on the Testnet" | See "Wallets" |
| Each wallet on hold | Its name | "Under maintenance" | See "Wallets" |
| XRPL EVM Sidechain | "XRPL EVM Sidechain" | "Coming soon" | Official symbol, white version |

The other wallets come from what the server answers, never from a list written in the site: while none is open, the footer names only Xaman ([OTHER_WALLETS.md](OTHER_WALLETS.md), section 4).

Below goes the notice: "The names and logos belong to their respective projects and appear only to show where voteRanking runs. There is no sponsorship, partnership, or affiliation with them."

## The rules

1. **Do not say more than what is true.** Today everything happens on the Testnet, and that is why XRP Ledger says so. While `NEXT_PUBLIC_XAMAN_API_KEY` is missing the site votes in practice mode (nothing goes to the chain), so Xaman appears as "Coming soon"; as soon as the key is set, it changes by itself to "Votes are signed with Xaman". The EVM sidechain is not active (see `MULTICADENA.md`), so it appears as "Coming soon".
2. **The status is written.** "Coming soon" is read; the dotted border and the empty dot only accompany it. Nothing depends on color.
3. **A logo goes in if its project publishes it and doesn't forbid using it**, with the official file untouched and the notice of no affiliation. If its rules forbid it, or ask for permission first, the name goes as text. Decision of January 2, 2027; until then, a logo also needed written usage rules. Untouched means no recoloring, cropping, distorting or dimming. That is why what comes later is not painted gray with a filter: the XRPL EVM guide asks not to use colors other than the ones in its files. Its official version is already a single color (white).
4. **No sponsorship.** No text says "official", "partner" or "partnership". Each indicator links to its project's site.

The tests in `frontend/lib/indicativos.test.ts` watch over all four.

## Where each thing comes from

- **XRPL EVM Sidechain.** The file `frontend/public/brands/xrpl-evm-simbolo.svg` is `logo_vector_mini.svg` from the brand kit linked at https://www.xrplevm.org/brand-kit, downloaded on December 15, 2026 and copied without changes (the test compares its SHA-256 fingerprint). The guide on that page says that the logo exists in white or in black, in two variants (symbol and full lockup), and asks to respect the space that the files come with, not to crop it, not to create variations and not to use other colors. The symbol is used with the name written next to it because the full lockup, at the size of the footer, leaves the word "Sidechain" too small to read.
- **XRP Ledger.** The file `frontend/public/brands/xrpl-symbol-white.svg` is `XRP Ledger - Symbol - White.svg` from the XRPL Brand Kit linked in the footer of https://xrpl.org, downloaded on December 30, 2026 and copied without changes (the test compares its SHA-256 fingerprint). It replaces the provisional emblem with the letters "XRP" that voteRanking had drawn on December 15. What the kit's guide ("XRP Brand Design System", 2026, sections 2.1 to 2.4) says:
  - the X symbol stands for both the XRP Ledger and XRP, so there is no separate symbol for the currency;
  - it must not be manipulated or recreated;
  - it goes in black or in white: white on dark backgrounds, which is the whole site;
  - it is at least 20 px high, with a clear space of a quarter of its height on every side.

  The guide does not say who may use the symbol. That is why the notice of "no sponsorship" stays, and why the symbol goes only where it names the network.
- **Xaman and the other wallets.** See the next section.

All of this is a good-faith reading of what each project publishes. **A lawyer confirms it before Mainnet**, together with the rest of the legal framework (`docs/legal/`).

## Wallets

Read on January 2, 2027, on each project's own pages.

| Wallet | What it publishes | What it says about using it | Here |
| --- | --- | --- | --- |
| Xaman | "Logos and Icons", linked from https://xaman.app/developers, and the repository https://github.com/XRPL-Labs/Xaman-Branding | Nothing for or against | Its icon |
| Xyra | A partner kit: https://www.xyra.now/integrate and https://www.xyra.now/press | Yes, with rules: the files as they are, a clear space of half the icon's height, the light logo on dark backgrounds, the name as "Xyra" or "Xyra Wallet", and never suggest that it reviewed or endorsed the app | Its icon |
| Crossmark | A media pack: https://docs.crossmark.io/branding | The page sets no rules. Its terms (https://docs.crossmark.io/terms) ask for written permission for any commercial use of its marks | Its icon, while the project has no income. **Look at it again before Mainnet** |
| Joey | Nothing to download | Its terms (https://joeywallet.xyz/terms-privacy, section 3) ask for written permission. Its docs say to use the name, "Joey Wallet" or "Joey", on buttons, and to write to them for logos | Its name |
| MetaMask | Logos at https://metamask.com/assets | Its terms (https://metamask.com/terms-of-use, section 7.3) ask for written permission | Its name |
| GHOSTSIG | No kit | Nothing | Its name |

- **The icon that the extension itself hands over.** Joey (Wallet Standard) and MetaMask (EIP-6963) give the page their own icon so that it can show it in the list of wallets. Those standards exist for that. When the extension is installed, that icon goes in the window to connect, in the account and in the vote, and nowhere else: the announcement and the footer carry the name. It isn't a file of ours and it isn't stored. It is data from outside, so it only enters as an image (`<img>`), only if it is a `data:image/…` written right there, and up to 200,000 characters (`lib/wallets/otras/icono.ts`). If it doesn't arrive, the name stays.
- **Xaman's file.** `frontend/public/brands/wallets/xaman.png` is the 512 px icon of its repository (commit `f6f8c581`), only made smaller, to 96 px. The test compares its SHA-256 fingerprint.
- **Xyra's file.** `frontend/public/brands/wallets/xyra.svg` is `xyra-icon.svg` of its brand kit, without changes. The kit came by hand on January 2, 2027, and its README repeats the rules of the table. The drawing takes 235 x 190 of the file's 300 x 300, so the file brings some of the clear space with it. The test adds what each place leaves around it and compares it with half the icon's height.
- **Crossmark's file.** `frontend/public/brands/wallets/crossmark.png` is `secondary_128x128.png` of its media pack, without changes: dark lines on a light square. The pack calls it 128 and it measures 512 px. The primary one is dark blue and purple, it gets lost on our background, and it weighs seven times more. The plain one is a black outline, which can't be seen here.
- **Always next to the written name**, with an empty alternative text so that a screen reader doesn't say it twice. Without a logo, the window draws its own sketch of where the wallet lives, which is not a brand.
- **To add a wallet's logo:** copy the official file to `frontend/public/brands/wallets/`, write its size and its fingerprint in `LOGOS` (`lib/wallets/otras/logos.ts`), and update the table.

## Where the XRP Ledger symbol goes

Decision of December 30, 2026: three places, always next to the written name, to help people recognize the network they will see in their wallet and in the explorer.

| Place | Height | File |
| --- | --- | --- |
| The strip in the footer | 28 px | `components/Indicativos.tsx` |
| The word "XRPL" in the wallet guide | 30 px | `components/Diagramas.tsx` (`IconoDePalabra`) |
| "See your vote on the ledger", when the vote is confirmed | 20 px | `components/VotoEnLaCadena.tsx` |

- They all use `components/SimboloDeXrpl.tsx`. The heights are in `LUGARES_DE_XRPL` (`lib/indicativos.ts`) and the clear space in `app/globals.css`; the test checks both against the guide.
- The image has an empty alternative text in the six languages, because the name is written next to it and a screen reader would say it twice.
- It doesn't go on the Support page (next to a payment it would look like an endorsement), in the header, in the images for sharing, or on each row of a list of votes.

## How to add or change an indicator

- The texts live in the dictionaries of the six languages (`frontend/lib/i18n/`, key `indicativos`; see `IDIOMAS.md`): they are changed in all six at once. Like the rest of the translations, they are drafts not yet reviewed by a native speaker. The names of the projects are not translated (`NOMBRES` in `frontend/lib/indicativos.ts`); in each sentence the `{nombre}` marker says where the name goes.
- The list and the status of each one come from `indicativos()` in the same file. The strip is drawn in `frontend/components/Indicativos.tsx` and its styles are in `frontend/app/globals.css`, under "Indicativos".
- To add a logo: copy the official file to `frontend/public/brands/` without modifying it, note here where it came from and what its guide asks for, and record its SHA-256 fingerprint as in `LOGO_XRPL_EVM`.
- When a chain is really activated, its indicator goes from "Coming soon" to active in `indicativos()`, with the name of the network it runs on.
