import type { ChainInfo } from "@/lib/chains";

// Lo que necesita cualquier wallet para emitir un voto, sea cual sea la cadena.
export type VoteRequest = {
  chain: ChainInfo;
  projectAccount: string;
  community: string;
  ranking: string;
  candidate: string;
  amount: number; // en la unidad mínima de la cadena
};

export type WalletConnector = {
  // Conecta la wallet y devuelve su dirección en esa cadena.
  connect(chain: ChainInfo): Promise<string>;
  // Pide firmar el pago de voto. Devuelve true si se firmó.
  signVote(req: VoteRequest): Promise<boolean>;
};
