# Xaman avisa cuando alguien firma

Decidido por Juan el 27 de diciembre de 2026: que Xaman avise cuando una firma está lista, en vez de preguntarle sin parar.

## 1. Por qué

Mientras alguien firmaba con la página a la vista, el servidor le preguntaba a Xaman 12 veces por minuto o más. Xaman frena a quien pregunta demasiado. Lo que dice su documentación (leída el 27 de diciembre de 2026):

| Qué | Cuánto |
| --- | --- |
| Llamadas de una app, en promedio | De 60 a 200 por minuto, según la carga de su plataforma |
| Solicitudes de firma nuevas | Unas 30 por minuto |
| Quién puede pedir un límite mayor | Solo quien **no** pregunta sin parar cómo van sus firmas |

## 2. Las formas de enterarse, y la elegida

| Forma | Qué tiene | Para qué se usa |
| --- | --- | --- |
| **Aviso al servidor** (webhook) | Xaman llama a una dirección nuestra al firmar o rechazar. Lo reintenta hasta 5 veces: a los 10 segundos, al minuto, y dos veces a los 10 minutos. Va firmado con nuestro secreto | La principal. Aguanta aunque la persona cierre la página, y no necesita nada abierto |
| **Conexión en vivo** (WebSocket), una por solicitud | Al instante, pero se pierde si la página duerme. Su documentación no dice cuántas admite a la vez | La que ya abre el navegador de cada persona. Sirve de pista para mirar antes |
| Conexión en vivo desde nuestro servidor | Habría que tener una abierta por cada persona, y se caen todas al publicar | No se usa |
| **Preguntar** | Gasta el límite | Solo de respaldo |

## 3. Cómo funciona

1. La página le sigue preguntando a **nuestro** servidor cada 5 segundos. Él contesta de memoria (`indexer/voteranking_indexer/xaman_watch.py`).
2. El servidor mira la solicitud en Xaman solo si:
   - llegó un aviso (`POST /xaman/notice`);
   - la página vio moverse algo: el mensaje en vivo de Xaman, o la persona acaba de volver (`moved`). Hasta 12 veces por solicitud, porque eso lo dice un navegador;
   - toca el respaldo: cada 30 segundos, y nada si ya se hicieron 30 llamadas en el último minuto. A una que lleva 2 minutos sin mirarse se la mira siempre.
3. Vale para entrar, votar, mover el voto, el Boost, el apoyo, la entrada al sorteo y la huella de una lista: todas pasan por ahí.
4. Quien vota y entra con una sola firma y no vuelve a la página: el aviso dice cuál solicitud hizo ese pago, así que se mira esa y no diez.

**Si los avisos no llegan**, el servidor lo nota y vuelve a preguntar cada pocos segundos, como antes. Pasa al arrancar, hasta que llega el primero, y si se sabe de una firma y su aviso no aparece en minuto y medio.

**Si Xaman dice que ya son demasiadas llamadas**, se deja de mirar de respaldo 20 segundos. Pedir firmas y mirarlas van aparte: quien ya firmó no espera por quien empieza.

## 4. Un aviso nunca decide nada

El aviso solo hace mirar antes. Lo que pasó con la firma lo dice la solicitud, leída de Xaman con el secreto. Y un voto cuenta cuando el lector lo ve en la red y con cuenta, como siempre.

| Qué puede pasar | Qué se hace |
| --- | --- |
| Es falso | Sin la firma correcta, contesta 401 y no apunta nada. La firma es HMAC-SHA1 de la hora y el cuerpo, con el "API Secret" |
| Se repite, o alguien repite uno que vio | Si ya se sabe que se firmó, no se mira otra vez. Por eso no hace falta rechazar los viejos |
| Dice que se firmó y no es cierto | Se mira hasta 3 veces, y la solicitud manda |
| Llega tarde, o antes que la respuesta de pedirla | Se junta con lo que se sepa. Uno viejo no deshace una firma |
| Se pierde | Lo suplen el mensaje en vivo, volver a la página y el respaldo |
| Es enorme | Más de 32 KB se rechaza sin leerlo entero |
| El servidor se reinicia | La primera pregunta por cada solicitud vuelve a mirarla |

**Nadie ve la firma de otra persona.** La respuesta al aviso solo dice si se aceptó. Una solicitud solo se le enseña a quien la pidió: con su sesión, o con el número que se quedó en su navegador ([CUENTA.md](CUENTA.md), sección 2). `/health` dice si los avisos llegan, y nada de quién firma.

