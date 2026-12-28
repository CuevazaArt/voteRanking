# Compartir en redes

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Cada ranking, cada candidato y cada voto tienen botones para llevar su enlace a redes y mensajeros. Las redes que ya se pueden atender van con su color, su logotipo y su nombre; las que todavía no, en gris, logotipo incluido, y con "Aún no desde la web" escrito ("Not from the web yet" en inglés): no depende del sitio, sino de que esas redes no reciben enlaces desde una página.

Pedido de Juan (15 de diciembre de 2026): "los botones oficiales, los que logremos soporte en vivos colores, los insinuados próximos en gris triste". Después, al saber que las guías de marca piden no recolorear los logotipos: "ponlos gris de todos modos".

## Dónde aparecen

| Lugar | Qué comparte |
| --- | --- |
| Encabezado de cada ranking, botón "Compartir" (un toque) | El enlace del ranking |
| El teatro de la portada y su cinta, junto al botón de la Sala del jurado (un toque) | El enlace del ranking de esa contienda |
| Trove, en sus votos, botón "Compartir" en cada favorito (un toque) | La página "Yo voté" de ese favorito; si subió de lugar desde la última visita, el texto lo cuenta |
| The Galaxy, el mapa, botón "Compartir" (un toque) | El enlace de la vista que se está mirando (centro y filtros), con la tarjeta de la portada |
| Cada candidato: botón a la vista dentro de su hoja de voto, junto al de la Sala del jurado (`CompartirYForo.tsx`, 23 de diciembre de 2026). Ya no se repite en cada fila (28 de diciembre, [PUERTAS.md](PUERTAS.md)) | El enlace del ranking, con un texto que nombra al candidato |
| Hoja de voto, después de votar: el botón de "Lo que sigue", que abre el menú del teléfono con la imagen, o las redes | La página "Yo voté" de ese voto (`/vote/…`) |
| Cada comentario, botón "Compartir", y su página propia | La página del comentario (`/topic/…/comment/{id}`), con su captura como vista previa (docs/COMENTARIOS.md) |
| Cada pieza y cada sello de temporada, en las pestañas de `/trove` | El ranking que hizo crecer la pieza, o `/trove/missions` si sus votos están ocultos. La tarjeta se dibuja con la sesión del fan (docs/MISIONES.md) |

En todos esos sitios se ve lo mismo (`PanelDeRedes` en `frontend/components/Compartir.tsx`): "Compartir con imagen" (el menú del teléfono, si el navegador lo tiene), "Copiar enlace", "Guardar imagen", los botones de las redes y un aviso corto.

## Compartir en un toque

Pedido de Juan (21 de diciembre de 2026, puntos 6, 7 y 51 de la revisión de la alpha): que el botón se entienda, que se pueda mandar la imagen y un "boton de compartir rápido [...] y un texto breve en redes sociales con retroenlace a nuestra web".

- **En el teléfono** (pantalla táctil con menú de compartir), el botón abre el menú del sistema con la imagen, el texto y el enlace ya puestos. Al lado queda "Más formas de compartir", con las redes. Por ese menú la imagen llega también a Instagram, TikTok o LINE si están instaladas, sin usar sus programas; en la hoja siguen en gris como "Aún no desde la web".
- **En la computadora**, el botón copia el enlace, lo dice, y abre la hoja con las redes.
- **Salidas alternas:** si el navegador no acepta imágenes en el menú, se comparte el enlace; si la imagen tarda más de 2.5 segundos, se comparte sin ella; si el navegador ya no acepta el toque, pide otro; si el menú falla, se abre la hoja. "Guardar imagen" descarga la tarjeta para subirla a mano. Si la persona cierra el menú, no se le insiste.
- **El enlace de vuelta no se pierde:** cuando va la imagen, el enlace viaja dentro del texto, porque varias aplicaciones ignoran el campo de la dirección si llega un archivo. Además, cada tarjeta lleva escrita al pie la dirección del sitio (`sitioALaVista`, sale de `NEXT_PUBLIC_SITE_URL`), por si la imagen viaja sola.
- La imagen se pide cuando la persona se acerca al botón, no al abrir la página: no gasta datos de quien solo mira.

La lógica está en `frontend/lib/compartirRapido.ts`, con sus pruebas; `frontend/navegador/compartir.test.ts` la recorre en Chromium con un menú de mentira.

**Los textos los eligió Juan el 21 de diciembre de 2026.** Al votar: "I back Tea. Who's with me?" (`voto.hoja.compartir`). Al subir de lugar: "Tea just climbed to 2nd. One more vote?" (`compartir.textoSubio`). Desde el mapa: "Look what's voted on here." (`compartir.textoMapa`).

