# La portada

La página principal de voteRanking. Construida el 14 de diciembre de 2026. Todo lo que dice "provisional" se ajusta con la experiencia, como pidió Juan ("sí, iniciemos así").

## 0. Con qué abre: un tema de verdad y ocho al frente

Se decidió el 26 de diciembre de 2026: la portada abre con un tema real, en vez del concurso de muestra que abría cuando ningún tema tenía pelea; y van ocho temas al frente, para que los primeros invitados, que son gente de XRPL, encuentren ocho temas y no 43. Los demás siguen abiertos, más abajo, en "More topics".

El 28 de diciembre de 2026 se decidió que el tema de frases cripto no va al frente y que el frente lleva los temas más afines a las comunidades donde empieza la difusión, que es gente técnica de XRPL. Los ocho de hoy, en su orden:

| # | Tema | Por qué va |
|---|---|---|
| 1 | `best-consensus` | Es la discusión propia de quien construye en una red; entre sus candidatos está el consenso por lista de validadores |
| 2 | `most-elegant-crypto-idea` | Firmas, multifirma y árboles de Merkle son el trabajo diario de ese público |
| 3 | `worst-crypto-nightmare` | Sustos que conoce quien usa una wallet, como olvidar la etiqueta de destino |
| 4 | `most-fearsome-bug` | Le habla a quien busca fallas |
| 5 | `best-programming-language` | La discusión más larga del oficio |
| 6 | `best-data-structure` | Fundamentos que todo programador defiende |
| 7 | `most-beautiful-algorithm` | Lo mismo, con algoritmos clásicos |
| 8 | `tabs-or-spaces` | Cuatro opciones: el primer voto más rápido |

Salieron del frente las frases cripto, los planetas y los postres. Siguen en el catálogo y en "More topics", con sus votos.

**La lista se cambia en un solo lugar:** `TEMAS_AL_FRENTE`, en `frontend/lib/frente.ts`. Son los nombres cortos de los temas y el orden cuenta. De ahí salen la portada, su teatro, la bienvenida de la alpha y la hoja de elegir tema. No hace falta tocar datos.

**Cuál abre** (`temaQueAbre`, provisional): de los ocho que se pueden votar, el que lleva más votos en la temporada; si empatan, el primero de la lista. Si ninguno de la lista está abierto, el más votado de los demás.

**Qué cuenta el teatro**, siempre con los votos de hoy (`lib/teatro/disputa.ts`):

| Cómo va el tema | Escena | Qué pasa |
|---|---|---|
| Dos arriba, muy cerca o empatados, con votos en la semana | El duelo | Los dos chocan y la corona se la lleva quien va arriba. Con empate, queda en medio |
| Nadie ha votado | El desfile (`lib/teatro/desfile.ts`) | Pasan todos por orden de nombre, la corona baja a buscar dueño, y se queda libre |
| Solo uno tiene votos, o el primero va lejos | El desfile | La corona cae en quien va arriba |
| Tres o más empatados | El desfile | Sale una corona para cada quien |
| El lector no contesta | No hay función | Lo dice y ofrece volver a intentar (`components/TeatroSinDatos.tsx`). En el teatro no se enseña ningún voto |

- Ningún voto del teatro es inventado. La muestra vive solo en la página de prueba, `/theater`, con su letrero; `?view=calm`, `none`, `one` y `tie` enseñan los demás momentos.
- "Se rebasaron dos veces" se cuenta voto por voto con la historia del tema, no por días.
- Hasta que termina la función no se ve quién gana. El lector de pantalla y quien tiene las animaciones en pausa lo leen desde el principio.
- **La tira de candidatos** (`components/EligeFavorito.tsx`) va arriba del escenario: cada uno abre la hoja de votar con él ya elegido. Van por nombre y no por votos, para no adelantar el resultado ni darle ventaja a quien ya va arriba.
- En el celular, el tema y la tira caben en la primera pantalla: la cabecera y el lema ocupan un renglón cada uno.

**Lo demás espera detrás de puertas con su nombre**, desde el 28 de diciembre de 2026: los demás temas, las tendencias, el Gran Ranking, el pulso y la prueba de la fiesta ([PUERTAS.md](PUERTAS.md)).

