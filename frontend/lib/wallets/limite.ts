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
const MONTO = 6;
const SEQUENCE = 4;
const LAST_LEDGER_SEQUENCE = 27;
const FEE = 8;
/** El primer byte de un monto en XRP; los demás montos miden más. */
const XRP = 0x40;

/** Los números de un pago firmado que explican por qué la red lo tomó o no. */
export type Numeros = { secuencia?: number; limite?: number; comision?: number };

/** Lee esos números de una transacción firmada (en hexadecimal). Lo que no lleva, o no
 * se entiende, falta. Los campos van en orden de tipo: los que interesan están al
 * principio, y se deja de leer en el primero que no se conoce. */
export function numerosDelPago(hex: string | null | undefined): Numeros {
  const n: Numeros = {};
  if (!hex || hex.length % 2 || !/^[0-9a-f]+$/i.test(hex)) return n;
  const b = hex.match(/../g)!.map((par) => parseInt(par, 16));
  const numero = (desde: number, largo: number) => b.slice(desde, desde + largo).reduce((suma, x) => suma * 256 + x, 0);
  let i = 0;
  let anterior = 0;
  while (i < b.length) {
    const cabeza = b[i++];
    // El tipo y el campo van en medio byte cada uno; el que no cabe sigue en otro byte.
    const tipo = cabeza >> 4 || b[i++];
    const campo = cabeza & 15 || b[i++];
    const largo = tipo === UINT16 ? 2 : tipo === UINT32 ? 4 : tipo === MONTO && b[i] === XRP ? 8 : 0;
    if (!largo || tipo < anterior || campo === undefined || i + largo > b.length) break;
    if (tipo === UINT32 && campo === SEQUENCE) n.secuencia = numero(i, 4);
    if (tipo === UINT32 && campo === LAST_LEDGER_SEQUENCE) n.limite = numero(i, 4);
    // El primer byte es el de arriba; el monto va en los otros 7.
    if (tipo === MONTO && campo === FEE) n.comision = numero(i + 1, 7);
    i += largo;
    anterior = tipo;
  }
  return n;
}

/** El `LastLedgerSequence` de una transacción firmada, o null si no lo lleva o no se
 * entiende. */
export const ultimoLedger = (hex: string | null | undefined): number | null => numerosDelPago(hex).limite ?? null;
