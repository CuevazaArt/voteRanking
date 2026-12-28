# Las misiones coleccionistas

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Catorce piezas que empiezan como un boceto y crecen cuando el fan sigue temas semana tras semana ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)), con lo que hace en el Jury Room y con los votos suyos que va a leer al ledger. Viven en su estantería, en `/trove/missions`, una pestaña de Trove ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)). Los sellos de temporada y de tema son la pestaña de al lado, `/trove/trophies`. `/missions` redirige para siempre.

Sale de los puntos 9, 14, 15 y 37 de la revisión de la alpha (21 de diciembre de 2026).

## Qué está decidido y qué no

| Punto | Estado |
| --- | --- |
| **Las piezas premian "Seguir y participar", no votar en muchos temas** | Decidido por Juan el 27 de diciembre de 2026: ver [SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md) |
| Los Boosts "ya no suman" a ninguna pieza. Reemplaza a "pagar solo acelera" | Decidido por Juan el 27 de diciembre de 2026 |
| Cuentan hasta tres temas por semana ("Tres por semana") | Decidido por Juan el 27 de diciembre de 2026 |
| Un voto propio por ranking y temporada, sin límite por día ("Como hoy") | Decidido por Juan |
| El Jury Room suma avance y nunca votos ("Avance en misiones") | Decidido por Juan |
| Al cerrar la temporada: un sello y la imagen de toda la estantería ("Sello y estantería"). Lo ganado no se quita | Decidido por Juan |
| **El avance se calcula fuera de la cadena**, desde los votos y los mensajes que ya guarda el lector | **Provisional: falta que Juan lo confirme al ver la vista previa** |
| Todos los números (`misiones.json`) | La tabla que aprobó Juan el 27 de diciembre de 2026, calculada con una simulación y sin medir con fans |
| Los dibujos, su movimiento y su tonada | Hechos el 22 de diciembre de 2026 (punto 8). **El estilo lo confirma Juan al verlos**: ver "El arte" |
| **La evolución es secreta y cada pieza tiene su propio número de etapas** (de 4 a 9) | Pedido por Juan el 22 de diciembre de 2026: ver "El secreto" |
| **Entre una evolución y la siguiente, por lo menos unos 5 votos** | Pedido por Juan el 24 de diciembre de 2026. Desde el 27, el freno es la semana: ver "El ritmo" |
| **La prueba de lectura**: el fan lee su voto en el ledger y reconoce su número. Cada voto, una vez; solo hace crecer su pieza, sin boletos de ningún sorteo; en una rama nueva | Decidido por Juan el 26 de diciembre de 2026: ver "La prueba de lectura" |
| El número se elige entre tres, no se escribe | Decidido por Juan el 26 de diciembre de 2026: "Elegir entre tres" |
| Que la pregunta descanse una hora después de un fallo; el nombre y el dibujo de la llave; cuántas etapas tiene | **Propuesta: falta que Juan lo confirme al verlo** |

**Por qué fuera de la cadena, mientras se confirma.** No hay token propio y los NFT están en pausa, así que en XRPL no habría dónde poner una pieza. Los votos sí están en la red: quien quiera comprobar una pieza hecha con votos puede rehacer la cuenta con ellos y con estas reglas. Las piezas del Jury Room dependen de nuestros datos. Si más adelante una pieza se guarda en la red, el cálculo de hoy serviría para saber a quién le toca cuál.

## Cómo crece una pieza

Cada pieza junta **pasos**. Con cierto número pasa de etapa. **Cada pieza tiene su propio número de etapas, de 4 a 9**, y ninguna va al mismo ritmo que otra: ver "El secreto".

- La medida es **la semana de un tema**: cuentan los primeros tres temas que el fan siguió cada semana. Los Boosts no dan pasos.
- Entran hasta 10 pasos por día y pieza (UTC). Los que sobran **no se pierden**: entran en los días siguientes, y la página dice cuántos esperan.
- El primer voto abre las cinco ramas a la vez. En cada rama, la siguiente pieza se abre cuando la anterior llega a su tercera etapa. Lo hecho antes de abrirla ya cuenta.
- La página **no dice cuántos pasos faltan ni cuántas etapas quedan**: da una pista sin números ("Something is stirring…", "It's getting restless…", "It's about to change!"). Sigue sin haber cajas al azar, plazos para perder algo ni premio por compartir: lo que cuenta un paso está escrito en cada pieza, y con los mismos pasos siempre pasa lo mismo.

