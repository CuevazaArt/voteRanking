# voteRanking on the home screen, and the Settings gear

The site can be kept as an icon on the phone, next to the apps, and opened with one tap in its own window. The option lives in **Settings**, the sheet that the gear in the header opens, and it is offered only once on its own, after a vote.

Request of December 28, 2026: a shortcut to the site from the phone, offered in a notice with a button that leaves it as an icon on the phone. Afterwards the request was to build it, with the gear that is commonly used for settings as the way into those options.

It went in as an exception to the pause on new features (December 27). That same day it was pointed out that the number of things that can be tapped is already overwhelming: that is why the invitation appears once and does not come back.

## 1. What the phone reads

One file, the manifest (`frontend/app/manifest.ts`, built by `lib/instalar.ts`). Next serves it at `/manifest.webmanifest` and announces it on every page.

| What it says | Value | Why |
| --- | --- | --- |
| Name | voteRanking | The one that stays under the icon. |
| Where it opens | `/` | From there each person reaches their language, as always (`middleware.ts`). |
| What belongs to it | The whole site (`scope: "/"`) | On Android, a link to the site tapped in another app opens in the icon. That is how Xaman returns after signing. |
| How it opens | In its own window (`standalone`) | Without the browser bar. |
| Colors | The night (`VERBENA.noche`) | The splash screen and the top bar. |
| Icons | 192 and 512 px, in two crops | See below. |

The manifest has no language, like `robots.txt`: it is in the `matcher` of `middleware.ts` and in `SIN_IDIOMA` (`lib/i18n/idiomas.ts`). There is only one, in English.

**There is no service worker.** Chrome, Edge and Samsung Internet no longer require it to allow installing. Without it, the icon opens the usual site, with internet. Saving pages to view them offline, or phone notifications, would be another feature and a pending architecture decision.

### The icons

They are the usual podium with gems (`lib/iconos.ts`). Android crops the icon to the shape of each phone, sometimes a circle, and only promises to respect the circle at the center that measures 80% of the width. With the normal drawing, the edges of the podium were left out. That is why there are two more files, `icon-maskable-192.png` and `icon-maskable-512.png`: the same drawing at 80%, on the same night. `herramientas/iconos.py` rebuilds them together with the others.

On iPhone the icon is `apple-touch-icon.png`, which already existed, and the name comes from `appleWebApp` in `app/[lang]/layout.tsx`.

## 2. Each device adds it in its own way

`formaDeInstalar` (`lib/instalar.ts`) decides what is shown. The component is `components/PonerElIcono.tsx`.

| Form | Where | What is seen |
| --- | --- | --- |
| `boton` | Chrome, Edge and Samsung Internet, on Android and on a computer | The **Add the icon** button. One tap, and the phone asks whether to add it. |
| `iphone` | iPhone and iPad, with any browser | The two steps drawn: tap Share and choose "Add to Home Screen". No site can do it for the person. |
| `menu` | A phone whose browser gives no signal (Firefox) | One sentence: it is in the browser's menu. |
| `otroAparato` | A computer without that option | That this is for the phone. |
| `puesta` | The page already runs from its icon | That the person is already using it that way. Nothing is offered. |

The button depends on a signal from the browser (`beforeinstallprompt`), which can arrive before the rest of the page loads. A minimal script in `<head>` (`GUION_DE_INSTALAR`) saves it, like the one for the animation pause. Saving it also prevents Chrome from showing its own strip whenever it wants. The signal works only once: if the person says no to the phone, the menu sentence remains until the browser signals again.

On iPhone, since iOS 26, Share can be inside Safari's three-dot menu. The text says so.

## 3. The invitation

`components/Instalar.tsx`. A small card above the quick access bar, with the icon, one sentence and two buttons: **Add the icon** and **Not now**. It is not a sheet: it does not darken the page or take the focus. A screen reader hears it arrive.

It appears **only once**, and only if all of this is true (`tocaInvitar`):

- A vote of the person already counts. It is noted in the browser (`vr-instalar` = `toca`) when the after-voting guide starts.
- The person is on a phone.
- The browser allows adding it with one tap (the `boton` form).
- Nothing else is asking the person for something: no open sheet, no signature on its way, and not the step that the after-voting guide points to. In practice it appears on the next page, or when the guide ends.

When it appears, `vista` is noted and it does not come back, not even with another vote. `vista` is also noted if the person adds the icon from Settings or from the browser's menu. The same option always stays in Settings, and the card says so.

