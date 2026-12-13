# ¿Qué blockchain conviene a voteRanking?

> Comparación para decidir. **Nada está cambiado en el código:** el prototipo sigue en la Testnet de XRPL hasta que el fundador elija. Datos revisados el 13 de diciembre de 2026.

Se mide con las prioridades del proyecto (ver `DISENO.md`, sección 1 bis): primero accesibilidad y experiencia de voto, luego costo por voto, facilidad para crear la wallet, protección contra multicarteras e integración y difusión.

## Opciones

### A. XRPL (lo que hay hoy)

- **Votar:** un pago con memo, sin contratos inteligentes. Ya funciona en el código.
- **Costo por voto:** la comisión de red es una fracción mínima de XRP.
- **Crear la wallet:** hay que instalar una app (Xaman u otra) y guardar la clave de recuperación. Para activar la cuenta se bloquea una **reserva de 1 XRP** (más 0,2 XRP por cada objeto que tenga la cuenta).
- **Multicarteras:** esa reserva encarece crear muchas wallets, que es justo el contrapeso que eligió el fundador.
- **Ecosistema:** cumple el objetivo original de impulsar XRPL. Comunidad más pequeña que la de Ethereum.

### B. Ethereum (red principal)

- **Costo por voto:** variable y, en momentos de mucho uso, alto para votos pequeños y frecuentes.
- **Crear la wallet:** MetaMask o similar; misma fricción de clave de recuperación.
- **Ecosistema:** el más grande, pero el costo choca con "votar fácil y barato". No encaja con el prototipo.

### C. Base (red de capa 2 de Ethereum)

- **Costo por voto:** muy bajo; la documentación de Base pone como ejemplo unos 0,002 dólares de ejecución para una transacción grande, más una pequeña comisión de datos.
- **Crear la wallet:** la mejor de todas. Las *smart wallets* se crean con una **passkey** (huella o Face ID), **sin frase de recuperación** y sin instalar nada.
- **Voto gratis real:** la app puede **pagar la comisión por el usuario** (paymaster), así el primer voto es gratis de verdad.
- **Multicarteras:** sin reserva, crear wallets es casi gratis; habría que buscar otro freno (por ejemplo, peso ganado del fan o verificación).
- **Costo de cambiar:** requiere contratos inteligentes en Solidity y rehacer el lector; se abandona el objetivo de impulsar XRPL.

### D. XRPL EVM Sidechain

- Red compatible con Ethereum, conectada a XRPL, que **usa XRP para pagar comisiones**; está en red principal desde 2025.
- Permite contratos inteligentes en Solidity sin salir del ecosistema XRP.
- Ecosistema y uso todavía pequeños; las wallets son del estilo MetaMask, con la misma fricción.

## Resumen

| Criterio | XRPL | Ethereum | Base | XRPL EVM |
|---|---|---|---|---|
| Experiencia de voto y wallet | Media (app + reserva) | Baja | **Alta** (passkey, voto patrocinado) | Media |
| Costo por voto | **Mínimo** | Alto y variable | Muy bajo | Bajo |
| Freno a multicarteras | **Reserva de 1 XRP** | Comisiones | Débil | Débil |
| Impulsa el ecosistema XRPL | **Sí** | No | No | Sí |
| Cambio de código | Ninguno | Grande | Grande | Grande |

## Recomendación

**Seguir en XRPL para el prototipo.** Es lo único que cumple el objetivo de impulsar XRPL, mantiene el freno a multicarteras que se eligió y no obliga a rehacer nada. La fricción de la wallet se puede bajar con una guía de creación y con el voto gratis bien visible.

Si con usuarios reales la creación de la wallet resulta ser la gran barrera, **Base** es la alternativa más fuerte para la accesibilidad, a cambio de dejar XRPL y buscar otro freno a las multicarteras. La **XRPL EVM Sidechain** sirve si más adelante se necesitan contratos inteligentes sin salir del ecosistema XRP.

## Fuentes

- Reservas de XRPL: https://xrpl.org/docs/concepts/accounts/reserves
- Comisiones de Base: https://docs.base.org/chain/fees
- Smart wallet de Coinbase: https://help.coinbase.com/en/wallet/getting-started/smart-wallet
- XRPL EVM Sidechain en red principal: https://ripple.com/insights/xrpl-evm-sidechain-mainnet-is-live/
