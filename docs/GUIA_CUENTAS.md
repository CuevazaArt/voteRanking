# Guía: abrir las cuentas y publicar voteRanking

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> Hito 0 de [PLAN_ALPHA.md](PLAN_ALPHA.md). Escrita el 13 de diciembre de 2026 con las páginas oficiales de cada servicio. Los botones y precios cambian seguido: si algo no coincide, busca la opción con un nombre parecido.

Al terminar tendrás:

- **La web** en Vercel, con una dirección pública que se actualiza sola cada vez que fusionas un cambio en `main`, y una vista previa cuando la pidas.
- **El lector de la cadena y su API** en Render, siempre encendido, leyendo los votos de la Testnet.
- **La base PostgreSQL** en Neon, creada y conectada: ahí guarda el lector todos los votos.

Tiempo aproximado: una hora, sin prisa.

## Antes de empezar

| Servicio | Plan | Costo | Tarjeta |
|---|---|---|---|
| Neon | Free | $0 (1 GB por proyecto) | No la pide |
| Render | 0.5 CPU, 512 MB | Unos $7 al mes | Sí, para el plan de pago |
| Vercel | Hobby | $0 | No la pide |

Notas:

- **Vercel Hobby es para uso personal y no comercial.** Sirve para la alpha en Testnet. Antes de recibir dinero real hay que pasar al plan Pro ($20 al mes).
- **Usa "Continuar con GitHub"** en los tres servicios: así no creas contraseñas nuevas y conectar el repositorio es más fácil.
- **Ten a mano la dirección de tu cuenta de Testnet** (empieza con `r`), la que recibe los votos. Si no tienes una, créala en el faucet oficial de XRPL: https://xrpl.org/resources/dev-tools/xrp-faucets. Solo vas a pegar la **dirección**; la clave secreta (la "seed", que empieza con `s`) no se pega en ningún lado. Si la cuenta la creaste en Xaman, su clave secreta no empieza con `s`: son 8 filas de 6 números ("secret numbers"). Las dos formas se cuidan igual y ninguna se pega en ningún lado.
- **Nunca pegues secretos en GitHub, en un PR ni en el chat.** El único secreto de esta guía es la cadena de conexión de Neon.
- **Bitwarden es la fuente de verdad de los secretos.** Guarda la cadena de Neon en Bitwarden y cópiala a Render con el script de [SECRETOS.md](SECRETOS.md). También puedes pegarla a mano en Render la primera vez; el script la mantiene al día después.

El orden importa: Neon primero (Render necesita su cadena), luego Render (Vercel necesita su dirección) y al final Vercel.

---

## Paso 1. Neon: la base de datos

1. Entra a https://neon.com y elige **Sign up**. Usa **Continue with GitHub**.
2. Crea un proyecto:
   - **Nombre:** `voteranking`.
   - **Versión de Postgres:** deja la que viene marcada.
   - **Región:** **AWS US East (Ohio)** (`aws-us-east-2`). Es la misma zona que usará Render, así responden más rápido. **La región no se puede cambiar después.**
3. Cuando el proyecto esté listo, pulsa **Connect** arriba en el panel.
4. En la ventana **Connect to your branch** deja todo como está y revisa que **Connection pooling** esté **encendido**.
5. Copia la **cadena de conexión**. Se ve así (con tus datos):

   ```
   postgresql://neondb_owner:contraseña@ep-xxxx-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```

6. Guárdala en un lugar seguro (por ejemplo tu gestor de contraseñas). La pegarás en Render en el paso 2.

> El plan Free de Neon "se duerme" a los 5 minutos sin uso y despierta solo en la siguiente consulta. Es normal.

---

## Paso 2. Render: el lector y su API

El repositorio ya trae un archivo `render.yaml` (un "Blueprint") que le dice a Render cómo crear el servicio. Tú solo lo conectas y pegas dos valores.

1. Entra a https://render.com y elige **Get Started**. Usa **GitHub**.
2. Si te lo pide, agrega un método de pago en **Billing**: el servicio usa el plan de unos $7 al mes. (Si primero quieres probar gratis, lee "Probar sin pagar" al final de este paso.)
3. En el panel, pulsa **New** y elige **Blueprint**.
4. Junto al repositorio `CuevazaArt/voteRanking` pulsa **Connect**.
   - Si no aparece, pulsa la opción para configurar la cuenta de GitHub y da permiso **solo** a ese repositorio.
