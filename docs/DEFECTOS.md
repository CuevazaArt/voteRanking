# Registro de defectos

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Salió de la revisión del sitio publicado del 16 de diciembre de 2026 (main en `c6e8115`): enlace por enlace, formulario por formulario y botón por botón, en escritorio (1440 px) y en teléfono (500 px), con la wallet de práctica. Sirve para atacarlos en orden.

Cómo leerlo:

- **Esfuerzo:** pequeño (texto o estilo, menos de una hora), mediano (lógica o datos, unas horas), grande (cambio de arquitectura o de dependencias, días).
- **Estado:** *arreglado en PR N* (abierto, sin fusionar), *pendiente* (nadie lo ha tocado), *decisión tuya* (hace falta que elijas antes de tocarlo), *por confirmar* (lo vi una vez y hay que reproducirlo).
- **Repaso del 23 de diciembre de 2026**, sobre `revision-alpha` (`422692a`): los que seguían abiertos se volvieron a probar en Chromium (1440, 1280, 500 y 390 px) con los datos de ejemplo, y contra las relaciones reales de la base (solo lectura). Lo que ya está en main se marcó así. `frontend/navegador/defectos.test.ts` vigila P11, P12, M2 y M3.
- Cuando se fusione un PR, se marca aquí como *en main* y se quita en la siguiente limpieza.

## Pequeño

| # | Página | Qué pasa | Estado |
|---|--------|----------|--------|
| P1 | Rankings y podio | Mientras el número cuenta hasta su valor se lee "0 voto" o "1 votes": la unidad se calculaba con el valor final y no con el que se ve. | En main (PR 52) |
| P2 | Foro | El filtro elegido (Todo, Conversaciones…) se ve igual que los demás: el estilo solo cubría los chips que son enlaces. | En main (PR 52) |
| P3 | Foro | Al entrar con la wallet de práctica, el aviso dice "Conecta Xaman", pero Xaman todavía no está listo en la web. Ahora dice que hará falta Xaman y que leer sigue abierto. | En main (PR 52) |
| P4 | Bandeja de contacto | Junto al botón dice "Para leer no hace falta", pero la bandeja solo la lee el admin. | En main (PR 52) |
| P5 | Mis votos | "Desde tu última visita (hace 37 minutos) Nada se movió…": dos frases pegadas. Ahora es una sola frase. | En main (PR 52) |
| P6 | Guía de wallet | El enlace al grifo de XRPL usa una dirección vieja que redirige. | En main (PR 52) |
| P7 | La red | La leyenda de abajo tapa algunos nodos. Se deja libre esa franja. | En main (PR 52) |
| P8 | Página que no existe | La pestaña dice "No existe" sin el nombre del sitio. | En main (PR 51) |
| P9 | Buscar y 404 en teléfono | El texto de ejemplo del buscador se corta. | En main (PR 51) |
| P10 | Pie de página | El pie queda unos 8 px desalineado del contenido en escritorio. | En main (PR 51) |
| P11 | Apoyar | Si escribes un monto fuera de rango (por ejemplo 5000) no aparece aviso mientras escribes; solo la pista "Entre 0.1 XRP y 1,000 XRP". El aviso tras pulsar no se pudo probar porque pulsar paga. Seguía el 23 de diciembre. Ahora avisa al escribir, sin regañar a medio número ("0" camino de "0.5"), y al salir del campo. | En main (PR 118) |
| P12 | Portada en inglés | Un texto corto de la portada se parte en dos líneas. El registro no decía cuál; en el repaso apareció uno: a 1440 y 1280 px "on-chain" quedaba como "on-" y "chain" en dos renglones de la entrada. Las palabras cortas con guion ya no se parten ahí. | En main (PR 118) |
| P13 | Catálogo de magos | "Merlín" con tilde en Carisma y "Merlin" sin tilde en Más poderoso. | Ya no pasa: el nombre es uno solo ("Merlin", y "Merlín" en español) y los magos no están en el catálogo publicado |
| P14 | Ranking, después de votar | Recién votado, el panel decía "lo podrás mover en 8 días" y la hoja "en 7 días": el reloj de la página iba hasta 30 segundos atrasado. | En main (PR 55) |
| P15 | Portada | Con lector de pantalla había dos regiones llamadas "Tendencias": la sección y su carrusel. El carrusel pasa a ser un grupo dentro de la sección. Lo encontró la prueba de accesibilidad (docs/ACCESIBILIDAD.md). | En main (PR 64) |
| P16 | Vista previa al compartir | Todas las tarjetas de vista previa (portada y rankings) respondían 500: Satori no acepta `transform: none` en el confeti. Además el tercer escalón cortaba sus votos, el confeti asomaba detrás de los dibujos y el coreano se partía a media palabra. Lo encontraron las capturas locales; ahora lo vigila `frontend/compilado/imagenes.test.ts`. | En main (PR 66) |
| P17 | Cuenta | Al salir desde la hoja de la cuenta y volver a conectar sin recargar, esa hoja se abría sola, debajo de la pregunta de la edad. | Arreglado (27 de diciembre de 2026) |
| P18 | Hojas, sin movimiento | Con "reducir movimiento" la hoja salía 28 px más abajo y saltaba a su lugar: un toque en ese instante caía fuera del botón. Era también la falla suelta de `navegador-cuenta/cuenta.test.ts`. | Arreglado (27 de diciembre de 2026) |
| P19 | Vista previa al compartir | Si Google Fonts no entregaba ninguna letra en 1.5 s, la imagen no se dibujaba y el sitio cortaba la conexión: la red social se quedaba sin vista previa. Ahora sale con la letra genérica. Era también la falla suelta de `compilado/imagenes.test.ts`. | Arreglado (27 de diciembre de 2026) |

