// El primer toque en un teléfono lento (lib/toqueGuardado.ts): la página ya se ve, su programa
// todavía no carga. La cabecera, la mesa, la hoja y la wallet son las de verdad; el servidor y
// Xaman los contesta la prueba.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANA, ponerPagina, respiro } from "./pruebas/pagina.ts";

const s = { dentro: false, pedidas: 0, meTarda: 0 };
const p = ponerPagina(async (url) => {
  const ruta = url.pathname.replace("/api/forum/", "");
  if (ruta === "me") {
    if (s.meTarda) await respiro(s.meTarda);
    return {
      member: s.dentro ? { address: ANA, role: "fan", age: "adult", tastes: [], language: null } : null,
      account: { single_signature: true, pay_permit: true, owner_votes: true, server_requests: true, vote_sign_in: true, max_tastes: 3 },
    };
  }
  if (ruta === "sign-in/wallet") {
    s.pedidas += 1;
    return { uuid: `s${s.pedidas}`, nonce: `n${s.pedidas}`, link: `https://xumm.app/sign/s${s.pedidas}`, qr: "https://xumm.app/qr.png", pushed: false };
  }
  if (ruta === "sign-in/wallet/check") return { meta: { signed: false, resolved: false, cancelled: false, expired: false, app_opened: false }, response: {} };
  if (ruta === "sign-in/wallet/cancel") return { result: { cancelled: true } };
  return null;
});
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, {
  WebSocket: class { close() {} }, IntersectionObserver: Observador, ResizeObserver: Observador, CustomEvent: p.window.CustomEvent, self: p.window,
});
p.window.Element.prototype.scrollIntoView = () => {};
p.window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} })) as never;

const React = await import("react");
const { hydrateRoot } = await import("react-dom/client");
const { renderToString } = await import("react-dom/server");
const { WalletProvider, useWallet } = await import("../components/WalletProvider.tsx");
const { default: VoteArena } = await import("../components/VoteArena.tsx");
const { AccountChip } = await import("../components/Cuenta.tsx");
const { ProveedorDeTextos } = await import("../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { GUION_DEL_PRIMER_TOQUE, VIDA_DEL_TOQUE_MS } = await import("./toqueGuardado.ts");
const { EN } = await import("./i18n/en.ts");
const { act, createElement: h } = React;

let w!: ReturnType<typeof useWallet>;
const Mira = () => { w = useWallet(); return null; };
const doc = p.window.document;
const caja = doc.getElementById("raiz")!;
const fila = (candidate: string, position: number) => ({ candidate, name: candidate, votes: 3, position, rank: position }) as never;
const pagina = () => h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
  h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: [h(Mira, { key: 0 }), h(AccountChip, { key: 1 }), h(VoteArena, {
    key: 2, galaxy: "flavors", topic: "best-fruit", title: "Best fruit", rows: [fila("mango", 1), fila("avocado", 2)], season: 1,
    projectAccount: "rProyecto", costUnit: 1000, cooldownSeconds: 600, maxPaid: 10,
  })] }) }));
let raiz: ReturnType<typeof hydrateRoot> | null = null;

new Function("document", "window", GUION_DEL_PRIMER_TOQUE)(doc, p.window); // lo que corre en <head>

/** La página como llega del servidor: se ve, y nada responde. */
const llega = () => { caja.innerHTML = renderToString(pagina()); };
/** Termina de cargar su programa. */
async function carga(ms = 120) {
  await act(async () => { raiz = hydrateRoot(caja, pagina()); await respiro(); }); // aquí se pinta
  await espera(ms); // y aquí contesta el servidor
}
const conectar = () => caja.querySelector<HTMLButtonElement>(".wallet-chip")!;
const votar = (n: number) => caja.querySelectorAll<HTMLButtonElement>(".arena-list [data-toque]")[n];
const hoja = () => caja.querySelector<HTMLDialogElement>("dialog[aria-labelledby=voto-titulo]")!;
const espera = (ms: number) => act(async () => { await respiro(ms); });

