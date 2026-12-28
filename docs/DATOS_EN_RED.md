# Datos en red: cómo guarda voteRanking los votos y los temas

> Hito 1 de [PLAN_ALPHA.md](PLAN_ALPHA.md). Escrito el 13 de diciembre de 2026.
>
> Este modelo es un **punto de partida**. El fundador lo aceptó así: *"iniciemos con este paradigma y ajustamos según experiencias"*. Por eso está hecho para cambiar: las reglas viven en un solo lugar y todo lo calculado se puede borrar y volver a calcular desde la cadena (sección 7).

## 1. La idea en una página

La base de datos (PostgreSQL, en Neon) tiene tres capas:

| Capa | Qué guarda | ¿Se puede cambiar? |
|---|---|---|
| **Bitácora de la cadena** | Cada pago de voto, tal como se leyó de XRPL, y la copia entera de cada transacción nuestra (sección 1 bis) | Nunca. Solo se agregan filas; la base rechaza editar o borrar. Si la red de pruebas se reinicia, pasa entera al archivo y empieza otra (sección 7). |
| **Catálogo** | La red de nodos y relaciones, los temas, sus miembros y sus temporadas | Sí, con historia. Hoy lo carga el equipo; después, el foro. |
| **Lo calculado** | Qué votos cuentan, posiciones, historia de posiciones y fotos de temporada | Se borra y se recalcula cuando haga falta. |

La cadena es la fuente de verdad de los votos. El catálogo es la fuente de verdad de **qué se puede votar**. Lo calculado sale de aplicar las reglas a esas dos cosas, y siempre da el mismo resultado.

## 1 bis. Las tres reglas de uso del ledger

Adoptadas por Juan el 26 de diciembre de 2026, una por una. **Toda construcción nueva que escriba en XRPL o lea de él las sigue**; cambiarlas es decisión suya.

### Regla 1. Cuándo se crea una transacción

> Cada transacción existe porque alguien hizo algo que vale la pena comprobar: un voto, un apoyo, una entrada al sorteo, la lista final de una ronda o el cierre de una temporada. La que ya existe se llena con calidad, y nunca se crea una solo para guardar más datos.

El apoyo y la lista final los sumó Juan el mismo día, al ver que ya existían. Deja fuera, por ejemplo, partir un dibujo grande en varios pagos o escribir por rutina para verse activos.

### Regla 2. Qué nunca se escribe

> Nunca van al ledger datos personales, textos libres de los fans ni contenido del Jury Room. Solo va lo que el sitio escribe con formato fijo: el tema, el candidato, el boleto, la huella y el arte.

Lo que entra al ledger no se puede borrar, aunque un fan lo pida. La wallet del fan sí queda a la vista, porque toda transacción la lleva.

### Regla 3. Nuestra propia copia

> El sitio guarda copia completa de cada transacción suya y funciona con ella. Si la copia y la red difieren, manda la red. Si la red se reinicia, la copia se archiva y no se borra.

El archivado está en la sección 7. Archivar no cambia el conteo: tras un reinicio sigue empezando de cero, como Juan decidió el 15 de diciembre de 2026.

### Cómo se cumplen hoy

| Transacción | Quién la firma | Lo que lleva |
|---|---|---|
| Voto, `voteRanking/v2` | El fan | Tema y candidato; si están encendidos, también su dibujo ([ARTE_DEL_VOTO.md](ARTE_DEL_VOTO.md)) y el QR hacia la web ([QR_DEL_VOTO.md](QR_DEL_VOTO.md)) |
| Voto de un agente, `voteRanking/league/v1` ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)). **Apagada** | El agente, con su propia wallet | Tema, candidato y quién lo eligió. Se cuenta aparte de los fans, en las tablas `league_*` |
| Apoyo, `voteRanking/apoyo/v1` ([APOYO.md](APOYO.md)) | El fan | Un dibujo de gracias, igual para todos y sin nada de quien apoya. Si no se puede poner, una nota vacía (`voteRanking/apoyo/v0`) |
| Huella de la lista final de una ronda, `voteRanking/lista/v2` ([FORO_Y_CICLO.md](FORO_Y_CICLO.md)) | Juan | La huella |
| Entrada al sorteo, `voteRanking/ticket/v1` y `voteRanking/draw/v1` ([SORTEO.md](SORTEO.md)). **Apagada** | El fan | El boleto, con las reglas con las que entra, y a qué sorteo entra con el sello del sitio |
| Acta del cierre de temporada, `voteRanking/record/v1` ([SORTEO.md](SORTEO.md)). **Apagada** | El servidor, con la wallet de actas | Las huellas de las listas y de los resultados, y una imagen que celebra el cierre |

**La copia completa** (migración 0040, decidida por Juan el 26 de diciembre de 2026: "Sí, entera"). `chain_transactions` guarda la respuesta de la red tal cual: la transacción con todas sus notas, su comisión y su firma, y el resultado que le dio la red. Basta para volver a calcular su identificador, así que cualquiera puede comprobar que no se le cambió nada.

