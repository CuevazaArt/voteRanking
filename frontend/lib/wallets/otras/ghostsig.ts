// GHOSTSIG: una wallet que vive en su página web y firma con una passkey (la huella, la cara o el PIN
// del aparato). No se instala nada. Los mensajes son los de su cliente, tal como lo publica
// xrpl-connect 1.1.0 (MIT, leído el 1 de enero de 2027).
import { NoFirmo, type Firmante, type Transaccion } from "./tipos.ts";
import { pedirEnVentana, sigueLista, soltarVentana } from "./ventanaWeb.ts";

const PAGINA = "https://ghostsig.dev/?connect";
/** Después de conectar, su ventana espera un momento la firma que suele venir enseguida. */
const SIGUE = 1_500;

/** La red va escrita en cada solicitud, y sin `submit` la wallet no manda nada. */
function pedir(metodo: "connect" | "sign", params: Record<string, unknown>): Promise<Record<string, unknown>> {
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const solicitud = { ghostsig: 1, id, type: "request", method: metodo, chain: "xrpl", network: "testnet", params };
  return pedirEnVentana({
    url: PAGINA,
    sigue: metodo === "connect" ? SIGUE : 0,
    // Con la ventana ya lista no hay aviso: se le pide de una vez.
    saludo: (dicho) => (!Object.keys(dicho).length || (dicho.ghostsig === 1 && dicho.type === "ready") ? solicitud : undefined),
    leer(dicho) {
      if (dicho.ghostsig !== 1 || dicho.id !== id) return undefined;
      if (dicho.type === "result") return (dicho.result ?? {}) as Record<string, unknown>;
      if (dicho.type !== "error") return undefined;
      const { code, message } = (dicho.error ?? {}) as { code?: unknown; message?: unknown };
      throw new NoFirmo(code === -4 ? "cancelada" : "falla", String(message ?? ""));
    },
  });
}

export const ghostsig: Firmante = {
  id: "ghostsig",
  label: "GHOSTSIG",
  conseguir: "https://ghostsig.dev",
  donde: "ventana",
  passkey: true,

  esta: () => typeof window !== "undefined" && typeof window.open === "function",

  async conectar() {
    const { address } = await pedir("connect", {});
    if (typeof address !== "string" || !address) throw new NoFirmo("sin_cuenta");
    return address;
  },

  async enTestnet() {
    return true;
  },

  async firmar(tx: Transaccion, cuenta) {
    const { blob } = await pedir("sign", { payload: JSON.stringify(tx), submit: false, address: cuenta });
    if (typeof blob !== "string" || !blob) throw new NoFirmo("falla", "no signed transaction");
    return blob;
  },

  sigueAbierta: () => sigueLista(PAGINA),
  soltar: soltarVentana,
};
