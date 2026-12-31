// El comprobador del voto (docs/FASES_DEL_VOTO.md): una prueba por cada fase y
// una por cada falla. La última revisa que no falte ninguna, así una fase nueva
// no entra sin la suya. La hoja, la barra de abajo, el WalletProvider y las librerías de
// Xaman son los de verdad; Xaman, la red y el lector los contesta la prueba.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, jwt, ponerPagina, respiro } from "../pruebas/pagina.ts";
import { ESTADOS, FASES, QUIETUD, type Estado, type Fase } from "../fases.ts";
import { esperarVeredicto, RITMO, type Respuesta } from "../veredicto.ts";
import type { VoteVerdict } from "../vote.ts";
import type { ConfirmRequest } from "../../components/VoteSheet.tsx";

const FALLAS = ["dos_pestanas", "voto_anterior", "en_fila", "vencio", "hoja_cerrada", "lector_atrasado", "sin_internet", "cancelado", "no_conto"] as const;
const cubiertas = new Set<string>();
const cubre = (...que: (Fase | (typeof FALLAS)[number])[]) => que.forEach((q) => cubiertas.add(q));

type Vida = { firmada?: string; vista?: boolean; cancelada?: boolean; hex?: string; red?: string };
const xaman = { creadas: [] as Vida[], pausa: null as Promise<void> | null };
const servidor = { sesion: null as string | null, edad: null as string | null, reta: null as Promise<void> | null, abre: null as Promise<void> | null };
const miembro = () => servidor.sesion && { address: servidor.sesion, role: "fan", age: servidor.edad };
const p = ponerPagina(async (url, init) => {
  if (url.pathname === "/api/forum/me") return { member: miembro(), account: { single_signature: true, pay_permit: true } };
  if (url.pathname === "/api/forum/sign-in/receipt/challenge") await servidor.reta;
  if (url.pathname === "/api/forum/sign-in/receipt/challenge") return { nonce: "reto", expires_at: new Date(Date.now() + 600_000).toISOString() };
  if (url.pathname === "/api/forum/sign-in/receipt") {
    await servidor.abre;
    servidor.sesion = ANA;
    return { member: miembro() };
  }
  if (url.pathname === "/api/forum/account/age") { servidor.edad = "adult"; return { member: miembro() }; }
  if (url.pathname === "/api/forum/sign-out") { servidor.sesion = null; return { ok: true }; }
  if (url.pathname === "/userinfo") return { sub: ANA, account: ANA };
  if (url.host !== "xumm.app") return null;
  if (url.pathname.endsWith("/ping")) return { client_id: "app", usertoken_uuidv4: "u", sub: ANA };
  if (init.method === "POST") {
    await xaman.pausa;
    xaman.creadas.push({});
    const uuid = `s${xaman.creadas.length}`;
    return { uuid, next: { always: `https://xumm.app/sign/${uuid}` }, refs: { qr_png: "https://xumm.app/qr.png" }, pushed: true };
  }
  const uuid = url.pathname.split("/").at(-1)!;
  const s = xaman.creadas[Number(uuid.slice(1)) - 1];
  if (init.method === "DELETE") {
    s.cancelada = !s.firmada;
    return { result: { cancelled: s.cancelada, reason: "OK" }, meta: { uuid } };
  }
  return {
    meta: { uuid, signed: Boolean(s.firmada), resolved: Boolean(s.firmada), cancelled: Boolean(s.cancelada), expired: false, app_opened: Boolean(s.vista) },
    response: { txid: s.firmada ?? null, hex: s.hex ?? null, dispatched_result: s.red ?? null, dispatched_to: s.red ? "wss://prueba.example/?clave=secreta" : null },
  };
});
Object.assign(globalThis, { jest: {}, MockedWebSocket: class { close() {} send() {} } });
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, { IntersectionObserver: Observador, ResizeObserver: Observador });
p.window.Element.prototype.scrollIntoView = () => {};
p.window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
let enLinea = true;
Object.defineProperty(p.window.navigator, "onLine", { get: () => enLinea });
const vibro: string[] = [];
Object.defineProperty(p.window.navigator, "vibrate", { value: (patron: number[]) => vibro.push(patron.join(" ")) });
let copiado = "";
Object.defineProperty(p.window.navigator, "clipboard", { value: { writeText: async (t: string) => { copiado = t; } } });

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { TOPES } = await import("./solicitud.ts");
const { WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: VoteSheet } = await import("../../components/VoteSheet.tsx");
const { default: BarraRapida } = await import("../../components/BarraRapida.tsx");
const { AccountChip } = await import("../../components/Cuenta.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { EN } = await import("../i18n/en.ts");
const { emptyStatus } = await import("../vote.ts");
const { act, createElement: h, useState } = React;
Object.assign(TOPES, { cada: 60_000, red: 20 });
Object.assign(RITMO, { pronto: 15, minuto: 60_000, luego: 15 });
Object.assign(QUIETUD, { ms: 60, veces: 3 });

const fila = (candidate: string, position: number) => ({ candidate, name: candidate, votes: 3, position, rank: position }) as never;
const cuenta = (candidate: string, accepted = true): VoteVerdict =>
  ({ accepted, reason: accepted ? null : "underpaid", kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0, candidate, candidate_votes: 4, rank: 1 }) as VoteVerdict;
let lector: () => Respuesta = () => ({ veredicto: null });
let revisado = true;
let w!: ReturnType<typeof useWallet>;
let elegir!: (candidate: string | null) => void;
let repintar!: (n: number) => void;
function Pagina() {
  const [quien, setQuien] = useState<string | null>(null);
  [, repintar] = useState(0);
  w = useWallet();
  elegir = setQuien;
  const rows = [fila("mango", 1), fila("avocado", 2)];
  return h(VoteSheet, {
    row: rows.find((r: { candidate: string }) => r.candidate === quien) ?? null, rows, galaxy: "flavors", topic: "best-fruit",
    title: "Best fruit", season: 1, status: emptyStatus(), statusKnown: true, statusReady: revisado, now: 0, projectAccount: "rProyecto", cooldownSeconds: 600,
    // Como VoteArena: pregunta al lector hasta saberlo.
    confirm: (que: ConfirmRequest) => esperarVeredicto(async () => lector(), que),
    resuelto: async () => null,
    onClose: () => setQuien(null),
  });
}
// Las hojas de la cuenta cuelgan del cuerpo de la página, no de la cabecera (docs/PUERTAS.md).
const caja = p.window.document.body;
const raiz = createRoot(p.window.document.getElementById("raiz")!);
await act(async () => {
  const todo = h(WalletProvider, { children: [h(AccountChip, { key: 1 }), h(Pagina, { key: 3 }), h(BarraRapida, { key: 2 })] });
  raiz.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
    h(ProveedorDeTextos, { idioma: "en", t: EN, children: todo })));
  await respiro(100);
});
after(() => act(async () => { raiz.unmount(); }));

