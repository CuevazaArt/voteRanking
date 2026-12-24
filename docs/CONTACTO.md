# Contacto

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

El formulario de contacto de voteRanking: una página en vez de un correo público. Quien escribe recibe un **folio en pantalla** y el mensaje queda guardado para que lo lea el admin. Construido en diciembre de 2026. **No envía ningún correo**: la respuesta automática llegará cuando el proyecto tenga dominio y un servicio de envío, dos decisiones de Juan que siguen pendientes.

Juan lo pidió el 15 de diciembre de 2026: "un formulario suficientemente cauteloso para desinsentivar el spam, bromistas, otros que no tengan intereses o motivos legitimo, debe ser real y valido". Eligió arrancar ya con el folio en pantalla y, sobre el alcance, dijo: "el formulario como tal dejalo solamente suficiente". Por eso es un solo paso, sin cuentas, sin wallet y sin piezas nuevas.

Los tres borradores legales que pedían un contacto ya apuntan aquí: privacidad (acceso, corrección o eliminación de datos), contenido y retiro, y términos de uso (`docs/legal/`). Los fallos de seguridad **no** van por aquí: tienen su aviso privado en GitHub (`SECURITY.md`), y el formulario lo dice.

## 1. Qué ve la persona

1. En el pie de todas las páginas hay un enlace, **Contacto**, que lleva a `/contacto` (en los seis idiomas).
   La página dice arriba que no hace falta wallet ni cuenta (lo mismo dice Ayuda al mandar a este formulario).
2. Elige sobre qué escribe: **Mis datos**, **Retirar un contenido**, **Prensa y colaboraciones**, **Algo no funciona** u **Otro asunto**. Cada motivo explica en una línea para qué sirve.
3. Escribe su nombre, su correo (solo para responderle; no se publica) y el mensaje. Si pide un retiro, dice también qué contenido: su enlace, o el ranking y el candidato.
4. Marca una casilla: confirma que lo que escribe es verdadero y que es un asunto real.
5. Al enviar aparece el sello "Recibido" y su **folio**, con la forma `VR-7K2M-9QXD`, y un botón para copiarlo. La página dice que lo leerá una persona y que no hay plazos garantizados. **Ningún texto promete un tiempo de respuesta.**

La página dice antes de enviar qué se guarda y que no hay rastreadores ni servicios de terceros. Debajo del formulario dice lo que no va por aquí: ideas y opiniones (al foro) y fallos de seguridad (al aviso privado).

## 2. Qué frena el abuso

Todo vive en el servidor (`indexer/voteranking_indexer/contact.py`), sin captcha, sin rastreadores y sin servicios de terceros. La página repite algunas reglas solo para avisar antes (`frontend/lib/contacto.ts`).

| Freno | Qué hace |
|---|---|
| **Boleto** | Al abrirse, el formulario pide un boleto firmado por el servidor. Sirve una sola vez, vence a las 2 horas y no vale antes de 8 segundos: nadie escribe un asunto serio tan rápido. Sin boleto no hay envío. |
| **Campo trampa** | Un campo que las personas no ven ni alcanzan con el teclado. Quien lo llena no pasa. |
| **Límites por día** | 3 mensajes por visitante, 3 por correo y 200 en total, cada 24 horas. |
| **Detalle mínimo** | Motivo obligatorio, nombre de 2 a 80 caracteres, correo con forma de correo, mensaje con al menos 40 caracteres de detalle (el japonés, el coreano y el chino cuentan más por carácter) y máximo 4,000. |
| **Casilla de confirmación** | Sin marcarla no se envía. |
| **Duplicados** | Un mensaje idéntico a otro de las últimas 24 horas no se guarda dos veces. |
| **Mismo sitio** | El envío solo se acepta desde las páginas de voteRanking (el puente `app/api/forum` ya lo exigía para el foro). |

Todos los números son provisionales, como el resto del paradigma: están en `ContactRules` y se ajustan con la experiencia.

