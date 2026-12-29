# Guide: switching on photos and fan art

These are the steps, in order, and whoever administers the project does them. As long as a single one is missing, the site stays the same as today. What to press in each service is in the team's own guide, outside this repository.

**Before you start**

- You need **your own domain**. Without it there is no filter, and the server does not accept the storage's test addresses.
- Have the lawyer look at [the open questions about images](legal/borrador-imagenes.md).
- No secret value goes in a chat or in GitHub: first to the secrets manager and from there to the server.

## 1. The domain

The domain and the storage have to be in the same account, because the filter of step 3 works on the images that are served through the domain.

## 2. The two buckets

Create two buckets in the private storage:

- One for **review**: what waits for a decision. **Never give it a domain or public access.**
- One that is **public**: what is approved. It is served from `images.` followed by your domain.

In both, leave the storage's test address switched off.

## 3. The filter against child abuse material

Switch it on for the domain and give it an email address that you check daily. By switching it on you accept the terms of that tool, and reading them is up to you.

If it finds something, it blocks the address and notifies you by email. It checks what is already published; what is in your tray has not gone through it yet.

## 4. The key

Create a key that can only read and write in those two buckets. Its secret part is shown only once: it goes straight to the secrets manager.

## 5. The server's variables

The storage and image variables are listed in [`indexer/.env.example`](../indexer/.env.example), in the part about the fans' images. Two that are easy to get wrong:

| Variable | Value |
| --- | --- |
| `VR_IMAGENES_URL` | `https://images.` and your domain, with nothing after it |
| `VR_IMAGENES_FILTRO` | `encendido`, **only** when you finish step 3: the server takes your word for it, it cannot check it |

Up to here everything is still switched off.

## 6. Switch on and test

1. Add `VR_IMAGENES` with `fan_art`, with `avatar` or with `avatar,fan_art`, and save. The reader restarts.
2. If nothing appears on the site, open the reader's log: a line says what is missing ("Las imágenes de los fans siguen apagadas. Falta: …").
3. With your account, upload an image to a post of yours. Find it in **Moderation → Fan images**, open it and approve it.
4. Open it in another browser, without signing in. Then delete it and check that in about 10 minutes it no longer opens.

**To switch them off:** empty `VR_IMAGENES`.

## If possible child abuse appears

1. In the tray, choose **Reject** (or **Take down**) and the reason **It might be child abuse**. The image is sealed.
2. **Do not download it, do not take a screenshot of it and do not send it to anyone**, not even the lawyer.
3. Talk to your lawyer that same day. The lawyer confirms where to report and how long to keep it.
4. Where to report: in the United States, the [NCMEC CyberTipline](https://report.cybertip.org/). For other countries, [INHOPE](https://www.inhope.org/) lists the reporting hotlines.
5. Do not delete the review bucket or the log until the lawyer says so.

Source, checked on December 21, 2026: [United States law](https://www.law.cornell.edu/uscode/text/18/2258A).
