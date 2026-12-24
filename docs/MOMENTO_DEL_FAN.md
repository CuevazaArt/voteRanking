# El momento del fan: después de votar

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Sale de los puntos 41 y 20 de la revisión de la alpha (21 de diciembre de 2026). Palabras de Juan:

> "en la conclusion de la votacion en el escenario y o piñata debe salir la reprecentacion del usuario su avatar para que se integre a la fiesta, luego lo que gano si es que gano; luego precentar el rankingribbon"

Y del punto 20: el comentario y el avatar del votante cerca de su elección, en la gráfica, el teatro y el Ribbon.

Se puede ver sin votar en la página de prueba **`/parties`**, sección "After the vote", con datos inventados.

## Qué está decidido y qué no

| Punto | Estado |
| --- | --- |
| El avatar entra a la fiesta y luego sale lo que ganó; después, el Ribbon | Pedido por Juan |
| El voto oculto ("Hidden on voteRanking") se respeta | Decidido por Juan |
| El orden exacto y los tiempos | **Por confirmar con Juan** |
| La versión breve desde el quinto voto del día | **Por confirmar con Juan** (venía en la propuesta) |
| Que la frase al favorito sea un comentario público del ranking | **Por confirmar con Juan** |
| Quiénes aparecen junto a un candidato: uno mismo, y quienes hablaron por él en los comentarios | **Por confirmar con Juan** |

## La secuencia

Todo pasa dentro de la hoja del voto, con la fiesta por encima.

1. **La fiesta** empieza al confirmarse el voto, como antes.
2. **Entra el avatar** (a los 1.6 segundos): salta al escenario, bajo el reflector, y abraza a su favorito. Debajo se lee "Violet Axolotl joins the party for Merlin."
3. **Lo que ganó** (cuando va el 62% de la fiesta): las piezas de misión que subieron de etapa con ese voto, cada una cambiando del dibujo de antes al nuevo. No dice a qué etapa llegó ni cuánto falta para la siguiente: la evolución es secreta ([MISIONES.md](MISIONES.md), "El secreto"), y el dibujo nuevo es la sorpresa. Si es su primer voto en ese ranking, también el sello nuevo. Si una pieza se terminó, la fiesta sube de nivel en lugar de empezar otra encima.
4. **Una frase para su favorito** (opcional): un campo corto, "Say something to Merlin".
5. **Tu cinta (Your Ribbon)**, cuando la fiesta termina ([CINTA.md](CINTA.md), sección 5).

Reglas:

- **Nunca dice "no ganaste".** Si ninguna pieza subió, enseña la que quedó más cerca de cambiar, con una pista sin números ("It's about to change!").
- **Versión breve**: desde el quinto voto del día en ese navegador, la fiesta dura cuatro segundos, con la mitad del papel, y el avatar y el premio llegan enseguida.
- **Con las animaciones en pausa** sale todo de una vez, sin moverse: es información, no adorno. Un toque o Escape cortan la fiesta y el premio aparece al momento.
- **En modo práctica** el avatar entra igual, y en lugar del premio se lee que los votos de práctica no hacen crecer piezas.
- **Sin cuenta abierta** no hay estantería que leer: se invita a verla.
- Cuando una pieza crece y el sonido del sitio está encendido, suena su tonada ([MISIONES.md](MISIONES.md), "El arte").

## Cómo se sabe qué ganó

La hoja lee la estantería del fan al abrirse y otra vez al confirmarse el voto (`GET /jury-room/account/missions`, con su sesión), y las compara (`frontend/lib/misiones/premio.ts`). No hay nada nuevo en el lector ni en la base. Si la primera lectura falló, cuenta como ganada ahora una etapa cuya fecha es de hace minutos.

Lo que el fan ya vio aquí no se le vuelve a anunciar como nuevo al abrir su estantería.

**La vista previa de Vercel usa el lector publicado**, que todavía no tiene las misiones: ahí el avatar entra, pero el premio no sale hasta publicar a `main`. Por eso existe la muestra de `/parties`.

## El avatar y las voces junto al favorito (punto 20)

| Dónde | Qué sale | Quién lo ve |
| --- | --- | --- |
| La tabla donde se vota | Su avatar, pegado a la imagen del candidato por el que votó | Solo quien votó |
| La tabla donde se vota | Las caras de hasta tres personas que hablaron por ese candidato en los comentarios, un "+2" si son más, y la última frase. Lleva al comentario | Todos |
| El escenario de la hoja del voto | Su avatar abrazando al favorito y, si la escribió, su frase en un globo | Solo quien votó |
| El teatro de la portada | "You're with Merlin", con su avatar, si votó por uno de los dos que disputan | Solo quien votó |
| El Ribbon | Su avatar sobre sus candidatos (ya estaba, [CINTA.md](CINTA.md)) | Solo quien votó |

### El voto oculto no se rompe

Nadie aparece junto a un candidato por haber votado por él. Las **voces** salen de los comentarios del ranking que eligen defender a alguien ([FORO_Y_CICLO.md](FORO_Y_CICLO.md), sección 10): quien escribe decide publicarlo, con su apodo. El propio avatar se pinta con el estado que el lector le da solo a su dueño.

**La frase es pública.** Es un comentario del ranking con el favorito marcado. El campo lo dice antes de mandar ("It shows in this ranking's comments, with your nickname"), y a quien tiene los votos ocultos le avisa además que ese comentario sí se ve. Pasa por las mismas reglas que cualquier comentario: reportes, moderación y el botón Traducir. Mide hasta 140 caracteres.

Se leen los 20 comentarios más recientes: las voces son las de ahora, no un conteo histórico.

## Lo que no hace

- **No hay avatares de otros votantes junto a los candidatos** fuera de quienes comentaron. Mostrar a "tres fans recientes" que solo votaron pediría un permiso nuevo ("mostrarme") y una lectura nueva del lector: es del bloque 2 y decisión de Juan.
- **La gráfica de barras de ECharts** de más abajo no lleva avatares; los lleva la tabla donde se vota, que es la que tiene las barras de cada candidato a la mano.
- En el teatro, los votos de práctica no cuentan para "You're with…".
- No vibra distinto: la háptica sigue pendiente ([MISIONES.md](MISIONES.md), "Háptica").

## Dónde está

- `frontend/lib/momento.ts`: el reloj (cuándo entra el avatar, cuándo el premio, la versión breve). Una prueba cuida que coincida con la fiesta (`lib/fiesta/voto.ts`).
- `frontend/lib/misiones/premio.ts`: qué ganó. `frontend/lib/voces.ts`: las voces de cada candidato.
- `frontend/components/MomentoDelFan.tsx`: el escenario, el premio y la frase. `Voces.tsx`, `TuLado.tsx` y `MomentoDeMuestra.tsx` (la muestra de `/parties`).
- `frontend/app/arte.css`: cómo se ve.
- Pruebas: `lib/momento.test.ts` y, en Chromium, `navegador/momento.test.ts` (con capturas en GitHub).

Sin probar: una cuenta real con Xaman, un celular de verdad, el sonido en un equipo real y la revisión nativa de los textos en japonés, coreano, portugués y alemán, que son borradores como el resto ([IDIOMAS.md](IDIOMAS.md)).
