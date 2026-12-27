# El arte de cada voto

> Escrito el 25 de diciembre de 2026. **Apagado por omisión.** Encenderlo para todos cambia lo que queda escrito en la red con cada voto: es una decisión de Juan.

Cada voto es un pago de XRPL con una nota que dice para quién es. Todas las notas de un pago pueden pesar hasta 1,024 bytes, y la del voto usa menos de 100. Juan pidió el 25 de diciembre usar ese espacio que ya se paga: *"la política del proyecto busca siempre usar más los recursos, usarlos cabalmente en sus límites máximos"*, con arte *"temático del voto"*, y que *"se llene el contenido potencial, con calidad"*.

Lo que se hizo: cada voto lleva una **segunda nota**, de puro texto, con el candidato dibujado con las letras de su nombre.

> Encima de esto va una prueba aparte, también apagada: el mismo arte con un QR hacia la web, escrito de dos formas ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)).

```
         I voted for Octopus
   What is the most amazing animal?
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
               ,,OCTO,,
            ,PUSOCTOPUSOC,
   \,`     TOP===USOCTOPUSO
          CTO;;PUSOCTOPUSOCT
         ,OPUSOCTOPUSOCTOPUS,     ")
         OCTOPUSOCTOPUSOCTOPU
         SOCT@@%OPUSOC%@@TOPU
         _SOC@_ ]TOPU[ _@SOC_
     TOPUSOCTOPUSOCTOPUSOCTOPUSOC
   TOPU"`  SOCTOPUSOCTOPUSO  `"CTOP
 ,USO    ,CTOPUSOCTOPUSOCTOP,    USO;
 CTO    PUSO CTOPUSOCTOPU SOCT    OPU
 SOC ,~TOP  USO CTOPUS OCT  OPU   SOC
 "TOP%=US   OCT OPUSOC TOP   USOCTOP"
  `USOCT    OPU  SOCT  OPU    SOCTO`
     `PUS  OCTO  "PU'  SOCT  OPU`
      `SOCTOPUSO,    ,CTOPUSOCT`
        `OP"  USOCTOPUSO  "CT`
                 "  "
 Three hearts, eight arms that think
for themselves and no bone to hold it
                back.
\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
voteRanking.app  season 1  2026-12-25
```

Ese texto pesa 891 bytes. Con la nota del voto, el pago lleva 977 de los 1,024 que admite la red.

> El apoyo no es un voto y no lleva este arte: lleva un dibujo de gracias, igual para todos ([APOYO.md](APOYO.md#el-dibujo-de-gracias)).

## 1. Las reglas

1. **El conteo no cambia.** El lector solo lee la nota `voteRanking/v2` (`memo.py`), que va primero y no se toca. La del arte (`voteRanking/art/v1`) la ignora. Un pago que solo trae arte no es un voto.
2. **El voto nunca falla por el arte.** Si la pieza no existe, no cabe, no es ASCII o algo se rompe al armarla, el voto se pide sin ella (`arte.py`, `WalletRequests._art`). La temporada del sello se recuerda diez minutos: el arte no le suma una consulta a cada voto. Armar la nota tarda unas 7 millonésimas de segundo.
3. **Solo piezas nuestras.** Salen de los dibujos propios del sitio y de los textos del catálogo, hechas de antemano (`herramientas/arte`). Nunca texto libre de los fans.
4. **Solo Testnet**, como todo lo demás por ahora.
5. **Apagado hasta que alguien lo encienda** (sección 4).

## 2. Por qué es texto de 38 letras de ancho

La primera idea era guardar el dibujo comprimido, en tonos. Se cambió al leer el código público de Xaman (versión 5.5.0), porque el fan ve cada nota **antes de firmar**:

- Una nota que es texto se enseña tal cual, con letra de ancho fijo (Ubuntu Mono Bold) y sin límite de renglones.
- Una nota que no es texto válido sale como un muro de letras y números (su hexadecimal).
- En el teléfono de Juan caben unas 44 letras por renglón; en un iPhone, unas 40. Por eso cada pieza mide 38.
- Xaman no le agrega notas al pago que firma. Su comisión de servicio, cuando la cobra, va en otro pago.

Así el fan ve su dibujo en la pantalla de la firma, en Trove y en cualquier explorador que lea las notas como texto. Solo se usa ASCII imprimible: el explorador oficial convierte cada byte en una letra, sin UTF-8, y además pega los renglones en uno solo, así que ahí se lee bien la primera frase y el dibujo sale corrido.

## 3. Qué lleva una pieza

| Parte | De dónde sale |
| --- | --- |
| `I voted for …` y el título del tema, en inglés | El catálogo. Va primero para que se lea hasta donde el dibujo sale corrido. |
| Banderines `\/\/\/` | La base del sitio: banderines de fiesta y confeti. |
| El retrato | El dibujo propio del candidato (`frontend/public/candidates`). La mancha principal se escribe con las letras de su nombre; cada una de las demás lleva una textura distinta de sus vecinas; las orillas, el signo cuya forma calza mejor. En todo el retrato no hay más letras que las del nombre. |
| El lema | La descripción del candidato en el catálogo. |
| Más banderines y el sello | Los pone el servidor al pedir la firma: los banderines llenan lo que sobra, y el sello dice `voteRanking.app`, la temporada y la fecha (UTC). |

Los 82 que no tienen dibujo propio (57 candidatos y las 25 categorías) llevan **su nombre en letras grandes dentro de un marco**, cada letra grande escrita con su propia letra. Una palabra de más de nueve letras no cabe y se parte por donde se oye (CRYPTO-GRAPHY).

Las piezas siguen la base del sitio y no llevan símbolos de una temporada: el 23 de diciembre Juan eligió que el papel picado salga solo con Verbena (*"Que cambie"*, [DISFRACES.md](DISFRACES.md)), y un voto se queda escrito para siempre.

Juan eligió este estilo el 25 de diciembre (*"Sí, ese estilo"*) y vio la lámina de avance (*"si es bueno"*).

## 4. Cuánto cabe y cuánto llena

La red mide las notas ya serializadas: cada nota con su envoltura (2 bytes) y, por cada campo, su marca, su largo y sus datos. Pasarse de 1,024 es perder el pago (*"The memo exceeds the maximum allowed size"*). La regla está en el código público de la red (`isMemoOkay`, en `STTx.cpp`) y `arte.memos_size` la repite; una prueba la compara con el codificador oficial.

- La nota del voto pesa 20 bytes más su texto: de 47 a 92, contando los 8 que se suman cuando el voto se mueve.
- La del arte pesa 24 bytes más su texto. Al texto le quedan entre 907 y 952 bytes, según el tema y el candidato.
- Hay una pieza para cada uno de los 393 votos posibles, hecha a la medida de su espacio. La que menos llena usa el 93% y en promedio llenan el 99%. La nota más pesada llega justo a 1,024.
- `best-editor/vs-code` es la única pieza sin lema: su nombre ocupa tres renglones de letras grandes.

`indexer/tests/test_arte.py` revisa que cada voto posible tenga su pieza, que quepa también al mover el voto y que el llenado no baje del 92%.

## 5. Cómo se enciende

Con la variable `VR_ARTE_DEL_VOTO` del lector, en Render:

| Valor | Qué pasa |
| --- | --- |
| vacía o sin poner | Apagado: los votos van como hasta hoy. |
| una o varias wallets, separadas por comas | Solo los votos de esas wallets llevan arte. Sirve para verlo en un teléfono antes de abrirlo. |
| `1` | Todos los votos llevan arte. |

No está en `render.yaml` a propósito: cada cambio de ese archivo hace que Render vuelva a aplicar sus valores. Solo hay arte cuando el servidor pide las firmas (`VR_XAMAN_API_SECRET`, [CUENTA.md](CUENTA.md)); por el camino viejo, en el que el navegador arma el pago, los votos van sin arte.

Para probarlo en un teléfono: poner ahí la wallet de prueba, esperar a que Render reinicie el lector y votar. Xaman enseña el dibujo antes de firmar y Trove lo enseña después.

## 6. Dónde se ve

- **En Xaman, al firmar:** la segunda nota, debajo de la del voto.
- **En Trove:** cada voto con pago tiene "See the art in this vote" (`components/ArteDelVoto.tsx`), solo para las cuentas cuyos votos llevan arte (`account.vote_art` en `/jury-room/me`). El navegador no le pregunta a la red: se lo pide al lector, en `GET /votes/{chain}/{tx}/art`. El lector lo lee de la cadena una vez, solo de pagos que ya contó o rechazó como votos, y lo recuerda en memoria. Para un lector de pantalla el dibujo es una imagen con su descripción.
- **En un explorador:** como cualquier nota del pago.

## 7. Cómo se rehacen las piezas

Con `herramientas/arte` (su [README](../herramientas/arte/README.md)), a mano, cuando cambie el catálogo o un dibujo. El resultado es `indexer/voteranking_indexer/arte_del_voto.json` y se sube en un PR. Un candidato nuevo sin pieza vota sin arte hasta entonces.

## 8. Lo que falta comprobar

- **Xaman en un teléfono de verdad:** que el ancho alcance, que respete los saltos de renglón y cómo se ve con el tema claro. Lo que se sabe sale de su código y de una captura del teléfono de Juan.
- **Un pago de verdad en Testnet con las dos notas**, y cómo lo enseña cada explorador. Desde donde se armó esto no se alcanza Testnet.
- Con muchas notas largas, la pantalla de la firma se hace más alta: el botón para firmar queda al final.
