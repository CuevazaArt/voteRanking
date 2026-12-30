// Conectar y votar cuando nuestro servidor le pide las firmas a Xaman
// (docs/CUENTA.md, sección 2). El WalletProvider y la wallet son los de verdad;
// el servidor lo contesta la prueba. Lo que nunca debe pasar: que se abra una ventana.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, jwt, ponerPagina, respiro } from "../pruebas/pagina.ts";

const LEO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
type Vida = { que: Record<string, unknown>; nonce?: string; usada?: boolean; firmada?: boolean; vista?: boolean; cancelada?: boolean; avisada?: boolean };
const s = {
  sesion: null as string | null, solicitudes: [] as Vida[], falla: {} as Record<string, [number, string]>,
  quien: ANA, orden: [] as string[], prendido: true, tarda: null as Promise<void> | null,
  /** El servidor contesta con lo que recuerda, y solo mira en Xaman si la página dice que algo
   * se movió o si Xaman le avisó (docs/AVISOS_DE_XAMAN.md). */
  deMemoria: false, miradas: 0,
  /** Con VR_SOLO_LA_CONECTADA, el servidor dice qué cuenta puede firmar. */
  soloLaConectada: false,
};
/** ¿El servidor ya sabe que se firmó? */
const sabe = (v: Vida, moved: unknown) => {
  if (!s.deMemoria || v.avisada) return v;
  if (!moved) return { ...v, firmada: false };
  s.miradas += 1;
  if (v.firmada) v.avisada = true;
  return v;
};
const miembro = () => s.sesion && { address: s.sesion, role: "fan", age: "adult" };
const falla = ([status, error]: [number, string]) => Response.json({ error, detail: "" }, { status });
const estado = (v: Vida) => ({
  meta: { signed: Boolean(v.firmada), resolved: Boolean(v.firmada), cancelled: Boolean(v.cancelada), expired: false, app_opened: Boolean(v.vista) },
  response: { txid: v.firmada ? "AB12" : null, hex: null, dispatched_result: v.firmada ? "tesSUCCESS" : null, dispatched_to: null },
});
const p = ponerPagina(async (url, init) => {
  const ruta = url.pathname.replace("/api/forum/", "");
  const body = init.body ? JSON.parse(String(init.body)) : {};
  s.orden.push(ruta);
  if (s.falla[ruta]) return falla(s.falla[ruta]);
  const mia = () => s.solicitudes[Number(String(body.uuid).slice(1)) - 1];
  const nueva = (v: Vida) => {
    s.solicitudes.push(v);
    const uuid = `s${s.solicitudes.length}`;
    return { uuid, link: `https://xumm.app/sign/${uuid}`, qr: "https://xumm.app/qr.png", pushed: Boolean(body.push), nonce: v.nonce };
  };
  switch (ruta) {
    case "me": await s.tarda; return { member: miembro(), account: { single_signature: true, pay_permit: true, server_requests: s.prendido } };
    case "sign-in/wallet": return nueva({ que: body, nonce: `n${s.solicitudes.length + 1}` });
    case "sign-in/wallet/check": {
      const v = mia();
      assert.equal(body.nonce, v.nonce);
      if (!sabe(v, body.moved).firmada) return estado({ ...v, firmada: false });
      if (v.usada) return falla([401, "bad_challenge"]);
      v.usada = true;
      s.sesion = s.quien;
      return { ...estado(v), member: miembro(), push: "aviso-1" };
    }
    case "wallet-requests":
      if (!s.sesion) return falla([401, "login_required"]);
      return { ...nueva({ que: body }), ...(s.soloLaConectada ? { only: s.sesion } : {}) };
    case "wallet-requests/check": return s.sesion ? estado(sabe(mia(), body.moved)) : falla([401, "login_required"]);
    case "wallet-requests/cancel":
      if (!s.sesion) return falla([401, "login_required"]);
    // eslint-disable-next-line no-fallthrough
    case "sign-in/wallet/cancel": mia().cancelada = !mia().firmada; return { result: { cancelled: mia().cancelada } };
    case "sign-out": s.sesion = null; return { ok: true };
    default: return null;
  }
});
const canales: { url: string; onmessage?: (e: { data: string }) => void }[] = [];
Object.assign(globalThis, { WebSocket: class { url: string; onmessage?: (e: { data: string }) => void; constructor(url: string) { this.url = url; canales.push(this); } close() {} } });
let celular = true;
p.window.matchMedia = (() => ({ matches: celular, addEventListener() {}, removeEventListener() {} })) as never;

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { TOPES } = await import("./solicitud.ts");
const { VUELTA } = await import("./servidor.ts");
const { WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: EsperaDeXaman } = await import("../../components/EsperaDeXaman.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { EN } = await import("../i18n/en.ts");
const { act, createElement: h } = React;
Object.assign(TOPES, { cada: 40, red: 20 });
Object.assign(VUELTA, { cada: 20 });

let w!: ReturnType<typeof useWallet>;
const Mira = () => { w = useWallet(); return h("div", null, h("button", null, "connect"), h(EsperaDeXaman)); };
p.window.document.documentElement.lang = "en"; // como lo pone app/[lang]/layout.tsx
const caja = p.window.document.getElementById("raiz")!;
let raiz: ReturnType<typeof createRoot> | null = null;
async function cargar(ms = 80) {
  await act(async () => {
    raiz?.unmount();
    raiz = createRoot(caja);
    raiz.render(h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: h(Mira) }) }));
    await respiro(ms);
  });
}
const espera = (ms: number) => act(async () => { await respiro(ms); });
let conexion: Promise<string | null>;
const conectar = () => act(async () => { conexion = w.connect(); await respiro(30); });
const almacen = p.window.localStorage;
const chain = () => w.chain;
const votar = (extra: object = {}, opciones: object = {}) => w.connector.signVote(
  { chain: chain(), projectAccount: "rProyecto", galaxy: "flavors", topic: "best-fruit", candidate: "mango", amount: 1, ...extra }, undefined, opciones);