En memoria queda lo justo de cada solicitud, 20 minutos: cómo va, la wallet que firmó y su pago. No se escribe en la base ni en el registro.

## 5. Cuánta gente aguanta

Simulado con el código de verdad del lector y un Xaman de mentira (`herramientas/firmas/simula.py`), sin tocar Xaman ni el sitio. Durante 10 minutos hay siempre esa cantidad de personas firmando; tardan de 15 segundos a 2 minutos, y la mitad usa el celular.

| | Antes | Ahora |
| --- | --- | --- |
| Llamadas a Xaman por voto, con 4 firmando | 7.5 | 2.6 |
| Con 25 firmando | De 7 a 10 | 2.2: pedirla y mirarla una vez |
| Desde cuántos falla pedir un voto, si Xaman admite 60 por minuto | 8 | 25 |
| Desde cuántos, si admite 200 | 50 (25 si cuenta el tope de 30 nuevas) | 100 (25 si cuenta el tope de 30 nuevas) |
| Con 50 firmando y el tope de 30 nuevas: lo que tarda en enterarse el 95 % | 16 segundos | 2 segundos |

**El tope que queda es de Xaman: unas 30 solicitudes nuevas por minuto**, unas 25 personas firmando a la vez. Un aviso no lo cambia. Al pasarlo nadie pierde un voto: a quien apenas va a pedirlo se le dice que lo intente en un momento. Para subirlo hay que pedírselo al soporte de Xaman, y ahora sí se cumple su condición.

El servidor no es el límite: con 200 personas entrando a la vez, en un solo procesador de prueba, contestó casi todo en menos de 0.2 segundos y sin fallas. El de Render es más chico y no se midió.

## 6. Encenderlo (pasos de Juan)

No hay secretos nuevos ni variables: usa `VR_XAMAN_API_SECRET`, que ya está en Render.

1. **Después** de publicar este cambio, entra a la consola de Xaman, https://apps.xaman.dev, y abre la app `voteRanking`.
2. En los ajustes de la app, busca el campo de la dirección del aviso (**webhook**) y pega: `https://voteranking-lector.onrender.com/xaman/notice`
3. Guarda. No cambies nada más.

**Comprobar que quedó bien:** conéctate o vota una vez con Xaman, y abre `https://voteranking-lector.onrender.com/health`. Al final, `signature_notices` dice:

| Dice | Significa |
| --- | --- |
| `working` | Los avisos llegan |
| `not_seen` | No ha llegado ninguno desde que arrancó el servidor. Es normal justo después de publicar y antes de la primera firma |
| `missing` | Se firmó algo y su aviso no llegó: revisa la dirección |

Si en los **Logs** de Render sale "Llegó un aviso que no está firmado con el secreto de Xaman", la dirección está bien y lo que no coincide es la firma: avisa, porque hay que ver un aviso de verdad.

**Mientras no lo hagas, todo sigue funcionando como antes**, y con menos llamadas por los topes de la sección 3: en la simulación aguantó 16 firmando a la vez. Lo que falta sin la dirección es enterarse pronto cuando a una página se le pierde el mensaje en vivo: la peor espera pasó de 5 a 14 segundos con 16 personas, y de 5 a unos 90 con 25. Para apagarlo, borra la dirección en la consola.

## 7. Lo que falta ver con el Xaman de verdad

- Que la firma del aviso sea como en su ejemplo. Su código le quita al secreto solo el primer guion, y puede ser un descuido, así que se acepta también sin ninguno.
- Que acepte guardar la dirección: si al guardarla manda una prueba sin firmar, recibirá un 401.
- Cuánto tarda un aviso, y si ya trae lo que contestó la red.
- Cómo se llama el campo en la consola: su documentación no lo dice.
- Una solicitud vencida se puede firmar si ya estaba abierta en Xaman (el plazo es para abrirla). El voto cuenta igual cuando el lector lo ve. Pero la página ya la dio por cerrada y pudo pedir otra: con un Boost serían dos pagos. Es de antes de este cambio; falta comprobarlo y decidir.

## Fuentes (consultadas el 27 de diciembre de 2026)

- Avisos: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/webhooks
- Cómo se comprueban: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/webhooks/signature-verification
- Conexión en vivo: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/websocket
- Preguntar: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/api-call-polling
- Límites: https://docs.xaman.dev/concepts/limitations/rate-limits