**El avatar del fan** todavía no está en esta parte: llega con la cuenta, que se construye aparte. Cuando exista, su tarjeta será otra dirección de imagen y entra por la propiedad `imagen` de `BotonCompartir` y `PanelDeRedes` (hoy la usa el mapa); nada más cambia. Esa tarjeta debe usar el avatar y el apodo, nunca la wallet.

Falta probarlo en teléfonos de verdad (iPhone y Android) y ver qué hace cada aplicación con la imagen y el texto.

## Qué redes y por qué

| Red | Estado | Enlace que se usa | ¿Está en su documentación? |
| --- | --- | --- | --- |
| WhatsApp | Activa | `https://wa.me/?text=…` | Sí: https://faq.whatsapp.com/5913398998672934 |
| X | Activa | `https://x.com/intent/tweet?text=…&url=…` | Sí: https://docs.x.com/x-for-websites/post-button/guides/web-intent |
| Telegram | Activa | `https://t.me/share/url?url=…&text=…` | Sí: https://core.telegram.org/widgets/share |
| Facebook | Activa | `https://www.facebook.com/sharer/sharer.php?u=…` | No. Es el enlace de uso común. Lo que Facebook documenta es su "Share Dialog", que pide registrar una aplicación (`app_id`) |
| Reddit | Activa | `https://www.reddit.com/submit?url=…&title=…` | No se pudo comprobar: las páginas de Reddit no se pudieron leer desde el entorno donde se preparó este cambio. Es el enlace de uso común |
| Threads | Activa | `https://www.threads.com/intent/post?text=…&url=…` | Sí: https://developers.facebook.com/docs/threads/threads-web-intents |
| Bluesky | Activa | `https://bsky.app/intent/compose?text=…` | Sí: https://docs.bsky.app/docs/advanced-guides/intent-links (300 caracteres como máximo: el texto se recorta para que la dirección quepa entera) |
| Instagram | En gris: "Aún no desde la web" | No tiene enlace para compartir desde una web | Solo recibe imágenes o video desde su aplicación |
| TikTok | En gris: "Aún no desde la web" | No tiene enlace para compartir desde una web | Solo recibe video o imágenes desde su aplicación, con su kit |
| LINE | En gris: "Aún no desde la web" | Tiene uno (`https://social-plugins.line.me/lineit/share?url=…`) | Sí, pero usarlo es aceptar las condiciones de LINE y poner su icono oficial sin tocar. Lo decide Juan |

Quedaron fuera de la lista: **KakaoTalk** (compartir pide cargar su programa, una clave de aplicación y aprobación previa de la marca) y **Discord** (no se encontró un enlace para compartir).

Los enlaces de Facebook y Reddit se anotan como `documentado: false` en `frontend/lib/redes.ts`. El 21 de diciembre de 2026 se abrieron en un navegador de escritorio, sin sesión y sin publicar nada: WhatsApp y Telegram muestran el texto y el enlace; X, Threads y Facebook piden iniciar sesión y conservan el enlace en la dirección (X y Threads, también el texto); Bluesky abre, pero sin sesión no se ve el mensaje. Reddit no se pudo comprobar. Falta tocar cada botón con la sesión iniciada y en un teléfono.

## Las reglas

1. **Un botón es un enlace normal.** La web no carga programas, imágenes ni widgets de ninguna red. Ninguna red sabe que alguien visitó voteRanking hasta que esa persona toca un botón. Los enlaces se abren en otra pestaña con `rel="noopener noreferrer"`.
2. **Solo va en color la red que funciona hoy.** Lo demás va en gris, con "Próximamente" escrito. El gris acompaña; el estado se lee (igual que en `INDICATIVOS.md`).
3. **El nombre va escrito, junto al logotipo.** El logotipo es decorativo (lo que se lee es el nombre). Ver la sección siguiente.
4. **El color es el de la red y lo que va encima se lee.** Cada par de color y tinta cumple el contraste AA (4.5 a 1). Los botones negros (X y Threads) llevan un borde claro para verse sobre el fondo de noche.
5. **Sin patrocinio.** Ningún texto dice "oficial", "socio" ni "alianza". El aviso bajo los botones dice que los nombres son de sus dueños y que no hay afiliación.

Las pruebas de `frontend/lib/redes.test.ts` vigilan las cinco.

## Logotipos

Cada botón lleva el logotipo de su red junto al nombre. En las activas va del color de la tinta del botón (blanco o noche, sobre el color de la red). En las que esperan va en gris, como el resto de la etiqueta.

**Decisión de Juan, 15 de diciembre de 2026:** poner los logotipos en gris de todos modos, aunque varias guías de marca pidan lo contrario (tabla de abajo). Pintar un logotipo en gris, o de un color que no es el de sus archivos oficiales, **va contra lo que piden WhatsApp, Facebook, Bluesky, TikTok y LINE, entre otras**. Queda anotado para la **revisión del abogado antes de la red principal**, junto con el resto del marco legal (`docs/legal/`). Si el abogado lo pide, quitar los logotipos es borrar `LogoDeRed` en `frontend/components/Compartir.tsx`.

