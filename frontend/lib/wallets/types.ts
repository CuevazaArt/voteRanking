import type { ChainInfo } from "@/lib/chains";
import type { Member } from "../forum.ts";
import type { Resultado } from "../veredicto.ts";

// Lo que necesita cualquier wallet para emitir un voto, sea cual sea la cadena.
export type VoteRequest = {
  chain: ChainInfo;
  projectAccount: string;
  galaxy: string;
  topic: string;
  candidate: string;
  amount: number; // en la unidad mínima de la cadena
  move?: boolean; // pide mover el voto gratis a este candidato
};

// Cómo llega la solicitud de firma a la persona: un enlace que abre la
// wallet (en el celular), un código QR (en la computadora) y si además se
// mandó un aviso al teléfono.
// `qrDelVoto`: con qué forma del QR hacia la web va este voto, si lo lleva (docs/QR_DEL_VOTO.md). Hoy siempre es "bits".
// `solo`: la única cuenta que Xaman deja firmar, si la solicitud lo dice (docs/FIRMA_EN_XAMAN.md, sección 7).
// `aqui`: la wallet firma en esta misma página, y no hay enlace que tocar (docs/OTHER_WALLETS.md).
// `abrir`: su ventana solo se abre justo después de un toque. Mientras venga, la página enseña el botón que la llama.
// `monto`: lo que dirá el pago en su wallet, en drops.
export type SignPrompt = { link: string; qr?: string; pushed: boolean; qrDelVoto?: "letters" | "bits"; solo?: string; aqui?: boolean; abrir?: () => void; monto?: number };

/** A dónde va un voto. Queda apuntado con su solicitud para poder retomarla. */
export type VoteTarget = { galaxy: string; topic: string; candidate: string; move: boolean };

export type SignResult = {
  signed: boolean;
  txid?: string;
  /** El pago firmado, si la wallet lo entrega: dice hasta cuándo puede entrar. */
  hex?: string;
  /** A la solicitud se le acabó el tiempo sin una firma: nadie la rechazó. */
  expired?: boolean;
  /** Se canceló aquí, pero la persona ya la tenía abierta en su wallet y todavía puede firmarla. */
  open?: boolean;
  /** Se quería retomar una solicitud y ya no había ninguna: otra pestaña la terminó. */
  nothing?: boolean;
  /** No se pidió nada nuevo: había otra solicitud, y esa ya estaba firmada. */
  before?: { target?: VoteTarget; amount: number };
};

/** Lo que acompaña a una espera de firma. */
export type SignExtras = {
  /** Para cancelar desde la página. */
  signal?: AbortSignal;
  /** Otra forma de saber que ya entró: devuelve el identificador del pago si el lector lo ve. */
  seen?: () => Promise<string | null>;
  /** En qué terminó un pago firmado que quedó en camino, si ya se sabe. `limit` es
   * el último ledger en el que podía entrar. */
  settled?: (txid: string, limit: number | null) => Promise<Resultado | null>;
  /** La persona abrió la solicitud en su wallet: ya la está viendo. */
  opened?: () => void;
  /** Lo que contestó la red cuando la wallet le mandó el pago ya firmado (`terQUEUED`:
   * quedó en la fila), y a qué servidor se lo mandó, si lo dice. Es un aviso, no el
   * final: ese lo sabe el lector. */
  dispatched?: (result: string, server?: string) => void;
  /** Solo retoma la solicitud que quedó en camino; si ya se cerró, no crea otra. */
  resumeOnly?: boolean;
  /** La wallet no contestó cómo va la solicitud en camino, y por qué. */
  unanswered?: (why: string) => void;
};

/** Lo que puede fallar en una wallet. La frase para la persona vive en el
 * diccionario de cada idioma (`wallet.errores`), por código. */
export type WalletProblemCode =
  | "sin_clave" | "no_es_prueba" | "no_lista" | "sin_solicitud" | "sin_cuenta" | "sin_firma" | "cancelada" | "otra_ventana"
  // Las esperas que se acabaron (docs/FIRMA_EN_XAMAN.md).
  | "tarda_conectar" | "tarda" | "tarda_firma" | "reconectar" | "sigue_abierta" | "sin_revisar";

export class WalletProblem extends Error {
  readonly origen = "wallet";
  code: WalletProblemCode;
  /** El nombre de la cadena, para los avisos que la nombran. */
  red: string;
  constructor(code: WalletProblemCode, red = "") {
    super(code);
    this.code = code;
    this.red = red;
  }
}

/** La cuenta que compartió una wallet que no es Xaman, cuando con ella no se pudo entrar. `id`: de qué wallet es. */
export type Rechazada = { id: string; address: string };

