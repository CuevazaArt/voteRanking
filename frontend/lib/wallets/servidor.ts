// Xaman a través de nuestro servidor (docs/CUENTA.md, sección 2). Él crea cada
// solicitud, y esta página solo enseña el enlace: no se abre ninguna ventana de Xaman
// al conectar. Decidido por Juan el 24 de diciembre de 2026.
//
// La espera, los topes y la regla de no pedir dos pagos son los de solicitud.ts; aquí
// cambia con quién se habla. La wallet conectada es la de la sesión: no hay otro permiso
// que venza aparte.
import { ForumProblem, forumApi } from "../forumApi.ts";
import { CLAVE_DEL_COMPROBANTE } from "../cuenta.ts";
import type { Member } from "../forum.ts";
import { conTope } from "../espera.ts";
import { regreso } from "./regreso.ts";
import {
  cancelarSueltas, enCamino, olvidar, pedirFirma, revisarVencidas, sigueViva, soltarApuntes, vencidasPorRevisar,
  type Firmada, type Opciones, type Payloads, type Pedido,
} from "./solicitud.ts";
import { WalletProblem, type SignedIn, type SignPrompt, type WalletConnector } from "./types.ts";

// ---- La wallet que recuerda este navegador ----

/** De quién es y cómo avisarle a su teléfono. El aviso solo le sirve a nuestro servidor. */
export const CLAVE_DE_LA_WALLET = "vr-xaman";
type Recuerdo = { address: string; push?: string | null };
let recuerdo: Recuerdo | null = null; // si el navegador no deja guardar

function leer<T>(clave: string): T | null {
  return JSON.parse(localStorage.getItem(clave) ?? "null") as T | null;
}

function recordada(): Recuerdo | null {
  try {
    const r = leer<Recuerdo>(CLAVE_DE_LA_WALLET);
    return typeof r?.address === "string" ? r : null;
  } catch {
    return recuerdo;
  }
}

function recordar(r: Recuerdo | null): void {
  recuerdo = r;
  try {
    if (r) localStorage.setItem(CLAVE_DE_LA_WALLET, JSON.stringify(r));
    else localStorage.removeItem(CLAVE_DE_LA_WALLET);
    localStorage.removeItem(CLAVE_DEL_COMPROBANTE); // el de la forma anterior de conectar
  } catch {
    // Queda en la memoria de la página.
  }
}

// ---- La entrada en camino ----

/** `nonce` abre la sesión: no sale de este navegador, ni va en el enlace. */
type Entrada = { nonce: string; uuid: string; vence: number };
const ENTRADA = "vr-entrada";
/** Lo que vive en Xaman la solicitud de entrar (xaman.py, SIGN_IN_MINUTES) y un margen. */
const VIDA_DE_LA_ENTRADA = 6 * 60_000;

function entradaEnCamino(): Entrada | null {
  try {
    const e = leer<Entrada>(ENTRADA);
    return e && typeof e.nonce === "string" && typeof e.uuid === "string" && e.vence > Date.now() ? e : null;
  } catch {
    return null;
  }
}

function apuntarEntrada(e: Entrada | null): void {
  try {
    if (e) localStorage.setItem(ENTRADA, JSON.stringify(e));
    else localStorage.removeItem(ENTRADA);
  } catch {
    // Sin almacenamiento, la firma solo sirve si la página no se recarga.
  }
}

// ---- Hablar con nuestro servidor ----

type Creada = { uuid: string; link: string; qr: string | null; pushed: boolean; vote_qr?: string | null };
type Sesion = { member?: Member; push?: string | null };
function mandar<T>(ruta: string, body: unknown): Promise<T> {
  return forumApi<T>(ruta, { method: "POST", body });
}
const comoXaman = (c: Creada) => ({
  uuid: c.uuid, pushed: c.pushed, next: { always: c.link }, refs: { qr_png: c.qr ?? undefined },
  ...(c.vote_qr ? { vote_qr: c.vote_qr } : {}),
});
/** En qué idioma lo lee la persona dentro de Xaman: el de la página. */
const idioma = () => document.documentElement.lang || null;
/** A qué página vuelve Xaman; solo en el celular (regreso.ts). El dominio lo pone el servidor. */
const vuelta = () => { const r = regreso(); return r && new URL(r.web).pathname; };

/** El aviso inmediato de Xaman. Es público: solo dice que algo pasó, y lo que pasó se
 * le pregunta a nuestro servidor. */
const escuchar: Payloads["subscribe"] = async (uuid, aviso) => {
  const canal = new WebSocket(`wss://xumm.app/sign/${uuid}`);
  canal.onmessage = ({ data }) => {
    try {
      const dicho = JSON.parse(String(data)) as Record<string, unknown>;
      // Firmada o no, se pregunta: lo que llega por aquí no decide nada.
      if ("signed" in dicho || dicho.opened || dicho.expired) aviso({ data: { opened: true } });
    } catch {
      // No era un aviso.
    }
  };
  return { resolve: () => canal.close() };
};

