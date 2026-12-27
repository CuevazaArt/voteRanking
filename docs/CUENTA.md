# La cuenta del fan

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Conectar la wallet abre la cuenta. Mirar, buscar y leer nunca la piden.

**Solo cuentan los votos de wallets con la cuenta abierta** (decidido por Juan el 26 de diciembre de 2026). El de una wallet que nunca ha entrado espera, y cuenta desde que la abre. Las reglas están en [DATOS_EN_RED.md](DATOS_EN_RED.md), sección 4.1.

## 1. Lo que decidió Juan (21 de diciembre de 2026)

1. **"Una sola firma".** La misma firma, sin pago, conecta la wallet y abre la sesión. Antes eran dos. Votar sigue pidiendo su propia firma de pago, menos el primer voto de quien todavía no ha entrado: desde el 25 de diciembre ("Sí, la firma única") esa firma vota y entra (sección 2).
2. **"Xaman por ahora".** En la alpha, la firma la comprueba Xaman y nuestro servidor revisa el comprobante que emite. Que la compruebe nuestro servidor queda **para antes de la red principal**.
3. **"Apodo y avatar"** en lugar de la dirección. La foto propia es opcional y está lista pero apagada: [IMAGENES.md](IMAGENES.md).
4. **"13 y 18".** 13 años para tener cuenta y 18 para pagar, **sujeto a la revisión del abogado**.
5. **"Tres gustos e idioma"** y **"Lo mínimo"** en el perfil. No se guardan correo, país, género, edad exacta, ubicación ni cómo se enteró, y nada se deduce de los votos.

## 2. Quién le pide las firmas a Xaman

Hay dos caminos. Cuál se usa lo dice el servidor en `/me` (`server_requests`), y la web lo sigue sola.

### Nuestro servidor (desde el 24 de diciembre de 2026)

Al conectar se abría un momento una página en blanco de Xaman. Juan pidió que el usuario **no la vea nunca**. Esa página era la que le daba permiso al navegador para pedir firmas, así que quitarla obliga a que el servidor pida la entrada **y también** los votos y los apoyos. Él lo decidió ese día.

1. La persona toca "Connect wallet". El lector crea la solicitud con el "API Secret" de Xaman (`xaman.py`) y la web enseña el botón "Open Xaman", o el código QR en la computadora. No se abre ninguna ventana.
2. La persona firma en su Xaman. Es gratis y no toca la cadena.
3. La web pregunta cómo va. Cuando está firmada, el lector abre la sesión en esa misma respuesta. Que se firmó se lo avisa Xaman al lector ([AVISOS_DE_XAMAN.md](AVISOS_DE_XAMAN.md)); el aviso no abre nada por sí solo.
4. Los votos y los apoyos van igual. La web dice qué quiere ("un voto por mango en este tema") y **el servidor arma la transacción**: destino, nota, red y plazo.

**Qué puede pedir el servidor, y nada más:** entrar; entrar y votar con la misma firma; un pago a la cuenta del proyecto con la nota de un voto o de un apoyo; y la huella de una lista, si la pide el admin. Nunca puede firmar por nadie: eso solo pasa en la wallet.

| Riesgo | Qué lo frena |
| --- | --- |
| Que alguien vea el enlace o el código de otro y recoja su sesión | El número que la abre se queda en el navegador que pidió entrar. No va en el enlace, ni en el código, ni en la dirección de la página |
| Que otro sitio cree solicitudes con nuestra clave pública y las haga pasar por nuestras | Cada solicitud lleva un sello hecho con el secreto |
| Que alguien mire o cancele el voto de otra persona | El sello dice de qué wallet es. A los demás se les contesta que no existe |
| Que Xaman mande a la persona a otro sitio al terminar | El dominio lo pone el servidor, de su lista |
| Que un menor pague | El servidor no crea el pago si la cuenta no dijo tener 18 o más |

**Lo que no se puede cerrar del todo:** alguien puede pedir entrar en su navegador y mandarle ese enlace a otra persona. Si ella lo aprueba, quien lo mandó entra a su cuenta: puede escribir en su nombre, no votar ni mover fondos. Es el riesgo de cualquier entrada con código QR. Lo reducen que la solicitud vence a los 5 minutos y que Xaman enseña de qué sitio es y dice que solo se apruebe si uno mismo acaba de tocar "Connect". Para el equipo pesa más, porque su sesión modera: **nadie del equipo debe aprobar una entrada que no pidió.**