/** Deja un voto a medio firmar, que nadie espera. */
const aMedias = () => { const c = new AbortController(); sueltos.push(c); void votar({}, { signal: c.signal }).catch(() => {}); return espera(30); };
const sueltos: AbortController[] = [];
const soltarTodo = () => act(async () => { w?.cancelConnect(); sueltos.splice(0).forEach((c) => c.abort()); await respiro(40); });
/** Conecta de verdad: pide, firma en Xaman y vuelve. */
async function entrar() {
  await conectar();
  s.solicitudes.at(-1)!.firmada = true;
  await espera(80);
  assert.equal(w.account, s.quien);
}

after(async () => {
  await soltarTodo();
  await act(async () => { raiz?.unmount(); });
});

beforeEach(async () => {
  await soltarTodo();
  Object.assign(s, { sesion: null, solicitudes: [], falla: {}, quien: ANA, prendido: true, tarda: null, deMemoria: false, miradas: 0, soloLaConectada: false });
  almacen.clear();
  celular = true;
  await cargar();
  assert.equal(w.address, null);
  s.orden = [];
  p.pedidos.length = 0;
  p.ventanas.length = 0;
});

test("conectar no abre ninguna ventana ni habla con Xaman: enseña el botón que lo abre", async () => {
  await conectar();
  assert.equal(w.step, "wallet");
  const boton = caja.querySelector<HTMLAnchorElement>("a.button-link")!;
  assert.equal(boton.href, "https://xumm.app/sign/s1");
  assert.equal(boton.textContent, "Open Xaman");
  assert.equal(p.window.document.activeElement, boton, "el foco va al botón que sigue");
  assert.ok(caja.querySelector(".qr img"), "en la computadora hace falta el código");
  assert.deepEqual(s.solicitudes[0].que, { back: "/en", lang: "en" }, "vuelve a la página de ahora");
  s.solicitudes[0].firmada = true;
  await espera(80);
  assert.equal(await conexion, ANA);
  assert.equal(w.account, ANA);
  assert.equal(w.member?.address, ANA);
  assert.equal(w.busy, false);
  assert.equal(caja.querySelector("a.button-link"), null);
  assert.deepEqual(p.ventanas, [], "se abrió una ventana");
  assert.ok(!p.pedidos.some((q) => q.includes("xumm")), "el navegador le habló a Xaman");
  assert.equal(almacen.getItem("vr-entrada"), null, "el número de la entrada no se queda");
});

