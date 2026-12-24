# En qué va el voto

Un voto pasa por doce fases y por cuatro manos: la del fan, la del sitio, la de Xaman y la de la red. Este documento dice cuáles son, qué se le muestra al fan en cada una y cómo se comprueba. Juan eligió el 24 de diciembre de 2026 que el comprobador viva en el sitio.

## 1. Las fases

La lista está en `frontend/lib/fases.ts` y de ahí salen los textos, las pruebas y los detalles que el fan puede copiar.

| # | Fase | Quién la termina | Qué se ve |
|---|---|---|---|
| 1 | Elegir | El fan | La hoja del voto con sus opciones |
| 2 | Preparar la conexión | El sitio | "Connecting with Xaman" |
| 3 | Aprobar en Xaman | El fan | "Your turn: approve in Xaman. Nothing is charged." |
| 4 | Abrir la sesión | El lector | "Connecting with Xaman. Almost there." |
| 5 | Decir la edad | El fan | La pregunta, y que su elección está guardada |
| 6 | Revisar si hay otro voto en camino | El sitio | "Preparing your vote in Xaman" |
| 7 | Pedir la firma | El sitio | "Preparing your vote in Xaman" |
| 8 | Firmar | El fan | "Your turn: open Xaman", y al abrirla "It's open in Xaman" |
| 9 | Enviar el pago | Xaman | "Signed! Writing your vote on the chain." |
| 10 | Entrar en la cadena | La red | Lo mismo, o que está en la fila |
| 11 | Contar | El lector | Lo mismo, o que el contador va atrasado |
| 12 | Celebrar | El sitio | La fiesta |

## 2. Los estados

Cada estado tiene un número, que es también el de su dibujo y su vibración. **Esos dos todavía no están:** esperan a que Juan vea la muestra. Por ahora cada estado es un texto con una línea de color, y el color nunca es la única señal.

| # | Estado | Cuándo |
|---|---|---|
| 1 | `cargando` | Se prepara la solicitud, o la persona volvió de Xaman y se está preguntando qué pasó |
| 2 | `conectando` | El sitio o el lector están abriendo la conexión |
| 3 | `te_toca` | Falta que el fan haga algo en Xaman |
| 4 | `abierto` | El fan ya abrió la solicitud (`meta.app_opened`) |
| 5 | `conectado` | Acaba de entrar |
| 6 | `escribiendo` | Firmado: la red lo está recibiendo |
| 7 | `en_fila` | La red contestó `terQUEUED`: hay fila |
| 8 | `tarda` | Pasó un minuto, o el lector no avanza |
| 9 | `exito` | El voto cuenta |
| 10 | `cancelado` | El fan dijo que no, o la solicitud venció |
| 11 | `no_entro` | El pago ya no puede entrar. No se cobró nada |
| 12 | `falla` | Algo se rompió, o no hay internet |
| 13 | `no_conto` | El pago entró, pero las reglas no lo cuentan como voto |

Los estados 11, 12 y 13 interrumpen al lector de pantalla (`role="alert"`). Los demás esperan su turno.

## 3. Las reglas

1. **Se dice quién tiene la pelota.** "Your turn" solo sale cuando de verdad le toca al fan.
2. **Un voto se da por perdido solo cuando el lector lo sabe**, por el último ledger del pago ([FIRMA_EN_XAMAN.md](FIRMA_EN_XAMAN.md)). Lo que conteste Xaman o la red solo cambia el texto de la espera.
3. **Mientras no se sepa, se pide no firmar otra vez.**
4. **La red y el lector se distinguen.** Si el lector lleva 30 segundos sin avanzar, se dice que el que va atrasado es nuestro contador.
5. **Cerrar la hoja no deja al fan a ciegas.** Con el voto firmado queda una tira abajo de la página que lo sigue, también al ir a otra página del sitio, y dice en qué terminó. Quitarla no cancela nada. Al recargar, la hoja retoma el voto.
6. **Los tiempos que se prometen son los que se conocen:** unos segundos cuando va normal, unos 5 minutos en la fila, que es lo que vive el pago.

## 4. "Copy details"

Cuando algo no va como siempre, el fan puede copiar las fases, sus horas (en UTC) y el número del pago para pedir ayuda. Va en inglés y **no lleva la wallet**; el número del pago es público en la cadena.

Lleva también lo que explica por qué la red no tomó un pago: el código con que contestó, el nombre del servidor al que Xaman se lo mandó, y la secuencia, la comisión y el último ledger con que se firmó. El 24 de diciembre de 2026 dos votos quedaron en "Transaction queued" y no entraron, con la red casi vacía: Xaman solo dice eso cuando su servidor contesta `terQUEUED`, y ninguno de los dos llegó a un ledger. Con estos datos, el siguiente dirá si es ese servidor.

Vive en la memoria de la página: no se guarda, no se manda a ningún lado y se borra al salir de la cuenta. Por eso no cambia lo que se mide ([MEDICION.md](MEDICION.md)).

## 5. Cómo se comprueba

`frontend/lib/wallets/recorrido.test.ts` recorre un voto entero con un Xaman, una red y un lector de mentira. Hay una prueba por cada fase y una por cada falla, y la última prueba falla si a la lista se le suma una fase que nadie prueba. `frontend/navegador-cuenta/atasco.test.ts` lo repite en un navegador de verdad, con la tira y la revisión de accesibilidad.

Las fallas probadas: la fila de la red, el pago que venció sin entrar, la hoja cerrada a medio voto, el lector parado, sin internet, el pago que no cuenta, cancelar, un voto anterior en camino y la sesión que se abrió en otra pestaña.

## 6. Lo que falta

- **Verlo con Xaman y un teléfono de verdad.** Que Xaman avise que se abrió la solicitud y que diga `terQUEUED` sale de su documentación. Si no lo dice, el fan ve el texto normal de la espera y, al minuto, el de que tarda.
- Los dibujos y la vibración de cada estado, después de la muestra. Safari en iPhone no deja vibrar a las páginas.
- El apoyo (`SupportPanel`) y la firma de la Sala del jurado siguen con sus textos de espera de antes.
