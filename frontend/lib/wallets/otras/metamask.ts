// MetaMask no sabe de XRPL: lo aprende con un complemento ("Snap") que la propia extensión ofrece
// agregar la primera vez (npm:xrpl-snap, de Peersyst). Se habla con ella por el camino normal de las
// extensiones de Ethereum (EIP-6963), con los nombres del código de ese Snap, leído el 1 de enero de
// 2027. No se instala ningún paquete.
//
// Su cuenta de XRPL es una sola, sacada de las palabras de MetaMask, y la persona no la ve en ninguna
// parte: el Snap no tiene página propia y contesta la dirección sin enseñarla (1.0.3, leído el 2 de
// enero). La primera vez está vacía, así que es el sitio quien se la da para que le mande XRP de prueba.
import { iconoSeguro } from "./icono.ts";
import { NoFirmo, type Firmante } from "./tipos.ts";

const SNAP = "npm:xrpl-snap";
const VERSION = "^1.0.3";
/** La red de prueba de XRPL, como la numera el Snap. */
const TESTNET = 1;

type Proveedor = { request(que: { method: string; params?: unknown }): Promise<unknown> };

/** Varias extensiones pueden llamarse MetaMask; cada una dice aquí quién es, y entrega su ícono. */
function presentada(): { provider: Proveedor; icon?: unknown } | null {
  if (typeof window === "undefined") return null;
  let suyo: { provider: Proveedor; icon?: unknown } | null = null;
  const oir = (e: Event) => {
    const { info, provider } = (e as CustomEvent<{ info?: { rdns?: string; icon?: unknown }; provider?: Proveedor }>).detail ?? {};
    if (info?.rdns === "io.metamask" && typeof provider?.request === "function") suyo ??= { provider, icon: info.icon };
  };
  window.addEventListener("eip6963:announceProvider", oir);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  window.removeEventListener("eip6963:announceProvider", oir);
  return suyo;
}
const proveedor = () => presentada()?.provider ?? null;

async function pedir(method: string, params?: unknown): Promise<unknown> {
  const metamask = proveedor();
  if (!metamask) throw new NoFirmo("no_esta");
  try {
    return await metamask.request({ method, params });
  } catch (err) {
    const { code, message } = (typeof err === "object" && err !== null ? err : { message: err }) as { code?: unknown; message?: unknown };
    const dicho = String(message ?? "");
    throw new NoFirmo(code === 4001 || /reject|denied/i.test(dicho) ? "cancelada" : code === 4100 ? "sin_permiso" : code === -32002 ? "espera" : "falla", dicho);
  }
}
const alSnap = (method: string, params?: object) =>
  pedir("wallet_invokeSnap", { snapId: SNAP, request: { method, ...(params ? { params } : {}) } });

/** El Snap empieza en la red real y no tiene dónde cambiarla: la cambia el sitio, con el permiso de la persona. */
async function enTestnet(): Promise<boolean> {
  const red = async () => ((await alSnap("xrpl_getActiveNetwork")) as { chainId?: unknown } | null)?.chainId;
  if ((await red()) === TESTNET) return true;
  try {
    await alSnap("xrpl_changeNetwork", { chainId: TESTNET });
  } catch (err) {
    if (err instanceof NoFirmo && err.motivo === "cancelada") return false;
    throw err;
  }
  return (await red()) === TESTNET;
}

export const metamask: Firmante = {
  id: "metamask",
  label: "MetaMask",
  conseguir: "https://metamask.io/download",
  donde: "extension",
  complemento: true,

  logo: () => iconoSeguro(presentada()?.icon),
  esta: () => proveedor() !== null,

  async conectar() {
    await pedir("wallet_requestSnaps", { [SNAP]: { version: VERSION } });
    const { account } = ((await alSnap("xrpl_getAccount")) ?? {}) as { account?: unknown };
    if (typeof account !== "string" || !account) throw new NoFirmo("sin_cuenta");
    return account;
  },

  enTestnet,

  async firmar(tx) {
    const { tx_blob } = ((await alSnap("xrpl_sign", tx)) ?? {}) as { tx_blob?: unknown };
    if (typeof tx_blob !== "string" || !tx_blob) throw new NoFirmo("falla", "no signed transaction");
    return tx_blob;
  },
};
