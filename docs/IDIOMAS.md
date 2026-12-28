# Idiomas

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**. Un "postulado" que ya compite es un **candidato**, y su "etiqueta", la **ficha**.

La web se puede leer en seis idiomas. Cada quien la abre en el idioma de su navegador si es uno de los seis, y si no, en inglés. El botón de idioma de la cabecera cambia a cualquiera de ellos.

| Código | Idioma | Dirección |
|---|---|---|
| `en` | English (de base) | `/en` |
| `es` | Español | `/es` |
| `ja` | 日本語 | `/ja` |
| `ko` | 한국어 | `/ko` |
| `pt` | Português (Brasil) | `/pt` |
| `de` | Deutsch | `/de` |

Decisiones de Juan (15 de diciembre de 2026): botón de idioma con inglés por defecto y esta lista de seis. La lista se eligió a juicio, pensando en dónde hay más comunidad de fans y de cripto; no salió de un estudio de mercado.

Decisión de Juan (27 de diciembre de 2026, "Sí, por navegador"): una dirección sin idioma se abre en el idioma del navegador, para quitar fricción a quien llega por primera vez. Reemplaza lo del inglés por defecto del 15 de diciembre. Lo que se muestra al mundo se sigue escribiendo primero en inglés ([TRADUCCION.md](TRADUCCION.md)).

> **Las traducciones son borradores.** El inglés es el idioma de base: lo que se muestra al mundo se escribe primero en inglés. El archivo `es.ts` sigue siendo el diccionario de origen del código, el que define la forma que copian los demás, porque los textos nacieron en español. Los otros cinco idiomas, también el inglés, se tradujeron de una sola pasada, tuvieron una pasada de pulido el 15 de diciembre de 2026 y todavía no los ha revisado una persona nativa. Antes de anunciar la web en un idioma conviene que alguien que lo hable la recorra. Las dudas concretas para esa revisión están al final de esta página.

## Cómo funciona

- **Una dirección por idioma.** Cada página vive bajo su idioma: `/en/jury-room`, `/ja/jury-room`, `/de/topic/best-fruit`. El resto de la dirección no se traduce (sigue siendo `/jury-room`, `/search`, `/guide/wallet`). Así cada idioma se puede compartir y los buscadores lo encuentran; cada página declara sus equivalentes en los demás idiomas (`hreflang`).
- **Una dirección sin idioma se abre en el de la persona.** Es el dominio solo, un enlace de antes o el QR de un voto (`/A` y `/B`). Lleva a la misma página, y el idioma se decide en este orden:
  1. El que eligió con el botón en ese navegador.
  2. El primero de los idiomas de su navegador (la cabecera `Accept-Language`) que esté entre los seis, en su orden de preferencia. De una variante cuenta el idioma: `es-MX` es español y `pt-PT`, portugués.
  3. Inglés, si ninguno está o el navegador no dice nada, como pasa con los buscadores.
- **Una dirección que ya trae idioma no cambia.** Un enlace compartido en `/ja` se abre en japonés para todos.
- **Del navegador no se guarda nada.** No se mira la región ni la dirección de internet, y el idioma del navegador solo sirve para esa redirección, que ningún caché guarda. Se decide en `frontend/middleware.ts`, con `idiomaDeLlegada` (`lib/i18n/idiomas.ts`).
- **El botón recuerda la elección.** Al elegir un idioma se guarda en la cookie `vr-idioma` (un año; solo guarda el código del idioma). Desde entonces las direcciones sin idioma van a ese idioma, diga lo que diga el navegador.
- **Con cuenta.** Quien entra a su cuenta en un navegador donde nunca usó el botón pasa al idioma que guarda su cuenta ([CUENTA.md](CUENTA.md), sección 7).
- **El botón** (`components/SelectorDeIdioma.tsx`) muestra cada idioma escrito en su propia lengua y lleva a la misma página en el idioma elegido, con todo y lo que siga en la dirección (`?view=alltime`). Es una lista de enlaces dentro de un `<details>`: funciona con teclado, con lector de pantalla y sin JavaScript. Cada opción lleva su atributo `lang`, la actual se anuncia como "idioma actual", y se cierra con Escape o tocando fuera. Al tocar un idioma, los textos y la página empiezan a bajar a la vez (`components/idiomas/precargar.ts`) y el renglón dice "Cambiando…" hasta que llega. La misma lista (`ListaDeIdiomas`) sale también en Ajustes, la hoja del engranaje ([EN_EL_CELULAR.md](EN_EL_CELULAR.md)).
- **La letra.** Las dos letras de la identidad solo traen el alfabeto latino. El japonés y el coreano se muestran con la letra del sistema de cada persona (`--letras-cjk` en `app/globals.css`), sin descargar nada más.