| Rama | Pieza | Qué da un paso |
| --- | --- | --- |
| Raíz | Evolucionar | Cada tema seguido en una semana |
| Explorar | Llegar | Cada tema que siguió dos semanas en la misma temporada |
| Explorar | Completar | Cada tema que siguió cuatro semanas en la misma temporada |
| Explorar | Abrir | Cada galaxia donde siguió un tema, una vez por temporada |
| Respaldar | Escalar | Su favorito sube de lugar **por los votos de otros**, una vez por tema y temporada |
| Respaldar | Reparar | Cada semana que siguió un tema y se quedó con su favorito aunque no iba primero |
| Respaldar | Construir | Un postulado de otra persona que apoyó y que se aprobó; cuentan sus dos primeros apoyos de cada ronda |
| Respaldar | Esculpir | "Próximamente": espera al Ribbon |
| Comunidad | Destilar | Un mensaje que sigue a la vista 48 horas y que apoyaron 3 personas distintas con voto contado |
| Comunidad | Ayudar | Responder a alguien con cuenta de 14 días o menos, también contestando la conversación que abrió; cada persona cuenta una vez, a las 48 horas |
| Comunidad | Diseñar | Un candidato que postuló y se aprobó |
| Volver | Llenar | Cada semana distinta con un voto, un toque o un mensaje. No es una racha: faltar no borra nada |
| Volver | Cocinar | Cada día con un voto, un toque o un mensaje en los primeros o los últimos 7 días de una temporada |
| Ledger | Leer | Cada voto propio que fue a leer al ledger, una sola vez por voto |

Cuántos pasos pide cada etapa de cada pieza está en `misiones.json` (abajo) y no en este documento, a propósito.

## El ritmo

Palabras de Juan (24 de diciembre de 2026, después de votar varias veces desde su teléfono): las insignias "evolucionan muy rápido", y pidió "por lo menos unos 5 votos" entre cada evolución. Aquel día se separaron los votos que pedía cada forma. Con la medida nueva, el freno es la semana:

- **Una pieza cambia de forma a lo más una vez por semana**, y **a lo más dos piezas cambian en la misma semana**. La que ya ganó su forma y espera no pierde nada: cambia el lunes a las 00:00 UTC, en el orden del árbol, y la página lo dice sin contar qué viene.
- **Nacer no hace fila.** El primer voto abre las cinco ramas a la vez, como antes. La semana en que nace una pieza ya cuenta como su cambio.
- **Lo ya visto se queda** ("Lo ganado nunca se quita"): quien iba adelantado con la cuenta de antes conserva sus formas, y la pieza espera sin cambiar hasta que sus pasos alcanzan lo que pide la siguiente. Una prueba lo cuida con una cuenta como la de Juan (`test_the_new_count_takes_nothing_from_who_already_voted`).
- **Cuánto tarda.** Quien sigue tres temas por semana termina Evolucionar en 14 semanas; antes, con ocho temas al frente, eran 66. Es una cuenta, no una medición.

**De qué orden salen Escalar y Reparar.** Leen el lugar de cada candidato en `position_history`, el mismo orden que enseña el sitio. Es el orden oficial, que sale solo de los votos gratis (migración 0120): un Boost no hace subir a nadie (`test_a_boost_lifts_nobody`).

## La prueba de lectura

Palabras de Juan (26 de diciembre de 2026): "si todos pueden consultar ledjer si quiere y queremos insentivarlo para la adopcion de la tecnologia", y que la misión "sí recompensa la interaccion legitima y desincentiva los tokes frivolos o sistematicos sin participar". Eligió la prueba de lectura con el ritmo "Cada voto, una vez", que dé "Solo su pieza", en "Una rama nueva" y construida antes que el testigo del cierre ("Primero la lectura").

**Qué hace el fan.** En Trove, cada favorito con un voto sin leer lleva el botón "Leerlo en el ledger". Abre una hoja con tres pasos: ver en un dibujo dónde está el número, ir a ese pago en el explorador público y elegir su número de ledger entre tres. Si es el que selló ese pago, la llave da un paso.

