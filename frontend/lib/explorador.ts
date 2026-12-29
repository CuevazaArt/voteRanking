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

// Cómo llama el explorador a los renglones de un pago, en cada idioma que tiene.
// La guía dibujada (components/GuiaDelLedger.tsx) los dice igual que él. Leído en
// su código público el 28 de diciembre de 2026 (github.com/ripple/explorer,
// public/locales y src/i18n/baseConfig.ts, versión 1.5.0). No está en portugués
// ni en alemán: a esas personas les sale en inglés.
export type NombresDelExplorador = Record<"envio" | "destino" | "fecha" | "ledger" | "cuenta" | "secuencia", string>;
export const HABLA_DEL_EXPLORADOR = {
  "en-US": { envio: "Send", destino: "Destination", fecha: "Date/Time (UTC)", ledger: "Ledger Index", cuenta: "Account", secuencia: "Sequence Number" },
  "ja-JP": { envio: "送金", destino: "宛先", fecha: "日付/時間 (UTC)", ledger: "Ledgerインデックス", cuenta: "アカウント", secuencia: "シーケンス番号" },
  "ko-KR": { envio: "전송", destino: "목적지", fecha: "날짜/시간 (UTC)", ledger: "원장 인덱스", cuenta: "계정", secuencia: "시퀀스" },
  "es-ES": { envio: "Enviar", destino: "Destino", fecha: "Fecha/Hora (UTC)", ledger: "Índice del Libro Contable", cuenta: "Cuenta", secuencia: "Número de Secuencia" },
  "fr-FR": { envio: "Envoyer", destino: "Destination", fecha: "Date/Heure (UTC)", ledger: "Index du ledger", cuenta: "Compte", secuencia: "Numéro de séquence" },
  "ca-CA": { envio: "Enviar", destino: "Destinació", fecha: "Data/Hora (UTC)", ledger: "Index del Ledger", cuenta: "Compte", secuencia: "Número de seqüència" },
  "my-MM": { envio: "ပို့ရန်", destino: "ဦးတည်ရာ", fecha: "ရက်စွဲ/အချိန် (UTC)", ledger: "Ledger အညွှန်း", cuenta: "Account", secuencia: "Sequence Number" },
} satisfies Record<string, NombresDelExplorador>;
export type LenguaDelExplorador = keyof typeof HABLA_DEL_EXPLORADOR;
const LENGUAS = Object.keys(HABLA_DEL_EXPLORADOR) as LenguaDelExplorador[];

/**
 * En qué idioma le va a salir el explorador a esta persona, según los idiomas de
 * su navegador (`navigator.languages`). Repite lo que hace su librería (i18next
 * 23, getBestMatchFromCodes): primero busca uno idéntico en toda la lista, luego
 * uno de la misma lengua, y si no, inglés. Por eso a "es-MX, en-US" le sale en
 * inglés. Si la persona lo cambió allá, no hay cómo saberlo desde aquí.
 */
export function lenguaDelExplorador(idiomas: readonly string[]): LenguaDelExplorador {
  const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  for (const i of idiomas) {
    const suya = LENGUAS.find((l) => igual(l, i));
    if (suya) return suya;
  }
  for (const i of idiomas) {
    const suya = LENGUAS.find((l) => igual(l.split("-")[0], i.split("-")[0]));
    if (suya) return suya;
  }
  return "en-US";
}

// Los servidores públicos de cada red de prueba, para quien lee sin explorador
// (la página de los asistentes de IA). La lista es de xrpl.org, "Public Servers".
const SERVIDORES: Record<string, string> = {
  "xrpl-testnet": "https://s.altnet.rippletest.net:51234/",
  "xrpl-devnet": "https://s.devnet.rippletest.net:51234/",
};
/** El servidor público de una cadena, o null si no la conocemos. */
export function servidorPublico(cadena: string): string | null {
  return Object.hasOwn(SERVIDORES, cadena) ? SERVIDORES[cadena] : null;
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
  /** La lista de exploradores del XRP Ledger (revisada el 28 de diciembre de 2026). */
  exploradores: "https://xrpl.org/resources/dev-tools/xrpl-explorers",
} as const;