test("el número que abre la sesión no va en el enlace ni en el aviso, y el aviso de Xaman no decide nada", async () => {
  Object.assign(TOPES, { cada: 60_000 });
  try {
    await conectar();
    const canal = canales.at(-1)!;
    assert.equal(canal.url, "wss://xumm.app/sign/s1");
    await act(async () => { canal.onmessage!({ data: JSON.stringify({ signed: true, txid: "FALSO" }) }); await respiro(); });
    assert.equal(w.account, null, "se creyó el aviso sin preguntarle al servidor");
    s.solicitudes[0].firmada = true;
    await act(async () => { canal.onmessage!({ data: "{no es json" }); canal.onmessage!({ data: '{"signed":true}' }); await respiro(); });
    assert.equal(w.account, ANA);
  } finally {
    Object.assign(TOPES, { cada: 40 });
  }
});

test("el servidor contesta de memoria: la página solo le pide mirar en Xaman cuando algo se movió", async () => {
  await entrar();
  s.deMemoria = true;
  const dichos: string[] = [];
  const pedir = async () => {
    let r: Awaited<ReturnType<typeof votar>> | undefined;
    await act(async () => { void votar({}, { opened: () => dichos.push("vista") }).then((x) => { r = x; }); await respiro(200); });
    return () => r;
  };
  const llega = (json: string) => act(async () => { canales.at(-1)!.onmessage!({ data: json }); await respiro(30); });

  // Mientras nadie hace nada, se pregunta al servidor pero no a Xaman. Que la abrió solo cambia lo que se lee.
  let r = await pedir();
  assert.ok(s.orden.filter((x) => x === "wallet-requests/check").length > 3);
  await llega('{"opened":true}');
  assert.equal(s.miradas, 0);
  assert.deepEqual(dichos, ["vista"]);
  // 1. Xaman se lo dice a la página.
  s.solicitudes[1].firmada = true;
  await espera(60);
  assert.equal(r(), undefined, "de memoria todavía no se sabe");
  await llega('{"signed":true}');
  assert.equal(r()?.txid, "AB12");
  assert.equal(s.miradas, 1);

  // 2. La página dormía: al volver a ella se mira.
  w.connector.voteSettled!();
  r = await pedir();
  s.solicitudes[2].firmada = true;
  await act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(30); });
  assert.equal(r()?.signed, true);

  // 3. Todo eso se perdió: el aviso de Xaman al servidor basta.
  w.connector.voteSettled!();
  r = await pedir();
  const antes = s.miradas;
  Object.assign(s.solicitudes[3], { firmada: true, avisada: true });
  await espera(80);
  assert.equal(r()?.signed, true);
  assert.equal(s.miradas, antes);
});

test("en la computadora no se le dice a Xaman adónde volver", async () => {
  celular = false;
  await conectar();
  assert.deepEqual(s.solicitudes[0].que, { back: null, lang: "en" });
});

test("rechazarla en Xaman, o cancelar aquí, no conecta nada y deja volver a intentar", async () => {
  await conectar();
  s.solicitudes[0].cancelada = true;
  await espera(80);
  assert.equal(w.error, EN.wallet.errores.cancelada);
  assert.equal(w.busy, false);
  await conectar();
  await act(async () => { w.cancelConnect(); await respiro(60); });
  assert.equal(s.solicitudes[1].cancelada, true, "la solicitud quedó viva en Xaman");
  assert.equal(almacen.getItem("vr-entrada"), null);
  assert.equal(w.busy, false);
  await entrar();
});

test("una wallet en otra red se dice con su frase, sin esperar para siempre", async () => {
  await conectar();
  s.falla["sign-in/wallet/check"] = [401, "wrong_network"];
  await espera(80);
  assert.equal(w.error, EN.foro.errores.wrong_network);
  assert.equal(w.busy, false);
});

test("si el servidor o Xaman fallan un momento, se sigue preguntando", async () => {
  await conectar();
  s.solicitudes[0].firmada = true;
  s.falla["sign-in/wallet/check"] = [503, "xaman_unavailable"];
  await espera(100);
  assert.equal(w.busy, true);
  s.falla = {};
  await espera(80);
  assert.equal(w.account, ANA);
});

test("si Xaman no puede crear la solicitud, se dice", async () => {
  s.falla["sign-in/wallet"] = [503, "xaman_unavailable"];
  await conectar();
  assert.equal(w.error, EN.foro.errores.xaman_unavailable);
  assert.equal(w.busy, false);
});

