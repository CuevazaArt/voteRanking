// Solo para las pruebas: una página de mentira (jsdom) con la librería de Xaman
// de verdad. Xaman y el servidor del foro los contesta la prueba.
import "./enlazar.ts";
import { createRequire } from "node:module";

// jsdom no trae tipos: aquí basta con decir que da una ventana.
const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new (html: string, opciones: object) => { window: Window & typeof globalThis };
};

export const CLAVE_DE_PRUEBA = "6b0b1c1e-0000-4000-8000-0000000000aa";
export const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";

export const jwt = (sub: string) => {
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const ahora = Math.floor(Date.now() / 1000);
  return `${parte({ alg: "RS256" })}.${parte({ sub, iat: ahora, exp: ahora + 86_400, network_type: "TESTNET" })}.firma`;
};

export type Contesta = (url: URL, init: RequestInit & { method: string }) => unknown;

/** Pone el navegador de mentira. Va antes de cargar cualquier componente. */
export function ponerPagina(contesta: Contesta, ruta = "/en") {
  process.env.NEXT_PUBLIC_XAMAN_API_KEY = CLAVE_DE_PRUEBA;
  const { window } = new JSDOM('<!doctype html><div id="raiz"></div>', { url: `https://voteranking.example${ruta}`, pretendToBeVisual: true });
  const ventanas: URL[] = [];
  window.open = ((url: string) => { ventanas.push(new URL(url)); return null; }) as typeof window.open;
  const pedidos: string[] = [];
  const poner = (nombre: string, valor: unknown) => Object.defineProperty(globalThis, nombre, { value: valor, configurable: true, writable: true });
  poner("window", window);
  for (const k of ["document", "location", "localStorage", "sessionStorage", "MessageEvent", "StorageEvent", "Event", "CustomEvent", "navigator",
    "HTMLElement", "HTMLDialogElement", "Node", "Element", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) poner(k, (window as never)[k]);
  poner("IS_REACT_ACT_ENVIRONMENT", true);
  // La hoja del voto es un <dialog>, que jsdom todavía no abre.
  const dialogo = window.HTMLDialogElement.prototype as HTMLDialogElement;
  dialogo.showModal = function abrir() { this.open = true; };
  dialogo.close = function cerrar() { this.open = false; this.dispatchEvent(new window.Event("close")); };
  poner("fetch", async (que: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(que), window.location.href);
    const pedido = { ...init, method: init.method ?? "GET" };
    pedidos.push(`${pedido.method} ${url.host === window.location.host ? "" : url.host}${url.pathname}`);
    const res = await contesta(url, pedido);
    if (res instanceof Response) return res;
    return Response.json(res ?? { error: "no_server" }, { status: res ? 200 : 503 });
  });
  // En el navegador, xumm-sdk usa el fetch de la página. En Node traería el suyo,
  // que sale a la red de verdad: se cambia por el de la prueba.
  const pide = createRequire(import.meta.url);
  const propio = createRequire(pide.resolve("xumm-sdk")).resolve("fetch-ponyfill");
  pide(propio);
  pide.cache[propio]!.exports = () => ({ fetch: (globalThis as { fetch: typeof fetch }).fetch, Request, Response, Headers });
  console.log = () => {}; // la librería de Xaman escribe mucho
  const contestarXaman = (mensaje: object) => window.dispatchEvent(
    new window.MessageEvent("message", { data: JSON.stringify(mensaje), origin: "https://oauth2.xumm.app" }));
  /** Lo que hace otra pestaña con el almacenamiento, que las dos comparten. */
  const otraPestana = (clave: string, valor: string | null) => {
    if (valor === null) window.localStorage.removeItem(clave);
    else window.localStorage.setItem(clave, valor);
    window.dispatchEvent(new window.StorageEvent("storage", { key: clave, newValue: valor, storageArea: window.localStorage }));
  };
  return { window, ventanas, pedidos, contestarXaman, otraPestana };
}

export const respiro = (ms = 20) => new Promise((r) => setTimeout(r, ms));
