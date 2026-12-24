# La portada: el ranking general

La página principal de voteRanking. Construida el 14 de diciembre de 2026. Todo lo que dice "provisional" se ajusta con la experiencia, como pidió Juan ("sí, iniciemos así").

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "tema" es hoy una **categoría**, y el "ranking general", el **Gran Ranking**.

## 1. Qué ordena el ranking general

Juan eligió la forma **B** el 14 de diciembre de 2026: **los fans votan qué tema les importa más.**

- Compiten las **categorías** de las que cuelga algún ranking que no es dimensión: Astronomía, Postres, Lenguajes de programación. Nada más: la base rechaza en el ranking general cualquier nodo que no sea una categoría (migración 0034).
- El ranking general es un ranking como cualquier otro: vive en la comunidad `voteranking` con el slug `gran-ranking`, tiene temporadas, voto gratis movible y votos pagados con el mismo memo de siempre. No hay reglas nuevas.
- Junto a cada tema, la portada muestra su ranking más votado de la temporada y quién va primero en él, con un enlace.
- **Quién entra:** todo tema empieza en 0 votos. Los temas fundadores entran juntos al inicio de la temporada; un tema nuevo entra después, desde abajo. Entra solo: cada vez que se carga cualquier catálogo (`seed`), o cuando un ranking del foro abre su votación (al cerrar su lista fundadora), el lector suma al ranking general los temas que le falten (`catalog.sync_general`). Un ranking del foro que todavía recibe postulaciones o se cura no es tema, para que la portada no muestre temas sin candidatos (decisión de Juan, 14 de diciembre de 2026).
- **Quién sale:** cuando todos los rankings de un tema se archivan, empieza su **cuenta atrás de despedida** (decisión de Juan, 15 de diciembre de 2026: "que salga solo despues de una cuenta atras, tal vez una fiesta de despedida"). La cuenta atrás **empieza en el instante del archivo**: se guarda en `archived_at` y la salida se calcula desde ahí en ese mismo momento (`catalog.archive_ranking`, o el catálogo con `"status": "archived"`), no cuando se recalcula el ranking general. Si por algo se calculara tarde, el tema sale en ese momento, nunca en el pasado. Mientras corre, el tema sigue en la portada, se le puede votar y su fila trae `leaves_at` (cuándo sale); el ranking archivado, en cambio, ya no recibe votos desde que se archivó (motivo `archived_ranking`). Al terminar, el tema sale solo del ranking general, ya no recibe votos, y en ese instante se recalculan las posiciones del ranking general y queda en su historia que los de abajo subieron, sin esperar al siguiente voto. `GET /home` lo recuerda en `departed` durante 24 horas (con su último lugar y sus votos) para la fiesta de despedida. Si uno de sus rankings vuelve antes de que termine, la despedida se cancela; un tema que ya salió no vuelve solo. La duración es provisional (72 horas) y se cambia con `VR_DESPEDIDA_HORAS`; vive en `paradigma.FAREWELL_HOURS`. La parte visual y sonora de la despedida es de la identidad visual y sonora.
- **Empates:** con los mismos votos, el mismo lugar. Cada fila trae `rank` (el número que se muestra: 1, 1, 3) y `tied`; `position` sigue siendo el orden único, que rompe los empates por quién llegó primero. Con todos en 0 votos, todos van en el primer lugar y sin medallas.
- Los nombres de la comunidad y del ranking están en `indexer/voteranking_indexer/paradigma.py` (`GENERAL_COMMUNITY`, `GENERAL_RANKING`). Los slugs quedan en la cadena con cada voto: no se cambian.

## 2. De B a C, temporada por temporada (propuesta)

Juan pidió empezar con B y avanzar por etapas hasta algo como **C, "campeón de campeones"**: compiten los primeros lugares de cada ranking, como el gran premio de los Óscar. Cada paso necesita su visto bueno y se decide con lo que enseñe la temporada anterior.

| Temporada | Qué hay en la portada | Qué hace falta |
|---|---|---|
| 1 (dic 2026 a feb 2027) | **B**: el ranking de temas, cada uno con su líder. | Hecho en esta versión. |
| 2 (mar a may 2027) | B, más una galería de **campeones de la temporada 1**: el primer lugar de cada ranking al cierre, tomado de la foto de temporada. Solo se muestra, no se vota. | Leer las fotos de temporada (DATOS_EN_RED.md, 4.7) y mostrarlas. |
| 3 (jun a ago 2027) | **C en paralelo**: un ranking hermano en la comunidad `voteranking` cuyos candidatos son los campeones de la temporada anterior, uno por tema. Se vota igual. B sigue arriba. | Un ranking cuyos miembros salen de las fotos; decidir qué pasa si un tema tiene varios rankings. |
| 4 en adelante | **C arriba** al inicio de cada temporada, con B como entrada para descubrir temas. | Que haya suficientes temas y votos para que C signifique algo (por ejemplo, ocho temas o más). |

Abierto: si C mezcla cosas muy distintas (un mago contra un kaiju), quizá conviene agrupar por familias de temas antes del gran premio.