## Dónde viven los textos

Todo en `frontend/lib/i18n/`:

| Archivo | Qué hay |
|---|---|
| `idiomas.ts` | La lista de idiomas y la lógica de las direcciones con idioma. |
| `es.ts` | El diccionario de origen: todos los textos de la web, en español. Define la forma (`Textos`). |
| `en.ts`, `ja.ts`, `ko.ts`, `pt.ts`, `de.ts` | El mismo diccionario en cada idioma. Cada uno trae sus reglas de plurales, ordinales y números. |
| `index.ts` | `textos("ja")` da el diccionario de ese idioma. |
| `rico.ts` | Las frases con piezas dentro: `"Va primero {lider}"`, `"Lee la {guia:guía de wallet}"`. Cada idioma pone las marcas donde le suene natural. |
| `comparar.ts` | Compara un diccionario con el de origen; lo usan las pruebas. |

En las páginas del servidor los textos se piden con `textos(lang)`; en los componentes del navegador, con `useTextos()` (`components/Idioma.tsx`). Al navegador solo viaja el diccionario del idioma de la página: cada idioma tiene su proveedor en `components/idiomas/` (un pedazo de JavaScript por idioma), y ningún componente del navegador importa `lib/i18n/index.ts`, que trae los seis (las pruebas de `lib/carga.test.ts` lo vigilan). Los enlaces internos usan `<Enlace>` (o `useRuta()`), que conservan el idioma. Los errores del foro y de la wallet viajan como código y se dicen con `useDecir()` (`lib/problemas.ts`).

## Qué se traduce y qué no

**Se traduce** toda la interfaz: cabecera y pie, portada, página de ranking y sus gráficas, el voto y la fiesta, la página para compartir un voto y su imagen, La Galaxia, el buscador, el foro, el ciclo de postulación, la moderación, la guía de la wallet, la página de identidad, los avisos de error de la wallet, las descripciones de los dibujos y los resúmenes para lector de pantalla.

**No se traduce todavía** lo que es contenido, no interfaz:

- Los títulos y descripciones de los rankings, y los nombres de candidatos, comunidades y dimensiones salen de la base de datos tal como se escribieron (hoy, en inglés, el idioma base). Con la capa de traducción (`docs/TRADUCCION.md`) el lector los manda traducidos cuando hay traducción guardada, y la web marca las que son automáticas y aún sin revisar.
- Lo que escribe la gente en el foro se muestra en su idioma original, con un botón **Traducir** (`docs/TRADUCCION.md`).
- Los datos de muestra que se ven cuando el lector no responde (`lib/demo.ts`).
- Los avisos del servidor del foro: el servidor contesta en inglés, el idioma base, con un código para cada aviso. Cada idioma, también el español, dice su propia frase por código (`foro.errores` en los diccionarios). Un aviso con un código nuevo se vería en inglés hasta sumarlo a los diccionarios.
- Los nombres de los menús de Xaman en la guía se dejan en inglés en todos los idiomas, porque así salen en la app.

## Para sumar un idioma

1. Una línea en `IDIOMAS` (`lib/i18n/idiomas.ts`): código, nombre en su propia lengua y localidad.
2. Su diccionario en `lib/i18n/`, copiando `es.ts` y traduciendo. Mismas claves, mismas `{marcas}`, mismas funciones.
3. Su entrada en `DICCIONARIOS` (`lib/i18n/index.ts`).
4. Su proveedor para el navegador: `components/idiomas/<código>.tsx` (copiando `es.tsx`) y su línea en `components/idiomas/index.tsx`.

Nada más: las rutas, el botón, los `hreflang` y las pruebas salen de la lista. TypeScript avisa si al diccionario le falta o le sobra algo.

## Para cambiar o añadir un texto

Se cambia en `es.ts` y en los otros cinco diccionarios a la vez. Si es un texto nuevo, la compilación falla hasta que esté en todos.

## Pruebas

`npm test` (en `frontend/`) vigila, entre otras cosas, que:

- cada idioma tenga la misma forma que el español: mismas claves, mismas marcas en cada frase y funciones que reciben lo mismo (`diccionarios.test.ts`);
- ningún texto esté vacío o roto, ni use marcas registradas de otros;
- los títulos quepan en un celular y la descripción en un resultado de búsqueda;
- haya frase para cada código de error del foro y del lector, y descripción para cada dibujo;
- ningún idioma se haya quedado con frases en español;
- las direcciones con idioma se armen bien, el idioma del navegador se lea en su orden, y una cookie o una cabecera rara no mande a ningún lado raro (`idiomas.test.ts`).

