// El atasco del 24 de diciembre al votar: "Preparing the signature request…" sin
// avanzar, y la hoja que no pasaba a Confirm aunque el voto ya estaba firmado.
// La hoja del voto, el WalletProvider y las librerías de Xaman son los de verdad.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, jwt, ponerPagina, respiro } from "../pruebas/pagina.ts";
import { NO_ENTRO, type Resultado } from "../veredicto.ts";
import type { VoteVerdict } from "../vote.ts";
import type { ConfirmRequest } from "../../components/VoteSheet.tsx";

type Vida = { firmada?: string; cancelada?: boolean; hex?: string };
const xaman = { creadas: [] as Vida[], calla: false, rechazaComprobante: false, cuerpos: [] as { txjson: { Amount: string; LastLedgerSequence?: number } }[] };
const servidor = { sesion: ANA as string | null };
const nunca = new Promise<never>(() => {});
const p = ponerPagina((url, init) => {
  if (url.pathname === "/api/forum/me") {
    return { member: servidor.sesion && { address: servidor.sesion, role: "fan", age: "adult" }, account: { single_signature: true, pay_permit: true } };
  }
  if (url.host !== "xumm.app") return null;
  if (xaman.rechazaComprobante) return { error: { code: 401, reference: "x" } };
  if (url.pathname.endsWith("/ping")) return { client_id: "app", usertoken_uuidv4: "u", sub: ANA };
  if (xaman.calla) return nunca;
  if (init.method === "POST") {
    xaman.cuerpos.push(JSON.parse(String(init.body)));
    xaman.creadas.push({});
    const uuid = `s${xaman.creadas.length}`;
    return { uuid, next: { always: `https://xumm.app/sign/${uuid}` }, refs: { qr_png: "https://xumm.app/qr.png" }, pushed: true };
  }
  const uuid = url.pathname.split("/").at(-1)!;
  const s = xaman.creadas[Number(uuid.slice(1)) - 1];
  if (init.method === "DELETE") {
    if (s.firmada) return { result: { cancelled: false, reason: "ALREADY_RESOLVED" }, meta: { uuid } };
    s.cancelada = true;
    return { result: { cancelled: true, reason: "OK" }, meta: { uuid } };
  }
  return { meta: { uuid, signed: Boolean(s.firmada), resolved: Boolean(s.firmada), cancelled: Boolean(s.cancelada), expired: false }, response: { txid: s.firmada ?? null, hex: s.hex ?? null } };
});
// El canal de avisos de Xaman nunca dice nada: es lo que ve una pestaña que durmió.
Object.assign(globalThis, { jest: {}, MockedWebSocket: class { close() {} send() {} } });
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, { IntersectionObserver: Observador, ResizeObserver: Observador });
p.window.Element.prototype.scrollIntoView = () => {};
p.window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;

p.window.localStorage.setItem("XummPkceJwt", JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }));

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { TOPES } = await import("./solicitud.ts");
const { WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: VoteSheet } = await import("../../components/VoteSheet.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { EN } = await import("../i18n/en.ts");
const { emptyStatus } = await import("../vote.ts");
const { act, createElement: h, useState } = React;
TOPES.cada = 60_000; // solo se pregunta al volver el foco: así se ve cuál es la causa

const fila = (candidate: string, position: number) => ({ candidate, name: candidate, votes: 3, position, rank: position }) as never;
const confirmados: ConfirmRequest[] = [];
let resuelve: Resultado | null = null; // lo que sabe el lector de un pago anterior
let contesta: ((que: ConfirmRequest) => Promise<Resultado | null>) | null = null; // lo que dice la cadena, si no es "contado"
let w!: ReturnType<typeof useWallet>;
let elegir!: (candidate: string | null) => void;
function Pagina() {
  const [quien, setQuien] = useState<string | null>(null);
  w = useWallet();
  elegir = setQuien;
  const rows = [fila("mango", 1), fila("avocado", 2)];
  return h(VoteSheet, {
    row: rows.find((r: { candidate: string }) => r.candidate === quien) ?? null, rows, community: "flavors", ranking: "best-fruit",
    title: "Best fruit", season: 1, status: emptyStatus(), statusKnown: true, now: 0, projectAccount: "rProyecto", cooldownSeconds: 600,
    confirm: async (que: ConfirmRequest) => {
      confirmados.push(que);
      if (contesta) return contesta(que);
      const de = que.txid === "TX-MANGO" ? "mango" : que.candidate;
      return { accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0, candidate: de, candidate_votes: 4, rank: 1 } as VoteVerdict;
    },
    resuelto: async () => resuelve,
    onClose: () => setQuien(null),
  });
}
const caja = p.window.document.getElementById("raiz")!;
let raiz = createRoot(caja);
const montar = () => act(async () => {
  const pagina = h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: h(Pagina) }) });
  raiz.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never }, pagina));
  await respiro(100);
});
const texto = () => caja.querySelector("dialog")!.textContent ?? "";
const boton = (nombre: string | RegExp) => [...caja.querySelectorAll("button")]
  .find((b) => (typeof nombre === "string" ? b.textContent === nombre : nombre.test(b.textContent ?? "")));
