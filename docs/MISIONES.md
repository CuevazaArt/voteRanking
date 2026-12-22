# Las misiones coleccionistas

Trece piezas que empiezan como un boceto y crecen con los votos del fan y con lo que hace en el Jury Room. Viven en su estantería, en "My votes" y en `/missions`.

Sale de los puntos 9, 14, 15 y 37 de la revisión de la alpha (21 de diciembre de 2026).

## Qué está decidido y qué no

| Punto | Estado |
| --- | --- |
| Pagar solo acelera; toda pieza se completa sin pagar | Decidido por Juan |
| Un voto propio por ranking y temporada, sin límite por día ("Como hoy") | Decidido por Juan |
| El Jury Room suma avance y nunca votos ("Avance en misiones") | Decidido por Juan |
| Al cerrar la temporada: un sello y la imagen de toda la estantería ("Sello y estantería"). Lo ganado no se quita | Decidido por Juan |
| **El avance se calcula fuera de la cadena**, desde los votos y los mensajes que ya guarda el lector | **Provisional: falta que Juan lo confirme al ver la vista previa** |
| Todos los números (`misiones.json`) | De partida, sin medir |
| Los dibujos, su movimiento y su tonada | Hechos el 22 de diciembre de 2026 (punto 8). **El estilo lo confirma Juan al verlos**: ver "El arte" |

**Por qué fuera de la cadena, mientras se confirma.** No hay token propio y los NFT están en pausa, así que en XRPL no habría dónde poner una pieza. Los votos sí están en la red: quien quiera comprobar una pieza hecha con votos puede rehacer la cuenta con ellos y con estas reglas. Las piezas del Jury Room dependen de nuestros datos. Si más adelante una pieza se guarda en la red, el cálculo de hoy serviría para saber a quién le toca cuál.

## Cómo crece una pieza

Cada pieza junta **pasos**. Con cierto número pasa de etapa: Boceto, Papel, Color, Vida y Fiesta.

- Un voto propio da 1 paso y un Empujón pagado da 2, solo en las tres piezas que lo aceptan (Evolucionar, Escalar y Reparar). En las demás, pagar no cambia nada.
- Entran hasta 10 pasos por día y pieza (UTC). Los que sobran **no se pierden**: entran en los días siguientes, y la página dice cuántos esperan.
- El primer voto abre las cuatro ramas a la vez. En cada rama, la siguiente pieza se abre cuando la anterior llega a Color. Lo hecho antes de abrirla ya cuenta.
- La página dice siempre cuánto falta. No hay cajas al azar, ni plazos para perder algo, ni premio por compartir.

| Rama | Pieza | Qué da un paso | Pasos por etapa |
| --- | --- | --- | --- |
| Raíz | Evolucionar | Cada voto. Mover el propio no es otro voto | 1, 3, 8, 15, 30 |
| Explorar | Llegar | Cada ranking nuevo donde votó | 1, 5, 12, 25, 40 |
| Explorar | Completar | Cada comunidad donde votó en todos los rankings abiertos (dos o más) | 1, 2, 3, 5, 8 |
| Explorar | Abrir | Cada comunidad nueva | 1, 3, 5, 7, 10 |
| Respaldar | Escalar | Un candidato suyo que sube de lugar después de su voto; una vez por candidato y temporada | 1, 3, 6, 10, 15 |
| Respaldar | Reparar | Votar por quien iba con menos votos | 1, 2, 4, 7, 12 |
| Respaldar | Construir | Cada ranking que se une a otro (el general o sus dimensiones) | 1, 2, 4, 6, 8 |
| Respaldar | Esculpir | "Próximamente": espera al Ribbon | 1, 3, 6, 10, 15 |
| Comunidad | Destilar | Un mensaje que sigue a la vista 48 horas y que apoyaron 3 personas distintas con voto contado | 1, 3, 6, 10, 15 |
| Comunidad | Ayudar | Responder a alguien con cuenta de 14 días o menos, también contestando la conversación que abrió; cada persona cuenta una vez, a las 48 horas | 1, 2, 4, 7, 12 |
| Comunidad | Diseñar | Un candidato que postuló y se aprobó | 1, 2, 3, 5, 8 |
| Volver | Llenar | Cada semana distinta con un voto o un mensaje. No es una racha: faltar no borra nada | 1, 2, 4, 6, 10 |
| Volver | Cocinar | Cada día con un voto o un mensaje en los primeros o los últimos 7 días de una temporada | 1, 2, 4, 6, 10 |

## Dónde se cambian los números

En un solo archivo: `indexer/voteranking_indexer/misiones.json`. La web lleva una copia en `frontend/lib/misiones/reglas.json` para dibujar el árbol aunque el lector no conteste. Se cambian las dos: una prueba falla si no son iguales. Como el avance se recalcula, un cambio vale también para lo ya hecho.

