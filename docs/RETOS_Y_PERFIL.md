# Retos entre fans y perfil público

**Apagado.** Sin `VR_SOCIAL` en el lector, la web no enseña ningún botón, las páginas dan 404 y no se pide ni se guarda nada.

Juan eligió construirlos juntos el 27 de diciembre de 2026 ("Constrúyelo, sin unir").

## Los nombres

Los eligió Juan el 27 de diciembre de 2026.

- **voterTrove** es el perfil público. Una palabra, con esa mayúscula, igual en los seis idiomas.
- **"Who's with me?"**, **"You in?"** y **"Same pick?"** son las tres frases de los retos. Cada reto lleva una y no cambia: quien reta y su amigo leen la misma en la página, en el título, en el texto que se manda y en la imagen al compartir. Nada gira en la pantalla.

| Idioma | 1 | 2 | 3 |
| --- | --- | --- | --- |
| Inglés | Who's with me? | You in? | Same pick? |
| Español | ¿Quién está conmigo? | ¿Te sumas? | ¿Coincidimos? |
| Portugués | Quem está comigo? | Você topa? | Mesma escolha? |
| Alemán | Wer hält zu mir? | Bist du dabei? | Gleiche Wahl? |
| Japonés | 味方はだれ？ | 一緒にどう？ | 推しは同じ？ |
| Coreano | 나랑 같은 편은 누구? | 너도 함께할래? | 우리 같은 선택? |

Fuera del inglés son borradores ([IDIOMAS.md](IDIOMAS.md)).

**Qué frase toca** sale del código del reto (`fraseDelReto`, `lib/social.ts`): el código ya es al azar, así que no se guarda nada y las tres salen parejo. Antes de crear el enlace todavía no hay código, y la caja dice "Reta a un amigo". La imagen es la tarjeta del voto con `?ask=1`, `2` o `3`: lleva el número de la frase, no el código.

Los textos están en `nombres`, en cada archivo de `frontend/lib/i18n/social/`. No van en ninguna dirección, tabla ni otra frase, y una prueba lo cuida (`lib/social.test.ts`). Sumar o quitar una frase, o cambiar su orden, cambia la de los retos que ya existen.

## Qué es

- **Perfil:** la página de un fan, en `/fan/{código}`. Nace cerrada. Se abre en la hoja de la cuenta y enseña hasta cuatro partes, cada una con su interruptor, todas apagadas al empezar.
- **Reto:** "yo voté por esto, ¿y tú?". Después de votar se crea un enlace, `/challenge/{código}`, y la persona lo manda por donde quiera. Quien lo abre vota como siempre y, si quiere, le manda su respuesta.

## Lo que decidió Juan

| Tema | Decisión |
| --- | --- |
| Partes del perfil | Las cuatro: Sala del jurado, sellos de temporada, estantería y votos |
| Estantería | "Según quien mira": cada quien ve solo las formas a las que ya llegó. Sin sesión, todo en sombra |
| Dirección | Un código al azar. Ni el apodo ni la wallet |
| Retos | Con aviso para quien retó, y 30 días de vida |
| Votos ocultos | Puede retar, avisándole antes qué se verá |
| Después | Rincones, actividad, seguir y noche de duelos esperan a unos 50 fans activos por semana. No están construidos |

## Lo que se decidió al construir

Son la opción más cautelosa. Juan puede cambiarlas.

1. **Con los votos ocultos, el perfil solo enseña la Sala del jurado.** La estantería, los sellos y los votos salen de los votos.
2. **De 13 a 17 años** no se abre perfil, no se reta y no se manda respuesta con nombre. Sí se puede abrir el enlace, votar y ver si coinciden. No se eligió "visible solo con sesión" porque esa diferencia diría la edad.
3. **La respuesta se manda con un toque**, nunca sola al votar.
4. Hasta 10 retos nuevos al día, 40 respuestas al día y las 100 respuestas más nuevas de cada reto.

## El voto oculto manda

| Momento | Qué pasa |
| --- | --- |
| Prender una parte que sale de los votos, con ellos ocultos | El lector contesta `votes_hidden` y no la prende |
| Ocultar los votos | Se apagan esas tres partes, y se borran sus retos y las respuestas que mandó. El interruptor lo dice antes |
| Volver a mostrarlos | Nada se prende solo |
| Retar o contestar con los votos ocultos | Hace falta `show_anyway`: la web lo manda solo después de leer qué se verá y tocar "Enseñar solo este voto" |
| Cada lectura | Se vuelve a mirar `votes_hidden`. Un reto sin ese sí deja de leerse aunque quedara en la base |

Una parte apagada llega vacía y no dice por qué: quien oculta sus votos y quien solo no quiso enseñarlos se ven igual. Los retos y las respuestas creados con ese sí enseñan **un** voto, y nada más.

