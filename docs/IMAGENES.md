# Fan images: avatar photo and fan art

**Today they are switched off.** The code is ready, but nothing can be seen or uploaded until the [guide to switch them on](GUIA_IMAGENES.md) is followed.

## 1. What was decided (December 21, 2026)

1. **Cloudflare R2:** the photos (point 10) and the fan art (point 16) are stored there. Whoever administers the project opens the account.
2. The photo is **optional and can be deleted**, lives on our server and never goes to XRPL. Without a photo, everyone keeps their drawn creature.
3. **The project's own domain is decided later.** The filter against child abuse material needs it, so everything stays switched off in the meantime.
4. **A single reviewer for now:** during the alpha one person reviews.

## 2. The numbers (provisional, proposed by Claude)

They live together in `ImageRules` (`indexer/voteranking_indexer/images.py`).

| Rule | Value |
| --- | --- |
| Who can upload | An account with 7 days and one counted vote |
| What | JPG, PNG or WebP of up to 4 MB, at least 128 px per side and at most 25 million pixels |
| How many | One per post and 3 a day per fan, adding photos and fan art together |
| Review | **All** of them wait. For later: let whoever already has 3 approved publish without waiting (`VR_IMAGENES_SIN_ESPERA_DESDE=3`) |
| Longest queue | 200 waiting |
| Stored size | Photo of 256 × 256; fan art of up to 1600 px |

Photos of other people, sexual content, logos and copies of official art are not accepted. Neither are video or audio.

## 3. The path of an image

1. The fan chooses the file, describes the fan art for those who cannot see it and ticks that the image is theirs. Only the fan ticks that box; the date and the version of the text they read are saved.
2. The post is published at once and the image is attached to it. If the image fails, the post is already safe and the upload can be tried again from there.
3. The server looks at what the file really is, without trusting the name. It crops it (photo) or shrinks it (fan art) and **draws a new file**, a WebP with no hidden data: no camera, no date, no location. The original is not kept.
4. It waits in the **review** bucket, which has no public address. Its author and the team see it, with their session.
5. The team sees it in **Moderation → Fan images**. It arrives covered, and it cannot be approved without opening it.
   - **Approve:** it moves to the **public** bucket, with its "Fan art" label and the name of its author.
   - **Reject:** the file is deleted and the fan sees the reason.
6. What is published can be taken down later from the same tray. It stays in the public log, without saying whose it was.

## 4. When it is really deleted

| This happens | With the file |
| --- | --- |
| The fan deletes their photo or their image, or sets another photo and it is approved | It is deleted |
| The fan withdraws the post, or the team withdraws it | It is deleted with it |
| The account is closed or deleted | All its images are deleted |
| The team rejects it or takes it down | It is deleted |
| It is marked as possible child abuse | **It is sealed** (section 5) |

A copy can remain visible for up to 10 minutes on Cloudflare's network and in the browsers that already opened it. If someone downloaded it, there is no way to take it from them.

If the storage does not answer, the deletion is noted (`image_trash`) and is repeated at the next change or at startup.

A **hidden** post stops showing its image, but the file is still there in case it is restored: whoever has its direct address can still open it.

## 5. Possible child abuse

When that reason is chosen, the image stops being shown, leaves the public bucket and stays **sealed** in the review bucket. Nobody sees it again from the site, not even the team, and that wallet can no longer upload. The fan is only told that it does not follow the rules.

It is not deleted because, in the United States, [the law](https://www.law.cornell.edu/uscode/text/18/2258A) requires providers to report it to NCMEC and to keep what was reported for one year. Whether that applies to this project, and what other jurisdictions require, is for the lawyer to say. The steps are in the [guide](GUIA_IMAGENES.md).

**The filter does not replace the review.** [Cloudflare compares](https://developers.cloudflare.com/changelog/2025-02-04-easier-onboarding-for-csam-scanning-tool) the images with lists of already known material when they enter its cache, that is, after they are published. What waits in the tray has not gone through it yet, and it does not detect what is new or unknown.

## 6. How it is built

| Part | Where |
| --- | --- |
| Rules, review and cleanup | `indexer/voteranking_indexer/images.py` |
| Storage (R2, with two buckets) | `indexer/voteranking_indexer/storage.py` |
| Tables `fan_images` and `image_trash` | the `imagenes_de_fans` migration |
| What is missing to switch on | `Settings.images_missing()` in `config.py` |
| Photo, fan art and tray | `frontend/components/Fotos.tsx`, `ImageTray.tsx` |

- **New libraries in the reader:** Pillow, to open and redraw images, and boto3, to talk to R2. boto3 is only loaded if there are keys.
- The site shows them only if the reader offers them in `/me`. With the reader switched off no button appears.
- The file goes through the site's bridge (`/api/forum`), the same as posts. Vercel cuts off at 4.5 MB, and that is why the cap is 4.
- The photo does **not** go into the images for sharing on social networks: those copies could no longer be deleted. The drawn creature stays there.
- One image is opened at a time, because the server is small.

**Switching them off in an emergency:** empty `VR_IMAGENES` in Render. They stop being shown and received across the whole site. So that their direct addresses stop opening too, the domain has to be disabled on the public bucket.

## 7. What is left to verify

- **With real R2:** the tests use an in-memory storage and a fake S3 server.
- The Cloudflare filter on the domain, when it exists.
- The memory on Render (512 MB) with large photos.
- On a real phone: choosing from the camera and from the gallery.
- The texts in Japanese, Korean, Portuguese and German, with a native speaker.
- The lawyer: [legal/borrador-imagenes.md](legal/borrador-imagenes.md).
