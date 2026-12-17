// El botón Apoyar: una donación voluntaria al proyecto (docs/APOYO.md).
// Lógica pura, sin React, sin red y sin dependencias: se prueba con
// `npm test` (apoyo.test.ts).
//
// Un apoyo NO es un voto. Es un pago a la cuenta del proyecto con una nota
// propia (`voteRanking/apoyo/v0`), distinta de las notas de voto, así que el
// lector no lo cuenta en ningún ranking (indexer/voteranking_indexer/memo.py).
//
// Hoy hay una sola forma de apoyar: XRP de prueba en la Testnet de XRPL,
// firmado con la wallet de siempre. La lista FORMAS_DE_APOYO es el lugar
// donde se suman otras cuando Juan lo decida (otras criptos, medios de pago).

/** La nota de un apoyo. Debe coincidir con MEMO_TYPE_SUPPORT del lector. */
export const MEMO_TYPE_APOYO = "voteRanking/apoyo/v0";

/**
 * Una forma de apoyar al proyecto.
 *
 * Hoy solo existe el tipo "wallet": un pago en una cadena, firmado por la
 * wallet de quien apoya. Para sumar un medio de pago que no es una cadena
 * (tarjeta, transferencia, un procesador de pagos) se agrega aquí otro tipo,
 * con sus propios campos, y su panel en components/SupportPanel.tsx.
 */
export type FormaDeApoyo = {
  id: string;
  tipo: "wallet";
  /** Id de la cadena en lib/chains.ts. Solo redes de prueba. */
  cadena: string;
  /** Cómo se llama la moneda frente a la persona. */
  moneda: string;
  /** Cuántas unidades mínimas hay en una moneda (1 XRP = 1,000,000 drops). */
  unidadesPorMoneda: number;
  /** Decimales que acepta el monto escrito a mano. */
  decimales: number;
  /** Montos sugeridos, en la moneda. El de `sugerido` sale elegido. */
  montos: number[];
  sugerido: number;
  /** El monto libre más chico y más grande que se acepta, en la moneda. */
  minimo: number;
  maximo: number;
  /** false: está en la lista pero todavía no se ofrece. */
  activa: boolean;
};

// Los montos y los topes son un punto de partida: evitan un dedazo, no son
// una regla de negocio. En la Testnet el XRP es de prueba y no vale dinero.
export const FORMAS_DE_APOYO: FormaDeApoyo[] = [
  {
    id: "xrp-testnet",
    tipo: "wallet",
    cadena: "xrpl-testnet",
    moneda: "XRP",
    unidadesPorMoneda: 1_000_000,
    decimales: 6,
    montos: [1, 5, 20],
    sugerido: 5,
    minimo: 0.1,
    maximo: 1000,
    activa: true,
  },
];

/** Las formas de apoyar que se ofrecen hoy, en el orden en que se muestran. */
export const formasActivas = (formas: FormaDeApoyo[] = FORMAS_DE_APOYO) => formas.filter((f) => f.activa);

/** La forma de apoyar para una cadena, si está activa. */
export function formaParaCadena(cadena: string, formas: FormaDeApoyo[] = FORMAS_DE_APOYO): FormaDeApoyo | undefined {
  return formasActivas(formas).find((f) => f.tipo === "wallet" && f.cadena === cadena);
}

// ---- El monto ----

export type ProblemaDeMonto = "vacio" | "formato" | "minimo" | "maximo";
export type MontoLeido = { ok: true; unidades: number } | { ok: false; problema: ProblemaDeMonto };

/** Un monto en la moneda, pasado a unidades mínimas sin errores de redondeo. */
export function aUnidades(monto: number, forma: FormaDeApoyo): number {
  return Math.round(monto * forma.unidadesPorMoneda);
}

/**
 * Lee el monto que la persona escribió ("2.5" o "2,5") y lo pasa a unidades
 * mínimas. Se lee como texto, dígito por dígito: nada de decimales flotantes
 * con dinero. No acepta signos, exponentes ni separadores de miles.
 */