- **Qué se copia:** toda transacción que llega a la cuenta del proyecto, o sale de ella, con una nota que empieza por `voteRanking/`. Entran las tres de la tabla, los votos que no contaron, las notas viejas (`v0` y `v1`) y cualquier nota nueva del proyecto, sin tocar nada. Un pago sin nota nuestra no se copia.
- **Una transacción que no pase por esa cuenta no entra sola.** El acta del cierre de temporada la firma otra wallet: su copia se guarda aparte, cuando la red la confirma ([SORTEO.md](SORTEO.md)). Otra transacción que se firme con esa wallet, como la huella del resultado final, tiene que guardar la suya igual.
- **Lo leído antes de la migración 0040** se completa una vez: al arrancar, el lector relee la cadena desde el inicio, copia lo que falte y no cuenta ningún voto dos veces (`cursors.whole_copy`). Solo alcanza hasta donde el nodo guarde historia.
- **Si la red se reinicia**, la copia se queda donde está y `reset_id` dice en qué reinicio se perdió esa red (sección 7).
- **El sitio la usa:** Trove lee el arte de un voto de esta copia, y solo si no está le pregunta a la red.
- **No se muestra entera.** Lleva la wallet y la firma de cada fan, que en la red ya son públicas. Una lectura pública futura tendría que respetar [VOTO_OCULTO.md](VOTO_OCULTO.md).
- **Cuánto ocupa:** unos pocos kilobytes por transacción.

## 2. La red

- **Nodos:** cualquier cosa con nombre. Cada nodo tiene un tipo: galaxia, categoría, clase, tipo, cohorte, candidato, dimensión o región. Se pueden crear tipos nuevos sin tocar las tablas.
- **Relaciones:** flechas con tipo entre dos nodos: "pertenece a" y "está relacionado con". También se pueden crear tipos nuevos.
- **Es una red, no un árbol:** un nodo puede colgar de varios padres. Prospero pertenece a "magos" y también a "teatro clásico".
- **Una clase agrupa solo por naturaleza** (Planetas, Lenguajes de sistemas). Lo que agrupa por época o por ronda, como los lenguajes veteranos, es una **cohorte**: existe por dentro (`node_kinds.internal`) y no se le enseña al fan. Decidido por Juan el 24 de diciembre de 2026.
- **Con historia:** una relación no se borra. Cuando termina, se le pone fecha de fin y queda guardada. Así se puede dibujar cómo era la red en cualquier momento.
- **Sin vueltas en las jerarquías:** la base rechaza un ciclo del tipo "A pertenece a B, B pertenece a A". Las relaciones que no son jerarquía ("relacionado con") sí pueden ir en los dos sentidos.
- **Los identificadores no cambian desde su primer voto:** el nombre corto de un tema y el de un candidato (su *slug*, por ejemplo `most-fascinating-planet`) quedan escritos en la cadena con cada voto, así que desde entonces la base no deja cambiarlos. El de un tema es único en todo el sitio. Los de galaxias, clases y cohortes no viajan en ningún voto. El nombre visible ("¿Qué mago es el más poderoso?") sí se puede corregir.

El bosque (rubro, árboles, ramas, hojas) es una forma de usar esta red, no la única.

## 3. Los temas

- Cada tema **cuelga de una categoría**, y tiene su **lista de miembros**: los nodos que compiten en él, cada uno con su fecha de entrada.
- **La regla de la categoría** la exigen el formulario del equipo, el revisor de catálogos (`check`) y la base (migración 0034). De qué clases de nodo puede colgar un tema lo dice una sola columna, `node_kinds.holds_topics`: sumar otra capa más adelante es cambiar una fila (y `postulado.TOPIC_KINDS`). La única excepción es el Gran Ranking, que ordena a las categorías mismas y solo las acepta a ellas. Decidido por Juan el 24 de diciembre de 2026: "si que lo exija pero dejalo preparado para aportar mas y pueda escalar la plataforma".
- **Solo cuenta lo que está en el catálogo.** Un voto por un tema o un candidato que no pasó por propuesta y curación se guarda en la bitácora, pero no cuenta. Esto sigue el ciclo decidido el 13 de diciembre (proponer y curar en el foro, votar en la cadena) y reemplaza la regla del prototipo, donde cualquier nombre escrito en un memo se volvía candidato.
- **Dimensiones como temas hermanos.** El tema principal "mejor piloto de la historia" puede tener hermanos: "más veloz" (dimensión velocidad) y "más constante" (dimensión constancia). Cada hermano es un tema completo, con sus propios votos, temporadas e historia, y se vota con el mismo memo de siempre. El principal **no** se calcula a partir de sus dimensiones: es su propia votación. Cómo mezclar posiciones generales y por dimensión en una sola vista queda para el explorador.
- **Etapa del tema:** propuesta, curado, votación, consolidado o archivado. Hoy es una etiqueta informativa; lo que de verdad abre y cierra la votación son las temporadas.
- **Rondas de miembros nuevos:** cada ronda queda registrada, con espacio para guardar la huella de la lista final si se decide publicarla en XRPL.