## 3. Reposo y niveles de fiesta (provisional)

| Estado | Cuándo | Qué se ve y se oye |
|---|---|---|
| Reposo | Sin votos en ningún ranking en 10 minutos. | Las barras respiran despacio y el líder brilla un poco. Sin sonido. |
| Animado | Hubo votos en los últimos 10 minutos. | La franja de colores de arriba corre. |
| 1 · Chispa | Llega un voto al ranking general. | Destella la fila que lo recibió. Un sonido corto, si los sonidos de la interfaz están encendidos. |
| 2 · Ola | Un tema adelanta a otro que ya tenía votos, o llegan 10 votos o más en 10 minutos. | Las filas se encienden una tras otra, un destello de confeti y dos notas. |
| 3 · Fiesta | Un tema nuevo toma el primer lugar, o el ranking llega a 100 votos, a 1,000 o a cada 1,000 más. | El ranking se viste de oro, papel picado, confeti y fanfarria. |
| 4 · Gran fiesta | Cierre de temporada. | Reservada: la lógica la conoce, falta decidir cuándo se muestra. |

- Como mucho **una fiesta de nivel 2 o más por minuto**: si llega otra antes, baja a chispa.
- El voto propio ya tiene su fiesta en la hoja del voto (VOTO_Y_FIESTA.md); la portada no lo celebra dos veces.
- Los datos se vuelven a pedir cada 15 segundos mientras la pestaña está a la vista (igual que la caché de la página).
- Los sonidos de la fiesta siguen el botón de sonido de la cabecera, que por ahora empieza encendido: nada suena hasta el primer toque ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)).
- Lo que pasa en los niveles 2 a 4 se anuncia en voz baja al lector de pantalla ("Kaiju pasó al primer lugar").

## 4. Tendencias y carrusel (provisional)

**Puntaje de tendencia** de cada ranking (el lector lo calcula en `store.trends`; la web tiene una copia para los datos de ejemplo en `lib/portada.ts`, con pruebas):

```
calor   = Σ votos × 0.5^(horas desde el voto / 24)
        + 2 × Σ fans distintos × 0.5^(horas desde su último voto / 24)
puntaje = calor × (1.5 si cambió el primer lugar en las últimas 24 horas)
        + 3 × (1 − días desde que se creó el ranking / 7)   ← solo la primera semana
```

El ranking general no entra en las tendencias: tiene su lugar arriba.

**Carrusel:** las 6 tendencias con más puntaje. Cada lámina dura 4 segundos más una parte de 40 segundos proporcional a su puntaje, con tope de 12 segundos. Así lo más fuerte se queda unos 12 y lo demás pasa más breve. Los puntos de abajo son más anchos para las láminas que se quedan más.

### La cuenta regresiva al cierre

`components/CierreDeTemporada.tsx` y `lib/cierre.ts`. Dice cuánto falta para que cierre la votación, con la fecha que manda el lector (`season_ends_at` o `ends_at`). Un ranking sin fecha no muestra cuenta. Está pegada al teatro de la portada, en el ranking general, en cada ranking, en la hoja del voto y en "Mis votos". Sus etapas se ven en `/parties`.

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
- "Mis votos" dice además en cuántos rankings sigue sin usarse el voto gratis.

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
| Valores provisionales (ranking general y tendencia) | `indexer/voteranking_indexer/paradigma.py` |
| Temas del ranking general | `catalog.sync_general` (al cargar catálogos y cuando un ranking del foro abre su votación), `catalog.sync_topics`, `"members_from": "temas"` en el catálogo |
| Despedida de temas | `catalog.archive_ranking` y `catalog.add_ranking` (empiezan la cuenta atrás al archivar), `catalog.farewell_topics`, `engine.settle_retirements` (anota la salida en su momento), migración `0007_despedida_de_temas.sql`; pruebas en `indexer/tests/test_despedida.py` |
| Portada y tendencias en la API | `store.home`, `store.trends`; `GET /home`, `GET /trends`; pruebas en `indexer/tests/test_portada.py` |
| Reposo, fiesta, puntaje y tiempos del carrusel | `frontend/lib/portada.ts`, `portada.test.ts` |
| Ranking general en la web | `frontend/components/GrandRanking.tsx` (usa `VoteArena`) |
| Carrusel | `frontend/components/TrendCarousel.tsx` |

## 7. Pendiente

- **Textos y títulos:** escritos para la alpha el 14 de diciembre de 2026, a revisión de Juan. Viven en `frontend/lib/i18n/es.ts` y, traducidos, en los demás diccionarios de esa carpeta ([IDIOMAS.md](IDIOMAS.md)), con pruebas en `diccionarios.test.ts`. El título de la portada ya no dice "Óscar": es marca registrada de la Academia de Hollywood, y los textos propios del sitio no usan marcas de otros.
- Los catálogos de temas (otra tarea): cuando existan, sus rankings entran como temas con `seed`.
- La gran fiesta de cierre de temporada (nivel 4): cuándo y cómo se muestra.
- Probar con votos reales en la Testnet: hoy se ve con datos de ejemplo o en modo práctica.
