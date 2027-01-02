// Votar con una wallet que no es Xaman (docs/OTHER_WALLETS.md). La ventana, la hoja del voto, el
// WalletProvider y el conector son los de verdad; la extensión y el servidor los contesta la prueba.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANA, ponerPagina, respiro } from "../pruebas/pagina.ts";
import type { VoteVerdict } from "../vote.ts";
import type { ConfirmRequest } from "../../components/VoteSheet.tsx";

const LEO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
/** Un pago firmado cuyo último ledger es 5100. */
const HEX = "1200002200000000240008BA51201B000013EC614000000000000001";
const PAGO = { TransactionType: "Payment", Account: ANA, Destination: "rProyecto", Amount: "1", Fee: "12", Sequence: 7, LastLedgerSequence: 5100, Memos: [{ Memo: { MemoData: "AB" } }] };

type Llamada = { metodo: string; params: Record<string, unknown> };
const s = {
  otras: { open: ["joey"] } as unknown, sesion: null as string | null, orden: [] as string[], cuerpos: {} as Record<string, unknown[]>,
  falla: {} as Record<string, [number, string][]>, antes: null as object | null,
};
const joey = {
  llamadas: [] as Llamada[], falla: {} as Record<string, { code?: number; message?: string }>, cuentas: [{ address: ANA }] as unknown[], red: "xrpl:1",
  pausa: null as Promise<void> | null, retira: (() => {}) as () => void,
};
const extension = {
  on: () => () => {},
  async request({ method, params }: { method: string; params: Record<string, unknown> }) {
    joey.llamadas.push({ metodo: method, params });
    if (method === "getNetwork") return { chain: joey.red, networkId: Number(joey.red.slice(5)), name: "" };
    if (method === "disconnect") return joey.retira(); // lo que esperaba respuesta se contesta como rechazado
    if (joey.pausa) await Promise.race([joey.pausa, new Promise<never>((_, no) => { joey.retira = () => no({ code: 4001 }); })]);
    if (joey.falla[method]) throw joey.falla[method];
    return method === "connect" ? { accounts: joey.cuentas, chain: joey.red } : { tx_blob: HEX, hash: "x", tx_json: {} };
  },
};
/** La ventana de una wallet web: lo que se abrió, lo que se le dijo y quién la cerró. */
type Hija = { url: string; nombre: string; closed: boolean; recibio: unknown[]; close(): void; postMessage(que: unknown, para: string): void };
const web = { hijas: [] as Hija[], deja: true };
const dice = (hija: Hija, data: object, { origen = new URL(hija.url).origin, de = hija as unknown } = {}, ms = 60) => act(async () => {
  p.window.dispatchEvent(Object.defineProperties(new p.window.Event("message"), { data: { value: data }, origin: { value: origen }, source: { value: de } }));
  await respiro(ms);
});
const miembro = () => s.sesion && { address: s.sesion, role: "fan", age: "adult" };
const p = ponerPagina(async (url, init) => {
  const ruta = url.pathname.replace("/api/forum/", "");
  const body = init.body ? JSON.parse(String(init.body)) : {};
  s.orden.push(ruta);
  (s.cuerpos[ruta] ??= []).push(body);
  const mal = s.falla[ruta]?.shift();
  if (mal) {
    if (mal[0] === 0) throw new TypeError("sin red");
    return Response.json({ error: mal[1], detail: "" }, { status: mal[0] });
  }
  switch (ruta) {
    case "me": return { member: miembro(), account: { single_signature: true, pay_permit: true, server_requests: true, vote_sign_in: true }, ...(s.otras ? { other_wallets: s.otras } : {}) };
    case "sign-in/challenge": return { nonce: "n1", memo: { Memo: { MemoType: "AA", MemoData: "BB" } } };
    case "sign-in": s.sesion = ANA; return { member: miembro() };
    case "sign-in/wallet": return { uuid: "s1", link: "https://xumm.app/sign/s1", qr: "https://xumm.app/qr.png", pushed: false, nonce: "nx" };
    case "sign-in/wallet/check": return { meta: { signed: false }, response: {} };
    case "sign-in/wallet/cancel": return { result: { cancelled: true } };
    case "sign-out": s.sesion = null; return { ok: true };
    case "signed-votes": return s.antes ?? { tx: PAGO, seal: "sello", network: "TESTNET", vote_qr: "bits" };
    case "signed-votes/send": return { txid: "TX1", hex: HEX, dispatched_result: "tesSUCCESS" };
  }
  return null;
});
Object.assign(globalThis, { WebSocket: class { close() {} } });
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, { IntersectionObserver: Observador, ResizeObserver: Observador });
p.window.Element.prototype.scrollIntoView = () => {};
p.window.open = ((url: string, nombre: string) => {
  if (!web.deja) return null;
  const hija: Hija = { url, nombre, closed: false, recibio: [], close() { this.closed = true; }, postMessage(que, para) { assert.equal(para, new URL(url).origin); this.recibio.push(que); } };
  web.hijas.push(hija);
  return hija;
}) as never;
const aparato = { computadora: true };
p.window.matchMedia = ((que: string) => ({ matches: /min-width: 720px/.test(que) && aparato.computadora, addEventListener() {}, removeEventListener() {} })) as never;

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: VoteSheet } = await import("../../components/VoteSheet.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { EN } = await import("../i18n/en.ts");
const { WALLETS_EN } = await import("../i18n/wallets/en.ts");
const { emptyStatus } = await import("../vote.ts");
const { conOtras, lasQueSeOfrecen, CLAVE_DE_OTRA_WALLET } = await import("./cualWallet.ts");
const { TOPES } = await import("./otras/conector.ts");
const { RITMO } = await import("./otras/ventanaWeb.ts");
const { familiaDe } = await import("../lenguaje.ts");
const { act, createElement: h, useState } = React;
Object.assign(TOPES, { reintento: 5, reintentos: 3 });
RITMO.mirar = 20;

const fila = (candidate: string, position: number) => ({ candidate, name: candidate, votes: 3, position, rank: position }) as never;
const conto = { accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0, candidate: "mango", candidate_votes: 4, rank: 1 } as unknown as VoteVerdict;
let w!: ReturnType<typeof useWallet>;
let elegir!: (candidate: string | null) => void;
let confirmado: ConfirmRequest[] = [];
function Pagina() {
  const [quien, setQuien] = useState<string | null>(null);
  w = useWallet();
  elegir = setQuien;
  const rows = [fila("mango", 1), fila("avocado", 2)];
  return h(VoteSheet, {
    row: rows.find((r: { candidate: string }) => r.candidate === quien) ?? null, rows, galaxy: "flavors", topic: "best-fruit",
    title: "Best fruit", season: 1, status: emptyStatus(), statusKnown: true, statusReady: true, now: 0, projectAccount: "rProyecto", cooldownSeconds: 600,
    confirm: async (que: ConfirmRequest) => { confirmado.push(que); return conto; },
    resuelto: async () => null, onClose: () => setQuien(null),
  });
}
let raiz: ReturnType<typeof createRoot> | null = null;
const cuerpo = p.window.document.body;
const cerrarSitio = async () => { if (raiz) await act(async () => { raiz!.unmount(); raiz = null; }); };
const abrirSitio = async () => {
  await cerrarSitio();
  const caja = p.window.document.getElementById("raiz")!;
  await act(async () => {
    raiz = createRoot(caja);
    raiz.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
      h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: h(Pagina) }) })));
    await respiro(80);
  });
};
after(cerrarSitio);
beforeEach(async () => {
  await cerrarSitio();
  Object.assign(s, { otras: { open: ["joey"], trial: false }, sesion: null, orden: [], cuerpos: {}, falla: {}, antes: null });
  Object.assign(joey, { llamadas: [], falla: {}, cuentas: [{ address: ANA }], red: "xrpl:1", pausa: null });
  Object.assign(web, { hijas: [], deja: true });
  aparato.computadora = true;
  confirmado = [];
  p.window.localStorage.clear();
  (globalThis as { joey?: unknown }).joey = extension;
  w?.connector.usar?.(null);
});

const ventana = () => cuerpo.querySelector<HTMLDialogElement>("dialog.wallets-sheet");
const hoja = () => cuerpo.querySelector<HTMLDialogElement>("dialog[aria-labelledby=voto-titulo]")!;
const espera = (ms = 60) => act(() => respiro(ms));
const tocar = async (de: Element, nombre: string | RegExp, ms = 80) => {
  const b = [...de.querySelectorAll("button")].find((x) => (typeof nombre === "string" ? x.textContent === nombre : nombre.test(x.textContent ?? "")));
  assert.ok(b, `no está el botón ${nombre}: ${de.textContent}`);
  await act(async () => { b.click(); await respiro(ms); });
};
const conectar = () => act(async () => { void w.connect(); await respiro(80); });
/** Lo que la persona ve en su wallet: preguntarle en qué red está no abre nada. */
const pedidas = () => joey.llamadas.filter((l) => l.metodo !== "getNetwork");
const metodos = () => pedidas().map((l) => l.metodo);
const entrar = async () => { await abrirSitio(); await conectar(); await tocar(ventana()!, /^Joey/, 150); assert.equal(w.account, ANA); };
const abrirHoja = (c: string | null) => act(async () => { elegir(c); await respiro(80); });

// ================= Apagado =================