test("la pestaña que abre Xaman al volver termina la entrada que pidió este navegador", async () => {
  almacen.setItem("vr-entrada", JSON.stringify({ nonce: "n1", uuid: "s1", vence: Date.now() + 60_000 }));
  s.solicitudes.push({ que: {}, nonce: "n1" });
  await cargar(30); // la firma todavía no se sabe
  assert.equal(w.account, null);
  s.solicitudes[0].firmada = true;
  await espera(80);
  assert.equal(w.account, ANA);
  assert.equal(almacen.getItem("vr-entrada"), null);
});

test("una entrada vencida no se retoma, y la dirección de la página no puede meter a nadie", async () => {
  almacen.setItem("vr-entrada", JSON.stringify({ nonce: "n1", uuid: "s1", vence: Date.now() - 1 }));
  p.window.history.replaceState(null, "", "/en?nonce=n9&uuid=s9");
  s.orden = [];
  await cargar();
  p.window.history.replaceState(null, "", "/en");
  assert.ok(!s.orden.some((r) => r.startsWith("sign-in")));
});

test("la otra pestaña recogió la sesión: esta entra con la misma, sin aviso de error", async () => {
  await conectar();
  Object.assign(s.solicitudes[0], { firmada: true, usada: true });
  s.sesion = ANA;
  await act(async () => { p.otraPestana("vr-xaman", JSON.stringify({ address: ANA })); await respiro(80); });
  assert.equal(w.account, ANA);
  assert.equal(w.error, "");
  assert.equal(w.busy, false);
});

test("quien ya tenía la sesión de antes sigue conectado, sin firmar otra vez", async () => {
  s.sesion = ANA;
  almacen.setItem("XummPkceJwt", JSON.stringify({ jwt: jwt(ANA) }));
  await cargar();
  assert.equal(w.account, ANA);
  assert.equal(w.state, "dentro");
  assert.equal(almacen.getItem("XummPkceJwt"), null, "el comprobante de Xaman ya no hace falta");
  await act(async () => { p.window.dispatchEvent(new p.window.Event("focus")); await respiro(30); });
  assert.equal(w.account, ANA, "al volver a la página se desconectó");
});

test("sin sesión, lo que recuerda el navegador no conecta a nadie", async () => {
  almacen.setItem("vr-xaman", JSON.stringify({ address: ANA }));
  await cargar();
  await espera(4200);
  assert.equal(w.address, null);
  assert.equal(almacen.getItem("vr-xaman"), null);
});

test("un voto dice qué quiere, no a quién se le paga, y avisa a su teléfono", async () => {
  await entrar();
  let aviso: { link: string; pushed: boolean } | undefined;
  const dichos: string[] = [];
  let r!: Awaited<ReturnType<typeof votar>>;
  await act(async () => {
    const firma = w.connector.signVote(
      { chain: chain(), projectAccount: "rOtro", galaxy: "flavors", topic: "best-fruit", candidate: "mango", amount: 1, move: true },
      (x) => { aviso = x; }, { opened: () => dichos.push("vista"), dispatched: (x) => dichos.push(x) });
    await respiro(20);
    s.solicitudes[1].vista = true;
    await respiro(60);
    s.solicitudes[1].firmada = true;
    r = await firma;
    await respiro(30);
  });
  assert.deepEqual(s.solicitudes[1].que, { kind: "vote", topic: "best-fruit", candidate: "mango", amount: 1, move: true, back: "/en", push: "aviso-1", lang: "en" });
  assert.deepEqual(aviso, { link: "https://xumm.app/sign/s2", qr: "https://xumm.app/qr.png", pushed: true });
  assert.equal(r.signed, true);
  assert.equal(r.txid, "AB12");
  assert.deepEqual(dichos, ["vista", "tesSUCCESS"]);
  assert.deepEqual(p.ventanas, []);
});

test("si solo puede firmar la wallet conectada, la página lo sabe, también al retomar", async () => {
  await entrar();
  s.soloLaConectada = true;
  const avisos: { solo?: string }[] = [];
  const pedir = (corte: AbortSignal) => w.connector.signVote(
    { chain: chain(), projectAccount: "rOtro", galaxy: "flavors", topic: "best-fruit", candidate: "mango", amount: 1 },
    (x) => avisos.push(x), { signal: corte }).catch(() => {});
  const c = new AbortController();
  sueltos.push(c);
  await act(async () => { void pedir(c.signal); await respiro(30); void pedir(c.signal); await respiro(30); });
  assert.deepEqual(avisos.map((a) => a.solo), [ANA, ANA]);
  assert.equal(s.solicitudes.length, 2, "retomar no pide otra");
});

