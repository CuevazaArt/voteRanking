// Hasta cuándo puede entrar un pago firmado (docs/FIRMA_EN_XAMAN.md, regla 4).
//
// Un pago de XRPL lleva dentro el último ledger en el que se acepta
// (`LastLedgerSequence`). Si la red estaba ocupada y no entró para entonces, ya
// no entra nunca: es la única forma segura de decir "vota otra vez" sin que
// alguien pague dos veces.

/** Cuántos ledgers damos para que entre un voto: unos 5 minutos. Xaman suma este
 * número al ledger del momento, porque es menor que 32570. Sin él pone cerca de
 * 20, un minuto, y un voto que la red dejó en la fila vencía ahí. */
export const LEDGERS_PARA_ENTRAR = 100;

const UINT16 = 1;
const UINT32 = 2;
const LAST_LEDGER_SEQUENCE = 27;

/** El `LastLedgerSequence` de una transacción firmada (en hexadecimal), o null si
 * no lo lleva o no se entiende. Los campos van en orden de tipo: basta leer los
 * números del principio. */
export function ultimoLedger(hex: string | null | undefined): number | null {
  if (!hex || hex.length % 2 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const b = hex.match(/../g)!.map((par) => parseInt(par, 16));
  let i = 0;
  while (i < b.length) {
    const cabeza = b[i++];
    // El tipo y el campo van en medio byte cada uno; el que no cabe sigue en otro byte.
    const tipo = cabeza >> 4 || b[i++];
    const campo = cabeza & 15 || b[i++];
    if (tipo !== UINT16 && tipo !== UINT32) return null;
    const largo = tipo === UINT16 ? 2 : 4;
    if (campo === undefined || i + largo > b.length) return null;
    if (tipo === UINT32 && campo === LAST_LEDGER_SEQUENCE) return b.slice(i, i + 4).reduce((n, x) => n * 256 + x, 0);
    i += largo;
  }
  return null;
}