const tocar = (nombre: string | RegExp, ms = 150) => act(async () => {
  const b = boton(nombre);
  assert.ok(b, `no está el botón ${nombre}: ${texto()}`);
  b.click();
  await respiro(ms);
});
const abrir = (c: string | null) => act(async () => { elegir(c); await respiro(80); });
const volver = () => act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(150); });

await montar();
// Las esperas de las páginas que se "recargaron" terminan aquí: si no, el proceso queda vivo un minuto.
after(volver);

test("al volver de Xaman, la hoja pasa sola a confirmado aunque se perdiera el aviso", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  assert.match(texto(), /Open Xaman to sign/);
  assert.doesNotMatch(texto(), /on its way/, "sin firma todavía no hay voto en camino");
  assert.ok(boton("Cancel this request"));
  xaman.creadas[0].firmada = "TX-MANGO";
  await volver();
  assert.match(texto(), /Vote confirmed!/);
  const { alLeer, ...pedido } = confirmados.at(-1)!;
  assert.equal(typeof alLeer, "function");
  assert.deepEqual(pedido, { candidate: "mango", move: false, amount: 1, txid: "TX-MANGO" });
  assert.equal(p.window.localStorage.getItem("vr-solicitud:voto"), null);
  await abrir(null);
});

test("si otra pestaña borró el comprobante, se pide conectar otra vez y no se cuelga", async () => {
  await abrir("avocado");
  const antes = p.window.localStorage.getItem("XummPkceJwt")!;
  p.window.localStorage.removeItem("XummPkceJwt"); // sin avisar: esta pestaña dormía
  await tocar(/^Give my vote/);
  assert.match(texto(), /connect again before you sign/);
  assert.ok(boton("Connect Xaman") ?? boton("Sign in again"), "el candidato sigue y se ofrece conectar");
  assert.match(texto(), /Vote for avocado/i);
  assert.equal(xaman.creadas.length, 1, "no se pidió nada");
  await act(async () => { p.otraPestana("XummPkceJwt", antes); await respiro(80); });
  assert.equal(w.account, ANA);
  assert.ok(boton(/^Give my vote/), "al volver la conexión, sigue donde estaba");
  await abrir(null);
});

test("si Xaman ya no acepta el comprobante, también se dice", async () => {
  await abrir("avocado");
  const antes = p.window.localStorage.getItem("XummPkceJwt")!;
  xaman.rechazaComprobante = true;
  await tocar(/^Give my vote/);
  assert.match(texto(), /connect again before you sign/);
  xaman.rechazaComprobante = false;
  await act(async () => { p.otraPestana("XummPkceJwt", antes); await respiro(80); });
  await abrir(null);
});

test("preparar la solicitud tiene tope y se puede reintentar", async () => {
  await abrir("avocado");
  xaman.calla = true;
  Object.assign(TOPES, { preparar: 120, abandono: 50 });
  await tocar(/^Give my vote/, 60);
  assert.match(texto(), /Preparing your vote in Xaman/);
  assert.ok(boton("Cancel this request"), "se puede cancelar desde el primer momento");
  await act(() => respiro(200));
  assert.match(texto(), /taking too long/);
  assert.ok(boton(/^Give my vote/));
  Object.assign(TOPES, { preparar: 20_000 });
  xaman.calla = false;
  await abrir(null);
});

