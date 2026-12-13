import type { ChainFamily } from "@/lib/chains";
import type { WalletConnector } from "./types";
import { xaman } from "./xaman";

// Una wallet por familia de cadenas. Para sumar, por ejemplo, la familia
// Ethereum, se agrega aquí su conector (ver docs/MULTICADENA.md).
export const WALLETS: Record<ChainFamily, WalletConnector> = {
  xrpl: xaman,
};

export type { VoteRequest, WalletConnector } from "./types";
