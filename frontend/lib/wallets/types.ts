import type { ChainInfo } from "@/lib/chains";
import type { Reto } from "@/lib/cuenta";

// Lo que necesita cualquier wallet para emitir un voto, sea cual sea la cadena.
export type VoteRequest = {
  chain: ChainInfo;
  projectAccount: string;
  community: string;
  ranking: string;
  candidate: string;
  amount: number; // en la unidad mínima de la cadena
  move?: boolean; // pide mover el voto gratis a este candidato
};

// Cómo llega la solicitud de firma a la persona: un enlace que abre la
// wallet (en el celular), un código QR (en la computadora) y si además se
// mandó un aviso al teléfono.
export type SignPrompt = { link: string; qr?: string; pushed: boolean };

export type SignResult = { signed: boolean; txid?: string };

/** Lo que puede fallar en una wallet. La frase para la persona vive en el
 * diccionario de cada idioma (`wallet.errores`), por código. */
export type WalletProblemCode =
  | "sin_clave" | "no_es_prueba" | "no_lista" | "sin_solicitud" | "sin_cuenta" | "sin_firma" | "cancelada";

export class WalletProblem extends Error {
  readonly origen = "wallet";
  /** `red`: el nombre de la cadena, para los avisos que la nombran. */
  constructor(public code: WalletProblemCode, public red = "") {
    super(code);
  }
}

/** Lo que deja la firma única: la cuenta y el comprobante que revisa el lector. */
export type SignedIn = { address: string; receipt: string };

export type WalletConnector = {
  id: string;
  label: string; // nombre visible de la wallet
  // true: no firma en ninguna cadena; los votos solo viven en este navegador.
  practice: boolean;
  // Conecta la wallet y devuelve su dirección en esa cadena.
  connect(chain: ChainInfo): Promise<string>;
  // La firma única: conecta y devuelve un comprobante atado a `nonce`
  // (docs/CUENTA.md). La wallet que no la tiene entra con `signOnly`.
  signInOnce?(chain: ChainInfo, nonce: string): Promise<SignedIn>;
  // Termina una firma única que volvió recargando la página (celular), o null.
  resume?(pending: Reto | null): Promise<SignedIn | null>;
  // Olvida en este navegador la firma anterior, sin abrir nada.
  forget?(): void;
  // La dirección de una sesión anterior, si sigue abierta. No abre nada.
  restore?(chain: ChainInfo): Promise<string | null>;
  // Empieza a descargar lo que la wallet necesita para firmar, sin abrir nada.
  // Se llama cuando la persona se acerca al botón, para que al tocarlo ya esté.
  prepare?(): void;
  disconnect(): Promise<void>;
  // Pide firmar el pago de voto. `onPrompt` recibe cómo mostrar la solicitud.
  signVote(req: VoteRequest, onPrompt?: (prompt: SignPrompt) => void): Promise<SignResult>;
  // Firma una transacción SIN enviarla y devuelve la transacción firmada en
  // hexadecimal. Sirve para entrar al foro. La wallet de práctica no la tiene.
  signOnly?(chain: ChainInfo, txjson: Record<string, unknown>, onPrompt?: (prompt: SignPrompt) => void): Promise<string | null>;
  // Firma y envía una transacción cualquiera (p. ej., la huella de una lista).
  signAndSubmit?(chain: ChainInfo, txjson: Record<string, unknown>, onPrompt?: (prompt: SignPrompt) => void): Promise<SignResult>;
};
