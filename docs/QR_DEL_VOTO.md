# El QR dentro de cada voto

> Escrito el 26 de diciembre de 2026 como una prueba de dos formas. **El 28 de diciembre Juan eligió una: el QR en bits.** Sigue **apagado por omisión, y solo en Testnet**. Va encima del [arte de cada voto](ARTE_DEL_VOTO.md). Encenderlo y abrirlo a más wallets son decisiones de Juan.

Juan pidió el 26 de diciembre un QR hacia la web del proyecto dentro de cada voto: *"si un qr incluido donde quepa hacia la web de nuestro proyecto"*, para *"darle entidad a los enlaces hacia la red de forma manifiesta"*. Había dos formas de escribirlo y propuso probarlas: *"si probamos los 2 un tiempo telemetramos y con datos nos decantamos con lo mas funcional?"*. Para el QR pintado eligió el color: *"usa el fondo cempasuchil"*.

**Cómo terminó la prueba.** El 28 de diciembre Juan votó con la prueba encendida para su wallet (best-fruit, Banana) y le tocó el QR en letras. En su Xaman, en Android, salió deforme: los medios bloques y los espacios no miden lo mismo, y un lector de programa (OpenCV) no pudo leerlo en la captura. Ese mismo día eligió quedarse con una sola forma, la del retrato grande y el QR chico sobre cempasúchil: *"Sí, solo esa"*. Es la forma en bits.

Desde entonces **todo voto con QR lo lleva en bits**. La forma en letras ya no se escribe, pero no se puede borrar lo que quedó en la red: ese voto se sigue leyendo y Trove lo sigue enseñando (sección 7).

## 1. Cómo va el QR

El QR mide 21 x 21 cuadritos, el tamaño más chico que existe, y lleva a `voteranking.app/B`.

- **Viaja en una tercera nota del pago**, `voteRanking/qr/v1`: sus 441 cuadritos, un bit cada uno, renglón por renglón (56 bytes; con su envoltura, 79).
- **El arte es el de siempre**, en su nota `voteRanking/art/v1`, de puro texto: el retrato casi entero, con dos renglones menos que sin QR, y su lema.
- **Se ve como QR donde alguien lo pinta**: en Trove. En la wallet, al firmar, la tercera nota son letras y números.

Así va la nota del arte (Banana), y aparte la del QR:

```
          I voted for Banana
       What is the best fruit?
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
                    =
                   ;,,
   ,             =@@@@@           ,
,BANAN,         @@@@@@@        ,ABA"N;
ANA"BANAN,     ,@@@@@@@     ,ABAN=;ANA
 BANANABANANA,,]@@@@@@@,,BANANABANANA
   ...doce renglones más de retrato...
It comes in its own wrapper and never
 lets you down. The lunchbox's loyal
               friend.
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
voteRanking.app  season 1  2026-12-28
```

**Por qué la dirección va en mayúsculas.** Un QR tiene un alfabeto corto, de mayúsculas, números y unos signos, que ocupa menos. `HTTPS://VOTERANKING.APP/B` mide 25 letras, justo lo que cabe en un QR de 21 x 21. Con una letra más, o en minúsculas, el QR crece a 25 x 25.

**Por qué lleva a `/B` y no a la portada.** Para saber qué visitas trajo el QR (sección 5). `/B` no es una página: manda a la portada.

## 2. Las reglas

Las del arte siguen igual, y hay una más:

1. **El conteo no cambia.** El lector solo lee la nota `voteRanking/v2`, que va primero y no se toca.
2. **El voto nunca falla por esto.** Si la pieza no existe, no cabe o algo se rompe, el voto se pide con el arte de siempre si esa wallet lo tiene encendido, y si no, solo (`WalletRequests._art`).
3. **Solo piezas nuestras**, hechas de antemano. Nada escrito por fans.
4. **Solo Testnet.**
5. **El QR solo puede llevar a voteranking.app.** Al arrancar, el lector lee el QR del archivo (`qr_del_voto.read_url`) y, si no dice `HTTPS://VOTERANKING.APP/...`, no se usa. Al leer un voto de la cadena para Trove, solo devuelve un QR idéntico al nuestro: Trove nunca pinta un QR que lleve a otro lado, aunque alguien lo escriba en su propio pago.
6. **Apagado hasta que alguien lo encienda** (sección 4).

## 3. Cuánto cabe y cuánto llena

Las notas de un pago no pasan de 1,024 bytes entre todas ([ARTE_DEL_VOTO.md](ARTE_DEL_VOTO.md), sección 4). Hay una pieza para cada uno de los 393 votos posibles (`indexer/voteranking_indexer/arte_del_voto_qr.json`):

| | Notas juntas, de 1,024 | El texto del arte |
| --- | --- | --- |
| Arte sin QR | de 961 a 1,024; en promedio 1,011 | de 907 a 952 bytes libres |
| Arte con QR | de 953 a 1,024; en promedio 1,012 | de 786 a 873 bytes, más los 79 de la nota del QR |