Mientras no exista el foro, el catálogo se carga desde un archivo. El lector trae uno de ejemplo (`indexer/voteranking_indexer/catalogo_ejemplo.json`) con magos, monstruos y aurigas de mitos y leyendas de dominio público. Es solo para probar en local: en Render va apagado (`VR_SEED_EXAMPLE` en `0`).

## 4. Las reglas del voto, con ejemplos

Todas las horas son las de la cadena (cuando XRPL cerró el pago), nunca las del servidor.

### 4.1 Cuándo cuenta un pago

Un pago con memo de voto cuenta si se cumplen las cuatro:

1. El tema existe en el catálogo y no estaba archivado a esa hora.
2. Hay una temporada de ese tema abierta a esa hora.
3. El candidato ya era miembro del tema a esa hora.
4. Su wallet abrió su cuenta en el sitio con una firma a mano (ver "Solo cuentan las wallets con cuenta", abajo).

Si no, se guarda con el motivo: tema desconocido, tema archivado (desde el instante en que se archivó, `archived_at`; los votos de antes siguen contando), sin temporada, candidato desconocido, aún no era miembro, candidato retirado (un miembro retirado deja la tabla de la temporada en el momento en que se retira; sus votos siguen en la cadena), pago insuficiente, pidió mover el voto a donde ya estaba, pidió moverlo antes de tiempo, el pago falló en la red, o la wallet no ha abierto su cuenta.

**Pagos que fallaron en la red.** Un pago puede quedar registrado en el ledger con un resultado distinto de éxito (en XRPL, los códigos `tec*`, por ejemplo por falta de fondos): la red cobra la comisión, pero el pago no entrega nada. Si lleva un memo de voto válido, el lector lo guarda en la bitácora con su resultado (`tx_result`) y monto 0, y le da el veredicto *rechazado* con el motivo `payment_failed` ("el pago falló en la red"). No cuenta, no gasta el voto gratis y no se devuelve nada. Así la web siempre recibe una respuesta. Decidido por el dueño el 15 de diciembre de 2026.

**Votos al tema que agrupa por región.** Un tema que agrupa a sus hermanos por región ([REGIONES.md](REGIONES.md)) no recibe votos: suma los de sus hermanos. Un pago de voto dirigido a él queda en la bitácora con el veredicto *rechazado* y el motivo `grouping_topic`. No cuenta ni gasta el voto gratis, y la web le dice al fan que se vota en el tema de cada región. Aceptado por el dueño el 16 de diciembre de 2026.

**Un grupo que cuenta como una persona.** Si el equipo decidió que un grupo de wallets actuó como una sola persona y el grupo se detuvo ([CLEAN_COUNT.md](CLEAN_COUNT.md)), le queda un voto por tema para todos: el primero de cualquiera de ellas que empezó a contar. Los demás, también los pagados, quedan con el motivo `group_one_vote`. Al reconstruir sale lo mismo. Si fue un error, vuelven. Decidido por el fundador el 27 de diciembre de 2026.

**Solo cuentan las wallets con cuenta** (decidido por Juan el 26 de diciembre de 2026: "Con cuenta abierta"; migración 0060). Abrir la cuenta pide una firma a mano por wallet, y eso encarece una granja. A quien vota desde el sitio no le cambia nada: su primer voto ya la abre con la misma firma ([CUENTA.md](CUENTA.md), sección 2).

- **El voto de una wallet sin cuenta espera.** Se guarda en la bitácora con el motivo `no_account`. No suma, no gasta el voto gratis y no encarece los Empujones de nadie.
- **Si abre la cuenta antes de que termine la temporada, cuenta desde ese momento**, sin votar otra vez. Se juzga como si acabara de llegar: su lugar en los empates, el precio y el tope son los de entonces. Así nada de lo ya contado cambia. Tampoco sirve pagar cien Empujones al primer precio y abrir las cuentas después.
- **Si la temporada ya terminó, no cuenta nunca.** Los resultados cerrados no se mueven.
- **La espera para mover el voto** va de firma a firma, también si los dos pagos esperaron.
- **Borrar la cuenta no quita lo que ya contaba.** Lo que esa wallet firme después espera, hasta que la vuelva a abrir. Es la propuesta de esta construcción; la confirma Juan.
- **No abren cuenta** el modo práctica, que no firma nada, ni que el equipo nombre moderador a alguien que nunca ha entrado.
- **Desde cuándo cuenta cada pago** queda en `vote_admissions`. Se guarda por pago para que `rebuild` y `resync` den siempre lo mismo. Todo lo leído antes de la migración quedó admitido con su hora.

