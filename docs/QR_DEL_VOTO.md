# La prueba del QR dentro de cada voto

> Escrito el 26 de diciembre de 2026. **Apagada por omisión, y solo en Testnet.** Va encima del [arte de cada voto](ARTE_DEL_VOTO.md). Encenderla, abrirla a la alpha y elegir al final una de las dos formas son decisiones de Juan.

Juan pidió el 26 de diciembre un QR hacia la web del proyecto dentro de cada voto: *"si un qr incluido donde quepa hacia la web de nuestro proyecto"*, para *"darle entidad a los enlaces hacia la red de forma manifiesta"*. Hay dos formas de escribirlo y cada una gana en algo distinto, así que propuso probarlas: *"si probamos los 2 un tiempo telemetramos y con datos nos decantamos con lo mas funcional?"*. Para el QR pintado eligió el color: *"usa el fondo cempasuchil"*.

Esto es esa prueba: los votos de las wallets que se indiquen llevan el arte con su QR, **alternando las dos formas**, y lo que se mide dice cómo le va a cada una.

## 1. Las dos formas

El QR es el mismo en las dos: 21 x 21 cuadritos, el tamaño más chico que existe.

| | En letras (`letters`) | En bits (`bits`) |
| --- | --- | --- |
| Cómo viaja | Dentro del texto del arte, dibujado con medios bloques (`▀ ▄ █`): once renglones de 21 letras | En una tercera nota, `voteRanking/qr/v1`: sus 441 cuadritos, un bit cada uno, renglón por renglón (56 bytes) |
| Nota del arte | `voteRanking/art/v2`: texto UTF-8, ya no solo ASCII | `voteRanking/art/v1`, la de siempre |
| Lo que ocupa el QR | De 545 a 603 bytes según el dibujo del QR; el de la prueba, 549 | 79 bytes con su envoltura |
| El retrato | Chico: 15 x 11 letras a la izquierda del QR, sin lema | Casi entero: dos renglones menos que sin QR, con su lema |
| Dónde se ve como QR | Donde se enseñe el texto con letra de ancho fijo: la wallet al firmar y Trove | Solo donde alguien lo pinta: Trove. En la wallet son tres renglones de letras y números |
| A dónde lleva | `voteranking.app/A` | `voteranking.app/B` |

Así va cada una en la nota del arte (Octopus):

```
         I voted for Octopus                       I voted for Octopus
   What is the most amazing animal?          What is the most amazing animal?
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/    \/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
                                                         ,OCTOPU,
                 █▀▀▀▀▀█  █▀ ▄ █▀▀▀▀▀█        .,      ,SOCTOPUSOCTO,
      ,,,        █ ███ █ ▀▄    █ ███ █        ~*     PUS===OCTOPUSOCT
.   OCTOPUS      █ ▀▀▀ █   ▀▀  █ ▀▀▀ █              OPUSOCTOPUSOCTOPUS
   OCTOPUSOC     ▀▀▀▀▀▀▀ █ ▀▄▀ ▀▀▀▀▀▀▀              OCTOPUSOCTOPUSOCTO     \,
  `TOPUSOCTO     ██▀ █▀▀▀▀▄▀▀█▀▀▄▄▄█▄▄              PUSOCTOPUSOCTOPUSO
 ,PUS=OCT=OPU,    █  ▀▄▀▄▄▄█▀  █ ▄                  CTO@@"%PUSO["@@CTO
S` OCTOPUSOC `T    ▀▀  ▀▀▄▀ ▀▀█ ▄    █           ...dieciocho renglones de retrato...
 ,O"PUSOCTO"P,   █▀▀▀▀▀█ █▄▀▄▀█   ▀▀▄      Three hearts, eight arms that think
US` O CTO`P `US  █ ███ █ ▀▀▀▀█  ▀▀ ▀█     for themselves and no bone to hold it
 OCTOP U SOCTO   █ ▀▀▀ █ █   ▄▄ ▀ ▄ ▄█                     back.
  `` "P"U" ``    ▀▀▀▀▀▀▀ ▀▀ ▀  ▀▀ ▀  ▀    \/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
                                           voteRanking.app  season 1  2026-12-26
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
voteRanking.app  season 1  2026-12-26        y aparte, la nota del QR: 56 bytes
```