test("apagado, conectar va directo a Xaman y nada nombra ni descarga otra wallet", async () => {
  s.otras = undefined;
  await abrirSitio();
  assert.equal(w.hayOtras, false);
  await abrirHoja("mango");
  assert.doesNotMatch(cuerpo.textContent!, /Joey|another wallet/i);
  await conectar();
  assert.equal(ventana(), null);
  assert.ok(s.orden.includes("sign-in/wallet"));
  assert.deepEqual(joey.llamadas, []);
  await act(async () => { w.cancelConnect(); await respiro(20); });
});

test("en prueba, solo la ve quien abrió la puerta", () => {
  const prueba = { open: ["joey"], trial: true };
  assert.deepEqual(lasQueSeOfrecen(prueba, ""), ["joey"]); // las abiertas, a cualquiera
  assert.deepEqual(lasQueSeOfrecen({ open: [], trial: true }, "?wallets=no"), []);
  assert.equal(lasQueSeOfrecen(prueba, "?a=1&wallets=try"), "todas");
  assert.equal(lasQueSeOfrecen({ open: [], trial: true }, ""), "todas"); // este navegador ya la abrió
  assert.deepEqual(lasQueSeOfrecen({ open: [], trial: true }, "?wallets=no"), []); // y así se cierra
  assert.deepEqual(lasQueSeOfrecen({ open: [], trial: true }, ""), []);
  // Apagado manda, y un servidor anterior no dice cuáles.
  for (const dicho of [undefined, false, true, "trial", null, {}, { open: "joey" }, { open: [], trial: false }]) assert.deepEqual(lasQueSeOfrecen(dicho, "?wallets=try"), []);
});

test("lo que viaja con el sitio no trae la ventana, las otras wallets ni sus textos", () => {
  const leer = (ruta: string) => readFileSync(new URL(`../../${ruta}`, import.meta.url), "utf8");
  for (const ruta of ["components/WalletProvider.tsx", "components/VoteSheet.tsx", "components/PrimeraVez.tsx", "lib/wallets/index.ts", "lib/wallets/cualWallet.ts"]) {
    const codigo = leer(ruta);
    assert.doesNotMatch(codigo, /joey|wallet\.xyra|ghostsig\.dev/i, ruta);
    for (const linea of codigo.split("\n").filter((l) => /^import (?!type)/.test(l))) {
      assert.doesNotMatch(linea, /otras|VentanaDeWallets|OtraWallet"|i18n\/wallets/, `${ruta}: ${linea}`);
    }
  }
});

// ================= La ventana =================

test("en la computadora se elige; Xaman sigue como siempre", async () => {
  await abrirSitio();
  await conectar();
  assert.match(ventana()!.textContent!, /On your computer.*Joey.*Installed.*On your phone.*Xaman/s);
  assert.ok(!s.orden.includes("sign-in/wallet"));
  await tocar(ventana()!, /^Xaman/);
  assert.equal(ventana(), null);
  assert.ok(s.orden.includes("sign-in/wallet"));
  assert.equal(w.otra, null);
  await act(async () => { w.cancelConnect(); await respiro(20); });
});

test("en el celular se va directo a Xaman, y la ventana dice dónde funciona la otra", async () => {
  aparato.computadora = false;
  delete (globalThis as { joey?: unknown }).joey;
  await abrirSitio();
  await conectar();
  assert.equal(ventana(), null);
  await act(async () => { w.cancelConnect(); await respiro(20); });
  await abrirHoja("mango");
  await tocar(hoja(), "Use another wallet");
  assert.match(ventana()!.textContent!, /On your phone.*Xaman.*From a computer you can also use Joey\./s);
  assert.equal([...ventana()!.querySelectorAll("button.wallets-una")].length, 1);
  await tocar(ventana()!, /Close/);
  assert.equal(ventana(), null);
});

test("sin instalarla, la ventana lleva a su página oficial, y la nota cuando aparece", async () => {
  delete (globalThis as { joey?: unknown }).joey;
  await abrirSitio();
  await conectar();
  const enlace = ventana()!.querySelector<HTMLAnchorElement>("a[href^='https://']")!;
  assert.equal(enlace.href, "https://joeywallet.xyz/extension");
  assert.equal(enlace.target, "_blank");
  (globalThis as { xrpl?: unknown }).xrpl = { joey: extension }; // también vive aquí
  await act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(20); });
  delete (globalThis as { xrpl?: unknown }).xrpl;
  assert.match(ventana()!.textContent!, /Installed/);
  await tocar(ventana()!, /Close/);
  assert.equal(ventana(), null);
  assert.equal(w.account, null);
});

// ================= Conectar =================

