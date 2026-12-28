# El Lucky Draw: sorteos de piezas únicas

> Escrito el 27 de diciembre de 2026. **Apagado por omisión, y solo en Testnet.** Encenderlo, crear la wallet de las actas y cualquier cosa que se escriba en la red son decisiones de Juan, cada una con su propio sí.

Juan pidió el 26 de diciembre un sorteo cuyos premios fueran *"assets únicos dentro de la web"*, eligió sus 18 puntos sobre el diseño (`sorteo-de-piezas-unicas.html`, en los archivos del proyecto) y dijo *"constrúyelo ya"*. El 27 eligió tres cosas más: el acta lleva *"lo necesario y en sí mismo una imagen para celebrarlo"*, valen *"solo las del sitio"* y el cierre de temporada son *"dos transacciones"*.

En una frase: cada 3 semanas de seguir algún tema dan un boleto; con una firma en Xaman el fan entra a un sorteo; la huella de un ledger que todavía no existe elige el boleto ganador, y de esa misma huella sale un **Treasure**: un dibujo y una tonada que nadie más tiene.

**El premio no tiene valor económico** (no es dinero, XRP, un token ni un NFT; no se transfiere, no se vende, no se canjea) **y entrar no cuesta nada más que lo que pide la red** (un pago de 1 drop y la comisión). Lo dicen el boleto que firma el fan, el texto que lee en Xaman, la página y los términos.

## 1. Las reglas

| Regla | Valor | De dónde sale |
|---|---|---|
| Boleto | 1 por cada 3 semanas de la temporada en las que siguió algún tema ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)), al cerrar la lista. Seguir uno o tres temas en una semana cuenta igual. Los Boosts no dan boletos | Elección de Juan, 27 de diciembre ("Cada tres semanas"). Antes eran 10 votos propios, y con 8 temas al frente nadie juntaba ni uno |
| Entrar | Una firma por sorteo: un pago de 1 drop a la cuenta del proyecto, con dos notas | Elección de Juan |
| Qué entradas valen | Solo las que nacen de una solicitud del sitio (sección 3) | Elección de Juan, 27 de diciembre |
| Antigüedad | El primer voto contado debe tener 7 días al cerrar la lista | Elección de Juan |
| Mínimo | 5 personas. Con menos, no hay sorteo y nada se acumula | Elección de Juan |
| Una persona | Las wallets con el mismo origen cuentan como una: entra la que firmó primero | Elección de Juan |
| Sancionadas | La wallet expulsada no entra; si ya ganó, su Treasure se retira | Elección de Juan |
| Semanal | Cierra cada lunes a las 00:00 UTC. Cada persona gana, como mucho, uno por temporada | Elección de Juan |
| Cierre de temporada | Un sorteo por tema (un boleto por persona, entre quienes votaron ahí) y la Season Crown (todos los boletos). Se anuncian 14 días antes. Ese lunes no hay semanal | Elección de Juan; los 14 días son de quien lo construyó |
| Ledger de la suerte | El ledger de cierre más 1,000 | Elección de Juan |
| Edad | Desde el sitio solo entran cuentas que dijeron tener 18 o más | **Cautela de quien lo construyó: falta que Juan la confirme** |

Los números viven en `DrawRules` (`indexer/voteranking_indexer/draws.py`). Cada sorteo guarda los suyos al anunciarse y ya no cambian: van escritos en el boleto que firma cada fan.

**Dos supuestos** que conviene que Juan confirme: las semanas que cuentan son las de la temporada en curso, y en el sorteo de un tema cada persona lleva un solo boleto.

## 2. Lo que se escribe en la red

Sigue las tres reglas de uso del ledger ([DATOS_EN_RED.md](DATOS_EN_RED.md), sección 1 bis): cada transacción existe porque alguien hizo algo que vale la pena comprobar, se llena con calidad, no lleva datos personales ni texto libre, y el sitio guarda copia completa.

### La entrada, que firma el fan

