import type { Xumm } from "xumm";
import { buildVoteMemo } from "../memo.ts";
import type { ChainInfo } from "../chains.ts";
import { CLAVE_DEL_COMPROBANTE, cuentaDelComprobante, vuelveDeXaman, type Reto } from "../cuenta.ts";
import { Cancelada, conTope } from "../espera.ts";
import { atarReto, type Hilo } from "./hiloDeXaman.ts";
import { LEDGERS_PARA_ENTRAR } from "./limite.ts";
import { regreso } from "./regreso.ts";
import {
  cancelarSueltas, enCamino, olvidar, pedirFirma, revisarVencidas, sigueViva, soltarApuntes, TOPES, vencidasPorRevisar,
  type Firmada, type Opciones, type Payloads, type Pedido,
} from "./solicitud.ts";
import { WalletProblem, type SignedIn, type WalletConnector } from "./types.ts";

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

// ---- Pedir firmas (docs/FIRMA_EN_XAMAN.md) ----
//
// `xumm` sirve para la firma única y nada más. Sus pagos esperan a que ella
// misma haya terminado de conectar, y esa espera no acaba nunca si nació sin
// comprobante, si otra pestaña lo borró o si Xaman lo rechazó: la hoja se quedaba
// en "Preparando la solicitud". Los pagos van directo por `xumm-sdk` (la pieza
// que ella usa por dentro) con el comprobante que hay en ese momento.
type Sdk = { payload: Payloads; ping(): Promise<unknown> };
type ModuloSdk = { XummSdkJwt: new (comprobante: string) => Sdk };
let bajando: Promise<ModuloSdk> | null = null;

function cargarSdk(): Promise<ModuloSdk> {
  bajando ??= import("xumm-sdk") as unknown as Promise<ModuloSdk>;
  bajando.catch(() => { bajando = null; });
  return bajando;
}

async function firmar(chain: ChainInfo, que: Omit<Pedido, "red" | "cuenta">, opciones: Opciones): Promise<Firmada> {
  if (!API_KEY) throw new WalletProblem("sin_clave");
  if (!chain.xamanNetwork) throw new WalletProblem("no_es_prueba", chain.name);
  const cuenta = cuentaDelComprobante(guardado(), Date.now());
  const jwt = comprobanteGuardado();
  if (!cuenta || !jwt) throw new WalletProblem("reconectar");
  let modulo: ModuloSdk;
  try {
    modulo = await conTope(cargarSdk(), TOPES.preparar, () => new WalletProblem("tarda"), opciones.corte);
  } catch (err) {
    if (err instanceof Cancelada) return { signed: false };
    throw err instanceof WalletProblem ? err : new WalletProblem("no_lista");
  }
  const sdk = new modulo.XummSdkJwt(jwt);
  try {
    return await pedirFirma(sdk.payload, { ...que, red: chain.xamanNetwork, cuenta }, opciones);
  } catch (err) {
    if (err instanceof WalletProblem) throw err;
    // Xaman no quiso crear la solicitud. Si es porque ya no acepta el
    // comprobante, hay que conectar otra vez; si no, se puede reintentar.
    if (await rechazaElComprobante(sdk)) {
      xaman.forget?.();
      throw new WalletProblem("reconectar");
    }
    throw new WalletProblem("sin_solicitud");
  }
}

/** ¿Xaman contesta que el comprobante no vale? Sin red no se sabe: false. */
async function rechazaElComprobante(sdk: Sdk): Promise<boolean> {
  try {
    await conTope(sdk.ping(), TOPES.pregunta, () => new Error("Unexpected response"));
    return false;
  } catch (err) {
    return !String((err as Error)?.message).startsWith("Unexpected response");
  }
}

// ---- La firma única (docs/CUENTA.md) ----

/** Lo que devuelve `authorize()`: el comprobante, o el error (no lo lanza). */
type Flujo = { jwt?: string; me?: { sub?: string } } | Error | undefined;

function leerFlujo(flujo: Flujo): SignedIn {
  if (!flujo || flujo instanceof Error || !flujo.jwt) throw new WalletProblem("cancelada");
  const cuenta = flujo.me?.sub ?? cuentaDelComprobante(JSON.stringify({ jwt: flujo.jwt }), Date.now());
  if (!cuenta) throw new WalletProblem("sin_cuenta");
  enMemoria = JSON.stringify({ jwt: flujo.jwt });
  soltarApuntes(cuenta); // si entró con otra wallet, lo de la anterior no se queda
  return { address: cuenta, receipt: flujo.jwt };
}

let enMemoria: string | null = null; // si el navegador no deja guardar
const guardado = () => {
  try {
    return localStorage.getItem(CLAVE_DEL_COMPROBANTE);
  } catch {
    return enMemoria;
  }
};

function comprobanteGuardado(): string | null {
  try {
    const { jwt } = JSON.parse(guardado() ?? "") as { jwt?: string };
    return jwt ?? null;
  } catch {
    return null;
  }
}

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

let firmando: string | null = null; // el reto de la ventana de Xaman abierta desde esta página