## 1. Qué ordena el Gran Ranking

Juan eligió la forma **B** el 14 de diciembre de 2026: **los fans votan qué categoría les importa más.**

- Compiten las **categorías** de las que cuelga algún tema que no es dimensión: Astronomía, Postres, Lenguajes de programación. Nada más: la base rechaza en el Gran Ranking cualquier nodo que no sea una categoría (migración 0034).
- El Gran Ranking es un tema como cualquier otro: vive en la galaxia `voteranking` con el slug `grand-ranking`, tiene temporadas, voto gratis movible y votos pagados con el mismo memo de siempre. Su orden, como en todos, sale solo de los votos gratis. No hay reglas nuevas.
- Junto a cada categoría, la portada muestra su tema más votado de la temporada y quién va primero en él, con un enlace.
- **Quién entra:** toda categoría empieza en 0 votos. Las categorías fundadoras entran juntas al inicio de la temporada; una categoría nueva entra después, desde abajo. Entra solo: cada vez que se carga cualquier catálogo (`seed`), o cuando un tema del foro abre su votación (al cerrar su lista fundadora), el lector suma al Gran Ranking las categorías que le falten (`catalog.sync_grand_ranking`). Un tema del foro que todavía recibe postulaciones o se cura no suma su categoría, para que la portada no muestre categorías sin candidatos (decisión de Juan, 14 de diciembre de 2026).
- **Quién sale:** cuando todos los temas de una categoría se archivan, empieza su **cuenta atrás de despedida** (decisión de Juan, 15 de diciembre de 2026: "que salga solo despues de una cuenta atras, tal vez una fiesta de despedida"). La cuenta atrás **empieza en el instante del archivo**: se guarda en `archived_at` y la salida se calcula desde ahí en ese mismo momento (`catalog.archive_topic`, o el catálogo con `"status": "archived"`), no cuando se recalcula el Gran Ranking. Si por algo se calculara tarde, la categoría sale en ese momento, nunca en el pasado. Mientras corre, la categoría sigue en la portada, se le puede votar y su fila trae `leaves_at` (cuándo sale); el tema archivado, en cambio, ya no recibe votos desde que se archivó (motivo `archived_ranking`). Al terminar, la categoría sale sola del Gran Ranking, ya no recibe votos, y en ese instante se recalculan las posiciones del Gran Ranking y queda en su historia que los de abajo subieron, sin esperar al siguiente voto. `GET /home` lo recuerda en `departed` durante 24 horas (con su último lugar y sus votos) para la fiesta de despedida. Si uno de sus temas vuelve antes de que termine, la despedida se cancela; una categoría que ya salió no vuelve sola. La duración es provisional (72 horas) y se cambia con `VR_DESPEDIDA_HORAS`; vive en `paradigma.FAREWELL_HOURS`. La parte visual y sonora de la despedida es de la identidad visual y sonora.
- **Empates:** con los mismos votos, el mismo lugar. Cada fila trae `rank` (el número que se muestra: 1, 1, 3) y `tied`; `position` sigue siendo el orden único, que rompe los empates por quién llegó primero. Con todos en 0 votos, todos van en el primer lugar y sin medallas.
- Los nombres de la galaxia y del tema están en `indexer/voteranking_indexer/paradigma.py` (`SITE_GALAXY`, `GRAND_RANKING`). Los slugs quedan en la cadena con cada voto: no se cambian.

## 2. De B a C, temporada por temporada (propuesta)

Juan pidió empezar con B y avanzar por etapas hasta algo como **C, "campeón de campeones"**: compiten los primeros lugares de cada tema, como el gran premio de los Óscar. Cada paso necesita su visto bueno y se decide con lo que enseñe la temporada anterior.