**Límites conocidos.** Esto desanima al spam automático y a los bromistas con prisa; no detiene a quien se tome el trabajo de escribir tres mensajes falsos al día a mano. El límite por visitante se apoya en la dirección que informa el servidor de la web; quien llame directo al lector con un programa, saltándose la web, puede fingir esa dirección y saltarse ese límite; a esa persona la detienen el boleto, el límite por correo y el tope total de 200 al día, que protege la base. Si algún día hace falta más, el siguiente paso es una llave compartida entre la web y el lector, o un servicio contra bots: las dos cosas son decisión de Juan.

## 3. Qué se guarda y qué no

En la tabla `contact_messages` (migración `0008_contacto.sql`): folio, motivo, nombre, correo, contenido señalado, mensaje, idioma de la página, fecha y estado.

- **No se guarda la dirección de internet.** Solo una huella que cambia cada día y que sirve para contar los envíos; con ella no se puede seguir a nadie de un día a otro.
- **La huella no se puede deshacer.** Desde el 21 de diciembre de 2026 lleva una sal al azar de ese día (`huella.py`, tabla `daily_salts`), que se borra a los dos días como mucho. Antes, quien tuviera la llave del servidor podía probar todas las direcciones hasta dar con la buena; las huellas guardadas antes de ese cambio siguen teniendo ese límite.
- Los mensajes **nunca** entran al registro público de moderación.
- La tabla `contact_tickets` guarda los boletos ya usados durante un día, para que no sirvan dos veces.
- **Pendiente con abogado:** cuánto tiempo se conservan los mensajes. Hoy no se borran solos.

## 4. Cómo lee Juan los mensajes

**No hay aviso cuando llega un mensaje**: sin correo, hay que entrar a mirar.

1. **La bandeja**, en `/contacto/bandeja`. Solo la ve el admin (la wallet de `VR_ADMIN_WALLETS`), que entra firmando con Xaman igual que en la moderación del foro. Muestra los mensajes nuevos, atendidos y descartados; cada uno se puede marcar, y el botón "Responder por correo" abre el programa de correo con el folio en el asunto. Depende de que la web tenga su clave de Xaman (`NEXT_PUBLIC_XAMAN_API_KEY` en Vercel): **mientras falte, la bandeja no se puede abrir.**
2. **Mientras tanto, en Neon**, con el editor SQL:

```sql
SELECT folio, reason, name, email, content_ref, body, created_at
FROM contact_messages
WHERE status = 'new'
ORDER BY created_at DESC;
```

## 5. Dónde vive cada cosa

- Servidor: `indexer/voteranking_indexer/contact.py` y las rutas `/jury-room/contact...` en `api.py`. Viven bajo `/jury-room` para usar el puente que ya existe, sin piezas nuevas.
- Web: `/contacto` (`components/ContactForm.tsx`), `/contacto/bandeja` (`components/ContactInbox.tsx`), el enlace del pie y la lógica en `lib/contacto.ts`.
- Textos: sección `contacto` de cada diccionario (`frontend/lib/i18n/`). Las traducciones son borradores, como las demás.
- Pruebas: `indexer/tests/test_contacto.py` y `frontend/lib/contacto.test.ts`.

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `VR_CONTACT_SECRET` | Render (lector), opcional | La llave que firma los boletos. Si falta, se deriva de `DATABASE_URL`, que ya es secreta: no hace falta configurar nada. |

## 6. Lo que falta

- **Verlo funcionar de verdad**: enviar un mensaje desde el sitio ya publicado y abrir la bandeja con la wallet del admin. Las pruebas automáticas cubren el servidor y la lógica de la página, no el recorrido en un navegador.
- **Respuesta por correo**: cuando haya dominio y servicio de envío, el folio también puede llegar por correo, y el correo se puede confirmar antes de entregar el mensaje.
- **Aviso al admin** de que llegó un mensaje nuevo.
- **Tiempo de conservación** de los mensajes y texto legal definitivo (abogado).
- **Revisión nativa** de los textos en los cinco idiomas traducidos.
