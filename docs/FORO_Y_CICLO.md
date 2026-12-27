# Foro y ciclo

> **Palabras:** las de [GLOSARIO.md](GLOSARIO.md). Lo que se propone es un **postulado** hasta que la curación lo aprueba; lo que se vota es un **tema**.

> **Nombre visible.** Desde el 21 de diciembre de 2026 el foro se llama **Jury Room** (Sala del jurado), por decisión de Juan: ahí el fan es el jurado que propone, discute y defiende a su favorito. Aquí se le sigue diciendo "foro", que es como se llama en parte del código. Desde el 24 de diciembre su dirección es `/jury-room`; `/forum` redirige. Ver la sección 9.

El foro propio de voteRanking y el ciclo de vida de cada tema, de la propuesta a la lista final con su huella en XRPL. Construido en diciembre de 2026, sin cuentas todavía: lo que depende de Xaman y de la Testnet está escrito pero **falta probarlo de verdad** (ver "Lo que falta verificar").

## 1. Lo que decidió Juan (13 de diciembre de 2026, "Construye con las cuatro")

1. **Dónde vive.** El foro está en el mismo servicio de Python (Render) y la misma base PostgreSQL. La web habla con él a través de un puente en `/api/forum/...`, así la sesión es una cookie del propio sitio (HttpOnly) y nunca queda en JavaScript.
2. **Inicio de sesión con wallet.** El servidor da un reto de un solo uso; la wallet lo firma sin enviarlo ni pagar; el servidor revisa la firma y abre una sesión de 30 días. No hay secretos de Xaman en el servidor. **Desde el 21 de diciembre de 2026, con Xaman basta la firma que conecta la wallet:** ver [CUENTA.md](CUENTA.md).
3. **Moderación.** Roles fan, moderación y admin. El admin se define por wallet (`VR_ADMIN_WALLETS`) y nombra a moderación. Se publica primero y se modera después: con 3 reportes (de wallets con algo de antigüedad, ver la sección 3) un mensaje se oculta hasta que alguien lo revise; nada se borra, solo se oculta, y todo queda en un registro público. Hay límite diario por wallet.
4. **Qué va a la cadena.** Solo la huella SHA-256 de la lista final de cada ronda, firmada por Juan desde Xaman con la cuenta del proyecto. El contenido del foro nunca va a la cadena. Es también la regla 2 de las [reglas de uso del ledger](DATOS_EN_RED.md#1-bis-las-tres-reglas-de-uso-del-ledger).

**Corrección importante:** se habló de publicar la huella con "un pago de 1 drop a sí misma", pero XRPL rechaza un pago a la misma cuenta. Se publica con un **AccountSet sin cambios** que lleva la huella en el memo. Solo cuesta la comisión de red (unos 0.00001 XRP en la Testnet) y no cambia nada de la cuenta; el lector rechaza un AccountSet que cambie algo.

## 2. Decisiones menores (provisionales, se ajustan con la experiencia)

- **Curación:** 7 días después de los 14 de propuesta.
- **Límites diarios por wallet:** 5 hilos, 40 mensajes, 5 propuestas, 20 reportes.
- **Lista fundadora:** necesita al menos 2 candidatos aprobados.
- **Rondas de miembros nuevos:** se abren solas al empezar cada temporada (desde la 2), cuando alguien visita el foro o el tema, no desde el lector de la cadena, para que la base pueda dormir.
- **Entrada de práctica:** solo con `VR_FORUM_PRACTICE=1`. Apagada por defecto y nunca en Render. Sin firma nadie tiene poderes de equipo: el admin no puede entrar así, quien entra así es fan en esa sesión, y al apagar la práctica esas sesiones dejan de valer.
- Solo se aceptan firmas con la **llave maestra** de la wallet (no llaves regulares todavía). Al entrar, el lector consulta la cuenta en XRPL: debe existir y no tener la llave maestra desactivada.
- **Retos de entrada:** uno vivo por wallet (pedir otro reemplaza al anterior) y un tope total, para que nadie llene la base pidiendo retos.

## 3. Moderación más firme (15 de diciembre de 2026)

Decisiones del dueño para que la moderación no dependa de cuentas recién creadas ni de un moderador que se sale de su papel:

1. **Solo cuentan los reportes con antigüedad.** Un reporte suma al umbral de 3 para ocultar solo si, al momento de reportar, quien reporta cumple una de dos: su miembro del foro existe desde hace **al menos 7 días**, o ya tiene **al menos un voto contado** por el lector (un voto aceptado de esa misma wallet en esa misma cadena). Los reportes de wallets nuevas **se guardan igual**: la moderación los ve en la cola (con cuántos no suman), pero no ocultan nada por sí solos. La regla es **provisional** y vive en las constantes `REPORTER_MIN_AGE_DAYS` y `REPORTER_MIN_COUNTED_VOTES` de `forum.py` (y en `ForumRules`). El ocultado automático queda en el registro con cuántos reportes hubo y cuántos contaron.
2. **Pausas.** Un moderador puede pausar fans. **Solo el admin** pausa o quita la pausa a un moderador; al admin no lo pausa nadie. Si alguien de moderación lo intenta, el servidor responde `admin_only` (o `is_admin` si se trata del admin).
3. **Un moderador en pausa no modera.** Mientras dura su pausa, en su sesión cuenta como fan: no ve la cola ni lo oculto, no oculta, no cura propuestas y no pausa a nadie (el servidor responde `muted`). En la lista del equipo sigue apareciendo como moderador, con su pausa. Al terminar la pausa recupera sus poderes.
4. **Postulados ocultos.** Si se oculta el hilo de una propuesta (a mano o por reportes), su nombre deja de mostrarse al público: en la lista de propuestas del tema aparece oculto, sin nombre corto, sin motivo y sin enlace a su hilo; en el registro público de moderación, sus entradas siguen ahí pero sin el nombre ni el motivo (que suele nombrarla). El admin y los moderadores lo siguen viendo todo. Si se restaura el hilo, el nombre vuelve a verse. No cambia el esquema: se calcula a partir de si el hilo está oculto.

Cada una de estas acciones (pausas, ocultados, decisiones) sigue quedando en el registro de moderación, que es de solo agregar.

## 4. El ciclo de un tema

1. El admin crea el tema desde Moderación, dentro de una categoría (si es nueva, dice también su galaxia). Se abre la **ronda 1 (fundadora)**: 14 días para proponer y 7 para curar.
2. Cualquier fan con sesión **propone** candidatos (se abre un hilo para cada uno) y **apoya** los que le gustan. Proponer y apoyar es gratis y no toca la cadena.
3. Moderación **cura**: aprueba (con el nombre corto que usarán los votos), junta duplicados o rechaza, siempre con un motivo público.
4. Terminada la curación, el admin **cierra la lista**. Los aprobados se vuelven candidatos y la primera temporada empieza; el servidor guarda el texto de la lista y su huella.
5. El admin **publica la huella** desde Xaman. El servidor revisa la transacción en la Testnet y la marca como verificada. Cualquiera puede rehacer la huella con el texto de la lista.
6. Al empezar cada temporada siguiente se abre una **ronda de miembros nuevos**. Quienes entran empiezan desde abajo de la tabla.

## 5. Dónde está cada cosa

- Lector: `indexer/voteranking_indexer/forum.py` (foro y ciclo), `auth.py` (reto y firma), `ciclo.py` (plazos, huella, revisión de la transacción), migración `0005_foro_y_ciclo.sql`.
- API: rutas `/jury-room/...` en `api.py` (entrar, hilos, mensajes, reportes, moderación, equipo, ciclo, propuestas, cierre y huella).
- Web: `/jury-room`, `/jury-room/thread/[id]`, `/jury-room/moderation`, la sección "ciclo" en cada tema y el puente `app/api/forum/[...path]/route.ts`.
- Comentarios en cada tema: viven en el foro como un hilo de tipo `comments` por tema (docs/COMENTARIOS.md).
- Pruebas: `indexer/tests/test_foro.py`, `test_auth.py`, `test_ciclo.py` y `frontend/lib/forum.test.ts`. El recorrido completo de un tema (proponer, curar, cerrar, votar, huella, ronda nueva) está en `test_foro.py`.

## 6. Variables nuevas

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `VR_ADMIN_WALLETS` | Render (lector) | Direcciones del admin, separadas por comas |
| `VR_FORUM_PRACTICE` | Solo local | `1` permite entrar sin firmar, para probar |
| `INDEXER_URL` | Vercel (web, opcional) | Dirección del lector para el puente; si falta usa `NEXT_PUBLIC_INDEXER_URL` |

## 7. Lo que falta verificar

- Que Xaman con `submit: false` devuelva la transacción firmada (`hex`) para el inicio de sesión.
- La publicación real de la huella desde Xaman y su revisión en la Testnet.
- El aspecto en pantalla de las páginas del foro y de la cinta del ciclo.
- Wallets que firman con llave regular: hoy no pueden entrar.

## 8. Conversaciones fáciles de seguir (21 de diciembre de 2026)

Punto 47 de la revisión de la alpha.

**La portada del foro.** Cada hilo es una tarjeta con el color de su galaxia y el dibujo de quien va arriba hoy en su tema. Se ve cómo empieza, cuántas personas conversan, cuántos mensajes hubo en el último día y cuántos son nuevos para quien mira. Se filtra por tipo y por tema, y se ordena por actividad, por fecha o por número de mensajes.

**Un hilo.** Un mensaje y todo lo que se le contestó forman una **rama**, con un solo nivel de sangría: con más, en un celular no queda ancho para leer. Cuando alguien contesta a otra respuesta, se dice en palabras ("contesta a rAbC…wXyZ") con un enlace. Una rama larga enseña tres respuestas y un botón para las demás. Las ramas se pliegan una por una o todas, se ordenan de tres maneras, y un botón lleva de un mensaje nuevo al siguiente. Cada mensaje tiene su dirección (`#m123`).

**Qué cambia en la base.** La migración `0020_respuestas.sql` agrega dos columnas a `forum_posts`: `reply_to` (a cuál contesta) y `branch_id` (cuál abrió la rama). Solo agrega; los mensajes de antes quedan sin respuesta asignada. Para quitarla, las instrucciones están dentro del archivo. Contestar al mensaje que abre el hilo es contestar al hilo.

**Lo nuevo desde la última visita** se guarda solo en el navegador (`vr-foro-visto`, hasta 200 hilos). Ningún servidor sabe qué leyó cada quien.

**No cambió:** leer sin wallet, los límites diarios, los reportes, la moderación, la escalera de alcance y la traducción. No se puede contestar a un mensaje oculto, retirado o en espera.

**Con un lector anterior** la web sigue funcionando: sin `reply_to` no se ofrece contestar a un mensaje, y el orden y el filtro los hace el navegador.

**Reacciones y favorito:** Juan los aprobó el mismo día; ver la sección 10.

Piezas: `lib/conversacion.ts` (ramas, orden, lo nuevo), `components/Conversacion.tsx`, `components/ThreadCard.tsx`, `ForumHome.tsx`, `ForumThread.tsx`. Pruebas: `lib/conversacion.test.ts`, `navegador/foro.test.ts` e `indexer/tests/test_conversacion.py`.

## 9. El nombre: Jury Room

| Inglés | Español | Japonés | Coreano | Portugués | Alemán |
| --- | --- | --- | --- | --- | --- |
| Jury Room | Sala del jurado | 審査員ルーム | 심사위원실 | Sala do júri | Jury-Raum |

- Las traducciones son **borradores**: falta el oído de alguien nativo.
- **Textos legales: borrador pendiente.** Los términos, la privacidad y la política de contenido (`frontend/lib/legales/` y `docs/legal/`) todavía dicen "foro". No se cambiaron aquí; quien los revise debe decidir si dicen "Jury Room (el foro)" y dónde.
- Los avisos que el lector manda en inglés como respaldo siguen diciendo "forum"; la web enseña los suyos.

## 10. Reacciones y el favorito que defiende cada mensaje (21 de diciembre de 2026)

Juan lo aprobó con estas palabras: "Reacciones y su favorito".

**Reacciones.** Cuatro propias: aplauso, buen punto, me convenciste y qué divertido. **Ninguna es negativa**; para lo que no va están los reportes. Cada persona pone una de cada tipo por mensaje y la puede quitar. Se ve cuántas hay, nunca de quién son. No se reacciona a lo propio ni a algo oculto, retirado, en espera o cerrado.

**Lo más apoyado.** La lista de hilos y cada conversación se pueden ordenar así. El apoyo cuenta personas, no toques: quien pone tres reacciones suma una. En una rama manda su mensaje más apoyado, así una buena respuesta también la sube. Los comentarios de un tema siguen del más nuevo al más viejo.

**El favorito.** Al escribir en un hilo o en los comentarios de un tema se puede elegir a quién se defiende. El mensaje lleva su dibujo y su color, que marcan al favorito y no a la persona. Arriba del hilo se ve a quién se defiende y cuántas personas lo hacen; cada una cuenta con lo último que eligió.

**Cruce con el voto oculto.** El favorito empieza siempre vacío, se puede dejar así y **nunca se llena con los votos de nadie**, ni como sugerencia. El campo lo dice.

**Contra el abuso (provisional).**

| Qué | Valor | Dónde se cambia |
| --- | --- | --- |
| Cambios de reacción al día por wallet (poner y quitar cuentan) | 300 | `ForumRules.reactions_per_day` |
| Wallets fondeadas por la misma cuenta | Cuentan como una sola | `_SAME_PERSON` en `forum.py` |
| Wallets expulsadas | Sus reacciones no cuentan | `BANNED_SQL` |
| Quien está en pausa o fuera | No reacciona | `_writer` |

**Qué cambia en la base.** La migración `0022_reacciones_y_favorito.sql` solo agrega: la columna `forum_posts.backs_id` y las tablas `forum_reactions` y `forum_reaction_quota`. Trae adentro cómo quitarla. Retirar un mensaje borra sus reacciones y su favorito.

**Privacidad.** El aviso ya nombra las reacciones y el favorito (apartados 2, 3 y 9 de [legal/privacidad.md](legal/privacidad.md)). Lo revisa el abogado.

Piezas: `lib/reacciones.ts`, `components/Reacciones.tsx`, `components/Favorito.tsx`. Pruebas: `indexer/tests/test_reacciones.py`, `lib/reacciones.test.ts` y `navegador/foro.test.ts`.

**Cómo se escribió.** Desde el 27 de diciembre de 2026, quien escribe puede decir que lo hizo con sus propias palabras o con ayuda de una IA. Es opcional y no cambia nada del conteo. Ese día se sumó también el motivo de reporte "Intenta darle órdenes a un asistente de IA" y la limpieza del texto invisible. Todo está en [AGENTES.md](AGENTES.md).

## 11. Antes de invitar fans (24 de diciembre de 2026)

Juan, después de ver el estudio de foros: "imitemos esas funciones exitosas de foros exitosos". Esto es lo primero de la lista: que quien llega encuentre conversación y que nadie se quede sin respuesta.

**Esperan una primera respuesta.** Un botón en la portada del Jury Room deja solo los hilos en los que nadie más ha escrito. Las tarjetas lo dicen con "Sé quien conteste primero". Cuenta la respuesta de otra persona que se pueda leer: contestarse a uno mismo no cuenta, ni un mensaje oculto, retirado, plegado o en espera. En los comentarios de un tema lo que espera es cada comentario, no el tema: la tarjeta lo dice junto al comentario que enseña, y con el filtro puesto enseña el más viejo de los que esperan.

**Una sola plaza.** Los comentarios de cada tema también salen en la portada, con **una tarjeta por tema** que enseña el comentario más nuevo y lleva directo a él (`#comment-41`). Si ese comentario ya no está en la primera página, se pide aparte (`include`). No salen los de un tema archivado ni las secciones sin nada que leer. Los comentarios siguen viviendo en el tema.

**Escribe primero, firma después.** Los campos se ven sin haber entrado. Lo escrito se guarda en el navegador (`vr-borradores`), y al entrar con la wallet sigue ahí. **Nada se publica solo**: entrar no manda el texto, hay que pulsar otra vez el botón. Si el favorito elegido ya no compite, el borrador lo suelta. **Al cerrar sesión o borrar la cuenta se borra todo**, también en las otras pestañas, para que no lo vea quien use después ese teléfono. Decir "Ahora no" a la pregunta de la edad no lo borra: esa persona no terminó de entrar.

**Las reglas a la vista.** Tres frases arriba de la portada y junto a cada campo: defiende a tu favorito, discute ideas y no personas, recibe bien a quien llega. **El texto es provisional**: falta que Juan lo confirme.

**Compartir una conversación.** Cada hilo tiene su título, su primera frase y una imagen de 1200 × 630 con el dibujo en medallón, como todas las tarjetas (`/{idioma}/jury-room/thread/{id}/image`). Un hilo oculto, retirado, plegado o en espera no tiene ni una ni otra. Las páginas de hilos llevan `noindex`: abrir las conversaciones a los buscadores es una decisión de arquitectura de Juan que sigue pendiente.

| Qué (provisional) | Valor | Dónde se cambia |
| --- | --- | --- |
| Cuánto se guarda un borrador | 7 días, hasta 12 | `lib/borradores.ts` |
| Tarjetas por tema en la portada | Una | `threads()` en `forum.py` |
| Las tres reglas | Ver arriba | `foro.reglas` en cada diccionario |

**Qué cambia en la base.** Nada: no hay migración.

**Con un lector anterior** la portada sigue como estaba: sin `waiting` no se ofrece el botón y los comentarios no salen.

**Para el abogado.** El borrador se queda en el navegador de cada quien y ningún servidor lo recibe hasta que se publica. El aviso de privacidad ya lo dice (sección 6, "Lo que se queda en tu navegador"); falta su visto bueno.

Piezas: `lib/borradores.ts`, `components/Borrador.tsx`, `ForumHome.tsx`, `ThreadCard.tsx`, `TopicComments.tsx`, `app/[lang]/jury-room/thread/[id]/` y, en el lector, `threads`, `shared_thread` y `comments` de `forum.py`. Pruebas: `lib/borradores.test.ts`, `navegador/foro.test.ts` e `indexer/tests/test_portada_del_foro.py`. Las traducciones al japonés, coreano, portugués y alemán son borradores.

## 12. El duelo de la semana y "te contestaron" (24 de diciembre de 2026)

La segunda parte de lo que Juan pidió imitar de los mejores foros: una cita que vuelve cada semana y una razón para regresar.

**El duelo.** Dos candidatos de un mismo tema, siete días y una conversación fijada arriba del Jury Room, con los dos frente a frente, quién va arriba y cuánta gente conversa. Al cerrar dice qué pasó y se queda en chico una semana más. Uno a la vez.

- **No es otra votación.** Cuenta los votos que cada uno recibe en su tema durante la semana y siguen ahí al cerrar. Escribir no da votos, y la tarjeta lo dice.
- **Solo totales.** Nunca dice quién votó ni por quién: hay quien lo ocultó.
- **Lo prepara el admin** en la página de moderación: tema, los dos candidatos, título, mensaje y día. Sin día, abre el lunes que viene a las 00:00 UTC. Preparar y cancelar quedan en el registro público.
- **La conversación nace con la primera visita** de la semana, a nombre de quien preparó el duelo. Si el tema se archivó o uno de los dos se retiró antes, no abre, y la página de moderación lo avisa.
- **Al cancelarlo**, la conversación que ya había se queda como una más. Si moderación oculta el hilo, el duelo también se quita.
- **La cuenta final se guarda una hora después del cierre**, para que alcancen a llegar los votos de última hora, y sobrevive a un reinicio de la Testnet.

**"Te contestaron".** En la mitad del Jury Room de la barra de abajo ([ACCESO_RAPIDO.md](ACCESO_RAPIDO.md)), solo para quien entró y solo dentro del sitio: sin correo ni avisos del sistema, que son una decisión de arquitectura de Juan. Avisa cuando otra persona contesta un mensaje suyo o escribe en el hilo que abrió, y lleva directo a la respuesta, o deja contestarla ahí mismo. Lo que ya no se puede leer no avisa. El lector solo dice qué le contestaron; **qué ya vio se queda en su navegador** (`vr-respuestas`), así que en otro equipo puede volver a salir.

| Qué (provisional) | Valor | Dónde se cambia |
| --- | --- | --- |
| Cuánto dura un duelo | 7 días | `DAYS` en `duels.py` |
| Cuándo abre si no se dice | El lunes que viene, 00:00 UTC | `next_monday` en `duels.py` |
| Cuánto se enseña el resultado | 7 días | `SHOW_RESULT` en `duels.py` |
| De cuántos días atrás avisa | 14, hasta 20 respuestas | `ForumRules.answers_days` y `answers_shown` |
| Cada cuánto se vuelve a preguntar | 5 minutos como mínimo | `PAUSA_ENTRE_PREGUNTAS` en `lib/respuestas.ts` |

**Qué cambia en la base.** La migración `0033_duelo_de_la_semana.sql` solo agrega: la tabla `weekly_duels` y un índice en `forum_posts`. Trae adentro cómo quitarla.

**Con un lector anterior** no hay duelo ni aviso, y todo lo demás sigue igual.

Piezas: `duels.py` y `answers_to` en el lector; `components/Duelo.tsx`, `PrepararDuelo.tsx`, `TeContestaron.tsx` y `lib/respuestas.ts` en la web. Pruebas: `indexer/tests/test_duelo_y_respuestas.py`, `lib/respuestas.test.ts` y `navegador/foro.test.ts`. Las traducciones al japonés, coreano, portugués y alemán son borradores.

## 13. La mejor defensa junto a cada candidato (24 de diciembre de 2026)

En la página de un tema, junto a cada candidato, va el mensaje que más gente apoyó entre los que lo defienden, con quién lo escribió y cuántas personas lo apoyan. Lleva directo a él. Donde hay una, toma el lugar de las voces (docs/MOMENTO_DEL_FAN.md); donde no, siguen las voces.

- **Hacen falta tres personas distintas.** Varias wallets de una misma cuenta son una sola, quien lo escribió no cuenta ni con otra wallet, y una wallet expulsada tampoco. Varias reacciones de la misma persona suman una.
- **Sale de los comentarios y de los hilos de ese tema**, y solo si quien escribe eligió a quién defiende. Nunca sale de sus votos.
- **Solo lo que cualquiera puede leer:** ni oculto, ni plegado, ni en espera, ni retirado. Un candidato retirado o un tema archivado no llevan ninguna.
- Dice cuántas personas la apoyan, nunca quiénes. Con el mismo apoyo se queda la más vieja.

| Qué (provisional) | Valor | Dónde se cambia |
| --- | --- | --- |
| Personas que hacen falta | 3 | `ForumRules.defense_people` |

No cambia la base. Con un lector anterior siguen las voces. Piezas: `best_defenses` en `forum.py`, `MejorDefensa` en `components/Voces.tsx`. Pruebas: `indexer/tests/test_mejor_defensa.py` y `navegador/momento.test.ts`.
