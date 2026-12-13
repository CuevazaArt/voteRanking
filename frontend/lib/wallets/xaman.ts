import { Xumm } from "xumm";
import { buildVoteMemo } from "@/lib/memo";
import type { WalletConnector } from "./types";

const API_KEY = process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "";
let xumm: Xumm | null = null;
const getXumm = () => {
  if (!API_KEY) throw new Error("Falta NEXT_PUBLIC_XAMAN_API_KEY en .env.local");
  return (xumm ??= new Xumm(API_KEY));
};

// Wallet de la familia XRPL. Prototipo experimental: los pagos se fuerzan a la
// red de prueba de la cadena elegida y no hay opción para la red principal.
export const xaman: WalletConnector = {
  async connect() {
    const x = getXumm();
    await x.authorize();
    const account = await x.user.account;
    if (!account) throw new Error("No se pudo leer tu wallet");
    return account;
  },

  async signVote({ chain, projectAccount, community, ranking, candidate, amount }) {
    if (!chain.xamanNetwork) throw new Error(`${chain.name} no es una red de prueba`);
    const x = getXumm();
    const result = await x.payload?.createAndSubscribe(
      {
        txjson: {
          TransactionType: "Payment",
          Destination: projectAccount,
          Amount: String(amount),
          Memos: [buildVoteMemo(community, ranking, candidate)],
        },
        options: { force_network: chain.xamanNetwork },
      } as never,
      (event) => ("signed" in event.data ? event.data : undefined),
    );
    if (!result) throw new Error("Xaman no creó la solicitud");
    window.open(result.created.next.always, "_blank");
    const outcome = (await result.resolved) as { signed?: boolean } | undefined;
    return Boolean(outcome?.signed);
  },
};
