# Esperar a Xaman sin quedarse atrapado

Conectar y votar dependen de otra app. En el celular la pestaña se duerme al pasar a Xaman, y a veces Xaman vuelve en una pestaña nueva. Este documento dice cómo se espera y cómo se evita pagar dos veces.

Qué se le dice al fan en cada momento está en [FASES_DEL_VOTO.md](FASES_DEL_VOTO.md).

## 1. Qué pasó (24 de diciembre de 2026)

En un Android de verdad, la hoja del voto se quedó tres veces sin salida. Las causas se repitieron con las librerías de Xaman de verdad:

| Lo que se veía | Por qué |
| --- | --- |
| "Connecting…" para siempre | Xaman volvió en otra pestaña y esa abrió la sesión. La original espera un mensaje de una ventana que ya no existe: `authorize()` de `xumm` no termina nunca. |
| "Preparing the signature request…" para siempre | Los pagos de `xumm` esperan a que ella termine de conectar, y eso no pasa si nació sin comprobante, si otra pestaña lo borró o si su `ping` falla. También si la segunda consulta, después de crear la solicitud, no contesta: la solicitud existe en Xaman y la hoja no lo sabe. |
| "Waiting for your signature" con el voto ya contado | El aviso llega por un WebSocket. Si la pestaña dormía, se pierde, y la librería reconecta pero no pregunta qué pasó. |

Ese mismo día, en la base nueva y con una cuenta recién hecha, el servidor abrió la sesión pero la página que se veía quedó sin wallet y sin preguntar la edad. Al conectar hay dos pestañas, y Xaman puede contestarles a las dos: a la que esperaba, por la ventana que se abre y se cierra, y a la que él abre al volver. Las dos usan el mismo reto, que sirve una vez. La que llegaba segunda recibía "ya se usó" y desconectaba, también a la otra.

## 2. Las reglas

1. **Ninguna espera es infinita.** Conectar suelta el botón a los 3 minutos; preparar, a los 20 segundos; la solicitud de firma vence en Xaman a los 10 minutos (`expire`; antes duraba un día).
2. **Se puede cancelar desde el primer momento**, y cancelar aquí cancela en Xaman. Cerrar la hoja sin firmar, también.
3. **Al volver, se pregunta.** Al recuperar el foco, al hacerse visible, al descongelarse, y cada pocos segundos mientras la página se ve (`lib/espera.ts`).
4. **Nunca dos solicitudes vivas del mismo pago** (`lib/wallets/solicitud.ts`). La que está en camino se apunta en el navegador (`vr-solicitud:voto`, `vr-solicitud:apoyo`). Antes de crear otra se mira qué pasó con ella: firmada, ese es el voto; abierta e igual, se retoma; abierta y distinta, se cancela; sin respuesta, no se pide otra hasta que venza.
   - **Un pago firmado puede no entrar.** Xaman lo manda, y si la red pide más comisión lo deja en la fila ("Transaction queued"). Cada pago lleva dentro el último ledger en el que se acepta (`LastLedgerSequence`): pasado ese, no entra nunca. El voto pide 100 ledgers, unos 5 minutos (`lib/wallets/limite.ts`); sin pedirlo, Xaman ponía 18, un minuto. La fila y la comisión dependen de la red y de Xaman, no del sitio.
   - **Solo entonces se pide otra firma.** El lector dice hasta qué ledger había leído antes de buscar el pago (`read_until` en `/votes/{chain}/{tx}`). Si ya pasó del último y el pago no está, la hoja dice que el voto no entró y deja votar otra vez. Mientras no se sepa, no se pide otra (`lib/veredicto.ts`).
   - **Contar antes.** La página pregunta por el voto en cuanto está firmado, y luego cada segundo (cada 2 desde los 20 segundos, cada 5 desde el minuto). Preguntar por un pago que el lector aún no ve adelanta su siguiente lectura de la red (`Bell` en `ingest.py`): sin eso, el voto esperaba la vuelta de cada 5 segundos. Entre dos lecturas pasa al menos un segundo, y hay 30 adelantos por minuto entre todos; al pasarlos se lee al ritmo de siempre. Si la última lectura falló, o la Testnet parece reiniciada, nadie la apura. Adelantar no cuenta nada: "confirmado" sigue saliendo solo cuando el lector ya contó el voto.
   - **"Signed!" es solo para lo que se acaba de firmar.** Si lo firmado era un voto anterior, la hoja dice que ese sigue en camino y que el nuevo no se envió.
   - Falta verlo con un teléfono de verdad: que Xaman sume los 100 ledgers al del momento, como dice su documentación.
