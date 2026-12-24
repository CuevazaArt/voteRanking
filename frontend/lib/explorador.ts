// Los enlaces al explorador público de la cadena: una transacción o una
// cuenta. Lógica pura, con prueba. Un enlace solo se arma con datos que
// tienen la forma correcta; con cualquier otra cosa (un voto de práctica, una
// cadena que no conocemos) devuelve null y la página no muestra nada.

/** El explorador oficial de cada red de prueba (la lista de XRPL: xrpl.org, "XRPL Explorers"). */
const EXPLORADORES: Record<string, string> = {
  "xrpl-testnet": "https://testnet.xrpl.org",
  "xrpl-devnet": "https://devnet.xrpl.org",
};

/** La portada del explorador de una cadena, o null si no la conocemos. */
export function explorador(cadena: string): string | null {
  return Object.hasOwn(EXPLORADORES, cadena) ? EXPLORADORES[cadena] : null;
}

/** Una transacción en el explorador: un voto o un apoyo. */
export function enlaceDeTransaccion(cadena: string, txid: string | null | undefined): string | null {
  const base = explorador(cadena);
  if (!base || !txid || !/^[0-9A-Fa-f]{64}$/.test(txid)) return null;
  return `${base}/transactions/${txid.toUpperCase()}`;
}

/** Una cuenta en el explorador, con todos sus pagos: así se comprueba el conteo. */
export function enlaceDeCuenta(cadena: string, cuenta: string | null | undefined): string | null {
  const base = explorador(cadena);
  if (!base || !cuenta || !/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(cuenta)) return null;
  return `${base}/accounts/${cuenta}`;
}

// Las páginas de fuera a las que lleva la guía, en un solo lugar. Son de sus
// dueños y están en inglés; revisadas el 21 de diciembre de 2026.
export const FUERA = {
  /** El sitio oficial de Xaman, con sus enlaces a las dos tiendas. */
  xaman: "https://xaman.app",
  /** Su ayuda paso a paso para crear una cuenta. */
  cuentaDeXaman:
    "https://help.xaman.app/app/getting-started-with-xaman/your-first-xrp-ledger-account/how-to-create-an-xrpl-account",
  /** El portal de aprendizaje de XRPL. */
  glosario: "https://learn.xrpl.org/glossary",
  curso: "https://learn.xrpl.org/course/blockchain-and-crypto-basics/",
} as const;
