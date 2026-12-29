# Sharing on social networks

> **Today's words:** since December 24, 2026 the site uses the words in [GLOSARIO.md](GLOSARIO.md). What this document calls a "ranking" when it is voted on is now a **topic**, and the "community" that groups content is now a **galaxy**.

Every ranking, every candidate and every vote has buttons that take its link to social networks and messengers. The networks that can already be served appear with their color, their logo and their name; the ones that cannot be served yet appear in gray, logo included, with "Not from the web yet" written on them ("Aún no desde la web" in Spanish): this does not depend on the site, but on the fact that those networks do not take links from a web page.

Request of December 15, 2026: official buttons, with the networks already supported in bright colors and the ones that will come later in gray. Later, on learning that the brand guides ask not to recolor the logos, it was decided to make them gray anyway.

## Where they appear

| Place | What it shares |
| --- | --- |
| Header of each ranking, "Share" button (one tap) | The link of the ranking |
| The theater on the home page and its ribbon, next to the Jury Room button (one tap) | The link of that contest's ranking |
| Trove, in the fan's votes, "Share" button on each favorite (one tap) | The "I voted" page of that favorite; if it climbed since the last visit, the text says so |
| The Galaxy, the map, "Share" button (one tap) | The link of the view being looked at (center and filters), with the home page card |
| Each candidate: a button in plain view inside its vote sheet, next to the Jury Room button (`CompartirYForo.tsx`, December 23, 2026). It is no longer repeated in every row (December 28, [PUERTAS.md](PUERTAS.md)) | The link of the ranking, with a text that names the candidate |
| Vote sheet, after voting: the "What's next" button, which opens the phone's menu with the image, or the networks | The "I voted" page of that vote (`/vote/…`) |
| Each comment, "Share" button, and its own page | The comment's page (`/topic/…/comment/{id}`), with its screenshot as the preview (docs/COMENTARIOS.md) |
| Each piece and each season seal, in the tabs of `/trove` | The ranking that made the piece grow, or `/trove/missions` if the fan's votes are hidden. The card is drawn with the fan's session (docs/MISIONES.md) |

