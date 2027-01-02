import type { ChainFamily } from "@/lib/chains";
import { conOtras, type WalletDelSitio } from "./cualWallet";
import { practica } from "./practica";
import { conServidor, xamanDelServidor } from "./servidor";
import { xaman, XAMAN_READY } from "./xaman";

// Una wallet por familia de cadenas. Para sumar, por ejemplo, la familia
// Ethereum, se agrega aquí su conector (ver docs/MULTICADENA.md). La de XRPL es Xaman,
// salvo que la persona elija otra (cualWallet.ts, docs/OTHER_WALLETS.md).
export const WALLETS: Record<ChainFamily, WalletDelSitio> = {
  xrpl: conOtras(conServidor(xaman, xamanDelServidor)),
};

const DE_PRACTICA = conOtras(practica);

/** La wallet con la que se vota: la de la cadena, o la de práctica si aún no
 * hay clave de Xaman configurada (NEXT_PUBLIC_XAMAN_API_KEY). */
export function activeWallet(family: ChainFamily): WalletDelSitio {
  if (family === "xrpl" && !XAMAN_READY) return DE_PRACTICA;
  return WALLETS[family];
}

export { WalletProblem } from "./types";
export type { Rechazada, SignedIn, SignExtras, SignPrompt, SignResult, VotedIn, VoteRequest, WalletConnector, WalletProblemCode, VoteTarget } from "./types";