test("conecta con dos aprobaciones: compartir la cuenta y firmar el reto, sin mandarlo", async () => {
  await abrirSitio();
  await conectar();
  let ya!: () => void;
  joey.pausa = new Promise((r) => { ya = r; });
  await tocar(ventana()!, /^Joey/);
  // Dice dónde está la solicitud, y el aviso de Joey antes de que salga.
  assert.match(ventana()!.textContent!, /Continue in Joey.*Step 1 of 2.*warns you “You are not on Mainnet”.*moves no money, and we don't send it to any ledger.*already in Joey.*click its icon/s);
  await act(async () => { ya(); joey.pausa = null; await respiro(150); });
  assert.equal(ventana(), null);
  assert.equal(w.account, ANA);
  assert.equal(w.member?.address, ANA);
  assert.deepEqual([w.otra?.id, w.otra?.label, w.connector.label], ["joey", "Joey", "Joey"]);
  assert.deepEqual(metodos(), ["connect", "signTransaction"]);
  assert.deepEqual(pedidas()[1].params, {
    tx_json: { TransactionType: "AccountSet", Account: ANA, Memos: [{ Memo: { MemoType: "AA", MemoData: "BB" } }] }, account: ANA, chain: "xrpl:1", autofill: true,
  });
  assert.deepEqual(s.cuerpos["sign-in/challenge"], [{ address: ANA, wallet: "joey" }]);
  assert.deepEqual(s.cuerpos["sign-in"], [{ nonce: "n1", signed_blob: HEX }]);
  assert.ok(!s.orden.some((r) => r.startsWith("sign-in/wallet") || r.startsWith("sign-in/receipt")));
});

test("al volver sigue conectada, y al salir vuelve a Xaman", async () => {
  await entrar();
  await abrirSitio();
  assert.equal(w.account, ANA);
  assert.equal(w.otra?.id, "joey");
  assert.equal(p.window.localStorage.getItem("vr-xaman"), null); // Xaman no la recuerda por suya
  await act(async () => { await w.disconnect(); await respiro(30); });
  assert.deepEqual([w.account, w.member, w.otra, w.connector.label], [null, null, null, "Xaman"]);
  assert.equal(p.window.localStorage.getItem(CLAVE_DE_OTRA_WALLET), null);
});

test("si se apagó mientras, la sesión sigue y para votar se conecta otra vez", async () => {
  await entrar();
  s.otras = undefined;
  await abrirSitio();
  assert.deepEqual([w.account, w.member?.address, w.otra, w.state], [null, ANA, null, "vencida"]);
});

test("otra pestaña que entra o sale con ella cambia esta", async () => {
  await abrirSitio();
  s.sesion = ANA;
  await act(async () => { p.otraPestana(CLAVE_DE_OTRA_WALLET, JSON.stringify({ id: "joey", address: ANA })); await respiro(120); });
  assert.deepEqual([w.account, w.otra?.id], [ANA, "joey"]);
  s.sesion = null;
  await act(async () => { p.otraPestana(CLAVE_DE_OTRA_WALLET, null); await respiro(120); });
  assert.deepEqual([w.account, w.otra], [null, null]);
});

for (const [que, prepara, dice, firmas] of [
  ["la rechaza", () => { joey.falla.connect = { code: 4001, message: "User rejected" }; }, EN.wallet.errores.cancelada, 0],
  ["rechaza la segunda", () => { joey.falla.signTransaction = { message: "The user declined" }; }, EN.wallet.errores.cancelada, 1],
  ["está bloqueada", () => { joey.falla.connect = { code: 4300 }; }, "Joey is locked. Open it with your password and try again.", 0],
  ["está en otra red", () => { joey.red = "xrpl:0"; }, "Joey is on another network. Switch it to XRPL Testnet and try again.", 0],
  ["cambió de red a media entrada", () => { joey.falla.signTransaction = { code: 4901 }; }, "Joey is on another network. Switch it to XRPL Testnet and try again.", 1],
  ["no compartió ninguna", () => { joey.cuentas = []; }, "Joey didn't share an account.", 0],
  ["no recibe más solicitudes", () => { joey.falla.connect = { code: -32005 }; }, "Joey isn't taking more requests right now. Click its icon in your browser's toolbar: if one is waiting, answer it there and come back.", 0],
  ["falla sin decir por qué", () => { joey.falla.signTransaction = {}; }, "Joey couldn't sign. Nothing was sent. Try again.", 1],
  ["no tiene XRP de prueba", () => { s.falla["sign-in/challenge"] = [[409, "no_test_xrp"]]; }, WALLETS_EN.errores.no_test_xrp as string, 0],
  ["no está en la lista de la prueba", () => { s.falla["sign-in/challenge"] = [[403, "wallets_off"]]; }, WALLETS_EN.errores.wallets_off as string, 0],
] as [string, () => void, string, number][]) {
  test(`si la persona o la wallet dice que no (${que}), la ventana lo dice y se puede elegir otra vez`, async () => {
    await abrirSitio();
    await conectar();
    prepara();
    await tocar(ventana()!, /^Joey/, 120);
    const aviso = ventana()!.querySelector("[role=alert]")!.textContent!;
    assert.equal(aviso.startsWith(dice), true, aviso);
    // Si el problema es de la cuenta, se enseña cuál llegó, entera: puede no ser la que la persona cree.
    const deLaCuenta = ["no tiene XRP de prueba", "no está en la lista de la prueba"].includes(que);
    assert.equal(aviso.includes("Joey shared this account. If you meant another one"), deLaCuenta, aviso);
    assert.deepEqual([...ventana()!.querySelectorAll("code")].map((c) => c.textContent), deLaCuenta ? [ANA] : []);
    assert.equal(metodos().filter((m) => m === "signTransaction").length, firmas);
    assert.equal(Boolean(ventana()!.querySelector("a[href$='/guide/wallet#pasos-titulo']")), que === "no tiene XRP de prueba");
    assert.deepEqual([w.account, w.member, w.otra], [null, null, null]);
    Object.assign(joey, { falla: {}, red: "xrpl:1", cuentas: [ANA] }); // también puede darla como texto
    await tocar(ventana()!, /^Joey/, 150);
    assert.deepEqual([w.account, ventana()], [ANA, null]);
  });
}

test("cancelar aquí a media entrada no deja pasar la firma que llega después", async () => {
  await abrirSitio();
  await conectar();
  let ya!: () => void;
  joey.pausa = new Promise((r) => { ya = r; });
  await tocar(ventana()!, /^Joey/);
  await tocar(ventana()!, /^Cancel$/);
  assert.match(ventana()!.textContent!, /Connect your wallet/);
  await act(async () => { ya(); await respiro(60); });
  assert.deepEqual([w.account, s.orden.includes("sign-in"), s.sesion], [null, false, null]);
  await tocar(ventana()!, /Close/);
});

for (const paso of ["compartir la cuenta", "firmar para entrar"]) {
  test(`cancelar al ${paso} retira de la wallet lo que quedó sin contestar, y se puede empezar otra vez`, async () => {
    await abrirSitio();
    await conectar();
    const primero = paso === "compartir la cuenta";
    if (primero) joey.pausa = new Promise(() => {});
    else Object.defineProperty(joey, "pausa", { configurable: true, get: () => (metodos().at(-1) === "signTransaction" ? new Promise(() => {}) : null) });
    await tocar(ventana()!, /^Joey/, 150);
    assert.match(ventana()!.textContent!, primero ? /Step 1 of 2/ : /Step 2 of 2.*Check that it shows no payment/s);
    await tocar(ventana()!, /^Cancel$/);
    Object.defineProperty(joey, "pausa", { configurable: true, writable: true, value: null });
    assert.deepEqual(metodos(), primero ? ["connect", "disconnect"] : ["connect", "signTransaction", "disconnect"]);
    await tocar(ventana()!, /^Joey/, 200);
    assert.deepEqual([w.account, ventana()], [ANA, null]);
  });
}

test("si no compartió nada o el servidor falla, no se le quita a la wallet el permiso que ya dio", async () => {
  await abrirSitio();
  await conectar();
  s.falla["sign-in/challenge"] = [[409, "no_test_xrp"]];
  await tocar(ventana()!, /^Joey/, 150);
  joey.falla.signTransaction = { code: 4001 };
  await tocar(ventana()!, /^Joey/, 150);
  assert.ok(!metodos().includes("disconnect"));
  await tocar(ventana()!, /Close/);
});

test("si el navegador cierra la ventana sin preguntar, no se queda esperando", async () => {
  await abrirSitio();
  await conectar();
  joey.pausa = new Promise(() => {});
  await tocar(ventana()!, /^Joey/);
  const cierra = () => act(async () => { ventana()!.close(); await respiro(60); });
  await cierra();
  assert.match(ventana()!.textContent!, /Connect your wallet/); // canceló, y se puede elegir otra vez
  assert.equal(ventana()!.open, true);
  await cierra();
  assert.deepEqual([ventana(), w.busy, w.otra], [null, false, null]);
  joey.pausa = null;
  await entrar();
});

test("al cerrarla, el foco vuelve al botón con que se abrió, aunque estuviera apagado", async () => {
  await abrirSitio();
  await abrirHoja("mango");
  const otra = [...hoja().querySelectorAll("button")].find((b) => b.textContent === "Use another wallet")!;
  otra.focus();
  await tocar(hoja(), "Use another wallet");
  joey.pausa = new Promise(() => {});
  await tocar(ventana()!, /^Joey/);
  assert.equal(otra.disabled, true);
  await act(async () => { ventana()!.close(); await respiro(60); }); // cancela
  await act(async () => { ventana()!.close(); await respiro(60); }); // y cierra
  assert.equal(ventana(), null);
  await espera(80);
  const enfocado = () => `${p.window.document.activeElement!.tagName} ${p.window.document.activeElement!.textContent!.slice(0, 40)}`;
  assert.equal(enfocado(), "BUTTON Use another wallet");
  assert.equal(otra.isConnected, true, "la hoja de atrás cambió mientras tanto");
  // Si entró, ese botón ya no está: el foco se queda en la hoja que sigue abierta.
  joey.pausa = null;
  await tocar(hoja(), "Use another wallet");
  await tocar(ventana()!, /^Joey/, 250);
  assert.equal(w.account, ANA);
  await espera(80);
  assert.equal(enfocado(), "H2 Vote for mango");
  await abrirHoja(null);
});

// ================= Votar =================

test("vota: el servidor arma el pago, la wallet lo firma igual y el servidor lo manda", async () => {
  await entrar();
  joey.llamadas = [];
  await abrirHoja("mango");
  let ya!: () => void;
  joey.pausa = new Promise((r) => { ya = r; });
  await tocar(hoja(), /^Give my vote/);
  assert.match(hoja().textContent!, /Your turn: sign in Joey.*warns you “You are not on Mainnet”.*the payment is 0\.000001 XRP, tick the box.*only send it to the Testnet.*click its icon.*Cancel this vote/s);
  assert.doesNotMatch(hoja().querySelector(".sheet-status")!.textContent! + hoja().querySelector(".escena-voto")!.textContent!, /Xaman/);
  assert.equal(hoja().querySelector(".sheet-firma a, .sheet-firma img"), null); // ni enlace ni código
  await act(async () => { ya(); await respiro(200); });
  assert.deepEqual(s.cuerpos["signed-votes"], [{ wallet: "joey", topic: "best-fruit", candidate: "mango", move: false, amount: 1 }]);
  // El pago va tal cual, y la wallet no le agrega nada.
  assert.deepEqual(joey.llamadas[0], { metodo: "getNetwork", params: undefined }); // antes de pedir nada
  assert.deepEqual(pedidas(), [{ metodo: "signTransaction", params: { tx_json: PAGO, account: ANA, chain: "xrpl:1", autofill: false } }]);
  assert.deepEqual(s.cuerpos["signed-votes/send"], [{ wallet: "joey", seal: "sello", signed_blob: HEX }]);
  assert.deepEqual(confirmado.map((c) => [c.txid, c.limite]), [["TX1", 5100]]);
  assert.match(hoja().textContent!, /Vote confirmed/);
  await abrirHoja(null);
});

test("si no la firma, no se manda nada y puede votar otra vez", async () => {
  await entrar();
  await abrirHoja("mango");
  joey.falla.signTransaction = { code: 4001 };
  await tocar(hoja(), /^Give my vote/, 120);
  assert.ok(!s.orden.includes("signed-votes/send"));
  assert.match(hoja().textContent!, new RegExp(EN.voto.hoja.errores.cancelada.slice(0, 20)));
  joey.falla = {};
  await tocar(hoja(), /^Give my vote/, 200);
  assert.equal(confirmado.length, 1);
  await abrirHoja(null);
});

for (const red of ["xrpl:0", "xrpl:2", "xrpl:21337", ""]) {
  test(`si la wallet está en otra red (${red || "no dice cuál"}), no se le pide la firma del voto`, async () => {
    await entrar();
    joey.llamadas = [];
    joey.red = red;
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 120);
    assert.match(hoja().textContent!, /Joey is on another network\. Switch it to XRPL Testnet and try again\./);
    assert.deepEqual([pedidas(), s.orden.includes("signed-votes")], [[], false]);
    joey.red = "xrpl:1";
    await tocar(hoja(), /^Give my vote/, 200);
    assert.equal(confirmado.length, 1);
    await abrirHoja(null);
  });
}

test("cancelada aquí, lo que firme después no se manda", async () => {
  await entrar();
  await abrirHoja("mango");
  let ya!: () => void;
  joey.pausa = new Promise((r) => { ya = r; });
  await tocar(hoja(), /^Give my vote/);
  await tocar(hoja(), "Cancel this vote");
  await act(async () => { ya(); await respiro(80); });
  assert.ok(!s.orden.includes("signed-votes/send"));
  assert.deepEqual(confirmado, []);
  await abrirHoja(null);
});