| Temporada | Qué hay en la portada | Qué hace falta |
|---|---|---|
| 1 (dic 2026 a feb 2027) | **B**: el ranking de categorías, cada una con su líder. | Hecho en esta versión. |
| 2 (mar a may 2027) | B, más una galería de **campeones de la temporada 1**: el primer lugar de cada tema al cierre, tomado de la foto de temporada. Solo se muestra, no se vota. | Leer las fotos de temporada (DATOS_EN_RED.md, 4.7) y mostrarlas. |
| 3 (jun a ago 2027) | **C en paralelo**: un tema hermano en la galaxia `voteranking` cuyos candidatos son los campeones de la temporada anterior, uno por categoría. Se vota igual. B sigue arriba. | Un tema cuyos miembros salen de las fotos; decidir qué pasa si una categoría tiene varios temas. |
| 4 en adelante | **C arriba** al inicio de cada temporada, con B como entrada para descubrir categorías. | Que haya suficientes categorías y votos para que C signifique algo (por ejemplo, ocho categorías o más). |

Abierto: si C mezcla cosas muy distintas (un mago contra un kaiju), quizá conviene agrupar por familias de categorías antes del gran premio.

## 3. Reposo y niveles de fiesta (provisional)

| Estado | Cuándo | Qué se ve y se oye |
|---|---|---|
| Reposo | Sin votos en ningún tema en 10 minutos. | Las barras respiran despacio y el líder brilla un poco. Sin sonido. |
| Animado | Hubo votos en los últimos 10 minutos. | La franja de colores de arriba corre. |
| 1 · Chispa | Llega un voto al Gran Ranking. | Destella la fila que lo recibió. Un sonido corto, si los sonidos de la interfaz están encendidos. |
| 2 · Ola | Una categoría adelanta a otra que ya tenía votos, o llegan 10 votos o más en 10 minutos. | Las filas se encienden una tras otra, un destello de confeti y dos notas. |
| 3 · Fiesta | Una categoría nueva toma el primer lugar, o el tema llega a 100 votos, a 1,000 o a cada 1,000 más. | El tema se viste de oro, papel picado, confeti y fanfarria. |
| 4 · Gran fiesta | Cierre de temporada. | Reservada: la lógica la conoce, falta decidir cuándo se muestra. |

- Como mucho **una fiesta de nivel 2 o más por minuto**: si llega otra antes, baja a chispa.
- El voto propio ya tiene su fiesta en la hoja del voto (VOTO_Y_FIESTA.md); la portada no lo celebra dos veces.
- Los datos se vuelven a pedir cada 15 segundos mientras la pestaña está a la vista (igual que la caché de la página).
- Los sonidos de la fiesta siguen el botón de sonido de la cabecera, que por ahora empieza encendido: nada suena hasta el primer toque ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)).
- Lo que pasa en los niveles 2 a 4 se anuncia en voz baja al lector de pantalla ("Kaiju pasó al primer lugar").

## 4. Tendencias y carrusel (provisional)

**Puntaje de tendencia** de cada tema (el lector lo calcula en `store.trends`; la web tiene una copia para los datos de ejemplo en `lib/portada.ts`, con pruebas). Los votos y los fans son los del voto gratis: un Empujón no calienta un tema.

```
calor   = Σ votos × 0.5^(horas desde el voto / 24)
        + 2 × Σ fans distintos × 0.5^(horas desde su último voto / 24)
puntaje = calor × (1.5 si cambió el primer lugar en las últimas 24 horas)
        + 3 × (1 − días desde que se creó el ranking / 7)   ← solo la primera semana
```

El Gran Ranking no entra en las tendencias: tiene su lugar arriba.

**Carrusel:** las 6 tendencias con más puntaje. Cada lámina dura 4 segundos más una parte de 40 segundos proporcional a su puntaje, con tope de 12 segundos. Así lo más fuerte se queda unos 12 y lo demás pasa más breve. Los puntos de abajo son más anchos para las láminas que se quedan más.

### La cuenta regresiva al cierre

`components/CierreDeTemporada.tsx` y `lib/cierre.ts`. Dice cuánto falta para que cierre la votación, con la fecha que manda el lector (`season_ends_at` o `ends_at`). Un tema sin fecha no muestra cuenta. Está pegada al teatro de la portada, en el Gran Ranking, en cada tema, en la hoja del voto y en Trove. Sus etapas se ven en `/parties`.