/** Abre Xaman para una firma sin pago, atada a `nonce`. */
async function firmarUnaVez(chain: ChainInfo, nonce: string, alAbrir?: () => void): Promise<SignedIn> {
  if (!chain.xamanNetwork) throw new WalletProblem("no_es_prueba", chain.name);
  const x = await getXumm();
  atarReto((window as unknown as { _XummPkce?: Hilo })._XummPkce, nonce, chain.xamanNetwork);
  firmando = nonce;
  guardarPendiente(nonce);
  try {
    const flujo = x.authorize(); // aquí sale la ventana de Xaman
    alAbrir?.();
    return leerFlujo((await flujo) as Flujo);
  } finally {
    // Una firma que se dejó de esperar no borra el apunte de la siguiente.
    if (firmando === nonce) {
      firmando = null;
      guardarPendiente(null);
    }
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
    if (!API_KEY) return;
    // Conectada, lo que sigue es firmar un pago; si no, conectar.
    if (cuentaDelComprobante(guardado(), Date.now())) cargarSdk().catch(() => {});
    else cargarXumm().catch(() => {});
  },

  async connect(chain) {
    return (await firmarUnaVez(chain, crypto.randomUUID())).address;
  },

  async signInOnce(chain, nonce, alAbrir) {
    // Una firma anterior no abre una cuenta nueva: el lector la rechazaría.
    // Primero se olvida: si la librería nace con ella, entra sola con la vieja. Y ella
    // también la recuerda por dentro, aunque aquí ya se haya borrado: sin esto, volver a
    // intentar tras un rechazo mandaba la misma respuesta sin abrir Xaman.
    this.forget?.();
    await xumm?.logout();
    return firmarUnaVez(chain, nonce, alAbrir);
  },

  cancelSignIn() {
    firmando = null;
    guardarPendiente(null);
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
      // La librería no termina si se queda sin red a medio camino.
      const flujo = await conTope(x.authorize() as Promise<Flujo>, TOPES.preparar, () => new WalletProblem("tarda_conectar"));
      return { ...leerFlujo(flujo), nonce: pendiente.nonce };
    } finally {
      guardarPendiente(null);
    }
  },

  async restore() {
    return cuentaDelComprobante(guardado(), Date.now());
  },

  forget() {
    enMemoria = null;
    try {
      localStorage.removeItem(CLAVE_DEL_COMPROBANTE);
    } catch {
      // Sin almacenamiento no hay nada que olvidar.
    }
  },

  async disconnect() {
    // Quien use este teléfono después no debe ver la wallet ni el candidato: se
    // quitan ya, y lo que siga abierto en Xaman se cancela sin hacer esperar.
    const jwt = comprobanteGuardado();
    const sueltas = soltarApuntes(null);
    if (jwt && sueltas.length) {
      void cargarSdk().then((m) => cancelarSueltas(new m.XummSdkJwt(jwt).payload, sueltas)).catch(() => {});
    }
    await xumm?.logout();
    this.forget?.();
  },

  async signVote({ chain, projectAccount, galaxy, topic, candidate, amount, move }, alPedir, { signal, seen, settled, opened, dispatched, resumeOnly, unanswered } = {}) {
    return firmar(chain, {
      tx: {
        TransactionType: "Payment",
        Destination: projectAccount,
        Amount: String(amount),
        Memos: [buildVoteMemo(topic, candidate, Boolean(move))],
        LastLedgerSequence: LEDGERS_PARA_ENTRAR,
      },
      ranura: "voto", voto: { galaxy, topic, candidate, move: Boolean(move) }, monto: amount, regreso: regreso(),
    }, { alPedir, alAbrir: opened, alEnviar: dispatched, corte: signal, visto: seen, resuelto: settled, soloRetomar: resumeOnly, alNoSaber: unanswered });
  },

  pendingVote(cuenta) {
    const e = enCamino("voto");
    return e?.voto && e.cuenta === cuenta && sigueViva(e) ? { ...e.voto, amount: e.monto } : null;
  },

  async tidy(resuelto) {
    const vencidas = vencidasPorRevisar(cuentaDelComprobante(guardado(), Date.now()));
    const jwt = comprobanteGuardado();
    if (!jwt || !vencidas.length) return;
    await revisarVencidas(new (await cargarSdk()).XummSdkJwt(jwt).payload, vencidas, resuelto);
  },

  voteSettled() {
    olvidar("voto");
  },

  // Sin verificar con Xaman real todavía: que con `submit: false` devuelva
  // la transacción firmada (`hex`) sin enviarla. Ver docs/FORO_Y_CICLO.md.
  async signOnly(chain, txjson, alPedir, { signal } = {}) {
    const result = await firmar(chain, { tx: txjson, enviar: false }, { alPedir, corte: signal });
    if (!result.signed) return null;
    if (!result.hex) throw new WalletProblem("sin_firma");
    return result.hex;
  },

  async signAndSubmit(chain, txjson, alPedir, { signal, pays } = {}) {
    const result = await firmar(chain, {
      tx: txjson, ...(pays ? { ranura: "apoyo" as const, monto: Number(txjson.Amount) || 0 } : {}),
    }, { alPedir, corte: signal });
    // La página ya sabe que se firmó: no hay nada más que esperar.
    if (pays && result.signed) olvidar("apoyo");
    return result;
  },
};