- **Cada voto cuenta una vez.** Mover el voto propio no es otro voto: si ya lo leyó, sigue leído aunque ahora viva en otro pago. Solo cuentan los votos propios: un Boost se puede ir a ver al ledger, pero no hace crecer la llave.
- **Sin reloj ni racha.** Cada voto se puede leer cuando sea. Entran hasta 10 pasos por día, como en las demás piezas, y los que sobran entran después.
- **No da votos, ni puntos en el ranking de fans, ni boletos de un sorteo.**
- **Se elige entre tres números**, como en la muestra que vio Juan ("Elegir entre tres", 26 de diciembre de 2026). Los tres salen después de abrir el voto en el explorador desde la hoja, y elegir no contesta: hay que tocar "Comprobar", para que un toque sin querer no cueste.
- **Fallar no quita nada, pero la pregunta descansa una hora** (`reading_rest_minutes` en `misiones.json`), para todos los votos de ese fan. La llave conserva sus pasos, el voto se puede leer después y en el descanso se puede seguir yendo al explorador. Sin descanso, entre tres se acierta en uno o dos toques más sin haber leído nada, y eso premiaría los "tokes frivolos o sistematicos". Es por fan y no por voto porque, con treinta votos, probar suerte en cada uno daría diez pasos de una pasada. La hora es de partida: falta que Juan la confirme.
- **Los números no se delatan.** El verdadero sale en cualquier lugar, los otros quedan a pocas horas del suyo y nunca comparten las últimas cuatro cifras. Son los mismos cada vez que se abre la hoja (con otros nuevos, el que se repite sería el bueno) y cambian después de un fallo. No dice cuál era.
- **Lo que no evita:** quien toca al azar acierta una de cada tres veces. Con el descanso, eso da un paso cada tres horas en promedio a quien insista cada hora.
- **Un programa también puede leer la red.** La prueba separa a quien fue de quien solo tocó; no pretende distinguir personas de programas, y por eso no da nada que valga la pena acaparar.
- **El asistente de IA de un fan puede leer el número y traérselo**, y la lectura cuenta igual (decidido por Juan). Quien lo elige en la hoja es la persona. Cómo leerlo está en `/agents` ([AGENTES.md](AGENTES.md), sección 2).

**La guía dibujada** (28 de diciembre de 2026). Al probar la misión, Juan dijo que ir a ver el voto "es poco intuitivo para no tecnicos", y eligió una guía con dibujo en lugar de enseñar el número dentro del sitio. El primer paso de la hoja, antes de abrir el explorador, lleva un dibujo nuestro de la página del explorador, con el número encerrado en un círculo (`components/GuiaDelLedger.tsx`).

- **Enseña el lugar, nunca la respuesta.** El número del dibujo es inventado (123456) y se dice. No depende del voto que se está leyendo.
- **Está donde lo pone el explorador.** En una pantalla de menos de 900 px, sus datos van uno bajo otro: envío, destino, fecha y, justo debajo, el número de ledger. Desde 900 px, la fecha y el número van a la derecha. El dibujo cambia en el mismo ancho.
- **Lleva el nombre que esa persona va a ver.** Lo pone el explorador según los idiomas del navegador, no según el del sitio: quien lee voteRanking en inglés puede encontrarse "Índice del Libro Contable". `lenguaDelExplorador` (`lib/explorador.ts`) repite su manera de escogerlo. El explorador está en inglés, español, japonés, coreano, francés, catalán y birmano; en portugués y alemán no, y sale en inglés. Si la persona lo cambió allá, el sitio no lo sabe: por eso la guía también dice el lugar y el nombre en inglés.
- **Avisa del que se le parece.** Unos renglones más abajo está el número de secuencia, también de varias cifras.
- **Para qué sirve saberlo** está en la ayuda, `/help#read-the-ledger-section`, a donde llevan la hoja y la guía de la wallet: comprobar sin depender de nosotros, no caer con una captura falsa, leer cualquier pago del XRP Ledger, y que hay otros ledgers y otros exploradores. Lo del futuro se dice como lo que creemos, sin prometer nada.
- Todo esto se leyó en el código público del explorador (versión 1.5.0, 28 de diciembre de 2026) y en las capturas de Juan en su computadora. **Falta verlo en un teléfono de verdad.** Si el explorador cambia su página, se cambian `HABLA_DEL_EXPLORADOR` y el dibujo.

