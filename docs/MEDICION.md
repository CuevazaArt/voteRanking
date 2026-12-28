# Medición propia, solo con permiso

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Para la alpha cerrada (hito 6) contamos visitas y acciones para saber qué
funciona y qué no. Lo decidió el dueño del proyecto el 2026-12-17: medición
propia en Neon, sin IP, borrada a los 90 días, sin terceros. Nada se cuenta
hasta que la persona dice que sí.

## Qué ve la persona

- Un aviso **al final de la página**, dentro de `<main>` y antes del pie (no flota, no tapa el foco):
  "Help us improve the alpha?" con **Yes, count my visits** y **No thanks**
  (en español: "¿Nos ayudas a mejorar la alpha?", "Sí, cuenta mis visitas",
  "No, gracias"), y un enlace al apartado 5 del aviso de privacidad.
- **La misma pregunta sale en la hoja del voto, después del primero que cuenta**, al final y sin
  interrumpir la fiesta. Una vez por visita: si no contesta, no se insiste en el siguiente voto.
  Los votos de práctica no la sacan.
- Al contestar, la pregunta se cambia por lo que quedó elegido, con un enlace para cambiarlo, y el
  foco pasa ahí. Contestar en un lado vale para el otro.
- El aviso no sale en `/privacy` ni en `/alpha`: esas páginas tienen la
  elección dentro (tarjeta "Your measurement choice"), con el estado actual y un botón
  para activar o para dejar de contar y borrar lo guardado.
- Si el navegador pide no rastrear (Global Privacy Control o Do Not Track),
  no se pregunta ni se cuenta nada; la tarjeta lo explica.
- La respuesta se guarda en el propio navegador (`localStorage`, clave
  `vr_medicion`: `si:<código>` o `no`). Decir que no después de un sí borra el
  código y pide al lector que borre todo lo de ese código.

Estaba arriba de todo. Lo bajó Juan el 27 de diciembre de 2026: con el menú llenaba más de la mitad
de la primera pantalla de un celular. **Lo que cuesta:** quien llega y se va sin votar casi nunca lo ve,
así que las visitas contadas son sobre todo de quienes ya votaron. El voto que saca la pregunta tampoco
se cuenta: se cuenta desde que dice que sí.

## Qué se cuenta

Solo estos eventos (lista cerrada en `measure.py` y en la última migración que la toca, hoy la 0080):

| Evento | Cuándo |
|---|---|
| `page_view` | Cada cambio de página |
| `alpha_welcome` | Al llegar a `/alpha` con permiso |
| `wallet_connected` | Al conectar una wallet |
| `vote_open` | Al abrir la hoja de voto |
| `vote_signed` | Al firmar en la wallet (detalle: `free`, `move` o `paid`) |
| `vote_failed` | Si el voto no llega (detalle: `cancelled` si se canceló la firma, `rejected` si el lector lo rechazó, `late` si la confirmación tardó, `error` si falló la wallet o la red) |
| `vote_free` / `vote_paid` | Cuando la cadena confirma el voto (detalle: el tipo) |
| `share` | Al compartir (detalle: red, `copy`, `menu` o `image` si se guardó la tarjeta) |
| `comment_post` | Al publicar un comentario en un ranking |
| `forum_post` | Al abrir un tema o responder en el foro |
| `contact_sent` | Al enviar el formulario de contacto |
| `ai_panel_open` | Al abrir el panel de IA de un tema (detalle: `voted`, o `closed` si el tema ya no recibe votos; [PANEL_DE_IA.md](PANEL_DE_IA.md)) |

Para el QR dentro del voto ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)) no hay eventos propios: los eventos de un voto con QR llevan su forma al final del detalle (`free-bits`, `cancelled-bits`), `vote_open` con detalle `qr-bits` dice que la solicitud de firma quedó lista, y quien llega por el QR de un voto cuenta como una `page_view` de `/B`. Mientras se probaron dos formas hubo también `-letters` y `/A`; desde el 28 de diciembre de 2026 solo se escribe la de bits.

Con cada evento van: la ruta limpia (sin `?` ni `#`; las direcciones XRPL
salen como `:wallet` y los hashes como `:tx`), el idioma del sitio y el grupo
(`alpha` si llegó por la invitación, vacío si no). **Nunca** la dirección de la
wallet, la IP, el texto escrito ni el navegador.

## Cómo se guarda

- El navegador crea un código al azar de 32 cifras hexadecimales y lo manda
  con cada lote. El lector **no guarda el código**: guarda una huella firmada
  (HMAC) con la llave del servidor. Sin la llave no se puede volver al código.
- La llave es `VR_CONTACT_SECRET` (la misma del formulario de contacto). Si no
  está puesta, sale de la URL de la base: cambiar la contraseña de Neon cambia
  las huellas y todos parecen visitantes nuevos desde ese día.
- La IP solo la usa el limitador en memoria (40 lotes por ventana por
  visitante, aparte del cupo del foro). No se escribe en ningún lado.
- Topes diarios que cortan en silencio, sin error para la persona: 2000 eventos
  por visitante y 50 000 en total. Máximo 25 eventos por lote.
- Cada vez que llega un lote se borran las filas de más de 90 días. Si no llega ninguno, las borra el lector cada hora (`housekeeping.py`).

## Rutas del lector

| Ruta | Para qué |
|---|---|
| `POST /jury-room/measure` | Guarda un lote `{visitor, events, lang, cohort}` |
| `POST /jury-room/measure/forget` | Borra todo lo de un código `{visitor}` |
| `GET /jury-room/measure/summary?days=30` | Resumen, solo admin (sesión de wallet admin) |

Desde el sitio se llega por el puente: `/api/forum/measure`,
`/api/forum/measure/forget` y `/api/forum/measure/summary`.

## Leerlo

El resumen da visitantes, visitantes de la alpha, cuántos volvieron otro día,
visitantes y eventos por día, eventos por nombre, las 20 páginas más vistas y, de quienes votaron, cuántos
abrieron el panel de IA (`ai_panel`).
Todavía no hay pantalla: se pide con la sesión admin o se lee en Neon, por
ejemplo:

```sql
-- Visitantes por día en las últimas dos semanas
SELECT date_trunc('day', created_at)::date AS dia,
       count(DISTINCT visitor_hash) AS visitantes,
       count(DISTINCT visitor_hash) FILTER (WHERE cohort = 'alpha') AS alpha
FROM measure_events
WHERE created_at > now() - interval '14 days'
GROUP BY 1 ORDER BY 1;

-- En qué paso del voto se queda la gente
SELECT name, detail, count(DISTINCT visitor_hash) AS visitantes FROM measure_events
WHERE name IN ('page_view', 'wallet_connected', 'vote_open', 'vote_signed',
               'vote_failed', 'vote_free', 'vote_paid')
GROUP BY name, detail ORDER BY name, detail;
```

## Código

- Lector: `indexer/voteranking_indexer/measure.py`, rutas en `api.py`,
  tabla en `migrations/0015_medicion.sql`, pruebas en `tests/test_medicion.py`.
- Sitio: lógica pura en `frontend/lib/medicion.ts` (con pruebas),
  componentes en `frontend/components/Medicion.tsx`, página de bienvenida en
  `frontend/app/[lang]/alpha/page.tsx`.
- Aviso de privacidad: apartado 5 en los seis idiomas
  (`frontend/lib/legales/*.ts`) y en `docs/legal/privacidad.md`.

## Pendiente

- Revisión del abogado antes de salir de la alpha (va junto con el resto del
  aviso de privacidad).
- Una pantalla de admin para el resumen, si hace falta más allá de Neon.