En letras, el QR lleva un renglón vacío arriba y otro abajo y dos letras vacías a su izquierda: es el aire que un QR necesita alrededor para leerse.

**Por qué las direcciones van en mayúsculas.** Un QR tiene un alfabeto corto, de mayúsculas, números y unos signos, que ocupa menos. `HTTPS://VOTERANKING.APP/A` mide 25 letras, justo lo que cabe en un QR de 21 x 21. Con una letra más, o en minúsculas, el QR crece a 25 x 25 y ya no cabe junto a un retrato.

**Por qué cada forma tiene su dirección.** Para saber cuál QR trajo cada visita (sección 5). `/A` y `/B` no son páginas: mandan a la portada.

## 2. Las reglas

Las del arte siguen igual, y hay una más:

1. **El conteo no cambia.** El lector solo lee la nota `voteRanking/v2`, que va primero y no se toca.
2. **El voto nunca falla por esto.** Si la pieza de esa forma no existe, no cabe o algo se rompe, el voto se pide con el arte de siempre si esa wallet lo tiene encendido, y si no, solo (`WalletRequests._art`).
3. **Solo piezas nuestras**, hechas de antemano. Nada escrito por fans.
4. **Solo Testnet.**
5. **El QR solo puede llevar a voteranking.app.** Al arrancar, el lector lee cada QR del archivo (`qr_del_voto.read_url`) y, si no dice `HTTPS://VOTERANKING.APP/...`, esa forma no se usa. Al leer un voto de la cadena para Trove, solo devuelve un QR idéntico al nuestro: Trove nunca pinta un QR que lleve a otro lado, aunque alguien lo escriba en su propio pago.
6. **Apagada hasta que alguien la encienda** (sección 4).

## 3. Cuánto cabe y cuánto llena

Las notas de un pago no pasan de 1,024 bytes entre todas ([ARTE_DEL_VOTO.md](ARTE_DEL_VOTO.md), sección 4). Hay una pieza por forma para cada uno de los 393 votos posibles (`indexer/voteranking_indexer/arte_del_voto_qr.json`):

| | Notas juntas, de 1,024 | El texto del arte |
| --- | --- | --- |
| Arte sin QR (hoy) | de 961 a 1,024; en promedio 1,011 | de 907 a 952 bytes libres |
| En letras | de 987 a 1,024; en promedio 1,011 | de 896 a 944 bytes, de los que 549 son el QR |
| En bits | de 953 a 1,024; en promedio 1,012 | de 786 a 873 bytes, más los 79 de la nota del QR |

- **En letras** todas las piezas llevan su retrato de 15 x 11. Ninguna alcanza a llevar el lema. Quien no tiene dibujo propio lleva su nombre entre banderines, en letras chicas.
- **En bits** el retrato bueno baja de 17 renglones a 15 como mínimo. Siete nombres largos sin dibujo propio (Visual Studio Code y seis categorías) ya no caben en letras grandes: van en mayúsculas espaciadas dentro del mismo marco.
- **El dibujo del QR en letras se eligió por su peso.** Un QR se puede dibujar de ocho maneras igual de válidas (sus "máscaras"). Cada letra con tinta pesa 3 bytes y cada hueco 1, así que se usa la que menos tinta lleva: 549 bytes en vez de los 603 de la que elige la librería. El de bits usa el dibujo que elige la librería: ahí todos pesan 56.

`indexer/tests/test_qr_del_voto.py` revisa que cada voto tenga sus dos piezas, que quepan también al mover el voto, cuánto llenan y que el tamaño sea el que da el codificador oficial de la red.

## 4. Cómo se enciende

Con la variable `VR_QR_DEL_VOTO` del lector, en Render. No está en `render.yaml`, igual que la del arte.

| Valor | Qué pasa |
| --- | --- |
| vacía o sin poner | Apagada: nada cambia. |
| una o varias wallets, separadas por comas | Los votos de esas wallets llevan el arte con QR, una vez en letras y otra en bits. |
| `1` | Todos los votos lo llevan. |