/** Las solicitudes de pago de quien tiene la sesión. */
const pagos = (que?: Record<string, unknown>): Payloads => ({
  create: async () => comoXaman(await mandar<Creada>("wallet-requests", { ...que, push: recordada()?.push ?? null, lang: idioma() })),
  get: (uuid) => mandar("wallet-requests/check", { uuid }),
  cancel: (uuid) => mandar("wallet-requests/cancel", { uuid }),
  subscribe: escuchar,
});

/** Lo que se arregla solo si se vuelve a preguntar. `bad_challenge`: otra pestaña ya
 * abrió la sesión con esta firma, y WalletProvider la encuentra. */
const SE_ESPERA = new Set(["offline", "no_server", "bad_server", "rate_limited", "xaman_unavailable", "chain_unavailable", "bad_challenge"]);

/** ¿Ya se firmó la entrada? Si sí, el servidor abre la sesión en esa misma respuesta. */
async function preguntarEntrada({ nonce, uuid }: Entrada): Promise<Sesion> {
  const r = await mandar<Sesion>("sign-in/wallet/check", { nonce, uuid });
  if (r.member) {
    soltarApuntes(r.member.address); // si entró con otra wallet, lo de la anterior no se queda
    recordar({ address: r.member.address, push: r.push });
    if (entradaEnCamino()?.uuid === uuid) apuntarEntrada(null);
  }
  return r;
}

const dentro = (member: Member): SignedIn => ({ address: member.address, member });

let entrando: AbortController | null = null;

async function entrar(red: string, alAbrir?: (aviso?: SignPrompt) => void): Promise<SignedIn> {
  entrando?.abort();
  const mia = (entrando = new AbortController());
  let entrada: Entrada | null = null;
  let miembro: Member | undefined;
  let falla: unknown;
  const solicitud: Payloads = {
    create: async () => {
      const c = await mandar<Creada & { nonce: string }>("sign-in/wallet", { back: vuelta() ?? null, lang: idioma() });
      entrada = { nonce: c.nonce, uuid: c.uuid, vence: Date.now() + VIDA_DE_LA_ENTRADA };
      if (!mia.signal.aborted) apuntarEntrada(entrada);
      return comoXaman(c);
    },
    get: async () => {
      try {
        const r = await preguntarEntrada(entrada!);
        miembro ??= r.member;
        return r;
      } catch (err) {
        if (miembro || (err instanceof ForumProblem && SE_ESPERA.has(err.code))) throw err;
        falla = err;
        return { meta: { cancelled: true } }; // no hay nada más que esperar
      }
    },
    cancel: () => mandar("sign-in/wallet/cancel", { nonce: entrada!.nonce, uuid: entrada!.uuid }),
    subscribe: escuchar,
  };
  try {
    const r = await pedirFirma(solicitud, { tx: {}, red, cuenta: "" }, { alPedir: (aviso) => alAbrir?.(aviso), corte: mia.signal });
    if (falla) throw falla;
    if (!r.signed || !miembro) throw new WalletProblem("cancelada");
    return dentro(miembro);
  } finally {
    // Una firma que se dejó de esperar no borra el apunte de la siguiente.
    if (entrada && entradaEnCamino()?.uuid === (entrada as Entrada).uuid) apuntarEntrada(null);
    if (entrando === mia) entrando = null;
  }
}

async function firmar(red: string | undefined, nombre: string, cuerpo: Record<string, unknown>, que: Omit<Pedido, "red" | "cuenta" | "tx" | "regreso">, opciones: Opciones): Promise<Firmada> {
  if (!red) throw new WalletProblem("no_es_prueba", nombre);
  const cuenta = recordada()?.address;
  if (!cuenta) throw new WalletProblem("reconectar");
  try {
    return await pedirFirma(pagos(cuerpo), { ...que, tx: cuerpo, red, cuenta }, opciones);
  } catch (err) {
    if (!(err instanceof ForumProblem) || err.code !== "login_required") throw err;
    recordar(null); // la sesión terminó: hay que conectar otra vez
    throw new WalletProblem("reconectar");
  }
}

/** Al volver de Xaman, la firma puede tardar un momento en saberse. */
export const VUELTA = { veces: 8, cada: 1_500 };

