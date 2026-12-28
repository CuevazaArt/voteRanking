# voteRanking en la pantalla de inicio, y el engranaje de Ajustes

El sitio se puede dejar como ícono en el teléfono, junto a las apps, y abrirlo con un toque en su propia ventana. La opción vive en **Ajustes**, la hoja que abre el engranaje de la cabecera, y se ofrece una sola vez por su cuenta, después de un voto.

Pedido de Juan (28 de diciembre de 2026): "como podemos hacer un acceso directo a la app desde el movil?, podemos crear un popup que cree esto con un boton para el usuario y lo tenga como icono en su movil?". Y después: "crea esos recursos ...; crea el icono de engranaje comunmente usado en settings para enlazar a esas configuraciones".

Entró como excepción a la pausa de funciones nuevas (27 de diciembre). Ese mismo día Juan dijo que la cantidad de cosas que se pueden tocar ya abruma: por eso la invitación sale una vez y no vuelve.

## 1. Qué lee el teléfono

Un archivo, el manifiesto (`frontend/app/manifest.ts`, que arma `lib/instalar.ts`). Next lo entrega en `/manifest.webmanifest` y lo anuncia en cada página.

| Qué dice | Valor | Por qué |
| --- | --- | --- |
| Nombre | voteRanking | El que queda bajo el ícono. |
| Dónde abre | `/` | De ahí cada quien llega a su idioma, como siempre (`middleware.ts`). |
| Qué es suyo | Todo el sitio (`scope: "/"`) | En Android, un enlace del sitio tocado en otra app abre en el ícono. Así vuelve Xaman después de firmar. |
| Cómo abre | En su propia ventana (`standalone`) | Sin la barra del navegador. |
| Colores | La noche (`VERBENA.noche`) | La pantalla de arranque y la barra de arriba. |
| Íconos | 192 y 512 px, en dos cortes | Ver abajo. |

El manifiesto va sin idioma, como `robots.txt`: está en el `matcher` de `middleware.ts` y en `SIN_IDIOMA` (`lib/i18n/idiomas.ts`). Es uno solo, en inglés.

**No hay service worker.** Chrome, Edge y Samsung Internet ya no lo piden para dejar instalar. Sin él, el ícono abre el sitio de siempre, con internet. Guardar páginas para verlas sin conexión, o avisos del teléfono, serían otra función y una decisión de arquitectura de Juan.

### Los íconos

Son el podio con gemas de siempre (`lib/iconos.ts`). Android recorta el ícono con la forma de cada teléfono, a veces en círculo, y solo promete respetar el círculo del centro que mide el 80 % del ancho. Con el dibujo normal, las orillas del podio quedaban fuera. Por eso hay dos archivos más, `icon-maskable-192.png` e `icon-maskable-512.png`: el mismo dibujo al 80 %, sobre la misma noche. Los rehace `herramientas/iconos.py` junto con los demás.

En iPhone el ícono es `apple-touch-icon.png`, que ya existía, y el nombre sale de `appleWebApp` en `app/[lang]/layout.tsx`.

## 2. Cada aparato lo pone a su manera

`formaDeInstalar` (`lib/instalar.ts`) decide qué se enseña. La pieza es `components/PonerElIcono.tsx`.

| Forma | Dónde | Qué se ve |
| --- | --- | --- |
| `boton` | Chrome, Edge y Samsung Internet, en Android y en la computadora | El botón **Add the icon**. Un toque, y el teléfono pregunta si lo agrega. |
| `iphone` | iPhone y iPad, con cualquier navegador | Los dos pasos dibujados: tocar Compartir y elegir "Add to Home Screen". Ningún sitio puede hacerlo por la persona. |
| `menu` | Un celular cuyo navegador no avisa (Firefox) | Una frase: está en el menú del navegador. |
| `otroAparato` | Una computadora sin esa opción | Que esto es para el teléfono. |
| `puesta` | La página ya corre desde su ícono | Que ya lo está usando así. No se ofrece nada. |

El botón depende de un aviso del navegador (`beforeinstallprompt`), que puede llegar antes de que cargue el resto de la página. Lo guarda un guion mínimo en `<head>` (`GUION_DE_INSTALAR`), igual que el de la pausa de animaciones. Guardarlo también evita que Chrome enseñe su propia tira cuando él quiera. El aviso sirve una sola vez: si la persona le dice que no al teléfono, queda la frase del menú hasta que el navegador avise de nuevo.

En iPhone, desde iOS 26, Compartir puede estar dentro del menú de tres puntos de Safari. El texto lo dice.

## 3. La invitación

`components/Instalar.tsx`. Una tarjeta chica encima de la barra de acceso rápido, con el ícono, una frase y dos botones: **Add the icon** y **Not now**. No es una hoja: no oscurece la página ni se lleva el foco. Un lector de pantalla la oye llegar.

Sale **una sola vez**, y solo si se cumple todo esto (`tocaInvitar`):

- Un voto de la persona ya cuenta. Queda apuntado en el navegador (`vr-instalar` = `toca`) cuando nace la guía de después de votar.
- Está en un celular.
- El navegador deja ponerlo con un toque (la forma `boton`).
- Nada más le está pidiendo algo: ni una hoja abierta, ni una firma en camino, ni el paso que señala la guía de después de votar. En la práctica sale en la siguiente página, o cuando la guía termina.

