# El buscador

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Punto 46 de la revisión de la alpha (21 de diciembre de 2026). Encuentra temas y personajes por su nombre en cualquiera de los seis idiomas, sugiere mientras se escribe y perdona errores de dedo.

> **Provisional.** Juan todavía no elige entre las tres formas de crecer (abajo). Esta es la primera: se construyó sobre lo que ya había, sin servicio nuevo, sin extensión en la base y sin migración.

## Cómo funciona

1. El servidor de la web pide la red (`/network`) en los seis idiomas y arma una **lista ligera de nombres** (`lib/nombres.ts`). Vive 5 minutos en memoria (`lib/buscador.ts`): buscar no despierta la base, y un tema nuevo tarda hasta ese tiempo en poder buscarse.
2. El navegador la recibe por `/api/names`, una vez por visita y solo si alguien toca un buscador. Las sugerencias salen ahí mismo, sin mandar a ningún lado lo que se escribe.
3. La página de resultados (`/search`) busca con el mismo código en el servidor y le pide al lector la ficha de lo encontrado (`/search?q=…&ids=node:12,ranking:3`): en qué lugar va y cuántos votos lleva. Un lector que no conoce `ids` lo ignora; entonces se dice dónde compite, sin el lugar.

Sin JavaScript, el buscador sigue siendo un formulario normal.

## Qué encuentra

| Caso | Ejemplo |
|---|---|
| Un nombre en otro idioma que el de la página | "gato" en la página en inglés: Cat, *also "Gato"* |
| Hiragana o katakana, letras anchas o angostas, con o sin raya larga | ねこ, ネコ, ﾈｺ |
| Coreano a media sílaba, sin espacios o solo con las consonantes iniciales | 고야 → 고양이; ㅎㄹㅍㅌ → 해리 포터 |
| Alemán con diéresis, sin ella o con dos letras | Käse, kase, kaese |
| Palabras en otro orden, y un ranking por su comunidad | "postre mejor" |
| Errores de dedo: una letra (dos en palabras largas) | "pyton", "octopsu" |

Los parecidos solo salen **si nada coincide tal cual**, y la página lo dice ("Nothing is called exactly…").

Al lado de cada grupo se dice **cuántos rankings tiene**: los que cuelgan de él y, si es una categoría o una clase, también aquellos donde compite lo que hay dentro, sin repetir y sin los archivados. "Flowers" no tiene rankings propios, pero sus flores sí compiten. Una comunidad cuenta solo los suyos. La web (`lib/nombres.ts`) y el lector (`store.search`) usan la misma regla.

Lo que no hace: el japonés escrito en kanji no se encuentra por su lectura (ねこ no encuentra 猫 si el nombre guardado es 猫), no conoce apodos y no busca dentro del foro.

## Cuánto aguanta

Medido el 21 de diciembre de 2026 en una computadora en la nube, con datos inventados:

| Cosas en la red | Lista que baja al navegador (sin comprimir) | Primera sugerencia |
|---|---|---|
| 373 reales, en seis idiomas | 56 KB (23 KB comprimida) | al instante |
| 2,000 | 0.2 MB | 0.1 s |
| 10,000 | 1 MB | 0.2 s |
| 40,000 | 4.3 MB | 0.4 s |

Los nombres inventados no traen traducciones; con ellas la lista pesa unas dos o tres veces más. El límite cómodo está cerca de **5,000 cosas**. Al acercarse, toca elegir:

- **A. Esta lista en el navegador** (lo de hoy).
- **B. Buscar en la base** con parecido de texto (`pg_trgm`, que Neon ofrece). Crece mucho más y sirve también para el foro; es más lenta y floja con nombres muy cortos en japonés y coreano.
- **C. Un servicio externo.** Lo más completo, con costo mensual y otro proveedor que ve las búsquedas.

## Dónde está

| Archivo | Qué hace |
|---|---|
| `frontend/lib/busqueda.ts` | Plegar el texto, medir parecidos y ordenar. Lógica pura; pruebas en `busqueda.test.ts`. |
| `frontend/lib/nombres.ts` | La lista ligera y a dónde lleva cada sugerencia. |
| `frontend/lib/buscador.ts` | La lista en la memoria del servidor. |
| `frontend/lib/resultados.ts` | Une lo que encontró la web con las fichas del lector. |
| `frontend/components/SearchBox.tsx` | La caja con sugerencias (caja combinada de ARIA: flechas, Enter y Escape). |
| `indexer/voteranking_indexer/store.py` | `search(…, ids)`. |