`npm run test:compilado` comprueba en el sitio compilado a dónde manda cada dirección sin idioma, y `npm run test:navegador`, la primera visita y el botón en Chromium (los dos en su `idiomas.test.ts`).

Las pruebas no juzgan si una traducción suena bien: eso lo decide una persona que hable el idioma.

## Palabras que se dicen igual en los seis idiomas

Acuerdos de la pasada de pulido del 15 de diciembre de 2026, para que los seis diccionarios digan lo mismo:

- **Quien compite en un ranking es un "candidato"** (candidate, 候補, 후보, candidato, Kandidat), nunca un "miembro". La ronda de cada inicio de temporada se llama en pantalla "ronda de candidatos nuevos".
- **El lector de la cadena no se nombra al público.** Es una pieza interna: los avisos dicen "el sitio", "el conteo" o "la cadena".
- **La vista "Hoy" muestra los votos vigentes de la temporada.** Cuando un texto da un total de esa vista dice "en la temporada", no "hoy".
- **El voto gratis es uno por wallet y temporada en cada ranking**, y así lo dice la guía.
- **Lo que se despide es un tema**, no un ranking ("Despedida de un tema").
- **La web habla en plural** cuando algo falla ("No pudimos leer tus votos"), no en primera persona.

## Dudas para la revisión nativa

Lo que la pasada de pulido dejó anotado para quien revise cada idioma. No son errores confirmados: son los puntos donde hace falta el oído de una persona nativa.

**El lema, en los seis idiomas**

- Juan eligió el 21 de diciembre de 2026 "Rank what you love. Together, live." y "Ordena lo que amas. Entre todos, en vivo.". En japonés, coreano, portugués y alemán es un borrador: 「好きなものを、みんなで、ライブでランキング。」, "좋아하는 것을 다 함께, 실시간으로 랭킹하세요.", "Ordene o que você ama. Juntos, ao vivo." y "Ordne, was du liebst. Gemeinsam, live.".

**Las tres frases de los retos**

- Juan eligió el 27 de diciembre de 2026 "Who's with me?", "You in?" y "Same pick?". En los otros cinco idiomas son borradores: la lista está en [RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md).

**Inglés**

- "Check the box" y las comas en serie siguen el uso de Estados Unidos; confirmar que esa es la variante que se quiere.
- El tono de fiesta de la portada.

**Japonés**

- 「定着済み」 como etapa "consolidado" y 「グランドランキング」 para el gran ranking.
- 「応援」 sirve a la vez para apoyar una postulación y para apoyar al proyecto.
- 「ノミネート」 frente a 「推薦」 (el formulario dice 推薦理由).
- Títulos en volitivo llano (投票しよう, 作ろう) y 「読むのは誰でもOK。」 junto al resto en です/ます.
- 「入れてから7日たつと動かせます」 y 「無料票を動かせるのは7日ごと」: si expresan bien la espera.
- 「パペルピカド（切り紙飾り）」 y センパスーチル en la portada.
- 「銀河」 como nombre de la página del mapa y 「星系」 para los rankings (21 de diciembre de 2026).

**Coreano**

- Partícula tras el nombre del candidato: quedó "에" en todo el archivo; con personajes lo natural sería "에게".
- Contador de candidatos "개" (raro si los candidatos son personajes: "명").
- "오늘" como nombre de la vista que en realidad muestra la temporada; quizá "현재".
- "자리 잡음" y "큐레이션 중" como etiquetas de etapa; "버림 / 버리기" para descartar un mensaje.
- "응원하기" sirve a la vez para apoyar al proyecto y para respaldar una postulación.
- "포셋(faucet)": confirmar el término que usa la comunidad coreana de XRPL.
- "은하" como nombre de la página del mapa y "항성계" para los rankings (21 de diciembre de 2026).

**Portugués (Brasil)**

- "Temporada 1 rolando" y "Valeu" (coloquiales) junto a "Obrigado" en la página de apoyo.
- "movê-lo" y "abri-lo": correctos, pero algo formales para la voz de fiesta.
- "indicado / indicação" para postulado; "curadoria" como etapa; "protocolo" para el folio; "treino" para el modo práctica.
- "tópico" para hilo y "denúncia" para reporte: pueden sonar fuertes en un foro de fans.
- "Animações em andamento" como estado del botón; "Limão" para el color lima.

**Alemán**

- El botón de votar pasó de "Stimmen" a "Abstimmen" (dos letras más): verlo en la fila de candidatos en un teléfono.
- "Kandidat / Kandidaten" en masculino genérico, mientras los roles van neutros ("Moderation").
- "Allzeit" como nombre de vista; "Kuratierung" como etapa; "Folie" para cada lámina del carrusel.
- "Papel picado" sin traducir.
- "Knopf" frente a "Button" y "Handy": registro.