All of those places show the same thing (`PanelDeRedes` in `frontend/components/Compartir.tsx`): "Share with image" (the phone's menu, if the browser has it), "Copy link", "Save image", the network buttons and a short notice.

## Sharing in one tap

Request of December 21, 2026 (points 6, 7 and 51 of the alpha review): that the button be easy to understand, that the image can be sent, and that there be a button for quick sharing, with a short text for social networks and a link back to the site.

- **On the phone** (a touch screen with a share menu), the button opens the system menu with the image, the text and the link already in place. Next to it stays "More ways to share", with the networks. Through that menu the image also reaches Instagram, TikTok or LINE if they are installed, without using their programs; in the sheet they stay gray as "Not from the web yet".
- **On the computer**, the button copies the link, says so, and opens the sheet with the networks.
- **Fallbacks:** if the browser does not accept images in the menu, the link is shared; if the image takes more than 2.5 seconds, sharing goes ahead without it; if the browser no longer accepts the tap, it asks for another one; if the menu fails, the sheet opens. "Save image" downloads the card so it can be uploaded by hand. If the person closes the menu, the site does not insist.
- **The link back is not lost:** when the image goes along, the link travels inside the text, because several apps ignore the address field when a file arrives. In addition, every card has the site's address written at the bottom (`sitioALaVista`, taken from `NEXT_PUBLIC_SITE_URL`), in case the image travels alone.
- The image is requested when the person approaches the button, not when the page opens: it does not spend the data of someone who is only looking.

The logic is in `frontend/lib/compartirRapido.ts`, with its tests; `frontend/navegador/compartir.test.ts` runs through it in Chromium with a fake menu.

**The texts were chosen on December 21, 2026.** On voting: "I back Tea. Who's with me?" (`voto.hoja.compartir`). On climbing: "Tea just climbed to 2nd. One more vote?" (`compartir.textoSubio`). From the map: "Look what's voted on here." (`compartir.textoMapa`).

**The fan's avatar** is not in this part yet: it arrives with the account, which is built separately. When it exists, its card will be another image address and it comes in through the `imagen` property of `BotonCompartir` and `PanelDeRedes` (today the map uses it); nothing else changes. That card must use the avatar and the nickname, never the wallet.

Still to do: test it on real phones (iPhone and Android) and see what each app does with the image and the text.

## Which networks and why

| Network | Status | Link used | Is it in their documentation? |
| --- | --- | --- | --- |
| WhatsApp | Active | `https://wa.me/?text=…` | Yes: https://faq.whatsapp.com/5913398998672934 |
| X | Active | `https://x.com/intent/tweet?text=…&url=…` | Yes: https://docs.x.com/x-for-websites/post-button/guides/web-intent |
| Telegram | Active | `https://t.me/share/url?url=…&text=…` | Yes: https://core.telegram.org/widgets/share |
| Facebook | Active | `https://www.facebook.com/sharer/sharer.php?u=…` | No. It is the commonly used link. What Facebook documents is its "Share Dialog", which requires registering an app (`app_id`) |
| Reddit | Active | `https://www.reddit.com/submit?url=…&title=…` | It could not be checked: Reddit's pages could not be read from the environment where this change was prepared. It is the commonly used link |
| Threads | Active | `https://www.threads.com/intent/post?text=…&url=…` | Yes: https://developers.facebook.com/docs/threads/threads-web-intents |
| Bluesky | Active | `https://bsky.app/intent/compose?text=…` | Yes: https://docs.bsky.app/docs/advanced-guides/intent-links (300 characters at most: the text is trimmed so that the address fits whole) |
| Instagram | In gray: "Not from the web yet" | It has no link for sharing from a web page | It only takes images or video from its app |
| TikTok | In gray: "Not from the web yet" | It has no link for sharing from a web page | It only takes video or images from its app, with its kit |
| LINE | In gray: "Not from the web yet" | It has one (`https://social-plugins.line.me/lineit/share?url=…`) | Yes, but using it means accepting LINE's terms and placing its official icon untouched. It is a pending decision |

Two other networks were left off the list: one requires loading its program, an app key and prior approval from the brand, and for the other no link for sharing was found.

The Facebook and Reddit links are recorded as `documentado: false` in `frontend/lib/redes.ts`. On December 21, 2026 the links were opened in a desktop browser, signed out and without posting anything: WhatsApp and Telegram show the text and the link; X, Threads and Facebook ask to sign in and keep the link in the address (X and Threads keep the text too); Bluesky opens, but without a session the message cannot be seen. Reddit could not be checked. Each button still has to be tapped while signed in and on a phone.

## The rules

1. **A button is an ordinary link.** The site loads no programs, images or widgets from any network. No network knows that someone visited voteRanking until that person taps a button. The links open in another tab with `rel="noopener noreferrer"`.
2. **Only the network that works today goes in color.** The rest goes in gray, with "Not from the web yet" written on it. The gray accompanies; the status is read (the same as in `INDICATIVOS.md`).
3. **The name is written, next to the logo.** The logo is decorative (what is read is the name). See the next section.
4. **The color is the network's own and what goes on top of it can be read.** Each pair of color and ink meets AA contrast (4.5 to 1). The black buttons (X and Threads) have a light border so that they show on the night background.
5. **No sponsorship.** No text says "official", "partner" or "partnership". The notice under the buttons says that the names belong to their owners and that there is no affiliation.

The tests in `frontend/lib/redes.test.ts` watch over all five.

## Logos

Each button carries its network's logo next to the name. On the active ones it takes the color of the button's ink (white or night, over the network's color). On the ones that are waiting it is gray, like the rest of the label.

**Decision of December 15, 2026:** show the logos in gray anyway, even though several brand guides ask for the opposite (table below). Painting a logo gray, or in a color that is not the one in its official files, **goes against what WhatsApp, Facebook, Bluesky, TikTok and LINE, among others, ask for**. It is noted for the **lawyer's review before Mainnet**, together with the rest of the legal framework (`docs/legal/`). If the lawyer asks for it, removing the logos means deleting `LogoDeRed` in `frontend/components/Compartir.tsx`.

### Where they come from

They do not come from each brand's official kits: several ask to accept their terms before downloading, and accepting terms is a step for whoever administers the project. They come from **Simple Icons 16.41.0** (npm package `simple-icons`, downloaded on December 15, 2026). The collection is published under CC0-1.0 and does not ask to accept anything in order to use it. Its own notice (the package's `DISCLAIMER.md`) says that the brands still belong to their owners, that CC0 does not mean that every icon is covered by it, and that it asks whoever uses them to obtain each brand's permissions. None of the ten entries carries a license of its own in the package's data.

The files are untouched in `frontend/public/brands/social/`:

| Network | File | SHA-256 fingerprint (first 12) |
| --- | --- | --- |
| WhatsApp | `whatsapp.svg` | 8fb209a53a61 |
| X | `x.svg` | 693e68863ece |
| Telegram | `telegram.svg` | 147fd8f8923e |
| Facebook | `facebook.svg` | b06d18d844ed |
| Reddit | `reddit.svg` | 00e5008d5656 |
| Threads | `threads.svg` | 3511f687f9a5 |
| Bluesky | `bluesky.svg` | 49752973164f |
| Instagram | `instagram.svg` | f53af2d1fc52 |
| TikTok | `tiktok.svg` | 6f54ac8d325f |
| LINE | `line.svg` | b62430462354 |

The site does not request those files: it draws their path in the page (`frontend/lib/logosDeRedes.ts`), in the color of the text, so that the gray and the high-contrast mode work. The test in `frontend/lib/redes.test.ts` checks that each file still has its fingerprint and that each path is exactly the one in its file.

They are single-color versions drawn by the Simple Icons community, not the files from the kits: they may differ from the official logo in details (Instagram and TikTok, for example, have official versions in color).

### What each brand guide says

Read between October and December 2026:

| Network | What its brand guide says | Source |
| --- | --- | --- |
| WhatsApp | Do not modify the colors of the logo | https://www.meta.com/brand/resources/whatsapp/whatsapp-brand/ |
| Facebook | Do not recolor; use it whole and unaltered | https://www.meta.com/brand/resources/facebook/logo/ |
| Threads | A short guide; it says that more detailed rules will come | https://www.meta.com/brand/resources/threads/ |
| X | The kit gives no explicit color rules | https://about.x.com/en/who-we-are/brand-toolkit |
| Telegram | It allows using its logo on a site's own "share on Telegram" buttons | https://telegram.org/tour/screenshots |
| Bluesky | Only in blue, black or white | https://bsky.social/about/support/branding |
| Reddit | Its guide could not be read | — |
| Instagram | It allows any solid color, gray included | Instagram brand resources at meta.com/brand |
| TikTok | Prior written permission; do not redraw, recolor or modify | developers.tiktok.com, "Content Sharing Guidelines" |
| LINE | Do not alter or modify its dedicated icons | developers.line.biz, the "LINE Social Plugins" guide |

The colors of WhatsApp, Telegram, Facebook and Reddit are the commonly used ones and were not confirmed on an official page; the Bluesky one (`#0560FF`) is on its brand page.

### To switch to the official files

1. Download the file from the network's official kit, accepting its terms if it asks for that (a step for whoever administers the project).
2. Copy it to `frontend/public/brands/social/` without modifying it, in place of the Simple Icons one.
3. Move its path and its fingerprint to `frontend/lib/logosDeRedes.ts` and note here where it came from and what its guide asks for.

## The ranking's preview image

When a ranking's link is pasted into a network or a messenger, a 1200 × 630 card appears (`frontend/app/[lang]/topic/[topic]/image/route.tsx`, drawn with `frontend/components/TarjetaDePodio.tsx`): the cut-paper banner of the identity, the ranking's title on the left and, on the right, the podium of the moment in three steps (second, first, third, like the brand mark), with the colors of the site's podium. The title and the text come out in the language of the route.

**Sharing an image is publishing it.** That is why the podium carries names, votes and drawings only when the top three have their own registered image (`frontend/lib/imagenes.ts`), which is the sign that their catalog has no notices about brands or protected characters. The drawings are the project's own, the same ones as on the site. If any of the three lacks one, the steps go without names and below the title appears how many votes the ranking has today (`frontend/lib/vistaPrevia.ts`, with a test). With no votes, the card invites people to cast the first one. The example rankings (wizards, kaiju, pilots) fall into the case without names.

Long names are trimmed without splitting letters (a compound emoji counts as one), and the title shrinks according to how wide it measures; a Japanese or Korean letter counts almost as two Latin ones.

### The home page card

The home page has its own card (`frontend/app/[lang]/image/route.tsx`): the brand mark, the name, the tagline in the language of the route and a podium decorated with three of the project's own drawings (the Earth, the axolotl and the sunflower). It carries no data from any ranking. `frontend/app/[lang]/layout.tsx` declares it, so the pages that do not bring their own also use it (the forum, the guide, the network…). Each ranking and each "I voted" page replaces it with its own.

### The fonts

The image is drawn on the server, which does not have the page's fonts. `frontend/lib/letrasDeImagen.ts` asks Google Fonts, at the moment of drawing it, only for the letters that each card carries (the `text` parameter): Bricolage Grotesque (the font of the site's titles) in bold and in medium weight, and Noto Sans JP or Noto Sans KR when there is Japanese or Korean. All three have a free license (OFL). Whoever sees the card makes no request to Google: it arrives already drawn. If Google does not answer within a second and a half, the card still comes out with the generic font of next/og; that one has no Japanese or Korean, which come out as little boxes, and that is why the home page card is then kept for a minute and not for a day.

