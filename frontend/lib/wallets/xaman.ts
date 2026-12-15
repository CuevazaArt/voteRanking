import type { Xumm } from "xumm";
import { buildVoteMemo } from "@/lib/memo";
import type { ChainInfo } from "@/lib/chains";
import { WalletProblem, type SignPrompt, type WalletConnector } from "./types";

const API_KEY = process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "";
export const XAMAN_READY = API_KEY !== "";

// La librería de Xaman (xumm) pesa: no viaja con la página. Se descarga con
// import() la primera vez que hace falta (conectar, firmar) o cuando la
// persona se acerca al botón de conectar (`prepare`), y después se reutiliza.
let xumm: Xumm | null = null;
let cargando: Promise<Xumm> | null = null;

function cargarXumm(): Promise<Xumm> {
  if (!API_KEY) return Promise.reject(new WalletProblem("sin_clave"));
  cargando ??= import("xumm").then(({ Xumm }) => (xumm ??= new Xumm(API_KEY)));
  // Si la descarga falla (sin red), el siguiente intento vuelve a probar.
  cargando.catch(() => { cargando = null; });
  return cargando;
}

/** La instancia de Xaman. Si ya está descargada se usa enseguida, sin
 * esperar: así la ventana de Xaman sale pegada al toque de la persona. */
const getXumm = async (): Promise<Xumm> => {
  if (!API_KEY) throw new WalletProblem("sin_clave");
  return xumm ?? cargarXumm();
};

// Las partes de la respuesta de Xaman que usa el voto.
type Created = { uuid?: string; pushed?: boolean; next?: { always?: string }; refs?: { qr_png?: string } };
type Outcome = { signed?: boolean; txid?: string };
type Stored = { response?: { txid?: string | null; hex?: string | null } } | null;
type Payloads = {
  createAndSubscribe(
    payload: unknown,
    onEvent: (event: { data: Record<string, unknown> }) => unknown,
  ): Promise<{ created: Created; resolved: Promise<unknown> }>;
  get(uuid: string): Promise<Stored>;
};

/** Pide a la persona firmar en Xaman. `submit: false` firma sin enviar. */
async function request(chain: ChainInfo, txjson: Record<string, unknown>, submit: boolean,
                       onPrompt?: (prompt: SignPrompt) => void) {
  if (!chain.xamanNetwork) throw new WalletProblem("no_es_prueba", chain.name);
  const payloads = (await getXumm()).payload as unknown as Payloads | undefined;
  if (!payloads) throw new WalletProblem("no_lista");
  const result = await payloads.createAndSubscribe(
    { txjson, options: { submit, force_network: chain.xamanNetwork } },
    (event) => ("signed" in event.data ? event.data : undefined),
  );
  if (!result?.created?.next?.always) throw new WalletProblem("sin_solicitud");
  onPrompt?.({ link: result.created.next.always, qr: result.created.refs?.qr_png, pushed: Boolean(result.created.pushed) });
  const outcome = (await result.resolved) as Outcome | undefined;
  if (!outcome?.signed) return { signed: false as const, txid: undefined, hex: undefined };
  const stored = result.created.uuid ? await payloads.get(result.created.uuid).catch(() => null) : null;
  return {
    signed: true as const,
    txid: outcome.txid ?? stored?.response?.txid ?? undefined,
    hex: stored?.response?.hex ?? undefined,
  };
}

// Wallet de la familia XRPL. Prototipo experimental: los pagos se fuerzan a la
// red de prueba de la cadena elegida y no hay opción para la red principal.
export const xaman: WalletConnector = {
  id: "xaman",
  label: "Xaman",
  practice: false,

  prepare() {
    if (API_KEY) cargarXumm().catch(() => {});
  },

  async connect() {
    const x = await getXumm();
    await x.authorize();
    const account = await x.user.account;
    if (!account) throw new WalletProblem("sin_cuenta");
    return account;
  },

  async disconnect() {
    await xumm?.logout();
  },

  async signVote({ chain, projectAccount, community, ranking, candidate, amount, move }, onPrompt) {
    if (!chain.xamanNetwork) throw new WalletProblem("no_es_prueba", chain.name);
    const payloads = (await getXumm()).payload as unknown as Payloads | undefined;
    if (!payloads) throw new WalletProblem("no_lista");
    const result = await payloads.createAndSubscribe(
      {
        txjson: {
          TransactionType: "Payment",
          Destination: projectAccount,
          Amount: String(amount),
          Memos: [buildVoteMemo(community, ranking, candidate, Boolean(move))],
        },
        options: { force_network: chain.xamanNetwork },
      },
      // La suscripción termina cuando la persona firma o rechaza.
      (event) => ("signed" in event.data ? event.data : undefined),
    );
    if (!result?.created?.next?.always) throw new WalletProblem("sin_solicitud");
    // La página muestra el enlace y el QR: en el celular, la wallet se abre
    // con un toque de la persona (los navegadores bloquean abrirla solos).
    onPrompt?.({
      link: result.created.next.always,
      qr: result.created.refs?.qr_png,
      pushed: Boolean(result.created.pushed),
    });
    const outcome = (await result.resolved) as Outcome | undefined;
    if (!outcome?.signed) return { signed: false };
    let txid = outcome.txid;
    if (!txid && result.created.uuid) {
      txid = (await payloads.get(result.created.uuid).catch(() => null))?.response?.txid ?? undefined;
    }
    return { signed: true, txid };
  },

  // Sin verificar con Xaman real todavía: que con `submit: false` devuelva
  // la transacción firmada (`hex`) sin enviarla. Ver docs/FORO_Y_CICLO.md.
  async signOnly(chain, txjson, onPrompt) {
    const result = await request(chain, txjson, false, onPrompt);
    if (!result.signed) return null;
    if (!result.hex) throw new WalletProblem("sin_firma");
    return result.hex;
  },

  async signAndSubmit(chain, txjson, onPrompt) {
    const result = await request(chain, txjson, true, onPrompt);
    return { signed: result.signed, txid: result.txid };
  },
};
