# Comentarios en cada ranking

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Pedido del dueño del proyecto (15 de diciembre de 2026): una comunidad chica que pueda crecer, sin mensajes privados, moderada al principio por el equipo y, más adelante, por gente de la misma comunidad; comentarios en cada ranking, con la opción de repostear y de llevar capturas a las redes de forma fácil. El 16 de diciembre dijo que sí a construirlos en el siguiente PR.

## 1. Cómo funciona

- Cada ranking tiene, al final de su página, una sección **Comentarios**. Leer no pide wallet y se puede escribir antes de entrar; publicar pide entrar al foro con la wallet, igual que en el foro.
- Un comentario es un mensaje del foro. Cada ranking tiene un solo hilo de tipo `comments` que nace con el primer comentario. Por eso hereda todo lo del foro sin código nuevo de moderación: sesión con la wallet, reportes (tres reportes de wallets con antigüedad lo ocultan solos), ocultar sin borrar, cerrar, retirar lo propio, el registro de moderación y el botón **Traducir** (docs/TRADUCCION.md).
- Los hilos de comentarios viven en el ranking. Desde el 24 de diciembre también salen en la portada del Jury Room, una tarjeta por ranking que lleva a su comentario más nuevo (docs/FORO_Y_CICLO.md, sección 11). **No** salen en "Conversación sobre este ranking". El equipo los ve en la cola de moderación como cualquier reporte, y desde la sección hay un enlace "Moderar la sección completa" (solo para moderación) que abre el hilo en el foro para cerrarlo u ocultarlo entero.
- Cada comentario tiene su propia página, `/{idioma}/topic/{tema}/comment/{id}`, con el comentario, el ranking y un botón para ir a comentar y votar. Su vista previa al pegar el enlace en redes es una **captura de 1200 × 630** (`.../comment/{id}/image`) con el comentario, la wallet abreviada y el título del ranking. La misma imagen se puede descargar desde esa página para subirla como foto.
- Se puede **contestar a un comentario**, con las mismas ramas que un hilo del foro (docs/FORO_Y_CICLO.md, sección 8), reaccionar a él y decir a qué candidato se defiende (sección 10).
- A quien entró con su cuenta, el lector le dice en `defended` a quiénes de ese tema ya defendió, en un comentario o en un hilo. Solo lo recibe esa persona, y sirve para no volver a pedirle una razón que ya dio.
- Quien comenta puede decir que lo escribió con sus propias palabras o con ayuda de una IA. Es opcional y no cambia el conteo ([AGENTES.md](AGENTES.md), sección 4).
- El botón **Compartir** de cada comentario abre la misma hoja de redes que el resto del sitio (docs/COMPARTIR.md), con el enlace del comentario.
- Solo se comparte lo público: un comentario oculto o retirado, o de una sección oculta, no tiene página ni imagen (404). La página tampoco muestra un comentario si el número no corresponde al ranking de la dirección.

## 2. Valores elegidos por defecto (provisionales, todos se pueden cambiar)

| Qué | Valor | Dónde se cambia |
| --- | --- | --- |
| Largo de un comentario | 1 a 1000 caracteres | `COMMENT_MAX` en `forum.py` y `LIMITS.comment` en `lib/forum.ts` |
| Límite diario | Cuentan dentro de los 40 mensajes al día del foro; no gastan el límite de hilos nuevos | `ForumRules.posts_per_day` |
| Orden | Del más nuevo al más viejo, 20 por página, con "Ver comentarios anteriores". Cuentan los que abren rama; cada uno llega con todas sus respuestas | `TopicComments.tsx` (`POR_PAGINA`) |
| Comentario oculto | Se ve un aviso "oculto por moderación" en su lugar; moderación ve el texto | `_comment_out` en `forum.py` |
| Reportes de fans | Se reporta un comentario, no la sección entera | `report()` en `forum.py` (`bad_target`) |
| Ranking archivado | Se leen los comentarios, pero ya no se comenta | `comment()` en `forum.py` (`archived`) |
| Quién aparece | La wallet abreviada (`rAbCdE…wXyZ`), como en el foro | `abreviar()` en `lib/comentarios.ts` |
| Ranking que agrupa regiones | También tiene comentarios | `page.tsx` del ranking |

## 3. Dónde está cada cosa

- Lector: `forum.py` (sección "Comentarios en cada ranking": `comments`, `comment`, `shared_comment`), rutas `GET/POST /jury-room/topics/{tema}/comments` y `GET /jury-room/comments/{id}` en `api.py`, migración `0014_comentarios.sql`.
- Web: `components/TopicComments.tsx`, `lib/comentarios.ts`, `app/[lang]/topic/[topic]/comment/[id]/page.tsx` y su `image/route.tsx`; textos en la sección `comentarios` de cada diccionario.
- Pruebas: `indexer/tests/test_comentarios.py` y `frontend/lib/comentarios.test.ts`.

## 4. Lo que queda por decidir o verificar

- El largo, el orden y si los comentarios ocultos dejan su aviso: son elecciones provisionales.
- Moderación desde la comunidad: hoy solo el equipo (moderación y admin) oculta, cierra y revisa. Convocar moderadores de la comunidad es un paso posterior.
- No se ha visto en un celular de verdad ni con lector de pantalla. La imagen se probó en local con textos en español y japonés.
- Los fans no pueden editar un comentario, solo retirarlo (como en el foro).