Un pago de 1 drop a la cuenta del proyecto con dos notas. La primera es el boleto, lo que se lee al firmar; la segunda dice a qué sorteo entra, y es la que lee el lector.

```
.--------------------------------------.
|  voteRanking  *  LUCKY DRAW          |
|  Weekly Treasure                     |
|--------------------------------------|
|  I enter this draw of my own will.   |
|  Tickets: 3   My weeks: 10           |
|  List closes Jan 11, 2027, 00:00 UTC |
|  Lucky ledger: closing ledger +1000  |
|  voteRanking charges nothing.        |
|  The prize has no cash value.        |
|--------------------------------------|
|   **+...+ **.: o.::.o :.** +...+**   |
| +o*:***  **...:. ++ .:...**  ***:*o+ |
| * o.:  . :* .. :o**o: .. *: .  :.o * |
| ..o : +:::..  :++oo++:  ..:::+ : o.. |
| +** + **.:o::*+* ++ *+*::o:.** + **+ |
| .*..*...*.*+o.+.oooo.+.o+*.*...*..*. |
| : .*+.*o :oo: o.*oo*.o :oo: o*.+*. : |
|--------------------------------------|
|     ADMIT ONE FAN  *  3 TICKETS      |
'--------------------------------------'
    Signed by my wallet. Good luck!
```

```
{"d":"weekly-2027-01-11","s":"8e73b9f5f7cc3b13"}
```

Tipos: `voteRanking/ticket/v1` y `voteRanking/draw/v1`. Este ejemplo llena casi por completo los 1,024 bytes que admite la red. El talón del centro sale de la wallet y del sorteo; si el boleto no cabe, se le quitan renglones al talón, nunca a las reglas.

### El acta del cierre de temporada, que firma el servidor

Una por cierre, **sola en su transacción y sin pago** (`AccountSet` de la wallet de actas, tipo `voteRanking/record/v1`). La huella del resultado final de la temporada irá en otra transacción, que construye la misión del testigo con la misma pieza de firma (`actas.RecordSigner.prepare`).

Primero van los datos, completos y comprobables; la imagen llena lo que sobra. Si no cabe todo, se achica la imagen y nunca el dato.

```
voteRanking  *  SEASON 1 RECORD
Season close: 2027-03-01T00:00:00Z
Draws: 4  Drawn: 3  No draw: 1
Entries: 65  Tickets: 118
Lucky ledger: 14203871
Ledger hash: A640DFF43662CC8D19462FF2FEED6424745F401555CE6CA92B307C5514925249
Record SHA-256: 6bb5af4b8c520e7eabd20867957cc731296af87b48753163f9801706e93dd702
Season Crown list SHA-256: 91d2d974dd756a9d4cc85123dd7698bce045e7e3e184be9071149021c487c502
Season Crown winning ticket: DE71690DBCBA1FF45B7C287F24C13387A8DBDB587FB465E5DCC26EDBBD4CE2F8:2
Prizes have no cash value. voteRanking charges nothing.
 ..     +  '   '      '   '  +     ..
      o       <>      <>       o
      |\      /\      /\      /|
      | \    /  \    /  \    / |
      |  \  /    \  /    \  /  |
      |   \/      \/      \/   |
      |  +    x   <>   x    +  |
      |________________________|
      '========================'
   ~ * ~  SEASON 1 IS CLOSED  ~ * ~
 Thank you, fans. On to the next one!
oo     o  '+' *        * '+'  o     oo
       *.*'o              o'*.*
```

| Parte | Bytes |
|---|---|
| Los datos (10 renglones) | 549 |
| La imagen: la corona, su letrero y el confeti (13 renglones) | 447 |
| El tipo de la nota | 21 |
| La envoltura que le pone la red | 7 |
| **Total** | **1024 de 1024** |

La corona es un dibujo propio hecho con letras. Sus joyas y su confeti salen de la huella del acta, así que cada cierre tiene el suyo. `Record SHA-256` es la huella del texto del acta: un renglón por sorteo, con la huella de su lista, su ledger y su boleto ganador. El sitio publica ese texto, así que cualquiera rehace la huella.

