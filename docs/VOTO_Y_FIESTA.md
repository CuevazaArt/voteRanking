# Voto y fiesta

Cómo vota un fan en la web y cómo se celebra. Construido en diciembre de 2026, sin cuentas todavía: lo que depende de Xaman y de la Testnet está escrito pero **falta probarlo de verdad** (ver "Lo que falta verificar").

## 1. Las reglas, en corto

Juan eligió el 13 de diciembre de 2026 la propuesta "media":

- Cada wallet tiene **un voto gratis** por temporada en cada ranking, y lo puede **mover** respetando la espera (7 días, provisional).
- Los votos extra son **pagados**: el voto número *n* cuesta `unidad × (n-1)²` y queda fijo toda la temporada.
- Hay un **tope de 10 votos pagados** por wallet, ranking y temporada.
- Un ranking **archivado** no recibe votos desde que se archiva; si alguien paga igual, la hoja le dice que el ranking ya fue archivado. Su tema se despide del ranking general con una cuenta atrás que empieza en ese momento ([PORTADA.md](PORTADA.md)).

Las reglas las aplica el lector (`indexer/voteranking_indexer/engine.py`); los valores viven en `paradigma.py` y se cambian con variables de entorno. Cada temporada guarda sus reglas al abrirse y las conserva: un cambio en el entorno solo vale para las temporadas que se abran después. Detalle y ejemplos en [DATOS_EN_RED.md](DATOS_EN_RED.md), secciones 4 y 4.9.

## 2. El recorrido del fan

1. **Explora sin wallet.** La página de un ranking muestra "Vota" arriba, con la tabla de la temporada y un botón por candidato.
2. **Toca Votar.** Sube una hoja desde abajo (en el celular) con tres pasos: elegir, firmar, confirmar.
3. **Elige.** La hoja solo ofrece lo que esa wallet puede hacer con ese candidato: dar su voto gratis; moverlo aquí (o cuánto falta para poder); sumar un voto pagado, con su precio y cuántos le quedan.
4. **Firma.** En el celular, un botón abre Xaman; en la computadora se muestra un código QR. Primer tiempo de la fiesta: un destello y dos notas.
5. **Se confirma.** La web pregunta al lector por ese pago (`/votes/{cadena}/{tx}`). Segundo tiempo: guirnalda de papel picado, confeti, fanfarria, vibración y el sello "Voto confirmado". La tabla se reacomoda sola. Si el pago no contó, la hoja dice por qué.
6. **Comparte.** Bajo "Compartir" están los botones de las redes, "Copiar enlace" y el menú del celular, todos con un enlace a `/voto/…`, que lleva la imagen "Voté por X" (ver `COMPARTIR.md`).

Quien nunca ha usado una wallet tiene la guía en `/guia/wallet`.

## 3. Modo práctica

Mientras no haya clave de Xaman (`NEXT_PUBLIC_XAMAN_API_KEY` vacía), la web vota en **modo práctica**: una wallet de mentira, sin instalar nada y sin tocar ninguna cadena. Los votos se guardan solo en ese navegador y la página lo dice siempre. Sirve para probar el recorrido completo y la fiesta.

El modo práctica usa una copia chica de las reglas del lector (`frontend/lib/vote.ts`), con las mismas pruebas que el lector, para dar los mismos veredictos. Al poner la clave de Xaman, el modo práctica desaparece solo.

## 4. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Reglas para la pantalla y modo práctica, con pruebas | `frontend/lib/vote.ts`, `vote.test.ts` |
| Wallets: Xaman y la de práctica | `frontend/lib/wallets/` |
| Wallet conectada, compartida por toda la web | `frontend/components/WalletProvider.tsx` |
| Tabla donde se vota | `frontend/components/VoteArena.tsx` |
| Hoja del voto en tres pasos | `frontend/components/VoteSheet.tsx` |
| Fiesta en dos tiempos | `frontend/lib/celebrate.ts`, `frontend/lib/sound.ts` |
| Página e imagen para compartir | `frontend/app/[lang]/voto/[community]/[ranking]/[candidate]/` |
| Guía para crear la wallet de prueba | `frontend/app/[lang]/guia/wallet/page.tsx` |
| Veredicto de un pago y tope de pagados | `indexer/voteranking_indexer/store.py`, `engine.py`; pruebas en `indexer/tests/test_voto.py` |

## 5. Accesibilidad

- La hoja es un diálogo nativo: atrapa el foco, se cierra con Escape y devuelve el foco al botón que la abrió.
- Al abrir la hoja y en cada cambio de paso, el foco va al título, así el lector de pantalla lo anuncia y el teclado nunca se queda en un botón que ya no existe.
- El paso ya hecho lleva una palomita además del color.
- Botones de al menos 44 píxeles; todo se puede hacer con teclado.
- Con las animaciones en pausa (por el botón de la cabecera o por "reducir movimiento" del sistema) no hay confeti, guirnalda ni vibración: quedan el sonido (si está encendido) y el sello fijo.
- El sonido empieza apagado y se enciende con el botón de la cabecera ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)).
- Ningún mensaje depende solo del color.

Se revisó sobre el código con la lista de WCAG 2.1 AA. Falta la revisión con navegador, lector de pantalla y la herramienta Axe, que está prevista para la alpha cerrada.

## 6. Lo que falta verificar

Nada de esto se pudo probar sin cuentas:

- La conexión y la firma con **Xaman de verdad** (clave de API, enlace en el celular, QR en la computadora, aviso al teléfono).
- Que el identificador del pago que entrega Xaman sea el que el lector guarda, para confirmar el voto.
- Un voto real en la **Testnet** leído por el lector en Render, de punta a punta.
- La imagen para compartir vista en redes y mensajeros reales (necesita `NEXT_PUBLIC_SITE_URL` con la dirección pública).

## 7. Pendiente de otros hitos

- Sonidos con archivos: la identidad visual propia ya existe ([IDENTIDAD.md](IDENTIDAD.md), "Verbena") y la fiesta suena con sonido sintetizado; si algún día llegan archivos de audio, ya tienen dónde recibirse.
- Antispam entre wallets y entre cadenas: quien reparte su dinero en muchas wallets esquiva el precio creciente. Sigue abierto en [MULTICADENA.md](MULTICADENA.md).
- El valor de la unidad del precio, antes de la red principal, junto con lo fiscal.
