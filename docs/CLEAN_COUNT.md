# Clean Count: los votos que se sacan, y quién decide

Decidido por el fundador el 27 de diciembre de 2026. **Está apagado** hasta que se ponga `VR_CLEAN_COUNT=1` en Render. Encenderlo y publicar un caso son decisiones aparte, y las dos son suyas.

La pena por fingir ser muchos sigue en [SANCIONES.md](SANCIONES.md). Aquí está lo que cambia con Clean Count.

**Estas reglas pueden cambiar en cualquier momento.** Vale la versión publicada. Un cambio cuenta desde el día en que se publica y no castiga lo que alguien hizo antes ([AGENTES.md](AGENTES.md), sección 9). Versión del 28 de diciembre de 2026.

## 1. Del aviso a la página pública

| Paso | Quién lo da | Qué pasa |
| --- | --- | --- |
| 1. Un fan avisa | El fan, desde el tema | Nadie más lo ve. No cambia ningún voto |
| 2. Una invitación a dejarlo | El equipo | Privada y **una sola vez**. Vale hasta el cierre de la temporada. Los votos siguen contando |
| 3a. Se detuvo | El admin | Queda **un voto por tema para todo el grupo**. No se publica nada |
| 3b. Lo volvió a hacer | El admin | Expulsión y registro, como dice SANCIONES.md |
| 4. El caso se publica | El admin, en otro paso | Su página (Unmasked) queda a la vista hasta el cierre de la temporada |
| En cualquier momento: fue un error | El admin | Los votos vuelven. Si ya era público, la corrección se lee en la misma dirección |

**Nada pasa solo.** Cada paso pide un motivo y una confirmación. Expulsar y publicar son dos botones a propósito.

La temporada siguiente empieza limpia: la invitación de la anterior ya no cuenta como aviso.

## 2. Lo que se publica y lo que nunca

`/clean-count` tiene los totales, la galería de mañas, los casos y las correcciones. `/clean-count/<número>` es un caso.

- **La galería se burla de la maña, no de una persona.** Dice "ya las conocemos y así acaban". No dice cuánta gente hace trampa ni cómo se hace.
- **Un caso no enseña ninguna dirección.** Dice la maña, los temas, los candidatos y cuántas wallets expulsadas fueron. El número se dice siempre, también en un caso chico. Las que solo recibieron la invitación no se cuentan. Decidido por el fundador el 27 de diciembre de 2026: se señala la maña, y la regla es la misma para todas las wallets del caso.
- **Nombra el tema y el candidato**, con la línea "The candidate and its fans had nothing to do with it". Los votos van sumados por candidato: nunca se dice qué votó cada wallet ([VOTO_OCULTO.md](VOTO_OCULTO.md)).
- **No hay apodos, comentarios, reacciones ni botón para compartir**, y los buscadores no la guardan.
- **Se retira al cerrar la temporada.** Una corrección dura por lo menos lo que duró el error.

**Las demás rutas públicas tampoco dicen de quién se trata**, porque bastaría compararlas:

| Dónde | Con Clean Count encendido |
| --- | --- |
| El veredicto de un pago (`/votes/{cadena}/{tx}`) | Solo dice que ya se leyó (`private`), igual si contó que si no |
| Una wallet en un tema (`/topics/{tema}/wallet/{wallet}`) | Contesta como si su dueño ocultara sus votos |
| La historia de un tema y el pulso de votos (`/topics/{tema}/history`, `/timeline`) | Van por día, sin el pago ni la wallet. Con la hora exacta, el ledger diría cuál pago contó |
| La hora del último voto (`/home`, `/trends`) | Es la del último pago que llegó, haya contado o no |
| La wallet en `/wallets/{wallet}/votes` | No dice si está expulsada |
| La marca junto a sus mensajes | Solo la ve el equipo |
| El registro de moderación | Dice cuántas wallets, sin direcciones ni motivo. De una invitación o de un voto por tema no dice nada |

**Si un voto contó, y por qué no, lo lee solo su dueño.** Decidido por el fundador el 28 de diciembre de 2026. Lo lee con su sesión: al votar (la hoja pregunta en `/jury-room/account/payments/{tx}`) y en Trove ("Your standing"). A quien vota y entra con la misma firma no le cambia nada, porque esa firma abre su sesión. Una wallet expulsada ya no puede entrar: lo lee al intentarlo. Quien publica su página de fan, un reto o su entrada a un sorteo enseña lo que él mismo decidió enseñar.