## Mediano

| # | Página | Qué pasa | Estado |
|---|--------|----------|--------|
| M1 | Rankings, Buscar, voto para compartir, imagen del voto, confirmación | Con empates se mostraba el orden interno (1º, 2º, 3º, 4º) en vez del lugar compartido. | En main (PR 50) |
| M2 | Buscar | La categoría "Fórmula 1" dice "0 rankings" aunque hay rankings de pilotos. Hay que ver cómo cuenta el lector. Causa: la web y el lector solo sumaban los rankings que cuelgan del grupo, no aquellos donde compite lo que tiene dentro. En el catálogo publicado les pasaba a 15 grupos (Flores, Árboles, Planetas, Aves, Lenguajes web…). Ahora suman los dos, sin repetir y sin los archivados. Una comunidad sigue contando los suyos. En el catálogo de ejemplo, los pilotos y los kaiju no estaban dentro de Fórmula 1 ni de Películas de monstruos: ya están. | En main (PR 118) |
| M3 | Identidad | "Ver la despedida" no mostró nada visible en la captura; las otras dos muestras sí. | No se repite: el 23 de diciembre baja la guirnalda y cae el papel, en computadora y en teléfono. Con las animaciones en pausa ninguna de las tres muestra nada, a propósito |
| M4 | Rankings (modo práctica) | Al pulsar Salir y volver a conectar, la wallet de práctica es otra, pero los votos de práctica siguen ahí porque se guardan por navegador y no por wallet. Sigue igual. | Decisión tuya (¿por navegador o por wallet?) |
| M5 | Contacto | La política de seguridad enlazada pide pulsar "Report a vulnerability", pero ese botón no aparecía porque el aviso privado de vulnerabilidades estaba apagado en GitHub. | Resuelto el 24 de diciembre: ya está encendido |
| M6 | Página que no existe | Next 15 la manda como un cascarón vacío, sin idioma ni contenido, y la pinta el navegador al cargar. Con JavaScript se ve bien; sin él, o para un lector que llega antes de que cargue, la página está en blanco y sin idioma. Hay que probar a mano en un navegador antes de cambiar cómo se arma el 404. Probado el 23 de diciembre: con JavaScript se ve completa y en su idioma; sin él, en blanco. Es de Next, no del sitio: Next 16 hace lo mismo, así que G1 no lo cierra. Ver "M6, a detalle". | Decisión tuya |
| M7 | Conectar, en un aparato lento | Con el procesador frenado 4 veces y varias páginas a la vez, 5 de 30 toques en "Connect wallet" no hicieron nada. Era eso: el botón ya se veía antes de que la página cargara su programa. Ahora el toque se guarda y se responde al terminar de cargar, en "Connect wallet" y en "Vote" ([ABRIR_AL_TOQUE.md](ABRIR_AL_TOQUE.md), "El primer toque"). Lo vigila `frontend/navegador-cuenta/unaFirma.test.ts`. | Arreglado (27 de diciembre de 2026) |

### M6, a detalle

- **A quién le toca:** solo a quien entra sin JavaScript a una dirección que no existe. La respuesta ya es 404 y dice a los buscadores que no la guarden.
- **La salida probada en local:** que la página que atrapa las direcciones desconocidas se escriba completa, en su idioma, y que `middleware.ts` le ponga el 404 comparando con la lista de páginas, que se saca sola al compilar.
- **Lo que no cubre:** un ranking, un candidato, un hilo o un comentario que no existe. Eso solo lo sabe su página, y Next la vacía igual.
- **El riesgo:** no se puede confirmar en local que Vercel respete el 404 puesto desde `middleware.ts`. Si no lo hace, esas direcciones responderían 200.
- **Recomendación:** dejarlo así por ahora.

## Grande

| # | Dónde | Qué pasa | Estado |
|---|-------|----------|--------|
| G1 | Dependencias | Los cuatro avisos de postcss, que llega por Next 15, se cerraron sin subir Next: `overrides` en `frontend/package.json` le da una versión sin ellos, y el CSS sale idéntico. Queda uno, de ECharts 5: solo toca a las series "lines" con globo y con nombre, y la única del sitio (las luces de The Galaxy) no tiene ninguno de los dos, así que hoy no nos alcanza. Se cierra pasando a ECharts 6. | postcss, arreglado; ECharts 6 y Next 16, decisión tuya |