const hoja = () => caja.querySelector<HTMLDialogElement>("dialog[aria-labelledby=voto-titulo]")!;
/** La mitad del voto de la barra, mientras sigue un voto firmado con la hoja cerrada. */
const barra = () => caja.querySelector<HTMLButtonElement>(".barra-voto:is([data-ev=camino], [data-ev=contado], [data-ev=problema])");
/** Lo que la barra dice en voz alta. */
const dice = () => caja.querySelector(".barra > [role=status]")!.textContent!;
/** La hoja que abre la barra, con el recorrido completo. */
const recorrido = () => [...caja.querySelectorAll<HTMLDialogElement>("dialog.sheet")].find((d) => d.querySelector("h2")?.textContent === "Your vote")!;
const abrirRecorrido = () => act(async () => { barra()!.click(); await respiro(150); });
const dichos = (de: Element) => [...de.querySelectorAll(".recorrido")].map((r) => r.getAttribute("data-estado") as Estado);
/** Los estados que dice, tras comprobar que el dibujo es uno solo y es el mismo. */
const estadoDe = (de: Element) => {
  const que = dichos(de);
  assert.deepEqual([...de.querySelectorAll(".escena-voto")].map((e) => e.getAttribute("data-e")), que.length ? [String(ESTADOS[que.at(-1)!].n)] : []);
  return que;
};
const estado = () => estadoDe(hoja());
const boton = (de: Element, nombre: string | RegExp) => [...de.querySelectorAll("button")]
  .find((b) => (typeof nombre === "string" ? b.textContent === nombre : nombre.test(b.textContent ?? "")));