**El precio:** alguien de fuera ya no puede rehacer el conteo completo ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1). Volver a abrirlo es fácil; retirar lo que ya se vio, no.

**Lo que no se puede evitar:** los pagos están en el ledger y los totales de cada tema son públicos. Quien los compare puede ver que en un tema llegaron más pagos que los que cuentan. Cuando hay pocos votos, o mirando el total justo cuando llega un pago, puede saber cuál no contó. Nunca lee por qué. También puede buscar de dónde nació una wallet.

## 3. La señal de un fan

"See something odd? Tell the team", en cada tema. Se escoge de cuatro opciones; no se escribe nada ni se nombra a nadie.

- Puede quien tiene **7 días de cuenta y un voto contado**, **3 veces por semana**, y una sola abierta por tema (`SignalRules`, en `clean_signals.py`).
- El equipo lee cuántas personas avisaron y qué vieron, **nunca quiénes**. Las wallets de un mismo origen cuentan como una.
- La respuesta sale en Trove: se está revisando, se confirmó o no se comprobó.
- Quien acierta gana el sello **Keen Eye**: uno por temporada, sin puntos, votos ni boletos. Nadie lo gana señalando a su propio grupo.
- Se guarda hasta 120 días, y se borra con la cuenta.

## 4. "Your standing", en Trove

Solo la ve su dueño: si tiene una invitación, cuántos de sus votos cuentan, cuáles no y por qué, cómo se cuida el conteo y en qué acabaron sus señales. **No hay puntaje de confianza:** todos los votos pesan igual.

La invitación sale ahí, en el Jury Room y al votar. Dice hasta cuándo vale, cómo seguir bien, qué pasa si se repite y cómo explicar un error, por Contacto.

## 5. El conteo

La regla está en `engine.py` y se cuenta igual al reconstruir desde la cadena ([DATOS_EN_RED.md](DATOS_EN_RED.md), 4.1):

- Un grupo con "un voto por tema" conserva el **primer** voto que alguna de sus wallets dio en ese tema. Los demás quedan con el motivo `group_one_vote`, **también los Boosts**. El primero puede moverse con la espera de siempre.
- Con la marca de error, los votos vuelven.
- Quien no está en ningún caso no cambia en nada.

**El dinero de los Boosts que dejan de contar no se mueve:** se queda en la cuenta del proyecto, igual que hoy con una wallet expulsada. Como el orden oficial ya no los suma, tampoco entran en los "votos retirados" de un caso. El panel del equipo dice cuántos son y cuánto suman. Qué hacer con él está por decidirse.

## 6. Qué se dice de la detección

El repositorio y las guías públicas cuentan solo la idea: se mira el origen de las wallets, y es una señal, no una prueba. **Desde cuántas wallets se arma un grupo vive en el servidor**, en `VR_GRUPO_MINIMO`. No lo escribas aquí, en un PR ni en un comentario. Mientras falte, el equipo ve todos los grupos que comparten origen, y el panel lo dice.

## 7. Variables (Render, `voteranking-lector`)

| Variable | Sin ella | Para qué |
| --- | --- | --- |
| `VR_CLEAN_COUNT` | Apagado | Con `1` se enciende todo lo de esta página |
| `VR_GRUPO_MINIMO` | Se ven todos los grupos | Desde cuántas wallets se muestra un grupo. Sirve también con Clean Count apagado |

Apagarlo otra vez esconde las páginas, la señal y el panel. Los casos quedan guardados, y un grupo con un voto por tema lo conserva hasta que se marque como error.

## 8. Dónde está

| Qué | Dónde |
| --- | --- |
| Casos, publicación y correcciones | `indexer/voteranking_indexer/clean_cases.py` |
| Señales, estado de la cuenta y sellos | `clean_signals.py` |
| Las decisiones del admin | `sanciones.py`, `decide` |
| Tablas | `migrations/0070_clean_count.sql` y `0071_casos_sin_direcciones.sql` |
| Lo que solo lee el dueño | `store.py`, `only_owner` |
| Páginas | `frontend/app/[lang]/clean-count/` |
| Dibujos, originales | `frontend/components/DibujosDeCleanCount.tsx` |
| Textos en seis idiomas | `limpio`, en `frontend/lib/i18n/` |
| Pruebas | `tests/test_clean_count.py`, `lib/cleanCount.test.ts`, `navegador/cleanCount.test.ts` |
