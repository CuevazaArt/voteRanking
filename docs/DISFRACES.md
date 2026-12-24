# Base neutra y disfraces de temporada

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**. Un "postulado" que ya compite es un **candidato**, y su "etiqueta", la **ficha**.

Punto 17 de la revisión de la alpha. A Juan le criticaron la interfaz como "amexicanada" y el 21 de diciembre de 2026 decidió: **"Base neutra y temporadas"**. Fondo de noche, colores vivos y confeti todo el año, sin símbolos de un país; los adornos cambian por época, y Verbena (la identidad elegida el 15 de diciembre) pasa a ser uno de los disfraces.

El 22 de diciembre de 2026 (01:06 UTC) fijó cuándo sale Verbena: **"el skin "amexicanado" se puede usar durantes las fiestas patrias principales 5 de mayo y 16 de septiembre (el dia de muertos es otra fecha mexa pero no saturemos)"**. Antes iba todo septiembre.

Todo lo de este documento es **provisional y fácil de cambiar**: las fechas, los nombres y los dibujos esperan la confirmación de Juan en su segunda revisión.

## 1. Qué es de la base y qué es del disfraz

| Se queda todo el año (la base) | Cambia con el disfraz |
| --- | --- |
| El fondo de noche y los colores (`lib/verbena.ts`, `app/globals.css`) | La guirnalda sobre el título de las páginas principales, la del teatro y la de la fiesta del voto |
| Las dos letras | Las dos luces del cielo y sus motas |
| La marca: el podio con gemas, igual al ícono del sitio | Los colores del listón de tu cinta (Your Ribbon) |
| El contraste de todo texto | El marco de los dibujos de los postulados |
| Botones, tarjetas, gráficas y lo demás de las fiestas | |

Un disfraz **nunca** cambia un texto, un color de texto ni dónde están las cosas. Una prueba lo vigila (`lib/disfraces.test.ts`): la hoja de los disfraces no puede tocar `--text`, `--muted`, `--bg`, `--link`, `--gold` ni `--tinta`.

## 2. El calendario

| Disfraz | Cuándo | Qué cuelga | Idioma que lo siente suyo |
| --- | --- | --- | --- |
| Confetti night (la base) | El resto del año | Banderines de fiesta | Ninguno en particular |
| Winter lights | 1 de diciembre a 6 de enero | Focos de colores que titilan y copos de nieve | Alemán |
| Carnival | Febrero | Serpentinas y antifaces | Portugués |
| Cherry blossom | 15 de marzo a 20 de abril | Flores de cerezo y pétalos | Japonés |
| Verbena | 2 a 6 de mayo y 13 a 17 de septiembre | Papel picado | Español |
| Harvest moon | 1 a 14 de octubre | Luna llena, caquis y espigas | Coreano |
| Halloween | 15 a 31 de octubre | Murciélagos, calabazas y fantasmas | Inglés |

- Verbena sale en las dos fiestas patrias que dijo Juan. Cuántos días dura no lo dijo: va de tres días antes a un día después de cada fecha, de forma provisional. El Día de Muertos queda fuera, por decisión suya.
- La idea del ciclo viene del documento de propuestas: una fiesta por cada idioma del sitio, para que ningún país sea "el normal".
- La fecha es la de quien mira (la hora de su dispositivo).
- Carnaval y la luna de cosecha caen en días distintos cada año; aquí llevan fechas fijas y aproximadas.
- Son fiestas contadas sin contenido religioso. **Falta** que una persona de cada cultura revise su disfraz.
- Cambiar una fecha: `TEMPORADAS` y `GUION_DE_DISFRAZ` en `frontend/lib/disfraces.ts` (la prueba avisa si no coinciden) y el texto `disfraces.fechas` de los seis diccionarios.

## 3. Cómo funciona

1. Las páginas se compilan una vez y no saben qué día las abrirán. Un guion mínimo en el `<head>` (`GUION_DE_DISFRAZ`) le pone a `<html>` el atributo `data-disfraz` antes de pintar.
2. `frontend/app/disfraces.css` hace el resto con ese atributo.
3. La guirnalda (`components/Banderines.tsx`, con los dibujos de `lib/guirnaldas.ts`) llega del servidor con la de la base; la hoja de estilos la esconde hasta que la página pone la suya, para que no se vea el cambio.
4. Con las animaciones en pausa, la guirnalda se queda quieta, como todo lo demás.

Los dibujos de los postulados y los emblemas se trazaron como hojas de papel picado con una ventana redonda. Esa hoja es de Verbena. En la base y en los demás disfraces se ve solo la ventana, como un **medallón** con un aro del color del postulado. Es un recorte por hoja de estilos del mismo archivo: no se rehízo ninguno de los 219 dibujos.

**Las tarjetas para compartir** (las imágenes que se ven al pegar un enlace en redes y mensajeros) llevan siempre la base: banderines de fiesta, la marca con gemas y los dibujos en medallón. No cambian con la temporada, porque una tarjeta pegada en un chat se queda ahí meses.

## 4. El probador

En `/identity` hay un guardarropa ("The wardrobe") con los siete disfraces. Tocar uno lo pone **solo en ese navegador** (`localStorage`, `vr-disfraz`), para verlo sin esperar a su temporada. "Back to today's costume" regresa al de la fecha.

## 5. La guirnalda del teatro y la de la fiesta del voto

Hasta el 23 de diciembre de 2026 colgaban papel picado todo el año, aunque la base ya era neutra. Ese día (22:06 UTC) Juan eligió: **"Que cambie"**. Ahora las dos siguen al disfraz puesto: banderines de fiesta en la base, focos en Winter lights, y papel picado **solo con Verbena**.

- Son los mismos colgantes de `lib/guirnaldas.ts`, pasados al lienzo por `lib/fiesta/colgantes.ts`. Con Verbena se dibuja el papel picado de siempre, sin cambios.
- La fiesta toma el disfraz al empezar (`disfrazPuesto()`) y no cambia de ropa a la mitad.
- Los focos titilan despacio y nunca se apagan: no son destellos.
- La guirnalda de la fiesta del voto es también la de las gracias por un apoyo, la despedida de un tema y el cierre de la temporada: es una sola pieza (`lib/fiesta/guirnalda.ts`).
- En `/parties`, la fiesta 4 ("Sale la marimba") sigue al disfraz porque es la misma que cierra el teatro. Las otras seis son de muestra, esperan la evaluación de Juan y siguen con su papel picado.
- La ayuda de "Prueba la fiesta" decía que en pausa no cae "papel picado"; ahora dice confeti, en los seis idiomas.

### Lo que no se tocó

- **La piñata y la marimba.** Se quedan iguales, por decisión de Juan. Pidió más fiestas y piñatas en el punto 45 ("fiestas y piñatas x10").
- **Las animaciones del banco** (`lib/escenas`): siguen en estilo de papel recortado.
- **El sonido.** Sigue igual; el documento de propuestas sugería que cada disfraz cambiara el timbre. Nadie ha oído todavía el sonido.
- **Los platillos.** El documento de propuestas notó que 5 de los 10 platillos del ranking de comida tradicional son mexicanos. Cambiarlos es cambiar el catálogo publicado y pide el sí de Juan.
- **Los nombres internos** de las variables (`--cempasuchil`, `--jacaranda`, `VERBENA`): no se ven en el sitio. En `/identity` esos colores ya se llaman Gold y Violet.