### The test that draws them

Next compiles the cards even if Satori (the one that draws them) does not understand a style: the error only shows when they are requested, and then the social network is left without an image. That is what happened with the first version (a `transform: none` in the confetti made all of them answer 500). `frontend/compilado/imagenes.test.ts` starts the compiled site and requests the home page card and a ranking's card in the six languages: each one has to arrive as a 1200 × 630 PNG. Satori cuts Korean in the middle of a word unless it is told otherwise; the cards cut it between words.

**How long it takes.** Each `<svg>` of a card is painted separately over the whole canvas: the eight loose pennants were half of the wait, and now they go in a single drawing (`Banderines`). Measured on the compiled site: the vote card went from 0.49 to 0.36 seconds with the drawing and the font in place, and a topic's card from 1.10 to 0.81.

The "I voted for X" page has its own image (`VOTO_Y_FIESTA.md`), with the site's font and the candidate's drawing, if it has one of its own in `frontend/lib/imagenes.ts` (`TarjetaDeVoto`); without a drawing, the name takes the full width. With `?ask=1`, `2` or `3` it carries the phrase of a challenge at the top ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)). That image writes the name of the voted candidate whatever its catalog; that was not changed here. It is noted for the lawyer's review on pop culture.

## The campaign tag

Every shared link carries `?via=` with the button it left through: `via=whatsapp`, `via=x`, …, `via=enlace` (copy) and `via=menu` (the phone's menu). It identifies no one: it only says through which door the link left. The tag survives the change of language (`/topic/…?via=x` leads to `/en/topic/…?via=x`).

Today nobody counts it: the site has no analytics. When the decision to measure is made, the tag already comes in the address of every visit.

## How to add or change a network

- The list lives in `REDES` (`frontend/lib/redes.ts`): name, status, color, ink, how the link is built and the source. To activate a network that is waiting, give it `estado: "activa"`, color, ink and link, and remove its `motivo`.
- The texts live in the dictionaries of the six languages (`frontend/lib/i18n/`, key `compartir`; see `IDIOMAS.md`). Like the rest of the translations, they are drafts not yet reviewed by a native speaker. The names of the networks are not translated or written in the dictionaries: the `{red}` marker says where the name goes.
- The styles are in `frontend/app/globals.css`, under "Compartir en redes".
- Instagram and TikTok will arrive with a card to save as an image (the person uploads it from their app). LINE arrives when it is decided to accept its terms.