for (const [codigo, dice, conGuia] of [
  ["vote_changed", /What Joey signed isn't the vote we asked for/, false],
  ["vote_stale", /made another payment in the meantime/, false],
  ["no_test_xrp", /short on test XRP/, true],
] as [string, RegExp, boolean][]) {
  test(`si el servidor no lo manda (${codigo}), se dice que no pagó nada`, async () => {
    await entrar();
    await abrirHoja("mango");
    s.falla["signed-votes/send"] = [[409, codigo]];
    await tocar(hoja(), /^Give my vote/, 150);
    assert.match(hoja().textContent!, dice);
    assert.equal(Boolean(hoja().querySelector("a[href$='/guide/wallet#pasos-titulo']")), conGuia);
    assert.deepEqual(confirmado, []);
    await abrirHoja(null);
  });
}

test("si la conexión se cae al entregarlo, se vuelve a dar el mismo pago, sin otra firma", async () => {
  await entrar();
  joey.llamadas = [];
  await abrirHoja("mango");
  s.falla["signed-votes/send"] = [[0, ""], [503, "no_server"]];
  await tocar(hoja(), /^Give my vote/, 250);
  assert.equal(s.cuerpos["signed-votes/send"].length, 3);
  assert.equal(new Set(s.cuerpos["signed-votes/send"].map((c) => JSON.stringify(c))).size, 1);
  assert.deepEqual([metodos(), confirmado.length], [["signTransaction"], 1]);
  await abrirHoja(null);
});

test("si no hay forma de entregarlo, dice que no se sabe si salió", async () => {
  await entrar();
  await abrirHoja("avocado");
  s.falla["signed-votes/send"] = Array.from({ length: 9 }, () => [0, ""]);
  await tocar(hoja(), /^Give my vote/, 250);
  assert.match(hoja().textContent!, /couldn't confirm that your vote went out/);
  await abrirHoja(null);
});

test("con un voto suyo en camino no se pide otra firma: se espera a ese", async () => {
  await entrar();
  joey.llamadas = [];
  s.antes = { before: { txid: "TX0", hex: HEX, dispatched_result: "tesSUCCESS", topic: "best-fruit", candidate: "avocado", move: false, amount: 1 } };
  await abrirHoja("mango");
  await tocar(hoja(), /^Give my vote/, 150);
  assert.deepEqual([pedidas(), s.orden.includes("signed-votes/send")], [[], false]);
  assert.deepEqual(confirmado.map((c) => [c.txid, c.limite]), [["TX0", 5100]]);
  await abrirHoja(null);
});

test("quien llega sin wallet puede elegir otra desde la hoja del voto y votar ahí mismo", async () => {
  await abrirSitio();
  await abrirHoja("mango");
  await tocar(hoja(), "Use another wallet");
  await tocar(ventana()!, /^Joey/, 200);
  assert.equal(w.account, ANA);
  await tocar(hoja(), /^Give my vote/, 200);
  assert.equal(confirmado.length, 1);
  await abrirHoja(null);
});

// ================= Las que abren su propia ventana web =================

const firmada = (params: string) => JSON.parse(atob(new URL(params).searchParams.get("tx")!));
/** Lo que contesta cada una, con los mensajes de su propio cliente. */
const WEB = {
  Xyra: {
    id: "xyra", pagina: "https://wallet.xyra.now",
    saluda: async (h: Hija) => {
      const nonce = new URL(h.url).searchParams.get("hs")!;
      assert.match(nonce, /^[0-9a-f]{32}$/);
      await dice(h, { type: "XYRA_WALLET_READY", nonce: "0".repeat(32) });
      assert.deepEqual(h.recibio, [], "contestó a un número que no es el suyo");
      await dice(h, { type: "XYRA_WALLET_READY", nonce });
      assert.deepEqual(h.recibio, [{ type: "XYRA_SITE_HELLO", nonce }]);
      await dice(h, { type: "XYRA_WALLET_READY" }); // su página de antes no lo repetía
      assert.deepEqual(h.recibio.at(-1), { type: "XYRA_SITE_HELLO" });
    },
    comparte: (h: Hija) => dice(h, { type: "CONNECT_RESPONSE", address: ANA, publicKey: "ED00", network: "xrpl-testnet" }, {}, 120),
    firma: (h: Hija) => dice(h, { type: "SIGN_RESPONSE", tx_blob: HEX, hash: "x", submitted: false }, {}, 200),
    rechaza: (h: Hija) => dice(h, { type: h.url.includes("/connect") ? "CONNECT_RESPONSE" : "SIGN_RESPONSE", address: "", tx_blob: "" }, {}, 120),
    pedida: (h: Hija) => firmada(h.url),
    red: (h: Hija) => new URL(h.url).searchParams.get("network") === "xrpl-testnet",
  },
  GHOSTSIG: {
    id: "ghostsig", pagina: "https://ghostsig.dev",
    saluda: async (h: Hija) => { await dice(h, { ghostsig: 1, type: "ready" }); },
    comparte: (h: Hija) => dice(h, { ghostsig: 1, id: (h.recibio.at(-1) as { id: string }).id, type: "result", result: { address: ANA, publicKey: "00".repeat(32) } }, {}, 120),
    firma: (h: Hija) => dice(h, { ghostsig: 1, id: (h.recibio.at(-1) as { id: string }).id, type: "result", result: { address: ANA, blob: HEX, hash: "x", signature: "y" } }, {}, 200),
    rechaza: (h: Hija) => dice(h, { ghostsig: 1, id: (h.recibio.at(-1) as { id: string }).id, type: "error", error: { code: -4, message: "no" } }, {}, 120),
    pedida: (h: Hija) => JSON.parse((h.recibio.at(-1) as { params: { payload: string } }).params.payload),
    red: (h: Hija) => { const q = h.recibio.at(-1) as { chain: string; network: string; params: { submit?: boolean } }; return q.chain === "xrpl" && q.network === "testnet" && !q.params.submit; },
  },
};
const RETO = { TransactionType: "AccountSet", Account: ANA, Memos: [{ Memo: { MemoType: "AA", MemoData: "BB" } }] };
const ultima = () => web.hijas.at(-1)!;

for (const [nombre, como] of Object.entries(WEB)) {
  const elegirla = new RegExp(`^${nombre}`);
  const entrarPorSuVentana = async () => {
    s.otras = { open: [como.id], trial: false };
    await abrirSitio();
    await conectar();
    await tocar(ventana()!, elegirla);
    await como.saluda(ultima());
    await como.comparte(ultima());
    if (w.account) return;
    const boton = [...ventana()!.querySelectorAll("button")].find((b) => b.textContent === `Open ${nombre}`);
    if (boton) { await act(async () => { boton.click(); await respiro(40); }); await como.saluda(ultima()); }
    await como.firma(ultima());
    assert.equal(w.account, ANA);
  };

  test(`${nombre}: conecta sin instalar nada, en la computadora y en el celular`, async () => {
    for (const computadora of [true, false]) {
      p.window.localStorage.clear();
      Object.assign(web, { hijas: [] });
      Object.assign(s, { sesion: null, otras: { open: [como.id], trial: false }, cuerpos: {}, orden: [] });
      w?.connector.usar?.(null);
      aparato.computadora = computadora;
      await abrirSitio();
      await conectar();
      assert.match(ventana()!.textContent!, new RegExp(`Nothing to install.*${nombre}.*own window`, "s"));
      assert.doesNotMatch(ventana()!.textContent!, /On your computer|From a computer|Joey/);
      await tocar(ventana()!, elegirla);
      assert.equal(web.hijas.length, 1);
      assert.equal(new URL(ultima().url).origin, como.pagina);
      assert.match(ventana()!.textContent!, /Step 1 of 2.*Can't see the .* window\?/s);
      await como.saluda(ultima());
      assert.ok(como.red(ultima()), "no pidió la red de prueba");
      await como.comparte(ultima());
      assert.match(ventana()!.textContent!, /Step 2 of 2/);
      if (nombre === "GHOSTSIG") assert.equal(web.hijas.length, 1, "su ventana seguía lista: no hacía falta otra");
      else {
        // Sin un toque el navegador bloquearía la segunda ventana: se espera al botón.
        assert.deepEqual([web.hijas.length, ultima().closed], [1, true]);
        assert.equal(p.window.document.activeElement?.textContent, "Open Xyra");
        await tocar(ventana()!, "Open Xyra");
        assert.equal(web.hijas.length, 2);
        assert.notEqual(web.hijas[0].nombre, web.hijas[1].nombre);
        await como.saluda(ultima());
      }
      assert.deepEqual(como.pedida(ultima()), RETO);
      assert.ok(como.red(ultima()));
      await como.firma(ultima());
      assert.deepEqual([w.account, w.otra?.id, ventana(), ultima().closed], [ANA, como.id, null, true]);
      assert.deepEqual(s.cuerpos["sign-in/challenge"], [{ address: ANA, wallet: como.id }]);
      assert.deepEqual(s.cuerpos["sign-in"], [{ nonce: "n1", signed_blob: HEX }]);
    }
  });

  test(`${nombre}: vota con un toque que abre su ventana, y el pago va tal cual`, async () => {
    await entrarPorSuVentana();
    await abrirSitio(); // al volver otro día sigue conectada, sin abrir nada
    assert.equal(w.account, ANA);
    web.hijas = [];
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/);
    assert.deepEqual([web.hijas.length, s.cuerpos["signed-votes"].length], [0, 1]);
    assert.match(hoja().textContent!, new RegExp(`Your vote is ready.*Open ${nombre} to see your vote`, "s"));
    await tocar(hoja(), `Open ${nombre}`);
    assert.equal(web.hijas.length, 1);
    assert.match(hoja().textContent!, new RegExp(`Your turn: sign in ${nombre}`));
    assert.equal([...hoja().querySelectorAll("button")].some((b) => b.textContent === `Open ${nombre}`), false);
    await como.saluda(ultima());
    assert.deepEqual(como.pedida(ultima()), PAGO);
    assert.ok(como.red(ultima()));
    await como.firma(ultima());
    assert.deepEqual(s.cuerpos["signed-votes/send"], [{ wallet: como.id, seal: "sello", signed_blob: HEX }]);
    assert.equal(ultima().closed, true);
    assert.match(hoja().textContent!, /Vote confirmed/);
    await abrirHoja(null);
  });

  test(`${nombre}: si dice que no, o cierra su ventana, no se manda nada y puede votar otra vez`, async () => {
    await entrarPorSuVentana();
    await abrirHoja("mango");
    for (const no of [(h: Hija) => como.rechaza(h), async (h: Hija) => { h.close(); await espera(80); }]) {
      await tocar(hoja(), /^Give my vote/);
      await tocar(hoja(), `Open ${nombre}`);
      await como.saluda(ultima());
      await no(ultima());
      assert.match(hoja().textContent!, new RegExp(EN.voto.hoja.errores.cancelada.slice(0, 20)));
      assert.equal(ultima().closed, true);
    }
    assert.ok(!s.orden.includes("signed-votes/send"));
    await abrirHoja(null);
  });

  test(`${nombre}: solo cuenta lo que dice su ventana, desde su página`, async () => {
    await entrarPorSuVentana();
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/);
    await tocar(hoja(), `Open ${nombre}`);
    await como.saluda(ultima());
    const id = (ultima().recibio.at(-1) as { id?: string })?.id;
    const falso = nombre === "Xyra" ? { type: "SIGN_RESPONSE", tx_blob: "AB" } : { ghostsig: 1, id, type: "result", result: { address: ANA, blob: "AB" } };
    await dice(ultima(), falso, { origen: "https://otra.example" });
    await dice(ultima(), falso, { de: p.window });
    if (id) await dice(ultima(), { ...falso, id: "otra-solicitud" });
    assert.ok(!s.orden.includes("signed-votes/send"));
    await como.firma(ultima());
    assert.deepEqual(s.cuerpos["signed-votes/send"], [{ wallet: como.id, seal: "sello", signed_blob: HEX }]);
    await abrirHoja(null);
  });

  test(`${nombre}: si el navegador no deja abrir su ventana, se dice qué hacer`, async () => {
    s.otras = { open: [como.id], trial: false };
    await abrirSitio();
    await conectar();
    web.deja = false;
    await tocar(ventana()!, elegirla);
    assert.match(ventana()!.querySelector("[role=alert]")!.textContent!, new RegExp(`didn't let ${nombre} open its window\\. Allow pop-ups`));
    web.deja = true;
    await tocar(ventana()!, elegirla);
    assert.equal(web.hijas.length, 1);
    // Cancelar aquí también cierra la suya.
    await tocar(ventana()!, /^Cancel$/);
    assert.equal(ultima().closed, true);
    await tocar(ventana()!, /Close/);
    assert.deepEqual([ventana(), w.account], [null, null]);
  });
}

/** Lo que contesta el navegador si se le pregunta por la huella, la cara o el PIN del equipo. */
const conDesbloqueo = (contesta: (() => Promise<boolean>) | null) => {
  (globalThis as { PublicKeyCredential?: unknown }).PublicKeyCredential = contesta && { isUserVerifyingPlatformAuthenticatorAvailable: contesta };
};
after(() => conDesbloqueo(null));

test("cada una dice lo que pide antes de tocarla", async () => {
  s.otras = { open: ["xyra", "ghostsig", "joey", "crossmark", "otsu", "metamask"], trial: false };
  await abrirSitio();
  await conectar();
  const dice = (nombre: string) => [...ventana()!.querySelectorAll("button")].find((b) => b.textContent!.startsWith(nombre))!.textContent!;
  assert.match(dice("Xyra"), /own window\. You can create one there/);
  assert.match(dice("GHOSTSIG"), /own window.*fingerprint, face, or PIN/);
  assert.match(dice("Joey"), /Installed.*on the Testnet/);
  // A la que no está se le dice antes de instalarla; la del complemento no tiene esa red que elegir.
  assert.match(ventana()!.textContent!, /With an extension: Crossmark, Otsu, and MetaMask.*Before you connect, choose the Testnet in Crossmark or Otsu\./s);
  await tocar(ventana()!, /Close/);
});

test("GHOSTSIG: en una computadora sin huella, cara ni PIN se avisa antes de tocarla, y no se quita de la lista", async () => {
  const avisa = () => {
    const suyo = [...ventana()!.querySelectorAll("button")].find((b) => b.textContent!.startsWith("GHOSTSIG"))!;
    const id = suyo.getAttribute("aria-describedby");
    return id ? p.window.document.getElementById(id)!.textContent! : null;
  };
  s.otras = { open: ["xyra", "ghostsig"], trial: false };
  for (const [contesta, computadora, si] of [
    [async () => false, true, true],
    [async () => true, true, false],
    [async () => { throw new Error("SecurityError"); }, true, false],
    [null, true, false], // un navegador que no sabe contestar
    [async () => false, false, false], // en iPhone contestan que no aunque lo haya
  ] as const) {
    conDesbloqueo(contesta);
    aparato.computadora = computadora;
    await abrirSitio();
    await conectar();
    await espera();
    if (si) assert.match(avisa()!, /doesn't seem to have.*GHOSTSIG may ask you for a USB key.*Set up a PIN.*on your phone/);
    else assert.equal(avisa(), null);
    await tocar(ventana()!, /Close/);
  }
  // Activó un PIN en otra ventana y volvió.
  conDesbloqueo(async () => false);
  aparato.computadora = true;
  await abrirSitio();
  await conectar();
  await espera();
  assert.ok(avisa());
  conDesbloqueo(async () => true);
  await act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(40); });
  assert.equal(avisa(), null);
  await tocar(ventana()!, /Close/);
});

