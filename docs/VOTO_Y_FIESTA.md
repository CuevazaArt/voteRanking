# Voto y fiesta

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Cómo vota un fan en la web y cómo se celebra. Construido en diciembre de 2026. Desde el 17 de diciembre se vota con Xaman en la Testnet en el sitio publicado ([ALPHA_CERRADA.md](ALPHA_CERRADA.md)); lo que todavía falta probar con Xaman de verdad está en "Lo que falta verificar".

## 1. Las reglas, en corto

El 13 de diciembre de 2026 se eligió la propuesta media:

- Cada wallet tiene **un voto gratis** por temporada en cada ranking, y lo puede **mover** respetando la espera (7 días, provisional).
- Los votos extra son **pagados**: el voto número *n* cuesta `unidad × (n-1)²` y queda fijo toda la temporada.
- Hay un **tope de 10 votos pagados** por wallet, ranking y temporada.
- **El orden sale solo de los votos gratis** (decidido el 27 de diciembre de 2026). Los pagados, los Empujones, salen en su propia tabla y no mueven lugares.
- Un ranking **archivado** no recibe votos desde que se archiva; si alguien paga igual, la hoja le dice que el ranking ya fue archivado. Su tema se despide del ranking general con una cuenta atrás que empieza en ese momento ([PORTADA.md](PORTADA.md)).

Las reglas las aplica el lector (`indexer/voteranking_indexer/engine.py`); los valores viven en `paradigma.py` y se cambian con variables de entorno. Cada temporada guarda sus reglas al abrirse y las conserva: un cambio en el entorno solo vale para las temporadas que se abran después. Detalle y ejemplos en [DATOS_EN_RED.md](DATOS_EN_RED.md), secciones 4 y 4.9.

## 2. El recorrido del fan

1. **Explora sin wallet.** La página de un ranking muestra "Vota" arriba, con la tabla de la temporada y un botón por candidato.
2. **Toca Votar.** Sube una hoja desde abajo (en el celular) con tres pasos: elegir, firmar, confirmar.
3. **Elige.** La hoja solo ofrece lo que esa wallet puede hacer con ese candidato: dar su voto gratis; moverlo aquí (o cuánto falta para poder); sumar un Empujón, con su precio y cuántos le quedan. Antes del botón dice qué hace y qué no: es apoyo pagado, sale en su tabla y no cambia el ranking.
4. **Firma.** En el celular, un botón abre Xaman; en la computadora se muestra un código QR. Primer tiempo de la fiesta: un destello y dos notas.
5. **Se confirma.** La web pregunta al lector por ese pago (`/votes/{cadena}/{tx}`; con Clean Count encendido, con la sesión de su dueño). Segundo tiempo: la guirnalda del disfraz puesto (docs/DISFRACES.md), tres oleadas de papel y listones, cohetes, fanfarria, vibración y el sello "Voto confirmado". La tabla se reacomoda sola. Si el pago no contó, la hoja dice por qué. Tras un Empujón dice "Empujón confirmado" y cuántos lleva el candidato, sin lugar ni ventaja, porque no los cambia.
6. **Comparte.** "Compartir" abre el menú del celular con la imagen, o los botones de las redes y "Copiar enlace", todos con un enlace a `/vote/…`, que lleva la imagen "Voté por X" (ver `COMPARTIR.md`).

Mientras tanto la hoja dice en qué va el voto y a quién le toca, y si se cierra, una tira en la página lo sigue: [FASES_DEL_VOTO.md](FASES_DEL_VOTO.md).

Quien nunca ha usado una wallet tiene la guía en `/guide/wallet`.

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
| Un enlace que abre la hoja con el candidato ya elegido, sin firmar ([AGENTES.md](AGENTES.md), sección 3) | `frontend/lib/votoPreparado.ts` |
| Fiesta en dos tiempos | `frontend/lib/celebrate.ts`, `frontend/lib/sound.ts` |
| Página e imagen para compartir | `frontend/app/[lang]/vote/[topic]/[candidate]/` |
| Guía para crear la wallet de prueba | `frontend/app/[lang]/guide/wallet/page.tsx` |
| Veredicto de un pago y tope de pagados | `indexer/voteranking_indexer/store.py`, `engine.py`; pruebas en `indexer/tests/test_voto.py` |

## 5. Accesibilidad

- La hoja es un diálogo nativo: atrapa el foco, se cierra con Escape y devuelve el foco al botón que la abrió.
- Al abrir la hoja y en cada cambio de paso, el foco va al título, así el lector de pantalla lo anuncia y el teclado nunca se queda en un botón que ya no existe.
- El paso ya hecho lleva una palomita además del color.
- Botones de al menos 44 píxeles; todo se puede hacer con teclado.
- Con las animaciones en pausa (por el botón de la cabecera o por "reducir movimiento" del sistema) no hay confeti, guirnalda ni vibración: quedan el sonido (si está encendido) y el sello fijo.
- El sonido empieza encendido, por ahora, y se apaga con el botón de la cabecera ([SONIDO_Y_ANIMACION.md](SONIDO_Y_ANIMACION.md)).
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

