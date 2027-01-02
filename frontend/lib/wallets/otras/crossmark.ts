// Crossmark, una extensión para la computadora. Se le piden las cosas con mensajes en la misma
// página, los de la pieza que publican sus autores (@crossmarkio/sdk 0.4.0, leída el 1 de enero de
// 2027). No se instala ningún paquete suyo.
import { logoDe } from "./logos.ts";
import { NoFirmo, type Firmante } from "./tipos.ts";

/** Lo que dice de su red. Según lo que publican sus autores, Xahau también lleva `protocol: "XRPL"`, y un
 * nodo puede llamarse «ripple» en la Testnet y en la Devnet: lo que las distingue es `type` y el nodo. */
type Red = { type?: unknown; label?: unknown; wss?: unknown };
type Dato = Record<string, unknown> & { network?: Red; errorMessage?: unknown; meta?: { isRejected?: boolean; isExpired?: boolean; isError?: boolean } };

/** Lo que la extensión pone en la página: su propia pieza, que guarda la red en la que está ahora. */
const suya = () => (globalThis as { xrpl?: { isCrossmark?: boolean; crossmark?: { session?: { network?: Red } } } }).xrpl;
const esta = () => suya()?.isCrossmark === true;

/** Los nodos de la Testnet de XRPL que trae (@crossmarkio/typings 0.0.6). */
const DE_TESTNET = /(^|\.)altnet\.rippletest\.net$|^testnet\.xrpl-labs\.com$|^t\.cluster\.crossmark\.dev$/i;
const DE_OTRA_RED = /xahau|hooks|devnet/i;
const nodo = (red: Red) => { try { return new URL(String(red.wss)).hostname; } catch { return ""; } };

/** Una respuesta que sí dice algo. */
const dicha = (red?: Red) => (typeof red?.type === "string" ? red : undefined);

function esTestnet(red: Red): boolean {
  // Sus tipos dicen "testnet"; su documentación, "main" para la otra.
  if (!/^test(net)?$/i.test(String(red.type))) return false;
  // Con un nodo que puso la persona, queda el nombre de la red.
  return DE_TESTNET.test(nodo(red)) || (!DE_OTRA_RED.test(nodo(red)) && /^(xrpl|xrp ledger)$/i.test(String(red.label)));
}

const ESPERA_DE_RED = 3_000;
/** La red que vino con la cuenta. Sirve una vez, para la pregunta que sigue: después pudo cambiar. */
let alEntrar: { red?: Red } | null = null;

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
  seQueda: true, // visto en la extensión el 2 de enero de 2027

  logo: () => logoDe("crossmark"),
  esta,

  async conectar() {
    const { address, network } = await pedir("sign", { tx: { TransactionType: "SignIn" } });
    if (typeof address !== "string" || !address) throw new NoFirmo("sin_cuenta");
    alEntrar = { red: network };
    return address;
  },

  async enTestnet() {
    // La pregunta directa puede volver vacía o con un error: entonces vale lo que guarda su pieza o lo que vino al entrar.
    const entro = alEntrar;
    alEntrar = null;
    const directa = await Promise.race([pedir("network").then((d) => d.network, (e) => { if (!esta()) throw e; return undefined; }), new Promise<undefined>((r) => setTimeout(r, ESPERA_DE_RED))]);
    const red = dicha(directa) ?? dicha(suya()?.crossmark?.session?.network) ?? dicha(entro?.red);
    // Sin saberlo no se firma. Al votar, conectarla otra vez hace que la diga.
    if (!red) throw new NoFirmo(entro ? "otra_red" : "sin_permiso");
    // Con lo que contestó: si se equivoca, se ve en la pantalla por qué.
    if (!esTestnet(red)) throw new NoFirmo("otra_red", [red.label, red.type, nodo(red)].filter((x) => typeof x === "string" && x).join(", "));
    return true;
  },

  async firmar(tx) {
    const { txBlob } = await pedir("sign", { tx });
    if (typeof txBlob !== "string" || !txBlob) throw new NoFirmo("falla", "no signed transaction");
    return txBlob;
  },
};