test("a quien no se le ofrece GHOSTSIG no se le pregunta nada al navegador", async () => {
  let veces = 0;
  conDesbloqueo(async () => { veces += 1; return false; });
  s.otras = { open: ["xyra", "joey"], trial: false };
  await abrirSitio();
  await conectar();
  await espera();
  assert.equal(veces, 0);
  await tocar(ventana()!, /Close/);
});

test("GHOSTSIG: mientras conecta se dice qué va a pedir el aparato y quién lo ve", async () => {
  s.otras = { open: ["xyra", "ghostsig"], trial: false };
  await abrirSitio();
  await conectar();
  await tocar(ventana()!, /^GHOSTSIG/);
  assert.match(ventana()!.textContent!, /Step 1 of 2.*fingerprint, face, or PIN you unlock it with.*neither GHOSTSIG nor we see it.*USB key.*cancel there: you can set up a PIN/s);
  await tocar(ventana()!, /Cancel/);
  await tocar(ventana()!, /^Xyra/);
  assert.match(ventana()!.textContent!, /Step 1 of 2/);
  assert.doesNotMatch(ventana()!.textContent!, /fingerprint/);
  await tocar(ventana()!, /Cancel/);
});

test("crear la wallet ahí mismo puede tardar: el tope corto corre desde que comparte la cuenta", async () => {
  const { conectar: antes } = TOPES;
  TOPES.conectar = 90;
  try {
    s.otras = { open: ["xyra"], trial: false };
    await abrirSitio();
    await conectar();
    await tocar(ventana()!, /^Xyra/);
    await WEB.Xyra.saluda(ultima());
    await act(async () => { await espera(200); });
    assert.match(ventana()!.textContent!, /Step 1 of 2/);
    await dice(ultima(), { type: "CONNECT_RESPONSE", address: ANA, publicKey: "ED00", network: "xrpl-testnet" }, {}, 40);
    assert.match(ventana()!.textContent!, /Step 2 of 2/);
    await act(async () => { await espera(200); });
    assert.match(ventana()!.querySelector("[role=alert]")!.textContent!, /Xyra didn't answer in time/);
    await tocar(ventana()!, /Close/);
  } finally {
    TOPES.conectar = antes;
  }
});

// ================= Las demás extensiones =================

/** Una extensión de mentira: lo que se le pidió, en qué red está y lo que va a contestar mal. */
const ext = { pedidas: [] as { que: string; con?: unknown }[], red: "testnet", no: "", error: "", pausa: null as Promise<void> | null };
/** Cómo dice su red Crossmark: la que se ponga aquí, y si `callada`, solo al entrar. */
const deCrossmark = { red: undefined as Record<string, string> | undefined, callada: false };
const anota = (que: string, con?: unknown) => { ext.pedidas.push({ que, ...(con === undefined ? {} : { con }) }); };
const EXTENSIONES: Record<string, { id: string; poner(): () => void; firmadas(): unknown[]; codigoDeNo: string }> = {
  Otsu: {
    id: "otsu", codigoDeNo: "SIGNING_REJECTED",
    poner() {
      const contesta = async <T,>(que: string, con: unknown, bien: T) => { anota(que, con); if (ext.no && que === "signTransaction") throw new Error(ext.no); return bien; };
      (globalThis as { xrpl?: unknown }).xrpl = {
        isOtsu: true, connect: (c: unknown) => contesta("connect", c, { address: ANA }), getNetwork: () => contesta("getNetwork", undefined, { network: ext.red }),
        signTransaction: (tx: unknown) => contesta("signTransaction", tx, { tx_blob: HEX, hash: "x" }),
      };
      return () => { delete (globalThis as { xrpl?: unknown }).xrpl; };
    },
    firmadas: () => ext.pedidas.filter((x) => x.que === "signTransaction").map((x) => x.con),
  },
  Crossmark: {
    id: "crossmark", codigoDeNo: "rechazada",
    poner() {
      (globalThis as { xrpl?: unknown }).xrpl = { isCrossmark: true };
      const antes = p.window.postMessage;
      p.window.postMessage = ((que: { app: string; type: string; id: string; command: string; data?: { tx: { TransactionType: string } } }, para: string) => {
        assert.deepEqual([que.app, que.type, para], ["crossmark", "request", p.window.location.origin]);
        const entra = que.data?.tx.TransactionType === "SignIn";
        anota(entra ? "signin" : que.command, que.data?.tx);
        const red = deCrossmark.red ?? { type: ext.red, label: "XRPL", protocol: "XRPL", wss: "wss://x" };
        const data = que.command === "network" ? (deCrossmark.callada ? { errorMessage: "No active session", meta: { isError: true } } : { network: red })
          : ext.error ? { errorMessage: ext.error, meta: { isError: true, isRejected: false, isSigned: false } } : ext.no && !entra ? { meta: { isRejected: true } } : { address: ANA, publicKey: "ED00", txBlob: HEX, ...(entra && { network: red }), meta: { isRejected: false } };
        const manda = (response: object, origin = p.window.location.origin) => p.window.dispatchEvent(Object.defineProperties(new p.window.Event("message"),
          { data: { value: { response } }, origin: { value: origin }, source: { value: p.window } }));
        setTimeout(() => {
          manda({ type: "response", id: "de-otra", data: { txBlob: "AB", address: LEO } });
          manda({ type: "response", id: que.id, data: { txBlob: "AB", address: LEO } }, "https://otra.example");
          manda({ type: "response", id: que.id, data });
        }, 0);
      }) as never;
      return () => { delete (globalThis as { xrpl?: unknown }).xrpl; p.window.postMessage = antes; };
    },
    firmadas: () => ext.pedidas.filter((x) => x.que === "sign").map((x) => x.con),
  },
  MetaMask: {
    id: "metamask", codigoDeNo: "User rejected the request.",
    poner() {
      const provider = {
        async request({ method, params }: { method: string; params: { request?: { method: string; params?: { chainId?: number } } } }) {
          const que = params?.request?.method ?? method;
          anota(que, params?.request ? params.request.params : params);
          switch (que) {
            case "wallet_requestSnaps": await ext.pausa; return {};
            case "xrpl_getActiveNetwork": return { chainId: ext.red === "testnet" ? 1 : 0, name: "" };
            case "xrpl_changeNetwork": if (ext.no) throw { code: 4001, message: ext.no }; ext.red = "testnet"; return {};
            case "xrpl_getAccount": return { account: ANA, publicKey: "02" };
            case "xrpl_sign": if (ext.no) throw { code: 4001, message: ext.no }; return { tx_blob: HEX, hash: "x" };
          }
          return {};
        },
      };
      const anuncia = () => {
        for (const rdns of ["com.otra", "io.metamask"]) {
          p.window.dispatchEvent(Object.assign(new p.window.Event("eip6963:announceProvider"), { detail: { info: { rdns }, provider: rdns === "io.metamask" ? provider : { request: async () => assert.fail("esa no es MetaMask") } } }));
        }
      };
      p.window.addEventListener("eip6963:requestProvider", anuncia);
      return () => p.window.removeEventListener("eip6963:requestProvider", anuncia);
    },
    firmadas: () => ext.pedidas.filter((x) => x.que === "xrpl_sign").map((x) => x.con),
  },
};

for (const [nombre, como] of Object.entries(EXTENSIONES)) {
  const con = (titulo: string, prueba: () => Promise<void>) => test(`${nombre}: ${titulo}`, async () => {
    Object.assign(ext, { pedidas: [], red: "testnet", no: "" });
    delete (globalThis as { joey?: unknown }).joey;
    s.otras = { open: [como.id], trial: false };
    const quitar = como.poner();
    try { await prueba(); } finally { quitar(); }
  });
  const entrarConElla = async () => { await abrirSitio(); await conectar(); await tocar(ventana()!, new RegExp(`^${nombre}`), 200); assert.equal(w.account, ANA); };

  con("conecta y vota, y el pago va tal cual", async () => {
    await abrirSitio();
    await conectar();
    assert.match(ventana()!.textContent!, new RegExp(`On your computer.*${nombre} Installed`, "s"));
    await tocar(ventana()!, new RegExp(`^${nombre}`), 200);
    assert.deepEqual([w.account, w.otra?.id, ventana()], [ANA, como.id, null]);
    assert.deepEqual(como.firmadas(), [RETO]);
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 250);
    assert.deepEqual(como.firmadas(), [RETO, PAGO]);
    assert.deepEqual(s.cuerpos["signed-votes/send"], [{ wallet: como.id, seal: "sello", signed_blob: HEX }]);
    assert.match(hoja().textContent!, /Vote confirmed/);
    await abrirHoja(null);
  });

  con("si dice que no, no se manda nada", async () => {
    await entrarConElla();
    ext.no = como.codigoDeNo;
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 200);
    assert.match(hoja().textContent!, new RegExp(EN.voto.hoja.errores.cancelada.slice(0, 20)));
    assert.ok(!s.orden.includes("signed-votes/send"));
    await abrirHoja(null);
  });

  con("en otra red no se le pide la firma del voto", async () => {
    await entrarConElla();
    Object.assign(ext, { red: "mainnet", no: como.codigoDeNo, pedidas: [] });
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 200);
    assert.match(hoja().textContent!, new RegExp(`${nombre} is on another network`));
    assert.deepEqual([como.firmadas(), s.orden.includes("signed-votes")], [[], false]);
    if (nombre === "MetaMask") { // su complemento no tiene dónde cambiarla: la cambia el sitio, si la persona dice que sí
      ext.no = "";
      await tocar(hoja(), /^Give my vote/, 250);
      assert.deepEqual(como.firmadas(), [PAGO]);
    }
    await abrirHoja(null);
  });
}