test("si la página se recarga con el voto ya firmado, la hoja lo retoma y no pide otro pago", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  await act(async () => { raiz.unmount(); await respiro(); });
  xaman.creadas[creadas - 1].firmada = "TX-MANGO";
  raiz = createRoot(caja);
  await montar();
  await abrir("mango");
  await act(() => respiro(200));
  assert.match(texto(), /Vote confirmed!/);
  assert.equal(xaman.creadas.length, creadas);
  await abrir(null);
});

test("un voto anterior ya firmado no se paga dos veces al elegir a otro", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  await act(async () => { raiz.unmount(); await respiro(); });
  xaman.creadas[creadas - 1].firmada = "TX-MANGO";
  raiz = createRoot(caja);
  await montar();
  await abrir("avocado");
  await tocar(/^Give my vote/);
  assert.match(texto(), /earlier vote for mango already went through/i);
  assert.equal(xaman.creadas.length, creadas);
  await abrir(null);
});

// El 24 de diciembre, con la red ocupada: Xaman dijo "Transaction queued", el pago
// venció sin entrar y el sitio seguía esperándolo una hora sin pedir otra firma.
const hexHasta = (ledger: number) => `1200002200000000240008BA51201B${ledger.toString(16).padStart(8, "0")}614000000000000001`;

test("un voto que venció sin entrar en la cadena se dice, y se puede firmar otro", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  assert.equal(xaman.cuerpos.at(-1)!.txjson.LastLedgerSequence, 100, "se le da más de un minuto para entrar");
  Object.assign(xaman.creadas[creadas - 1], { firmada: "TX-FILA", hex: hexHasta(759670) });
  contesta = async () => NO_ENTRO;
  await volver();
  assert.equal(confirmados.at(-1)!.limite, 759670);
  assert.match(texto(), /didn't make it onto the chain/);
  assert.equal(p.window.localStorage.getItem("vr-solicitud:voto"), null);
  contesta = null;
  await tocar(/^Give my vote/);
  assert.equal(xaman.creadas.length, creadas + 1, "la segunda firma sí se pide");
  xaman.creadas.at(-1)!.firmada = "TX-MANGO";
  await volver();
  assert.match(texto(), /Vote confirmed!/);
  await abrir(null);
});

test("mientras todavía puede entrar no se pide otra firma, y si entra tarde se celebra", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  Object.assign(xaman.creadas[creadas - 1], { firmada: "TX-LENTO", hex: hexHasta(759900) });
  const sueltas: ((r: Resultado) => void)[] = [];
  contesta = (que) => new Promise((listo) => { sueltas.push(listo); que.alTardar!(); });
  await volver();
  assert.match(texto(), /taking longer than usual.*don't sign again/i);
  assert.equal(boton(/^Give my vote/), undefined, "mientras puede entrar no se ofrece votar otra vez");
  assert.notEqual(p.window.localStorage.getItem("vr-solicitud:voto"), null);
  await abrir(null); // cierra y vuelve: la hoja retoma el mismo pago
  await abrir("mango");
  await act(() => respiro(150));
  assert.equal(xaman.creadas.length, creadas, "es el mismo pago: no hay otro");
  contesta = null;
  await act(async () => {
    sueltas.forEach((s) => s({ accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0, candidate: "mango", candidate_votes: 4, rank: 1 }));
    await respiro(150);
  });
  assert.match(texto(), /Vote confirmed!/);
  assert.equal(p.window.localStorage.getItem("vr-solicitud:voto"), null);
  await abrir(null);
});