## 8. Las fiestas grandes

El 21 de diciembre de 2026 se pidió que las fiestas y las piñatas crecieran diez veces, se vieran más saturadas y duraran más. Se ven todas, con su botón, en la página de prueba **`/parties`** (en cada idioma: `/en/parties`, `/es/parties`…); la piñata del teatro, en **`/theater`** y en la portada.

### Cuánto crecieron

| Fiesta | Antes | Ahora |
|---|---|---|
| Voto gratis confirmado | 220 piezas, 3.2 s | unas 3,900 piezas, 5.2 s |
| Voto pagado más grande | 600 piezas, 5.2 s | unas 13,000 piezas, 8.2 s |
| 1 · Primera guirnalda | 130, 4 s | unas 1,400, 6 s |
| 2 · Redoble | 298, 6 s | unas 3,600, 8.4 s |
| 3 · Faroles y cohetes | 318, 9 s | unas 6,000, 12 s |
| 4 · Sale la marimba | 476, 13.6 s | unas 7,800, 17 s |
| 5 · La feria | 704, 20.6 s | unas 13,700, 25 s |
| 6 · Verbena mayor | 1,158, 31.5 s | unas 24,000, 37 s |
| 7 · La gran piñata (la máxima) | 1,742, 11.2 s | unas 27,000, 14.8 s, con el cielo más lleno de todas |

`lib/fiesta/fiesta.test.ts` vigila que cada una traiga al menos diez veces lo de antes, dure más y supere a la anterior.

### Cómo se ajusta la intensidad

Todo está en `frontend/lib/fiesta/ajustes.ts`:

- `intensidad`: multiplica todas las piezas. `1` es lo de hoy, `0.5` la mitad, `1.5` una y media.
- `ligera`: qué parte queda en la calidad "ligera" (un décimo, como eran antes).
- `NIVELES`: cuánto se dibuja en un equipo rápido, medio o modesto.

### Cómo está hecho

- **Ráfagas** (`lib/fiesta/rafagas.ts`): una fiesta es una lista de puñados de piezas (papel, listones, chispas, humo, anillos). Cada pieza vuela con una fórmula: la misma hora da siempre el mismo lugar.
- **Motor** (`lib/fiesta/motor.ts`): la tarjeta gráfica (WebGL) dibuja miles de piezas de una vez. Donde no hay WebGL, un dibujo en 2D saca hasta 700 por cuadro. No se agregó ninguna dependencia, y nada de esto se descarga hasta que hace falta.
- **Afloja sola**: empieza según el equipo, mide sus propios cuadros y, si no alcanza, baja a la mitad, a la cuarta parte o (sin tarjeta gráfica) a la séptima, con piezas más grandes, para seguir viéndose llena.
- **Encima de todo**: el lienzo va en la capa superior del navegador. Antes la fiesta quedaba escondida detrás de la hoja del voto.
- Un toque o Escape la termina; ese Escape no cierra la hoja del voto, el siguiente sí. En pausa no sale nada; las calidades "ligera" y "quieta" del teatro valen para todas.

### Destellos

WCAG 2.3.1 pide no pasar de tres destellos por segundo en un área grande. Los destellos grandes se separan solos (`espaciaDestellos`) y una prueba lo cuida. Medidas propias, cuadro por cuadro, el 21 de diciembre de 2026: ningún destello de pantalla completa, y ninguna zona de 10° del campo visual destella entera más de dos veces por segundo. En manchas de 1°, el área que parpadea más de tres veces por segundo queda en 24% o menos del campo en las siete fiestas y las del voto. Lo que no cubre esa medida:

- El papel que cruza rápido sí cambia mucho la luz punto por punto, como en cualquier lluvia de confeti.
- En el duelo del teatro, antes de que reviente la piñata, los dos medallones van y vienen con cada golpe: ahí el área que cambia llega a 49%. Ya era así antes de crecer.
- No es una herramienta certificada (PEAT o el análisis Harding). Conviene pasar una antes de salir de la alpha.

### Lo que se cuelga de la fiesta (puntos 41 y 42)

- `celebrateConfirmed()` y las demás de `lib/celebrate.ts` devuelven una promesa que se cumple cuando la fiesta termina: `"completa"`, `"cortada"` (la persona la cerró) o `"quieta"` (sin animación). **Tu cinta (Your Ribbon)** entra ahí ([CINTA.md](CINTA.md), sección 5).
- Cada guion trae `momentos` (`lib/fiesta/voto.ts`): a qué segundo entra **el avatar** y a cuál **su premio**. Ya están construidos: [MOMENTO_DEL_FAN.md](MOMENTO_DEL_FAN.md). Los cañones salen de las orillas y dejan el centro libre para ellos.
- Con `"quieta"` y `"cortada"` el avatar, el premio y el Ribbon se muestran igual, sin moverse: son información, no adorno.
- `celebrateConfirmed(fuerza, true)` saca la versión breve: cuatro segundos y la mitad del papel, para quien ya votó varias veces hoy.

