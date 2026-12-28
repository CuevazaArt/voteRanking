# El acceso rápido: votar y conversar desde cualquier página

Una barra fija al pie, de un solo renglón, con las dos acciones que más se repiten y la página de cada quien. Sale en todas las páginas.

Pedido de Juan (24 de diciembre de 2026): "considero que misiones deberia estar dentro de mis votos; ... casi desde cualquier lugar deberia enlazar al voto que es la accion mas frecuente seguido de onteractuar en el juryroom, diseña de forma tal que estas dos acciones esten siempre al alzance desde virtualmente cualquier parte de la app ... (deberia precargar para votar el ultimo elemento votable con el que el usuario interactuo y dar de forma perseptiva info de si ya voto o no ... y el comentario del juryroom mas relevante ... si es el del usuario mejor)". Y sobre lo que sigue al voto: "que se retroalimente al usuario acia el siguiente boton u accion opcional a continuacion, a manera de guia como algun destello discreto, puede estar acompañado de un sonidito bonito ... queremos que el user vote una y otra vez, y entre cada voto comente y comparta idealmente".

## Sus nueve decisiones

| Pregunta | Lo que eligió |
| --- | --- |
| Forma | Barra compacta de un renglón |
| Su página en la barra | Con su avatar, que abre Mis votos (hoy Trove) |
| Misiones dentro de Mis votos | Pestañas: Votos, Misiones y Trofeos |
| Dónde se recuerda lo último que tocó (arquitectura) | Solo en el navegador |
| Qué cuenta como tocar | Todo: abrir un tema, tocar a un candidato, votar o comentar. Gana lo más reciente |
| Qué comentario sale | Te contestaron, el tuyo, la mejor defensa, lo último |
| Sin wallet | La misma barra, sin decir si ya votó |
| La dirección de Misiones | Lleva a su pestaña, para siempre |
| La guía después de votar | Comentar, compartir, siguiente tema |

La cabecera del celular no cambió con la barra ni con Trove (15 de diciembre de 2026: "Déjala así"). Desde el 28 de diciembre es un renglón con un menú ([PUERTAS.md](PUERTAS.md)).

## La mitad del voto

Lleva cargado el par tema y candidato. Al tocarla se abre **la misma hoja del voto** que en la página del tema (`VoteSheet`), con ese candidato puesto y un botón para elegir a otro. No hay una segunda manera de votar: las reglas, la firma y la espera son las de siempre.

| Estado | Cuándo | Cómo se ve |
| --- | --- | --- |
| `nuevo` | Todavía no toca nada | Un más, "Elige un tema" |
| `neutro` | Sin wallet, o mientras se averigua | Una papeleta, "Votar por X" |
| `libre` | Aún no vota ahí | Dorada, con un pulso. Es el llamado principal |
| `aqui` | Su voto está ahí | Sello verde con palomita |
| `otro` | Su voto está con otro candidato de ese tema | Flechas turquesa y con quién está |
| `camino`, `contado`, `problema` | Un voto firmado, con la hoja cerrada | Lo que antes decía la tira ([FASES_DEL_VOTO.md](FASES_DEL_VOTO.md)). Al tocarla abre el recorrido completo |

Cada estado cambia de dibujo, de color y de palabras: ninguno depende solo del color.

Si el tema ya no se vota, la hoja lo dice, la barra lo suelta y ofrece otro.

Si firma lejos de la página del tema, Xaman lo regresa a donde estaba y la barra abre ahí la hoja para retomar ese voto. Como en el tema, si el lector ya lo cuenta sale confirmado aunque Xaman no conteste ([FIRMA_EN_XAMAN.md](FIRMA_EN_XAMAN.md)). La cuenta de cada tema se guarda quince segundos, y se tira en cuanto vota ahí.

## La mitad del Jury Room

La cara de quien habla, de qué se trata y el arranque del mensaje. Al tocarla se abre una hoja con ese mensaje y el campo para contestar o para escribir el propio, sin salir de la página. Son los mismos formularios y el mismo borrador de la página del tema.

"Te contestaron" ([FORO_Y_CICLO.md](FORO_Y_CICLO.md), sección 12) vive aquí, con un punto que dice cuántas respuestas faltan por ver.

## Lo último que tocaste

`vr-ultimo`, en el almacenamiento del navegador: el tema, el candidato, sus nombres y cuándo. Lo anotan la página de un tema, sus cintas, la gran cinta, la del teatro, La Galaxia, la página "Voté por X" y la propia barra; también votar y comentar.

- **Ningún servidor sabe qué miró nadie.** El lector solo recibe las mismas preguntas que al abrir la página de un tema: sus comentarios, su mejor defensa y, con sesión, cómo está su voto.
- **No guarda si ya votó.** Eso lo dice el lector solo a su dueño ([VOTO_OCULTO.md](VOTO_OCULTO.md)).
- **Se borra al salir de la cuenta**, como el texto sin publicar, y se olvida solo a los noventa días.
- No lo sigue a otro dispositivo.

## La guía de después de votar

Al confirmarse el voto, y cuando acaba la fiesta, un destello señala **un solo paso a la vez**: decir por qué votó, compartir y el siguiente tema donde aún no vota. Sale en la hoja del voto ("Lo que sigue") y, al cerrarla, en la barra.

- **Todo es opcional.** Cada paso se puede saltar o hacer en otro orden.
- A quien ya dijo por qué ese es su favorito no se le vuelve a preguntar: la guía empieza en compartir.
- Señalar es un brillo que cruza tres veces y una chispa que se queda. Con las animaciones en pausa queda solo la chispa.
- Cada paso suena con dos teclas de marimba, un poco más arriba cada vez (`guideNotes` en `lib/sound.ts`). Sigue a los interruptores de sonido que ya había. No vibra: el voto ya lo hizo.
- El voto sin costo es uno por tema, así que votar otra vez es en otro tema: primero los cercanos y luego el que más se mueve.
- Se termina al ir al siguiente tema, al irse a otro o al salir de la cuenta. Vive en la memoria de la página: no se guarda.