test("un voto que no se firmó nunca dice que se firmó: se espera al anterior y luego se puede votar", async () => {
  // Uno firmado para mango que sigue en la fila. La página se recarga y se elige otro.
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  await act(async () => { raiz.unmount(); await respiro(); });
  Object.assign(xaman.creadas[creadas - 1], { firmada: "TX-FILA", hex: hexHasta(759670) });
  raiz = createRoot(caja);
  await montar();
  await abrir("avocado");
  let suelta!: (r: Resultado | null) => void;
  contesta = () => new Promise((listo) => { suelta = listo; });
  await tocar(/^Give my vote/);
  assert.match(texto(), /earlier vote of yours is still on its way/);
  assert.doesNotMatch(texto(), /Signed!/);
  assert.equal(xaman.creadas.length, creadas);
  assert.equal(confirmados.at(-1)!.limite, 759670);
  // Todavía no se sabe: se dice lo mismo, y no se pide otra.
  await act(async () => { suelta(null); await respiro(80); });
  assert.match(texto(), /This one hasn't been sent/);
  assert.notEqual(p.window.localStorage.getItem("vr-solicitud:voto"), null);
  await tocar(/^Give my vote/);
  await act(async () => { suelta(NO_ENTRO); await respiro(80); });
  assert.match(texto(), /earlier vote didn't make it onto the chain/);
  contesta = null;
  await tocar(/^Give my vote/);
  assert.equal(xaman.creadas.length, creadas + 1);
  xaman.creadas.at(-1)!.firmada = "TX-AVOCADO";
  await volver();
  assert.match(texto(), /Vote confirmed!/);
  await abrir(null);
});

test("si al volver a votar ya se sabe que el anterior venció, la firma se pide a la primera", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  await act(async () => { raiz.unmount(); await respiro(); });
  Object.assign(xaman.creadas[creadas - 1], { firmada: "TX-FILA", hex: hexHasta(759670) });
  raiz = createRoot(caja);
  await montar();
  await abrir("avocado");
  resuelve = NO_ENTRO;
  await tocar(/^Give my vote/);
  assert.equal(xaman.creadas.length, creadas + 1);
  assert.match(texto(), /Open Xaman to sign/);
  resuelve = null;
  await tocar("Cancel this request");
  await abrir(null);
});

test("un anterior sin dueño conocido tampoco pasa por el voto nuevo", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  const creadas = xaman.creadas.length;
  await act(async () => { raiz.unmount(); await respiro(); });
  Object.assign(xaman.creadas[creadas - 1], { firmada: "TX-MANGO" });
  // Lo que queda en el navegador al salir justo después de firmar.
  const e = JSON.parse(p.window.localStorage.getItem("vr-solicitud:voto")!);
  p.window.localStorage.setItem("vr-solicitud:voto", JSON.stringify({ uuid: e.uuid, cuenta: "", tx: "", aviso: { link: "", pushed: false }, desde: e.desde, monto: 1 }));
  raiz = createRoot(caja);
  await montar();
  await abrir("mango");
  await tocar(/^Give my vote/);
  assert.doesNotMatch(texto(), /Signed!|Vote confirmed!/);
  assert.match(texto(), /Your earlier vote is settled/);
  assert.equal(xaman.creadas.length, creadas);
  await abrir(null);
});

test("cancelar y cerrar la hoja cancelan la solicitud en Xaman", async () => {
  await abrir("mango");
  await tocar(/^Give my vote/);
  await tocar("Cancel this request");
  assert.match(texto(), /Signature canceled/);
  assert.equal(xaman.creadas.at(-1)!.cancelada, true);
  await tocar(/^Give my vote/);
  assert.equal(xaman.creadas.at(-1)!.cancelada, undefined);
  await abrir(null);
  await act(() => respiro(100));
  assert.equal(xaman.creadas.at(-1)!.cancelada, true, "cerrar no deja una suelta");
  assert.equal(p.window.localStorage.getItem("vr-solicitud:voto"), null);
});

test("si otra pestaña terminó el voto mientras Xaman abría esta, no se dice que se canceló", async () => {
  const firmar = w.connector.signVote;
  w.connector.signVote = async () => ({ signed: false, nothing: true });
  try {
    await abrir("mango");
    await tocar(/^Give my vote/);
    assert.doesNotMatch(texto(), /cancell?ed|No vote was sent/i);
    assert.ok(boton(/^Give my vote/));
  } finally {
    w.connector.signVote = firmar;
    await abrir(null);
  }
});
