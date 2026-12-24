# Tu cinta (Your Ribbon): la cinta de cada fan

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> **PROVISIONAL.** Juan pidió la cinta el 21 de diciembre de 2026 (puntos 3, 4 y 42 de su revisión de la alpha). Sobre qué significa el orden dijo: "dejalo provicional como creas mejor pero a discutir mas a fondo despues". Lo de abajo es una elección de Claude para que la pueda probar.

## 1. Qué pidió

- "se trata de una cinta horizontal que expone el orden de las posiciones sobre una cinta; a la izquierda se ubican los mejores y a la derecha los menos mejores en orden descendente."
- "se puede arrastrar en ambos sentidos, asi se le puede dar un lugar en especifico si un usuario tiene varios favoritos pero el mismo sabe que tienen diferentes lugares".
- Después de votar: "luego precentar el rankingribbon, de cerca donde estn los candidato(s) del usuario de "cerca" y luego alejarlo para ver su ubucacion en el contexto general".

## 2. Lo provisional

1. Cada fan acomoda y guarda **su propia cinta**, una por ranking. No se firma, no se paga y **no cuenta como voto**.
2. La comunidad se sigue contando con los votos de siempre. No cambian el memo, el conteo, el precio ni las reglas.
3. La cinta es **solo de su dueño**: ninguna lectura del lector la enseña a otra persona, ni sumada con las demás.
4. El primer lugar de la cinta ofrece **"Make this my vote"**, que abre la hoja del voto normal. Junto al botón va el precio que tendría ese voto. Si su voto ya está ahí, ofrece un Boost.

**Lo que decide Juan, cuando la haya probado:** si el orden completo cuenta como voto y cómo, y si habrá una posición general para todos los elementos del sitio. Las opciones están en el punto 4 del documento "Revisión de la alpha: observaciones y propuestas".

## 3. Cómo se usa

Está en la página de cada ranking con temporada abierta, debajo de la tabla (`#my-ribbon`).

| Con | Se hace |
| --- | --- |
| Ratón | Arrastrar la pieza, o un clic para levantarla |
| Dedo | Dejarla presionada un cuarto de segundo y arrastrar. Deslizar sin esperar recorre la cinta. La que ya está levantada se arrastra de una vez |
| Botones | Con una pieza levantada: al principio, un lugar arriba, un lugar abajo, al final |
| Teclado | Flechas para recorrer, Enter para levantar, flechas, Inicio y Fin para mover, Enter para soltar, Escape para regresarla |
| Buscador | Lleva la cinta hasta la pieza y la enciende; Enter la levanta |

Arrastrar nunca es la única manera (WCAG 2.5.7). Cada movimiento se anuncia al lector de pantalla y se puede deshacer.

- **Sonido:** cada lugar es una tecla; entre más arriba, más aguda. El primer lugar suena con un acorde. Obedece al botón de sonido de la cabecera.
- **Animaciones en pausa:** las piezas llegan a su lugar sin volar, sin chispas, y no vibra.

### El aspecto, el tacto y el jugo (punto 3, 22 de diciembre de 2026)

Su boceto pide "Diseño con haptico y jugo". Esto es lo que se ve, se oye y se siente; no cambia qué significa soltar, el conteo ni el precio.

| Momento | Qué pasa |
| --- | --- |
| En reposo | El listón es de raso tejido, con pespunte en las orillas y un destello que lo recorre. Sale de una **roseta de premio** del lado de lo mejor y termina cortado en pico. Sus colores cambian con el disfraz de la temporada ([DISFRACES.md](DISFRACES.md)) |
| Cada pieza | Lleva un brillo de esmalte. Los tres primeros lugares llevan medalla; los demás, su número en una pastilla del color de la pieza |
| Al levantarla | Sube, crece y la rodea un resplandor de su color. En el listón queda su hueco, que respira |
| Al llevarla | Se inclina hacia donde va, las vecinas le abren lugar y el número de cada una salta al cambiar: la fila hace la ola |
| Al soltarla | Cae con peso y se aplasta contra el listón, saltan chispas de detrás de ella, una onda corre por el listón y las dos vecinas se hacen a un lado |
| En el primer lugar | Más chispas, doradas, y la roseta gira |
| En la orilla | Si se le pide ir más allá, la pieza dice que no con una sacudida |
| Al buscar | La cinta baja la luz y la pieza hallada queda bajo el reflector |

