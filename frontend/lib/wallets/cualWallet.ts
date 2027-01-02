// Con qué wallet se vota en este navegador (docs/OTHER_WALLETS.md).
//
// Xaman es la de siempre y no pasa por aquí. Las otras viven en su propio pedazo de
// JavaScript (lib/wallets/otras/), que solo se descarga si alguien la elige o si este
// navegador ya la usaba. Aquí queda lo mínimo para saberlo, porque esto sí viaja con el sitio.
import type { TextosDeWallets } from "../i18n/wallets/es.ts";
import type { Donde } from "./otras/tipos.ts";
import type { WalletConnector } from "./types.ts";

/** Lo que la página necesita saber de la que firma aquí mismo, además de que es una wallet (otras/tipos.ts). */
export type LaQueFirmaAqui = { textos: TextosDeWallets; donde: Donde; avisaDeRed?: true; seQueda?: true; logo?(): string | undefined };

/** Qué wallet eligió este navegador y de quién es. Solo si no es Xaman. */
export const CLAVE_DE_OTRA_WALLET = "vr-otra-wallet";
/** Este navegador abrió la puerta de la prueba: "1", con todas las wallets; "fans", viendo el sitio como
 * el día que se abran (otras/ensayo.ts). */
const PUERTA = "vr-prueba-wallets";
/** La última vez que se conectó aquí no fue con Xaman. Se queda al salir. */
const USO_OTRA = "vr-uso-otra-wallet";

export type OtraWallet = { id: string; address: string | null };

let memoria: OtraWallet | null = null; // si el navegador no deja guardar

/** La wallet que recuerda este navegador, o null si es Xaman o ninguna. */
export function otraRecordada(): OtraWallet | null {
  try {
    const dicho = JSON.parse(localStorage.getItem(CLAVE_DE_OTRA_WALLET) ?? "null") as Partial<OtraWallet> | null;
    return typeof dicho?.id === "string" ? { id: dicho.id, address: typeof dicho.address === "string" ? dicho.address : null } : null;
  } catch {
    return memoria;
  }
}

export function recordarOtra(otra: OtraWallet | null): void {
  memoria = otra;
  try {
    if (otra) {
      localStorage.setItem(CLAVE_DE_OTRA_WALLET, JSON.stringify(otra));
      localStorage.setItem(USO_OTRA, "1");
    } else localStorage.removeItem(CLAVE_DE_OTRA_WALLET);
  } catch {
    // Queda en la memoria de la página.
  }
}

/** La persona eligió Xaman. */
export function elegirXaman(): void {
  recordarOtra(null);
  try {
    localStorage.removeItem(USO_OTRA);
  } catch {
    // Tampoco se había guardado.
  }
}
/** ¿La última vez entró aquí con otra? */
export function usoOtra(): boolean {
  try {
    return localStorage.getItem(USO_OTRA) === "1";
  } catch {
    return false;
  }
}

/** Las wallets que se ofrecen en este navegador además de Xaman. */
export type Ofrecidas = "todas" | readonly string[];
const NINGUNA: Ofrecidas = [];

/** Cuáles se ofrecen aquí. `dicho` es lo que contestó el servidor (signed_votes.py): `open`, las
 * que ya puede usar cualquiera; `trial`, que hay cuentas probando las demás. Esas solo salen a quien
 * abrió el sitio con `?wallets=try`, y a nadie más se le nombran. */
export function lasQueSeOfrecen(dicho: unknown, direccion?: string): Ofrecidas {
  const { open, trial } = (typeof dicho === "object" && dicho !== null ? dicho : {}) as { open?: unknown; trial?: unknown };
  if (trial === true && puertaAbierta(direccion) === "1") return "todas";
  return Array.isArray(open) && open.length ? open.filter((id) => typeof id === "string") : NINGUNA;
}
export const seOfrece = (ofrecidas: Ofrecidas, id: string): boolean => ofrecidas === "todas" || ofrecidas.includes(id);

