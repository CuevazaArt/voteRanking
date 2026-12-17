# Registro de defectos

Salió de la revisión del sitio publicado del 16 de diciembre de 2026 (main en `c6e8115`): enlace por enlace, formulario por formulario y botón por botón, en escritorio (1440 px) y en teléfono (500 px), con la wallet de práctica. Sirve para atacarlos en orden.

Cómo leerlo:

- **Esfuerzo:** pequeño (texto o estilo, menos de una hora), mediano (lógica o datos, unas horas), grande (cambio de arquitectura o de dependencias, días).
- **Estado:** *arreglado en PR N* (abierto, sin fusionar), *pendiente* (nadie lo ha tocado), *decisión tuya* (hace falta que elijas antes de tocarlo), *por confirmar* (lo vi una vez y hay que reproducirlo).
- Cuando se fusione un PR, se marca aquí como *en main* y se quita en la siguiente limpieza.

## Pequeño

| # | Página | Qué pasa | Estado |
|---|--------|----------|--------|
| P1 | Rankings y podio | Mientras el número cuenta hasta su valor se lee "0 voto" o "1 votes": la unidad se calculaba con el valor final y no con el que se ve. | Arreglado en PR 52 |
| P2 | Foro | El filtro elegido (Todo, Conversaciones…) se ve igual que los demás: el estilo solo cubría los chips que son enlaces. | Arreglado en PR 52 |
| P3 | Foro | Al entrar con la wallet de práctica, el aviso dice "Conecta Xaman", pero Xaman todavía no está listo en la web. Ahora dice que hará falta Xaman y que leer sigue abierto. | Arreglado en PR 52 |
| P4 | Bandeja de contacto | Junto al botón dice "Para leer no hace falta", pero la bandeja solo la lee el admin. | Arreglado en PR 52 |
| P5 | Mis votos | "Desde tu última visita (hace 37 minutos) Nada se movió…": dos frases pegadas. Ahora es una sola frase. | Arreglado en PR 52 |
| P6 | Guía de wallet | El enlace al grifo de XRPL usa una dirección vieja que redirige. | Arreglado en PR 52 |
| P7 | La red | La leyenda de abajo tapa algunos nodos. Se deja libre esa franja. | Arreglado en PR 52 |
| P8 | Página que no existe | La pestaña dice "No existe" sin el nombre del sitio. | Arreglado en PR 51 |
| P9 | Buscar y 404 en teléfono | El texto de ejemplo del buscador se corta. | Arreglado en PR 51 |
| P10 | Pie de página | El pie queda unos 8 px desalineado del contenido en escritorio. | Arreglado en PR 51 |
| P11 | Apoyar | Si escribes un monto fuera de rango (por ejemplo 5000) no aparece aviso mientras escribes; solo la pista "Entre 0.1 XRP y 1,000 XRP". El aviso tras pulsar no se pudo probar porque pulsar paga. | Pendiente |
| P12 | Portada en inglés | Un texto corto de la portada se parte en dos líneas. | Por confirmar (la portada espera tus cambios) |
| P13 | Catálogo de magos | "Merlín" con tilde en Carisma y "Merlin" sin tilde en Más poderoso. | Decisión del equipo (catálogo) |
| P14 | Ranking, después de votar | Recién votado, el panel decía "lo podrás mover en 8 días" y la hoja "en 7 días": el reloj de la página iba hasta 30 segundos atrasado. | Arreglado en el PR de esta corrección |
| P15 | Portada | Con lector de pantalla había dos regiones llamadas "Tendencias": la sección y su carrusel. El carrusel pasa a ser un grupo dentro de la sección. Lo encontró la prueba de accesibilidad (docs/ACCESIBILIDAD.md). | Arreglado en el PR de accesibilidad |
| P16 | Vista previa al compartir | Todas las tarjetas de vista previa (portada y rankings) respondían 500: Satori no acepta `transform: none` en el confeti. Además el tercer escalón cortaba sus votos, el confeti asomaba detrás de los dibujos y el coreano se partía a media palabra. Lo encontraron las capturas locales; ahora lo vigila `frontend/compilado/imagenes.test.ts`. | Arreglado en el PR de esta corrección |

## Mediano

| # | Página | Qué pasa | Estado |
|---|--------|----------|--------|
| M1 | Rankings, Buscar, voto para compartir, imagen del voto, confirmación | Con empates se mostraba el orden interno (1º, 2º, 3º, 4º) en vez del lugar compartido. | Arreglado en PR 50 |
| M2 | Buscar | La categoría "Fórmula 1" dice "0 rankings" aunque hay rankings de pilotos. Hay que ver cómo cuenta el lector. | Pendiente |
| M3 | Identidad | "Ver la despedida" no mostró nada visible en la captura; las otras dos muestras sí. | Por confirmar |
| M4 | Rankings (modo práctica) | Al pulsar Salir y volver a conectar, la wallet de práctica es otra, pero los votos de práctica siguen ahí porque se guardan por navegador y no por wallet. | Decisión tuya (¿por navegador o por wallet?) |
| M5 | Contacto | La política de seguridad enlazada pide pulsar "Report a vulnerability", pero ese botón no aparece porque el aviso privado de vulnerabilidades está apagado en GitHub. | Paso tuyo en la configuración de GitHub |
| M6 | Página que no existe | Next 15 la manda como un cascarón vacío, sin idioma ni contenido, y la pinta el navegador al cargar. Con JavaScript se ve bien; sin él, o para un lector que llega antes de que cargue, la página está en blanco y sin idioma. Hay que probar a mano en un navegador antes de cambiar cómo se arma el 404. | Pendiente |

## Grande

| # | Dónde | Qué pasa | Estado |
|---|-------|----------|--------|
| G1 | Dependencias | Tres avisos de seguridad que solo se cierran pasando a Next 16 y ECharts 6. | Decisión tuya (ya estaba en la revisión de seguridad) |

En esta revisión no apareció ningún defecto grande nuevo.

## Visto y bien (no son defectos)

- Los votos de práctica salen en la lista pero no en el total de la cabecera ni en la gráfica: es a propósito, porque no van a la cadena.
- El contador de Contacto no cuenta los espacios ("Prueba corta" pide 29 más con mínimo de 40).
- "Borrar mis votos de práctica" borra los de todos los rankings, no solo el de la página.

## No se pudo probar

- Voto real con Xaman, foro con sesión y bandeja con la wallet del admin: falta la clave de Xaman.
- Envío real de Contacto y del apoyo: mandarían datos o pagarían.
- Sonido: el navegador de prueba no se oye.
- Teléfono físico y lector de pantalla.
- Pantallas de familia por región: no hay familia cargada.