### La copia

Cada entrada queda copiada entera en `chain_transactions` (migración 0040), **esté el sorteo encendido o no**: lleva una nota del proyecto y llega a su cuenta. El acta no pasa por esa cuenta, así que su copia se guarda al confirmarla.

## 3. Solo valen las entradas del sitio

Un pago con la nota del sorteo mandado directo a la red **no participa. No se borra ni se sanciona**: queda en el ledger, queda en la copia y sale en la lista pública marcado como "no se hizo en el sitio".

Cómo se distingue, sin que nadie tenga que creerle al sitio:

1. Al anunciar un sorteo, el servidor deriva una llave propia de ese sorteo y **publica su huella** (`seal_commit`).
2. Cada entrada que arma el sitio lleva un **sello**: los primeros 16 caracteres del HMAC-SHA256 de la wallet con esa llave. Va en la nota, a la vista.
3. Al cerrar la lista, el servidor **publica la llave** (`seal_key`). Desde ahí cualquiera comprueba que la llave es la anunciada, recalcula el sello de cada wallet y ve qué entradas lo traían. El botón "Check it yourself" lo hace en el navegador.

**El límite, dicho sin adornos.** El sello demuestra que la entrada pasó por una solicitud del sitio, con sesión abierta. No impide que alguien pida su solicitud al sitio y la firme con otra herramienta: sube la vara, no la vuelve absoluta. Después del cierre la llave es pública, pero la lista ya está cerrada.

Con `VR_SORTEO_SOLO_DEL_SITIO=0` valdría cualquier pago con la nota. Es decisión de Juan; lo construido deja la regla encendida.

## 4. Cómo se elige al ganador

1. **Cierre.** El ledger de cierre es el primero cuya hora es igual o posterior al cierre de la lista. Entran las entradas leídas hasta ahí.
2. **Lista.** Un renglón por boleto, `<transacción de la entrada>:<número>`, en orden. La primera línea dice `voteRanking/draw/v1|<sorteo>|<cierre>|<boletos>`. Se publica con su huella SHA-256.
3. **Suerte.** Cuando existe el ledger de cierre más 1,000, se toma su huella.
4. **Cuenta.** La huella SHA-256 de `voteRanking/draw/v1|<sorteo>|<huella de la lista>|<HUELLA DEL LEDGER>|<intento>`, leída como número, entre el número de boletos: el resto es el lugar del boleto ganador.
5. **Pieza.** Esa misma huella es la del Treasure. Su nombre (dos palabras en inglés, como "Midnight Kite"), su dibujo y sus nueve notas salen de ella.

Si el ganador ya ganó un semanal en la temporada, se repite la cuenta con el intento siguiente. Si la red ya no guarda el ledger necesario pasados 3 días, o la red de pruebas se reinicia, el sorteo se anula.

**Los boletos de cada quien también se comprueban.** La lista pública dice, de cada wallet, cuántas semanas lleva y cuántos boletos le tocaron. "Check it yourself" repite la división (semanas entre 3) y revisa que en la lista esté justo ese número de boletos de cada entrada. **Lo que no se puede comprobar desde fuera es cuántas semanas siguió cada wallet:** las cuenta el sitio, porque el toque "Sigo con…" y los mensajes no están en la red. Antes, con votos, cualquiera podía contarlos en el ledger. La página lo dice con esas palabras.

La misma cuenta está escrita dos veces, en el lector (`draws.py`) y en el navegador (`frontend/lib/sorteo.ts`), y las pruebas usan los mismos ejemplos en los dos lados.

## 5. Dónde vive

