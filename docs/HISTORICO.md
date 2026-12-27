# The Archive (El Archivo): las votaciones pasadas

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Punto 44 de la revisión de la alpha (21 de diciembre de 2026): una consulta histórica de todas las votaciones previas.

La página es `/{idioma}/archive`. Se llama **The Archive** (El Archivo) por decisión de Juan, el mismo día. En japonés, coreano, portugués y alemán es アーカイブ, 아카이브, O Arquivo y Das Archiv: **borradores**, falta el oído de alguien nativo. Se llega desde el pie de todas las páginas y desde cada ranking.

## 1. Qué enseña

- **Los resultados finales** de cada temporada cerrada de cada ranking: ganador (o empate), orden completo, votos, Empujones si hubo (en su columna, sin dar lugar), fans y la huella de la foto.
- **Los rankings archivados**, que ya no salen en la portada ni en el buscador, con enlace a su página.
- Filtros por temporada y por tema, y páginas de 24 resultados.
- Desde cada resultado se va a la gráfica de cómo se movió esa temporada y a todas las temporadas de ese ranking.

Los datos son las fotos que el lector ya tomaba al cerrar cada temporada (`season_snapshots`, docs/DATOS_EN_RED.md). Desde el 21 de diciembre de 2026 hay además una copia aparte para cuando la red de pruebas se reinicia (sección 5, migración 0027).

**Hoy está vacía a propósito.** Al 21 de diciembre de 2026 ninguna temporada ha cerrado: la primera de los 43 rankings termina el 28 de febrero de 2027 (UTC). Mientras tanto la página dice cuándo llegará el primer resultado.

## 2. Qué no se guarda hoy

| Qué | Consecuencia |
| --- | --- |
| La temporada que está en curso cuando la Testnet se reinicia | La temporada sigue desde cero y aquí no sale lo que llevaba. Desde la migración 0038 sus votos quedan archivados en la base, sin mostrarse (sección 5). |
| La gráfica voto por voto de un resultado conservado | No se enseña. Queda el orden final; desde la migración 0038, los votos están en el archivo y la gráfica se podría rehacer. |
| Las fotos se pueden rehacer | Un voto leído tarde, `rebuild` o una wallet expulsada después cambian un resultado pasado, y su huella. Publicar la huella en XRPL sigue abierto. |
| Los nombres de entonces | Se enseñan los de hoy. |
| Quién se retiró a media temporada | No sale en el orden final. |

## 3. Un ranking archivado

Su página sigue abierta con su tabla, sus gráficas y sus temporadas. Antes seguía ofreciendo votar, y el lector rechazaba ese voto: ahora dice que ya no recibe votos y enlaza a sus votaciones pasadas.

## 4. Dónde está cada cosa

- Lector: `indexer/voteranking_indexer/pasadas.py`, ruta `GET /past-votes`. Un lector anterior responde 404 y la página queda en su estado vacío.
- Web: `app/[lang]/archive/page.tsx`, `lib/pasadas.ts`; textos en la sección `historico` de cada diccionario.
- Pruebas: `indexer/tests/test_historico.py`, `lib/pasadas.test.ts` y las de accesibilidad.

## 5. Si la Testnet se reinicia

Decisión de Juan (21 de diciembre de 2026): "Guardarlos aparte".

Cuando la red de pruebas se reinicia, el lector olvida todo lo leído de la cadena y vuelve a empezar (docs/DATOS_EN_RED.md). Justo antes, en la misma transacción, `engine.keep_results` copia a `saved_results` y `saved_result_rows` el resultado de cada temporada cerrada que tuvo votos, con su huella y sus fans, y a `saved_farewells` quién quedó arriba en cada ranking archivado. Solo se copian cuentas por candidato, igual que en las fotos: **ninguna wallet**.

- **Qué se enseña.** La vista `past_results` usa la foto de la red de hoy; si falta o quedó en cero, usa la copia. Un segundo reinicio no pisa lo guardado con ceros.
- **Cómo se nota.** `GET /past-votes` marca esos resultados con `saved: true` y la página lo dice: sus votos ya no están en la cadena y la huella no se puede comprobar ahí.
- **`resync` a mano** hace la misma copia. Si la red no se había reiniciado, al releerla vuelven sus votos y manda su foto.
- **Los votos, uno por uno**, van a otro lugar: `archived_votes`, que esta página no lee. Ahí sí queda la wallet de cada voto. Regla 3 de uso del ledger ([DATOS_EN_RED.md](DATOS_EN_RED.md), secciones 1 bis y 7).
- **Una expulsión posterior** ya no cambia un resultado guardado: sus votos no están para volver a contarlos.
