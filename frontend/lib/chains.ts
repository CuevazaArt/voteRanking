// Cadenas que la interfaz conoce. Debe coincidir con
// indexer/voteranking_indexer/chains/__init__.py.
//
// El núcleo no depende de una cadena: cada una dice a qué familia pertenece
// (cómo se conecta la wallet) y cuál es su unidad mínima. Por ahora solo hay
// redes de prueba de XRPL. Ver docs/MULTICADENA.md.

export type ChainFamily = "xrpl";

export type ChainInfo = {
  id: string;
  name: string;
  family: ChainFamily;
  unit: string; // unidad mínima, en la que se cobra el voto
  minPayment: number; // pago mínimo que acepta la cadena, en esa unidad
  xamanNetwork?: "TESTNET" | "DEVNET";
};

export const CHAINS: Record<string, ChainInfo> = {
  "xrpl-testnet": {
    id: "xrpl-testnet",
    name: "XRPL Testnet",
    family: "xrpl",
    unit: "drops",
    minPayment: 1,
    xamanNetwork: "TESTNET",
  },
  "xrpl-devnet": {
    id: "xrpl-devnet",
    name: "XRPL Devnet",
    family: "xrpl",
    unit: "drops",
    minPayment: 1,
    xamanNetwork: "DEVNET",
  },
};

export const DEFAULT_CHAIN = "xrpl-testnet";

export function getChain(id: string | undefined): ChainInfo {
  return CHAINS[id ?? DEFAULT_CHAIN] ?? CHAINS[DEFAULT_CHAIN];
}