**El tacto** (`lib/tacto.ts`): cada gesto tiene su vibración, corta y distinta, para saber qué pasó sin mirar.

| Gesto | Vibración (milisegundos: vibra, calla, vibra) |
| --- | --- |
| Levantar | 12 |
| Pasar sobre otro lugar | 5 |
| Soltar | 18, 28, 8 |
| Caer en el primer lugar | 20, 36, 26, 36, 44 |
| Topar con la orilla | 34 |
| Regresar a donde estaba | 8, 44, 8 |

- Ninguna dura más de 200 ms ni tiene un pulso de más de 60 ms; una prueba lo vigila.
- Solo vibra donde el navegador la tiene. **Safari en iPhone no la ofrece**: ahí el tacto es movimiento y sonido.
- Son **provisionales**: el proyecto de háptica de todo el sitio sigue esperando la evaluación de Juan (15 de diciembre: "dejemos pendiente el haptico para despues pero documenta su proyecto"). Estos son solo los de la cinta.

**Después de votar** (punto 42): la cámara lleva una viñeta de reflector, el favorito late y su marca rebota al quedar la cinta entera.
- Una pieza que entró al ranking después de guardar la cinta va al final, con la marca "New". Quien salió ya no se dibuja.

## 4. Dónde se guarda

- **Con la cuenta abierta**, en la cuenta, sola, un momento después de cada movimiento.
- **Sin cuenta**, en ese navegador (`localStorage`, `vr-cintas`). Al abrir la cuenta pasa a ella y se quita del navegador.
- Si había una distinta en cada lado, la página pregunta con cuál quedarse y no pisa ninguna antes.
- Si la cuenta no contesta, lo que se acomode queda en el navegador.

"Start over" la borra de verdad. Cerrar la cuenta borra todas.

En el lector: tabla `fan_ribbons` (migración `0025`), `cintas.py` y las rutas `GET`, `POST` y `DELETE /jury-room/account/ribbons/{tema}`. La web pregunta primero si el lector las tiene (`ribbons` en `/jury-room/me`); con uno anterior, la cinta vive en el navegador y nada se rompe. Guardar una cinta no vacía el caché de lecturas, y tiene su propio cupo para no gastar el del foro.

**Para las misiones (Esculpir):** `cintas.complete_count(conn, member_id)`, o en SQL `SELECT count(*) FROM fan_ribbons WHERE member_id = … AND complete`. `complete` dice que la cinta traía a todos los que competían al guardarla.

## 5. Después de votar

Al confirmarse el voto, la hoja enseña la cinta **de la comunidad** (`components/CintaTrasVotar.tsx`), detenida de cerca en el candidato del voto. Cuando termina la fiesta empieza la cámara:

1. Se detiene en cada favorito del fan, del mejor colocado al último, hasta tres.
2. Se aleja hasta que cabe el ranking entero, con una marca (su avatar y el lugar) sobre cada favorito.
3. Debajo queda escrito, por ejemplo: "Tea is 2nd of 10, 1 vote from the top."

Dura menos de cinco segundos. Un toque la termina, y otro la repite. Con menos movimiento son dos imágenes fijas: la de cerca y la completa. Se aleja hasta el ranking votado, no hasta todo el sitio: eso depende de la posición general.

## 6. La cinta en el teatro de la portada

> **PROVISIONAL.** Juan la pidió el 23 de diciembre de 2026 para ver la idea: "por lo pronto construyelo para ver su paradigma y lo revisamos a posteriori".

Sus palabras: "en el espacio de esa imagen me imagino el ribbon interactivo, donde tomarian su lugar los competidores anteriores y donde se colocan en sus respectivos lugares de la cinta y hay la oportunidad de reordenar a gusto del usuario y calculando lo que implicaria moverlo en votos... aqui podemos colocar sugerencias u otros comentarios de utilidad".

**Los tres momentos** (`components/Teatro.tsx`). Juan, el mismo día: "la cinta integrada en la animacion de la marimba, la marimba mas pequeña y en una esquina", y luego: "propongo que el 2do sea el primero, el 1ro y 3ro se fucionen en uno solo con la info y la marimba y el ribbon [...] sea el momento final, quedando 3 momento principales".

