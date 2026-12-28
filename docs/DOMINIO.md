# Moving the site to voteranking.app

The site was born at `voteranking.vercel.app`. The project's own domain was bought on December 23, 2026 at Cloudflare. This guide says what is tied to the address, in which order it is changed so that nobody is left unable to sign in or to sign, and what happens to the old address.

**The rule:** during the move both addresses work in full. The old one is redirected only once the new one has been tested with the real Xaman.

## What is tied to the address

| What | Where | What happens if it is not changed |
|---|---|---|
| Permission to open Xaman | Xaman console, **Origin/Redirect URIs** | From the new address nobody can connect or sign. **It goes before everything else** |
| Text that the wallet signs (two-signature method) | Reader, `VR_SITE_DOMAIN` | It would name a site where the person is not |
| Share cards and the address written in the footer | Vercel, `NEXT_PUBLIC_SITE_URL` (fixed at build time) | The cards would keep saying and pointing to the old one |
| Help, terms and privacy of the app | Xaman console, the three fields in [LEGALES.md](LEGALES.md) | They keep opening through the redirect |
| Repository link | GitHub, **About**, **Website** | The same |
| Links already shared, comments and the alpha invitation | Out of our hands | They keep opening through the redirect |
| Ads, podiums and memes recorded with the address on screen | Content bank | They have to be recorded again before they are published |

These do not depend on the address: signing in with one signature (it checks the Xaman app, not the domain), the forum bridge (it compares the origin with the domain being visited), the links copied from the site (they use the domain that is open), the reader's reads, the database and the votes.

**What the browser stores does not move from one domain to another.** At the new address each person connects their wallet and signs in again. Their account, their nickname and their votes remain, because they are in the database and on the chain. What is lost: practice votes, the choice made without a wallet, the ribbon arranged without an account, and the sound, animation, style and language settings of anyone who has no account.

## The two domains at the same time

- The reader accepts a **list** of domains. By default they are `voteranking.app` and `voteranking.vercel.app`; `VR_SITE_DOMAIN` changes it, separated by commas, and the first one is the main one.
- The bridge tells the reader which domain the person is on (`X-VR-Sitio`), and the challenge names that one.
- A signature made on one domain does **not** open a session on the other, even if both are on the list. A domain outside the list is never named: the challenge carries the main one.
- If the list contains something that is not a domain, the reader does not start and Render leaves the previous one running.

## The order

1. **Publish this change** and wait for Render to finish.
2. **Xaman**, app console, **Origin/Redirect URIs**: add `https://voteranking.app` on a new line, **without removing** the earlier one.
3. **Vercel**, project, **Settings > Domains > Add Existing**: add `voteranking.app` as the main one and `www.voteranking.app` redirected to it.
4. **Cloudflare**, domain, **DNS > Records**: the records that Vercel shows, in **DNS only** (gray cloud).
5. Wait for Vercel to mark the two domains as valid. `.app` domains only open with https: before Vercel issues the certificate, the browser shows an error.
6. **Vercel, Settings > Environment Variables**: `NEXT_PUBLIC_SITE_URL` = `https://voteranking.app`, with no trailing slash, and **Redeploy** of the latest deployment.
7. **Test on the phone**, at `https://voteranking.app`: connect Xaman, sign in, vote and share a card. Afterwards, connect at the old address too.
8. **Redirect the old one:** Vercel, **Settings > Domains**, `voteranking.vercel.app`, **Edit**, **Redirect to** `voteranking.app`, temporary (307).
9. **Xaman**: change the three addresses in [LEGALES.md](LEGALES.md). **GitHub**: change **Website**.

If something fails before step 8, the old address keeps working the same way. If it fails afterwards, removing the redirect is enough.

## The old address

- The redirect keeps the path and whatever follows it: `/en/topic/...` opens the same page on the new domain. This has to be checked with a long link when the redirect is switched on. If the dashboard does not allow redirecting the Vercel address, it is done in `next.config.mjs` with a rule for that domain.
- PR previews have other addresses and are not redirected.
- Anyone who is in the middle of signing when it is switched on will have to start again.
- One week later, if there are no problems: make it permanent (308), remove the old address from Xaman and leave only `voteranking.app` on the reader's list.
- The project keeps `voteranking.vercel.app`: the redirect is never removed, so that old links keep opening.

## Later, not yet decided

- The project's email on the domain.
- A subdomain for the fans' images ([IMAGENES.md](IMAGENES.md)).
