// Otsu, una extensión para la computadora. Se habla con ella por el objeto que pone en la página,
// con los nombres y los códigos de su código (github.com/RomThpt/otsu-wallet, MIT, leído el 1 de
// enero de 2027). No se instala ningún paquete suyo.
import { NoFirmo, type Firmante, type Motivo } from "./tipos.ts";

type Proveedor = {
  isOtsu?: boolean;
  connect(params: { scopes: string[] }): Promise<{ address?: string }>;
  getNetwork(): Promise<{ network?: unknown }>;
  signTransaction(tx: object): Promise<{ tx_blob?: unknown }>;
};

function proveedor(): Proveedor | null {
  const suyo = (globalThis as { xrpl?: Proveedor }).xrpl;
  return suyo?.isOtsu === true ? suyo : null;
}

/** Su error es el código, dicho como texto. */
const MOTIVOS: [RegExp, Motivo][] = [
  [/REJECTED|reject|denied|cancel/i, "cancelada"], [/LOCKED/i, "bloqueada"], [/TIMEOUT/i, "cancelada"],
  [/NOT_CONNECTED|PERMISSION/i, "sin_permiso"], [/No active account/i, "sin_cuenta"],
];

async function pedir<T>(que: (otsu: Proveedor) => Promise<T>): Promise<T> {
  const otsu = proveedor();
  if (!otsu) throw new NoFirmo("no_esta");
  try {
    return await que(otsu);
  } catch (err) {
    const dicho = err instanceof Error ? err.message : String(err);
    throw new NoFirmo(MOTIVOS.find(([como]) => como.test(dicho))?.[1] ?? "falla", dicho);
  }
}

export const otsu: Firmante = {
  id: "otsu",
  label: "Otsu",
  conseguir: "https://github.com/RomThpt/otsu-wallet",
  donde: "extension",

  esta: () => proveedor() !== null,

  async conectar() {
    // Solo mirar y firmar: mandar el voto es de nuestro servidor.
    const { address } = await pedir((o) => o.connect({ scopes: ["read", "sign"] }));
    if (!address) throw new NoFirmo("sin_cuenta");
    return address;
  },

  async enTestnet() {
    return (await pedir((o) => o.getNetwork()))?.network === "testnet";
  },

  async firmar(tx) {
    const { tx_blob } = await pedir((o) => o.signTransaction(tx));
    if (typeof tx_blob !== "string" || !tx_blob) throw new NoFirmo("falla", "no signed transaction");
    return tx_blob;
  },
};
