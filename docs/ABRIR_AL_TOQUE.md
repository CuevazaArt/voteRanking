# Abrir al toque: que cada enlace responda en el acto

La página de un tema se arma en el servidor en cada visita (el 24 de diciembre de 2026, 1.4 segundos con buena red). Mientras tanto no pasaba nada: parecía que el toque no había servido.

Pedido de Juan (24 de diciembre de 2026): "Como podríamos hacer más rápida la app y todo el ciclo?", y después: "la velocidad y fiabilidad es prioritaria para mejorar la experiencia de usuario".

## Qué se ve

| Cuándo | Qué pasa |
| --- | --- |
| Al tocar | El enlace late, en el siguiente cuadro (`a:has(> .en-camino)`) |
| A las 12 centésimas | Si la página todavía no llega, sale su silueta. Un tema tiene la suya; las demás páginas comparten otra |
| Al llegar | La silueta se va en el mismo cuadro en que aparece la página |
| A los 8 segundos sin llegar | La silueta se quita y la página de antes vuelve a servir. El enlace sigue marcado |

- **Una página que ya estaba lista no enseña silueta**: llega antes.
- **Otra vista, otra temporada o un ancla de la misma página** solo marcan el enlace. Lo que ya se ve no se tapa.
- La silueta va encima y no mueve nada: quien se arrepiente y vuelve encuentra la página donde estaba. La cabecera, la barra de abajo y las hojas quedan por delante.
- El lector de pantalla oye "Cargando…". Con las animaciones en pausa, nada late.

**Por qué no `loading.tsx`.** Es lo que ofrece Next para esto, pero contesta la página a pedazos: un tema que no existe diría 200 en vez de 404, y quien llega sin JavaScript vería la silueta y no el tema.

## El primer toque

En un teléfono lento la página se ve antes de que cargue su programa, y un toque en ese rato se perdía. Decidido por Juan el 27 de diciembre de 2026: **se guarda y se responde al terminar de cargar**. Vale para "Connect wallet" y para "Vote" en la mesa.

- Un guion mínimo en `<head>` apunta el toque; cada parte, al cargar, repite el suyo (`lib/toqueGuardado.ts`, `components/useToqueGuardado.ts`).
- **Se guarda uno solo, el último.** Tocar tres veces es pedirlo una, y si el botón ya respondió, el guardado se borra: nunca salen dos firmas.
- "Connect wallet" espera a saber quién está dentro. Quien ya había entrado no conecta otra vez.
- "Vote" solo abre su hoja. Si había un voto a medio firmar, ese va primero.
- A los 30 segundos se olvida: la persona ya está en otra cosa.
- Mientras carga, el botón no cambia de aspecto.

## El tema que sigue, listo durante la fiesta

Con el voto contado, la hoja invita a otros temas. Mientras dura la fiesta, el primero de esa lista se pide por adelantado (`components/Precarga.tsx`), y al tocarlo ya está.

- Se pide 2.5 segundos después de confirmar. Antes no: la página se refresca con el voto nuevo, y ese refresco vacía lo que Next tenía listo. Hay un segundo refresco a los 17 segundos, así que se repasa cada 5 hasta los 45; si sigue listo, no se pide nada.
- **Nunca se queda un conteo viejo.** Si al llegar la copia tiene más de 15 segundos, la página se pide otra vez en silencio.
- Con ahorro de datos, o con una red 2G, no se adelanta nada.
- Cuesta una página más por voto. No cuenta ningún voto ni pregunta por la wallet.

**Desde la barra** ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), "Siguiente tema" abre la hoja del voto sin cambiar de página. Lo que esa hoja necesita se pide durante la fiesta, otra vez cuando la guía lo señala y otra al acercarse el dedo (`components/useAdelantarVoto.ts`): vale 15 segundos. Antes, al acercar el dedo se pedía el tema que se acababa de votar y no el siguiente.

## La página de un tema pide todo a la vez

Antes esperaba la ficha del tema y luego pedía lo demás. Ahora sale todo junto. Solo una temporada pedida en la dirección (`?season=`) espera a la ficha, que dice si existe.

## Dónde está

| Archivo | Qué hace |
| --- | --- |
| `lib/abrir.ts` | Los tiempos, qué silueta toca y cuándo una copia es vieja. Se prueba en `abrir.test.ts` |
| `components/AbrirAlToque.tsx` | La marca del enlace y la silueta |
| `lib/toqueGuardado.ts`, `components/useToqueGuardado.ts` | El primer toque: guardarlo y responderlo |
| `components/Idioma.tsx` | `Enlace` lleva la marca: todos los enlaces internos la tienen |
| `components/Precarga.tsx` | La página del tema que sigue |
| `components/useAdelantarVoto.ts` | La hoja para votar en el tema que sigue |
| `navegador/abrir.test.ts` | En un navegador de verdad: responde en el acto, no atrapa, 404 sigue siendo 404 |

Los botones que navegan sin ser enlaces (el buscador, La Galaxia) no llevan la marca todavía.