**On iPhone there is no invitation.** The steps are in Settings for whoever looks for them, but the card does not appear on its own: it still has to be seen with a real iPhone how Xaman returns (section 5). It is changed in one line, `FORMAS_QUE_INVITAN`.

Without browser storage there is no invitation: there would be no way to know that it was already done.

## 4. The gear and the Settings sheet

The gear goes in the header, next to the language button, on every page (`components/Ajustes.tsx`). On a phone it goes in the row with the name, with the sound, the pause and the menu ([PUERTAS.md](PUERTAS.md)); on one narrower than 360 px, the name drops its drawing to make room for it (`app/ajustes.css`).

It opens a sheet like the vote sheet (`components/HojaDeAjustes.tsx`), which arrives when the gear is tapped and does not travel with the page. It gathers what each person arranges on their device:

| Part | What it does |
| --- | --- |
| voteRanking on your home screen | What section 2 describes. It goes first. |
| Sound, Low volume, Tap sounds and Animations | Four switches. Sound and Animations say and do the same as the two buttons in the header (`docs/SONIDO_Y_ANIMACION.md`). Low volume lowers the music, the party and the taps together. Tap sounds switches off only the key that answers each tap. With the sound off, both say so and do not move. |
| Language | The same list as the language button (`ListaDeIdiomas`, `components/SelectorDeIdioma.tsx`), in two columns. |
| Your account | Only with the account open: a button that opens the account sheet, the usual one (`docs/CUENTA.md`). |
| Save and close | The button at the foot, always in view. It closes the sheet and the gear confirms it. |

The sheet saves nothing on its own: each setting keeps living where it lived. The buttons in the header stayed as they were; if one day a shorter header is wanted, they already have their place here.

**Save and close.** On December 28, 2026 this button was asked for, inside the Settings sheet. Each setting is already saved on the device when it is tapped, so the button has nothing pending to save: it is the clear way out. It is fixed to the foot of the sheet (`.ajustes-pie`, `position: sticky`), within reach of the thumb even if the whole sheet does not fit, and whatever has the focus is never covered by it (`scroll-padding-bottom`). When it is tapped the sheet closes, the focus returns to the gear, a check mark appears over it for a moment and "Settings saved" is said to whoever uses a screen reader (`guardarYSalir`, in `lib/instalar.ts`, next to what opens and closes the sheet: that way the gear and the sheet remain separate pieces). The ✕ and Escape still close it the same way, without the check mark: nothing is lost that way either.

## 5. The return from Xaman

Nothing about the signature was touched (`docs/FIRMA_EN_XAMAN.md`). What is expected, and what is still to be seen:

- **Android.** Xaman returns to the address of the page where the signature was requested. With the icon added, Android opens the site's links in the icon and not in Chrome (web.dev, "WebAPKs on Android"). The icon and Chrome share what is saved, so if it opened in Chrome, that tab would resume the vote all the same, as it does today. **It still has to be seen on a real phone.**
- **iPhone.** The icon is a window separate from Safari, with nothing shared (WebKit, bug 181849: "Home Screen apps are created as isolated entities without shared state with the browser"). Two things follow from that: in the icon the wallet has to be connected again, and it is likely that Xaman, on returning, opens Safari and not the icon. The vote would count all the same, and the icon shows it when the person goes back to it, because it asks every time it becomes visible again. **Nobody has tried it**, and that is why on iPhone there is no invitation.

## 6. What is tested

- `lib/instalar.test.ts`: the manifest carries what the browsers require, its icons exist, each device gets its form, when the invitation appears, and the script in `<head>`.
- `navegador/ajustes.test.ts`, in Chromium: the manifest is served without going through the language, the gear fits at 390, 360 and 320 px, the sheet on a phone and on a computer, the switches, the language, the iPhone steps, the invitation from end to end with a practice vote, and "Save and close" on a short phone: in view without scrolling, it closes, it confirms it and what was chosen is still there on reload. The browser's signal there is fake: that Chromium installs nothing.

Still missing with a real phone: that Chrome offers to install, how the cropped icon looks, the splash screen, the return from Xaman and everything about iPhone.

## 7. To be decided

- Whether the invitation also appears on iPhone, once someone tries it.
- Whether on a phone the gear replaces the language, sound and pause buttons, which are already inside Settings.
- Saving pages to open offline (service worker): architecture.