### De dónde salen

No vienen de los kits oficiales de cada marca: varios piden aceptar sus condiciones para descargarlos, y aceptar condiciones es un paso de Juan. Vienen de **Simple Icons 16.41.0** (paquete `simple-icons` de npm, descargado el 15 de diciembre de 2026). La colección se publica bajo CC0-1.0 y no pide aceptar nada para usarla. Su propio aviso (`DISCLAIMER.md` del paquete) dice que las marcas siguen siendo de sus dueños, que CC0 no quiere decir que cada icono lo sea, y que pide a quien los usa conseguir los permisos de cada marca. Ninguna de las diez entradas trae una licencia propia en los datos del paquete.

Los archivos están sin tocar en `frontend/public/brands/social/`:

| Red | Archivo | Huella SHA-256 (primeros 12) |
| --- | --- | --- |
| WhatsApp | `whatsapp.svg` | 8fb209a53a61 |
| X | `x.svg` | 693e68863ece |
| Telegram | `telegram.svg` | 147fd8f8923e |
| Facebook | `facebook.svg` | b06d18d844ed |
| Reddit | `reddit.svg` | 00e5008d5656 |
| Threads | `threads.svg` | 3511f687f9a5 |
| Bluesky | `bluesky.svg` | 49752973164f |
| Instagram | `instagram.svg` | f53af2d1fc52 |
| TikTok | `tiktok.svg` | 6f54ac8d325f |
| LINE | `line.svg` | b62430462354 |

La web no pide esos archivos: dibuja su trazo en la página (`frontend/lib/logosDeRedes.ts`), del color del texto, para que el gris y el modo de alto contraste funcionen. La prueba de `frontend/lib/redes.test.ts` comprueba que cada archivo sigue con su huella y que cada trazo es exactamente el de su archivo.

Son versiones de un solo color dibujadas por la comunidad de Simple Icons, no los archivos de los kits: pueden diferir del logotipo oficial en detalles (Instagram y TikTok, por ejemplo, tienen versiones oficiales a color).

### Lo que dice cada guía de marca

Leído entre octubre y diciembre de 2026:

| Red | Qué dice su guía de marca | Fuente |
| --- | --- | --- |
| WhatsApp | No modificar los colores del logotipo | https://www.meta.com/brand/resources/whatsapp/whatsapp-brand/ |
| Facebook | No recolorear; usarlo completo y sin alterar | https://www.meta.com/brand/resources/facebook/logo/ |
| Threads | Guía breve; dice que vendrán reglas más detalladas | https://www.meta.com/brand/resources/threads/ |
| X | El kit no da reglas de color explícitas | https://about.x.com/en/who-we-are/brand-toolkit |
| Telegram | Permite usar su logotipo en botones propios de "compartir en Telegram" | https://telegram.org/tour/screenshots |
| Bluesky | Solo en azul, negro o blanco | https://bsky.social/about/support/branding |
| Reddit | No se pudo leer su guía | — |
| Instagram | Permite cualquier color sólido, también gris | Recursos de marca de Instagram en meta.com/brand |
| TikTok | Permiso previo por escrito; no redibujar, recolorear ni modificar | developers.tiktok.com, "Content Sharing Guidelines" |
| LINE | No alterar ni modificar sus iconos dedicados | developers.line.biz, guía de "LINE Social Plugins" |

Los colores de WhatsApp, Telegram, Facebook y Reddit son los de uso común y no se confirmaron en una página oficial; el de Bluesky (`#0560FF`) sí está en su página de marca.

### Para cambiar a los archivos oficiales

1. Descargar el archivo del kit oficial de la red, aceptando sus condiciones si las pide (paso de Juan).
2. Copiarlo a `frontend/public/brands/social/` sin modificarlo, en lugar del de Simple Icons.
3. Pasar su trazo y su huella a `frontend/lib/logosDeRedes.ts` y anotar aquí de dónde salió y qué pide su guía.

## La imagen de vista previa del ranking

Al pegar el enlace de un ranking en una red o un mensajero aparece una tarjeta de 1200 × 630 (`frontend/app/[lang]/topic/[topic]/image/route.tsx`, dibujada con `frontend/components/TarjetaDePodio.tsx`): el papel picado de la identidad, el título del ranking a la izquierda y, a la derecha, el podio del momento en tres escalones (segundo, primero, tercero, como la marca), con los colores del podio de la web. El título y el texto salen en el idioma de la ruta.