> **Ejemplo.** El lunes, Beto paga un voto por Merlín directo desde su wallet, sin haber entrado al sitio: espera. El miércoles conecta esa wallet. Su voto cuenta desde el miércoles, y en un empate queda detrás de los que ya contaban el martes.

**El voto pagado de una cuenta de 13 a 17 no cuenta** (decidido por Juan el 26 de diciembre de 2026, migración 0061). El sitio no la deja pagar; esto es para los pagos que llegan directo por XRPL. Su voto gratis cuenta igual. El de una cuenta que no ha contestado su edad espera a que la conteste. En público los dos casos se dicen con el mismo motivo, `boost_unavailable`, que no habla de la edad: [CUENTA.md](CUENTA.md), sección 6.

**Con Clean Count encendido, si un voto contó lo lee solo su dueño**, con su sesión. `/votes/{cadena}/{tx}` contesta nada más que el pago ya se leyó ([CLEAN_COUNT.md](CLEAN_COUNT.md), sección 2).

**El dinero de un voto pagado que no cuenta se queda en la cuenta del proyecto** (decidido por Juan el 26 de diciembre de 2026: "Se queda, con aviso"), sea cual sea el motivo. El sitio lo avisa en la hoja del voto, antes de firmar. Quien paga directo en XRPL no ve ese aviso. **Se vuelve a decidir antes de usar dinero real:** hoy es XRP de prueba. Devolverlo pediría que alguien firme cada devolución, o que el servidor guarde una llave con acceso al dinero.

#### Cómo rehacer el conteo desde fuera

**Solo se puede con Clean Count apagado.** Encendido, el veredicto de cada voto es de su dueño y desde fuera ya no se puede rehacer el conteo completo. Se eligió así el 28 de diciembre de 2026, para no señalar a nadie.

La red no dice qué wallets tienen cuenta, así que **ya no basta con leer la cadena**: hace falta también el veredicto del sitio. Los pasos:

1. Leer de XRPL los pagos a la cuenta del proyecto que llevan nota de voto.
2. Preguntar por cada uno en `/votes/{cadena}/{tx}`. Dice si cuenta, por qué no y desde cuándo (`counts_from`), sin sesión ni permiso. Con el voto oculto no dice la wallet.
3. Ponerlos en el orden de `counts_from` y aplicar las reglas de esta sección.
4. Para el orden oficial, contar solo los que el veredicto llama `kind: "free"`. Los `paid` son los Empujones y se suman aparte (4.2).

Qué garantiza y qué no:

- **El sitio no puede inventar un voto:** cada uno que cuenta es un pago firmado que cualquiera encuentra en la red.
- **Sí podría dejar fuera uno** diciendo que su wallet no tiene cuenta, y desde la red no se puede desmentir. Queda a la vista: que no cuenta es público, y el dueño de la wallet lee por qué. Con Clean Count encendido lo ve solo el dueño, que puede reclamar.

`test_anyone_can_redo_the_count_from_the_chain_and_the_verdicts` hace ese recorrido.

### 4.2 El voto gratis y los pagados

- El **primer voto** de una wallet en una temporada de un tema es su **voto gratis**.
- Los siguientes son **pagados**. El voto número *n* cuesta `unidad × (n-1)²`: con unidad 1000, el segundo cuesta 1000 drops, el tercero 4000, el cuarto 9000. Si el pago no alcanza, no cuenta.
- **Freno por candidato** (aprobado por Juan el 19 de diciembre de 2026, migración 0016): además, el siguiente voto pagado a un candidato cuesta `unidad × (1 + P/k)²`, donde *P* son los votos pagados que ese candidato ya juntó en la temporada, vengan de la wallet que vengan, y *k* es la escala de la temporada (50 por omisión, `VR_PRICE_SCALE`; empezó en 10 y Juan lo dejó en 50 el 24 de diciembre de 2026, a revisar si se nota abuso). Se cobra **el más caro** de los dos precios. Con k = 50: P = 0 cuesta 1 unidad, 10 cuesta 1.44, 50 cuesta 4, 100 cuesta 9 y 200 cuesta 25; cien votos pagados a un candidato desde cien wallets cuestan unas 430 unidades (con k = 10 eran unas 4,400, y sin freno, 100). La temporada que ya estaba abierta pasó de 10 a 50 con la migración 0032, como excepción única a la regla de que una temporada abierta no cambia. Si dos fans pagan a la vez el mismo precio, el margen de la temporada (2 votos por omisión, `VR_PRICE_GRACE`) deja contar al segundo. La web pide a `/topics/…/wallet/…` el precio de cada candidato (`next_cost_by_candidate`).
- **El orden oficial sale solo de los votos gratis, uno por fan** (decidido por Juan el 27 de diciembre de 2026: "Solo los gratis", migración 0120). Los votos pagados se aceptan, se cobran y se cuentan aparte: no mueven lugares, empates ni campeones, y tampoco la lista de temas, las tendencias, la portada ni el duelo de la semana. En la API, `votes` es el número oficial y `paid_votes` el de Empujones; nunca se suman. Con pocos fans, unos cuantos pagos compraban el primer lugar.
- Los votos pagados **se quedan** en su candidato toda la temporada.
- Hay un **tope de 10 votos pagados** por wallet en cada temporada de un tema (`VR_MAX_PAID_VOTES`). El voto gratis va aparte. Un pago más allá del tope no cuenta, aunque pague de más. Juan eligió esta propuesta, la "media", el 13 de diciembre de 2026: el precio sube con cada voto y el dinero pesa con límite.