**Qué se guarda.** Dos datos nuevos por cuenta: qué pagos suyos leyó y cuándo (`fan_ledger_reads`), y cuándo falló por última vez (`fan_ledger_misses`), los dos en la migración `0039`. Los ve solo su dueño, la hoja lo dice ahí mismo, y se borran con la cuenta. No se guardan el número que eligió, en qué voto falló ni cuántas veces. Que abrió el explorador se recuerda solo en esa pestaña del navegador y no llega al lector. Nada se escribe en la red.

**Si la red de pruebas se reinicia**, los votos de antes ya no se pueden leer y dejan de sumar, pero la forma que ya tenía la llave se queda ("Lo ganado nunca se quita"). Si solo se vuelve a leer la misma red, sus lecturas siguen contando.

**Lo que sigue en esta rama: el testigo del cierre.** Juan también lo eligió y no está construido. Cuelga de la llave: una entrada más en `misiones.json` con `"after": "read"` y su dibujo en `arte/ledger.ts`. Necesita la huella del cierre publicada en la red.

Está en `missions.py` (`ledger_choices`, `read_vote`, `mark_reads`), `GET` y `POST /jury-room/account/ledger-reads`, `components/LecturaDelVoto.tsx` y `lib/lecturas.ts`. Pruebas: `tests/test_lectura.py`, `lib/lecturas.test.ts`, `lib/explorador.test.ts` (los nombres de la guía) y `navegador-cuenta/lectura.test.ts`, que saca las capturas.

## El secreto

Palabras de Juan (22 de diciembre de 2026): "debe ser secreto la evolución de los logros si no pierden la gracia, y la cantidad de evoluciones o progreso debe ser irregular e inconsistente (unos serán 9 avances otros serán 4 o 7 u 8), debe ser misterioso".

Qué se hizo:

- **Cada pieza tiene sus etapas**, entre 4 y 9. Cuántas son es el largo de su lista `stages` en `misiones.json`; cómo se ve cada una está en `frontend/lib/misiones/arte/caminos.ts`. Una prueba exige que las dos listas midan lo mismo.
- **La página no enseña lo que viene.** Quien no ha conectado su wallet ve las catorce piezas en boceto y nada más. Cada fan ve solo la etapa en la que va: "4th form", sin "de cuántas". Los peldaños bajo la pieza son los que ya subió; mientras no termina, al final hay uno que late, y nadie sabe si el que sigue es el último.
- **Sin barra ni cuenta de pasos**: una pista de tres niveles, y la pieza misma se inquieta cuando está por cambiar.
- **Al terminar sí se dice**: "Finished!", con su fiesta. Es la única etapa que se ve de fiesta.
- **Lo que se comparte** es la pieza como la tiene su dueño ese día: la tarjeta ya no lleva la fila con todas las etapas. Quien comparte decide presumir la suya; nadie ve las de los demás.
- **La página de prueba de las fiestas** (`/parties`) es pública: ahí las piezas ya crecidas salen en sombra.
- **Este documento tampoco lo cuenta**: no describe en qué se convierte cada pieza.

Lo que **no** es secreto de verdad: el repositorio es público, así que quien lea el código de `frontend/lib/misiones/arte/` puede ver los dibujos y las listas. Guardarlos fuera del repositorio (un almacén privado que el sitio lea al dibujar) es una decisión de arquitectura que le toca a Juan, y no se hizo.

Por confirmar con Juan: cuántas etapas tiene cada pieza; que no haya barra ni números; que al terminar se diga; que las tarjetas compartidas enseñen el dibujo real y no una sombra.

## Dónde se cambian los números

En un solo archivo: `indexer/voteranking_indexer/misiones.json`. La web lleva una copia en `frontend/lib/misiones/reglas.json` para dibujar el árbol aunque el lector no conteste. Se cambian las dos: una prueba falla si no son iguales. Como el avance se recalcula, un cambio vale también para lo ya hecho.

## Lo ganado nunca se quita

La tabla `fan_stages` (migración `0024`) guarda cada etapa que su dueño ya vio ganada, con su fecha. Es un piso: si una regla se endurece, alguien retira su reacción o un mensaje se borra, la etapa se queda.

Los sellos ya vistos se guardan igual, en `fan_seals`. Así, si la red de pruebas se reinicia y sus votos se borran, la estantería y los sellos siguen ahí.

