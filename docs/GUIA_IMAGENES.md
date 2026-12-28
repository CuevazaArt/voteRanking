# Guide: switching on photos and fan art

There are 7 steps and you do them yourself. As long as a single one is missing, the site stays the same as today. The names of the buttons may change: if one does not match, look for the closest one.

**Before you start**

- You need **your own domain**. Without it there is no filter, and the server does not accept the test addresses.
- Have the lawyer look at [the open questions about images](legal/borrador-imagenes.md).
- No secret value goes in the chat or in GitHub: first to Bitwarden and from there to Render.

**What it costs:** R2 includes [10 GB a month at no cost](https://developers.cloudflare.com/r2/pricing/), which is enough for tens of thousands of images like ours. It asks for a subscription with a payment method and charges only for what goes beyond that. Price checked on December 21, 2026.

## 1. Cloudflare account and domain

1. Go to `dash.cloudflare.com` and create the account with the project's email. Turn on two-step verification.
2. Add your domain (**Add a domain**, Free plan) and follow its instructions so that Cloudflare manages it. The domain and the buckets have to be in **the same account**.

## 2. The two buckets

1. Go to **Storage & databases → R2 → Overview** and activate the subscription.
2. Create two buckets (**Create bucket**):
   - `voteranking-review`: what waits for review. **Never give it a domain or public access.**
   - `voteranking-public`: what is approved.
3. In `voteranking-public`: **Settings → Custom Domains → Add** and type `images.` followed by your domain. Wait until it says **Active**.
4. In both buckets, leave the test address (**Public Development URL**) switched off.

## 3. The filter against child abuse material

1. In your domain: **Caching → Configuration → CSAM Scanning Tool → Configure**.
2. Type an email address that you check daily and confirm it. By switching it on you accept the terms of that tool, and reading them is up to you.

If it finds something, Cloudflare blocks the address and notifies you by email. It checks what is already published; what is in your tray has not gone through it yet.

## 4. The key

1. In **R2 → Overview → API Tokens → Manage**, choose **Create Account API token**.
2. Permission: **Object Read & Write**, limited to the two buckets.
3. Copy the **Access Key ID** and the **Secret Access Key**. The second one is shown only once.

## 5. Bitwarden

In Secrets Manager, project `vr-produccion`, create two secrets with these exact names and paste each value:

- `VR_R2_CLAVE_ID`
- `VR_R2_CLAVE_SECRETA`

## 6. Render

In `voteranking-lector` → **Environment**, add:

| Variable | Value |
| --- | --- |
| `VR_R2_CLAVE_ID` | the one from Bitwarden |
| `VR_R2_CLAVE_SECRETA` | the one from Bitwarden |
| `VR_R2_CUENTA` | the **Account ID** that R2 shows |
| `VR_R2_CUBO_REVISION` | `voteranking-review` |
| `VR_R2_CUBO_PUBLICO` | `voteranking-public` |
| `VR_R2_JURISDICCION` | empty, or `eu` if you created the buckets with European Union jurisdiction |
| `VR_IMAGENES_URL` | `https://images.` and your domain, with nothing after it |
| `VR_IMAGENES_FILTRO` | `encendido`, **only** when you finish step 3: the server takes your word for it, it cannot check it |

Up to here everything is still switched off.

## 7. Switch on and test

1. Add `VR_IMAGENES` with `fan_art`, with `avatar` or with `avatar,fan_art`, and save. Render restarts the reader.
2. If nothing appears on the site, open **Logs** in Render: a line says what is missing ("Las imágenes de los fans siguen apagadas. Falta: …").
3. With your account, upload an image to a post of yours. Find it in **Moderation → Fan images**, open it and approve it.
4. Open it in another browser, without signing in. Then delete it and check that in about 10 minutes it no longer opens.

**To switch them off:** empty `VR_IMAGENES`.

## If possible child abuse appears

1. In the tray, choose **Reject** (or **Take down**) and the reason **It might be child abuse**. The image is sealed.
2. **Do not download it, do not take a screenshot of it and do not send it to anyone**, not even the lawyer.
3. Talk to your lawyer that same day. The lawyer confirms where to report and how long to keep it.
4. Where to report: in the United States, the [NCMEC CyberTipline](https://report.cybertip.org/). For other countries, [INHOPE](https://www.inhope.org/) lists the reporting hotlines.
5. Do not delete the review bucket or the log until the lawyer says so.

Sources, checked on December 21, 2026: [Cloudflare filter](https://developers.cloudflare.com/cache/reference/csam-scanning/), [public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/), [R2 keys](https://developers.cloudflare.com/r2/api/tokens/) and [United States law](https://www.law.cornell.edu/uscode/text/18/2258A).
