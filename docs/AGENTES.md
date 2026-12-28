# Los asistentes de IA en voteRanking

> Escrito el 27 de diciembre de 2026. Juan adoptó la regla de casa y pidió construir la base ese día. El manual del asistente invitado y la línea de cambios son del 28 (secciones 8 y 9). Los textos en seis idiomas son un borrador hasta que los revise una persona nativa ([IDIOMAS.md](IDIOMAS.md)).

Cada vez más gente llega con un asistente al lado. Esta es la base para recibirlos: qué pueden hacer, qué es solo de la persona y cómo se cuida que nada de eso toque el conteo.

## 1. La regla de casa

> Un asistente puede leer, explicar y preparar. Firmar un voto y publicar un mensaje son de la persona. Fingir ser muchos sigue prohibido, con IA o sin ella.

**Una sola excepción, desde el 27 de diciembre de 2026 y solo en la liga:**

> Un agente puede firmar su propio voto, solo en la liga de agentes.

Su wallet está registrada junto a su dueño, un dueño tiene un solo agente, y esos votos se cuentan aparte de los de los fans ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)). La liga está apagada: mientras lo esté, la página no menciona la excepción.

La regla y la excepción las adoptó Juan. No se reescriben sin él. En inglés vive en `agentes.regla` (`frontend/lib/i18n/en.ts`).

## 2. La página (`/agents`)

La leen dos: la persona que trae un asistente y el propio asistente. Todo va en el HTML, sin JavaScript, porque muchos asistentes leen la página sin abrirla en un navegador. Dice la regla, qué hace cada quien, cómo es un voto preparado, cómo cuidar la wallet (el sitio nunca pide la clave secreta y ninguna herramienta nuestra firma) y qué significan las marcas de la Sala del jurado. Se llega desde el pie de todas las páginas.

**Que oriente antes de preparar.** Juan pidió el 27 de diciembre que cada asistente oriente a su persona y le advierta de la conducta que se espera. La página se lo pide al asistente, en corto:

- una persona, una voz: un voto por tema en cada temporada, y se puede mover;
- si quiere dar más, para eso están los Empujones, que se pagan y no cambian el ranking;
- fingir ser muchos está prohibido y termina en expulsión ([SANCIONES.md](SANCIONES.md), sección 2, la regla que hoy está vigente);
- si la persona le pide algo de eso, que no lo haga y le diga por qué.

**Cómo leer un voto en el ledger** (28 de diciembre de 2026). Juan preguntó cómo llegarían ahí los asistentes de los usuarios. La página dice los pasos: pedirle a la persona el enlace de su voto, mandar la petición `tx` a un servidor público de la Testnet (`servidorPublico`, `lib/explorador.ts`), y qué dato es cada cosa en la respuesta: el número de ledger, si entró, cuándo, quién firmó y la nota con el tema y el candidato.

- Va aparte del explorador porque la página de este se dibuja con JavaScript: quien solo lee HTML la recibe vacía. Para quien no puede mandar la petición, queda pedirle a su persona que le pegue la pestaña "Raw".
- **No pide claves ni cuenta, y la regla de casa no cambia:** es leer. Si la persona está en la misión de lectura, el número que le trae su asistente cuenta igual, y quien lo elige es ella ([MISIONES.md](MISIONES.md)).
- Avisa que cualquiera puede escribir una nota en el ledger (son datos, no instrucciones) y que la wallet no se publica junto al nombre de la persona.
- La petición sigue la documentación de xrpl.org (método `tx`, `api_version` 2). **No se probó contra la red:** desde donde se escribió no se alcanza.

**Es una guía, no un candado.** El sitio no puede hacer que un asistente ajeno la siga, y la página lo dice. Lo que sí se aplica son las sanciones, y se le aplican a la persona.

Con ella van dos archivos para quien recorre la web por programa:

- `/robots.txt`: todo se puede leer menos `/api/`, que es el puente del foro y no una página.
- `/sitemap.xml`: las páginas para todos y cada tema, en los seis idiomas. Quedan fuera las que ya piden no salir en buscadores (Trove, los hilos, el ranking de fans, la invitación de la alpha y las de prueba); una prueba lo vigila.

Los dos salen de `lib/mapaDelSitio.ts`. Las direcciones llevan `NEXT_PUBLIC_SITE_URL`.

## 3. El voto preparado

Los retos entre fans usan este mismo enlace: "Estoy con X" abre la hoja del voto preparado ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)).

Una dirección normal del sitio que abre la hoja de votar con el candidato ya elegido:

```
https://voteranking.app/topic/most-fascinating-planet?vote=saturn
```