#### Votar y entrar con una sola firma (desde el 25 de diciembre de 2026)

Un fan nuevo salía cuatro veces de una app a la otra en su primer voto: a Xaman para entrar, de vuelta, a Xaman para firmar el voto y de vuelta. Juan eligió ese día que sea **una sola firma**: el pago del voto sin precio también abre la cuenta. Quedan dos saltos, ir y volver.

1. Sin haber entrado, la hoja del voto ofrece "Vote with Xaman". Al lado sigue "I already have an account", que entra primero, como antes.
2. La hoja pregunta la edad ahí mismo, **antes** de abrir Xaman: después de firmar, el voto ya va en camino y no se puede deshacer.
3. El servidor le pide a Xaman el pago del voto (`start_vote_sign_in`), por el mínimo de la red y sin decir de qué wallet es. Lo ata al número de un solo uso de ese navegador, igual que una entrada.
4. La persona firma. Al saberlo, el servidor abre la sesión de la wallet que firmó, y el voto sigue por su número de pago como cualquier otro. "Vote confirmed!" sale solo cuando el lector ya lo contó.

| Qué puede pasar | Qué se hace |
| --- | --- |
| Tiene menos de 13 | No se pide ninguna firma y no queda anotado. Ese navegador no ofrece abrir cuenta durante un día, igual que en la sección 6 |
| Esa wallet ya tenía cuenta | Entra a la suya. Su edad y su idioma no cambian |
| Esa wallet ya había votado en el tema | El pago entra, pero no cuenta como voto. La hoja lo dice, y ya dentro puede ver su voto o moverlo |
| Es del equipo (modera) | Su voto va, pero **su sesión no se abre por aquí**: se le pide entrar aparte |
| Xaman vuelve en otra pestaña | Esa entra, abre la hoja sola y sigue el voto. La que esperaba hace lo mismo |
| Se firmó, pero la sesión no se pudo abrir | El voto sigue y se dice cómo va. La respuesta trae las dos cosas (`refused`) |
| La firmó una wallet y en ese navegador entró otra | No se le da por suyo: el servidor dice quién la firmó, y a la otra persona se le pide su propia firma |
| Firma y no vuelve al navegador, o el lector lee el pago antes que el navegador la firma | El lector le pregunta a Xaman por las solicitudes de votar y entrar de esos minutos. Si una es la de ese pago, abre la cuenta (no la sesión) y el voto cuenta (`settle_votes`) |
| El sitio contesta algo que no se entiende (una página de error) | Se sigue preguntando. Soltarla dejaría un pago vivo que nadie sigue |

**El rango de edad no se guarda hasta que hay cuenta.** Va dentro del sello de la solicitud (`_vote_entry`), que se calcula con el secreto y con el número del navegador. A Xaman solo le llega ese sello, que no dice nada, y el navegador tampoco se lo queda.

**El riesgo, dicho claro.** Es el mismo del cuadro de arriba, con un matiz: un enlace para votar se comparte y se aprueba con menos cuidado que uno para entrar. Si alguien pide votar en su navegador, le manda ese enlace a otra persona y ella lo firma, el voto sale de la wallet de ella y la cuenta se abre en el navegador de quien lo mandó. Podría escribir en su nombre; no votar otra vez ni mover fondos. Lo reducen que vence a los 5 minutos, que sirve una vez, que dentro de Xaman se lee que **también se entra** y en qué sitio, y que con la cuenta del equipo no funciona. Las 280 letras de Xaman no alcanzan para nombres muy largos: se recortan los nombres, nunca la advertencia (`firma.vote_sign_in`).

Se apaga con `VR_VOTAR_AL_ENTRAR=0` en Render, sin publicar nada: la web lo lee en `/me` (`vote_sign_in`) y vuelve sola a las dos firmas. Con un lector anterior, o sin el secreto, tampoco se ofrece.

El servidor guarda una sola cosa nueva: el número de la solicitud, junto al número de un solo uso, para poder preguntar por ella si la persona no vuelve. No dice de qué wallet es y se borra un día después de vencer. El dato con que Xaman avisa al teléfono se queda en el navegador de cada quien (`vr-xaman`) y se borra al salir.