## Lo ganado nunca se quita

La tabla `fan_stages` (migración `0024`) guarda cada etapa que su dueño ya vio ganada, con su fecha. Es un piso: si una regla se endurece, alguien retira su reacción o un mensaje se borra, la etapa se queda.

Los sellos ya vistos se guardan igual, en `fan_seals`. Así, si la red de pruebas se reinicia y sus votos se borran, la estantería y los sellos siguen ahí.

Las dos cosas se anotan cuando la persona abre su estantería. Lo que nadie ha visto todavía puede no llegar a existir si el hecho que lo daba desaparece antes: un mensaje borrado, o un reinicio de la red de pruebas.

Hay dos excepciones. Al **borrar la cuenta** se borran también las etapas y los sellos guardados; si la persona vuelve, su estantería se calcula otra vez con los votos que siguen en la red y los mensajes que dejó. La otra es una wallet expulsada por fingir ser muchas personas ([SANCIONES.md](SANCIONES.md)): sus votos no cuentan y su estantería sale vacía. Si se le levanta la sanción, vuelve como estaba. Quien tiene una falta confirmada en el Jury Room conserva lo suyo, pero desde ese día sus mensajes ya no suman a Destilar, Ayudar ni Diseñar.

## Sellos

- **Uno por ranking** donde votó, con su favorito más reciente.
- **Uno por temporada cerrada** en la que votó: cuántos rankings, cuántos votos y la estantería como quedó ese día. La primera cierra el 1 de marzo de 2027 a las 00:00 UTC (28 de febrero, 18:00 en Ciudad de México).

El sello se arma solo cuando el cierre ya pasó; nadie tiene que correr nada. Las temporadas se agrupan por su fecha de cierre, porque un ranking nuevo va en su temporada 1 cuando los demás van en otra.

## Qué ven los demás

Nada, salvo lo que el fan comparta. La estantería la lee solo su dueño, con su sesión (`GET /foro/cuenta/misiones`); `GET /missions` da las reglas, que son de todos. Quien no ha entrado ve las trece piezas de muestra, sin datos de nadie.

- **La tarjeta sale solo al pedirla.** Se dibuja con la sesión de su dueño, no se guarda en ninguna caché y lleva el apodo y el avatar, nunca la wallet.
- **El enlace** lleva al ranking que hizo crecer la pieza, con `?piece=…&via=…`. No abre la estantería de nadie.
- **Con los votos ocultos** ([VOTO_OCULTO.md](VOTO_OCULTO.md)), la tarjeta no nombra el ranking y el enlace lleva a `/missions`. La tarjeta sí dice la pieza y su etapa: compartirla es decisión del fan.

El 21 de diciembre Juan eligió además que las misiones se vean en el perfil "si el fan quiere". Ese perfil todavía no existe: cuando se haga, necesita su propio interruptor, apagado de origen.

## El arte

Palabras de Juan (21 de diciembre de 2026): "los diferentes assets empiesan siendo muy primitivos y al ir votando se van llenando de detalles y avanzando en complegidad y madurez, incluso pueden estar animados y con sonidos y o musica o hapticas".

### Las cinco etapas

| Etapa | Cómo se ve | Qué suena al tocar ♪ |
| --- | --- | --- |
| 1 Boceto | Unas cuantas formas a lápiz, con sus líneas de guía | Un solo golpe de madera |
| 2 Papel | Recortes de papel sin color, con su sombra | 3 notas |
| 3 Color | El dibujo entero, entintado | 5 notas |
| 4 Vida | Más detalle, y se mueve | 7 notas y una palmada |
| 5 Fiesta | La pieza madura, con destellos | La tonada entera (9 notas), a dos voces, con palmas y sonaja |

La pieza no solo cambia de técnica: **madura**. Lo que pasa en cada una:

| Pieza | De... | ...a |
| --- | --- | --- |
| Evolucionar | un gatito | un león con melena y corona |
| Llegar | un triángulo | la montaña con quien la sube, que planta la bandera y hay música |
| Completar | un rollo vacío | el pergamino con sus nueve símbolos y su sello de cera |
| Abrir | una caja con una rueda | la bóveda abierta, con lo que guardaba. Se abre con los botones de la rueda, no con llaves |
| Escalar | una raya | la vía con su tren, su vagón y su humo |
| Reparar | una placa rota | la placa unida con oro, con su estrella |
| Construir | una tabla entre dos orillas | el puente colgante con luces, banderas y una barca |
| Esculpir | un bloque | una figura con laurel en su pedestal |
| Destilar | un matraz | el alambique y, al final, un frasco de perfume |
| Ayudar | un carro al pie de la rampa | el carro arriba, con los tres que lo subieron celebrando |
| Diseñar | un tablero vacío | el plano, la lámpara y un papalote que despega de la hoja |
| Llenar | un barril vacío | el barril lleno, con aros de oro. Guarda agua de fruta |
| Cocinar | una estufa con su olla | la estufa con el pastel de la fiesta |

