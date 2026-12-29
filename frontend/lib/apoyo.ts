// El botón Apoyar: una donación voluntaria al proyecto (docs/APOYO.md).
// Lógica pura, sin React, sin red y sin dependencias: se prueba con
// `npm test` (apoyo.test.ts).
//
// Un apoyo NO es un voto. Es un pago a la cuenta del proyecto con una nota
// propia (`voteRanking/apoyo/v1`, con un dibujo de gracias), distinta de las
// notas de voto, así que el lector no lo cuenta en ningún tema
// (indexer/voteranking_indexer/memo.py).
//
// Hoy hay una sola forma de apoyar: XRP de prueba en la Testnet de XRPL,
// firmado con la wallet de siempre. La lista FORMAS_DE_APOYO es el lugar
// donde se suman otras cuando se decida (otras criptos, medios de pago).
import { GRACIAS } from "./gracias.ts";
import { escribirNumero } from "./numeros.ts";

/** La nota vacía de un apoyo, y la que lleva el dibujo de gracias. Deben coincidir
 * con MEMO_TYPE_SUPPORT y MEMO_TYPE_THANKS del lector. */
export const MEMO_TYPE_APOYO = "voteRanking/apoyo/v0";
export const MEMO_TYPE_GRACIAS = "voteRanking/apoyo/v1";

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

/**
 * El aviso mientras se escribe: el mismo problema que diría el botón, pero solo
 * si seguir tecleando ya no lo arregla. Así "5000" avisa al instante y "0", que
 * puede acabar en "0.5", no regaña a medio número. El campo vacío no avisa.
 */
export function problemaAlEscribir(texto: string, forma: FormaDeApoyo): ProblemaDeMonto | null {
  const leido = leerMonto(texto, forma);
  if (leido.ok || leido.problema === "vacio") return null;
  return leerMonto(`${texto.trim()}9`, forma).ok ? null : leido.problema;
}

/** 2500000 unidades -> "2,5 XRP" en español. En la Testnet es XRP de prueba, sin valor. */
export function formatoDeMonto(unidades: number, forma: FormaDeApoyo, idioma = "es-MX"): string {
  const monto = unidades / forma.unidadesPorMoneda;
  return `${escribirNumero(monto, idioma, { maximumFractionDigits: forma.decimales })} ${forma.moneda}`;
}

// ---- La transacción ----

const aHex = (s: string) =>
  Array.from(new TextEncoder().encode(s))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

/** Los bytes de dibujo que caben: la red admite 1,024 de notas y esta gasta 27 en
 * su envoltura, su tipo y sus largos. Pasarse es perder el pago. */
export const CABE_EN_LA_NOTA = 997;

/**
 * La nota que distingue un apoyo de un voto: un dibujo de gracias, el mismo para
 * todos (gracias.ts). No dice nada de quien apoya. Si el dibujo no se puede usar,
 * la nota va vacía (`{}`), y el apoyo sale igual. Es la misma nota que arma el
 * servidor (indexer/voteranking_indexer/gracias.py).
 */
export function memoDeApoyo(dibujo: string = GRACIAS) {
  const sirve = dibujo.trim() !== "" && /^[\n -~]*$/.test(dibujo) && dibujo.length <= CABE_EN_LA_NOTA;
  return sirve
    ? { Memo: { MemoType: aHex(MEMO_TYPE_GRACIAS), MemoData: aHex(dibujo) } }
    : { Memo: { MemoType: aHex(MEMO_TYPE_APOYO), MemoData: aHex("{}") } };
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

/**
 * Qué tan grande es la fiesta de gracias, de 1 a 5, según el monto: el
 * sugerido más chico da 1 y cada escalón multiplica el monto por cinco.
 */
export function fuerzaDelApoyo(unidades: number, forma: FormaDeApoyo): number {
  const base = aUnidades(Math.min(...forma.montos), forma);
  if (unidades <= base) return 1;
  return Math.min(5, 1 + Math.floor(Math.log(unidades / base) / Math.log(5) + 1e-9));
}
