// Con qué wallet se vota en este navegador (docs/OTHER_WALLETS.md).
//
// Xaman es la de siempre y no pasa por aquí. Las otras viven en su propio pedazo de
// JavaScript (lib/wallets/otras/), que solo se descarga si alguien la elige o si este
// navegador ya la usaba. Aquí queda lo mínimo para saberlo, porque esto sí viaja con el sitio.
import type { WalletConnector } from "./types.ts";

/** Qué wallet eligió este navegador y de quién es. Solo si no es Xaman. */
export const CLAVE_DE_OTRA_WALLET = "vr-otra-wallet";
/** Este navegador abrió la puerta de la prueba. */
const PUERTA = "vr-prueba-wallets";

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
    if (otra) localStorage.setItem(CLAVE_DE_OTRA_WALLET, JSON.stringify(otra));
    else localStorage.removeItem(CLAVE_DE_OTRA_WALLET);
  } catch {
    // Queda en la memoria de la página.
  }
}

/** ¿Se ofrece elegir otra wallet aquí? `dicho` es lo que contestó el servidor: con "trial"
 * es solo para una lista de wallets, y la ventana sale únicamente a quien abrió el sitio
 * con `?wallets=try`. A nadie más se le nombra ninguna. */
export function seOfrecenOtras(dicho: unknown, direccion = typeof location === "undefined" ? "" : location.search): boolean {
  if (dicho === true) return true;
  if (dicho !== "trial") return false;
  try {
    if (new URLSearchParams(direccion).get("wallets") === "try") localStorage.setItem(PUERTA, "1");
    return localStorage.getItem(PUERTA) === "1";
  } catch {
    return new URLSearchParams(direccion).get("wallets") === "try";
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