/** Lo que deja la firma única: la cuenta, y el comprobante que revisa el lector o la
 * sesión que él ya abrió. */
export type SignedIn = { address: string } & ({ receipt: string; member?: undefined } | { member: Member });

/** Lo que deja un voto que además abre la cuenta. La sesión puede no abrirse y el voto
 * ir en camino igual: `refused` dice por qué, con el código del lector. */
export type VotedIn = SignResult & {
  member?: Member;
  /** Qué wallet firmó, si la sesión no se abrió aquí. */
  address?: string;
  refused?: string;
};

export type WalletConnector = {
  id: string;
  label: string; // nombre visible de la wallet
  // true: no firma en ninguna cadena; los votos solo viven en este navegador.
  practice: boolean;
  // Conecta la wallet y devuelve su dirección en esa cadena.
  connect(chain: ChainInfo): Promise<string>;
  // La firma única: conecta y devuelve un comprobante atado a `nonce`
  // (docs/CUENTA.md). La wallet que no la tiene entra con `signOnly`.
  // `onOpen`: ya le toca a la persona. Con `prompt`, falta que abra ese enlace.
  signInOnce?(chain: ChainInfo, nonce: string, onOpen?: (prompt?: SignPrompt) => void): Promise<SignedIn>;
  // Vota y entra con la misma firma (docs/CUENTA.md, sección 2). `years` se pregunta
  // antes de firmar; al retomar no hace falta. Solo la tiene la wallet que pide las
  // firmas por nuestro servidor.
  signInVoting?(req: VoteRequest, years: number | null, onPrompt?: (prompt: SignPrompt) => void, extras?: SignExtras): Promise<VotedIn>;
  // Termina una firma única que volvió recargando la página (celular), o null.
  resume?(): Promise<(SignedIn & { nonce: string }) | null>;
  // La persona dejó de esperar la firma única: si llega después, no cuenta.
  cancelSignIn?(): void;
  // Pasa a usar nuestro servidor para pedir firmas, o deja de usarlo.
  viaServidor?(si: boolean): void;
  // Recuerda la wallet de una sesión que ya estaba abierta.
  remember?(address: string): void;
  // Antes de cerrar la sesión: suelta y cancela lo que quedó a medio firmar.
  release?(): Promise<void>;
  // Olvida en este navegador la firma anterior, sin abrir nada.
  forget?(): void;
  // La dirección de una sesión anterior, si sigue abierta. No abre nada.
  restore?(chain: ChainInfo): Promise<string | null>;
  // Empieza a descargar lo que la wallet necesita para firmar, sin abrir nada.
  // Se llama cuando la persona se acerca al botón, para que al tocarlo ya esté.
  prepare?(): void;
  disconnect(): Promise<void>;
  // Pide firmar el pago de voto. `onPrompt` recibe cómo mostrar la solicitud.
  signVote(req: VoteRequest, onPrompt?: (prompt: SignPrompt) => void, extras?: SignExtras): Promise<SignResult>;
  // El voto que esta cuenta dejó en camino en este navegador, para retomarlo. Con null,
  // el de quien entraba votando y todavía no firma.
  pendingVote?(account: string | null): (VoteTarget & { amount: number }) | null;
  // Al cargar el sitio: borra de este navegador las solicitudes vencidas.
  // `settled` dice si ya se sabe en qué terminó un pago: contado, o vencido sin
  // entrar. `limit` es el último ledger en el que podía entrar.
  tidy?(settled: (txid: string, limit: number | null) => Promise<boolean>): Promise<void>;
  // El lector ya dio su veredicto: el voto deja de estar en camino.
  voteSettled?(): void;
  // Firma una transacción SIN enviarla y devuelve la transacción firmada en
  // hexadecimal. Sirve para entrar al foro. La wallet de práctica no la tiene.
  signOnly?(chain: ChainInfo, txjson: Record<string, unknown>, onPrompt?: (prompt: SignPrompt) => void, extras?: SignExtras): Promise<string | null>;
  // Entra a un sorteo de piezas únicas (docs/SORTEO.md). La entrada la arma nuestro servidor:
  // el navegador solo dice a cuál sorteo, y la persona la firma. Solo la tiene la wallet
  // que pide las firmas por nuestro servidor.
  enterDraw?(chain: ChainInfo, draw: string, onPrompt?: (prompt: SignPrompt) => void, extras?: SignExtras): Promise<SignResult>;
  // Firma y envía una transacción cualquiera (p. ej., la huella de una lista).
  // `pays`: es un pago, y no se pide dos veces.
  signAndSubmit?(chain: ChainInfo, txjson: Record<string, unknown>, onPrompt?: (prompt: SignPrompt) => void,
                 extras?: SignExtras & { pays?: boolean }): Promise<SignResult>;
};
