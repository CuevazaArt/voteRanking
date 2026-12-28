# Permanencia: qué invita a quedarse y a volver

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Antes, al confirmarse un voto solo había tres caminos: compartir, votar otra vez o cerrar. Aquí están las cuatro ideas que dan una razón para seguir en la web y para volver.

Pedido de Juan (15 de diciembre de 2026): "agrega todas las ideas de esfurso medio y chico" y "si enlace de cada ranking a su conversacion en el foro". La quinta idea, los avisos por correo o notificación, queda fuera: pide una decisión de arquitectura que es suya (ver "Lo que no está").

## Qué hay

| Idea | Dónde se ve | Qué dice |
| --- | --- | --- |
| Rivalidad | Sobre la tabla de cada ranking; en la fila de cada candidato donde tengo votos; en la hoja de voto, antes y después de votar; en Trove | A cuántos votos está un candidato de alcanzar al de arriba, con cuánta ventaja lidera, o que está empatado y un voto lo decide |
| Siguiente ranking | En la hoja de voto, cuando el voto queda confirmado ("Sigue votando"). En pantallas anchas va al lado de la confirmación, para verse sin desplazarse; en teléfono, detrás de su nombre, porque "Lo que sigue" ya propone el primero ([PUERTAS.md](PUERTAS.md)) | Hasta tres invitaciones: el ranking del tema que se votó en la portada, el general y las otras dimensiones del mismo ranking, y lo que está en tendencia |
| Conversación en el foro | En la página de cada ranking (sección "Conversación"), en la hoja de voto y en Trove | Los últimos tres hilos ligados a ese ranking y la puerta al foro ya filtrado por él |
| Trove, en sus votos | Página `/trove`, la primera de sus cuatro pestañas. Se llega desde su avatar en la barra de abajo y su botón en la cabecera de la computadora ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), desde la hoja de la cuenta, desde el resumen de la tabla, desde la hoja de voto y desde el pie | Los rankings donde la wallet tiene votos vigentes esta temporada, cómo va cada favorito, su rivalidad y qué cambió desde la última visita. Con un botón, los rankings abiertos donde le falta votar. Y la invitación a defender a su favorito |
| Misiones | La pestaña `/trove/missions` | Catorce piezas que crecen al seguir temas ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)), con el Jury Room y la lectura de los votos propios en el ledger, cuánto falta para cada etapa y el sello de cada temporada ([MISIONES.md](MISIONES.md)) |
| Ranking de fans | `/fans`, la pestaña de trofeos (`/trove/trophies`) y la hoja de la cuenta | El lugar del fan, si quiere salir, y cuánto subió desde su última visita ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)) |

La cabecera del celular no crece. En la de la computadora, Trove tiene su botón junto a la cuenta.

## Cómo se calcula

Todo el cálculo es lógica pura con sus pruebas, sin React:

- `frontend/lib/rivalidad.ts`: la rivalidad de un candidato y la carrera más cerrada de una tabla. Un candidato solo, o una tabla sin votos, no tiene rivalidad.
- `frontend/lib/siguiente.ts`: qué rankings se proponen y en qué orden, sin repetir y sin proponer el que se está viendo. Las tendencias de ejemplo (cuando el lector no responde) no se proponen junto a datos reales.
- `frontend/lib/misVotos.ts`: lo que muestra Trove, el modo práctica y la comparación con la visita anterior.

Los textos están en la sección `permanencia` de cada diccionario (`frontend/lib/i18n`). Las traducciones al inglés, japonés, coreano, portugués y alemán son borradores, como el resto.

## La ruta nueva del lector

`GET /jury-room/account/votes?limit=100` devuelve, para la wallet de la sesión, cada ranking donde tiene votos vigentes en la temporada que corre: el estado de la wallet ahí y la tabla de esa temporada. `limit` corta solo ese detalle, con 100 como máximo (`MY_VOTES_MAX`); `voted` dice siempre todos los rankings donde ya votó. No cuenta los votos gratis que ya se movieron ni las temporadas cerradas. `left_out_boosts` trae los votos pagados que no cuentan por la edad de la cuenta, con el motivo exacto ([CUENTA.md](CUENTA.md), sección 6).

La web la llama solo desde el navegador, por el puente, cuando alguien abre Trove con su sesión, y no la guarda en caché. Al principio era una ruta pública por wallet; desde el 21 de diciembre de 2026 es solo de su dueño ([VOTO_OCULTO.md](VOTO_OCULTO.md)).

## Tu voto en la hoja, lo que falta y la invitación

Pedido de Juan (24 de diciembre de 2026). Al votar por un segundo candidato creyó que se le cobraba de más: la hoja abría con el precio de un Empujón y dejaba al final, en letra chica, que su voto ya estaba con otro. Sus palabras: "crear lo reqierifo para orientar de su status en cada ranking que ha participado, en ka sevcion de usuario podria haber un registro de lo que ya voto y lo que falta por votar, de la misma manera invitarlo a participar en el juryroom con calidad". Las reglas de precio y de temporada no cambiaron.