- El retrato bueno baja de 17 renglones a 15 como mínimo. Siete nombres largos sin dibujo propio (Visual Studio Code y seis categorías) ya no caben en letras grandes: van en mayúsculas espaciadas dentro del mismo marco.
- El QR usa el dibujo que elige la librería: en bits todos pesan lo mismo, 56 bytes.

`indexer/tests/test_qr_del_voto.py` revisa que cada voto tenga su pieza, que quepa también al mover el voto, cuánto llena y que el tamaño sea el que da el codificador oficial de la red.

## 4. Cómo se enciende

Con la variable `VR_QR_DEL_VOTO` del lector, en Render. No está en `render.yaml`, igual que la del arte. **A quién le toca no cambió** al elegir la forma: hoy es solo la wallet de prueba de Juan, y abrirlo a los demás es otra decisión suya.

| Valor | Qué pasa |
| --- | --- |
| vacía o sin poner | Apagado: nada cambia. |
| una o varias wallets, separadas por comas | Los votos de esas wallets llevan el arte con su QR en bits. |
| `1` | Todos los votos lo llevan. |

- **No hace falta encender también el arte.** Una wallet con QR lleva su arte aunque `VR_ARTE_DEL_VOTO` esté vacía. Si las dos la nombran, gana el QR.
- Como el arte, solo va cuando el servidor pide las firmas (`VR_XAMAN_API_SECRET`).
- **Quien entra votando** (su primer voto, con una sola firma, [CUENTA.md](CUENTA.md)) no está en ninguna lista: su wallet no se conoce hasta que firma. Ese voto lleva QR solo cuando va para todos.

## 5. Qué se mide

Con la [medición propia](MEDICION.md) de siempre: solo de quien dijo que sí, sin IP ni wallet, borrada a los 90 días. **No hay eventos propios ni cambios en la base**: los mismos eventos llevan la forma del QR al final de su detalle. Con una sola forma, ese final ya no compara dos: distingue los votos con QR de los demás.

| Evento | Detalle en un voto con QR | Qué dice |
| --- | --- | --- |
| `vote_open` | `qr-bits` | La solicitud de firma quedó lista, con QR. (Sin detalle sigue siendo "se abrió la hoja de voto".) |
| `vote_signed` | `free-bits`, `move-bits`, `paid-bits` | Se firmó. |
| `vote_failed` | `cancelled-bits`, `late-bits`, `rejected-bits`, `error-bits` | No llegó, y en qué paso. |
| `vote_free` / `vote_paid` | `free-bits`, `paid-bits` | La cadena lo confirmó. |
| `page_view` | ruta `/B` | Alguien llegó por el QR de un voto. |

Los votos sin QR se miden como siempre, sin ese final. Una consulta que busque `detail = 'free'` no ve los votos con QR: hay que usar `detail LIKE 'free%'`. Lo que se midió con las letras mientras duró la prueba (`-letters`, ruta `/A`) sigue en la base hasta que cumpla sus 90 días.

**La visita por QR.** `voteranking.app/B` manda a la portada, en el idioma de quien llega ([IDIOMAS.md](IDIOMAS.md)), con una marca (`?qr=b`, `middleware.ts`). La página la aparta en memoria, limpia la dirección y, si la persona ya aceptó la medición o la acepta en esa visita, cuenta una vista de la página `/B`. Si no acepta, no se cuenta ni se guarda nada. **`/A` sigue funcionando igual**: es la dirección del QR en letras que quedó escrito en la red.

Para leerlo en Neon:

```sql
-- Votos con QR: cuántas solicitudes quedaron listas, cuántas se firmaron y cuántas se cancelaron
SELECT right(detail, position('-' in reverse(detail)) - 1) AS forma,
       count(*) FILTER (WHERE name = 'vote_open')   AS listas,
       count(*) FILTER (WHERE name = 'vote_signed') AS firmadas,
       count(*) FILTER (WHERE name = 'vote_failed' AND detail LIKE 'cancelled-%') AS canceladas
FROM measure_events
WHERE detail ~ '-(letters|bits)$'
GROUP BY 1;

-- Visitas que trajo el QR
SELECT path, count(*) AS vistas, count(DISTINCT visitor_hash) AS visitantes
FROM measure_events WHERE name = 'page_view' AND path IN ('/A', '/B') GROUP BY path;
```

Que un voto lleva QR también queda en la cadena, con o sin permiso de medición: el pago trae una nota `voteRanking/qr/v1`.

### Lo que estos datos no dicen

- **Quién escanea al firmar.** En ese momento el QR está en el mismo teléfono que lo escanearía, y en la wallet ni siquiera se ve como QR.
- **Mucho, con pocos fans.** Con los primeros invitados los números serán chicos, y solo cuentan quienes aceptaron la medición.
- **Una ventaja por la visita.** El QR se ve pintado en Trove, que solo enseña los votos propios. Mientras no salga en algo que se comparta, casi nadie más lo verá: las visitas por `/B` serán pocas.

## 6. Dónde se ve