> **Ejemplo.** Ana vota por Merlín: gratis. Vuelve a votar por Merlín pagando 500 drops: no alcanza, no cuenta. Paga 1000: cuenta. Merlín tiene 1 voto de Ana, que es el que da su lugar, y 1 Empujón aparte. El siguiente Empujón de Ana costaría 4000.

### 4.3 Mover el voto gratis

- Hay que **pedirlo en el memo** (con `"a": "m"`). Un segundo voto sin esa marca siempre es un voto pagado, aunque sea por otro candidato. Así nadie mueve su voto por accidente.
- El voto movido **vale lo mismo**: el candidato anterior baja exactamente lo que el nuevo sube.
- El voto anterior **no se borra**: deja de estar vigente y queda en la historia, con la referencia al voto que lo reemplazó.
- Entre un cambio y el siguiente hay un **tiempo de espera**, que corre desde la última vez que el voto se colocó. Hoy son **7 días, provisional** (`VR_MOVE_COOLDOWN_SECONDS`, ver 4.8); se ajustará con la experiencia. Cada tema puede tener la suya.
- Mover el voto gratis no afecta a los pagados ni abarata el siguiente.
- La base misma garantiza que una wallet tenga **un solo voto gratis vigente** por temporada, aunque el código fallara.

> **Ejemplo.** Lunes 10:00: Ana da su voto gratis a Merlín (Merlín 2, Faust 1). Lunes 10:30: pide moverlo a Faust; no ha pasado el tiempo de espera, no cuenta y nada cambia. Martes 10:05: lo pide otra vez; ahora sí: Merlín 1, Faust 2. La historia guarda los dos momentos.

**Efectos a tener presentes** (para ajustar con la experiencia):

- Un pago que pide mover y es rechazado **no** se convierte en voto pagado: simplemente no cuenta. El fan gastó la comisión de red, nada más.
- Si alguien manda dos votos sin marca por candidatos distintos creyendo que "cambia" su voto, el segundo es un voto pagado y, con el pago mínimo, no contará. La interfaz debe dejar muy claro cuál botón mueve y cuál suma.
- Muchos fans pueden mover su voto gratis a la vez hacia un mismo candidato (una "ola"). El tiempo de espera limita qué tan seguido, no cuántos.

### 4.4 Temporadas: hoy contra histórico

- Cada tema tiene sus temporadas, que no se pueden encimar. Una temporada puede quedar **abierta, sin fecha de fin**. El catálogo de ejemplo sigue el paradigma provisional (4.8): temporadas trimestrales desde el 1 de diciembre de 2026.
- En cada temporada nueva **el voto gratis se renueva y el costo vuelve a empezar**.
- Cada temporada **guarda sus reglas** (unidad del precio, espera y tope de pagados) cuando empieza, y no cambian después (4.9).
- Fuera de temporada no se puede votar.
- **Ranking de hoy:** los votos gratis vigentes de la temporada que corre.
- **Ranking histórico:** la suma de los votos gratis que quedaron vigentes en cada temporada. Uno que se movió cuenta una sola vez, donde terminó.

> **Ejemplo.** Temporada 1: Merlín 2, Faust 2. Temporada 2 (en curso): Faust 2, Circe 1. Hoy: Faust 2, Circe 1, Merlín 0. Histórico: Faust 4, Merlín 2, Circe 1.

### 4.5 Empates y miembros nuevos

- Un empate lo gana **quien entró antes** al tema; si entraron juntos, quien recibió antes su primer voto gratis de la temporada. Un Empujón no adelanta a nadie.
- Un **miembro nuevo entra desde abajo**: sin votos, y por la regla de empates queda detrás de todos los que ya estaban con cero. Su historia empieza el día que entra; un voto por él anterior a esa fecha no cuenta.

### 4.6 Historia de posiciones

Cada vez que un miembro cambia de posición o de votos (los gratis: un Empujón no deja fila) se guarda una fila: cuándo, en qué posición quedó, con cuántos votos y qué voto lo causó. El inicio de cada temporada, la entrada de cada miembro nuevo y la salida de cada miembro retirado también quedan anotados, a su hora y sin voto que los cause. La salida se anota en cuanto el lector pasa esa hora, aunque no lleguen votos: los de abajo suben en ese instante y el retirado deja las posiciones guardadas (su historia queda). Con eso se dibuja cómo sube y baja cada uno a lo largo del tiempo.