**Compartir una imagen es publicarla.** Por eso el podio lleva nombres, votos y dibujos solo cuando los tres primeros tienen imagen propia registrada (`frontend/lib/imagenes.ts`), que es la señal de que su catálogo no tiene avisos de marca ni de personajes protegidos. Los dibujos son los propios del proyecto, los mismos de la web. Si alguno de los tres no la tiene, los escalones van sin nombres y debajo del título sale cuántos votos lleva hoy el ranking (`frontend/lib/vistaPrevia.ts`, con prueba). Sin votos, la tarjeta invita a dar el primero. Los rankings de ejemplo (magos, kaiju, pilotos) caen en el caso sin nombres.

Los nombres largos se recortan sin partir letras (un emoji compuesto cuenta como una), y el título se achica según lo que mide; una letra japonesa o coreana cuenta casi como dos latinas.

### La tarjeta de la portada

La portada tiene su propia tarjeta (`frontend/app/[lang]/image/route.tsx`): la marca, el nombre, el lema en el idioma de la ruta y un podio adornado con tres dibujos propios (la Tierra, el ajolote y el girasol). No lleva datos de ningún ranking. La declara `frontend/app/[lang]/layout.tsx`, así que también la usan las páginas que no traen la suya (el foro, la guía, la red…). Cada ranking y cada página "Yo voté" la reemplazan con la suya.

### Las letras

La imagen se dibuja en el servidor, que no tiene las letras de la página. `frontend/lib/letrasDeImagen.ts` pide a Google Fonts, en el momento de dibujarla, solo las letras que lleva cada tarjeta (parámetro `text`): Bricolage Grotesque (la de los títulos del sitio) en negritas y en peso medio, y Noto Sans JP o Noto Sans KR cuando hay japonés o coreano. Las tres tienen licencia libre (OFL). Quien ve la tarjeta no hace ninguna petición a Google: le llega ya dibujada. Si Google no responde en segundo y medio, la tarjeta sale igual con la letra genérica de next/og; esa no tiene japonés ni coreano, que salen en cuadritos, y por eso la de la portada se guarda entonces un minuto y no un día.

### La prueba que las dibuja

Next compila las tarjetas aunque Satori (el que las dibuja) no entienda un estilo: el error solo sale al pedirlas, y entonces la red se queda sin imagen. Así pasó con la primera versión (un `transform: none` del confeti hacía que todas respondieran 500). `frontend/compilado/imagenes.test.ts` levanta el sitio compilado y pide la tarjeta de la portada y la de un ranking en los seis idiomas: cada una tiene que llegar como PNG de 1200 × 630. Satori corta el coreano a media palabra si no se le dice otra cosa; las tarjetas lo cortan entre palabras.

**Lo que tarda.** Cada `<svg>` de una tarjeta se pinta aparte sobre el lienzo entero: los ocho banderines sueltos eran la mitad de la espera, y ahora van en un solo dibujo (`Banderines`). Medido en el sitio compilado: la del voto pasó de 0.49 a 0.36 segundos con el dibujo y la letra puestos, y la de un tema de 1.10 a 0.81.

La página "Voté por X" tiene su propia imagen (`VOTO_Y_FIESTA.md`), con la letra del sitio y el dibujo del candidato, si tiene uno propio en `frontend/lib/imagenes.ts` (`TarjetaDeVoto`); sin dibujo, el nombre toma todo el ancho. Con `?ask=1`, `2` o `3` lleva arriba la frase de un reto ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)). Esa imagen escribe el nombre del candidato votado sea cual sea su catálogo; no se cambió aquí. Queda anotado para la revisión del abogado sobre cultura pop.

## La marca de campaña

Cada enlace compartido lleva `?via=` con el botón por el que salió: `via=whatsapp`, `via=x`, …, `via=enlace` (copiar) y `via=menu` (menú del teléfono). No identifica a nadie: solo dice por qué puerta salió el enlace. La marca sobrevive al cambio de idioma (`/topic/…?via=x` lleva a `/en/topic/…?via=x`).

Hoy nadie la cuenta: la web no tiene analítica. Cuando se decida medir, la marca ya viene en la dirección de cada visita.

## Cómo sumar o cambiar una red

- La lista vive en `REDES` (`frontend/lib/redes.ts`): nombre, estado, color, tinta, cómo se arma el enlace y la fuente. Para activar una red que espera, se le da `estado: "activa"`, color, tinta y enlace, y se quita su `motivo`.
- Los textos viven en los diccionarios de los seis idiomas (`frontend/lib/i18n/`, clave `compartir`; ver `IDIOMAS.md`). Como el resto de las traducciones, son borradores sin revisar por una persona nativa. Los nombres de las redes no se traducen ni se escriben en los diccionarios: la marca `{red}` dice dónde va el nombre.
- Los estilos están en `frontend/app/globals.css`, bajo "Compartir en redes".
- Instagram y TikTok llegarán con una tarjeta para guardar como imagen (la persona la sube desde su aplicación). LINE llega cuando Juan decida aceptar sus condiciones.
