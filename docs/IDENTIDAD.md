# Identidad visual y sonora

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**. Un "postulado" que ya compite es un **candidato**, y su "etiqueta", la **ficha**.

**Desde el 21 de diciembre de 2026 la identidad es una base neutra con disfraces de temporada** (decisión de Juan, punto 17 de la revisión de la alpha; ver [DISFRACES.md](DISFRACES.md)). La base es lo que describe este documento, sin los símbolos de un país: noche, colores vivos y confeti todo el año. **Verbena**, la dirección que Juan eligió el 15 de diciembre de 2026 entre tres propuestas (Verbena, Gala abierta y Tablero arcade), es ahora un disfraz: su papel picado y sus banderines salen en torno al 5 de mayo y al 16 de septiembre.

La muestra viva está en la web, en `/identity` (enlace en el pie de cada página): el guardarropa de disfraces, colores, letra, marca, todos los sonidos con su botón, las imágenes propias y los emblemas.

## Los colores

| Nombre | Valor | Para qué |
| --- | --- | --- |
| Noche | `#1a1430` | El fondo de todo el sitio |
| Noche alta | `#251d45` y `#30265a` | Lo que se abre encima: hojas, avisos, tarjetas |
| Línea | `#40337a` | Bordes |
| Papel | `#fff4e4` | El texto |
| Tenue | `#c4b9dd` | El texto secundario |
| Oro (en el código, `cempasuchil`) | `#ffb52e` | El primer lugar y el botón principal (con tinta de noche encima) |
| Turquesa | `#2fd6c3` | El segundo lugar y los enlaces |
| Rosa | `#ff5fa8` | El tercer lugar y los avisos de error |
| Violeta (en el código, `jacaranda`) | `#b794ff` | Las tarjetas y las guías de las gráficas |
| Lima | `#bde84a` | Lo que salió bien: voto firmado, voto confirmado |

- Viven en dos lugares que deben coincidir: las variables de `frontend/app/globals.css` (para los estilos) y `frontend/lib/verbena.ts` (para las gráficas, la marca, el papel picado y la imagen de compartir). La prueba `verbena.test.ts` falla si dejan de coincidir.
- Todo texto cumple contraste AA (4.5 o más) sobre los tres tonos de noche; la misma prueba lo vigila, igual que los diez colores de las gráficas (`frontend/lib/palette.ts`).
- El color nunca es la única señal: los lugares llevan número, los estados llevan texto.

## La letra

- **Bricolage Grotesque**, apretada (75 % de ancho) y gruesa, para los títulos, la marca y los números de lugar.
- **Atkinson Hyperlegible Next** para todo lo que se lee. Está dibujada para que ninguna letra se confunda con otra, lo que cuida la prioridad de accesibilidad.
- Las dos tienen licencia libre (SIL Open Font License). Se cargan con `next/font` en `frontend/app/[lang]/layout.tsx`: Next las descarga al compilar y las sirve desde el propio sitio, así que quien entra no hace ninguna petición a Google.
- Las gráficas (ECharts) se pintan en un lienzo y no heredan la letra: `components/Chart.tsx` se la pasa.

## La marca

Un podio con gemas: tres barras sobre una base, la más alta al centro (el primer lugar), con un diamante, rubíes y esmeraldas. Es el mismo dibujo del ícono del sitio (`lib/iconos.ts`). Vive en `frontend/components/Marca.tsx`, es un dibujo propio y no cambia con el disfraz; el nombre "voteRanking" se escribe siempre con la letra de títulos. Hasta el 21 de diciembre de 2026 las barras llevaban rombos recortados, como papel picado.

## Los motivos

- **La guirnalda** de las páginas principales (`components/Banderines.tsx`): banderines de fiesta en la base y, con cada disfraz, sus propios adornos ([DISFRACES.md](DISFRACES.md)). Con las animaciones en pausa se queda quieta.
- **Botones de pastilla** con sombra dura: se hunden al tocarlos.
- **Medallones:** los dibujos de los postulados se ven en una ventana redonda con un aro de su color. Con el disfraz de Verbena se ve la hoja entera de papel picado.
- **Papel picado** en la fiesta del voto (`lib/celebrate.ts`), con los colores de la identidad. Es de Verbena y sigue ahí todo el año: las fiestas no se tocaron en este cambio.
- Todo adorno está oculto para lectores de pantalla y no dice nada que no esté escrito en otra parte.

## El sonido

Todo se sintetiza en el navegador (`frontend/lib/sound.ts`), sin archivos de audio que licenciar. La excepción es la pieza del veredicto del teatro, también propia ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)). Tres voces:

- **Marimba:** la nota, un armónico corto dos octavas arriba y el golpe de la baqueta.
- **Palmas:** tres golpes de ruido casi juntos, como varias manos.
- **Sonaja:** ruido agudo y corto.

Toda la música está en **sol mayor** y la marimba canta en **terceras paralelas**. El compás es de 6/8; los votos con peso redoblan en hemiola (tres golpes donde el compás esperaba dos).

| Momento | Qué suena |
| --- | --- |
| Tocar, cambiar de vista, alguien sube o baja | Una a cuatro teclas, muy suaves. Apagados hasta que la persona los enciende |
| Voto firmado | Dos teclas que suben y dejan la frase abierta |
| Voto confirmado | Terceras que suben y una palmada. La fanfarria cierra la frase |
| Voto con más peso | Sube más alto, redobla con sonaja y cierra con un acorde. Los de mucho peso redoblan el doble |
| Cuenta atrás de un tema que se despide | Un golpe por segundo en los últimos diez; el último, más alto y con palmada |
| Despedida | La marimba baja la escala en terceras, cada vez más despacio, y descansa en un acorde |
| Gracias por un apoyo | La marimba sube el acorde de sol tecla por tecla, lo deja sonar completo y aplauden; con un apoyo más grande aplauden más (ver [APOYO.md](APOYO.md)) |