### Directo desde el navegador (como antes)

Es el que se usa mientras falte el secreto, y con un lector anterior. En el navegador, Xaman solo acepta solicitudes nuestras después de que la persona ya firmó con ellos (su inicio de sesión OAuth2). Pedir además nuestro reto serían dos firmas.

1. La web pide un **reto** al lector: un número de un solo uso que vence en 10 minutos.
2. Se abre la ventana de Xaman con el reto y la red de prueba en la solicitud. La persona firma una vez.
3. Xaman entrega un **comprobante** (un JWT firmado con su llave privada). La web lo manda al lector.
4. El lector lo revisa con las **llaves públicas** de Xaman y abre la sesión. El comprobante no se guarda: solo su huella, para que no sirva dos veces.

Cuando el camino del servidor esté probado con un teléfono de verdad, este se puede borrar, con las librerías `xumm` y `xumm-sdk`.

## 3. Qué se revisa en el comprobante (`receipts.py`)

Esto es del camino directo. En el del servidor, quién firmó lo dice la API de Xaman, preguntada con el secreto.

| Se revisa | Qué frena |
| --- | --- |
| La firma, solo RS256 y con las llaves públicas de Xaman | Un comprobante inventado, cambiado o firmado con otro método |
| El emisor y la app para la que se emitió | Uno de otro sitio que también usa Xaman |
| El vencimiento, y que sea **posterior** al reto | Uno viejo, o robado del navegador (duran 24 horas) |
| El reto, si el comprobante lo trae | Uno de otro intento |
| Uso único del reto y del comprobante | Repetir una firma |
| La red | Uno de la red principal |
| La cuenta: bien formada, confirmada por Xaman y que exista en la red | Una cuenta que la persona no controla |

En la web, un enlace con el comprobante de otra persona no hace nada: solo se atiende la respuesta a una firma que pidió ese mismo navegador.

La **firma directa** (`auth.py`) sigue en pie para wallets que firman sin intermediario. Su texto va ahora en inglés y nombra el sitio y la red, así una firma hecha para otro dominio no entra.

**Lo que se acepta al confiar en Xaman:** si alguien controlara el inicio de sesión de Xaman, podría entrar como cualquier wallet, la del admin incluida. No podría votar ni mover fondos: eso siempre lo firma la wallet.

### Cambiar de comprobador

`Forum` solo conoce la forma `SignInProof` (una función `check`). Para que compruebe nuestro servidor: escribir otra clase con esa forma y devolverla en `Settings.sign_in_proof()`. Las rutas, la base y las pantallas no cambian. Del lado de la web, el conector cambia lo que hace `signInOnce`.

## 4. La sesión

- Dura 30 días (12 horas para el equipo). A quien se nombra moderador se le cierran las sesiones que tenía como fan: entra otra vez, con la corta. La cookie es del sitio y el código de la página no la puede leer.
- Con el camino directo, Xaman olvida la firma a las **24 horas**. La cuenta sigue abierta para leer y escribir, y la cabecera dice "Sign in again": para votar se firma una vez más. Cuando el servidor pide las firmas ese límite no existe: la wallet dura lo que la sesión.
- **Salir** es uno solo: cierra la sesión y desconecta la wallet en ese navegador. Los votos se quedan.

## 5. Avatar y apodo

- **Avatar** (`frontend/lib/avatar.ts`): una criatura original que sale de la dirección. La misma wallet lleva siempre la misma. No se guarda en ningún lado. No muestra la dirección, pero quien ya la tiene puede calcular el dibujo: no es un disfraz.
- **Apodo** (`account.py`): sale al azar ("Violet Axolotl"), es único y se puede cambiar una vez al día. Borrarlo se puede siempre: se borra de verdad y sale otro al azar.
- Dos apodos que se leen igual cuentan como el mismo ("Ana Luz", "ana-luz", "4na Luz"). No se aceptan nombres del equipo ni de una lista corta de personas famosas, que **no puede ser completa**: lo que falte lo cambia el equipo en Moderación, "Reset a nickname".
- Es comodidad, no anonimato. La hoja de la cuenta lo dice: los votos son públicos en XRPL.

**Para mostrar a una persona en cualquier página:**

```tsx
<Identidad address={post.author} />      // avatar y apodo, en línea
<Avatar address={wallet} size={88} />    // solo el dibujo
avatarSvg(wallet)                        // para imágenes de compartir
```

