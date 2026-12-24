import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
import { atarReto, type Hilo } from "./hiloDeXaman.ts";

// La firma única con la librería de Xaman de verdad y un Xaman de mentira: la
// ventana no se abre, y la respuesta se manda como la mandaría la suya.
const CLAVE = "6b0b1c1e-0000-4000-8000-0000000000aa";
type HiloReal = Hilo & { authorize(): Promise<{ jwt: string; me: { sub: string } }> };

function conNavegador() {
  const { window } = new JSDOM("<!doctype html><p>", { url: "https://voteranking.example/en" });
  const abiertas: string[] = [];
  window.open = ((url: string) => { abiertas.push(url); return null; }) as typeof window.open;
  for (const k of ["window", "document", "localStorage", "MessageEvent"] as const) {
    Object.defineProperty(globalThis, k, { value: k === "window" ? window : window[k], configurable: true });
  }
  globalThis.fetch = (async () => Response.json({ sub: "rCuenta", account: "rCuenta" })) as typeof fetch;
  const contestar = (mensaje: object) => window.dispatchEvent(
    new window.MessageEvent("message", { data: JSON.stringify(mensaje), origin: "https://oauth2.xumm.app" }));
  return { abiertas, contestar };
}

const { XummPkceThread } = createRequire(import.meta.url)("xumm-oauth2-pkce") as {
  XummPkceThread: new (clave: string, opciones: object) => HiloReal;
};
const respiro = () => new Promise((r) => setTimeout(r, 5));

test("la ventana de Xaman se abre una vez, con nuestro reto y en la red de prueba", async () => {
  const { abiertas, contestar } = conNavegador();
  const hilo = new XummPkceThread(CLAVE, { implicit: true });
  atarReto(hilo, "reto-1", "TESTNET");
  const firma = hilo.authorize();
  await respiro();
  assert.equal(abiertas.length, 1);
  const url = new URL(abiertas[0]);
  assert.equal(url.origin, "https://oauth2.xumm.app");
  assert.equal(url.searchParams.get("client_id"), CLAVE);
  assert.equal(url.searchParams.get("state"), "reto-1");
  assert.equal(url.searchParams.get("force_network"), "TESTNET");
  contestar({
    source: "xumm_sign_request_resolved",
    options: { full_redirect_uri: "https://voteranking.example/en?access_token=a.b.c&state=reto-1&token_type=bearer" },
  });
  const flujo = await firma;
  assert.equal(flujo.jwt, "a.b.c");
  assert.equal(flujo.me.sub, "rCuenta");
});

test("si la persona cancela y vuelve a intentar, va un reto nuevo", async () => {
  const { abiertas, contestar } = conNavegador();
  const hilo = new XummPkceThread(CLAVE, { implicit: true });
  (hilo as unknown as { on(e: string, f: () => void): void }).on("error", () => {});
  atarReto(hilo, "reto-1", "TESTNET");
  const primera = hilo.authorize();
  await respiro();
  contestar({ source: "xumm_sign_request_rejected", options: { error_description: "cancelled" } });
  await assert.rejects(primera);
  atarReto(hilo, "reto-2", "TESTNET");
  void hilo.authorize();
  await respiro();
  assert.deepEqual(abiertas.map((u) => new URL(u).searchParams.get("state")), ["reto-1", "reto-2"]);
});

test("vuelve a la página y al idioma de ahora, no a donde nació la librería", async () => {
  const { abiertas } = conNavegador();
  const hilo = new XummPkceThread(CLAVE, { implicit: true });
  // Cambiar de idioma o de tema no recarga la página: la librería sigue siendo la misma.
  window.history.pushState(null, "", "/es/r/flavors/best-fruit?view=alltime#my-ribbon");
  atarReto(hilo, "reto-1", "TESTNET");
  void hilo.authorize();
  await respiro();
  assert.equal(new URL(abiertas[0]).searchParams.getAll("redirect_uri").join(), "https://voteranking.example/es/r/flavors/best-fruit");
});

test("sin la librería como la conocemos, no se rompe nada", () => {
  assert.doesNotThrow(() => atarReto(undefined, "r", "TESTNET"));
  assert.doesNotThrow(() => atarReto({} as Hilo, "r", "TESTNET"));
});
