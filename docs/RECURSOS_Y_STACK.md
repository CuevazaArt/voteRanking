# voteRanking: recursos y tecnologías para crecer

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**. Un "postulado" que ya compite es un **candidato**, y su "etiqueta", la **ficha**.

> **Documento histórico.** Es la propuesta del 13 de diciembre de 2026, de antes de construir la alpha, y se guarda como estaba. Lo que se decidió y se construyó está en [PLAN_ALPHA.md](PLAN_ALPHA.md) y en el [README](../README.md): PostgreSQL desde el inicio (SQLite se retiró en el hito 1), con la web en Vercel, el lector en Render y la base en Neon.
>
> **Propuesta**, 13 de diciembre de 2026. Nada de esto está decidido ni cambiado en el código. La elección final del stack es una decisión grande de arquitectura y la toma el fundador.
>
> Pedido del fundador: la suma de recursos y tecnologías, *"de forma suficiente incluso elástica y lo más importante escalable de forma natural y sencilla"*. Precios revisados el 13 de diciembre de 2026 en las páginas oficiales citadas al final; cambian seguido, así que conviene revisarlos de nuevo antes de contratar.

## 1. Principios

1. **Pocas piezas al inicio.** Una web, un lector de la cadena y una base de datos. Cada pieza nueva se agrega solo cuando una medida lo pide (lentitud, costo, carga), no antes.
2. **Crecer sin rehacer.** Cada pieza se elige para que escalar sea cambiar de plan o de tamaño, no de tecnología.
3. **La cadena es la verdad de los votos.** Cada voto es una transacción pública en XRPL. El foro, las cuentas y el conteo viven en el servidor: solo cuentan los votos de wallets con cuenta en el sitio y sin sanción, y el sitio publica el resultado de cada pago ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1).
4. **Respetar lo que ya existe:** Next.js, React, TypeScript y ECharts en `frontend/`; Python con xrpl-py y FastAPI en `indexer/`. Solo cambia SQLite por una base que aguante varios usuarios a la vez, cuando haga falta. (Hecho: PostgreSQL desde el hito 1.)
5. **Accesibilidad primero** (`DISENO.md` §1 bis): navegar sin wallet, páginas rápidas en celular.

## 2. Mapa de piezas

```
[Navegador]
   |  páginas, buscador, tendencias, foro (sin wallet)
   v
[Web insignia: Next.js]  ---- firma de voto ----> [Wallet Xaman] --> [XRP Ledger]
   |  lee y escribe (foro, cuentas, moderación)                          |
   v                                                                    |
[PostgreSQL: foro, índice de votos, búsqueda, tendencias]  <-- escribe -- [Lector Python (xrpl-py)]
   |                                                                    + API FastAPI
   +-- imágenes (arte donado, tarjetas para redes) --> [Almacenamiento de objetos + CDN]
```

## 3. Pieza por pieza

| Pieza | Recomendación | Cómo crece sin rehacerse | Alternativas breves |
|---|---|---|---|
| **Web insignia** (páginas, explorador, foro) | Next.js en **Vercel** | Más tráfico = más plan; las páginas de rankings se cachean en la CDN | Cloudflare Pages / Workers; Netlify; el mismo servidor del lector |
| **Lector de la cadena** | El de hoy, Python + xrpl-py, en un **servidor siempre encendido** pequeño | Un proceso por cadena; si crece, se separa el lector de la API | Render (worker), Hetzner, Fly.io, Railway |
| **API de lectura** | FastAPI actual, junto al lector al inicio | Varias copias detrás de un balanceador; la base es compartida | Leer la base directo desde Next.js |
| **Base de datos** | **PostgreSQL administrado** (Neon o Supabase) en lugar de SQLite cuando haya foro | Subir tamaño; luego réplicas de solo lectura para el explorador | Seguir con SQLite en el prototipo; Postgres propio en un servidor |
| **Foro** (postulación, curado, discusión) | **Propio y sencillo**, en Next.js + Postgres | Tablas de hilos, mensajes y reportes; se indexan con la búsqueda | **Discourse** autoalojado (código abierto) con inicio de sesión propio |
| **Buscador** | Búsqueda de texto de **PostgreSQL** (con trigramas para errores de tecleo) | Al pasar de cientos de miles de elementos: Meilisearch o Typesense | Algolia (de pago) |
| **Tendencias** | Tabla de agregados por hora y día que calcula una tarea periódica | Caché en Redis (Upstash) cuando se lean muchísimo | Vistas materializadas de Postgres |
| **Cuentas** | Navegar sin cuenta. Para votar: wallet. Para escribir en el foro: **inicio de sesión con la wallet** (firma de Xaman) | Se suman otros métodos sin cambiar el modelo | Correo o redes sociales para escribir en el foro sin wallet [Abierto] |
| **Imágenes** (arte donado, tarjetas para redes) | **Cloudflare R2** + CDN | Se paga por GB; la salida de datos no cuesta | Supabase Storage, Vercel Blob |
| **Tareas en segundo plano** | Una tabla de trabajos en Postgres (tendencias, fotos por temporada, hash de postulados) | Cola administrada solo si hay muchos trabajos | Upstash QStash, Redis |
| **Nodo de XRPL** | Servidores públicos de Testnet | En red principal: proveedor de nodos o nodo propio cuando el volumen lo pida | — |
| **Observabilidad** | Registros del hosting + alertas de errores (Sentry u otro) + chequeo de `/health` | Métricas y paneles cuando haya equipo | Grafana, Better Stack |
| **Protección** | Límites de frecuencia por IP y por wallet; CDN delante | Reglas de firewall de la CDN; verificación anti-bots en el foro | Cloudflare delante de todo |