### 4.7 Fotos de temporada

Cuando una temporada termina y el lector ya leyó la cadena más allá de ese momento, se guarda su **foto**: el resultado final, con una **huella** (SHA-256). Cualquiera puede recalcularla con la tabla final, que es pública, a partir de este texto:

```
voteRanking/foto/v3|mas-poderoso|1|2026-06-01T00:00:00+00:00|2026-07-01T00:00:00+00:00
1|faust|2|0
2|merlin|1|1
3|circe|0|0
```

La primera línea identifica la temporada; cada línea siguiente es `posición|candidato|votos|pagados`, con los votos gratis que dan el lugar y los Empujones aparte. La versión 2 los sumaba; ninguna temporada había cerrado con ella. Si un voto de esa temporada se lee tarde, la foto se rehace. Publicar la huella en XRPL sigue abierto.

### 4.8 Paradigma inicial, provisional

Juan pidió un paradigma inicial que se ajuste con la experiencia. Estos valores viven en un solo lugar, `indexer/voteranking_indexer/paradigma.py`, y la API los publica en `/config` (`paradigm`) para que la web los muestre como provisionales.

| Ajuste | Valor provisional | Dónde se cambia |
|---|---|---|
| Duración de una temporada | 3 meses (temporada 1: del 1 de diciembre de 2026 al 28 de febrero de 2027) | `SEASON_MONTHS`, o `season_plan` de cada tema en el catálogo |
| Espera para mover el voto gratis | 7 días | `VR_MOVE_COOLDOWN_SECONDS` (604800) |
| Rondas de miembros nuevos | una al inicio de cada temporada, con 2 semanas para proponer | `NEW_MEMBER_ROUND_DAYS`; las rondas se operan en el hito del foro |
| Fórmula del costo | elegida por Juan (propuesta "media"): `unidad × (n-1)²`, con tope de 10 votos pagados por wallet, tema y temporada. La unidad sigue provisional: 1000 drops. Desde el 19 de diciembre de 2026, el más caro entre eso y el freno por candidato `unidad × (1 + P/k)²`; k = 50, elegido por Juan el 24 de diciembre de 2026 (antes 10), a revisar si se nota abuso | `cost.py`, `VR_COST_UNIT_DROPS`, `VR_MAX_PAID_VOTES`, `VR_PRICE_SCALE`, `VR_PRICE_GRACE` |

Las variables de entorno de esta tabla (`VR_MOVE_COOLDOWN_SECONDS`, `VR_COST_UNIT_DROPS`, `VR_MAX_PAID_VOTES`) solo deciden las reglas de las temporadas que **se abran** desde que cambian; las ya abiertas conservan las suyas (4.9).

En el catálogo, un tema puede pedir `"season_plan": {"first_starts_at": "2026-12-01T00:00:00Z"}` y el lector crea las temporadas trimestrales seguidas (4 por defecto, `count` lo cambia). Una temporada abierta que ya exista recibe su fecha de fin sin duplicarse. Las temporadas empiezan siempre el día 1 a medianoche UTC.

### 4.9 Reglas fijas por temporada

Decidido por el fundador el 15 de diciembre de 2026: las reglas con números (unidad del precio, espera para mover el voto gratis y tope de votos pagados) quedan **fijas en cada temporada**.

- Una temporada guarda sus reglas **cuando empieza**: al arrancar el lector, si ya empezó, o con el primer voto que cae en ella. Toma las propias del tema, si el catálogo le pone `cost_unit` o `move_cooldown_seconds`, y si no, las de las variables de entorno en ese momento. El tope de pagados sale siempre del entorno.
- Una vez guardadas **no se cambian**: la base no lo permite. Cada voto se juzga con las reglas de su temporada.
- Cambiar una variable de entorno, o las reglas propias de un tema en el catálogo, solo afecta a las temporadas que se abran después. `rebuild` no borra las reglas guardadas, así que **no cambia los veredictos ni las posiciones** de una temporada ya abierta o cerrada.
- Las temporadas que ya existían al llegar este cambio (migración `0010`) tomaron las reglas del entorno al primer arranque del lector; las que todavía no empezaban las toman al abrirse.

> **Ejemplo.** La temporada 1 se abrió con unidad 1000 y tope de 2 pagados; el tercer voto pagado de Ana no contó. Después se sube el tope a 10 y la unidad a 5000, y se reconstruye. El voto de Ana sigue sin contar y la foto de la temporada 1 da la misma huella. La temporada 3, que se abre después del cambio, cobra 5000 por el segundo voto.

## 5. Qué ofrece la API