## Qué no sale nunca

- La **wallet** y la **edad**. El avatar se dibuja con un número que sale de la dirección (`avatar_seed`, `numeroDe`), no con ella. Quien ya tiene una dirección puede comprobar si es la suya, igual que con el apodo. Que alguien tenga perfil o rete dice que contestó 18 o más.
- Los **Empujones** y lo gastado. El sello de temporada tampoco dice cuántos votos dio.
- **Hasta dónde llegó** una pieza en sombra. La sombra usa siempre la primera forma.
- **Cuántos contestaron** un reto. Eso solo lo ve quien retó.
- El **apodo en la vista previa** de un enlace. Las dos páginas piden no salir en buscadores y no se guardan en la CDN.
- La **medición** apunta `/fan/:code` y `/challenge/:code`, para no saber a quién visitó cada quien.

Un código que no existe, una página cerrada, una cuenta expulsada o sin permiso de escribir y la función apagada contestan el mismo 404. El equipo sí recibe la dirección en `wallet`, para atender un aviso.

No hay mensajes ni texto libre: un reto es un tema y un candidato, y el lector los lee del voto propio de quien reta. Tampoco le cree a la página por quién votó quien contesta.

## Lo que se guarda

Migración `0090`: `fan_profiles`, `fan_challenges` y `fan_challenge_answers`.

| Qué | Cuándo se borra |
| --- | --- |
| El perfil | Al cerrarlo. Si se abre otra vez, tiene otro código y todo apagado |
| Un reto y sus respuestas | Al cancelarlo, y a los 30 días (`Forum.forget_expired`, cada hora). Vencido deja de leerse en ese momento |
| Una respuesta | Cuando quien la mandó la quita |
| Todo | Al borrar la cuenta o si la edad cambia a 13 a 17 |

En el navegador quedan dos cosas: `vr-reto-abierto`, el reto que alguien abrió y no ha contestado, y `vr-retos-vistos`, hasta dónde vio sus respuestas quien retó. El servidor no sabe ninguna de las dos.

## Las piezas

| Dónde | Qué hace |
| --- | --- |
| `indexer/voteranking_indexer/profiles.py` | El interruptor (`Social`), quién puede, el perfil y sus partes |
| `indexer/voteranking_indexer/challenges.py` | Crear, leer, contestar y cancelar retos |
| `Forum._forget_social` | Lo que se borra al ocultar los votos, cambiar la edad o borrar la cuenta |
| `frontend/lib/social.ts` | Los datos y lo que recuerda el navegador |
| `components/MiPerfil.tsx` | Los interruptores de la cuenta |
| `components/PerfilPublico.tsx` | La página de un fan |
| `components/RetoAbierto.tsx` | La página que abre el amigo. "Estoy con X" es el voto preparado de siempre ([AGENTES.md](AGENTES.md)) |
| `components/Retos.tsx`, `useMisRetos.ts` | Retar, mandar la respuesta, el aviso y la lista en Trove |

| Ruta del lector | Quién |
| --- | --- |
| `GET /jury-room/profiles/{código}` | Cualquiera. Con sesión, la estantería según quien mira |
| `GET` y `POST /jury-room/account/profile` | Su dueño |
| `GET /jury-room/challenges/{código}` | Cualquiera |
| `POST` y `DELETE /jury-room/challenges/{código}/answer` | Quien contesta |
| `GET` y `POST /jury-room/account/challenges`, `DELETE …/{código}` | Quien retó |

El nombre de quien abrió su página es un enlace en la Sala del jurado, los comentarios y el ranking de fans.

## Encenderlo

1. En Render, `VR_SOCIAL=<tu wallet>`: solo esa wallet abre perfil y reta, y sus enlaces los lee cualquiera. Con varias, separadas por comas.
2. Probarlo en un celular con Xaman: retar, abrir el enlace desde otra cuenta, votar y contestar.
3. `VR_SOCIAL=1` lo abre a todos. Vacía, todo se apaga al reiniciar y lo guardado se queda donde estaba.

Falta para encenderlo a todos: revisión nativa del japonés, coreano, portugués y alemán, y que el aviso de privacidad nombre estos datos. Todavía nada cuenta los fans activos por semana.

## Pruebas

- `indexer/tests/test_perfil_y_retos.py`: cada regla de aquí, contra PostgreSQL. `test_voto_oculto.py` recorre además todas las lecturas públicas.
- `frontend/lib/social.test.ts` y `frontend/compilado/retos.test.ts`: la lógica y las páginas compiladas, en los seis idiomas.
- `frontend/navegador/retos.test.ts`: el recorrido completo en Chromium, con accesibilidad y capturas.
