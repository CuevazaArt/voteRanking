// Joey, la extensión para la computadora. Se habla con ella por el objeto que pone en la
// página, con los nombres y los códigos de su documentación (joeywallet.xyz/docs, leída el
// 30 de diciembre de 2026). No se instala ningún paquete suyo.
import { iconoDelEstandar } from "./icono.ts";
import { NoFirmo, type Firmante, type Motivo, type Transaccion } from "./tipos.ts";

/** La red de prueba de XRPL, como la nombra la extensión. */
const TESTNET = "xrpl:1";

type Proveedor = { request(pedido: { method: string; params?: unknown }): Promise<unknown> } & Record<string, unknown>;

function proveedor(): Proveedor | null {
  const pagina = globalThis as { joey?: unknown; xrpl?: { joey?: unknown } };
  for (const suyo of [pagina.joey, pagina.xrpl?.joey]) {
    if (typeof suyo === "object" && suyo !== null && typeof (suyo as Proveedor).request === "function") return suyo as Proveedor;
  }
  return null;
}

const MOTIVOS: Record<number, Motivo> = {
  4001: "cancelada", 4100: "sin_permiso", 4300: "bloqueada", 4900: "no_esta", 4901: "otra_red", 4902: "otra_red", [-32005]: "espera",
};

async function pedir<T>(metodo: string, params?: Record<string, unknown>): Promise<T> {
  const joey = proveedor();
  if (!joey) throw new NoFirmo("no_esta");
  try {
    // Sus métodos con nombre también ponen al día lo que la extensión recuerda de este sitio.
    const propio = joey[metodo];
    return (typeof propio === "function" ? await propio.call(joey, params) : await joey.request({ method: metodo, params })) as T;
  } catch (err) {
    const dicho = (typeof err === "object" && err !== null ? err : { message: err }) as { code?: unknown; message?: unknown };
    const detalle = String(dicho.message ?? "");
    throw new NoFirmo(MOTIVOS[Number(dicho.code)] ?? (dicho.code === undefined && /reject|denied|declined/i.test(detalle) ? "cancelada" : "falla"), detalle);
  }
}

/** Lo que se está retirando: la siguiente solicitud lo espera, un momento. */
let retirando: Promise<unknown> = Promise.resolve();

export const joey: Firmante = {
  id: "joey",
  label: "Joey",
  conseguir: "https://joeywallet.xyz/extension",
  donde: "extension",
  avisaDeRed: true, // visto en la extensión el 1 de enero de 2027; su documentación no lo cuenta

  // Se presenta con ese nombre en el Wallet Standard (su SDK, `JOEY_WALLET_NAME`).
  logo: () => (proveedor() ? iconoDelEstandar("Joey") : undefined),
  esta: () => proveedor() !== null,

  async conectar() {
    await retirando;
    const { accounts } = await pedir<{ accounts?: (string | { address?: string })[] }>("connect", {
      name: "voteRanking", icon: new URL("/icons/icon-192.png", location.origin).href,
    });
    const primera = accounts?.[0];
    const direccion = typeof primera === "string" ? primera : primera?.address;
    if (!direccion) throw new NoFirmo("sin_cuenta");
    return direccion;
  },

  async enTestnet() {
    return (await pedir<{ chain?: unknown } | null>("getNetwork"))?.chain === TESTNET;
  },

  // Con `chain`, además, la extensión se niega si la persona cambia de red en ese momento.
  async firmar(tx: Transaccion, cuenta, completa) {
    const { tx_blob } = await pedir<{ tx_blob?: unknown }>("signTransaction", {
      tx_json: tx, account: cuenta, chain: TESTNET, autofill: !completa,
    });
    if (typeof tx_blob !== "string" || !tx_blob) throw new NoFirmo("falla", "no signed transaction");
    return tx_blob;
  },

  // Su `disconnect` también retira lo que este sitio dejó esperando. Sin esto se le juntan
  // solicitudes, y con cinco deja de recibir (-32005).
  retirar() {
    retirando = Promise.race([pedir("disconnect").catch(() => {}), new Promise((listo) => setTimeout(listo, 2_000))]);
  },
};