/** Las que también funcionan en el celular, porque abren su propia ventana web. */
const EN_EL_CELULAR = ["xyra", "ghostsig"];
export const hayParaElCelular = (ofrecidas: Ofrecidas): boolean => EN_EL_CELULAR.some((id) => seOfrece(ofrecidas, id));

/** Lo que el sitio le anuncia a cualquiera: las abiertas y las que están en mantenimiento. null si no hay
 * ninguna abierta: entonces no se nombra otra wallet en ninguna parte. La puerta de la prueba no cuenta. */
export type Anunciadas = { open: readonly string[]; paused: readonly string[] };
export function lasQueSeAnuncian(dicho: unknown): Anunciadas | null {
  const { open, paused } = (typeof dicho === "object" && dicho !== null ? dicho : {}) as { open?: unknown; paused?: unknown };
  const nombres = (lista: unknown) => (Array.isArray(lista) ? lista.filter((id): id is string => typeof id === "string") : []);
  return nombres(open).length ? { open: nombres(open), paused: nombres(paused) } : null;
}

/** ¿Hay que enseñarle el sitio a este navegador como el día que se abran? Solo mientras dura la prueba. */
export const ensaya = (dicho: unknown, direccion?: string): boolean =>
  (dicho as { trial?: unknown } | null | undefined)?.trial === true && puertaAbierta(direccion) === "fans";

const PUERTAS: Record<string, string> = { try: "1", fans: "fans", no: "" }; // con "no" se cierra
/** La puerta de la prueba que abrió este navegador, si abrió alguna. */
function puertaAbierta(direccion = typeof location === "undefined" ? "" : location.search): string | null {
  const toca = PUERTAS[new URLSearchParams(direccion).get("wallets") ?? ""] ?? null;
  try {
    if (toca) localStorage.setItem(PUERTA, toca);
    else if (toca === "") localStorage.removeItem(PUERTA);
    return localStorage.getItem(PUERTA);
  } catch {
    return toca;
  }
}

/** Lo que sabe hacer la wallet del sitio además de una wallet: cambiar por otra. */
export type WalletDelSitio = WalletConnector & {
  /** Pasa a usar otra wallet, o con null vuelve a Xaman. */
  usar(otra: WalletConnector | null): void;
  /** La otra wallet en uso, o null si es Xaman. */
  otra(): WalletConnector | null;
  /** Avisa cuando cambia. Devuelve cómo dejar de avisar. */
  alCambiar(aviso: () => void): () => void;
};

/**
 * La wallet del sitio: Xaman, salvo que la persona haya elegido otra. Es siempre el mismo
 * objeto, así que quien ya lo tiene no se entera del cambio más que por `alCambiar`.
 * Al desconectar u olvidar la otra, vuelve a Xaman.
 */
export function conOtras(base: WalletConnector): WalletDelSitio {
  let actual = base;
  const avisos = new Set<() => void>();
  const usar = (otra: WalletConnector | null) => {
    if (actual === (otra ?? base)) return;
    actual = otra ?? base;
    for (const aviso of [...avisos]) aviso();
  };
  const propias: Record<PropertyKey, unknown> = {
    usar,
    otra: () => (actual === base ? null : actual),
    alCambiar: (aviso: () => void) => {
      avisos.add(aviso);
      return () => { avisos.delete(aviso); };
    },
  };
  /** Terminar con la otra wallet es volver a la de siempre. */
  const alTerminar = (que: "disconnect" | "forget") => {
    const otra = actual;
    if (otra === base) return Reflect.get(base, que);
    return () => {
      usar(null);
      return otra[que]?.();
    };
  };
  return new Proxy(base, {
    get: (_, que) => {
      if (Object.hasOwn(propias, que)) return propias[que];
      // Quién le pide las firmas a Xaman se le dice siempre a Xaman, aunque se use otra.
      if (que === "viaServidor") return Reflect.get(base, que);
      if (que === "disconnect" || que === "forget") return alTerminar(que);
      return Reflect.get(actual, que);
    },
    has: (_, que) => Object.hasOwn(propias, que) || Reflect.has(que === "viaServidor" ? base : actual, que),
  }) as WalletDelSitio;
}