- **No hace falta encender también el arte.** Una wallet de la prueba lleva arte con QR aunque `VR_ARTE_DEL_VOTO` esté vacía. Si las dos la nombran, gana la prueba.
- **Cómo alternan.** Cada solicitud de firma de una wallet lleva la forma contraria a la anterior. Si se cancela una solicitud, la siguiente trae la otra forma: sirve para ver las dos sin votar dos veces. El turno vive en la memoria del lector: al reiniciarse, cada wallet vuelve a empezar por la forma que le toca según su dirección, repartidas entre las dos.
- Como el arte, solo va cuando el servidor pide las firmas (`VR_XAMAN_API_SECRET`).
- **Quien entra votando** (su primer voto, con una sola firma, [CUENTA.md](CUENTA.md)) no está en ninguna lista: su wallet no se conoce hasta que firma. Ese voto lleva QR solo cuando la prueba va para todos.

**El orden que se le propuso a Juan:** primero solo su wallet, para ver en su teléfono si Xaman dibuja bien el QR en letras; luego la alpha, por un plazo fijo, midiendo.

## 5. Qué se mide

Con la [medición propia](MEDICION.md) de siempre: solo de quien dijo que sí, sin IP ni wallet, borrada a los 90 días. **No hay eventos nuevos ni cambios en la base**: los mismos eventos llevan la forma en su detalle.

| Evento | Detalle en un voto de la prueba | Qué dice |
| --- | --- | --- |
| `vote_open` | `qr-letters` o `qr-bits` | La solicitud de firma quedó lista, con esa forma. (Sin detalle sigue siendo "se abrió la hoja de voto".) |
| `vote_signed` | `free-letters`, `move-bits`, `paid-letters`… | Se firmó. |
| `vote_failed` | `cancelled-letters`, `late-bits`, `rejected-…`, `error-…` | No llegó, y en qué paso. |
| `vote_free` / `vote_paid` | `free-bits`, `paid-letters`… | La cadena lo confirmó. |
| `page_view` | ruta `/A` o `/B` | Alguien llegó por el QR de esa forma. |

Los votos fuera de la prueba se miden como siempre, sin sufijo. Una consulta que busque `detail = 'free'` no ve los votos de la prueba: hay que usar `detail LIKE 'free%'`.

**La visita por QR.** `voteranking.app/A` manda a la portada, en el idioma de quien llega ([IDIOMAS.md](IDIOMAS.md)), con una marca (`?qr=a`, `middleware.ts`). La página la aparta en memoria, limpia la dirección y, si la persona ya aceptó la medición o la acepta en esa visita, cuenta una vista de la página `/A`. Si no acepta, no se cuenta ni se guarda nada.

Para leerlo en Neon:

```sql
-- De cada forma: cuántas solicitudes quedaron listas, cuántas se firmaron y cuántas se cancelaron
SELECT right(detail, position('-' in reverse(detail)) - 1) AS forma,
       count(*) FILTER (WHERE name = 'vote_open')   AS listas,
       count(*) FILTER (WHERE name = 'vote_signed') AS firmadas,
       count(*) FILTER (WHERE name = 'vote_failed' AND detail LIKE 'cancelled-%') AS canceladas
FROM measure_events
WHERE detail ~ '-(letters|bits)$'
GROUP BY 1;

-- Visitas que trajo cada QR
SELECT path, count(*) AS vistas, count(DISTINCT visitor_hash) AS visitantes
FROM measure_events WHERE name = 'page_view' AND path IN ('/A', '/B') GROUP BY path;
```

La forma de cada voto firmado también queda en la cadena, con o sin permiso de medición: el pago trae una nota `voteRanking/art/v2` (letras) o `voteRanking/qr/v1` (bits).

### Lo que estos datos no dicen