| Falta | Qué dice |
|---|---|
| Más de 7 días | Los días, discreta |
| 7 días o menos | Días y horas, con color; si no se ha usado, "Tu voto gratis todavía te espera" |
| Un día o menos | Horas y minutos, en grande |
| Una hora o menos | Minutos y segundos, y que el voto cuenta a la hora en que la red lo confirma |
| Los últimos 10 segundos | Un golpe de marimba por segundo, si el sonido está encendido |
| Cero | "La temporada ya cerró" y la fiesta del cierre, para quien la vio llegar |

- La fecha exacta va en UTC y, al lado, en la hora de quien visita. La temporada 1 cierra el 1 de marzo de 2027 a las 0:00 UTC: el 28 de febrero a las 18:00 en la Ciudad de México.
- En los últimos dos días se corrige con la hora del servidor (`/api/clock`), por si el reloj del equipo anda mal.
- El lector de pantalla solo la oye al cruzar un día, una hora, diez minutos, un minuto y el cierre.
- Trove dice además en cuántos temas sigue sin usarse el voto gratis.

## 5. Accesibilidad

- El carrusel tiene botones de anterior, siguiente y pausa, y puntos para saltar a cada lámina; todos miden al menos 44 píxeles.
- Se pausa al pasar el puntero o el foco del teclado por encima, y cuando la pestaña no se ve. Las flechas izquierda y derecha cambian de lámina.
- Mientras avanza solo, no se anuncia cada cambio; en pausa, el lector de pantalla anuncia la lámina nueva.
- Con las animaciones en pausa (por el botón de la cabecera o por "reducir movimiento" del sistema) el carrusel no avanza solo, no hay barras que respiren, ni confeti ni vibración; el líder se marca con su color, su corona y su borde.
- Nada depende solo del color: el líder lleva corona y el lugar en número.

Falta la revisión con navegador, lector de pantalla y Axe, prevista para la alpha cerrada.

## 6. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Valores provisionales (Gran Ranking y tendencia) | `indexer/voteranking_indexer/paradigma.py` |
| Categorías del Gran Ranking | `catalog.sync_grand_ranking` (al cargar catálogos y cuando un tema del foro abre su votación), `catalog.sync_categories`, `"members_from": "categories"` en el catálogo |
| Despedida de categorías | `catalog.archive_topic` y `catalog.add_topic` (empiezan la cuenta atrás al archivar), `catalog.farewell_categories`, `engine.settle_retirements` (anota la salida en su momento), migración `0007_despedida_de_temas.sql`; pruebas en `indexer/tests/test_despedida.py` |
| Portada y tendencias en la API | `store.home`, `store.trends`; `GET /home`, `GET /trends`; pruebas en `indexer/tests/test_portada.py` |
| Reposo, fiesta, puntaje y tiempos del carrusel | `frontend/lib/portada.ts`, `portada.test.ts` |
| Gran Ranking en la web | `frontend/components/GrandRanking.tsx` (usa `VoteArena`), detrás de `PuertaDelGranRanking.tsx` |
| Pedir los datos cada 15 segundos | `frontend/components/PortadaAlDia.tsx` |
| Carrusel | `frontend/components/TrendCarousel.tsx` |
| Los temas del frente y cuál abre | `frontend/lib/frente.ts`, `frente.test.ts`; se ven en `frontend/components/AlFrente.tsx`; con el catálogo de verdad, `frontend/navegador/frente.test.ts` |
| Teatro | `frontend/components/Teatro.tsx`, `EligeFavorito.tsx`, `TeatroSinDatos.tsx`; `frontend/lib/teatro/`, con `disputa.test.ts`; en un navegador, `frontend/navegador/teatro.test.ts` |

## 7. Pendiente

- **Textos y títulos:** escritos para la alpha el 14 de diciembre de 2026, a revisión de Juan. Viven en `frontend/lib/i18n/es.ts` y, traducidos, en los demás diccionarios de esa carpeta ([IDIOMAS.md](IDIOMAS.md)), con pruebas en `diccionarios.test.ts`. El título de la portada ya no dice "Óscar": es marca registrada de la Academia de Hollywood, y los textos propios del sitio no usan marcas de otros.
- Los catálogos (otra tarea): cuando existan, sus temas suman sus categorías con `seed`.
- La gran fiesta de cierre de temporada (nivel 4): cuándo y cómo se muestra.
