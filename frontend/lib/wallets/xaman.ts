import type { Xumm } from "xumm";
import { buildVoteMemo } from "@/lib/memo";
import type { ChainInfo } from "@/lib/chains";
import { CLAVE_DEL_COMPROBANTE, cuentaDelComprobante, vuelveDeXaman, type Reto } from "@/lib/cuenta";
import { atarReto, type Hilo } from "./hiloDeXaman";
import { WalletProblem, type SignedIn, type SignPrompt, type WalletConnector } from "./types";

const API_KEY = process.env.NEXT_PUBLIC_XAMAN_API_KEY ?? "";
export const XAMAN_READY = API_KEY !== "";

// La librería de Xaman (xumm) pesa: no viaja con la página. Se descarga con
// import() la primera vez que hace falta (conectar, firmar) o cuando la
// persona se acerca al botón de conectar (`prepare`), y después se reutiliza.
let xumm: Xumm | null = null;
let cargando: Promise<Xumm> | null = null;
// La librería, al nacer, lee de la dirección la respuesta de Xaman y la borra.
// Si nace antes de que resume() mire (un dedo cerca del botón, una hoja de voto
// abierta, el servidor lento), la vuelta ya no está en la dirección: se apunta.
let vueltaVista = false;

function cargarXumm(): Promise<Xumm> {
  if (!API_KEY) return Promise.reject(new WalletProblem("sin_clave"));
  // La librería lee la dirección de la página en cuanto existe: lo que no pidió
  // este navegador se quita antes.
  quitarRespuestaAjena();
  if (vuelveDeXaman(window.location.search, leerPendiente(), Date.now()) === "si") vueltaVista = true;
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

// ---- La firma única (docs/CUENTA.md) ----

/** Lo que devuelve `authorize()`: el comprobante, o el error (no lo lanza). */
type Flujo = { jwt?: string; me?: { sub?: string } } | Error | undefined;

function leerFlujo(flujo: Flujo): SignedIn {
  if (!flujo || flujo instanceof Error || !flujo.jwt) throw new WalletProblem("cancelada");
  const cuenta = flujo.me?.sub ?? cuentaDelComprobante(JSON.stringify({ jwt: flujo.jwt }), Date.now());
  if (!cuenta) throw new WalletProblem("sin_cuenta");
  return { address: cuenta, receipt: flujo.jwt };
}

const guardado = () => {
  try {
    return localStorage.getItem(CLAVE_DEL_COMPROBANTE);
  } catch {
    return null;
  }
};

// La firma en camino. En el celular, Xaman puede volver recargando la página:
// este apunte es lo que permite saber que la respuesta es a una firma nuestra.
const PENDIENTE = "vr-firma";
const VIDA_DE_LA_FIRMA = 10 * 60_000;

function leerPendiente(): Reto | null {
  try {
    const { nonce, vence } = JSON.parse(localStorage.getItem(PENDIENTE) ?? "") as Partial<Reto>;
    return typeof nonce === "string" && typeof vence === "number" ? { nonce, vence } : null;
  } catch {
    return null;
  }
}

function guardarPendiente(nonce: string | null): void {
  try {
    if (nonce) localStorage.setItem(PENDIENTE, JSON.stringify({ nonce, vence: Date.now() + VIDA_DE_LA_FIRMA }));
    else localStorage.removeItem(PENDIENTE);
  } catch {
    // Sin almacenamiento, la firma solo sirve si la página no se recarga.
  }
}

/** Quita de la dirección una respuesta de Xaman que este navegador no pidió: un
 * enlace ajeno no debe meter a nadie en la cuenta de otra persona. */
let huboAjena = false; // puede quitarla una hoja de voto antes de que resume() la vea
function quitarRespuestaAjena(): void {
  if (vuelveDeXaman(window.location.search, leerPendiente(), Date.now()) !== "ajena") return;
  huboAjena = true;
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
}

let firmando = false; // hay una ventana de Xaman abierta desde esta página

/** Abre Xaman para una firma sin pago, atada a `nonce`. */
async function firmarUnaVez(chain: ChainInfo, nonce: string): Promise<SignedIn> {
  if (!chain.xamanNetwork) throw new WalletProblem("no_es_prueba", chain.name);
  const x = await getXumm();
  atarReto((window as unknown as { _XummPkce?: Hilo })._XummPkce, nonce, chain.xamanNetwork);
  firmando = true;
  guardarPendiente(nonce);
  try {
    return leerFlujo((await x.authorize()) as Flujo);
  } finally {
    firmando = false;
    guardarPendiente(null);
  }
}

/** La librería mira la dirección cuando la página terminó de cargar. */
const cargada = () =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise<void>((listo) => window.addEventListener("load", () => listo(), { once: true }));

// Wallet de la familia XRPL. Prototipo experimental: los pagos se fuerzan a la
// red de prueba de la cadena elegida y no hay opción para la red principal.
export const xaman: WalletConnector = {
  id: "xaman",
  label: "Xaman",
  practice: false,

  prepare() {
    if (API_KEY) cargarXumm().catch(() => {});
  },

  async connect(chain) {
    return (await firmarUnaVez(chain, crypto.randomUUID())).address;
  },

  async signInOnce(chain, nonce) {
    // Una firma anterior no abre una cuenta nueva: el lector la rechazaría.
    if (guardado()) {
      await (await getXumm()).logout();
      this.forget?.();
    }
    return firmarUnaVez(chain, nonce);
  },

  async resume() {
    // Con el servidor lento, la persona puede tocar "Conectar" antes de que se
    // llegue aquí. El apunte es de esa firma: borrarlo la perdería a la vuelta.
    if (!API_KEY || firmando) return null;
    quitarRespuestaAjena();
    if (huboAjena) {
      huboAjena = false;
      throw new WalletProblem("otra_ventana");
    }
    const pendiente = leerPendiente();
    const vuelve = vueltaVista || vuelveDeXaman(window.location.search, pendiente, Date.now()) !== "no";
    vueltaVista = false;
    if (!pendiente || !vuelve) {
      guardarPendiente(null);
      return null;
    }
    try {
      await cargada();
      const x = await cargarXumm();
      return { ...leerFlujo((await x.authorize()) as Flujo), nonce: pendiente.nonce };
    } finally {
      guardarPendiente(null);
    }
  },

  async restore() {
    return cuentaDelComprobante(guardado(), Date.now());
  },

  forget() {
    try {
      localStorage.removeItem(CLAVE_DEL_COMPROBANTE);
    } catch {
      // Sin almacenamiento no hay nada que olvidar.
    }
  },

  async disconnect() {
    await xumm?.logout();
    this.forget?.();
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
