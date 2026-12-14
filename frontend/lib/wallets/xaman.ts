import { Xumm } from "xumm";
import { buildVoteMemo } from "@/lib/memo";
import type { WalletConnector } from "./types";

const API_KEY = process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "";
export const XAMAN_READY = API_KEY !== "";

let xumm: Xumm | null = null;
const getXumm = () => {
  if (!API_KEY) throw new Error("Falta NEXT_PUBLIC_XAMAN_API_KEY en .env.local");
  return (xumm ??= new Xumm(API_KEY));
};

// Las partes de la respuesta de Xaman que usa el voto.
type Created = { uuid?: string; pushed?: boolean; next?: { always?: string }; refs?: { qr_png?: string } };
type Outcome = { signed?: boolean; txid?: string };
type Payloads = {
  createAndSubscribe(
    payload: unknown,
    onEvent: (event: { data: Record<string, unknown> }) => unknown,
  ): Promise<{ created: Created; resolved: Promise<unknown> }>;
  get(uuid: string): Promise<{ response?: { txid?: string | null } } | null>;
};

// Wallet de la familia XRPL. Prototipo experimental: los pagos se fuerzan a la
// red de prueba de la cadena elegida y no hay opción para la red principal.
export const xaman: WalletConnector = {
  id: "xaman",
  label: "Xaman",
  practice: false,

  async connect() {
    const x = getXumm();
    await x.authorize();
    const account = await x.user.account;
    if (!account) throw new Error("No se pudo leer tu wallet");
    return account;
  },

  async disconnect() {
    await xumm?.logout();
  },

  async signVote({ chain, projectAccount, community, ranking, candidate, amount, move }, onPrompt) {
    if (!chain.xamanNetwork) throw new Error(`${chain.name} no es una red de prueba`);
    const payloads = getXumm().payload as unknown as Payloads | undefined;
    if (!payloads) throw new Error("Xaman no está listo para firmar");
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
    if (!result?.created?.next?.always) throw new Error("Xaman no creó la solicitud");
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
};