Las dos cosas se anotan cuando la persona abre su estantería. Lo que nadie ha visto todavía puede no llegar a existir si el hecho que lo daba desaparece antes: un mensaje borrado, o un reinicio de la red de pruebas.

Hay dos excepciones. Al **borrar la cuenta** se borran también las etapas, los sellos y los votos leídos; si la persona vuelve, su estantería se calcula otra vez con los votos que siguen en la red y los mensajes que dejó. La otra es una wallet expulsada por fingir ser muchas personas ([SANCIONES.md](SANCIONES.md)): sus votos no cuentan y su estantería sale vacía. Si se le levanta la sanción, vuelve como estaba. Quien tiene una falta confirmada en el Jury Room conserva lo suyo, pero desde ese día sus mensajes ya no suman a Destilar, Ayudar ni Diseñar.

## Sellos

- **Uno por ranking** donde votó, con su favorito más reciente.
- **Uno por temporada cerrada** en la que votó: cuántos rankings, cuántos votos y la estantería como quedó ese día. La primera cierra el 1 de marzo de 2027 a las 00:00 UTC (28 de febrero, 18:00 en Ciudad de México).

El sello se arma solo cuando el cierre ya pasó; nadie tiene que correr nada. Las temporadas se agrupan por su fecha de cierre, porque un ranking nuevo va en su temporada 1 cuando los demás van en otra.

## Qué ven los demás

Nada, salvo lo que el fan comparta. La estantería la lee solo su dueño, con su sesión (`GET /jury-room/account/missions`); `GET /missions` da las reglas, que son de todos. Quien no ha entrado ve las catorce piezas de muestra, sin datos de nadie.

- **La tarjeta sale solo al pedirla.** Se dibuja con la sesión de su dueño, no se guarda en ninguna caché y lleva el apodo y el avatar, nunca la wallet.
- **El enlace** lleva al ranking que hizo crecer la pieza, con `?piece=…&via=…`. No abre la estantería de nadie.
- **Con los votos ocultos** ([VOTO_OCULTO.md](VOTO_OCULTO.md)), la tarjeta no nombra el ranking y el enlace lleva a `/trove/missions`. La tarjeta sí dice la pieza y su etapa: compartirla es decisión del fan.

El 21 de diciembre Juan eligió además que las misiones se vean en el perfil "si el fan quiere". Está hecho y apagado ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)): la estantería tiene su propio interruptor, y quien mira ve solo las formas a las que ya llegó.

## El arte

Palabras de Juan (21 de diciembre de 2026): "los diferentes assets empiesan siendo muy primitivos y al ir votando se van llenando de detalles y avanzando en complegidad y madurez, incluso pueden estar animados y con sonidos y o musica o hapticas".

### Los cinco aspectos

Una pieza madura pasando por cinco aspectos. No todas pasan por todos, ni se quedan lo mismo en cada uno: eso depende de su camino ("El secreto").

| Aspecto | Cómo se ve | Qué suena al tocar ♪ |
| --- | --- | --- |
| 1 Boceto | Unas cuantas formas a lápiz, con sus líneas de guía | Un solo golpe de madera |
| 2 Papel | Recortes de papel sin color, con su sombra | Unas pocas notas |
| 3 Color | El dibujo entero, entintado | Media tonada |
| 4 Vida | Más detalle, y se mueve | Casi toda, y una palmada |
| 5 Fiesta | La pieza madura, con destellos. Solo la última etapa | La tonada entera (9 notas), a dos voces, con palmas y sonaja |

Entre un aspecto y el siguiente puede haber una etapa intermedia: se dibuja como el de abajo y ya asoma la mitad de lo que trae el de arriba. Así una pieza de nueve etapas cambia un poco cada vez, y una de cuatro da saltos grandes.

La pieza no solo cambia de técnica: **madura**, y termina siendo otra cosa. Qué cosa, no se escribe aquí.

Elecciones de gusto que **faltan por confirmar con Juan** (él ya vio las piezas en las capturas del 22 de diciembre): el estilo de los cinco aspectos, en qué termina cada pieza y las tonadas.

### Dónde está y cómo se cambia