5. En el formulario:
   - **Blueprint Name:** `voteranking`.
   - **Branch:** `main`.
   - **Blueprint Path:** déjalo vacío (usa `render.yaml`).
6. Render te muestra lo que va a crear: un servicio web llamado `voteranking-lector`. Te pide dos valores:
   - **`VR_PROJECT_ACCOUNT`:** la dirección de tu cuenta de Testnet (la que empieza con `r`).
   - **`DATABASE_URL`:** la cadena de conexión de Neon del paso 1.

   Si no te los pide en esa pantalla, crea el Blueprint igual y luego ve a **voteranking-lector → Environment** y agrégalos ahí con **Add Environment Variable**. Después pulsa **Save, rebuild, and deploy**.
7. Pulsa **Deploy Blueprint** y espera a que el servicio diga **Live** (unos minutos la primera vez).
8. Copia la dirección del servicio, arriba en su página. Se parece a `https://voteranking-lector.onrender.com`.
9. **Comprueba que funciona:** abre esa dirección con `/health` al final, por ejemplo `https://voteranking-lector.onrender.com/health`. Debe mostrar algo como `{"ok":true,"cursors":{...}}`.

Qué pasa por dentro:

- Un solo proceso hace las dos cosas: lee la Testnet cada 5 segundos, o antes si alguien espera su voto, y responde a la web.
- **Los votos se guardan en la base de Neon.** Al arrancar, el lector crea o actualiza sus tablas solo. Lo que se vota son los catálogos fundadores ([CATALOGOS.md](CATALOGOS.md)); el de ejemplo (magos, monstruos y aurigas de leyenda) está apagado en `render.yaml`. Si algún día se pierde la base, se reconstruye leyendo la Testnet: la cadena es la fuente de verdad ([DATOS_EN_RED.md](DATOS_EN_RED.md)).
- **El lector deja dormir la base cuando no hay votos**, para no gastar las horas de cómputo del plan gratis de Neon. Por eso la primera visita después de un rato puede tardar un segundo más.
- Render publica una versión nueva **solo cuando las pruebas de GitHub pasan** en `main`.

**Probar sin pagar (opcional):** en `render.yaml` cambia `plan: 0.5c-512mb` por `plan: free` antes de crear el Blueprint. El plan gratis se apaga a los 15 minutos sin visitas y tarda cerca de un minuto en despertar; mientras está apagado no lee la cadena. Sirve para ver que todo conecta, no para la alpha.

---

## Paso 3. Vercel: la web

1. Entra a https://vercel.com y elige **Sign Up**. Escoge el plan **Hobby** y usa **Continue with GitHub**.
2. Pulsa **Add New…** y elige **Project**.
3. En **Import Git Repository**, junto a `CuevazaArt/voteRanking`, pulsa **Import**.
   - Si no aparece, usa la opción para ajustar los permisos de GitHub y da acceso **solo** a ese repositorio.
4. **Root Directory:** pulsa **Edit** y elige la carpeta **`frontend`**. Este paso es el más importante: sin él Vercel no encuentra la web.
5. **Framework Preset** debe decir **Next.js** (lo detecta solo). No cambies los comandos de build.
6. Abre **Environment Variables** y agrega dos:

   | Nombre | Valor |
   |---|---|
   | `NEXT_PUBLIC_INDEXER_URL` | La dirección de Render del paso 2, **sin** barra al final |
   | `NEXT_PUBLIC_XAMAN_API_KEY` | La **API Key** de tu app en la consola de Xaman (no el "API Secret") |

7. Pulsa **Deploy** y espera a que termine. Vercel te da una dirección como `https://voteranking-xxxx.vercel.app`.

> Las variables que empiezan con `NEXT_PUBLIC_` se graban en la web al compilar. Si cambias una, ve a **Deployments**, abre el último y pulsa **Redeploy** para que tome el valor nuevo.

---

## Paso 4. Xaman: permitir la nueva dirección

Para que el botón de votar abra Xaman desde la web publicada:

1. Entra a la consola de desarrolladores de Xaman, https://apps.xaman.dev (antes apps.xumm.dev: Xaman se llamaba Xumm). Desde 2026 se entra con **Sign in with Xaman** (escaneas el código QR con la app de Xaman en el teléfono) o con una passkey; ya no hay entrada con GitHub. Crea tu app o abre la que ya tienes.
2. En el campo **Origin/Redirect URIs (one per line)** agrega la dirección de Vercel del paso 3, por ejemplo `https://voteranking-xxxx.vercel.app`, en una línea nueva.
3. Guarda.
4. Para que Xaman avise cuando alguien firma, pega ahí mismo la dirección del aviso (webhook): los pasos y cómo comprobarlo están en [AVISOS_DE_XAMAN.md](AVISOS_DE_XAMAN.md), sección 6. Sin eso el sitio funciona igual, pero aguanta menos gente firmando a la vez.

> Para pasar el sitio a un dominio propio, sigue [DOMINIO.md](DOMINIO.md).

---

## Paso 5. Comprobar que todo está unido

1. Abre la dirección de Vercel. Si las páginas dicen **"No pudimos cargar esta página"** (o, en una copia local, salen datos de ejemplo), la web todavía no está hablando con Render: revisa `NEXT_PUBLIC_INDEXER_URL` y haz **Redeploy**.
2. Haz un voto de prueba con Xaman en Testnet.
3. Unos segundos después, recarga la página del ranking: el voto debe aparecer.

---

## Cómo se trabaja de aquí en adelante

- **Cada PR** corre las pruebas en GitHub (pestaña **Actions**, flujo **Pruebas**). Vercel no publica nada por él.
- **Vista previa, solo si se pide:** sube la rama con un nombre que empiece por `ver-`, por ejemplo `ver-portada`. Vercel publica entonces su copia de prueba y deja la dirección en el PR.
- **Al fusionar en `main`**, Vercel publica la web y Render publica el lector en cuanto las pruebas pasan.
- Si una prueba falla, el PR se marca en rojo y Render no publica ese cambio.

**Por qué Vercel publica solo `main`** (decidido el 27 de diciembre de 2026). El plan Hobby deja publicar 100 veces al día y las copias de prueba de cada subida cuentan: ese día se agotaron y la web dejó de actualizarse. La regla está en `frontend/vercel.json`, porque `frontend` es la carpeta raíz del proyecto en Vercel. Si una rama cumple varias reglas, basta una en `true` para que se publique; por eso `main` y `ver-*` salen aunque `**` diga que no. Es `**` y no `*` porque `*` no alcanza a las ramas con barra, como `dependabot/...`. Una rama creada antes de la regla la respeta cuando trae `main`.

## Si algo falla

| Síntoma | Qué revisar |
|---|---|
| Vercel dice que no encuentra `package.json` o Next.js | **Settings → Build and Deployment → Root Directory** debe ser `frontend`. |
| Render falla al arrancar con "Falta VR_PROJECT_ACCOUNT" | Agrega la variable en **Environment** y vuelve a publicar. |
| Render dice "Nodo no permitido" | `VR_XRPL_URL` debe ser un nodo de Testnet o Devnet; el código no acepta la red principal. |
| `/health` responde pero no aparecen votos | Revisa que `VR_PROJECT_ACCOUNT` sea la cuenta que recibe los votos y mira los **Logs** del servicio en Render. |
| Vercel dice "Deployment rate limited" | Se agotaron las 100 publicaciones del día. El sitio sigue con la última versión. Cuando se renueve el cupo, publica con la siguiente fusión en `main` o con **Redeploy**. |
| Xaman no abre al votar | Revisa la API Key en Vercel y la dirección en **Origin/Redirect URIs** de Xaman. |

## Fuentes (consultadas el 13 de diciembre de 2026)

- Render, Blueprints: https://render.com/docs/infrastructure-as-code y https://render.com/docs/blueprint-spec
- Render, precios y plan gratis: https://render.com/pricing y https://render.com/docs/free
- Render, versión de Python: https://render.com/docs/python-version
- Vercel, qué ramas se publican: https://vercel.com/docs/project-configuration/git-configuration y límites: https://vercel.com/docs/limits (27 de diciembre de 2026)
- Vercel, monorepos y Root Directory: https://vercel.com/docs/monorepos
- Vercel, versiones de Node.js: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- Neon, precios: https://neon.com/pricing
- Neon, regiones: https://neon.com/docs/introduction/regions
- Neon, cadena de conexión: https://neon.com/docs/connect/connect-from-any-app
- Xaman, uso en el navegador y consola: https://docs.xaman.dev/environments/browser-web3 y https://docs.xaman.dev/concepts/getting-started/terminology