const tocar = (de: Element, nombre: string | RegExp, ms = 150) => act(async () => {
  const b = boton(de, nombre);
  assert.ok(b, `no está el botón ${nombre}: ${de.textContent}`);
  b.click();
  await respiro(ms);
});
const abrir = (c: string | null) => act(async () => { elegir(c); await respiro(80); });
const espera = (ms = 120) => act(() => respiro(ms));
const foco = () => act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(120); });
const suelta = () => { let ya!: () => void; const promesa = new Promise<void>((r) => { ya = r; }); return { promesa, ya }; };
/** Un pago firmado cuyo último ledger es `ledger`. */
const hexHasta = (ledger: number) => `1200002200000000240008BA51201B${ledger.toString(16).padStart(8, "0")}614000000000000001`;
/** Elige, pide la firma y firma. Deja la hoja esperando a la cadena. */
const firmar = async (c: string, con: Partial<Vida> = {}) => {
  await abrir(c);
  await tocar(hoja(), /^Give my vote/);
  Object.assign(xaman.creadas.at(-1)!, { firmada: `TX-${xaman.creadas.length}`, hex: hexHasta(500), ...con });
  await foco();
};
const termina = async (r: Respuesta) => { lector = () => r; await espera(150); };

test("1 a 4: elegir, preparar, aprobar en Xaman y abrir la sesión, cada una con su texto", async () => {
  await abrir("mango");
  assert.match(hoja().textContent!, /Not counted yet/);
  cubre("elegir");
  vibro.length = 0; // lo de elegir sin wallet vibra aparte
  const sesion = suelta();
  servidor.abre = sesion.promesa;
  const reto = suelta();
  servidor.reta = reto.promesa;
  await tocar(hoja(), "Connect wallet", 60);
  assert.match(hoja().textContent!, /Connecting with Xaman/);
  assert.deepEqual(estado(), ["conectando"]);
  cubre("preparar");
  await act(async () => { reto.ya(); await respiro(300); });
  assert.match(hoja().textContent!, /Your turn: approve in Xaman\. Nothing is charged\./);
  assert.deepEqual(estado(), ["te_toca"]);
  cubre("aprobar");
  const vuelta = `https://voteranking.example/en?access_token=${jwt(ANA)}&refresh_token=&token_type=bearer&state=reto`;
  await act(async () => {
    p.contestarXaman({ source: "xumm_sign_request_resolved", options: { full_redirect_uri: vuelta } });
    await respiro(150);
  });
  assert.match(hoja().textContent!, /Almost there/);
  assert.deepEqual(estado(), ["conectando"]);
  await act(async () => { sesion.ya(); await respiro(100); });
  assert.equal(w.account, ANA);
  assert.match(hoja().textContent!, /You're connected\. Nothing was charged\./);
  assert.deepEqual(estado(), ["conectado"]);
  assert.deepEqual(vibro, ["12", "20 60 20", "12", "20"], "conectando, te toca, casi listo, conectado");
  cubre("sesion");
});

test("5: la pregunta de la edad dice que la elección sigue guardada", async () => {
  const pregunta = caja.querySelector<HTMLDialogElement>("dialog.age-sheet")!;
  assert.equal(pregunta.open, true);
  assert.match(pregunta.textContent!, /Your pick is saved while you answer/);
  await act(async () => {
    const campo = pregunta.querySelector("input")!;
    Object.getOwnPropertyDescriptor(p.window.HTMLInputElement.prototype, "value")!.set!.call(campo, "30");
    campo.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    await respiro();
    boton(pregunta, "Continue")!.click();
    await respiro(100);
  });
  assert.equal(pregunta.open, false);
  cubre("edad");
  await abrir(null);
});

test("6 a 12: revisar, pedir la firma, firmar, enviar, entrar, contar y celebrar", async () => {
  revisado = false;
  await abrir("mango");
  assert.match(hoja().textContent!, /Checking your vote in this topic/);
  assert.equal(boton(hoja(), /^Give my vote/), undefined);
  revisado = true;
  await act(async () => { repintar(1); });
  cubre("revisar");

  const pedida = suelta();
  xaman.pausa = pedida.promesa;
  await tocar(hoja(), /^Give my vote/, 60);
  assert.deepEqual(estado(), ["cargando"]);
  assert.match(hoja().textContent!, /Preparing your vote in Xaman/);
  await act(async () => { pedida.ya(); await respiro(80); });
  xaman.pausa = null;
  cubre("pedir");

  assert.deepEqual(estado(), ["te_toca"]);
  assert.match(hoja().textContent!, /Your turn: open Xaman/);
  xaman.creadas.at(-1)!.vista = true;
  await foco();
  assert.deepEqual(estado(), ["abierto"]);
  assert.match(hoja().textContent!, /It's open in Xaman/);
  cubre("firmar");

  // La red todavía no contesta: Xaman lo sabe un momento después.
  lector = () => ({ veredicto: null, leido: 10 });
  Object.assign(QUIETUD, { ms: 60_000 });
  Object.assign(xaman.creadas.at(-1)!, { firmada: "TX-OK", hex: hexHasta(500) });
  await foco();
  assert.deepEqual(estado(), ["escribiendo"]);
  assert.match(hoja().textContent!, /Signed! Writing your vote on the ledger/);
  xaman.creadas.at(-1)!.red = "tesSUCCESS";
  await espera();
  assert.deepEqual(estado(), ["escribiendo"], "que la red lo aceptara todavía no es un voto contado");
  assert.equal(barra(), null, "con la hoja abierta la barra no lo repite");
  cubre("enviar", "entrar");

  await termina({ veredicto: cuenta("mango") });
  assert.match(hoja().textContent!, /Vote confirmed!/);
  await abrir(null);
  assert.equal(barra(), null, "ya lo vio en la hoja");
  Object.assign(QUIETUD, { ms: 60 });
  cubre("contar", "celebrar");
});

test("falla: la red pone el pago en la fila, y se dice", async () => {
  let n = 0;
  lector = () => ({ veredicto: null, leido: Math.min(499, ++n) });
  await firmar("mango", { red: "terQUEUED" });
  assert.deepEqual(estado(), ["en_fila"]);
  assert.match(hoja().textContent!, /your vote is in line\. Don't sign again/);
  assert.equal(boton(hoja(), /^Give my vote/), undefined);
  cubre("en_fila");
  // Los detalles que se copian: fases, horas y el pago; nunca la wallet.
  await tocar(hoja(), "Copy details");
  assert.match(copiado, /Payment: TX-\d+/);
  assert.match(copiado, /9 send: network said terQUEUED \(sent to prueba\.example\)/);
  assert.doesNotMatch(copiado, /secreta/, "del servidor, solo el nombre");
  assert.match(copiado, /4 session: open/);
  assert.doesNotMatch(copiado, new RegExp(ANA));

  await termina({ veredicto: null, leido: 500 });
  assert.deepEqual(estado(), ["no_entro"]);
  const alerta = hoja().querySelector("[role=alert]")!;
  assert.match(alerta.textContent!, /didn't make it onto the ledger.*Nothing was charged/, "se dice en el momento");
  assert.ok(boton(hoja(), /^Give my vote/), "se puede votar otra vez");
  cubre("vencio");
  await abrir(null);
});

test("falla: a la wallet no le alcanza el XRP de prueba, y se dice con el enlace a la guía", async () => {
  let n = 0;
  lector = () => ({ veredicto: null, leido: Math.min(499, ++n) });
  await firmar("mango", { red: "tecUNFUNDED_PAYMENT" });
  const enlace = () => [...hoja().querySelectorAll("a")].find((a) => a.getAttribute("href")?.endsWith("/guide/wallet#pasos-titulo"));
  assert.deepEqual(estado(), ["tarda"], "no se da por perdido: eso solo lo sabe el lector");
  assert.match(hoja().textContent!, /doesn't have enough test XRP.*Don't sign again yet/);
  assert.equal(boton(hoja(), /^Give my vote/), undefined);
  assert.equal(enlace()?.textContent, "How to get free test XRP");
  assert.equal(enlace()!.closest("[role=status], [role=alert]"), null, "fuera de lo que se lee solo");

  await termina({ veredicto: null, leido: 500 });
  assert.deepEqual(estado(), ["no_entro"]);
  const alerta = hoja().querySelector("[role=alert]")!.textContent!;
  assert.match(alerta, /didn't make it onto the ledger: this wallet doesn't have enough test XRP/);
  assert.doesNotMatch(alerta, /Nothing was charged/, "la red pudo cobrar su comisión");
  assert.ok(enlace());
  assert.ok(boton(hoja(), /^Give my vote/), "con XRP de prueba se vota otra vez");
  await abrir(null);
});

test("falla: con la hoja cerrada, la barra sigue el voto y dice cómo terminó", async () => {
  let n = 0;
  lector = () => ({ veredicto: null, leido: Math.min(499, ++n) });
  await firmar("avocado");
  await abrir(null);
  assert.match(barra()!.textContent!, /avocado.*Your vote is on its way/);
  assert.match(dice(), /Your vote for avocado.*Writing your vote on the ledger/);
  await abrirRecorrido();
  assert.equal(boton(recorrido(), "Copy details"), undefined);
  assert.deepEqual(estadoDe(recorrido()), ["escribiendo"]);
  vibro.length = 0;
  await termina({ veredicto: cuenta("avocado") });
  assert.match(barra()!.textContent!, /avocado.*Your vote counts!/);
  assert.match(dice(), /Your vote for avocado counts!/);
  assert.deepEqual(estadoDe(recorrido()), ["exito"]);
  assert.deepEqual(vibro, ["30 50 60"], "sin la hoja no hay fiesta: el toque lo da la barra");
  assert.equal(recorrido().querySelector("a")!.getAttribute("href"), "/en/topic/best-fruit");
  await tocar(recorrido(), "Dismiss");
  assert.equal(barra(), null);
  assert.equal(recorrido(), undefined);
  cubre("hoja_cerrada");
});

test("falla: el lector no avanza, y no se le echa la culpa a la red", async () => {
  lector = () => ({ veredicto: null, leido: 77 });
  await firmar("mango");
  await espera(200);
  assert.deepEqual(estado(), ["tarda"]);
  assert.match(hoja().textContent!, /Our vote counter is running behind/);
  let n = 77;
  lector = () => ({ veredicto: null, leido: Math.min(499, ++n) });
  await espera(60);
  assert.deepEqual(estado(), ["escribiendo"], "al avanzar se quita");
  cubre("lector_atrasado");

  enLinea = false;
  await act(async () => { p.window.dispatchEvent(new p.window.Event("offline")); });
  assert.deepEqual(estado(), ["falla"]);
  assert.match(hoja().textContent!, /You're offline/);
  enLinea = true;
  await act(async () => { p.window.dispatchEvent(new p.window.Event("online")); });
  assert.deepEqual(estado(), ["escribiendo"]);
  cubre("sin_internet");
  await termina({ veredicto: cuenta("mango") });
  await abrir(null);
});

test("falla: el pago entra pero no cuenta, y se dice por qué", async () => {
  lector = () => ({ veredicto: cuenta("mango", false) });
  await firmar("mango");
  await espera();
  assert.deepEqual(estado(), ["no_conto"]);
  assert.match(hoja().textContent!, /This wallet had already used its vote in this topic/);
  assert.ok(boton(hoja(), "Copy details"));
  await abrir(null);
  cubre("no_conto");
});

test("falla: cancelar no asusta, y no se envió nada", async () => {
  await abrir("mango");
  await tocar(hoja(), /^Give my vote/);
  await tocar(hoja(), "Cancel this request");
  assert.deepEqual(estado(), ["cancelado"]);
  assert.match(hoja().textContent!, /No vote was sent/);
  assert.equal(hoja().querySelector("[role=alert]")!.textContent, "", "no es una alarma");
  await abrir(null);
  cubre("cancelado");
});

test("falla: un voto anterior en camino no deja dar el nuevo por firmado", async () => {
  let n = 0;
  lector = () => ({ veredicto: null, leido: Math.min(499, ++n) });
  await firmar("mango");
  await abrir(null);
  await abrir("avocado");
  await tocar(hoja(), /^Give my vote/);
  assert.deepEqual(estado(), ["tarda"]);
  assert.match(hoja().textContent!, /This one hasn't been sent/);
  assert.doesNotMatch(hoja().textContent!, /Signed!/);
  await termina({ veredicto: null, leido: 500 });
  assert.deepEqual(estado(), ["no_entro"]);
  await abrir(null);
  assert.match(barra()!.textContent!, /mango.*See what happened to your vote/);
  assert.match(dice(), /Your vote for mango didn't make it/, "el de antes también dice cómo terminó");
  await abrirRecorrido();
  assert.deepEqual(estadoDe(recorrido()), ["no_entro"]);
  assert.ok(boton(recorrido(), "Copy details"));
  await tocar(recorrido(), /Close$/);
  cubre("voto_anterior");
});

test("falla: la sesión se abrió en otra pestaña, y esta entra sola; al salir no queda rastro", async () => {
  await act(async () => { await w.disconnect(); await respiro(50); });
  assert.equal(barra(), null, "al salir la barra lo suelta");
  await abrir("mango");
  await tocar(hoja(), "Connect wallet", 300);
  assert.deepEqual(estado(), ["te_toca"]);
  servidor.sesion = ANA;
  await act(async () => {
    p.otraPestana("XummPkceJwt", JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }));
    p.otraPestana("vr-cuenta-abierta", "1");
    await respiro(150);
  });
  assert.equal(w.account, ANA);
  assert.deepEqual(estado(), ["conectado"]);
  await abrir(null);
  cubre("dos_pestanas");
});

test("no falta ninguna: cada fase y cada falla tiene su prueba", () => {
  const todas = [...FASES.map((f) => f.id), ...FALLAS];
  assert.deepEqual(todas.filter((q) => !cubiertas.has(q)), []);
});
