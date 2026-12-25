import type { ChainFamily } from "@/lib/chains";
import { practica } from "./practica";
import { conServidor, xamanDelServidor } from "./servidor";
import type { WalletConnector } from "./types";
import { xaman, XAMAN_READY } from "./xaman";

// Una wallet por familia de cadenas. Para sumar, por ejemplo, la familia
// Ethereum, se agrega aquí su conector (ver docs/MULTICADENA.md).
export const WALLETS: Record<ChainFamily, WalletConnector> = {
  xrpl: conServidor(xaman, xamanDelServidor),
};

/** La wallet con la que se vota: la de la cadena, o la de práctica si aún no
 * hay clave de Xaman configurada (NEXT_PUBLIC_XAMAN_API_KEY). */
export function activeWallet(family: ChainFamily): WalletConnector {
  if (family === "xrpl" && !XAMAN_READY) return practica;
  return WALLETS[family];
}

export { WalletProblem } from "./types";
export type { SignedIn, SignExtras, SignPrompt, SignResult, VotedIn, VoteRequest, WalletConnector, WalletProblemCode, VoteTarget } from "./types";
