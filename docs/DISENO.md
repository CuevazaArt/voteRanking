# voteRanking: documento de diseño

> Versión 0.1, diciembre 2026. Nombre provisional del proyecto.

## 1. Idea

voteRanking es una web donde las **comunidades de fans** votan el orden de las cosas que les importan. El tema puede ser tan trivial como se quiera ("¿qué mago de la memorabilia es más poderoso?"): la relevancia la pone el fan.

- Cualquiera puede **postular** candidatos a un ranking.
- Los fans **votan** y el orden resultante es el ranking de la comunidad mundial.
- El único "premio" es **posicionar tu elemento por encima de otro**.

## 2. Por qué XRPL

El proyecto se construye sobre el ecosistema **XRP Ledger** para impulsar el uso de sus tecnologías:

- Se participa con **wallets registradas** de XRPL.
- Los votos se pagan en **drops** de XRP (1 XRP = 1 000 000 drops).
- Más adelante pueden añadirse contratos inteligentes; la primera versión no los necesita.

## 3. Cómo funciona un voto

1. El fan conecta su wallet (primero **Xaman**; después GemWallet, Crossmark u otras).
2. Elige un candidato de un ranking.
3. Firma un **pago de XRPL** a la cuenta del proyecto con un **memo** que identifica el voto.
4. El **lector de la cadena** (servicio en Python) ve el pago, lo valida y recalcula el ranking.

### Formato del memo (v0)

`MemoType` = `voteRanking/v0` (en hexadecimal, como exige XRPL) y `MemoData` = JSON:

```json
{"c": "magos", "r": "mas-poderoso", "k": "merlin"}
```

- `c`: comunidad
- `r`: ranking dentro de la comunidad
- `k`: candidato

### Costo de los votos

- **Primer voto gratis** por wallet y ranking (con reglas, ver puntos abiertos).
- **Revotar cuesta de forma cuadrática** en drops, lo que frena el spam. En el código de prueba, el voto número *n* (contando desde el segundo) cuesta `UNIDAD × (n-1)²` drops. La fórmula real está por decidir.

## 4. Interfaz

- Interactiva, **colorida y llena de gráficas**.
- Pantalla principal: una **línea de tiempo** con todos los participantes votados y su ranking según la comunidad mundial.
- Por ranking: barras con el orden actual y la evolución de los votos.

## 5. Arquitectura

```
[Navegador: Next.js + React + ECharts]
        |  conecta wallet (Xaman) y firma el pago
        v
[XRP Ledger (Testnet al inicio)]
        |  pagos con memo a la cuenta del proyecto
        v
[Lector en Python: xrpl-py]  -->  [Base de datos SQLite]
        |  API HTTP (FastAPI): /rankings, /timeline
        v
[Navegador muestra rankings y línea de tiempo]
```

| Pieza | Tecnología | Carpeta |
|---|---|---|
| Interfaz | Next.js, React, TypeScript, ECharts | `frontend/` |
| Wallet | Xaman (después otras) | `frontend/` |
| Lector de la cadena y ranking | Python, xrpl-py, FastAPI, SQLite | `indexer/` |
| Red | XRPL Testnet al inicio | — |

Empezamos en la **Testnet** de XRPL para que nadie gaste XRP real mientras se construye.

## 6. Economía (se diseña poco a poco)

Esto son notas, no código. Los drops llegan a una cuenta del proyecto y se destinan, en este orden de prioridad:

1. Mantener y desarrollar el proyecto, y pagar un sueldo modesto al equipo de desarrollo.
2. Si hay excedentes: publicidad del proyecto y pequeñas licencias de propiedad intelectual para mostrar arte oficial.
3. Si aún sobra: beneficencia o desarrollo de nuevas tecnologías.

## 7. Puntos abiertos

- ¿Quién paga la comisión de red (fee) del primer voto gratis?
- Reglas del primer voto gratis para evitar granjas de wallets.
- Fórmula cuadrática exacta y su unidad en drops.
- Quién modera las postulaciones y los rankings de cada comunidad.
- Cuándo y cómo entran los contratos inteligentes.