## 4. Moderación

Al inicio es **centralizada** (`DISENO.md` §10 bis). Lo mínimo para el foro:

- Botón de **reportar** y una **cola de moderación** para el equipo.
- **Roles** guardados en la base (fan, moderador, admin), para que después se puedan dar a miembros del fandom sin rehacer nada.
- **Registro de cada acción de moderación** (qué se ocultó, quién y por qué). Sirve para la confianza hoy y para pasar la moderación al fandom mañana.
- Freno al spam: límite de mensajes por cuenta y por periodo, lista de palabras, y que escribir pida iniciar sesión con wallet.
- El modelo de recompensas para moderadores del fandom queda pendiente. [Abierto]

## 5. Costos aproximados por etapa

Estimaciones en dólares al mes, sin impuestos. Las etapas 2 y 3 dependen mucho del tráfico real; son órdenes de magnitud, no presupuestos.

| Pieza | 1. Prototipo (Testnet, pocos usuarios) | 2. Crecimiento (miles de usuarios) | 3. Gran escala (cientos de miles o más) |
|---|---|---|---|
| Web (Vercel) | $0 (Hobby) | $20 (Pro, incluye $20 de uso) + uso extra | Cientos; o Enterprise |
| Lector + API | $0 a $7 (Render) o €5.49 (Hetzner CPX02) | $7 a $25 (Render) o €9.99 a €16.99 (Hetzner) | Varias máquinas; cientos |
| Base de datos | $0 (Neon Free o Supabase Free) | $25 (Supabase Pro) o Neon por uso | Cientos a miles, con réplicas |
| Imágenes (R2) | $0 (10 GB gratis) | Centavos a pocos dólares | Decenas |
| Caché (Upstash) | No hace falta | $0 a pocos dólares | Decenas |
| Buscador dedicado | No hace falta | No hace falta | Decenas a cientos |
| **Total aproximado** | **$0 a $10** | **$50 a $150** | **$500 a varios miles** |

Notas:
- **Vercel Hobby** pausa la cuenta si se pasa de sus límites y no permite comprar más uso; Vercel presenta Pro como el plan para negocios. Antes de recibir dinero real conviene pasar a Pro y revisar sus términos.
- **Supabase Free** pausa los proyectos tras una semana sin actividad; **Neon Free** no menciona pausa por inactividad en su página de precios, pero limita a 1 GB por proyecto.
- **Render** tiene un plan gratis para servicios; un lector que debe estar siempre leyendo encaja mejor en un plan de pago o en un servidor propio pequeño.
- La **reserva de XRPL** (1 XRP por cuenta más 0,2 XRP por objeto) la paga cada fan al activar su wallet, no el proyecto.

## 6. Cómo crece cada pieza

1. **Prototipo:** lo que había el 13 de diciembre de 2026. SQLite servía mientras solo el lector escribía; se retiró en el hito 1.
2. **Al llegar el foro:** pasar a PostgreSQL administrado, porque web y lector escriben a la vez. El esquema actual de `store.py` se traslada casi igual.
3. **Más lecturas:** caché en la CDN para páginas de rankings y tendencias; réplica de lectura de la base.
4. **Más búsqueda:** sumar Meilisearch o Typesense alimentado desde Postgres.
5. **Más votos:** separar lector y API; un lector por cadena; nodo de XRPL propio o de proveedor.
6. **Más comunidad:** roles de moderación al fandom, con el registro de acciones ya existente.

## 7. Recomendación y lo que decides tú

Recomendación: **Next.js en Vercel + lector Python en un servidor pequeño siempre encendido + PostgreSQL administrado + R2 para imágenes**, con foro propio sobre la misma base. Son cuatro piezas, todas con plan gratis o muy barato para empezar, y cada una crece cambiando de plan.

Actualización del 13 de diciembre de 2026: el fundador decidió foro propio, lector en Render, escribir en el foro solo con wallet hasta alcanzar madurez y PostgreSQL desde el inicio. También eligió Neon: en la alpha los datos voluntarios se ligan a la wallet con consentimiento y las cuentas con correo llegan después. Detalle en `PLAN_ALPHA.md` §3.

Decisiones que se le presentaron:
- Neon o Supabase (Supabase trae cuentas y almacenamiento; Neon es solo base de datos y no se pausa por inactividad).
- Foro propio o Discourse autoalojado.
- Render o un servidor propio (Hetzner u otro) para el lector.
- Si se puede escribir en el foro sin wallet (correo o redes) o solo con wallet.
- Cuándo pasar de SQLite a PostgreSQL. (Resuelto: desde el inicio, [PLAN_ALPHA.md](PLAN_ALPHA.md).)

## Fuentes (consultadas el 13 de diciembre de 2026)

- Vercel, precios y plan Hobby: https://vercel.com/pricing y https://vercel.com/docs/plans/hobby
- Neon, precios: https://neon.com/pricing
- Supabase, precios: https://supabase.com/pricing
- Cloudflare R2, precios: https://developers.cloudflare.com/r2/pricing/ (el precio de almacenamiento estándar sube de $0.015 a $0.0185 por GB-mes para suscripciones nuevas desde el 1 de enero de 2027)
- Render, precios: https://render.com/pricing
- Hetzner Cloud, Regular Performance: https://www.hetzner.com/cloud/regular-performance/ (precios en euros, sin IVA, ubicación HEL1)
- Upstash Redis, precios: https://upstash.com/pricing/redis
- Discourse, precios: https://www.discourse.org/pricing
- XRPL, reservas: https://xrpl.org/docs/concepts/accounts/reserves