`Identidad` junta las consultas de toda la página y, si alguien no tiene cuenta, muestra la dirección abreviada.

## 6. La edad

- Se pregunta una vez, al abrir la cuenta, con un campo vacío: "How old are you, in years?". Ningún texto dice qué respuesta deja pasar.
- Quien vota y entra con una sola firma la contesta en la hoja del voto, antes de abrir Xaman, y la pregunta es la misma (`components/EdadParaVotar.tsx`). Si su cuenta ya tenía un rango, el nuevo no lo cambia. A esa persona no se le ofrecen los temas al entrar, para no interrumpir su voto: están en la hoja de su cuenta.
- Se guarda **el rango** (13 a 17, o 18 o más), nunca la edad ni la fecha. Se puede corregir a los 30 días.
- Con menos de 13 no hay cuenta. No se guarda la respuesta: se cierra la sesión y se borra la cuenta recién creada. Ese navegador no ofrece abrir otra durante un día.
- Con 13 a 17 se vota gratis y se escribe, pero no se paga: ni votos pagados ni apoyos.

**Qué alcanza a frenar el sitio y qué no.** Antes de cada pago, la web le pide permiso al servidor, que lo niega si la cuenta no dijo tener 18 o más. Eso frena los pagos hechos **desde nuestra web**. No frena un pago enviado directo a la cuenta del proyecto desde cualquier wallet, porque ese va por XRPL y no pasa por nosotros. Tampoco comprueba que la edad sea cierta. Esos pagos directos llegan, pero el lector no los cuenta como votos si la cuenta dijo tener de 13 a 17 (decidido por Juan el 26 de diciembre de 2026):

| Lo que dijo la cuenta | Su voto gratis | Un voto pagado directo en XRPL |
| --- | --- | --- |
| 18 o más | Cuenta | Cuenta |
| 13 a 17 | Cuenta | No cuenta |
| Todavía no contesta | Cuenta | Espera: al contestar 18 o más, cuenta desde ese momento; con 13 a 17, no cuenta |

- Se decide una vez por pago y se guarda con él (`vote_admissions.boost`). Corregir la edad a los 30 días vale para los pagos que vengan; borrar la cuenta tampoco cambia lo decidido.
- **En público el motivo no habla de la edad.** `/votes/{cadena}/{tx}` contesta `boost_unavailable` igual para una cuenta de 13 a 17 que para una que no ha contestado, y tampoco dice que una de las dos espera. El motivo exacto sale solo en la sesión de su dueño, en Trove (`left_out_boosts` de `/jury-room/account/votes`). Con Clean Count encendido, en público sale con el motivo único `not_counted` ([CLEAN_COUNT.md](CLEAN_COUNT.md), sección 2).
- **Lo que no se puede evitar.** Las reglas y los pagos son públicos, así que quien haga la cuenta de un pago puede descartar los demás motivos y quedarse con dos: tiene de 13 a 17, o no ha contestado. Si esa cuenta además escribe en el Jury Room, que pide la edad, queda uno. El sitio no lo dice, pero no puede impedir esa deducción. Solo pasa con quien paga por fuera del sitio.
- En nuestra base queda la marca de que ese pago no cuenta, también después de borrar la cuenta: sin ella el conteo cambiaría.

Ocultar los votos en el sitio es otro interruptor de la cuenta: [VOTO_OCULTO.md](VOTO_OCULTO.md). La cuenta guarda también la cinta que cada fan acomoda, que solo ve él: [CINTA.md](CINTA.md).

Salir en el ranking de fans es un tercer interruptor, apagado de origen: [RANKING_DE_FANS.md](RANKING_DE_FANS.md).

Abrir una página pública y elegir qué enseña es un cuarto, solo para quien contestó 18 o más y hoy apagado en todo el sitio: [RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md).

## 7. Temas, idioma y borrar la cuenta

| Dato | Quién lo ve | Para qué | Cómo se borra |
| --- | --- | --- | --- |
| Hasta tres temas del catálogo | Solo la persona | Sus tendencias y sus rankings salen primero en el inicio | "Clear my topics", o tocando cada uno |
| Idioma | Público, junto al apodo (`/identities`) | Abrir el sitio en él en un aparato donde no ha elegido otro | "Delete my language" |