- **En Xaman, al firmar.** La segunda nota es el arte, de puro texto. La tercera, el QR, sale como renglones de letras y números. No se ha visto en un teléfono (sección 9).
- **En Trove**, en "See the art in this vote" (`components/ArteDelVoto.tsx`): el dibujo grande y, debajo, **el QR chico pintado con cuadritos de verdad, del color de la tinta sobre fondo cempasúchil**, con un letrero a su lado: "Scan to open", "voteRanking.app" y "Painted from the QR note written with this vote." El QR lleva dos cuadritos de aire a cada lado y no baja de 132 px de lado, que son cuadritos de más de 5 px; en un celular de 360 px de ancho el QR y su letrero caben lado a lado. El lector le dice que el voto trae QR y le pasa sus bytes (`GET /votes/{chain}/{tx}/art`, campo `qr`).
- **En un explorador**, como cualquier nota.

## 7. La forma en letras, que ya no se escribe

Mientras duró la prueba, los votos de la wallet de Juan alternaban dos formas. La otra era `letters`:

- El QR iba **dentro del texto del arte**, dibujado con medios bloques (`▀ ▄ █`): once renglones de 21 letras, a la derecha de un retrato chico de 15 x 11, sin lema. Ocupaba 549 bytes.
- El arte dejaba de ser solo ASCII, así que viajaba en otra nota: `voteRanking/art/v2`.
- Llevaba a `voteranking.app/A`.

**Por qué se descartó.** Se veía como QR en la wallet solo si la wallet dibuja los medios bloques del mismo ancho que las demás letras. La letra de Xaman (Ubuntu Mono Bold) trae el bloque lleno `█` y no los medios bloques: los pone otra letra del teléfono. En el Xaman de Juan salieron de otro ancho y el QR quedó deforme.

**Lo que se conserva, y por qué.** Hay un voto escrito así en Testnet (28 de diciembre de 2026, best-fruit, Banana), y lo escrito en la red no se cambia:

- El lector **lo sigue leyendo**: reconoce la nota `voteRanking/art/v2` por los renglones de ese QR, que siguen en el archivo de piezas (`letters.rows`), y le dice a Trove dónde está el QR.
- **Trove lo sigue pintando** en el lugar exacto que ocupan sus letras, con cuadritos de verdad sobre cempasúchil, sin depender de cómo dibuje cada letra los medios bloques.
- **`voteranking.app/A` sigue abriendo la portada.**
- Sus pruebas usan el texto de ese voto tal como quedó (`indexer/tests/test_qr_del_voto.py`, `frontend/lib/pruebas/votoEnLetras.ts`).

Lo que se quitó: armar notas con esa forma, alternar entre las dos y las 393 piezas en letras, que ya no hacían falta. Testnet se reinicia de vez en cuando y borra lo escrito; cuando ese voto ya no exista, la lectura de `letters` se puede quitar también.

## 8. Cómo se rehacen las piezas

Con `herramientas/arte/arma_qr.py` (su [README](../herramientas/arte/README.md)), a mano, cuando cambie el catálogo, un dibujo o la dirección del QR. Necesita lo mismo que el taller del arte y además `qrcode`. Un candidato nuevo sin pieza vota con el arte de siempre, o sin arte.

## 9. Lo que falta comprobar

- **Un voto de verdad con el QR en bits.** El único voto con QR que se ha firmado llevaba letras. Falta ver en Xaman cómo sale la tercera nota y cuánto crece la pantalla de la firma, y en Trove, el QR pintado de un voto real.
- **Una cámara de verdad.** Las lecturas se hicieron con dos lectores de programa (ZXing y OpenCV) sobre 24 fotos simuladas del QR pintado como en Trove: 24 y 23 de 24.
- **Un pago con tres notas en cada explorador.**
- **Trove en un navegador.** Sus pruebas de navegador corren solo en GitHub (`navegador-cuenta/estado.test.ts`, `navegador/qr.test.ts`) y guardan capturas.

## 10. Lo que no se hizo, y lo que decide Juan

- **Abrirlo a más wallets o a todos.** Hoy es solo su wallet de prueba.
- **La tarjeta del voto con su QR.** Es donde otros lo verían. No está hecha.
- **Los nombres** `voteRanking/qr/v1` y la dirección `/B` nacieron para la prueba. En Testnet nada queda para siempre: la red se reinicia y lo borra. Lo que se escriba en Mainnet sí, y un QR escrito ahí obliga a mantener viva la dirección a la que lleva. Antes de Mainnet conviene decidir si el QR lleva a `/B` o a otra dirección.

## 11. Código

- Lector: `indexer/voteranking_indexer/qr_del_voto.py`, las piezas en `arte_del_voto_qr.json`, la forma en `xaman.py` (`_art`, `vote_qr` en la respuesta), la lectura en `api.py`, el interruptor en `config.py`. Pruebas: `tests/test_qr_del_voto.py`.
- Sitio: `frontend/lib/qrDelVoto.ts` (con pruebas), `components/ArteDelVoto.tsx`, `components/VoteSheet.tsx` (la forma en lo que se mide), `components/Medicion.tsx` y `middleware.ts` (la llegada por QR).
- Taller: `herramientas/arte/qr.py` y `arma_qr.py`.
