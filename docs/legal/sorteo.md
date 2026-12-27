# El Lucky Draw: sorteos de piezas únicas

> **BORRADOR.** Este texto es un punto de partida preparado sin asesoría legal. No es un documento vigente ni constituye consejo legal. Debe revisarlo un abogado de la jurisdicción donde opere el proyecto antes de publicarse.

Es la tercera parte de la página de términos (`/terms#lucky-draw`). **Solo se muestra con el sorteo encendido** (`VR_SORTEO=1` en el lector): lo apagado no se presenta como activo ([../LEGALES.md](../LEGALES.md)). Cómo funciona el sorteo por dentro: [../SORTEO.md](../SORTEO.md).

Lo pidió el dueño del proyecto el 26 de diciembre de 2026: aclarar en los términos cómo funciona, **con énfasis en que el premio no tiene valor económico y en que, salvo la participación en el ledger, no tiene costo**. El 27 de diciembre eligió que solo valgan las entradas del sitio; por eso lo dice el apartado S4.

Los números (3 semanas por boleto, 7 días, 5 personas, 18 años) son los de `DrawRules` en `indexer/voteranking_indexer/draws.py`. Si cambia una regla, cambia este texto y sus seis idiomas en `frontend/lib/legales/`.

## S1. Qué es el Lucky Draw

El Lucky Draw es un sorteo de piezas únicas del sitio, llamadas Treasures, entre los fans que votan y piden entrar. Celebra la participación: **nadie paga por entrar y nadie gana ni pierde dinero**.

A diferencia de un ranking, aquí decide la suerte. No se apuesta nada, y lo que se gana no tiene valor económico.

## S2. El premio no tiene valor económico

- El premio es un **Treasure**: un dibujo y una tonada únicos, que nacen de la huella que señaló al ganador y se muestran en su Trove.
- **No tiene valor económico.** No es dinero, XRP, un token ni un NFT, y no da derecho a participación, rendimiento ni propiedad alguna.
- **No se puede transferir, vender ni canjear**, dentro o fuera del sitio. Es de la wallet que lo ganó.
- voteRanking puede retirar un Treasure si la wallet que lo ganó es expulsada por fingir ser muchas personas.

## S3. Entrar no cuesta nada más que la red

- **voteRanking no cobra nada** por entrar, y no hay nada que comprar para tener boletos.
- Para entrar firmas en tu wallet un pago de **0.000001 XRP** (1 drop) a la cuenta del proyecto. Es el mínimo que admite la red para dejar escrita tu entrada en el ledger, más la comisión de la propia red. No es un precio, y es igual para todos.
- Mientras el proyecto opere en la **Testnet**, ese pago y esa comisión son XRP de prueba sin valor.
- Los boletos salen de seguir temas, que no cuesta: hoy, cada 3 semanas de la temporada en las que seguiste algún tema dan un boleto. **Los Empujones no dan boletos**: pagar no mejora tu suerte.

## S4. Quién entra y qué entradas valen

- Solo entra quien lo pide. Cada sorteo necesita su propia firma.
- **Solo vale la entrada que nace de una solicitud del sitio.** Un pago enviado directo a la red con la nota del sorteo no participa. No se borra ni se sanciona: queda en el ledger y sale marcado en la lista.
- Hoy, tu primer voto contado debe tener 7 días cuando cierra la lista, y con menos de 5 personas no hay sorteo; en ese caso nada se acumula para el siguiente.
- Las wallets con el mismo origen cuentan como una sola persona, y las wallets expulsadas no entran.
- Desde el sitio solo entran las cuentas que dijeron tener 18 años o más.

## S5. Cómo se elige al ganador

- Hay un sorteo cada semana y, al cierre de cada temporada, uno por cada tema y uno general. Cada persona puede ganar un sorteo semanal por temporada.
- Al cerrar la lista de entradas, el sitio la publica con su huella. El ganador sale de la huella de un ledger de XRPL que todavía no existe en ese momento, así que **nadie, tampoco voteRanking, puede elegirlo**.
- Cualquiera puede repetir la cuenta con lo que está publicado.
- Si la red ya no guarda el ledger necesario, o la red de prueba se reinicia, ese sorteo se anula.

## S6. Lo que queda público

- Al entrar, **tu wallet, cuántas semanas llevas siguiendo temas y tus boletos** quedan en la lista pública del sorteo, y tu entrada queda escrita en el ledger, que es público y permanente. Si ganas, tu wallet aparece como ganadora.
- **Por quién votaste no se publica**, y qué temas sigues tampoco. Si ocultas tus votos, el sitio te lo avisa antes de firmar.
- Al cierre de cada temporada, el sitio escribe en el ledger un acta con la huella de las listas y de los resultados.

---

### Pendiente para el abogado

- El apartado 0 de los términos dice que nada en la plataforma es un juego de azar. En el sorteo decide la suerte, sin apuesta y sin premio de valor económico; el apartado 0 se dejó como está.
- Que solo entren adultos desde el sitio es una cautela de quien lo construyó, no una decisión tomada: la confirma el dueño del proyecto.
