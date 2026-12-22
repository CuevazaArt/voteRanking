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
| Los dibujos | Provisionales; el arte definitivo es otro trabajo (punto 8) |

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

## Cambiar los dibujos

Todo el arte está en `frontend/lib/misiones/dibujos.ts`. Cada pieza es una lista de capas, y cada capa dice desde qué etapa sale. La página, la estantería y las tarjetas piden el dibujo a `trazosDePieza(pieza, etapa)`: basta con cambiar las capas, o esa función, y el arte nuevo sale en todos lados. El movimiento de las etapas 4 y 5 se apaga con "reducir movimiento" y con la pausa del sitio.

## Lo que no hace

- **No cuenta a quien llega por un enlace compartido.** Haría falta medir un hecho nuevo, y eso cambia el permiso de medición y el texto de privacidad ([MEDICION.md](MEDICION.md)). Lo decide Juan.
- **Esculpir y la estantería completa** esperan al Ribbon.
- **No avisa** cuando una pieza crece: se ve al volver ("Creció desde tu última visita", guardado en el navegador).
- El modo práctica no hace crecer piezas, porque sus votos viven solo en el navegador.

## Dónde está

- `indexer/voteranking_indexer/missions.py` y `tests/test_misiones.py`: el cálculo y sus pruebas.
- `frontend/lib/misiones/`: reglas, dibujos y lógica sin React, con pruebas.
- `frontend/components/Misiones.tsx`, `Estanteria.tsx`, `PiezaDeMision.tsx`, `TarjetaDeMision.tsx`.
- `frontend/compilado/misiones.test.ts` (las tarjetas) y `frontend/navegador/misiones.test.ts` (la página en Chromium, con accesibilidad y celular).

Los textos en japonés, coreano, portugués y alemán son borradores, como el resto ([IDIOMAS.md](IDIOMAS.md)).