/** Una solicitud sin cancelar seguiría preguntando después de la prueba. */
const cerrar = () => act(async () => { if (raiz) w.connector.cancelSignIn?.(); await respiro(30); raiz?.unmount(); raiz = null; await respiro(30); });
beforeEach(async () => {
  await cerrar();
  Object.assign(s, { dentro: false, pedidas: 0, meTarda: 0 });
  p.window.localStorage.clear();
  llega();
});
after(cerrar);

test("Vote, tocado antes de que cargue la página, abre su hoja al terminar", async () => {
  votar(1).click();
  assert.equal(hoja().open, false, "todavía no puede responder");
  await carga();
  assert.equal(hoja().open, true);
  assert.match(hoja().textContent!, /avocado/);
  assert.equal(s.pedidas, 0, "abrir la hoja no pide ninguna firma");
});

test("varios toques son uno: cuenta el último", async () => {
  votar(0).click(); votar(0).click(); votar(1).click();
  await carga();
  assert.match(hoja().textContent!, /avocado/);
  await act(async () => { hoja().close(); await respiro(60); });
  assert.equal(hoja().open, false, "volvió a abrirse sola");
});

test("un toque que el botón ya respondió, justo al terminar de cargar, no se repite: cerrada la hoja, no vuelve a abrirse", async () => {
  await act(async () => {
    raiz = hydrateRoot(caja, pagina());
    votar(1).click(); // React termina de cargar esta parte en ese momento y responde; la mesa todavía no avisó que ya puede
    await respiro(20);
  });
  assert.equal(hoja().open, true, "el botón respondió solo");
  await act(async () => { hoja().close(); await respiro(20); });
  await espera(2_700); // lo más que la mesa espera para repetir un toque guardado
  assert.equal(hoja().open, false, "volvió a abrirse sola");
});

test("Connect wallet, tocado tres veces antes de cargar, pide una sola firma", async () => {
  conectar().click(); conectar().click(); conectar().click();
  await carga();
  assert.equal(s.pedidas, 1);
});

test("si toca otra vez mientras se averigua quién está dentro, sigue siendo una", async () => {
  s.meTarda = 120;
  conectar().click();
  await carga(20);
  assert.equal(s.pedidas, 0);
  await act(async () => { conectar().click(); await respiro(300); });
  assert.equal(s.pedidas, 1);
});

test("quien ya había entrado no tiene que conectar: el toque no pide nada", async () => {
  s.dentro = true;
  conectar().click();
  await carga();
  assert.equal(s.pedidas, 0);
  assert.equal(caja.querySelector("dialog[open]"), null);
});

test("un toque de hace más de medio minuto ya no abre nada", async () => {
  votar(0).click();
  (p.window as never as { vrToque: { cuando: number } }).vrToque.cuando -= VIDA_DEL_TOQUE_MS + 1;
  await carga();
  assert.equal(hoja().open, false);
});

test("sin toque, cargar no abre ni pide nada; después, los botones responden como siempre", async () => {
  await carga();
  assert.equal(hoja().open, false);
  assert.equal(s.pedidas, 0);
  await act(async () => { votar(0).click(); await respiro(30); });
  assert.equal(hoja().open, true);
  await act(async () => { hoja().close(); await respiro(30); });
  await espera(60);
  assert.equal(hoja().open, false, "el toque ya respondido se repitió");
});

test("el guion va en <head>, es texto fijo y no estorba si algo falla", () => {
  const plantilla = readFileSync(new URL("../app/[lang]/layout.tsx", import.meta.url), "utf8");
  assert.match(plantilla, /<script dangerouslySetInnerHTML=\{\{ __html: GUION_DEL_PRIMER_TOQUE \}\} \/>\s*<\/head>/);
  assert.match(GUION_DEL_PRIMER_TOQUE, /^try\{.*\}catch\(e\)\{\}$/);
  assert.doesNotMatch(GUION_DEL_PRIMER_TOQUE, /<|\$\{/);
  assert.ok(GUION_DEL_PRIMER_TOQUE.length < 320);
});