export function leerMonto(texto: string, forma: FormaDeApoyo): MontoLeido {
  const limpio = texto.trim().replace(",", ".");
  if (!limpio) return { ok: false, problema: "vacio" };
  const partes = /^(\d{1,12})(?:\.(\d*))?$|^\.(\d+)$/.exec(limpio);
  if (!partes) return { ok: false, problema: "formato" };
  const enteros = partes[1] ?? "0";
  const fraccion = partes[2] ?? partes[3] ?? "";
  if (fraccion.length > forma.decimales) return { ok: false, problema: "formato" };
  const porMoneda = forma.unidadesPorMoneda;
  const unidades = Number(enteros) * porMoneda
    + Math.round(Number(`0.${fraccion || "0"}`) * porMoneda);
  if (unidades < aUnidades(forma.minimo, forma)) return { ok: false, problema: "minimo" };
  if (unidades > aUnidades(forma.maximo, forma)) return { ok: false, problema: "maximo" };
  return { ok: true, unidades };
}

/** 2500000 unidades -> "2.5 XRP". En la Testnet es XRP de prueba, sin valor. */
export function formatoDeMonto(unidades: number, forma: FormaDeApoyo, idioma = "es-MX"): string {
  const monto = unidades / forma.unidadesPorMoneda;
  return `${monto.toLocaleString(idioma, { maximumFractionDigits: forma.decimales })} ${forma.moneda}`;
}

// ---- La transacción ----

const aHex = (s: string) =>
  Array.from(new TextEncoder().encode(s))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

/**
 * La nota que distingue un apoyo de un voto. Los datos van vacíos (`{}`): la
 * nota no dice nada de quien apoya. Si un día el apoyo lleva algo más, se
 * agrega aquí y sube la versión.
 */
export function memoDeApoyo() {
  return { Memo: { MemoType: aHex(MEMO_TYPE_APOYO), MemoData: aHex("{}") } };
}

/**
 * El pago que firma la wallet: de quien apoya a la cuenta del proyecto, por
 * `unidades` (drops en XRPL), con la nota de apoyo. Lanza un error antes de
 * pedir la firma si falta la cuenta o el monto no es un entero positivo.
 */
export function transaccionDeApoyo(cuentaDelProyecto: string, unidades: number) {
  if (!cuentaDelProyecto) throw new Error("The project account is missing");
  if (!Number.isSafeInteger(unidades) || unidades <= 0) throw new Error("The amount must be a positive whole number");
  return {
    TransactionType: "Payment" as const,
    Destination: cuentaDelProyecto,
    Amount: String(unidades),
    Memos: [memoDeApoyo()],
  };
}

// ---- Después de apoyar ----

// El explorador oficial de cada red de prueba, para ver la transacción.
const EXPLORADORES: Record<string, string> = {
  "xrpl-testnet": "https://testnet.xrpl.org/transactions/",
  "xrpl-devnet": "https://devnet.xrpl.org/transactions/",
};

/** Enlace para ver un apoyo en la cadena, o null si no hay con qué armarlo. */
export function enlaceDelExplorador(cadena: string, txid: string | null | undefined): string | null {
  const base = EXPLORADORES[cadena];
  if (!base || !txid || !/^[0-9A-Fa-f]{64}$/.test(txid)) return null;
  return `${base}${txid.toUpperCase()}`;
}

/**
 * Qué tan grande es la fiesta de gracias, de 1 a 5, según el monto: el
 * sugerido más chico da 1 y cada escalón multiplica el monto por cinco.
 */
export function fuerzaDelApoyo(unidades: number, forma: FormaDeApoyo): number {
  const base = aUnidades(Math.min(...forma.montos), forma);
  if (unidades <= base) return 1;
  return Math.min(5, 1 + Math.floor(Math.log(unidades / base) / Math.log(5) + 1e-9));
}