5. **Recargar retoma** el voto que estaba a medio firmar.
   - **Xaman vuelve a la página del tema.** Con el celular, la solicitud lleva la dirección de la página donde se pidió (`return_url`, `lib/wallets/regreso.ts`). Sin ella, Xaman solo ofrece "Close" y la persona se queda ahí: le pasó a Juan el 24 de diciembre. Xaman suele abrirla en otra pestaña, y esa retoma el voto por su cuenta.
   - **Si Xaman no contesta al volver, no es un error del voto.** La página nueva le pregunta al lector si el voto sin precio ya está con ese candidato, y a Xaman tres veces más; si nadie sabe todavía, enseña otra vez la misma solicitud y sigue esperando. Antes decía "No pudimos revisar tu última solicitud" con el voto ya contado (24 de diciembre). El motivo que dio Xaman queda en "Copiar detalles".
   - **Conectar también vuelve a la página de ahora.** La librería de Xaman recuerda la página donde nació, y cambiar de idioma o de tema no la recarga: Juan pasó el sitio a español, conectó y regresó en inglés (24 de diciembre). La dirección se pone al abrir Xaman (`lib/wallets/hiloDeXaman.ts`).
   - En la computadora no se manda: quien escanea el código tiene la página en la otra pantalla.
   - Solo el voto vuelve así. El apoyo y la firma de la Sala del jurado no se retoman en otra pestaña, y ahí hay que regresar a mano.
   - **Dentro de Xaman se lee qué se firma** (`indexer/voteranking_indexer/firma.py`): por quién se vota, en qué tema y cuánto cuesta, en el idioma de la página. Sale arriba de todo, bajo el nombre voteRanking (código público de Xaman, `AppInfo.tsx`), y admite 280 letras (referencia de la API, `custom_meta.instruction`). Si no se puede armar, el voto se pide igual. El cuadro "Transaction JSON" solo lo ve quien tiene encendido el modo de desarrollador de Xaman. **Antes de la red principal hay que quitar "es dinero de prueba".**

6. **No queda rastro en un teléfono compartido.** El apunte lleva la wallet y el candidato. Al salir, al borrar la cuenta o al entrar con otra wallet se quitan enseguida, y la solicitud abierta se cancela en Xaman. Si todavía se puede firmar, quedan solo su número y el monto hasta que venza, para no pedir dos pagos.
7. **Lo vencido se borra al cargar el sitio.** Si se había firmado, primero se comprueba que el lector ya cuenta el voto. Pasada una hora se borra siempre.
8. **Un reto ya usado no desconecta sin preguntar.** Antes se le pregunta al servidor si otra pestaña de este navegador abrió la sesión de esa misma wallet, durante unos 4 segundos. Lo mismo al cargar la página con un comprobante que todavía no tiene sesión.
9. **Gana lo último que se supo.** Si la persona entra, sale o contesta la edad mientras se pregunta quién está dentro, esa respuesta se descarta y se vuelve a preguntar. Un aviso que llega a media pregunta se atiende al terminar.

## 3. Lo que no cambió

- **Una sola firma** para conectar y entrar, con su reto de un solo uso y su caducidad.
- La pestaña que esperaba **no abre ninguna sesión**: solo lee la que el servidor ya abrió, y solo si es de la misma wallet que el comprobante guardado.
- La firma que llega después de cancelar no conecta nada. La que llega después del tope sí, si no se empezó otra.

`xumm` queda para la firma única. Los pagos van por `xumm-sdk`, la pieza que ella usa por dentro, con el comprobante de ese momento.

## 4. La ventana que se abre y se cierra al conectar

Es de Xaman (`oauth2.xumm.app`) y la abre `xumm`. En el celular es una pestaña en blanco, y a veces se queda abierta. Juan decidió el 24 de diciembre que el usuario no la vea nunca: nuestro servidor crea las solicitudes y la página solo enseña el botón "Open Xaman" (`docs/CUENTA.md`, sección 2). Vuelve a salir solo si falta `VR_XAMAN_API_SECRET`.

Las reglas de arriba valen igual en ese camino (`lib/wallets/servidor.ts` usa la misma espera, `solicitud.ts`). Cambia esto:

- La entrada a medias se apunta en `vr-entrada`, con el número que abre la sesión. La pestaña que Xaman abre al volver la termina con ese apunte: de la dirección de la página no se lee nada.
- El aviso inmediato de Xaman (el WebSocket) solo sirve para preguntar antes. Quién firmó y qué pasó lo dice nuestro servidor.
- Desde el 27 de diciembre de 2026 el servidor contesta de memoria, y Xaman le avisa a él cuando alguien firma. La página le dice cuándo conviene mirar de nuevo (`getNow`): al volver, si el WebSocket dijo algo, y siempre que de la respuesta dependa pedir otro pago. Todo está en [AVISOS_DE_XAMAN.md](AVISOS_DE_XAMAN.md).
- Al salir, lo que sigue abierto en Xaman se cancela **antes** de cerrar la sesión: después ya no se podría.

- Quien vota y entra con una sola firma usa el apunte de cualquier voto (`vr-solicitud:voto`), con el número que abre la sesión y sin wallet, porque todavía no se sabe cuál es. Al firmarse pasa a ser de la wallet que firmó, y desde ahí es un voto como los demás: la regla de no pedir dos pagos es la misma. La pestaña nueva pregunta por él mientras viva, no solo unos segundos, porque al firmarla el voto ya salió.

## 5. Lo que falta verificar

Con Xaman y un teléfono de verdad: que al firmar abra la página del tema (así lo dice su documentación), que acepte `expire` desde el navegador, que deje cancelar y consultar la solicitud con un comprobante nuevo, y cómo vuelve en iPhone. Las pruebas usan un Xaman de mentira.

Con el sitio puesto como ícono en el teléfono ([EN_EL_CELULAR.md](EN_EL_CELULAR.md), sección 5): que en Android Xaman vuelva al ícono, y qué pasa en iPhone, donde el ícono no comparte nada con Safari.