test("el ícono que entrega la extensión se ve junto a su nombre; si no es una imagen, queda el dibujo", async () => {
  const PNG = "data:image/png;base64,iVBORw0KGgo=";
  let icon: unknown = PNG;
  const provider = { request: async () => ({}) };
  const metamask = () => p.window.dispatchEvent(Object.assign(new p.window.Event("eip6963:announceProvider"), { detail: { info: { rdns: "io.metamask", icon }, provider } }));
  const suJoey = (e: Event) => (e as CustomEvent<{ register(w: object): void }>).detail.register({ name: "Joey", icon });
  p.window.addEventListener("eip6963:requestProvider", metamask);
  p.window.addEventListener("wallet-standard:app-ready", suJoey);
  s.otras = { open: ["joey", "metamask"], trial: false };
  const renglon = (nombre: string) => [...ventana()!.querySelectorAll("button.wallets-una")].find((b) => b.textContent!.startsWith(nombre))!;
  try {
    for (icon of [PNG, "https://ejemplo.com/logo.png", '"><script>alert(1)</script>']) {
      await abrirSitio();
      await conectar();
      for (const nombre of ["Joey", "MetaMask"]) {
        const img = renglon(nombre).querySelector("img");
        assert.equal(img?.getAttribute("src") ?? null, icon === PNG ? PNG : null, `${nombre}: ${icon}`);
        if (img) assert.equal(img.alt, ""); // su nombre ya va escrito al lado
        else assert.ok(renglon(nombre).querySelector("svg.wallets-dibujo"), nombre);
      }
      // Xaman publica el suyo, y va con el sitio.
      assert.match(renglon("Xaman").querySelector("img")!.src, /\/brands\/wallets\/xaman\.png$/);
      await tocar(ventana()!, /Close/);
    }
    // Mientras firma también se ve a cuál ir, fuera de lo que anuncia el lector de pantalla.
    icon = PNG;
    await entrar();
    joey.pausa = new Promise<void>(() => {});
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 150);
    const quien = hoja().querySelector(".quien-firma")!;
    assert.deepEqual([quien.textContent, quien.querySelector("img")!.getAttribute("src"), quien.closest("[aria-live]")], ["Joey", PNG, null]);
    assert.ok(hoja().textContent!.includes(WALLETS_EN.voto.sigueSola("Joey")));
    await tocar(hoja(), WALLETS_EN.voto.cancelar);
    await abrirHoja(null);
  } finally {
    p.window.removeEventListener("eip6963:requestProvider", metamask);
    p.window.removeEventListener("wallet-standard:app-ready", suJoey);
  }
});

test("Crossmark: se dice antes que su ventana puede quedarse en el logo, al entrar y al votar", async () => {
  const quitar = EXTENSIONES.Crossmark.poner();
  delete (globalThis as { joey?: unknown }).joey;
  s.otras = { open: ["crossmark"], trial: false };
  Object.assign(ext, { pedidas: [], red: "testnet", no: "" });
  const bien = p.window.postMessage;
  const dicho = WALLETS_EN.voto.seQueda("Crossmark");
  try {
    await abrirSitio();
    await conectar();
    let suelta!: () => void;
    const pausa = new Promise<void>((listo) => { suelta = listo; });
    // La firma para entrar espera a la persona; lo demás contesta como siempre.
    p.window.postMessage = ((que: { command: string; data?: { tx: { TransactionType: string } } }, para: string) => {
      if (que.data && que.data.tx.TransactionType !== "SignIn") void pausa.then(() => bien.call(p.window, que, para));
      else bien.call(p.window, que, para);
    }) as never;
    await tocar(ventana()!, /^Crossmark/, 200);
    assert.ok(ventana()!.textContent!.includes(dicho), ventana()!.textContent!);
    await act(async () => { suelta(); await respiro(150); });
    assert.equal(w.account, ANA);
    p.window.postMessage = ((que: { command: string }, para: string) => { if (que.command !== "sign") bien.call(p.window, que, para); }) as never;
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 150);
    assert.ok(hoja().textContent!.includes(dicho), hoja().textContent!);
    await tocar(hoja(), WALLETS_EN.voto.cancelar);
    await abrirHoja(null);
  } finally {
    p.window.postMessage = bien;
    quitar();
  }
});

