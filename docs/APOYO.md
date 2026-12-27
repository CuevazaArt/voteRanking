# Apoyar al proyecto

El botón "Apoyar": un aporte voluntario a voteRanking, firmado con la wallet igual que un voto. Construido en diciembre de 2026 con **solo XRP en la red de prueba**. Lo que depende de Xaman y de la Testnet está escrito pero **falta probarlo de verdad** (ver la sección 7).

Juan pidió el 15 de diciembre de 2026 empezar por este botón, dejar la puerta abierta a "cualquier cripto o los principales medios de pago", y tratar el tema del dinero como un tema entero y aparte, después de que el proyecto funcione. Por eso aquí hay una sola forma de apoyo encendida y nada de lo demás.

## 1. Qué ve el fan

1. En la cabecera hay un botón rosa, **♥ Apoyar**, y un enlace en el pie. Los dos llevan a `/apoyar`.
2. La página ofrece tres montos (1, 5 y 20 XRP; 5 viene marcado) y "Otro monto", entre 0.1 y 1,000 XRP.
3. Si no hay wallet conectada, el botón la conecta primero. Después dice exactamente lo que va a pasar: "Apoyar con 5 XRP".
4. Se firma en Xaman: un botón en el celular, un código QR en la computadora.
5. Al enviarse suena la marimba de gracias, vuela papel picado y aparece el sello "Gracias", con un enlace para ver el apoyo en el explorador público.

La página dice siempre cuatro cosas: es voluntario y no da votos, lugares ni ventajas; queda a la vista de todos; no se puede deshacer; y por ahora es XRP de prueba, que no vale dinero.

En **modo práctica** (sin clave de Xaman) el recorrido es el mismo, pero no se envía nada y la página lo dice antes y después.

## 2. Un apoyo no es un voto

Los votos y los apoyos llegan a la misma cuenta del proyecto. Lo que los distingue es la nota (memo) del pago:

| Pago | Tipo de nota | Datos |
|---|---|---|
| Voto | `voteRanking/v2` | tema y candidato |
| Apoyo | `voteRanking/apoyo/v1` | Un dibujo de gracias, igual para todos |
| Apoyo sin dibujo | `voteRanking/apoyo/v0` | `{}` (vacío) |

El lector solo cuenta como voto un pago con nota de voto (`indexer/voteranking_indexer/memo.py`). Un apoyo no suma votos, no gasta el voto gratis y no entra en la bitácora de votos. Su transacción sí se guarda entera en la copia del sitio ([DATOS_EN_RED.md](DATOS_EN_RED.md), sección 1 bis). Hay pruebas de las dos partes: en la web (`frontend/lib/apoyo.test.ts`) y en el lector (`indexer/tests/test_memo.py`, `test_votes.py`, `test_gracias.py`).

### El dibujo de gracias

