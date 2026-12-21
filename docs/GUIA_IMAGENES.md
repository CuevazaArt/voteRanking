# Guía: encender las fotos y el fan art

Son 7 pasos y los haces tú. Mientras falte uno solo, el sitio sigue igual que hoy. Los nombres de los botones pueden cambiar: si uno no coincide, busca el más parecido.

**Antes de empezar**

- Necesitas un **dominio propio**. Sin él no hay filtro, y el servidor no acepta las direcciones de prueba.
- Que el abogado vea [las dudas de imágenes](legal/borrador-imagenes.md).
- Ningún valor secreto va en el chat ni en GitHub: primero a Bitwarden y de ahí a Render.

**Qué cuesta:** R2 incluye [10 GB al mes sin costo](https://developers.cloudflare.com/r2/pricing/), que alcanzan para decenas de miles de imágenes de las nuestras. Pide una suscripción con forma de pago y cobra solo lo que pase de ahí. Precio revisado el 21 de diciembre de 2026.

## 1. Cuenta de Cloudflare y dominio

1. Entra a `dash.cloudflare.com` y crea la cuenta con el correo del proyecto. Activa la verificación en dos pasos.
2. Agrega tu dominio (**Add a domain**, plan Free) y sigue sus instrucciones para que Cloudflare lo administre. El dominio y los cubos tienen que estar en **la misma cuenta**.

## 2. Los dos cubos

1. Ve a **Storage & databases → R2 → Overview** y activa la suscripción.
2. Crea dos cubos (**Create bucket**):
   - `voteranking-review`: lo que espera revisión. **Nunca le pongas dominio ni acceso público.**
   - `voteranking-public`: lo aprobado.
3. En `voteranking-public`: **Settings → Custom Domains → Add** y escribe `images.` seguido de tu dominio. Espera a que diga **Active**.
4. En los dos cubos, deja apagada la dirección de prueba (**Public Development URL**).

## 3. El filtro contra material de abuso infantil

1. En tu dominio: **Caching → Configuration → CSAM Scanning Tool → Configure**.
2. Escribe un correo que revises a diario y confírmalo. Al encenderlo aceptas los términos de esa herramienta, y eso te toca a ti leerlo.

Si encuentra algo, Cloudflare bloquea la dirección y te avisa por correo. Revisa lo ya publicado; lo que está en tu bandeja todavía no pasó por él.

## 4. La clave

1. En **R2 → Overview → API Tokens → Manage**, elige **Create Account API token**.
2. Permiso: **Object Read & Write**, limitado a los dos cubos.
3. Copia el **Access Key ID** y el **Secret Access Key**. El segundo se muestra una sola vez.

## 5. Bitwarden

En Secrets Manager, proyecto `vr-produccion`, crea dos secretos con estos nombres exactos y pega cada valor:

- `VR_R2_CLAVE_ID`
- `VR_R2_CLAVE_SECRETA`

## 6. Render

En `voteranking-lector` → **Environment**, agrega:

| Variable | Valor |
| --- | --- |
| `VR_R2_CLAVE_ID` | el de Bitwarden |
| `VR_R2_CLAVE_SECRETA` | el de Bitwarden |
| `VR_R2_CUENTA` | el **Account ID** que muestra R2 |
| `VR_R2_CUBO_REVISION` | `voteranking-review` |
| `VR_R2_CUBO_PUBLICO` | `voteranking-public` |
| `VR_R2_JURISDICCION` | vacía, o `eu` si creaste los cubos con jurisdicción de la Unión Europea |
| `VR_IMAGENES_URL` | `https://images.` y tu dominio, sin nada después |
| `VR_IMAGENES_FILTRO` | `encendido`, **solo** cuando termines el paso 3: el servidor te cree, no lo puede comprobar |

Hasta aquí todo sigue apagado.

## 7. Encender y probar

1. Agrega `VR_IMAGENES` con `fan_art`, con `avatar` o con `avatar,fan_art`, y guarda. Render reinicia el lector.
2. Si no aparece nada en el sitio, abre **Logs** en Render: una línea dice qué falta ("Las imágenes de los fans siguen apagadas. Falta: …").
3. Con tu cuenta, sube una imagen a un mensaje tuyo. Búscala en **Moderación → Fan images**, ábrela y apruébala.
4. Ábrela en otro navegador, sin entrar. Después bórrala y revisa que en unos 10 minutos ya no abra.

**Para apagarlas:** vacía `VR_IMAGENES`.

## Si aparece posible abuso infantil

1. En la bandeja, elige **Reject** (o **Take down**) y el motivo **It might be child abuse**. La imagen queda sellada.
2. **No la descargues, no le tomes captura y no la mandes a nadie**, tampoco al abogado.
3. Habla con tu abogado ese mismo día. Él confirma dónde denunciar y cuánto conservar.
4. Dónde se denuncia: en Estados Unidos, el [CyberTipline de NCMEC](https://report.cybertip.org/). Para otros países, [INHOPE](https://www.inhope.org/) lista las líneas de denuncia.
5. No borres el cubo de revisión ni el registro hasta que el abogado lo diga.

Fuentes, revisadas el 21 de diciembre de 2026: [filtro de Cloudflare](https://developers.cloudflare.com/cache/reference/csam-scanning/), [cubos públicos](https://developers.cloudflare.com/r2/buckets/public-buckets/), [claves de R2](https://developers.cloudflare.com/r2/api/tokens/) y [ley de Estados Unidos](https://www.law.cornell.edu/uscode/text/18/2258A).
