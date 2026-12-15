# Compartir en redes

Cada ranking, cada candidato y cada voto tienen botones para llevar su enlace a redes y mensajeros. Las redes que ya se pueden atender van con su color; las que todavía no, en gris y con "Próximamente" escrito.

Pedido de Juan (15 de diciembre de 2026): "los botones oficiales, los que logremos soporte en vivos colores, los insinuados próximos en gris triste".

## Dónde aparecen

| Lugar | Qué comparte |
| --- | --- |
| Encabezado de cada ranking, botón "Compartir" | El enlace del ranking |
| Cada candidato: botón con el icono de compartir en su fila (pantallas anchas) y sección plegable dentro de la hoja de voto (cualquier pantalla) | El enlace del ranking, con un texto que nombra al candidato |
| Hoja de voto, después de votar | La página "Yo voté" de ese voto (`/voto/…`) |

En los tres sitios se ve lo mismo (`PanelDeRedes` en `frontend/components/Compartir.tsx`): los botones de las redes, "Copiar enlace", "Más opciones" (el menú para compartir del teléfono, si el navegador lo tiene) y un aviso corto.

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
| Instagram | Próximamente | No tiene enlace para compartir desde una web | Solo recibe imágenes o video desde su aplicación |
| TikTok | Próximamente | No tiene enlace para compartir desde una web | Solo recibe video o imágenes desde su aplicación, con su kit |
| LINE | Próximamente | Tiene uno (`https://social-plugins.line.me/lineit/share?url=…`) | Sí, pero usarlo es aceptar las condiciones de LINE y poner su icono oficial sin tocar. Lo decide Juan |

Quedaron fuera de la lista: **KakaoTalk** (compartir pide cargar su programa, una clave de aplicación y aprobación previa de la marca) y **Discord** (no se encontró un enlace para compartir).

Los enlaces de Facebook y Reddit se anotan como `documentado: false` en `frontend/lib/redes.ts`. Ninguno de los siete enlaces se abrió en un navegador al preparar este cambio: conviene tocar cada botón una vez en la web publicada.

## Las reglas

1. **Un botón es un enlace normal.** La web no carga programas, imágenes ni widgets de ninguna red. Ninguna red sabe que alguien visitó voteRanking hasta que esa persona toca un botón. Los enlaces se abren en otra pestaña con `rel="noopener noreferrer"`.
2. **Solo va en color la red que funciona hoy.** Lo demás va en gris, con "Próximamente" escrito. El gris acompaña; el estado se lee (igual que en `INDICATIVOS.md`).
3. **El nombre va escrito y no hay logotipos.** Ver la sección siguiente.
4. **El color es el de la red y lo que va encima se lee.** Cada par de color y tinta cumple el contraste AA (4.5 a 1). Los botones negros (X y Threads) llevan un borde claro para verse sobre el fondo de noche.
5. **Sin patrocinio.** Ningún texto dice "oficial", "socio" ni "alianza". El aviso bajo los botones dice que los nombres son de sus dueños y que no hay afiliación.

Las pruebas de `frontend/lib/redes.test.ts` vigilan las cinco.

## Por qué no hay logotipos (todavía)

El pedido habla de botones "oficiales". Lo que se pudo hacer con certeza es el color de cada red y su nombre. Los logotipos esperan por tres razones:

- **Los kits piden el archivo oficial sin tocar**, y este proyecto ya sigue esa regla (`INDICATIVOS.md`). Los archivos no se pudieron descargar desde el entorno donde se preparó este cambio.
- **Varios kits piden aceptar sus condiciones para descargar o usar el logotipo** (los de Meta para WhatsApp, Facebook y Threads; LINE; TikTok pide permiso previo por escrito). Aceptar condiciones es un paso de Juan.
- **Un logotipo en gris casi nunca está permitido.** Lo que dice cada guía, leído entre octubre y diciembre de 2026:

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

Por eso las redes que esperan son etiquetas de texto en gris, no logotipos apagados.

Los colores de WhatsApp, Telegram, Facebook y Reddit son los de uso común y no se confirmaron en una página oficial; el de Bluesky (`#0560FF`) sí está en su página de marca.

Todo esto es una lectura de buena fe de lo que cada red publica. **Un abogado lo confirma antes de la red principal**, junto con el resto del marco legal (`docs/legal/`).

### Para sumar un logotipo

1. Descargar el archivo del kit oficial de la red, aceptando sus condiciones si las pide (paso de Juan).
2. Copiarlo a `frontend/public/marcas/` sin modificarlo y registrar su huella SHA-256, como `LOGO_XRPL_EVM` en `frontend/lib/indicativos.ts`.
3. Anotar aquí de dónde salió y qué pide su guía (tamaño mínimo, espacio libre, colores).
4. Ajustar la prueba de `redes.test.ts` que hoy exige que no haya archivos de redes en esa carpeta.

## La imagen de vista previa del ranking

Al pegar el enlace de un ranking en una red o un mensajero aparece una tarjeta de 1200 × 630 (`frontend/app/[lang]/r/[community]/[ranking]/imagen/route.tsx`): el papel picado de la identidad, el título del ranking y, si se puede, el podio del momento con sus votos. Lleva solo texto: ninguna imagen de los candidatos.

**Compartir una imagen es publicarla.** Por eso el podio lleva nombres solo cuando los tres primeros tienen imagen propia registrada (`frontend/lib/imagenes.ts`), que es la señal de que su catálogo no tiene avisos de marca ni de personajes protegidos. Si alguno no la tiene, la tarjeta lleva solo el título, sin nombres (`frontend/lib/vistaPrevia.ts`, con prueba). Los rankings de ejemplo (magos, kaiju, pilotos) caen en este segundo caso.

La página "Yo voté" ya tenía su propia imagen (`VOTO_Y_FIESTA.md`). Esa imagen escribe el nombre del candidato votado sea cual sea su catálogo; no se cambió aquí. Queda anotado para la revisión del abogado sobre cultura pop.

## La marca de campaña

Cada enlace compartido lleva `?via=` con el botón por el que salió: `via=whatsapp`, `via=x`, …, `via=enlace` (copiar) y `via=menu` (menú del teléfono). No identifica a nadie: solo dice por qué puerta salió el enlace. La marca sobrevive al cambio de idioma (`/r/…?via=x` lleva a `/en/r/…?via=x`).

Hoy nadie la cuenta: la web no tiene analítica. Cuando se decida medir, la marca ya viene en la dirección de cada visita.

## Cómo sumar o cambiar una red

- La lista vive en `REDES` (`frontend/lib/redes.ts`): nombre, estado, color, tinta, cómo se arma el enlace y la fuente. Para activar una red que espera, se le da `estado: "activa"`, color, tinta y enlace, y se quita su `motivo`.
- Los textos viven en los diccionarios de los seis idiomas (`frontend/lib/i18n/`, clave `compartir`; ver `IDIOMAS.md`). Como el resto de las traducciones, son borradores sin revisar por una persona nativa. Los nombres de las redes no se traducen ni se escriben en los diccionarios: la marca `{red}` dice dónde va el nombre.
- Los estilos están en `frontend/app/globals.css`, bajo "Compartir en redes".
- Instagram y TikTok llegarán con una tarjeta para guardar como imagen (la persona la sube desde su aplicación). LINE llega cuando Juan decida aceptar sus condiciones.