- `frontend/lib/misiones/arte/`: una lista de capas por pieza (`raiz.ts`, `explorar.ts`, `respaldar.ts`, `comunidad.ts`, `volver.ts`, `ledger.ts`) y las formas y colores comunes (`formas.ts`). Cada capa dice desde qué etapa sale (`desde`), hasta cuál (`hasta`) y cómo se mueve (`anima`).
- `frontend/lib/misiones/arte/caminos.ts`: el camino de cada pieza, una lista con la madurez de cada etapa (de 1 a 5, a veces con medio). Para darle a una pieza más o menos etapas se cambia esta lista y la de `misiones.json`.
- `frontend/lib/misiones/dibujos.ts`: convierte las capas en trazos según la madurez de la etapa (lápiz, papel o color). La página, la estantería, el momento después de votar y las tarjetas le piden el dibujo a `trazosDePieza(pieza, etapa)`: basta con cambiar las capas y el arte nuevo sale en todos lados.
- `frontend/lib/misiones/sonidos.ts`: la tonada de cada pieza, nueve teclas de la escala de la fiesta. Se sintetiza con las voces del sitio; no hay archivos de audio.
- `frontend/app/arte.css`: los movimientos, el árbol y el momento del fan. Los colores salen de las variables del sitio: un disfraz de temporada los cambia sin tocar las formas.
- Las pruebas (`lib/misiones/misiones.test.ts`) cuidan que cada pieza tenga de 4 a 9 etapas y que no todas tengan las mismas, que cada etapa se vea distinta de la anterior, que el boceto sea solo lápiz, que el papel no lleve color, que no haya dos tonadas iguales y que ningún texto del sitio diga cuántas etapas hay ni cómo se llaman.

El movimiento se apaga con "reducir movimiento" y con la pausa del sitio; quieta, la pieza se ve completa. La tonada suena al tocar el botón ♪ de la pieza, y sola únicamente cuando una pieza crece después de un voto y el sonido del sitio está encendido.

### El árbol y las tarjetas (punto 37)

- **El pedestal madura con la pieza**: papel cuadriculado para el boceto, mesa de recortes para el papel, el color de su rama, un halo cuando tiene vida y rayos de oro cuando está terminada. Debajo van los peldaños que ya subió; los que faltan no se pintan.
- **Las ramas** llevan su emblema (brújula, escudo, globos de conversación, flecha que vuelve, libro abierto) y una enredadera que se pinta cuando la pieza de abajo ya se abrió. El tronco baja de la raíz a las dos primeras.
- **La tarjeta de una pieza** enseña la pieza como está hoy y cuántas formas lleva, sin las etapas de antes ni las que faltan. El aro del medallón cambia de color con su aspecto.

### Háptica: proyecto, sin construir

El 15 de diciembre Juan dejó la háptica para después, documentada. Lo que se propone para las piezas, cuando se retome: una vibración corta al subir de etapa (20 ms), dos cuando la pieza cobra vida (20, 40, 20) y el patrón de la fiesta al terminarla (30, 50, 30, 50, 90, el mismo del voto pagado). Hoy lo único que vibra es el voto, como antes. Nada de esto está en el código.

## Lo que no hace

- **No cuenta a quien llega por un enlace compartido.** Haría falta medir un hecho nuevo, y eso cambia el permiso de medición y el texto de privacidad ([MEDICION.md](MEDICION.md)). Lo decide Juan.
- **Esculpir y la estantería completa** esperan al Ribbon.
- **No avisa** cuando una pieza crece: se ve al volver ("Creció desde tu última visita", guardado en el navegador).
- El modo práctica no hace crecer piezas, porque sus votos viven solo en el navegador.

## Dónde está

- `indexer/voteranking_indexer/missions.py` y `tests/test_misiones.py`: el cálculo y sus pruebas.
- `frontend/lib/misiones/`: reglas, arte, tonadas y lógica sin React, con pruebas. `premio.ts` dice qué ganó un fan con un voto ([MOMENTO_DEL_FAN.md](MOMENTO_DEL_FAN.md)).
- `frontend/components/Misiones.tsx`, `Estanteria.tsx`, `Trofeos.tsx`, `PiezaDeMision.tsx`, `ArteDelArbol.tsx`, `TarjetaDeMision.tsx`.
- `frontend/compilado/misiones.test.ts` (las tarjetas) y `frontend/navegador/misiones.test.ts` (la página en Chromium, con accesibilidad y celular).

Los textos en japonés, coreano, portugués y alemán son borradores, como el resto ([IDIOMAS.md](IDIOMAS.md)).
