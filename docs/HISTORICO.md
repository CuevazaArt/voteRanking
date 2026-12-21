# The Archive (El Archivo): las votaciones pasadas

Punto 44 de la revisión de la alpha (21 de diciembre de 2026): una consulta histórica de todas las votaciones previas.

La página es `/{idioma}/archive`. Se llama **The Archive** (El Archivo) por decisión de Juan, el mismo día. En japonés, coreano, portugués y alemán es アーカイブ, 아카이브, O Arquivo y Das Archiv: **borradores**, falta el oído de alguien nativo. Se llega desde el pie de todas las páginas y desde cada ranking.

## 1. Qué enseña

- **Los resultados finales** de cada temporada cerrada de cada ranking: ganador (o empate), orden completo, votos gratis y pagados, fans y la huella de la foto.
- **Los rankings archivados**, que ya no salen en la portada ni en el buscador, con enlace a su página.
- Filtros por temporada y por tema, y páginas de 24 resultados.
- Desde cada resultado se va a la gráfica de cómo se movió esa temporada y a todas las temporadas de ese ranking.

Los datos son las fotos que el lector ya tomaba al cerrar cada temporada (`season_snapshots`, docs/DATOS_EN_RED.md). No hay tablas nuevas ni migración.

**Hoy está vacía a propósito.** Al 21 de diciembre de 2026 ninguna temporada ha cerrado: la primera de los 43 rankings termina el 28 de febrero de 2027 (UTC). Mientras tanto la página dice cuándo llegará el primer resultado.

## 2. Qué no se guarda hoy

| Qué | Consecuencia |
| --- | --- |
| **Si la Testnet se reinicia, las fotos se borran** | El lector olvida la bitácora y todo lo calculado (`forget_chain`), y las votaciones pasadas se pierden. Conservarlas aparte es una decisión de Juan. |
| Las fotos se pueden rehacer | Un voto leído tarde, `rebuild` o una wallet expulsada después cambian un resultado pasado, y su huella. Publicar la huella en XRPL sigue abierto. |
| Los nombres de entonces | Se enseñan los de hoy. |
| Quién se retiró a media temporada | No sale en el orden final. |

## 3. Un ranking archivado

Su página sigue abierta con su tabla, sus gráficas y sus temporadas. Antes seguía ofreciendo votar, y el lector rechazaba ese voto: ahora dice que ya no recibe votos y enlaza a sus votaciones pasadas.

## 4. Dónde está cada cosa

- Lector: `indexer/voteranking_indexer/pasadas.py`, ruta `GET /past-votes`. Un lector anterior responde 404 y la página queda en su estado vacío.
- Web: `app/[lang]/archive/page.tsx`, `lib/pasadas.ts`; textos en la sección `historico` de cada diccionario.
- Pruebas: `indexer/tests/test_historico.py`, `lib/pasadas.test.ts` y las de accesibilidad.