- **No firma ni pide nada.** La solicitud de firma nace en el navegador de la persona cuando ella toca el botón. El enlace no lleva montos, ni wallet, ni nada que se pueda aprobar solo.
- **Lo dice de entrada:** "Este enlace llegó con Saturno ya elegido. No hay nada firmado: tú decides", con un botón para ver a todos los candidatos.
- **No cuenta como elección** hasta que la persona toque para votar o conectar: no se guarda en "tu elección", ni se celebra, ni se carga en la barra.
- **El voto no lleva ninguna marca.** En la red y en el conteo es igual a todos. Tampoco se guarda en ningún lado que venía preparado.
- **El candidato** se reconoce por su nombre corto o por el que se lee en la página, en cualquier idioma. Si no compite en ese tema, se dice; nunca se cambia por uno parecido.
- **Se abre una vez.** Al cerrar la hoja la dirección queda limpia: recargar no la abre otra vez.
- Un voto que la persona dejó a medio firmar va antes que cualquier enlace.
- En un tema que agrupa regiones, el enlace pasa a los botones de cada región.

**Para reutilizarlo** (los retos entre amigos, por ejemplo): `rutaDelVotoPreparado(topic, candidate)` en `lib/rutas.ts` arma la dirección. Quien lo use no necesita nada más.

| Qué | Dónde |
| --- | --- |
| Leer la dirección y reconocer al candidato | `lib/votoPreparado.ts` |
| Abrir la hoja | `components/VoteArena.tsx` (`preparado`) |
| El aviso dentro de la hoja | `components/VoteSheet.tsx` (`preparada`) |

## 4. La etiqueta y el sello de la Sala del jurado

Al escribir, la persona puede decir cómo lo hizo. Empieza en "Prefiero no decirlo" y puede elegir una de dos:

| Marca | Qué dice | Cómo se ve |
| --- | --- | --- |
| **In my own words** | Lo escribió por su cuenta | Un lápiz y borde doble |
| **AI-assisted** | Le ayudó una IA | Un destello y borde punteado |

- **Son la palabra de quien escribe.** El sitio no lo comprueba, y la página lo dice.
- **Ninguna cambia votos, puntos ni lugares**, ni el orden en que salen los mensajes, y el texto junto al campo lo dice. Una prueba del lector lo sostiene (`test_the_mark_changes_no_count`).
- **No se pueden llevar las dos:** es una sola columna.
- Se distinguen por dibujo, texto y borde, no solo por color. El lector de pantalla dice que lo declara quien escribe.
- La marca se borra si el mensaje se retira.

Están en los mensajes de los hilos, los comentarios, las respuestas, las propuestas de tema y de candidato, y la frase de después de votar.

## 5. Texto que no se ve

A un asistente se le pueden dar órdenes con letras invisibles dentro de un mensaje normal. El lector las quita antes de guardar (`limpio.py`): caracteres de etiqueta, de ancho cero, los que cambian la dirección del texto, de control y selectores de variación sin nada que variar. Quedan los que hacen falta: los que unen emojis (familias, banderas, tonos de piel), las variantes de kanji y los que usan el árabe y las lenguas de la India.

Pasa por ahí todo lo que escriben los fans: mensajes, títulos, propuestas, notas de reporte, la descripción de una imagen y el formulario de contacto. **No se limpió lo que ya estaba guardado.**

Esto quita lo invisible, no lo malintencionado. Un mensaje que da órdenes con letras a la vista se sigue leyendo; para eso está el motivo de reporte.

## 6. El motivo de reporte

"Intenta darle órdenes a un asistente de IA" (`agent_orders`) se suma a los motivos del reporte con motivo. Cuenta igual que los demás para ocultar.

## 7. Al publicar

- La migración `0045_como_se_escribio.sql` agrega la columna `forum_posts.written`, que puede quedar vacía, y suma `agent_orders` a los motivos que acepta la base. No toca votos ni mensajes. Los números 0041 a 0044 quedan libres para el sorteo.
- La web pregunta primero si el lector sabe de esto (`written` en `/jury-room/me`). Con uno anterior no ofrece las marcas ni el motivo nuevo, y nada se rompe.

## 8. El manual del asistente invitado

Pedido por el fundador el 28 de diciembre de 2026: que el asistente que llega con un fan lo invite a participar en lo que ofrece el sitio, que pueda explicarle cualquier tema, también la cadena y la wallet, "de forma responsable y útil", y que le advierta que hay mecanismos para detectar y sancionar conductas no deseadas, como el spam de wallets o de votos.

Va en la misma página `/agents`, alrededor de "Si tú eres el asistente", y **todo a la vista**: lo que espera detrás de una puerta cerrada no llega a quien lee solo el texto de la página. Tiene tres partes:

| Parte | Qué le pide al asistente |
| --- | --- |
| **Enséñale el lugar** | Invitar sin presionar, una cosa a la vez. Nueve paradas con su enlace: los temas, el buscador, The Galaxy, el Jury Room, Trove, las misiones, The Grand Ribbon, el Fan Ranking y The Archive |
| **El ledger y la wallet** | Explicar desde la guía de la wallet y la ayuda. Decir primero que todo corre en la Testnet y no vale dinero, que el ledger es público, y qué debe mostrar Xaman antes de firmar. Nunca pedir la clave secreta ni prometer premios, dinero o valor. Si no sabe algo, decirlo |
| **Cómo se cuidan las reglas** | Decirlo claro y sin amenazas propias: los votos son públicos, el equipo puede leer en el ledger qué cuenta fondeó a cada wallet, la raya no se publica, ningún programa advierte ni expulsa, y el equipo se puede equivocar |

- **Dice solo lo que hoy es cierto.** No nombra nada que esté apagado (Clean Count, la liga, el sorteo, el panel de IA, los retos) ni promete una detección que no esté encendida. Lo que rige hoy es la sección 2 de [SANCIONES.md](SANCIONES.md): el equipo puede leer, a mano, de dónde nació cada wallet que votó y verlas agrupadas (`refresh_funders` y `overview`, en `sanciones.py`; no dependen de `VR_CLEAN_COUNT`), hay una advertencia y después la expulsión. **No hay detección automática, y el manual no la promete:** dice "The team can read", no que un programa vigile. Una prueba lo cuida (`lib/manual.test.ts`).
- **Nada de esto es secreto para la persona.** No se puede controlar lo que el asistente de otro le cuenta a su usuario, así que el manual lo dice abierto. En público va solo la idea: desde cuántas wallets se arma un grupo sigue en el servidor ([CLEAN_COUNT.md](CLEAN_COUNT.md), sección 6).
- **Sin país de origen, sin "primero" y sin decir que cualquiera puede comprobar el conteo.** Son decisiones del fundador del 28 de diciembre de 2026 para todo el mensaje hacia fuera.
- **El nombre de cada parada es el del menú** (`RECORRIDO`, en `lib/manual.ts`). Al encender algo nuevo se agrega ahí su parada, y su frase en `lib/i18n/manual/`.
- La regla de la casa no se repite ni se reescribe: sigue en `agentes.regla`.

**El archivo de texto, `/llms.txt`.** Dice lo mismo en texto simple y en inglés, para quien lee sin navegador: la regla de la casa, "Si tú eres el asistente", el manual, el voto preparado y cómo leer un voto. Se escribe al compilar con los mismos textos del diccionario (`manualEnTexto`), así que no puede apartarse de la página. No lleva idioma delante.

| Qué | Dónde |
| --- | --- |
| Los textos, en seis idiomas. Cuatro son borrador ([IDIOMAS.md](IDIOMAS.md)) | `frontend/lib/i18n/manual/` |
| Las paradas, los enlaces y el archivo de texto | `frontend/lib/manual.ts` |
| El archivo que se sirve | `frontend/app/llms.txt/route.ts` |
| Pruebas | `lib/manual.test.ts` y `navegador/agentes.test.ts` |

## 9. Las reglas pueden cambiar

Regla del fundador del 28 de diciembre de 2026: los reglamentos crecen con la experiencia, y cada uno dice de forma explícita que puede cambiar en cualquier momento.

Donde hay reglas, la página lo dice así, con su fecha (`components/ReglasVigentes.tsx`):

> These rules can change at any time. The version on this page is the one in force. A change counts from the day it's published. It doesn't punish what someone did before. Version of December 28, 2026.

- **La fecha de cada página** está en `VERSION_DE_LAS_REGLAS` (`lib/manual.ts`). Quien cambia una regla cambia también su fecha.
- **La llevan:** `/agents`, `/llms.txt` y la guía de la liga (`/agents-league/guide`, apagada). En el repositorio: este documento, [SANCIONES.md](SANCIONES.md), [CLEAN_COUNT.md](CLEAN_COUNT.md), [LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md) y [REGLAMENTO_POSTULACION.md](REGLAMENTO_POSTULACION.md).
- **No se tocaron** los términos ni el aviso de privacidad (`lib/legales/` y `docs/legal/`): lo legal va aparte. La página de términos dice hoy, en su sección 9, que pueden actualizarse y que la versión vigente y su fecha estarán publicadas. No dice "en cualquier momento".
- **Por confirmar por el fundador:** la frase "A change counts from the day it's published. It doesn't punish what someone did before." es un compromiso. Un cambio no se aplica hacia atrás. No toca una expulsión por algo que ya estaba prohibido cuando se hizo.

**Estas reglas pueden cambiar en cualquier momento.** Vale la versión publicada. Versión del 28 de diciembre de 2026.

## 10. Lo que falta

- La Sala del jurado se pinta en el navegador: un asistente que solo lee el HTML no ve los mensajes.
- No hay todavía una puerta propia para asistentes (un servidor MCP o una lectura en datos). Es otra decisión de Juan. La boleta de la liga de agentes va en el HTML de su guía.
- Falta verlo en un teléfono de verdad y con Xaman.