- Los temas se ofrecen una vez, al abrir la cuenta, sin nada marcado y con "Skip". Son las comunidades del catálogo con algún ranking abierto.
- El idioma sale del que ya usa el sitio, sin preguntar. Lo que se elige con el botón de la cabecera manda en ese navegador y actualiza la cuenta. Si la persona lo borró, no vuelve solo.
- La estantería de misiones es solo de su dueño ([MISIONES.md](MISIONES.md)). En su página pública sale solo si prende esa parte ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md)).

**Borrar la cuenta** quita apodo, avatar, temas, idioma, reacciones, cintas, etapas y sellos de las misiones, qué votos leyó en el ledger y cuándo falló por última vez, lugar en el ranking de fans, voto oculto, las señales y los sellos Keen Eye de Clean Count ([CLEAN_COUNT.md](CLEAN_COUNT.md)) y las imágenes (foto y fan art), y cierra la sesión en todos los aparatos. Antes de confirmar se dice qué se queda:

- Los **votos**, porque están en XRPL, y los que ya contaban siguen contando. Lo que esa wallet firme después espera hasta que vuelva a abrir la cuenta.
- Los **mensajes**, sin apodo y con la dirección abreviada. Quien no tiene cuenta sale con una silueta igual para todos, no con su criatura.
- El **rango de edad**, hasta 30 días después de contestarlo. Si no, borrar la cuenta serviría para contestar otra edad y pagar.
- Las pausas y faltas de moderación: borrar la cuenta no las quita. Tampoco una sanción por fingir ser muchos.

Lo que otra función guarde por miembro debe borrarse aquí también: `ON DELETE CASCADE` hacia `forum_members` y una línea en `Forum._close_account`.

## 8. Encenderlo

1. **Render**, servicio `voteranking-lector` → Environment → `VR_XAMAN_API_KEY`, con el mismo valor que `NEXT_PUBLIC_XAMAN_API_KEY` en Vercel. No es secreta.
2. **Render**, el mismo lugar → `VR_XAMAN_API_SECRET`: el "API Secret" de esa app. **Es secreto**: primero en Bitwarden y de ahí a Render, nunca en un chat ni en el repositorio. Con él, el servidor pide las firmas (sección 2). Para volver al camino directo basta con borrarlo. No está en `render.yaml` a propósito: cada cambio de ese archivo hace que Render vuelva a aplicar sus valores.
3. Publicar el lector (al fusionar a `main`). Las migraciones se aplican solas.

Sin la primera, o con un lector anterior, la web usa el método de dos firmas: nada se rompe. El reto de ese método nombra el dominio donde está la persona, si está en la lista del lector: por omisión `voteranking.app` y `voteranking.vercel.app`, o la que diga `VR_SITE_DOMAIN`, separada por comas. La firma hecha en uno no abre sesión en el otro. Ver [DOMINIO.md](DOMINIO.md).

## 9. Lo que falta verificar

- **Que un voto cuente sin volver al navegador**, con Xaman de verdad: que `response.txid` de la solicitud sea el del pago que llegó a la red. Las pruebas usan un Xaman de mentira.
- **Votar y entrar con una sola firma, con Xaman de verdad**: que acepte el pago sin decir de qué wallet es, que `response.account` traiga la que firmó, que el texto se lea entero y cómo vuelve en iPhone. Sale de su documentación; las pruebas usan un Xaman de mentira.
- **El camino del servidor con Xaman de verdad**, en un teléfono: que "Open Xaman" abra la app directo, que al firmar regrese a la página, que el aviso llegue al teléfono y que un voto cuente. Las pruebas usan un Xaman de mentira hecho con su documentación.
- **Con Xaman de verdad**, en Testnet: que el comprobante traiga `state`, `client_id` y `network_type` como dice su documentación. Las pruebas usan llaves y un Xaman de mentira. Si falta algo, el lector lo escribe en su registro ("Comprobante de Xaman sin el dato…") y no deja entrar.
- En el celular, la vuelta desde la app de Xaman a la página.
- Los apodos y textos en japonés, coreano, portugués y alemán, con una persona nativa.
- El abogado: edades, la pregunta, y el borrador [legal/borrador-cuenta-y-edad.md](legal/borrador-cuenta-y-edad.md).