- **La hoja dice primero cómo va tu voto** (`EstadoDelVoto.tsx`): si ya lo usaste en ese ranking, con quién está, desde cuándo se puede mover y cuántos Empujones llevas. El Empujón va después, como botón secundario, y dice antes que es apoyo pagado y que no cambia el ranking.
- **Mientras el lector no contesta cómo vas, la hoja no ofrece nada que firmar.** Antes, en ese instante ofrecía el voto a quien ya lo había usado, y ese pago no habría contado.
- **Los votos en Trove son dos listas** con su número y una barra de avance: donde ya votaste y donde te falta (`PorVotar.tsx`), en el orden del lector. Los rankings que agrupan a sus hermanos por región no cuentan: ahí no se vota.
- **Un voto cuyo candidato se retiró sigue en la lista.** Antes ese ranking desaparecía y se contaba como pendiente.
- **La invitación a la Sala del jurado** (`InvitacionAlJurado.tsx`) pide una razón por el favorito de tu último voto, con tres consejos. Si ya tiene una mejor defensa, la enseña para apoyarla o superarla; si no, dice que la tuya puede salir junto a él. Lleva a los comentarios del ranking con el favorito ya elegido (`?defend=…#comments`). También sale en la hoja, a quien ya tiene ahí su voto. **A quien ya dio su razón no se le vuelve a pedir**, ni aquí, ni en la hoja, ni en la guía de después de votar: el lector dice a quiénes de ese tema ya defendió (`defended`, [COMENTARIOS.md](COMENTARIOS.md)). Si mueve su voto a otro candidato, o retira lo que escribió, la invitación vuelve.
- Se corrigió el tope de 30, que estaba en la web y en el lector: con 43 rankings abiertos, quien votaba en más de 30 veía la lista cortada y nadie le decía cuántos le faltaban.

No guarda datos nuevos: todo sale de los votos que ya están en la cadena y del catálogo. Pruebas: `lib/misVotos.test.ts`, `lib/vote.test.ts`, `indexer/tests/test_mis_votos.py` y `navegador-cuenta/estado.test.ts`, que también saca las capturas.

## Ver el voto en la cadena

Pedido de Juan (21 de diciembre de 2026, punto 32 de la revisión de la alpha): "algun enlace a la exploracion de la blockchain". Tres enlaces, cada uno donde da curiosidad (`frontend/lib/explorador.ts`):

- **"Mira tu voto en la cadena"**, al confirmarse el voto y en cada favorito de Trove: el pago del voto en el explorador público de la red. En Trove sale el pago vigente más reciente (`last_tx`, que manda el lector en `by_candidate`). Un voto de práctica no tiene pago y no lo muestra. Mientras le falte leer un voto ahí, en su lugar va "Leerlo en el ledger", que lleva al mismo pago y pide su número ([MISIONES.md](MISIONES.md), "La prueba de lectura").
- **"Comprueba el conteo"**, en cada ranking: la cuenta que recibe los votos. No sale con datos de ejemplo.
- **"¿Te dio curiosidad?"**, en la guía de wallet: el glosario y el curso básico de XRPL, y el explorador. Desde el 28 de diciembre de 2026 lleva también a la ayuda para leer ahí el propio voto ([MISIONES.md](MISIONES.md), "La guía dibujada").

El explorador enseña la dirección de la wallet y todo lo que ha firmado: se avisa en una línea antes de abrirlo. Hay que volver a pensarlo junto con ocultar la wallet y con el voto oculto (puntos 24 y 28 de la revisión).

## Privacidad

- La lista de votos de cada quien solo la ve su dueño. Los votos siguen siendo públicos en la cadena, y ranking por ranking en el lector si la persona no los oculta.
- "Qué cambió desde tu última visita" se compara en el navegador. La foto de cómo iban los favoritos se guarda solo ahí (`localStorage`, clave `vr-mis-votos:{wallet}`); ningún servidor sabe cuándo fue la última visita. Dentro de la misma pestaña se conserva la foto anterior, para que recargar la página no borre los cambios.
- En modo práctica, Trove se arma con los votos guardados en el navegador y no llama a la ruta nueva.
- La página `/trove` pide a los buscadores que no la indexen: sin wallet no dice nada propio.

## El foro por ranking

`/jury-room?topic=…` muestra solo los hilos ligados a ese ranking y dice de cuál se trata, con un enlace para ver el foro entero. Una conversación abierta desde ahí queda ligada al ranking; una propuesta de ranking nuevo no. El lector ya sabía ligar un hilo a un ranking y filtrar por él: no cambió.

La sección "Conversación" de cada ranking no aparece cuando el foro no tiene servidor.

## Lo que no está

- **Avisos** (cuando rebasan a un favorito o cierra una temporada). Para avisar fuera de la web hace falta un correo o permiso de notificaciones, un servicio de envío y guardar a quién avisar: decisión de arquitectura y de privacidad de Juan.
- **Comentarios en cada ranking.** La sección "Conversación" es el lugar natural para ellos; hoy solo enlaza al foro.
- **Recompensas por hitos de participación.** Van por separado.
- No se ha visto en un navegador ni en un teléfono, y ninguna de las cuatro ideas se ha probado con una wallet real de Xaman.