Elecciones de gusto que **faltan por confirmar con Juan**: el estilo de las cinco etapas; el perfume en lugar de licor y la bóveda sin llaves (por los menores y para no confundir con la llave de la wallet); el agua de fruta del barril; qué figura sale del bloque; el pastel; el papalote; y las tonadas.

### Dónde está y cómo se cambia

- `frontend/lib/misiones/arte/`: una lista de capas por pieza (`raiz.ts`, `explorar.ts`, `respaldar.ts`, `comunidad.ts`, `volver.ts`) y las formas y colores comunes (`formas.ts`). Cada capa dice desde qué etapa sale (`desde`), hasta cuál (`hasta`) y cómo se mueve (`anima`).
- `frontend/lib/misiones/dibujos.ts`: convierte las capas en trazos según la etapa (lápiz, papel o color). La página, la estantería, el momento después de votar y las tarjetas le piden el dibujo a `trazosDePieza(pieza, etapa)`: basta con cambiar las capas y el arte nuevo sale en todos lados.
- `frontend/lib/misiones/sonidos.ts`: la tonada de cada pieza, nueve teclas de la escala de la fiesta. Se sintetiza con las voces del sitio; no hay archivos de audio.
- `frontend/app/arte.css`: los movimientos, el árbol y el momento del fan. Los colores salen de las variables del sitio: un disfraz de temporada los cambia sin tocar las formas.
- Las pruebas (`lib/misiones/misiones.test.ts`) cuidan que cada etapa traiga más detalle que la anterior, que el boceto sea solo lápiz, que el papel no lleve color y que no haya dos tonadas iguales.

El movimiento se apaga con "reducir movimiento" y con la pausa del sitio; quieta, la pieza se ve completa. La tonada suena al tocar el botón ♪ de la pieza, y sola únicamente cuando una pieza crece después de un voto y el sonido del sitio está encendido.

### El árbol y las tarjetas (punto 37)

- **El pedestal madura con la pieza**: papel cuadriculado para el boceto, mesa de recortes para el papel, el color de su rama, un halo cuando tiene vida y rayos de oro cuando está terminada. Debajo, cinco peldaños dicen la etapa.
- **Las ramas** llevan su emblema (brújula, escudo, globos de conversación, flecha que vuelve) y una enredadera que se pinta cuando la pieza de abajo ya se abrió. El tronco baja de la raíz a las dos primeras.
- **La tarjeta de una pieza** lleva su camino: las cinco etapas en fila, a color las que ya ganó y en boceto las que faltan. El aro del medallón cambia de color con la etapa.

### Háptica: proyecto, sin construir

El 15 de diciembre Juan dejó la háptica para después, documentada. Lo que se propone para las piezas, cuando se retome: una vibración corta al subir de etapa (20 ms), dos al llegar a Vida (20, 40, 20) y el patrón de la fiesta al terminarla (30, 50, 30, 50, 90, el mismo del voto pagado). Hoy lo único que vibra es el voto, como antes. Nada de esto está en el código.

## Lo que no hace

- **No cuenta a quien llega por un enlace compartido.** Haría falta medir un hecho nuevo, y eso cambia el permiso de medición y el texto de privacidad ([MEDICION.md](MEDICION.md)). Lo decide Juan.
- **Esculpir y la estantería completa** esperan al Ribbon.
- **No avisa** cuando una pieza crece: se ve al volver ("Creció desde tu última visita", guardado en el navegador).
- El modo práctica no hace crecer piezas, porque sus votos viven solo en el navegador.

## Dónde está

- `indexer/voteranking_indexer/missions.py` y `tests/test_misiones.py`: el cálculo y sus pruebas.
- `frontend/lib/misiones/`: reglas, arte, tonadas y lógica sin React, con pruebas. `premio.ts` dice qué ganó un fan con un voto ([MOMENTO_DEL_FAN.md](MOMENTO_DEL_FAN.md)).
- `frontend/components/Misiones.tsx`, `Estanteria.tsx`, `PiezaDeMision.tsx`, `ArteDelArbol.tsx`, `TarjetaDeMision.tsx`.
- `frontend/compilado/misiones.test.ts` (las tarjetas) y `frontend/navegador/misiones.test.ts` (la página en Chromium, con accesibilidad y celular).

Los textos en japonés, coreano, portugués y alemán son borradores, como el resto ([IDIOMAS.md](IDIOMAS.md)).