## Trove, la página de cada quien

Nació como "Mis votos". Juan le puso nombre el 24 de diciembre de 2026, tras ver varias opciones: "usa de momento Trove es original y poco usado, en segundo lugar si Loot, pero me gusta mas Trove... ojala ascienda bien en otros idiomas, dejalo Trove". Es un nombre propio y va igual en los seis idiomas ([GLOSARIO.md](GLOSARIO.md)). Lo que guarda, en sus palabras: "sus logros trofeos e historial de votos y acceso a sus comentarios y respuestas en el foro JuryRoom".

**Su signo es un cofre** (`components/Cofre.tsx`), con el mismo trazo que los dibujos de la barra. La tapa se levanta al pasar por su botón y se queda abierta dentro de Trove. Se llega desde:

- la barra, en el celular y en la computadora: el avatar con el cofre chico y el nombre debajo;
- la cabecera, solo desde 900 px de ancho, donde cabe sin sumarle un renglón en ningún idioma: un botón con el cofre y el nombre ("la seccion mi voto deberia estar en el encabezado de la app");
- la hoja de la cuenta, el pie, la mesa del tema, la hoja del voto y la página de ayuda.

Arriba de la página van el avatar, el nombre y el apodo. Debajo, cuatro pestañas con su propia dirección, de dos en dos en un celular:

| Pestaña | Dirección | Qué hay |
| --- | --- | --- |
| Votos | `/trove` | Dónde están sus votos, cuánto le falta y un botón para votar en el siguiente ([PERMANENCIA.md](PERMANENCIA.md)) |
| Misiones | `/trove/missions` | La estantería, los caminos y las reglas ([MISIONES.md](MISIONES.md)) |
| Trofeos | `/trove/trophies` | Los sellos de temporada, los de sus temas y su lugar en el Ranking de fans |
| Comentarios | `/trove/comments` | Lo que le contestaron y lo que dijo en la Sala del jurado, con el enlace a su lugar en cada conversación |

`/my-votes`, sus pestañas, `/mis-votos` y `/missions` redirigen para siempre a la suya (`next.config.mjs`).

### La pestaña de comentarios

- **Lo que le contestaron** es lo mismo que enseña la barra ([FORO_Y_CICLO.md](FORO_Y_CICLO.md), sección 12): lo de los últimos días, visto o no. Lo que falta por ver va marcado, y darlo por visto en un lado lo quita del otro.
- **Lo que dijo** se junta en el navegador (`lib/misComentarios.ts`), porque el lector no entrega una lista de lo que escribió una persona: dice qué conversaciones hay y, en cada una, cuáles mensajes son de quien pregunta. Al abrir la pestaña se piden la lista y seis conversaciones, primero las que empezó y luego las más activas. Si no aparece nada suyo se leen otras seis; después, un botón sigue con las demás. Las otras páginas no piden nada de esto.
- Los comentarios de un tema archivado no salen: el lector no los pone en la lista.
- Es de su dueño: sin entrar, la página solo invita a entrar.

**Propuesta sin construir:** una ruta del lector que entregue lo que escribió quien pregunta, de una vez. Con ella la pestaña haría una sola petición y el botón de seguir buscando sobraría.

## Accesibilidad

- Es un `nav` con nombre. Los botones miden 44 px o más y el foco se ve por dentro.
- Lo que cambia solo (en qué va el voto, que se publicó, cuál es el paso que sigue) se dice en una región viva. Con una hoja abierta, lo dice la hoja.
- Al cerrar una hoja el foco vuelve a la barra.
- La página deja su alto libre (`--barra`), también al llegar con el teclado, para que nunca tape lo que tiene el foco.
- En el celular se quita mientras se escribe: con el teclado abierto estorbaría.

## Dónde está

- `frontend/lib/ultimo.ts`, `barra.ts`, `guiaDelVoto.ts`, `mesa.ts`: las reglas, sin React y con pruebas. `hojaDeLaBarra.ts` dice qué hoja está abierta.
- `frontend/components/BarraRapida.tsx` y las hojas que abre: `VotoRapido.tsx`, `HojaDelJurado.tsx`, `HojaDelRecorrido.tsx`, `PasoCompartir.tsx`. No viajan con la página: llegan al acercarse a la barra.
- `frontend/components/LoQueSigue.tsx`: los tres pasos en la hoja del voto. `useVotar.ts`: lo que la página del tema y la barra comparten para votar.
- Trove: `frontend/components/MiPagina.tsx`, `EnlaceATrove.tsx`, `Cofre.tsx`, `MisComentarios.tsx`, `Trofeos.tsx`; `frontend/lib/misComentarios.ts`; `frontend/app/barra.css`.
- Pruebas: `lib/barraRapida.test.ts` recorre la barra entera en una página simulada; `navegador/barra.test.ts`, en Chromium, con accesibilidad y capturas; `navegador/trove.test.ts` y `lib/misComentarios.test.ts`, Trove; `navegador-cuenta/atasco.test.ts`, con un voto firmado.

## Provisional: propuestas que Juan vio en la muestra y no decidió una por una

Que se borre al salir de la cuenta, los noventa días, las tres pasadas del destello, que la hoja de la barra sea la del voto, y que la barra se quite al escribir. Tampoco se ha visto en un teléfono de verdad ni se ha oído el sonido.
