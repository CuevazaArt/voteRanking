# El voto oculto: "Hidden on voteRanking"

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

Decidido por Juan el 21 de diciembre de 2026 ("Sí, así"). Un interruptor para toda la cuenta, **apagado de origen**. El voto cuenta igual, pero el sitio no dice de quién es.

No se llama "secreto" en ningún idioma, porque no lo es: en XRP Ledger cualquiera que conozca la dirección lo ve. El interruptor lo dice ahí mismo.

## Qué cambia al prenderlo

Cubre los votos de antes y los que vengan. Apagarlo los vuelve a mostrar.

También saca a la persona del ranking de fans ([RANKING_DE_FANS.md](RANKING_DE_FANS.md)), porque sus puntos salen de sus votos. Apagarlo no la regresa: volver a entrar es otra decisión suya.

Con la página pública y los retos ([RETOS_Y_PERFIL.md](RETOS_Y_PERFIL.md), apagados), apaga las partes que salen de los votos y borra los retos y las respuestas de la persona. Puede volver a retar, pero solo después de leer que ese voto se verá.

| Dónde | Qué pasa con el voto oculto |
| --- | --- |
| Tablas, historia, tendencias, portada, "The Galaxy" | Nada: cuenta igual |
| `GET /timeline` (el pulso de votos) | El punto se queda y `wallet` va vacía |
| `GET /votes/{cadena}/{tx}` | El veredicto se queda y `wallet` va vacía |
| `GET /topics/…/history` | `tx_hash` va vacío, porque con él XRPL dice la wallet |
| `GET /topics/…/wallet/{wallet}` | Solo `hidden: true`: ni votos ni precio, que diría cuántos pagó |

Con Clean Count encendido, esas rutas contestan así para todas las wallets, y la historia y el pulso van además por día ([CLEAN_COUNT.md](CLEAN_COUNT.md), sección 2).

Lo que **no** cambia, a propósito: la sanción de una wallet expulsada sigue siendo pública ([SANCIONES.md](SANCIONES.md)), salvo con Clean Count encendido, y el equipo sigue viendo los grupos de wallets con el mismo origen y cuántos votos suman, sin el detalle de por quién votaron. Un caso publicado de Clean Count dice qué candidato recibió los votos del grupo, sumados, y no qué wallets fueron ni qué votó cada una ([CLEAN_COUNT.md](CLEAN_COUNT.md)). En la liga de agentes los votos son públicos al encenderse un tema, pero son de la wallet del agente: el dueño sale solo si lo elige, y si tiene sus votos ocultos se le avisa antes ([LIGA_DE_AGENTES.md](LIGA_DE_AGENTES.md)).

Las imágenes para compartir nunca llevaron la wallet de quien votó: la de "Voté por X" dice el candidato, y compartirla es decisión de cada quien.

## La lista de votos es solo de su dueño

Esto vale para todas las cuentas, con el interruptor prendido o apagado:

- `GET /jury-room/account/votes` y `GET /jury-room/account/votes/{tema}` contestan lo de quien abrió la sesión, y de nadie más. No aceptan otra dirección.
- `GET /wallets/{wallet}/votes`, que antes le daba esa lista a cualquiera, ahora contesta 403 (`owner_only`) y la sanción pública, si la hay.
- Qué votos leyó cada quien en el ledger ([MISIONES.md](MISIONES.md), "La prueba de lectura") sale solo en `GET /jury-room/account/votes`, y entre qué números elige, solo en `GET /jury-room/account/ledger-reads`, los dos con su sesión. Ninguna lectura pública lo dice.
- El toque "Sigo con…" ([SEGUIR_UN_TEMA.md](SEGUIR_UN_TEMA.md)) sale solo en `GET /jury-room/account/follows` y en `GET /jury-room/account/votes`, con la sesión de su dueño. Diría en qué temas votó, así que ninguna lectura pública lo dice, tampoco la lista de un sorteo.
- `GET /jury-room/account/missions` da la estantería solo a su dueño. Con el voto oculto, la tarjeta de una pieza no nombra el ranking y su enlace lleva a `/trove/missions` ([MISIONES.md](MISIONES.md)).

La página del inicio tampoco manda ya la dirección de quien votó: la gráfica no la usa.

## Lo que no alcanza a tapar

- **XRPL.** Quien tenga la dirección ve los pagos con su ranking y su candidato.
- **Atar cabos.** El pulso muestra la hora de cada voto. Alguien que compare esas horas con la cadena llega a la misma respuesta que ya tenía en XRPL.
- **Lo que ya se copió** antes de prenderlo.
- Si la persona borra su cuenta, el interruptor se borra con ella y sus votos dejan de estar ocultos aquí.

## Cómo está hecho

`forum_members.votes_hidden` (migración `0021`). En `store.py`, `HIDDEN` y `VISIBLE_WALLET` son el único lugar que decide si se dice de quién es un voto: **toda lectura pública nueva que lleve la wallet o el pago de un voto debe usarlos**.

El ranking de fans lleva además un candado en la base: con `votes_hidden` prendido, `fan_ranking_at` tiene que estar vacío (migración `0029`).

La prueba `test_no_public_read_says_who_voted` recorre sola todas las lecturas sin sesión del lector, también las que se agreguen después, y falla si una dice la wallet o el pago de quien se ocultó.

La web pregunta con la sesión si el lector lo anuncia (`owner_votes` en `/jury-room/me`). Con un lector anterior usa la ruta de antes y no enseña el interruptor.

Si alguien oculta sus votos y su sesión se cierra, la hoja de voto le pide entrar antes de ofrecerle un voto: sin saber qué lleva, podría ofrecerle como gratis uno que ya no lo es.
