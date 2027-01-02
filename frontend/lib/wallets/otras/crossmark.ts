// Crossmark, una extensión para la computadora. Se le piden las cosas con mensajes en la misma
// página, los de la pieza que publican sus autores (@crossmarkio/sdk 0.4.0, leída el 1 de enero de
// 2027). No se instala ningún paquete suyo.
import { NoFirmo, type Firmante } from "./tipos.ts";

type Dato = Record<string, unknown> & { errorMessage?: unknown; meta?: { isRejected?: boolean; isExpired?: boolean; isError?: boolean } };

const esta = () => (globalThis as { xrpl?: { isCrossmark?: boolean } }).xrpl?.isCrossmark === true;

/** La pregunta viaja con un número, y su respuesta lo repite. */
function pedir(command: string, data?: object): Promise<Dato> {
  if (!esta()) return Promise.reject(new NoFirmo("no_esta"));
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  return new Promise((resolve, reject) => {
    const oir = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== window.location.origin) return;
      const dicho = (e.data as { response?: { type?: string; id?: string; data?: Dato } } | null)?.response;
      if (dicho?.type !== "response" || dicho.id !== id) return;
      window.removeEventListener("message", oir);
      const dato = dicho.data ?? {};
      if (dato.meta?.isRejected || dato.meta?.isExpired) reject(new NoFirmo("cancelada"));
      // Un error suyo llega con su frase en inglés (crossmarkio/crosskit#1). "No users available" lo dice
      // en su ventana cuando no carga la cuenta, aunque exista; es lo que salió al probarla de verdad.
      else if (dato.meta?.isError) reject(new NoFirmo(/no users? available/i.test(String(dato.errorMessage)) ? "no_ve_cuenta" : "falla", String(dato.errorMessage)));
      else resolve(dato);
    };
    window.addEventListener("message", oir);
    window.postMessage({ app: "crossmark", type: "request", id, command, ...(data ? { data } : {}) }, window.location.origin);
  });
}

export const crossmark: Firmante = {
  id: "crossmark",
  label: "Crossmark",
  conseguir: "https://crossmark.io",
  donde: "extension",

  esta,

  async conectar() {
    const { address } = await pedir("sign", { tx: { TransactionType: "SignIn" } });
    if (typeof address !== "string" || !address) throw new NoFirmo("sin_cuenta");
    return address;
  },

  async enTestnet() {
    const red = (await pedir("network")).network as { type?: unknown; label?: unknown } | undefined;
    return /^testnet$/i.test(String(red?.type)) && /^(xrpl|xrp ledger)$/i.test(String(red?.label));
  },

  async firmar(tx) {
    const { txBlob } = await pedir("sign", { tx });
    if (typeof txBlob !== "string" || !txBlob) throw new NoFirmo("falla", "no signed transaction");
    return txBlob;
  },
};