test("Otsu: solo se le pide mirar y firmar, y cada código se dice con su frase", async () => {
  const quitar = EXTENSIONES.Otsu.poner();
  delete (globalThis as { joey?: unknown }).joey;
  s.otras = { open: ["otsu"], trial: false };
  Object.assign(ext, { pedidas: [], red: "testnet", no: "VAULT_LOCKED" });
  await abrirSitio();
  await conectar();
  await tocar(ventana()!, /^Otsu/, 200);
  assert.deepEqual(ext.pedidas[0], { que: "connect", con: { scopes: ["read", "sign"] } });
  assert.match(ventana()!.querySelector("[role=alert]")!.textContent!, /Otsu is locked/);
  await tocar(ventana()!, /Close/);
  quitar();
});

test("Crossmark: si no carga la cuenta, se dice cómo abrirla y se puede empezar otra vez", async () => {
  const quitar = EXTENSIONES.Crossmark.poner();
  delete (globalThis as { joey?: unknown }).joey;
  s.otras = { open: ["crossmark"], trial: false };
  const alerta = () => ventana()!.querySelector("[role=alert]")!.textContent!;
  Object.assign(ext, { pedidas: [], red: "testnet", no: "", error: "No users available. Try opening Crossmark and creating an account." });
  await abrirSitio();
  await conectar();
  await tocar(ventana()!, /^Crossmark/, 200);
  assert.match(alerta(), /Crossmark can't find an account\. Click its icon.*unlock it.*Then try again here\. If it keeps happening, pick another wallet/);
  ext.error = "We could not determine the public key for this card. Please try again.";
  await tocar(ventana()!, /^Crossmark/, 200);
  assert.match(alerta(), /Crossmark couldn't sign\. Nothing was sent/);
  ext.error = "";
  await tocar(ventana()!, /^Crossmark/, 200);
  assert.deepEqual([w.account, ventana()], [ANA, null]);
  quitar();
});

// Los nodos que trae Crossmark (@crossmarkio/typings 0.0.6): «ripple» es el de la Testnet y también el de la Devnet.
const ALTNET = "wss://s.altnet.rippletest.net:51233/";
for (const [que, red, dice] of [
  ["la Testnet, con el nombre de su nodo", { protocol: "XRPL", type: "testnet", label: "ripple", wss: ALTNET }, null],
  ["la Testnet, sin nombre, como en su documentación", { protocol: "xrpl", type: "test", wss: ALTNET }, null],
  ["la Testnet, con el nombre de la red", { protocol: "XRPL", type: "testnet", label: "xrp ledger", wss: "wss://testnet.xrpl-labs.com/" }, null],
  ["la Testnet, en un nodo de la persona", { protocol: "XRPL", type: "testnet", label: "xrp ledger", wss: "wss://mi-nodo.example" }, null],
  ["la Devnet, con el mismo nombre de nodo", { protocol: "XRPL", type: "devnet", label: "ripple", wss: "wss://s.devnet.rippletest.net:51233/" }, "ripple, devnet, s.devnet.rippletest.net"],
  ["la red real", { protocol: "XRPL", type: "mainnet", label: "xrp ledger", wss: "wss://xrplcluster.com/" }, "xrp ledger, mainnet, xrplcluster.com"],
  ["la red real, como en su documentación", { protocol: "xrpl", type: "main", wss: "wss://s1.ripple.com/" }, "main, s1.ripple.com"],
  ["la Testnet de Xahau", { protocol: "XRPL", type: "testnet", label: "xahau", wss: "wss://hooks-testnet-v3.xrpl-labs.com" }, "xahau, testnet, hooks-testnet-v3.xrpl-labs.com"],
  ["la Testnet de Xahau con otro nombre", { protocol: "XRPL", type: "testnet", label: "xrpl", wss: "wss://xahau-test.net" }, "xrpl, testnet, xahau-test.net"],
  ["una red que no dice", {}, ""],
  ["una Testnet que no se sabe de quién es", { protocol: "XRPL", type: "testnet", label: "xrpl-labs", wss: "wss://x.example" }, "xrpl-labs, testnet, x.example"],
] as [string, Record<string, string>, string | null][]) {
  for (const callada of [false, true]) {
    test(`Crossmark en ${que}${callada ? ", dicha solo al entrar" : ""}: ${dice === null ? "conecta" : "no conecta, y se ve cuál es"}`, async () => {
      const quitar = EXTENSIONES.Crossmark.poner();
      delete (globalThis as { joey?: unknown }).joey;
      s.otras = { open: ["crossmark"], trial: false };
      Object.assign(ext, { pedidas: [], red: "testnet", no: "" });
      Object.assign(deCrossmark, { red, callada });
      try {
        await abrirSitio();
        await conectar();
        await tocar(ventana()!, /^Crossmark/, 200);
        if (dice !== null) {
          assert.equal(ventana()!.querySelector("[role=alert]")!.textContent, `Crossmark is on another network. Switch it to XRPL Testnet and try again.${dice && ` (${dice})`}`);
          assert.deepEqual([w.account, EXTENSIONES.Crossmark.firmadas()], [null, []]);
          await tocar(ventana()!, /Close/);
        } else {
          assert.equal(ventana()?.querySelector("[role=alert]")?.textContent ?? null, null);
          assert.equal(w.account, ANA);
        }
      } finally {
        Object.assign(deCrossmark, { red: undefined, callada: false });
        quitar();
      }
    });
  }
}

test("Crossmark: si al votar ya no dice su red, se pide conectarla otra vez; si su pieza la sabe, se usa esa", async () => {
  const quitar = EXTENSIONES.Crossmark.poner();
  delete (globalThis as { joey?: unknown }).joey;
  s.otras = { open: ["crossmark"], trial: false };
  Object.assign(ext, { pedidas: [], red: "testnet", no: "" });
  Object.assign(deCrossmark, { red: { type: "testnet", label: "ripple", wss: ALTNET }, callada: true });
  const suya = (globalThis as unknown as { xrpl: { crossmark?: unknown } }).xrpl;
  try {
    await abrirSitio();
    await conectar();
    await tocar(ventana()!, /^Crossmark/, 200);
    assert.equal(w.account, ANA);
    await abrirHoja("mango");
    await tocar(hoja(), /^Give my vote/, 200);
    assert.match(hoja().textContent!, /Crossmark is no longer connected to this site/);
    suya.crossmark = { session: { network: { type: "mainnet", label: "xrp ledger", wss: "wss://xrplcluster.com/" } } };
    await tocar(hoja(), /^Give my vote/, 200);
    assert.match(hoja().textContent!, /on another network.*\(xrp ledger, mainnet, xrplcluster\.com\)/);
    assert.deepEqual(EXTENSIONES.Crossmark.firmadas(), [RETO]);
    suya.crossmark = { session: { network: { type: "testnet", label: "ripple", wss: ALTNET } } };
    await tocar(hoja(), /^Give my vote/, 250);
    assert.deepEqual(EXTENSIONES.Crossmark.firmadas(), [RETO, PAGO]);
    await abrirHoja(null);
  } finally {
    Object.assign(deCrossmark, { red: undefined, callada: false });
    quitar();
  }
});

test("MetaMask: agrega su complemento con la versión que se revisó", async () => {
  const quitar = EXTENSIONES.MetaMask.poner();
  s.otras = { open: ["metamask"], trial: false };
  Object.assign(ext, { pedidas: [], red: "mainnet", no: "" }); // su complemento empieza en la red real
  await abrirSitio();
  await conectar();
  await tocar(ventana()!, /^MetaMask/, 200);
  assert.deepEqual(ext.pedidas[0], { que: "wallet_requestSnaps", con: { "npm:xrpl-snap": { version: "^1.0.3" } } });
  assert.deepEqual(ext.pedidas.map((x) => x.que).slice(1, 6), ["xrpl_getAccount", "xrpl_getActiveNetwork", "xrpl_changeNetwork", "xrpl_getActiveNetwork", "xrpl_sign"]);
  assert.equal(w.account, ANA);
  quitar();
});

test("MetaMask: antes de tocarla se dice qué va a pedir y cómo se llama; mientras conecta, qué confirmar", async () => {
  const quitar = EXTENSIONES.MetaMask.poner();
  s.otras = { open: ["metamask", "joey"], trial: false };
  Object.assign(ext, { pedidas: [], red: "testnet", no: "" });
  let ya!: () => void;
  ext.pausa = new Promise((listo) => { ya = listo; });
  try {
    await abrirSitio();
    await conectar();
    const suyo = [...ventana()!.querySelectorAll("button")].find((b) => b.textContent!.startsWith("MetaMask"))!;
    assert.match(suyo.textContent!, /install an add-on called “XRP Ledger”/);
    const nota = p.window.document.getElementById(suyo.getAttribute("aria-describedby")!)!;
    assert.match(nota.textContent!, /confirm it twice.*“Proceed with caution”.*keys of your XRPL account\. MetaMask doesn't show that account's address: we give it to you here\./);
    assert.equal(ext.pedidas.length, 0); // avisar no le pregunta nada a la wallet
    await tocar(ventana()!, /^MetaMask/);
    assert.match(ventana()!.textContent!, /Step 1 of 2.*install “XRP Ledger”.*tick the box.*confirm again.*switch to the Testnet/s);
    await tocar(ventana()!, /^Cancel$/);
    await tocar(ventana()!, /^Joey/, 0);
    assert.doesNotMatch(ventana()?.textContent ?? "", /tick the box in the warning/);
  } finally {
    ext.pausa = null;
    ya();
    await espera();
    quitar();
  }
});

test("lo que falla sale junto a la que se tocó, y la lista vuelve a donde iba", async () => {
  s.otras = { open: ["xyra", "joey"], trial: false };
  await abrirSitio();
  await conectar();
  const suBoton = (nombre: string) => [...ventana()!.querySelectorAll("button")].find((b) => b.textContent!.startsWith(nombre))!;
  const avisos = () => [...ventana()!.querySelectorAll("[role=alert]")];
  assert.deepEqual([avisos().length, avisos()[0].textContent, avisos()[0].closest("li")], [1, "", null]);
  ventana()!.scrollTop = 240;
  joey.falla.connect = { code: 4300 };
  // Mientras conecta se ve otra cosa, más corta: el navegador la deja arriba.
  const nativo = p.window.Element.prototype.scrollIntoView;
  const llevados: Element[] = [];
  p.window.Element.prototype.scrollIntoView = function (this: Element) { llevados.push(this); };
  try {
    await act(async () => { suBoton("Joey").click(); ventana()!.scrollTop = 0; await respiro(120); });
    const [aviso] = avisos();
    assert.equal(avisos().length, 1);
    assert.match(aviso.textContent!, /^Joey is locked/);
    assert.equal(aviso.closest("li"), suBoton("Joey").closest("li"));
    assert.deepEqual([ventana()!.scrollTop, p.window.document.activeElement, llevados.at(-1)], [240, suBoton("Joey"), suBoton("Joey").closest("li")]);
    assert.equal(p.window.document.getElementById(suBoton("Joey").getAttribute("aria-describedby")!), aviso);
    // Con otra, el aviso de la primera se va.
    await tocar(ventana()!, /^Xyra/);
    await tocar(ventana()!, /^Cancel$/);
    assert.deepEqual([avisos().length, avisos()[0].textContent, avisos()[0].closest("li")], [1, "", null]);
    assert.equal(p.window.document.activeElement, suBoton("Xyra"));
    assert.equal(suBoton("Joey").hasAttribute("aria-describedby"), false);
  } finally {
    p.window.Element.prototype.scrollIntoView = nativo;
  }
  await tocar(ventana()!, /Close/);
});

test("una MetaMask nueva no tiene XRP de prueba ni dice su dirección: el sitio la enseña entera y la copia", async () => {
  const quitar = EXTENSIONES.MetaMask.poner();
  s.otras = { open: ["metamask", "joey"], trial: false };
  s.falla["sign-in/challenge"] = [[409, "no_test_xrp"]];
  Object.assign(ext, { pedidas: [], red: "mainnet", no: "" });
  const copiado: string[] = [];
  let deja = true;
  Object.defineProperty(p.window.navigator, "clipboard", { configurable: true, value: { writeText: async (que: string) => { if (!deja) throw new Error("no"); copiado.push(que); } } });
  try {
    await abrirSitio();
    await conectar();
    await tocar(ventana()!, /^MetaMask/, 200);
    const aviso = ventana()!.querySelector("[role=alert]")!.textContent!;
    assert.ok(aviso.startsWith(WALLETS_EN.errores.no_test_xrp as string), aviso);
    // Tiene una sola cuenta de XRPL: no se le dice que se cambie a otra.
    assert.match(aviso, /This is your XRPL account in MetaMask\./);
    // Su cuenta ya llegó, así que ya agregó el complemento: no se le explica otra vez cómo.
    assert.doesNotMatch(ventana()!.textContent!, /Proceed with caution/);
    assert.doesNotMatch(aviso, /switch to it/);
    assert.ok(!ext.pedidas.some((x) => x.que === "xrpl_sign"));
    const boton = [...ventana()!.querySelectorAll("button")].find((b) => b.textContent === "Copy address")!;
    assert.equal(boton.closest("[role=alert]"), null);
    await tocar(ventana()!, "Copy address");
    assert.deepEqual([ventana()!.querySelector("code")!.textContent, copiado], [ANA, [ANA]]);
    assert.ok(ventana()!.textContent!.includes("Copied"));
    deja = false;
    await tocar(ventana()!, "Copy address");
    assert.match(ventana()!.textContent!, /Select it and copy it by hand/);
    // La cuenta se va con su frase: no se queda junto a lo que falle después.
    joey.falla.connect = { code: 4300 };
    await tocar(ventana()!, /^Joey/, 120);
    assert.match(ventana()!.querySelector("[role=alert]")!.textContent!, /^Joey is locked/);
    assert.equal(ventana()!.querySelector("code"), null);
    // Con XRP de prueba ya entra.
    s.falla = {};
    await tocar(ventana()!, /^MetaMask/, 200);
    assert.deepEqual([w.account, ventana()], [ANA, null]);
  } finally {
    Reflect.deleteProperty(p.window.navigator, "clipboard");
    quitar();
  }
});

test("Xyra en otra red no conecta", async () => {
  s.otras = { open: ["xyra"], trial: false };
  await abrirSitio();
  await conectar();
  await tocar(ventana()!, /^Xyra/);
  await dice(ultima(), { type: "CONNECT_RESPONSE", address: ANA, publicKey: "ED00", network: "xrpl-mainnet" });
  assert.match(ventana()!.querySelector("[role=alert]")!.textContent!, /Xyra is on another network/);
  await tocar(ventana()!, /Close/);
});

test("en el celular, quien entra con Xaman va directo; quien entraba con otra elige", async () => {
  aparato.computadora = false;
  s.otras = { open: ["xyra", "joey"], trial: false };
  await abrirSitio();
  await conectar();
  assert.match(ventana()!.textContent!, /On your phone.*Xaman.*Nothing to install.*Xyra.*From a computer you can also use Joey\./s);
  await tocar(ventana()!, /^Xaman/);
  assert.ok(s.orden.includes("sign-in/wallet"));
  await act(async () => { w.cancelConnect(); await respiro(20); });
  p.window.localStorage.setItem("vr-ya-conecto", "1"); // entró con Xaman y salió
  await conectar();
  assert.equal(ventana(), null);
  await act(async () => { w.cancelConnect(); await respiro(20); });
  p.window.localStorage.setItem("vr-uso-otra-wallet", "1"); // la última vez fue con otra
  await conectar();
  assert.ok(ventana());
  await tocar(ventana()!, /Close/);
});

test("cada una se enciende sola: la ventana solo enseña las abiertas, y en la prueba todas", async () => {
  s.otras = { open: ["ghostsig"], trial: true };
  await abrirSitio();
  await conectar();
  assert.match(ventana()!.textContent!, /GHOSTSIG/);
  assert.doesNotMatch(ventana()!.textContent!, /Xyra|Joey/);
  await tocar(ventana()!, /Close/);
  p.window.localStorage.setItem("vr-prueba-wallets", "1");
  await abrirSitio();
  await conectar();
  assert.match(ventana()!.textContent!, /Xyra.*GHOSTSIG.*Joey/s);
  await tocar(ventana()!, /Close/);
});

test("si se apagó la que usaba, las otras siguen y para votar se conecta de nuevo", async () => {
  await entrar();
  s.otras = { open: ["xyra"], trial: false };
  await abrirSitio();
  assert.deepEqual([w.account, w.member?.address, w.otra, w.hayOtras], [null, ANA, null, true]);
});

// ================= Las piezas =================

test("la wallet del sitio es siempre el mismo objeto, y lo de Xaman se le dice a Xaman", async () => {
  const dichos: string[] = [];
  const una = (id: string) => ({
    id, label: id, practice: false, viaServidor: (si: boolean) => { dichos.push(`${id} ${si}`); },
    connect: async () => LEO, disconnect: async () => { dichos.push(`${id} sale`); }, forget: () => { dichos.push(`${id} olvida`); }, signVote: async () => ({ signed: false }),
  });
  const base = una("xaman");
  const sitio = conOtras(base);
  let avisos = 0;
  const dejar = sitio.alCambiar(() => { avisos += 1; });
  assert.deepEqual([sitio.id, sitio.otra()], ["xaman", null]);
  await sitio.disconnect();
  const otra = una("otra");
  sitio.usar(otra);
  sitio.usar(otra);
  sitio.viaServidor!(true);
  assert.deepEqual([sitio.id, sitio.otra(), avisos], ["otra", otra, 1]);
  assert.equal("signInVoting" in sitio, false);
  await sitio.disconnect();
  sitio.usar(otra);
  sitio.forget!();
  dejar();
  sitio.usar(otra);
  assert.deepEqual([avisos, dichos], [4, ["xaman sale", "xaman true", "otra sale", "otra olvida"]]);
});

test("lo que falla con otra wallet suena como lo que es", async () => {
  const { ProblemaDeOtraWallet } = await import("./otras/conector.ts");
  const familia = (c: ConstructorParameters<typeof ProblemaDeOtraWallet>[0]) => familiaDe(new ProblemaDeOtraWallet(c, "x"));
  assert.deepEqual([familia("falla"), familia("otra_red"), familia("vote_stale")], ["error", "toca", "fallo"]);
});