export const xamanDelServidor: WalletConnector = {
  id: "xaman",
  label: "Xaman",
  practice: false,

  async connect(chain) {
    return (await this.signInOnce!(chain, "")).address;
  },

  async signInOnce(chain, _nonce, alAbrir) {
    if (!chain.xamanNetwork) throw new WalletProblem("no_es_prueba", chain.name);
    return entrar(chain.xamanNetwork, alAbrir);
  },

  cancelSignIn() {
    entrando?.abort();
    apuntarEntrada(null);
  },

  // La página se recargó, o Xaman abrió otra al volver: la firma que pidió este
  // navegador se termina aquí. La dirección de la página no trae nada ni se le cree nada.
  async resume() {
    for (let i = 0; i < VUELTA.veces; i++) {
      const e = entradaEnCamino();
      if (!e || entrando) return null;
      try {
        const r = await conTope(preguntarEntrada(e), 8_000, () => new ForumProblem("offline")) as Sesion & { meta?: { cancelled?: boolean; expired?: boolean } };
        if (r.member) return { ...dentro(r.member), nonce: "" };
        if (r.meta?.cancelled || r.meta?.expired) {
          apuntarEntrada(null);
          return null;
        }
      } catch (err) {
        const code = err instanceof ForumProblem ? err.code : "";
        if (code === "bad_challenge") return null; // la terminó otra pestaña
        if (!SE_ESPERA.has(code)) {
          apuntarEntrada(null);
          throw err;
        }
      }
      await new Promise((listo) => setTimeout(listo, VUELTA.cada));
    }
    return null; // sigue abierta: quizá la espera otra pestaña
  },

  async restore() {
    return recordada()?.address ?? null;
  },

  remember(address) {
    if (recordada()?.address !== address) recordar({ address });
  },

  forget() {
    recordar(null);
  },

  // Quien use este teléfono después no debe ver la wallet ni el candidato: se quitan
  // ya. Lo que siga abierto en Xaman se cancela con la sesión todavía abierta.
  async release() {
    const sueltas = soltarApuntes(null);
    if (sueltas.length) await conTope(cancelarSueltas(pagos(), sueltas), 4_000, () => new Error("tarda")).catch(() => {});
  },

  async disconnect() {
    this.cancelSignIn?.();
    soltarApuntes(null);
    recordar(null);
  },

  async signVote({ chain, galaxy, topic, candidate, amount, move }, alPedir, { signal, seen, settled, opened, dispatched, resumeOnly, unanswered } = {}) {
    return firmar(chain.xamanNetwork, chain.name, { kind: "vote", topic, candidate, amount, move: Boolean(move), back: vuelta() ?? null }, {
      ranura: "voto", voto: { galaxy, topic, candidate, move: Boolean(move) }, monto: amount,
    }, { alPedir, alAbrir: opened, alEnviar: dispatched, corte: signal, visto: seen, resuelto: settled, soloRetomar: resumeOnly, alNoSaber: unanswered });
  },

  pendingVote(cuenta) {
    const e = enCamino("voto");
    return e?.voto && e.cuenta === cuenta && sigueViva(e) ? { ...e.voto, amount: e.monto } : null;
  },

  async tidy(resuelto) {
    const vencidas = vencidasPorRevisar(recordada()?.address ?? null);
    if (vencidas.length) await revisarVencidas(pagos(), vencidas, resuelto);
  },

  voteSettled() {
    olvidar("voto");
  },

  async signAndSubmit(chain, txjson, alPedir, { signal, pays } = {}) {
    const monto = Number(txjson.Amount) || 0;
    const result = await firmar(chain.xamanNetwork, chain.name, pays ? { kind: "support", amount: monto } : { kind: "fingerprint", ...listaDe(txjson) },
      pays ? { ranura: "apoyo", monto } : {}, { alPedir, corte: signal });
    // La página ya sabe que se firmó: no hay nada más que esperar.
    if (pays && result.signed) olvidar("apoyo");
    return result;
  },
};

/** De qué lista es la huella que se publica. La nota la arma el servidor otra vez. */
function listaDe(txjson: Record<string, unknown>): { topic: string; round: number } {
  try {
    const [{ Memo }] = txjson.Memos as [{ Memo: { MemoData: string } }];
    const bytes = Uint8Array.from(Memo.MemoData.match(/../g)!, (par) => parseInt(par, 16));
    const { t, n } = JSON.parse(new TextDecoder().decode(bytes)) as { t: string; n: number };
    return { topic: t, round: n };
  } catch {
    throw new WalletProblem("sin_solicitud");
  }
}

/** La wallet que se usa: directo con Xaman, o por nuestro servidor cuando él sabe
 * hacerlo (`server_requests` en /me). Con el secreto sin poner, todo sigue como antes. */
export function conServidor(directo: WalletConnector, servidor: WalletConnector): WalletConnector {
  let actual = directo;
  const viaServidor = (si: boolean) => { actual = si ? servidor : directo; };
  return new Proxy(directo, {
    get: (_, que) => (que === "viaServidor" ? viaServidor : Reflect.get(actual, que)),
    has: (_, que) => que === "viaServidor" || Reflect.has(actual, que),
  });
}