Además de lo que ya había (`/health`, `/config`, `/topics`, `/timeline`):

| Dirección | Qué da |
|---|---|
| `/topics/{tema}` | Posiciones de hoy: `votes` da el lugar y `paid_votes` son los Empujones, aparte. Con `?view=alltime`, el histórico. Con `?season=1`, una temporada pasada. |
| `/topics/{tema}/info` | Datos del tema: etapa, dimensiones hermanas, temporadas y huellas de sus fotos. Cada temporada trae `rules`, las reglas que guardó al abrirse (vacío si aún no abre); las reglas de arriba son las de la temporada que corre. |
| `/topics/{tema}/history` | Historia de posiciones de una temporada. |
| `/topics/{tema}/wallet/{wallet}` | Cuántos votos lleva esa wallet, cuántos pagados de su tope, cuánto cuesta el siguiente, dónde está cada voto vigente, dónde está su voto gratis y desde cuándo puede moverlo. |
| `/votes/{cadena}/{tx}` | El veredicto de un pago de voto: si contó, de qué tipo fue, de dónde se movió y cómo quedó su candidato (`candidate_votes`, y `candidate_boosts` aparte); o por qué no contó. `waiting` dice si todavía puede contar cuando su wallet abra la cuenta, y `counts_from`, desde cuándo cuenta (4.1). `found: false` mientras el lector no lo lee, con `read_until`: hasta qué ledger lleva leído. La web lo usa para confirmar el voto recién firmado. Con Clean Count encendido solo dice que el pago ya se leyó, y el veredicto está en `/jury-room/account/payments/{tx}`, para su dueño. |
| `/past-votes` | Los resultados finales de todas las temporadas cerradas y los temas archivados. Acepta `?period=2026-12-01` (el día en que empezó), `galaxy`, `topic`, `limit` y `offset`. Ver [HISTORICO.md](HISTORICO.md). |
| `/network` | La red completa: nodos, temas y relaciones vigentes. |
| `/topics/{tema}/radar` | El tema y sus dimensiones hermanas lado a lado: qué parte de los votos de cada eje tiene cada candidato. Acepta `?view=alltime`. |
| `/everyone` | Todos los candidatos de los temas principales con sus votos vigentes, para la cinta de todos ([CINTA_DE_TODOS.md](CINTA_DE_TODOS.md)). |
| `/search?q=` | Buscador de temas, candidatos y nodos. No distingue acentos ni mayúsculas; primero lo que empieza con lo escrito. Con `&ids=node:12,ranking:3` suma la ficha de lo que la web ya encontró en otro idioma o con un error de dedo ([BUSQUEDA.md](BUSQUEDA.md)). |
| `/trends?days=7` | Tendencias de la portada, ordenadas por su puntaje (votos gratis y fans recientes que se enfrían, cambio de líder, temas nuevos), con su podio y quién subió más en esos días. Ver [PORTADA.md](PORTADA.md). |
| `/home` | La portada: el Gran Ranking, cada categoría con su tema más votado y su líder, y el pulso de los últimos votos. Una categoría que se despide trae `leaves_at`; los que salieron hace poco vienen en `departed`. |

El explorador de la web (portada, buscador, páginas de tema y [La Galaxia](GALAXIA.md)) usa todo esto. Mientras no haya lector encendido, la web muestra datos de demostración y lo avisa.

## 6. Cuidado con las horas gratis de Neon

El plan gratis de Neon da 100 horas de cómputo al mes por proyecto y duerme la base tras 5 minutos sin uso (dato de neon.com, revisado el 13 de diciembre de 2026). Si las horas se acaban, la base se suspende hasta el mes siguiente. Un lector que tocara la base cada 5 segundos la tendría despierta todo el mes y las gastaría.

Por eso:

- El avance de lectura vive en memoria y solo se guarda cuando llegan votos o, si no llegan, una vez por hora (`VR_CURSOR_SAVE_SECONDS`).
- `/health`, que Render consulta cada pocos segundos, no toca la base.
- La base despierta con cada voto y con cada visita a la web. Con el tráfico de una alpha cabe en el plan gratis; conviene mirar el consumo en el panel de Neon el primer mes.

## 7. Reconstruir todo

Desde la carpeta `indexer/`, con `DATABASE_URL` puesta:

| Comando | Para qué |
|---|---|
| `python -m voteranking_indexer rebuild` | Borra lo calculado y lo recalcula repasando la bitácora. Úsalo después de cambiar el código de una regla o de corregir el catálogo con fechas pasadas. Las reglas con números de cada temporada no se borran: cambiarlas en el entorno no rejuzga temporadas ya abiertas (4.9). |
| `python -m voteranking_indexer resync` | Archiva los votos leídos y olvida la bitácora, para que el lector vuelva a leer la Testnet desde el inicio. El catálogo no se toca y los resultados de las temporadas cerradas se guardan aparte. Tras un reinicio de la Testnet ya no hace falta correrlo a mano (ver abajo). |
| `python -m voteranking_indexer seed [archivo.json]` | Carga un catálogo (sin archivo, el de ejemplo) y recalcula. Se puede repetir sin duplicar nada. |

