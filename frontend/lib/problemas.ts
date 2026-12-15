// Lo que la página le dice a la persona cuando algo falla, en su idioma.
// Lógica pura, con prueba (problemas.test.ts).
//
// Los errores propios traen un código en vez de una frase: los del foro
// (components/ForumSession.tsx) y los de la wallet (lib/wallets/types.ts).
// El diccionario de cada idioma trae la frase de cada código.

export type TextosDeProblemas = {
  /** `foro.errores` del diccionario. */
  foro: Record<string, string>;
  /** `wallet.errores` del diccionario. `{red}` es el nombre de la cadena. */
  wallet: Record<string, string>;
};

/** La frase para un error. `respaldo` es lo que se dice si el error no trae nada mejor. */
export function textoDelProblema(err: unknown, t: TextosDeProblemas, respaldo: string): string {
  const e = (typeof err === "object" && err !== null ? err : {}) as Record<string, unknown>;
  const code = typeof e.code === "string" ? e.code : "";
  const mensaje = typeof e.message === "string" ? e.message : "";
  if (e.origen === "wallet") {
    if (!Object.hasOwn(t.wallet, code)) return respaldo;
    const red = typeof e.red === "string" ? e.red : "";
    return t.wallet[code].replace("{red}", () => red);
  }
  if (e.origen === "foro") {
    // Con frase en este idioma, esa. Si no, la que mandó el servidor del foro (en español).
    return Object.hasOwn(t.foro, code) ? t.foro[code] : mensaje || respaldo;
  }
  return mensaje || respaldo;
}