| Momento | Qué se ve | Dura (completa) |
| --- | --- | --- |
| 1 · El duelo | Los dos rivales, sin votos ni corona hasta que chocan. Lo que dice quién va ganando (la frase y los datos debajo del escenario) todavía no se ve | 10 s |
| 2 · El marcador | Las barras de todos con los votos de hoy, del último al primero, y la marimba chica en su esquina. Salen la frase y los datos | 5 s |
| 3 · La cinta | La marimba sigue, los rivales vuelan a su lugar y cada pieza cae con una nota de la melodía (`lib/teatro/compas.ts`). Cierra con papel y cohetes, y ahí se queda | 12 s |

- La frase y los datos están en la página desde el principio para el lector de pantalla. También se ven de inmediato sin JavaScript, con las animaciones en pausa, con la fiesta en "Still" y al saltar la función.
- La fiesta "Light" lleva los mismos tres momentos, más corta y sin papel ni cohetes del motor.
- Con más de 24 candidatos la cinta se vuelve un mapa: [CINTA_DE_TODOS.md](CINTA_DE_TODOS.md), sección 3.
- Con muchos candidatos la entrada no se alarga: todos caen antes de que acabe la melodía.
- La fiesta 4 de `/parties` sigue con la marimba grande y su cartel.

**Qué se puede hacer** (`components/CintaDelTeatro.tsx`):

1. La cinta se usa desde que caen las piezas, aunque la marimba siga tocando.
2. Es la misma cinta de la página del ranking (`components/CintaRiel.tsx` es el riel que comparten): ratón, dedo, botones y teclado.
3. Al mover una pieza, y mientras va en la mano, la frase de abajo dice qué haría falta. Cada pieza que necesita votos lleva cuántos, por ejemplo "+5".
4. Debajo va lo que la persona puede hacer: su voto de hoy, a cuántos fans invitar, y los botones de votar, compartir e ir a la Sala del jurado.
5. "Back to the duel" regresa al escenario y "See the ribbon" vuelve a la cinta. Con las animaciones en pausa, con la fiesta en "Still" o en una semana tranquila no hay vuelo: se llega con ese botón.

**La cuenta** (`lib/cintaVotos.ts`, con pruebas):

- Con los mismos votos se comparte el lugar, así que pasar a alguien pide la diferencia **más uno**: con 4 de diferencia, 5.
- No hay votos en contra. Bajar a una pieza se cuenta como los votos que las otras necesitan para rebasarla.
- Es lo menos que pediría ese orden, contado de abajo hacia arriba.
- Si la persona ya votó por otro y puede mover su voto, moverlo cuenta doble contra ese otro: uno que llega y uno que se va.
- "Invita a 4 fans" supone un voto por fan.

**Lo que no hace:** no cuenta como voto, no se guarda (tampoco en la cinta propia) y no manda nada. No cambian el memo, el conteo ni el precio. Con la contienda de ejemplo dice que los votos son inventados.

**Abierto, para discutir con Juan.** Sus palabras: "a discusion mayor despues ya que generara sesgos y comportamientos que podriamos no desear". Nada de esto está decidido:

- Cómo se dice que bajar a alguien es que otros lo rebasen, y si conviene ofrecerlo.
- Los votos frente al precio: hoy la cinta solo habla de votos y no enseña ningún precio ni menciona los Empujones.
- Los sesgos: poner una meta de votos puede empujar a votar contra alguien, a pagar por un lugar o a sumarse al que va ganando.
- Si lo que se acomoda aquí debe pasar a la cinta propia.

Para quitarla sin tocar lo demás: en `Teatro.tsx`, que `vista` sea siempre "duelo".

**Compartir y conversar, juntos** (`components/CompartirYForo.tsx`). Juan, el mismo día: "acerca botones al foro y compartir en redes cercanos en esa interface". Van en el teatro, en su cinta y en la hoja del voto, antes y después de votar. Llevan al ranking de esa contienda. Si el ejemplo de la portada no tiene un ranking de verdad detrás, no salen.

## 7. Lo que falta

- Probarla en teléfonos de verdad: la vibración en Android, y arrastrar en Safari de iPhone.
- Sentir el jugo y la vibración en un teléfono: se revisó en capturas y con pruebas en Chromium, no con la mano.
- Los textos en japonés, coreano, portugués y alemán son borradores sin revisión nativa.
