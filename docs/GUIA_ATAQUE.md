# Qué hacer ante un ataque, moderando solo

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Guía corta para la alpha, donde modera una sola persona (Juan, 21 de diciembre de 2026: "Yo solo por ahora"). Solo nombra controles que existen en el código. Todo se hace en **Moderación** (`/es/jury-room/moderation`), con la wallet del admin, salvo donde dice Render o Neon.

## Los primeros 5 minutos

1. **No tienes que apagar nada con prisa.** Los votos viven en la cadena y todo se puede recontar: una expulsión quita sus votos desde siempre. Lo escrito se oculta con un clic y se puede volver a mostrar.
2. **Mira de qué se trata.** En *Señales rápidas*: cuántas personas en la última hora y si las wallets que reportan comparten cuenta de origen. En *Por revisar*: los reportes con motivo. En *Granjas de wallets*: los grupos que votan juntos.
3. **Primero lo que daña a una persona** (amenazas, datos personales, abuso infantil). Después el spam. Los votos inflados pueden esperar a mañana.
4. **Anota** qué viste, la hora y qué hiciste. Los motivos que escribes al moderar quedan en el registro público: que no lleven datos de nadie.

## Según lo que pase

### Amenazas, datos personales o contenido ilegal
**Retirar ya**, en el mensaje, y elige por qué. Borra el texto de verdad: ni tú lo conservas. Si crees que hará falta como prueba, anota antes la dirección del mensaje, el autor y la hora. **Excepción:** no copies ni descargues material de abuso infantil; a quién avisar y qué conservar es una duda para el abogado, y conviene resolverla antes de abrir al público.

### Muchos mensajes de spam o insultos
1. **Pausar una wallet** (hasta los días que pongas): deja de escribir, postular y reportar. Es lo más rápido.
2. **Ocultar** cada mensaje. Si es odio, **Confirmar una falta**: a la segunda, lo nuevo espera tu aprobación; a la tercera, esa wallet ya no escribe.
3. Si llegan más rápido de lo que ocultas, **Cerrar a respuestas** el hilo. En los comentarios de un ranking: "Moderar la sección completa", y ahí cerrar u ocultar.

Lo que frena solo: 40 mensajes y 5 hilos por wallet al día, 60 escrituras cada 10 minutos por visitante.

### Imágenes que no deberían estar
Hoy las imágenes están apagadas. Cuando se enciendan, en la alpha ninguna sale sin que tú la apruebes, y las ya publicadas se quitan desde su bandeja, en Moderación. Para cortar todo de golpe, vacía `VR_IMAGENES` en Render (`GUIA_IMAGENES.md`).

### Votos de una granja
1. *Granjas de wallets* → **Leer de la cadena quién las fondeó**. Lee 25 por vez: repite hasta que no falten.
2. Revisa que la cuenta de origen no sea un exchange ni el grifo de Testnet. Si lo es, agrégala a `VR_FONDEADORES_COMUNES` en Render; no expulses a ese grupo.
3. **Advertir a este grupo.** Es la única advertencia; sus votos siguen contando.
4. Si siguen, **Expulsar a este grupo**. Todo se vuelve a contar sin sus votos, y también quedan fuera las wallets que esa cuenta fondee después. Si te equivocaste, **Quitar (error del equipo)** y **Sacar (error del equipo)** lo deshacen.

Con Clean Count encendido ([CLEAN_COUNT.md](CLEAN_COUNT.md)), el paso 4 se da en **Casos de esta temporada**, dentro de la misma sección: ahí se ve si repitieron después de la invitación, y están los botones para dejarles un voto por tema, expulsarlos, publicar el caso o decir que fue un error. En **Señales de los fans** se lee en qué temas avisaron.

### Reportes falsos en grupo
Los de un toque no ocultan nada: mira si comparten origen y **Marcar como visto**. Los que llevan motivo ocultan un mensaje con tres wallets de más de 7 días y con votos contados, y como mucho 10 mensajes al día entre todos. Si ocultaron algo injustamente, **Dejar visible**. Pausa a quien abuse.

### El sitio va lento o recibe demasiadas visitas
En Render → Environment, baja `VR_LECTURAS_POR_MINUTO` (hoy 300) y `VR_BUSQUEDAS_POR_MINUTO` (hoy 40). Sube `VR_CACHE_SEGUNDOS` (hoy 60). Cada cambio reinicia el lector.

### Llenan el formulario de contacto
No hay que hacer nada: acepta 3 al día por visitante y 200 en total. Los avisos de retiro y de privacidad tienen su cupo aparte (100). En la bandeja, **descarta** los falsos.

### Alguien entró con una clave o una sesión que no es suya
1. A alguien de moderación: quítale el papel en *Nombrar moderación*, o páusalo. Las sesiones del equipo duran 12 horas.
2. Si se filtró una clave, cámbiala donde vive y luego en Bitwarden (`SECRETOS.md`): la base en Neon, `VR_BRIDGE_KEY` en Vercel primero y en Render después.
3. Si borraron o cambiaron datos, Neon permite volver atrás 6 horas en el plan gratis. Es lo único de esta guía con reloj: decídelo pronto. Los votos se rehacen desde la cadena; los mensajes no.

## El freno de emergencia: que nadie escriba

Pon en Render un `VR_BRIDGE_KEY` distinto al de Vercel. El lector rechaza todo lo que se escribe: mensajes, reportes, contacto y entradas nuevas. **También lo tuyo:** no podrás moderar hasta volver a poner la misma llave en los dos lados, así que oculta antes lo urgente. Leer sigue funcionando (con muchas visitas a la vez, alguna página puede decir "No pudimos cargar esta página" con su botón para reintentar, porque sin la llave la web también tiene límite de lecturas), y los votos que ya van a la cadena se siguen contando.

Para apagar solo el reporte de un toque, quita `VR_REPORTE_RAPIDO` en Render.

## Antes de que pase

- `VR_BRIDGE_KEY` puesta en Vercel y en Render: sin ella, un programa puede escribir directo al lector y fingir ser muchos visitantes.
- La dirección del grifo de Testnet en `VR_FONDEADORES_COMUNES`: sin ella, todos los fans de prueba parecen una sola granja.
- Los secretos del respaldo diario en GitHub (`SEGURIDAD_LECTOR.md`): sin ellos no hay copia, y solo quedan las 6 horas de Neon.
- Una vuelta de prueba: pausar y despausar una wallet tuya, ocultar y mostrar un mensaje.

## Lo que todavía no existe

- **Avisos.** Nada te avisa de un pico: hay que entrar a mirar.
- **Expulsar a una wallet suelta desde la página.** Solo se expulsan grupos; a una sola, se la pausa.
- **Un botón para retirar un candidato ya aprobado o un ranking.** Hoy se hace cambiando el catálogo.
- **Pausar solo los votos o solo el foro.** El freno de emergencia para todo lo escrito a la vez.
- **Nadie más.** Si no estás, no modera nadie.