- **Lector:** `draws.py` (reglas, lista, sorteo, acta), `actas.py` (la wallet de actas), `memo.py` y `chains/xrpl.py` (leer la entrada), `firma.py` (lo que se lee en Xaman), `xaman.py` (la solicitud), `api.py` (`GET /draws`, `GET /draws/<sorteo>`, `GET /jury-room/account/draws`).
- **Base:** migración 0110 (las semanas en lugar de los votos) y migración 0041, cinco tablas nuevas: `draws`, `chain_draw_entries`, `draw_entrants`, `treasures` y `draw_records`. No toca ninguna tabla que ya exista.
- **Sitio:** `/lucky-draw` y `/lucky-draw/<sorteo>` (`components/Sorteo.tsx`, `SorteoDetalle.tsx`, `Treasure.tsx`), el estante en Trophies (`components/Tesoros.tsx`) y la tercera parte de `/terms`.
- **Términos:** [legal/sorteo.md](legal/sorteo.md), en seis idiomas en `frontend/lib/legales/`.

Lo público a propósito: la wallet de quien entra, cuántas semanas y boletos lleva, y la wallet que ganó. **Por quién votó y qué temas sigue nunca se dice** ([VOTO_OCULTO.md](VOTO_OCULTO.md)); quien oculta sus votos lo lee antes de firmar. Las páginas no salen en buscadores.

## 6. Apagado, y cómo se enciende

Sin `VR_SORTEO=1` no se anuncia ningún sorteo, no se leen entradas, las rutas contestan que no existe, las páginas dan 404, el estante no sale y los términos no enseñan su parte. La migración sí corre al publicar: crea las cinco tablas, vacías.

| Variable (Render) | Para qué | Secreto |
|---|---|---|
| `VR_SORTEO` | `1` enciende el sorteo | No |
| `VR_SORTEO_SOLO_DEL_SITIO` | `0` dejaría valer cualquier pago con la nota. Sin ponerla, solo las del sitio | No |
| `VR_ACTAS_SEMILLA` | La semilla de la wallet de actas. Sin ella, las actas se escriben y se publican en el sitio, pero no se firman | **Sí: primero a Bitwarden** |
| `VR_ACTAS_CUENTA` | La dirección de esa wallet. Si se da, la semilla tiene que ser la suya | No |

**Pasos de Juan, cada uno con su sí:**

1. Unir el PR a main.
2. Crear la wallet de actas en Testnet, fondearla con el grifo y guardar su semilla en Bitwarden. Nunca en el chat, el repositorio ni el PR.
3. Poner las variables en Render.
4. Confirmar o cambiar la regla de edad y los dos supuestos de la sección 1.

La wallet de actas solo firma `AccountSet` con notas: el código que la usa no sabe armar un pago, solo trabaja en la red de pruebas, no paga más de 1,000 drops por acta y nunca escribe la semilla en un registro.

## 7. Pruebas

- **Lector:** `tests/test_sorteo.py` y `tests/test_actas.py`: las reglas, la lista, la cuenta, los sellos, el reinicio de la red, el acta con su imagen, la firma sin red y las rutas.
- **Sitio:** `lib/sorteo.test.ts` (la misma cuenta, con los mismos ejemplos), `lib/legales/legales.test.ts` (los términos), `compilado/sorteo.test.ts` (las páginas contra un lector de mentira, apagado y encendido) y `navegador/sorteo.test.ts` (sesión, "Check it yourself", estante, accesibilidad y celular).

## 8. Lo que nadie ha visto todavía

- **Xaman de verdad.** Nunca se firmó una entrada en un teléfono. La solicitud fija la wallet que firma (`Account`); falta ver que Xaman lo respete y cómo enseña el boleto.
- **La wallet de actas en la red.** Firmar y mandar se probó con una red de mentira.
- **Pantalla y oído.** Las páginas se revisaron por su HTML y, en GitHub, en un navegador de prueba. La tonada no se ha oído.
- **Las traducciones** son borradores, como las del resto del sitio.
- **Los términos** son un borrador sin abogado. El apartado 0 dice que nada en la plataforma es un juego de azar; aquí decide la suerte, sin apuesta y sin premio de valor. Se dejó como está.