En esta revisión no apareció ningún defecto grande nuevo.

## Revisión final del 28 de diciembre de 2026

Antes de invitar a los primeros votantes se revisó todo el sitio otra vez: el código (textos en inglés y español, las seis traducciones, enlaces y rutas, cada botón, adeudos) y el sitio publicado en un navegador (67 direcciones, seis idiomas, 1280 y 500 px). No se encontró nada que pierda un voto ni que lo cobre dos veces. Lo arreglado va en un solo cambio:

| Dónde | Qué pasaba | Estado |
|-------|------------|--------|
| Todo el sitio, con el lector caído | Sin copia guardada, el sitio publicado enseñaba el catálogo de ejemplo de `lib/demo.ts` (personajes que no son del proyecto) y los temas de verdad respondían "no existe". | Arreglado: en el sitio publicado esa lectura falla (`lib/lectorCaido.ts`), Next sigue entregando la última copia buena y, si no la hay, `app/[lang]/error.tsx` lo dice en el idioma de la página y deja reintentar. `navegador/caida.test.ts` lo vigila. |
| Cualquier página que falle al armarse | Salía la pantalla genérica de Next, en inglés. | Arreglado: `app/[lang]/error.tsx` y `app/global-error.tsx`. |
| `/guia`, `/guide` | Terminaban en "no existe". | Arreglado: llevan a `/guide/wallet`. |
| Hoja del voto, paso de firmar | Tocar el fondo o Escape cancelaba la solicitud a media firma; el lector de pantalla repetía enlace, QR y botón en cada cambio; dos esperas solo tenían la ✕. | Arreglado. |
| Trove, trofeos, comentarios, mi lugar, sorteo, barra | Seis avisos de falla sin botón para reintentar. | Arreglado: "Try again". |
| Portada, bienvenida | "Every vote builds a piece": ya no es así desde los premios por seguir un tema. | Arreglado en los seis idiomas. |
| Hoja del voto, después de votar | "Vote again" llevaba a pagar un Boost sin decirlo. | Arreglado: "Back to the options". |
| Guía de la wallet y borrar la cuenta | Decían que lo escrito no se puede borrar; la Testnet se reinicia. | Arreglado. |
| Precios de Boost | Varios salían sin decir que es XRP de prueba; el texto que se lee en Xaman no decía que no cambia el ranking. | Arreglado, en el sitio y en `firma.py`. |
| Gráfica del pulso | Nombres cortos internos, hora del navegador, y un Boost dibujado como voto. | Arreglado. |
| Resumen para lector de pantalla del tema | Decía "2.º y 3.º" de dos empatados. | Arreglado: el mismo lugar compartido que la lista. |
| Japonés | Títulos y fichas cortados a media palabra. | Arreglado donde el navegador sabe cortar por frases. |
| Formularios del equipo | Se podían enviar dos veces. | Arreglado. |
| Textos en español, portugués y alemán | Doce errores de sentido o de gramática en español, "wallet" en portugués, "Vor 1 Tagen" en alemán. | Arreglado. |

Queda abierto, para decidir (el reporte de esa revisión lo lista con sus opciones): qué se ofrece al llegar (el aviso de medición, el teatro en celular, los empates en cero), el anuncio "XRPL EVM Sidechain · Coming soon" del pie, la palabra "forever" en la descripción del sitio, los nombres de conectar y de "Support", las páginas de muestra públicas (`/animations`, `/parties`, `/theater`), y los comentarios y votos de prueba que hoy se ven. Sin arreglar por necesitar un texto nuevo o una prueba en teléfono: la caja de detalles del voto sin nombre para el lector de pantalla (`Recorrido.tsx`), la barra rápida que pinta un momento los nombres del idioma anterior, y las secciones del tema que aparecen tarde y empujan la página.

## Visto y bien (no son defectos)

- Los votos de práctica salen en la lista pero no en el total de la cabecera ni en la gráfica: es a propósito, porque no van a la cadena.
- El contador de Contacto no cuenta los espacios ("Prueba corta" pide 29 más con mínimo de 40).
- "Borrar mis votos de práctica" borra los de todos los rankings, no solo el de la página.

## No se pudo probar

- Voto real con Xaman, foro con sesión y bandeja con la wallet del admin: en esa revisión faltaba la clave de Xaman. El 17 de diciembre de 2026 se hicieron en el sitio publicado los primeros votos reales con Xaman ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)). La bandeja sigue sin verse de punta a punta ([CONTACTO.md](CONTACTO.md), sección 6).
- Envío real de Contacto y del apoyo: mandarían datos o pagarían.
- Sonido: el navegador de prueba no se oye.
- Teléfono físico y lector de pantalla.
- Pantallas de familia por región: no hay familia cargada.