Las pruebas comprueban que leer voto por voto y reconstruir de golpe dan exactamente el mismo resultado, también con votos que esperaron una cuenta: se repasan en el orden en que empezaron a contar.

**Cuando la Testnet se reinicia, el lector se resincroniza solo.** La Testnet (y la Devnet) de XRPL se borran de vez en cuando y sus ledgers vuelven a empezar desde números bajos. El cursor guardado queda entonces por delante de la red y el nodo rechaza cada lectura. Antes el lector se quedaba atascado hasta que alguien corría `resync`. Ahora, en cada error de lectura, le pregunta al nodo cuál es su último ledger validado; si es menor que el cursor en 3 vueltas seguidas (`RESTART_CHECKS` en `ingest.py`, unos 15 segundos con `VR_POLL_SECONDS=5`; quien espera un voto no apura esas vueltas), hace lo mismo que `resync` (guarda aparte los resultados de las temporadas cerradas, [HISTORICO.md](HISTORICO.md), y cada voto leído; después olvida la bitácora, lo calculado y los cursores; el catálogo no se toca), lo deja escrito en el log con los dos números y en la vuelta siguiente lee la red nueva desde el inicio. Un error con la red al día, o un nodo que no contesta, nunca borra nada. Un nodo que va hasta 5 ledgers detrás de lo ya leído (`NODE_LAG_BLOCKS`) tampoco cuenta: la dirección pública reparte los pedidos entre varios, y alguno se atrasa unos segundos. Decidido por el dueño el 15 de diciembre de 2026.

Lo que esto no nota: si el lector estuvo apagado tanto tiempo que la red nueva ya pasó el número del cursor viejo, los números no delatan el reinicio. En ese caso todavía hay que correr `resync` a mano.

**El archivo de votos** (migración 0038, regla 3 de la sección 1 bis). Justo antes de olvidar la bitácora, y en la misma transacción de la base, `engine.archive_votes` copia a `archived_votes` cada pago leído, de la temporada abierta y de las cerradas, haya contado o no: lo que dijo la cadena y el veredicto que tenía ese día. Si la copia falla, no se olvida nada y el lector lo intenta otra vez.

- `chain_resets` anota cada vez que se olvidó la cadena: cuándo, hasta qué ledger se había leído, por dónde iba la red ya reiniciada y cuántos pagos había. Tras un `resync` a mano, los dos números van vacíos.
- **No se cuenta ni se enseña.** Ninguna posición, precio, misión ni página lee el archivo. Guarda la wallet de cada voto, igual que la bitácora, así que una lectura pública futura tendría que respetar [VOTO_OCULTO.md](VOTO_OCULTO.md).
- **No se borra ni se edita:** la base lo rechaza. Solo se pone al día el veredicto cuando un `resync` a mano olvida y relee la misma red; cada pago está una sola vez.
- **No ocupa el doble:** los votos pasan de la bitácora al archivo. El respaldo diario lo incluye, y hace falta: a diferencia de la bitácora, el archivo ya no se puede reconstruir desde la cadena.

Para ver qué se archivó en cada reinicio:

```sql
SELECT r.reset_at, r.read_to, r.network_block, r.votes AS pagos, count(a.tx_hash) FILTER (WHERE a.accepted) AS contaban
FROM chain_resets r LEFT JOIN archived_votes a ON a.reset_id = r.id GROUP BY r.id ORDER BY r.id;
```

**Dónde cambiar las reglas:** `indexer/voteranking_indexer/engine.py` (qué voto cuenta y cómo) y `cost.py` (la fórmula del costo). Las tablas viven en `indexer/voteranking_indexer/migrations/`, en SQL simple; el lector las crea y actualiza solo al arrancar.

## 8. Qué sigue abierto

Del fundador, sin decidir todavía (el código usa valores provisionales fáciles de cambiar):

- La fórmula exacta del costo y su unidad. Hoy: `1000 × (n-1)²` drops.
- Ajustar con la experiencia el paradigma provisional de 4.8: temporadas de 3 meses, 7 días de espera para mover el voto gratis y una ronda de miembros nuevos al inicio de cada temporada.

Técnicos, para más adelante:

- El conteo es por wallet dentro de su cadena. Evitar que una persona vote gratis con wallets de varias cadenas sigue abierto ([MULTICADENA.md](MULTICADENA.md)).
- Si llegan votos de varias cadenas con horas cruzadas, el orden correcto se recupera con `rebuild`.
- El campo de peso del voto existe (hoy todo voto vale 1) para cuando se defina el peso ganado del fan.
- Publicar en XRPL la huella de las fotos y de la lista final de postulados.