Hasta el 26 de diciembre de 2026 la nota iba vacía. Ese día Juan decidió ponerle un dibujo de gracias (*"Sí, el dibujo"*): cumple a la vez dos de las [reglas del ledger](DATOS_EN_RED.md#1-bis-las-tres-reglas-de-uso-del-ledger), porque llena con calidad el espacio de una transacción que ya existe (regla 1) y no dice nada de quien apoya (regla 2).

```
 Thank you for supporting voteRanking
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
 *   .   *   .   *  *   .   *   .   *
   .       .      /\      .       .
 *    ,,=THA=,_   \/   _,=NKY=,,    *
   _OUTHANKYOUTH,    ,ANKYOUTHANKY_
  )OUTHANKYOUTHANK  YOUTHANKYOUTHAN(
 ,KYOUTHANKYOUTHANKYOUTHANKYOUTHANKY,
 OUTHANKYOUTHANKYOUTHANKYOUTHANKYOUTH
 )ANKYOUTHANKYOUTHANKYOUTHANKYOUTHAN(
  KYOUTHANKYOUTHANKYOUTHANKYOUTHANKY
   OUTHANKYOUTHANKYOUTHANKYOUTHANKY
 .  "OUTHANKYOUTHANKYOUTHANKYOUTH"  .
  *   "ANKYOUTHANKYOUTHANKYOUTH"   *
     .  "ANKYOUTHANKYOUTHANKY"  .
  .    *  `OUTHANKYOUTHANKY`  *    .
   /\        "OUTHANKYOU"        /\
   \/   .      "THANKY"      .   \/
 *    .    *     OUTH     *    .    *
        /\        ""        /\
   . *  \/   .          .   \/  * .
 *          *  .      .  *          *
 .   *   .   *   .  .   *   .   *   .
The same heart for everyone who lends
   a hand. It beats because of you.
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
           voteRanking.app
```

- **Es el mismo para todos.** No lleva nombre, monto, fecha, mensaje ni candidato. El monto y la wallet sí se ven en el pago, como en cualquier pago de XRPL.
- **Llena la nota.** El dibujo pesa 987 bytes de los 997 que caben: la red admite 1,024 y 27 son de la envoltura y del tipo.
- **Se lee al firmar.** Es texto ASCII de 38 letras de ancho, como el [arte de cada voto](ARTE_DEL_VOTO.md#2-por-qué-es-texto-de-38-letras-de-ancho), para que Xaman lo enseñe tal cual en un celular.
- **El apoyo nunca falla por el dibujo.** Si falta, no cabe o no es ASCII, el pago sale con la nota vacía de antes.
- **No tiene interruptor.** Va en todos los apoyos en cuanto se publica. La variable del arte de los votos (`VR_ARTE_DEL_VOTO`) no lo toca.

**Para cambiarlo:** escribir el nuevo en un archivo de texto y correr `python herramientas/arte/gracias.py archivo.txt`. Lo revisa y lo deja en los dos lugares que lo usan: el servidor, que arma el pago (`gracias.txt`), y la web, que lo arma cuando el servidor no pide las firmas (`gracias.ts`). Los apoyos ya firmados conservan el suyo.

## 3. Cómo sumar otra forma de apoyo

Las formas de apoyo viven en una lista, `FORMAS_DE_APOYO`, en `frontend/lib/apoyo.ts`. Hoy tiene una entrada:

```ts
{ id: "xrp-testnet", tipo: "wallet", cadena: "xrpl-testnet", moneda: "XRP", ... activa: true }
```

La página no nombra XRP ni la Testnet en su lógica: lee la lista. Para sumar otra forma hay que:

1. **Otra moneda en una cadena con wallet** (por ejemplo otra red de XRPL, o más adelante otra cadena): agregar una entrada con `tipo: "wallet"`, su cadena (debe existir en `frontend/lib/chains.ts`), su unidad mínima, sus montos y sus límites. Si la cadena no es XRPL, también hace falta su forma de armar la transacción (hoy `transaccionDeApoyo` arma un pago de XRPL) y un conector de wallet para esa cadena (`frontend/lib/wallets/`).
2. **Un medio de pago que no es una wallet** (tarjeta, transferencia, un procesador de pagos): agregar un `tipo` nuevo a `FormaDeApoyo` y su propio paso en `SupportPanel.tsx`. Lo demás de la página (montos, textos, gracias, fiesta) se reutiliza.
3. Poner `activa: false` apaga una forma sin borrarla.

Con más de una forma activa hará falta un selector de forma en la página; hoy no existe porque solo hay una.

**Nada de esto está integrado ni decidido.** Sumar una cadena o un procesador de pagos es una decisión de Juan, con revisión fiscal y de abogado antes de mainnet.

## 4. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Formas de apoyo, lectura del monto, nota y transacción, con pruebas | `frontend/lib/apoyo.ts`, `apoyo.test.ts` |
| Todos los textos del apoyo, en los seis idiomas, con pruebas | sección `apoyo` de cada diccionario en `frontend/lib/i18n/` (`es.ts` es el de origen), `i18n/apoyo.test.ts` |
| Página, una por idioma (`/en/apoyar`, `/es/apoyar`…) | `frontend/app/[lang]/contribute/page.tsx` |
| Panel para elegir, firmar y agradecer | `frontend/components/SupportPanel.tsx` |
| Botón de la cabecera y enlace del pie | `frontend/app/[lang]/layout.tsx` |
| Sonido y fiesta de gracias | `thanks` en `frontend/lib/sound.ts`, `celebrateSupport` en `frontend/lib/celebrate.ts` |
| Estilos | bloque "Apoyar al proyecto" en `frontend/app/globals.css` |
| El dibujo de gracias y la nota que arma el servidor, con pruebas | `indexer/voteranking_indexer/gracias.txt`, `gracias.py`, `indexer/tests/test_gracias.py` |
| El mismo dibujo, para la web | `frontend/lib/gracias.ts` (lo escribe `herramientas/arte/gracias.py`) |
| Los tipos de nota de un apoyo, del lado del lector | `MEMO_TYPE_THANKS` y `MEMO_TYPE_SUPPORT` en `indexer/voteranking_indexer/memo.py` |

Los textos viven en el sistema de idiomas ([IDIOMAS.md](IDIOMAS.md)): la sección `apoyo` de cada diccionario, más dos textos de la página de muestra de la identidad (`identidad.sonidos`): "Gracias por un apoyo" y "Ver las gracias por un apoyo". Para cambiar un texto se cambia en `es.ts` y en los otros cinco idiomas. Las traducciones son borradores, como las del resto de la web: falta que las revise alguien que hable cada idioma. En ningún idioma se usa la palabra equivalente a "donación"; lo vigila `i18n/apoyo.test.ts`. Los montos se escriben como en el idioma de la página ("2.5 XRP" o "2,5 XRP") y el campo acepta punto o coma.

## 5. Accesibilidad

- Es una página con su propia dirección, no una ventana encima de otra: se puede enlazar, y funciona con teclado y lector de pantalla sin trampas de foco.
- Los montos son un grupo de opciones nativo (`fieldset` con botones de radio): se recorren con las flechas y el lector dice cuál está elegido. El elegido lleva una palomita además del color.
- El campo de "Otro monto" tiene etiqueta visible, dice sus límites y, si algo está mal, explica qué hacer; el error se anuncia. Avisa mientras se escribe si seguir tecleando ya no lo arregla ("5000"), y si no, al salir del campo ("0").
- En cada cambio de paso el foco va al título del paso.
- Controles de al menos 44 píxeles. El corazón del botón solo late al pasar el cursor o el foco, y no late con "reducir movimiento".
- Con "reducir movimiento" no hay papel picado ni vibración: quedan el sonido (si está encendido) y el sello fijo.
- El rosa del botón con tinta de noche encima pasa el contraste AA (los colores de la identidad tienen sus pruebas en `frontend/lib/verbena.test.ts`).

Se revisó sobre el código. Falta verlo en un navegador de verdad, con lector de pantalla y con Axe.

## 6. Decisiones de Juan [Abierto]

Lo que se construyó usa valores razonables para poder probar. Nada de esto está decidido:

1. **A qué cuenta llega el apoyo.** Hoy llega a la cuenta del proyecto, la misma de los votos. Separar una cuenta de tesorería es una decisión de dinero y de contabilidad.
2. **Si se llevan las cuentas de los apoyos.** Hoy el lector los ignora: no hay total recibido, lista de apoyos ni muro de agradecimientos. Los pagos son públicos en la cadena, así que se puede construir después sin perder ninguno.
3. **Otras criptos y medios de pago.** Cuáles, en qué orden y con qué proveedor.
4. **La palabra.** La web dice "apoyo" y "apoyar". "Donación" y "donativo" tienen consecuencias fiscales en México, así que se dejaron fuera hasta que lo vea un abogado (hay una prueba que lo cuida).
5. **El texto legal.** Qué debe decir la página con dinero de verdad: reembolsos, menores de edad, comprobantes, impuestos.
6. **Montos y límites.** 1, 5 y 20 XRP, entre 0.1 y 1,000, son provisionales.
7. **Todo antes de mainnet.** El botón solo funciona en redes de prueba. Encenderlo con dinero real necesita revisión fiscal y de abogado.

## 7. Lo que falta verificar

Nada de esto se pudo probar desde donde se construyó:

- La página en un navegador de verdad y en un celular.
- Un apoyo real con Xaman en la Testnet: que la solicitud de firma llegue, que el pago salga a la cuenta del proyecto con su nota y que el lector no lo cuente como voto en la base real.
- Cómo se ve el dibujo de gracias en Xaman, en un celular de verdad, antes de firmar.
- Que el enlace al explorador (`https://testnet.xrpl.org/transactions/…`) abra la transacción. La dirección se escribió según el explorador oficial de XRPL, pero no se pudo abrir.
- La web no espera la confirmación de la cadena: dice "firmado y enviado" cuando Xaman lo reporta, y deja el enlace para comprobarlo. Si se quiere confirmar en la página, el lector tendría que leer los apoyos (punto 2 de la sección anterior).
- Una persona podría armar a mano un pago con nota de apoyo y nota de voto a la vez. Ese pago se lee como voto, con las reglas de siempre (el monto debe alcanzar). La web nunca arma un pago así.