- **Si el QR en letras salió bien dibujado en cada teléfono.** Eso solo lo ve quien firma. La letra de Xaman (Ubuntu Mono Bold) trae el bloque lleno `█` y no los medios bloques `▀ ▄`: los pone otra letra del teléfono, que puede medir distinto. Por eso el primer paso es el teléfono de Juan.
- **Quién escanea al firmar.** En ese momento el QR está en el mismo teléfono que lo escanearía.
- **Mucho, con pocos fans.** Con los 10 a 20 de la alpha los números serán chicos, y solo cuentan quienes aceptaron la medición.
- **Una ventaja por la visita.** Fuera de la wallet, el QR se ve en Trove, que solo enseña los votos propios. Mientras no salga en algo que se comparta, casi nadie más lo verá: las visitas por `/A` y `/B` serán pocas con cualquiera de las dos formas.

## 6. Dónde se ve

- **En Xaman, al firmar.** En letras, dentro de la segunda nota. Con el tema oscuro queda en negativo (claro sobre oscuro), que no todos los lectores leen. En bits, la tercera nota sale como tres renglones de letras y números.
- **En Trove**, en "See the art in this vote" (`components/ArteDelVoto.tsx`). Trove pinta el QR con cuadritos de verdad, del color de la tinta sobre **fondo cempasúchil**, en las dos formas: en letras, en el lugar exacto que ocupan sus letras, sin depender de cómo dibuje cada letra los medios bloques; en bits, debajo del dibujo. El lector le dice qué forma trae el voto y dónde está el QR (`GET /votes/{chain}/{tx}/art`, campo `qr`).
- **En un explorador**, como cualquier nota. El explorador oficial pega los renglones en uno: ahí el QR en letras no se ve como QR.

## 7. Cómo se rehacen las piezas

Con `herramientas/arte/arma_qr.py` (su [README](../herramientas/arte/README.md)), a mano, cuando cambie el catálogo, un dibujo o la dirección del QR. Necesita lo mismo que el taller del arte y además `qrcode`. Un candidato nuevo sin pieza vota con el arte de siempre, o sin arte.

## 8. Lo que falta comprobar

- **Xaman en un teléfono de verdad**, con las dos formas: cómo dibuja los medios bloques, el interlineado, el tema claro y cuánto crece la pantalla de la firma.
- **Una cámara de verdad.** Las lecturas se hicieron con dos lectores de programa (ZXing y OpenCV) sobre 24 fotos simuladas por imagen: el QR en letras como texto, 24 de 24 con ZXing en tema claro y en oscuro solo aceptando negativos (OpenCV: 17 y 0); pintado como en Trove, de 22 a 24 con ZXing y de 14 a 21 con OpenCV según el tamaño de la letra; el de bits pintado, 24 y 23.
- **Un pago de verdad en Testnet** con tres notas, y cómo lo enseña cada explorador.
- **Trove en un navegador.** Sus pruebas de navegador corren solo en GitHub (`navegador-cuenta/estado.test.ts`, `navegador/qr.test.ts`) y guardan capturas.

## 9. Lo que no se hizo, y lo que decide Juan

- **La tarjeta del voto con su QR.** Es donde otros lo verían. No está en esta prueba.
- **Preguntarle al fan, después de votar, si el QR se vio bien.** Sería un toque más y un dato nuevo que medir.
- **El plazo de la prueba, cuántos votos y la regla para elegir.** Sin decidir.
- **Los nombres** `voteRanking/art/v2` y `voteRanking/qr/v1`, y las direcciones `/A` y `/B`: son de la prueba. En Testnet nada queda para siempre: la red se reinicia y lo borra. Lo que se escriba en Mainnet sí, y un QR escrito ahí obliga a mantener viva la dirección a la que lleva.
- Al terminar la prueba queda una forma: la otra se quita del código, con sus piezas.

## 10. Código

- Lector: `indexer/voteranking_indexer/qr_del_voto.py`, las piezas en `arte_del_voto_qr.json`, el turno y la forma en `xaman.py` (`_art`, `vote_qr` en la respuesta), la lectura en `api.py`, el interruptor en `config.py`. Pruebas: `tests/test_qr_del_voto.py`.
- Sitio: `frontend/lib/qrDelVoto.ts` (con pruebas), `components/ArteDelVoto.tsx`, `components/VoteSheet.tsx` (la forma en lo que se mide), `components/Medicion.tsx` y `middleware.ts` (la llegada por QR).
- Taller: `herramientas/arte/qr.py` y `arma_qr.py`.