test("volver a pedir el mismo voto retoma la solicitud: nunca hay dos", async () => {
  await entrar();
  await aMedias();
  assert.deepEqual(w.connector.pendingVote!(ANA), { galaxy: "flavors", topic: "best-fruit", candidate: "mango", move: false, amount: 1 });
  s.solicitudes[1].firmada = true;
  const r = await votar({}, { resumeOnly: true });
  assert.equal(r.txid, "AB12");
  assert.equal(s.solicitudes.length, 2, "pidió otra firma del mismo voto");
});

test("si la sesión terminó, se pide conectar otra vez", async () => {
  await entrar();
  s.sesion = null;
  await assert.rejects(votar(), { code: "reconectar" });
  await act(async () => { await w.resync(); });
  assert.equal(w.account, null);
});

test("el apoyo y la huella de una lista también los pide el servidor", async () => {
  await entrar();
  const memo = (t: string, d: string) => [{ Memo: { MemoType: Buffer.from(t).toString("hex").toUpperCase(), MemoData: Buffer.from(d).toString("hex").toUpperCase() } }];
  const firma = async (tx: Record<string, unknown>, opciones: object) => {
    const r = w.connector.signAndSubmit!(chain(), tx, undefined, opciones);
    await respiro(20);
    s.solicitudes.at(-1)!.firmada = true;
    return r;
  };
  await act(async () => { await firma({ TransactionType: "Payment", Destination: "rOtro", Amount: "2000000", Memos: memo("x", "{}") }, { pays: true }); });
  assert.deepEqual(s.solicitudes[1].que, { kind: "support", amount: 2_000_000, push: "aviso-1", lang: "en" });
  await act(async () => { await firma({ TransactionType: "AccountSet", Account: "rP", Memos: memo("voteRanking/list/v0", '{"t":"best-fruit","n":2,"h":"ff"}') }, {}); });
  assert.deepEqual(s.solicitudes[2].que, { kind: "fingerprint", topic: "best-fruit", round: 2, push: "aviso-1", lang: "en" });
});

test("al salir se cancela lo pendiente con la sesión todavía abierta, y no queda rastro", async () => {
  await entrar();
  await aMedias();
  s.orden = [];
  await act(async () => { await w.disconnect(); await respiro(80); });
  assert.equal(s.solicitudes[1].cancelada, true);
  assert.ok(s.orden.indexOf("wallet-requests/cancel") < s.orden.indexOf("sign-out"), s.orden.join(" "));
  assert.equal(w.address, null);
  assert.deepEqual(Object.keys(almacen).filter((k) => /xaman|entrada|solicitud|Xumm/i.test(k)), []);
});

test("entrar con otra wallet no deja ver el voto a medias de la anterior", async () => {
  await entrar();
  await aMedias();
  s.sesion = null;
  s.quien = LEO;
  await conectar();
  s.solicitudes.at(-1)!.firmada = true;
  await espera(80);
  assert.equal(w.account, LEO);
  assert.equal(w.connector.pendingVote!(LEO), null);
  assert.ok(!String(almacen.getItem("vr-solicitud:voto")).includes("mango"));
});

test("tocar Conectar antes de que el servidor conteste espera a saber cómo: nunca sale la ventana", async () => {
  let llega!: () => void;
  s.tarda = new Promise<void>((x) => { llega = x; });
  await cargar(20);
  await conectar();
  assert.equal(w.step, "preparando");
  await act(async () => { llega(); await respiro(60); });
  assert.equal(caja.querySelector<HTMLAnchorElement>("a.button-link")?.href, "https://xumm.app/sign/s1");
  assert.deepEqual(p.ventanas, []);
  // Y si no contesta, se dice.
  s.falla.me = [503, "no_server"];
  await act(async () => { w.cancelConnect(); await respiro(); });
  await cargar();
  await conectar();
  assert.equal(w.error, EN.foro.errores.no_server);
  assert.deepEqual(p.ventanas, []);
});

test("con el secreto sin poner, todo sigue como antes: la ventana de Xaman", async () => {
  s.prendido = false;
  await cargar();
  await conectar();
  assert.ok(!s.orden.includes("sign-in/wallet"));
  assert.ok(s.orden.includes("sign-in/receipt/challenge"));
});
