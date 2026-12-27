# voteRanking en varias cadenas

> **Palabras de hoy:** desde el 24 de diciembre de 2026 el sitio usa las de [GLOSARIO.md](GLOSARIO.md). Lo que aquí se llama "ranking" cuando se vota es hoy un **tema**, y la "comunidad" que agrupa contenido, una **galaxia**.

> Decisión del fundador (13 de diciembre de 2026): **núcleo listo para varias cadenas, lanzando solo en XRPL.** [Decidido]
>
> Este documento explica qué quedó preparado, qué falta y qué riesgos trae sumar cadenas. Comparación previa en `COMPARACION-CADENAS.md`.

## 1. Qué significa "núcleo listo para varias"

- **Hoy solo funciona XRPL** (Testnet y Devnet). No se activa ninguna otra cadena ni la red principal.
- El código ya no da por hecho que existe una sola cadena. Sumar una nueva es escribir un adaptador y una wallet, no rehacer el sistema.
- El formato del voto es el mismo en todas: comunidad, ranking y candidato (`{"c", "r", "k"}`), ver `DISENO.md` §3.

## 2. Qué quedó preparado en el código

| Pieza | Dónde | Qué hace |
|---|---|---|
| Voto común | `indexer/voteranking_indexer/chains/__init__.py` (`ChainVote`) | Formato único de un voto leído de cualquier cadena |
| Adaptadores | `chains/__init__.py` (`ChainAdapter`, `REGISTRY`) | Un lector por cadena; el registro solo tiene redes de prueba |
| XRPL | `chains/xrpl.py` | Lee los pagos con memo a la cuenta del proyecto, y dice cuál es el último ledger validado (`latest_block`) |
| Reinicios de la red de prueba | `ingest.py` (`RestartWatch`) | Si la red quedó por detrás del cursor varias vueltas seguidas, se reinició: el lector archiva los votos leídos y se resincroniza solo, igual que `resync`, y lo anota en el log ([DATOS_EN_RED.md](DATOS_EN_RED.md), sección 7). Un adaptador nuevo debe implementar `latest_block` para tenerlo |
| Copia completa | `ChainCopy`, tabla `chain_transactions` | Guarda entera cada transacción nuestra ([DATOS_EN_RED.md](DATOS_EN_RED.md), sección 1 bis). `fetch_since` devuelve los votos y las copias |
| Almacén | `store.py` | Cada voto guarda su cadena; un cursor de lectura por cadena |
| Configuración | `VR_CHAINS` en `.env` | Qué cadenas leer; rechaza las que no están registradas. Hoy hay un solo nodo (`VR_XRPL_URL`), así que el lector acepta una sola cadena y exige que el nodo sea de su red |
| API | `/config` y `?chain=` en `/topics/.../wallet/...` | Dice qué cadenas hay y cuenta los votos de una wallet en su cadena |
| Cadenas en la web | `frontend/lib/chains.ts` | Nombre, familia y unidad mínima de cada cadena |
| Wallets | `frontend/lib/wallets/` | Un conector por familia; hoy solo Xaman para XRPL |

Las [tres reglas de uso del ledger](DATOS_EN_RED.md#1-bis-las-tres-reglas-de-uso-del-ledger) valen también para cualquier cadena que se sume.

## 3. Cómo se sumaría una cadena

1. Escribir su adaptador en `indexer/voteranking_indexer/chains/` y agregarlo a `REGISTRY`, solo con su red de prueba. Antes de leer dos cadenas a la vez, darle a cada una su propio nodo (hoy `config.py` lo impide a propósito).
2. Agregarla en `frontend/lib/chains.ts` y, si es de otra familia, su conector en `frontend/lib/wallets/`.
3. En cadenas tipo Ethereum (Base, XRPL EVM, Ethereum y otras), escribir un contrato que reciba los votos y **auditarlo** antes de usarlo con dinero real.
4. Resolver antes los puntos abiertos de la sección 4.

Un solo adaptador de la familia Ethereum serviría para varias cadenas a la vez. Cadenas de otras familias, como Solana, requieren su propio adaptador y wallet.

## 4. Riesgos y puntos abiertos [Abierto]

- **Antispam entre cadenas.** Una persona puede tener wallets en varias cadenas. Hoy el voto gratis y el costo cuadrático se cuentan por wallet **dentro de su cadena**, así que con varias cadenas podría votar gratis varias veces. Es lo más difícil de resolver antes de sumar otra cadena. Ideas a evaluar: limitar el voto gratis a una cadena, vincular wallets de distintas cadenas a una misma cuenta, o aceptar el riesgo con un costo mayor fuera de XRPL.
- **Reserva de XRPL.** La reserva de 1 XRP por cuenta frena la creación masiva de wallets en XRPL. Las demás cadenas no tienen ese freno.
- **Costo justo.** El voto costaría distinto según la cadena. Habría que fijar el costo en una medida común, no en la unidad de cada cadena.
- **Tesorería.** Habría fondos en cada cadena, con más contabilidad y más temas legales.
- **Objetivo del proyecto.** Sumar cadenas diluye la meta de hacer crecer el ecosistema XRPL.
- **Seguridad.** Cada cadena y cada contrato agregan puntos de ataque.

## 5. Lo que no cambia

- Solo redes de prueba. El lector y la web rechazan la red principal.
- Sin custodia de fondos y sin claves en el repositorio.
- Las decisiones grandes de arquitectura se consultan con el fundador antes de construirlas.