Al salir se apunta `vista` y no vuelve, ni con otro voto. También se apunta `vista` si la persona pone el ícono desde Ajustes o desde el menú del navegador. Lo mismo queda siempre en Ajustes, y la tarjeta lo dice.

**En iPhone no se invita.** Los pasos están en Ajustes para quien los busque, pero la tarjeta no sale por su cuenta: falta ver con un iPhone de verdad cómo regresa Xaman (sección 5). Se cambia en una línea, `FORMAS_QUE_INVITAN`.

Sin almacenamiento en el navegador no se invita: no habría cómo saber que ya se hizo.

## 4. El engranaje y la hoja de Ajustes

El engranaje va en la cabecera, junto al botón de idioma, en todas las páginas (`components/Ajustes.tsx`). En el celular va en el renglón del nombre, con el sonido, la pausa y el menú ([PUERTAS.md](PUERTAS.md)); en uno de menos de 360 px, el nombre suelta su dibujo para hacerle sitio (`app/ajustes.css`).

Abre una hoja como la del voto (`components/HojaDeAjustes.tsx`), que llega al tocarlo y no viaja con la página. Reúne lo que cada quien acomoda en su aparato:

| Parte | Qué hace |
| --- | --- |
| voteRanking en tu pantalla de inicio | Lo de la sección 2. Va primero. |
| Sonido y Animaciones | Dos interruptores. Dicen y hacen lo mismo que los dos botones de la cabecera (`docs/SONIDO_Y_ANIMACION.md`). |
| Idioma | La misma lista del botón de idioma (`ListaDeIdiomas`, `components/SelectorDeIdioma.tsx`), en dos columnas. |
| Tu cuenta | Solo con la cuenta abierta: un botón que abre la hoja de la cuenta, la de siempre (`docs/CUENTA.md`). |
| Guardar y salir | El botón del pie, siempre a la vista. Cierra la hoja y el engranaje lo confirma. |

La hoja no guarda nada por su cuenta: cada ajuste sigue viviendo donde vivía. Los botones de la cabecera se quedaron como estaban; si un día se quiere una cabecera más corta, ya tienen aquí su lugar.

**Guardar y salir.** Juan lo pidió el 28 de diciembre de 2026: "agrega el boton guardar y salir dentro de la pagina de configuracion del engrane". Cada ajuste ya se guarda en el aparato al tocarlo, así que el botón no tiene nada pendiente que guardar: es la salida clara. Va pegado al pie de la hoja (`.ajustes-pie`, `position: sticky`), al alcance del pulgar aunque la hoja no quepa entera, y lo que tiene el foco nunca queda tapado por él (`scroll-padding-bottom`). Al tocarlo la hoja se cierra, el foco vuelve al engranaje, sale un momento una palomita sobre él y se dice "Ajustes guardados" a quien usa lector de pantalla (`guardarYSalir`, en `lib/instalar.ts`, junto a lo que abre y cierra la hoja: así el engranaje y la hoja siguen siendo piezas aparte). La ✕ y Escape siguen cerrando igual, sin palomita: tampoco se pierde nada.

## 5. El regreso desde Xaman

No se tocó nada de la firma (`docs/FIRMA_EN_XAMAN.md`). Lo que se espera, y lo que falta ver:

- **Android.** Xaman vuelve a la dirección de la página donde se pidió la firma. Con el ícono puesto, Android abre los enlaces del sitio en el ícono y no en Chrome (web.dev, "WebAPKs on Android"). El ícono y Chrome comparten lo guardado, así que si abriera en Chrome, esa pestaña retomaría el voto igual, como hoy. **Falta verlo en un teléfono de verdad.**
- **iPhone.** El ícono es una ventana aparte de Safari, sin nada compartido (WebKit, error 181849: "Home Screen apps are created as isolated entities without shared state with the browser"). Dos cosas siguen de ahí: en el ícono hay que conectar la wallet otra vez, y es probable que Xaman, al volver, abra Safari y no el ícono. El voto contaría igual, y el ícono lo enseña al regresar a él, porque pregunta cada vez que vuelve a verse. **Nadie lo ha probado**, y por eso en iPhone no se invita.

## 6. Qué se prueba

- `lib/instalar.test.ts`: el manifiesto trae lo que piden los navegadores, sus íconos existen, cada aparato recibe su forma, cuándo sale la invitación, y el guion de `<head>`.
- `navegador/ajustes.test.ts`, en Chromium: el manifiesto se entrega sin pasar por el idioma, el engranaje cabe a 390, 360 y 320 px, la hoja en celular y computadora, los interruptores, el idioma, los pasos de iPhone, la invitación de punta a punta con un voto de práctica, y «Guardar y salir» en un celular bajito: a la vista sin deslizar, cierra, lo confirma y lo elegido sigue al recargar. El aviso del navegador ahí es de mentira: ese Chromium no instala nada.

Falta con un teléfono de verdad: que Chrome ofrezca instalar, cómo se ve el ícono recortado, la pantalla de arranque, el regreso desde Xaman y todo lo de iPhone.

## 7. Por decidir

- Si en iPhone también sale la invitación, cuando alguien lo pruebe.
- Si el engranaje reemplaza en el celular a los botones de idioma, sonido y pausa, que ya están dentro de Ajustes.
- Guardar páginas para abrir sin conexión (service worker): arquitectura.