## La despedida de un tema

Cuando todos los rankings de un tema se archivan, el tema deja el ranking general después de una cuenta atrás (`docs/PORTADA.md`; idea de Juan del 15 de diciembre de 2026: "que salga solo despues de una cuenta atras, tal vez una fiesta de despedida"). La identidad pone lo que se ve y se oye:

- **La cuenta atrás** va en la fila del tema: "Se despide en 2 días y 5 horas". Es jacaranda; en el último día pasa a cempasúchil y en la última hora a rosa. En los últimos diez segundos suena un golpe de marimba por segundo (`components/CuentaAtras.tsx`).
- **La fiesta de despedida:** cuando el tema ya salió, la guirnalda baja una última vez y el papel cae despacio, sin estallar, mientras la marimba baja la escala. Ocurre una sola vez por navegador y por salida. Con "reducir movimiento" solo suena.
- **La tarjeta de despedida** queda 24 horas bajo el ranking general: "Hasta pronto", con el lugar y los votos con que se fue (`components/Despedidas.tsx`).
- Los tiempos y las reglas están en `lib/despedida.ts`, con pruebas; los textos, en los diccionarios de `lib/i18n/` ([IDIOMAS.md](IDIOMAS.md)). La despedida también se puede ver y oír en `/identidad`.

Las pruebas (`sound.test.ts`) vigilan que todo esté en sol mayor, que nada sature, que la fanfarria crezca con el peso del voto y que la despedida baje y se frene.

## Las imágenes propias

Juan pidió el 15 de diciembre de 2026 imágenes propias para ver el paradigma completo, como primera pasada para seguir trabajándolas.

El 17 de diciembre se sumaron los dibujos de los candidatos fundadores, hechos en el banco de contenido: hoy son 219 imágenes (las 20 primeras y 199 de candidatos fundadores). Hay 256 candidatos dibujados en 35 rankings; los 57 que tienen avisos en su catálogo esperan su revisión y no se publican.

- **Dónde viven sus figuras:** cada tema tiene su módulo en `herramientas/imagenes/` (`figuras_animales.py`, `figuras_cripto.py` y los demás); `registro.py` guarda el color, el título y el texto alternativo de cada una, y `candidatos.py` dice cuáles se publican (`PUBLICADAS`). `dibujar.py` las suma a `IMAGENES`.
- **Sus nombres y textos** están en los seis diccionarios (`dibujos` e `identidad.nombres`). Las traducciones son borradores, como el resto ([IDIOMAS.md](IDIOMAS.md)).

- **El estilo:** cada imagen es una hoja de papel picado (esquinas redondas arriba, cinco ondas abajo, recortes en el marco) con una ventana redonda. Adentro, la figura en papel recortado: colores planos, sin contornos, sin degradados.
- **Son dibujos originales del proyecto** (fuente `propia` en `docs/POSTULADO_TIPO.md`). Ningún logotipo, mascota, personaje, póster, foto ni persona real.
- **Las primeras 20:** los nueve del sistema solar (Mercurio a Plutón), pulpo, mariposa monarca, ajolote, ballena azul, colibrí, girasol, dalia, flor de loto, sandía, fresa y aguacate.
- **Cuáles no se dibujan todavía:** los postulados con avisos en su catálogo (`cultura-viva`, `imagen-por-revisar`, `marca-por-revisar`, obras de dominio público) esperan su revisión, y la del abogado donde toca. La prueba `imagenes.test.ts` no deja registrar la imagen de un postulado con avisos. El catálogo de ejemplo nunca lleva dibujo.
- **El emblema:** mientras un postulado no tiene dibujo, la web le pone un emblema: la misma hoja con una roseta recortada que sale de su slug (`lib/emblema.ts`), del color que ese postulado lleva en las gráficas. El mismo postulado lleva siempre el mismo emblema.
- **Texto alternativo:** cada imagen lo lleva en `frontend/lib/imagenes.ts`; sin él no se muestra. Cuando el nombre ya está escrito al lado, la imagen solo acompaña y los lectores de pantalla no la repiten.

### Cómo sumar una imagen

1. Escribe su figura como una función en `herramientas/imagenes/dibujar.py` y regístrala en `IMAGENES`, con el color de su hoja. Para un candidato fundador, escríbela en el módulo de su tema con `registrar(...)` y añade su slug a `PUBLICADAS` en `candidatos.py`.
2. Desde la raíz del repo: `python herramientas/imagenes/dibujar.py`. Escribe los SVG en `frontend/public/candidates/`. Con `--vista lamina.png` guarda además una lámina para revisar todas juntas (necesita Pillow).
3. Añade su nombre y su texto alternativo en `frontend/lib/imagenes.ts`, y sus textos en los seis diccionarios de `frontend/lib/i18n/`.
4. Corre las pruebas: `npm test` en `frontend` y `python -m unittest discover -s herramientas/imagenes`.

Los SVG no se editan a mano: la prueba de la herramienta falla si un archivo no es igual a lo que la herramienta dibuja.

## Lo que falta

- **Que el lector entregue la imagen de cada postulado.** Hoy la web la busca por slug en `lib/imagenes.ts`. Cuando la API entregue la etiqueta (`docs/POSTULADO_TIPO.md`), ese registro pasa a los catálogos, con `imagen.archivo` e `imagen.estado`.
- **Más imágenes** y el pulido de estas, con la opinión de Juan.
- **Ver una despedida de verdad:** la cuenta atrás y la fiesta se probaron con datos de prueba, todavía no con un tema que salga en el sitio.
- **Ver el sitio con personas reales**, sobre todo en celulares chicos y con lector de pantalla.
