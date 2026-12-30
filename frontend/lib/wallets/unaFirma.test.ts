// Votar y conectar con una sola firma (docs/CUENTA.md, sección 2): quien todavía no
// ha entrado toca Votar, dice su edad y firma una vez en Xaman. La mesa, la hoja, el
// WalletProvider y la wallet son los de verdad; nuestro servidor, Xaman y el lector los
// contesta la prueba.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ANA, ponerPagina, respiro } from "../pruebas/pagina.ts";

const LEO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
type Vida = { quien?: string; que: Record<string, unknown>; nonce?: string; voto?: boolean; usada?: boolean; firmada?: boolean; vista?: boolean; cancelada?: boolean; vencida?: boolean };
const s = {
  sesion: null as string | null, solicitudes: [] as Vida[], falla: {} as Record<string, [number, string]>,
  orden: [] as string[], toca: false, edades: [] as Record<string, unknown>[], votaAlEntrar: true, equipo: false, quien: ANA,
  /** Lo que el lector dice del pago: todavía nada, contado, o por qué no. */
  lector: "nada" as "nada" | "contado" | "underpaid" | "no_account",
};
const miembro = () => s.sesion && { address: s.sesion, role: "fan", age: "adult", age_due: s.toca, tastes: [], language: null };
const falla = ([status, error]: [number, string]) => Response.json({ error, detail: "" }, { status });
const estado = (v: Vida) => ({
  meta: { signed: Boolean(v.firmada), resolved: Boolean(v.firmada), cancelled: Boolean(v.cancelada), expired: Boolean(v.vencida), app_opened: Boolean(v.vista) },
  response: { txid: v.firmada ? "AB12" : null, hex: null, dispatched_result: v.firmada ? "tesSUCCESS" : null, dispatched_to: null },
});
const p = ponerPagina(async (url, init) => {
  const body = init.body ? JSON.parse(String(init.body)) : {};
  if (url.pathname.startsWith("/votes/")) {
    s.orden.push("veredicto");
    if (s.lector === "nada") return { found: false };
    const accepted = s.lector === "contado";
    return { found: true, accepted, reason: accepted ? null : s.lector, waiting: s.lector === "no_account", kind: accepted ? "free" : "paid", moved: false, vote_number: 1, cost_drops: 0, candidate: "mango", candidate_votes: 4, rank: 1, position: 1 };
  }
  const ruta = url.pathname.replace("/api/forum/", "");
  s.orden.push(ruta);
  if (s.falla[ruta]) return s.falla[ruta][1] ? falla(s.falla[ruta]) : new Response("<h1>504</h1>", { status: s.falla[ruta][0] });
  const mia = () => s.solicitudes[Number(String(body.uuid).slice(1)) - 1];
  const nueva = (v: Vida) => {
    s.solicitudes.push(v);
    const uuid = `s${s.solicitudes.length}`;
    return { uuid, link: `https://xumm.app/sign/${uuid}`, qr: "https://xumm.app/qr.png", pushed: false, nonce: v.nonce };
  };
  switch (ruta) {
    case "me": return { member: miembro(), account: { single_signature: true, pay_permit: true, owner_votes: true, server_requests: true, vote_sign_in: s.votaAlEntrar, max_tastes: 3 } };
    case "sign-in/vote":
      if (body.years < 13) return { member: null };
      return nueva({ que: body, nonce: `n${s.solicitudes.length + 1}`, voto: true });
    case "sign-in/wallet": return nueva({ que: body, nonce: `n${s.solicitudes.length + 1}` });
    case "sign-in/wallet/check": {
      const v = mia();
      assert.equal(body.nonce, v.nonce, "preguntó con otro número");
      if (!v.firmada) return estado(v);
      if (body.look_only) return { ...estado(v), address: v.quien ?? s.quien };
      if (s.equipo) return { ...estado(v), address: ANA, refused: { error: "team_sign_in", detail: "" } };
      if (v.usada) return v.voto ? { ...estado(v), address: ANA, refused: { error: "bad_challenge", detail: "" } } : falla([401, "bad_challenge"]);
      v.usada = true;
      s.sesion = v.quien ?? s.quien;
      return { ...estado(v), member: miembro(), first_time: true, push: null };
    }
    case "sign-in/wallet/cancel":
      assert.equal(body.nonce, mia().nonce);
      mia().cancelada = !mia().firmada && !mia().vista;
      return { result: { cancelled: mia().cancelada } };
    case "wallet-requests": return s.sesion ? nueva({ que: body }) : falla([401, "login_required"]);
    case "wallet-requests/check": return s.sesion && !mia().nonce ? estado(mia()) : falla([404, "no_request"]);
    case "wallet-requests/cancel": return falla([404, "no_request"]);
    case "account/age":
      s.edades.push(body);
      if (body.season && body.years < 18) return falla([409, "age_lower"]);
      s.toca = false;
      return { member: miembro() };
    case "account/language": return { member: miembro() };
    case "account/votes/best-fruit": {
      const v = s.lector === "contado";
      return {
        votes: v ? 1 : 0, paid_votes: 0, max_paid_votes: 10, next_cost_drops: v ? 1000 : 0, season: 1,
        free_vote: v ? { candidate: "mango", cast_at: 1, can_move_at: 2 } : null, by_candidate: v ? [{ candidate: "mango", votes: 1, free: true, last_tx: "AB12" }] : [],
      };
    }
    case "sign-out": s.sesion = null; return { ok: true };
    case "account": s.sesion = null; return { ok: true };
    default: return null;
  }
});
class Observador { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, {
  WebSocket: class { close() {} }, IntersectionObserver: Observador, ResizeObserver: Observador, CustomEvent: p.window.CustomEvent,
  MutationObserver: p.window.MutationObserver,
});
p.window.Element.prototype.scrollIntoView = () => {};
p.window.matchMedia = ((q: string) => ({ matches: q.includes("coarse") || q.includes("reduce"), addEventListener() {}, removeEventListener() {} })) as never;

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { TOPES } = await import("./solicitud.ts");
const { VUELTA } = await import("./servidor.ts");
const { RITMO } = await import("../veredicto.ts");
const { SIN_SABER, WalletProvider, useWallet } = await import("../../components/WalletProvider.tsx");
const { default: VoteArena } = await import("../../components/VoteArena.tsx");
const { AccountChip } = await import("../../components/Cuenta.tsx");
const { default: HojaDeConfirmar } = await import("../../components/HojaDeConfirmar.tsx");
const { ProveedorDeTextos } = await import("../../components/Idioma.tsx");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime.js");
const { EN } = await import("../i18n/en.ts");
const { notasDelVoto, borrarNotas } = await import("../fases.ts");
const { avisarHoja, olvidarRecorrido } = await import("../votoEnCurso.ts");
const { ponerOido } = await import("../pruebas/oido.ts");
const { answerAlerts } = await import("../avisos.ts");
const { act, createElement: h } = React;
/** Lo que se oye por el camino: el lenguaje sonoro (docs/SONIDO_Y_ANIMACION.md) dice lo mismo que la hoja. */
const oido = ponerOido(p.window);
answerAlerts();
Object.assign(TOPES, { cada: 40, red: 20 });
Object.assign(VUELTA, { cada: 20, luego: 20 });
Object.assign(RITMO, { pronto: 15 });
const T = EN.voto.hoja;

let w!: ReturnType<typeof useWallet>;
const Mira = () => { w = useWallet(); return null; };
p.window.document.documentElement.lang = "en";
// Las hojas de la cuenta cuelgan del cuerpo de la página, no de la cabecera (docs/PUERTAS.md).
const caja = p.window.document.body;
let raiz: ReturnType<typeof createRoot> | null = null;
const fila = (candidate: string, position: number) => ({ candidate, name: candidate, votes: 3, position, rank: position }) as never;
/** Abre la página del tema, como lo hace también la pestaña que abre Xaman al volver. */
async function cargar(ms = 80) {
  await act(async () => {
    raiz?.unmount();
    raiz = createRoot(p.window.document.getElementById("raiz")!);
    const mesa = h(VoteArena, {
      galaxy: "flavors", topic: "best-fruit", title: "Best fruit", rows: [fila("mango", 1), fila("avocado", 2)], season: 1,
      projectAccount: "rProyecto", costUnit: 1000, cooldownSeconds: 600, maxPaid: 10, key: 1,
    });
    raiz.render(h(AppRouterContext.Provider, { value: { refresh() {}, push() {}, replace() {}, prefetch() {} } as never },
      h(ProveedorDeTextos, { idioma: "en", t: EN, children: h(WalletProvider, { children: [h(Mira, { key: 0 }), h(AccountChip, { key: 2 }), mesa, h(HojaDeConfirmar, { key: 3 })] }) })));
    await respiro(ms);
  });
}
const espera = (ms = 120) => act(async () => { await respiro(ms); });
const almacen = p.window.localStorage;
const hoja = () => caja.querySelector<HTMLDialogElement>("dialog[aria-labelledby=voto-titulo]")!;
const dice = () => (hoja().textContent ?? "").replace(/\s+/g, " ");
const boton = (nombre: string, de: Element = hoja()) => [...de.querySelectorAll("button")].find((b) => b.textContent === nombre);
const tocar = (nombre: string, ms = 60, de?: Element) => act(async () => {
  const b = boton(nombre, de);
  assert.ok(b, `no está el botón ${nombre}: ${dice()}`);
  b.click();
  await respiro(ms);
});
const abrir = () => tocar(EN.voto.mesa.votar, 60, caja.querySelector(".arena") ?? caja);
const escribir = (edad: string) => act(async () => {
  const campo = hoja().querySelector<HTMLInputElement>(".age-field")!;
  Object.getOwnPropertyDescriptor(p.window.HTMLInputElement.prototype, "value")!.set!.call(campo, edad);
  campo.dispatchEvent(new p.window.Event("input", { bubbles: true }));
  await respiro();
});
const contestar = async (edad: string) => {
  await escribir(edad);
  await act(async () => { hoja().querySelector("form")!.dispatchEvent(new p.window.Event("submit", { bubbles: true, cancelable: true })); await respiro(80); });
};
/** Hasta la solicitud lista para abrirse en Xaman. */
const pedir = async (edad = "30") => { await abrir(); await tocar(T.unaFirma.votar); await contestar(edad); };
/** Otra página de este navegador, sin nada en la memoria: la que se recarga, o la pestaña que
 * abre Xaman. Solo tiene lo que quedó apuntado. */
async function otraPagina(ms: number, antes?: () => void) {
  const nota = almacen.getItem("vr-solicitud:voto")!;
  await act(async () => { w.connector.cancelSignIn!(); raiz!.unmount(); raiz = null; await respiro(80); });
  Object.assign(s.solicitudes[0], { cancelada: false }); // al irse de la página nadie la cancela
  almacen.setItem("vr-solicitud:voto", nota);
  antes?.();
  s.orden = [];
  await cargar(ms);
}
const apunte = () => JSON.parse(almacen.getItem("vr-solicitud:voto") ?? "null") as Record<string, unknown> | null;

after(() => act(async () => { raiz?.unmount(); }));
beforeEach(async () => {
  await act(async () => { raiz?.unmount(); raiz = null; await respiro(60); });
  Object.assign(s, { sesion: null, solicitudes: [], falla: {}, orden: [], toca: false, edades: [], votaAlEntrar: true, equipo: false, quien: ANA, lector: "nada" });
  almacen.clear();
  olvidarRecorrido();
  borrarNotas();
  await cargar();
  p.ventanas.length = 0;
  oido.oyo();
});

test("de tocar Votar a la fiesta con una sola firma: vota y queda dentro", async () => {
  await abrir();
  assert.match(dice(), /the same signature casts your vote and opens your account/);
  assert.match(dice(), /One signature in Xaman makes it count/);
  const pregunta = hoja().querySelector(".primera-vez")!;
  assert.equal(pregunta.querySelector("h3")!.textContent, T.unaFirma.pregunta);
  assert.deepEqual([...pregunta.querySelectorAll("button")].map((b) => b.textContent), [T.unaFirma.votar, T.unaFirma.yaTengo]);
  await tocar(T.unaFirma.votar);
  const campo = hoja().querySelector<HTMLInputElement>(".age-field")!;
  assert.equal(p.window.document.activeElement, campo, "el foco va a la pregunta");
  assert.equal(hoja().querySelector(`label[for="${campo.id}"]`)!.textContent, EN.cuenta.edad.campo);
  assert.equal(s.solicitudes.length, 0, "no se pide nada antes de saber la edad");
  assert.deepEqual(oido.oyo(), ["toca"]);
  await respiro(700); // dos avisos iguales y seguidos son uno: aquí la persona se toma su tiempo
  await contestar("30");
  assert.deepEqual(s.solicitudes.map((v) => v.que), [{ topic: "best-fruit", candidate: "mango", years: 30, back: "/en", lang: "en" }]);
  const enlace = hoja().querySelector<HTMLAnchorElement>("a.button-link")!;
  assert.equal(enlace.href, "https://xumm.app/sign/s1");
  assert.deepEqual(Object.keys(apunte()!).sort(), ["aviso", "cuenta", "desde", "entrada", "monto", "tx", "uuid", "voto"], "la edad no se queda en el navegador");
  assert.ok(!enlace.href.includes(String(apunte()!.entrada)), "el número que abre la cuenta no va en el enlace");

  s.solicitudes[0].firmada = true;
  await espera();
  assert.equal(w.account, ANA);
  assert.equal(w.member?.address, ANA);
  assert.match(dice(), /Signed!/, "el voto sigue su camino en la misma hoja");
  assert.ok(boton(T.cerrar), "la espera se puede cerrar con un botón, no solo con la ✕");
  assert.equal(caja.querySelector(".age-sheet[open]"), null, "la edad no se vuelve a preguntar");
  assert.deepEqual(oido.oyo(), ["toca", "camino"], "le toca firmar, y va: firmar todavía no suena a éxito");
  assert.doesNotMatch(dice(), new RegExp(T.titulo.confirmado), "todavía no lo cuenta nadie");
  s.lector = "contado";
  await espera(250);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.deepEqual(oido.oyo(), ["exito"], "la fanfarria, cuando el lector lo contó y una sola vez");
  assert.equal(s.solicitudes.length, 1, "se pidió otra firma");
  assert.deepEqual(p.ventanas, []);
  assert.ok(s.orden.includes("account/language"), "la cuenta nueva guarda el idioma del sitio");
  assert.equal(apunte(), null, "contado, el voto deja de estar en camino");
  assert.equal(almacen.getItem("vr-eleccion"), null, "la elección en espera se cumplió");
  assert.deepEqual(notasDelVoto().map((n) => n.que).filter((q) => /asked|answered|request ready|signed|^open$|counted|shown/.test(q)),
    ["asked", "answered", "asked for a free vote", "request ready", "open", "signed", "counted", "shown"]);
});

test("con menos de 13 no se pide ninguna firma, no hay voto y no se dice por qué", async () => {
  await pedir("9");
  assert.equal(s.solicitudes.length, 0);
  assert.ok(dice().includes(EN.cuenta.edad.sinCuenta.texto));
  assert.doesNotMatch(dice(), /13|years old/);
  assert.equal(apunte(), null);
  // Ese navegador no ofrece abrir cuenta durante un día, tampoco con otra edad ni conectando.
  await tocar(T.unaFirma.votar);
  await contestar("40");
  assert.equal(s.solicitudes.length, 0);
  assert.ok(dice().includes(EN.cuenta.edad.sinCuenta.texto));
  await act(async () => { assert.equal(await w.connect(), null); });
  assert.equal(w.error, EN.cuenta.errores.pausa);
});

test("quien ya votó aquí conecta primero: ve su voto y no se le pide otro pago", async () => {
  await abrir();
  await tocar(T.unaFirma.yaTengo, 60);
  assert.equal(s.solicitudes.length, 1);
  assert.equal((s.solicitudes[0].que as { candidate?: string }).candidate, undefined, "se pidió un voto en vez de solo entrar");
  s.lector = "contado"; // su voto de antes, por este mismo candidato
  s.solicitudes[0].firmada = true;
  await espera(200);
  assert.equal(w.account, ANA);
  assert.match(dice(), /You've already used your vote here: it's with mango/);
  assert.ok(!boton(T.opciones.gratis("mango")), "ofrece repetir el mismo voto");
  assert.equal(s.solicitudes.length, 1);
  assert.equal(hoja().querySelector(".age-field"), null, "su edad ya va con la wallet");
  // Sale y vuelve: este navegador recuerda que ya se conectó una, no cuál.
  await act(async () => { await w.disconnect(); await respiro(80); });
  assert.equal(almacen.getItem("vr-ya-conecto"), "1");
  assert.ok(!Object.values(almacen).some((v) => String(v).includes(ANA)), "quedó su dirección en el navegador");
});

test("en otra temporada se pregunta la edad una vez, antes de votar, y nadie se quita años sin decirlo", async () => {
  s.sesion = ANA;
  s.toca = true;
  await cargar(150);
  await abrir();
  assert.match(dice(), new RegExp(EN.cuenta.edad.temporada));
  assert.ok(!boton(T.opciones.gratis("mango")), "se puede votar sin contestar");
  await contestar("16");
  assert.ok(dice().includes(EN.foro.errores.age_lower));
  assert.ok(boton(EN.cuenta.edad.corregir), "no se puede decir que la equivocada era la de antes");
  await escribir("31");
  assert.equal(boton(EN.cuenta.edad.corregir), undefined);
  await contestar("31");
  assert.deepEqual(s.edades, [{ years: 16, season: true }, { years: 31, season: true }]);
  assert.equal(hoja().querySelector(".age-field"), null);
  assert.ok(boton(T.opciones.gratis("mango")));
  assert.equal(p.window.document.activeElement?.textContent, T.opciones.gratis("mango"), "el foco se perdió");
  await cargar(150);
  await abrir();
  assert.equal(hoja().querySelector(".age-field"), null, "la volvió a preguntar en la misma temporada");
});

test("la edad se pide con números, y volver no deja nada a medias", async () => {
  await abrir();
  await tocar(T.unaFirma.votar);
  await contestar("diez");
  assert.equal(hoja().querySelector("[role=alert].sheet-error")!.textContent, EN.cuenta.edad.numero);
  assert.equal(hoja().querySelector(".age-field")!.getAttribute("aria-invalid"), "true");
  assert.equal(s.solicitudes.length, 0);
  assert.deepEqual(oido.oyo(), ["toca", "fallo"], "te toca, y eso no es una edad");
  await tocar(T.unaFirma.volver);
  assert.equal(p.window.document.activeElement, boton(T.unaFirma.votar), "el foco vuelve al botón");
});

test("cancelar la quita de Xaman, y se puede volver a intentar", async () => {
  await pedir();
  await tocar(T.firma.cancelar, 100);
  assert.equal(s.solicitudes[0].cancelada, true);
  assert.equal(apunte(), null);
  assert.match(dice(), /No vote was sent/);
  assert.equal(oido.oyo().at(-1), "vuelta", "lo dejó a propósito: ni fallo ni error");
  assert.equal(w.account, null);
  await tocar(T.unaFirma.votar);
  await contestar("30");
  assert.equal(s.solicitudes.length, 2);
});

test("a medio firmar, ni Escape ni un toque en el fondo cierran la hoja; la ✕ sí, y cancela", async () => {
  /** Lo que hace el navegador con Escape: avisa a la hoja, que puede frenarlo. */
  const escape = () => {
    const aviso = new p.window.Event("cancel", { cancelable: true });
    hoja().dispatchEvent(aviso);
    return aviso.defaultPrevented;
  };
  await abrir();
  assert.equal(escape(), false, "antes de pedir la firma, Escape cierra como siempre");
  await tocar(T.unaFirma.votar);
  await contestar("30");
  assert.ok(hoja().querySelector("a.button-link"), "la solicitud está lista");
  await act(async () => { hoja().click(); await respiro(60); });
  assert.equal(hoja().open, true, "el toque en el fondo cerró la hoja");
  assert.equal(escape(), true, "Escape habría cerrado la hoja");
  await espera(60);
  assert.ok(!s.solicitudes[0].cancelada, "la solicitud se canceló sola");
  assert.ok(boton(T.firma.cancelar), "sigue el botón que dice lo que hace");
  // En la región viva queda solo el estado: el enlace, el código y el botón van en su caja.
  const viva = hoja().querySelector("[role=status][aria-live]")!;
  assert.ok((viva.textContent ?? "").includes(T.recorrido.teToca), "el estado sigue en la región viva");
  assert.equal(viva.querySelector("a, button, img"), null);
  assert.deepEqual([...hoja().querySelectorAll(".sheet-firma > *")].map((e) => e.tagName), ["A", "SPAN", "P", "FIGURE", "BUTTON"]);
  // El `span` es el aviso de abrirla otra vez (components/AbrirXaman.tsx): vacío hasta que haga falta.
  assert.equal(hoja().querySelector(".sheet-firma > span")!.textContent, "");
  await act(async () => { hoja().querySelector<HTMLButtonElement>(".sheet-close")!.click(); await respiro(100); });
  assert.equal(hoja().open, false);
  assert.equal(s.solicitudes[0].cancelada, true, "cerrar con la ✕ no la quitó de Xaman");
});

test("si ya estaba abierta en Xaman no se pide otra: se sigue con esa, sin preguntar la edad otra vez", async () => {
  await pedir();
  s.solicitudes[0].vista = true;
  await tocar(T.firma.cancelar, 100);
  assert.match(dice(), /still open in Xaman/);
  assert.equal(oido.oyo().at(-1), "toca", "falta algo suyo, en Xaman");
  await tocar(T.unaFirma.votar, 100);
  assert.equal(hoja().querySelector(".age-field"), null);
  assert.equal(s.solicitudes.length, 1);
  s.solicitudes[0].firmada = true;
  s.lector = "contado";
  await espera(300);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
});

test("Xaman vuelve en otra pestaña: esa entra, abre la hoja sola y sigue el voto", async () => {
  await pedir();
  await otraPagina(250, () => { s.solicitudes[0].firmada = true; });
  assert.equal(s.solicitudes[0].usada, true, "la sesión la abre la pestaña nueva");
  assert.equal(w.account, ANA);
  assert.equal(hoja().open, true, "la hoja no se abrió sola");
  assert.match(dice(), /Signed!/);
  s.lector = "contado";
  await espera(250);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(s.solicitudes.length, 1);
});

test("la página recargada antes de firmar sigue pendiente, y al firmar entra", async () => {
  await pedir();
  await otraPagina(400); // más que las vueltas con las que se espera una entrada sin voto
  assert.equal(w.account, null);
  s.solicitudes[0].firmada = true;
  s.lector = "contado";
  await espera(400);
  assert.equal(w.account, ANA);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
});

test("tras recargar sin firmar, volver a abrir su hoja enseña la misma solicitud, sin preguntar la edad", async () => {
  await pedir();
  await otraPagina(60);
  await abrir();
  await espera(60);
  assert.equal(hoja().querySelector<HTMLAnchorElement>("a.button-link")?.href, "https://xumm.app/sign/s1");
  assert.equal(hoja().querySelector(".age-field"), null);
  assert.equal(s.solicitudes.length, 1);
  s.solicitudes[0].firmada = true;
  s.lector = "contado";
  await espera(300);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
});

test("si la otra pestaña abrió la sesión primero, esta sigue el voto y entra con la misma", async () => {
  await pedir();
  Object.assign(s.solicitudes[0], { firmada: true, usada: true });
  s.sesion = ANA;
  s.lector = "contado";
  await espera(300);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(w.account, ANA);
  assert.doesNotMatch(dice(), /failed|couldn't/i);
});

test("el equipo vota, pero con esa firma no se abre su cuenta, y se le dice", async () => {
  s.equipo = true;
  await pedir();
  s.solicitudes[0].firmada = true;
  s.lector = "contado";
  await espera(300);
  assert.equal(w.account, null);
  assert.match(dice(), new RegExp(T.titulo.confirmado), "su voto cuenta igual");
  assert.ok(dice().includes(EN.foro.errores.team_sign_in));
  assert.equal(s.solicitudes.length, 1);
});

test("una wallet que ya había votado aquí: se dice claro, y queda dentro para ver su voto", async () => {
  await pedir();
  s.solicitudes[0].firmada = true;
  s.lector = "underpaid";
  await espera(300);
  assert.ok(dice().includes(T.unaFirma.yaUsado));
  assert.deepEqual(oido.oyo().slice(-2), ["camino", "fallo"], "se firmó y no contó: nunca suena a éxito");
  assert.doesNotMatch(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(w.account, ANA);
});

test("si el lector lee el pago antes de que la cuenta esté abierta, se espera y el voto cuenta", async () => {
  await pedir();
  s.solicitudes[0].firmada = true;
  s.lector = "no_account";
  await espera(250);
  assert.match(dice(), /Signed!/);
  assert.ok(!dice().includes(EN.voto.rechazos.no_account), "se dio por perdido un voto que ya iba a contar");
  s.lector = "contado";
  await espera(250);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(s.solicitudes.length, 1);
});

test("si nadie abre la cuenta, se dice por qué el voto espera y cómo hacer que cuente", async () => {
  const antes = RITMO.cuenta;
  RITMO.cuenta = 60;
  s.equipo = true; // con esta firma no se abre su sesión
  await pedir();
  s.solicitudes[0].firmada = true;
  s.lector = "no_account";
  await espera(350);
  assert.ok(dice().includes(EN.voto.rechazos.no_account));
  RITMO.cuenta = antes;
});

test("si el servidor no contesta al pedirla, se dice y no queda nada en camino", async () => {
  s.falla["sign-in/vote"] = [503, "xaman_unavailable"];
  await pedir();
  assert.ok(dice().includes(EN.foro.errores.xaman_unavailable));
  assert.equal(oido.oyo().at(-1), "error");
  assert.equal(apunte(), null);
  s.falla = {};
  // Y si falla un momento mientras se espera, se sigue preguntando.
  await tocar(T.unaFirma.votar);
  await contestar("30");
  s.solicitudes[0].firmada = true;
  s.falla["sign-in/wallet/check"] = [503, "chain_unavailable"];
  await espera(100);
  assert.equal(w.account, null);
  s.falla = {};
  s.lector = "contado";
  await espera(300);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
});

test("quien entra aparte con una a medias no acaba con dos pagos del mismo voto", async () => {
  await pedir();
  const nota = almacen.getItem("vr-solicitud:voto")!;
  await tocar(T.firma.cancelar, 100);
  Object.assign(s.solicitudes[0], { cancelada: false }); // sigue viva en su teléfono, pedida en otra pestaña
  almacen.setItem("vr-solicitud:voto", nota);
  await tocar(T.unaFirma.yaTengo, 60);
  s.solicitudes[1].firmada = true;
  await espera(150);
  assert.equal(w.account, ANA);
  const votar = (candidate: string) => w.connector.signVote(
    { chain: w.chain, projectAccount: "rProyecto", galaxy: "flavors", topic: "best-fruit", candidate, amount: 1 });
  let r!: Awaited<ReturnType<typeof votar>>;
  await act(async () => {
    const mismo = votar("mango");
    await respiro(40);
    assert.equal(s.solicitudes.length, 2, "pidió otro pago del mismo voto");
    s.solicitudes[0].firmada = true;
    r = await mismo;
  });
  assert.equal(r.txid, "AB12");
  assert.equal(s.solicitudes[0].usada, undefined, "ya estaba dentro: por ese voto solo se pregunta");
});

test("a la solicitud se le acabó el tiempo: se dice así, no que la persona la canceló", async () => {
  await pedir();
  s.solicitudes[0].vencida = true;
  await espera(150);
  assert.ok(dice().includes(EN.wallet.errores.tarda_firma), dice());
  assert.equal(oido.oyo().at(-1), "fallo");
  assert.equal(apunte(), null);
  // Se puede volver a intentar.
  await tocar(T.unaFirma.votar);
  await contestar("30");
  assert.equal(s.solicitudes.length, 2);
});

test("una respuesta que no se entiende no suelta el voto: se sigue preguntando y no se pide otro pago", async () => {
  await pedir();
  s.falla["sign-in/wallet/check"] = [504, ""]; // la página de error de quien aloja el sitio
  await espera(120);
  assert.ok(boton(T.firma.cancelar), "dejó de esperar");
  assert.ok(apunte(), "se perdió el apunte de un pago vivo");
  s.solicitudes[0].firmada = true;
  s.falla = {};
  s.lector = "contado";
  await espera(300);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(s.solicitudes.length, 1);
});

test("al volver, esa misma respuesta tampoco pierde el voto ya firmado", async () => {
  await pedir();
  await otraPagina(120, () => { s.solicitudes[0].firmada = true; s.falla["sign-in/wallet/check"] = [504, ""]; });
  assert.ok(apunte());
  assert.equal(w.error, "");
  s.falla = {};
  s.lector = "contado";
  await espera(350);
  assert.equal(w.account, ANA);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
});

test("la otra pestaña terminó el voto y quitó el apunte: la que esperaba también lo confirma", async () => {
  await pedir();
  Object.assign(s.solicitudes[0], { firmada: true, usada: true });
  s.sesion = ANA;
  s.lector = "contado";
  almacen.removeItem("vr-solicitud:voto");
  await espera(350);
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(w.account, ANA);
});

test("si la firmó otra wallet, a quien entra después no se le da por suyo", async () => {
  await pedir();
  s.solicitudes[0].vista = true;
  await tocar(T.firma.cancelar, 100); // sigue abierta en el teléfono de la primera persona
  s.quien = LEO;
  await tocar(T.unaFirma.yaTengo, 60);
  s.solicitudes[1].firmada = true;
  await espera(150);
  assert.equal(w.account, LEO);
  Object.assign(s.solicitudes[0], { firmada: true, quien: ANA });
  s.lector = "contado";
  const suyo = w.connector.signVote({ chain: w.chain, projectAccount: "rProyecto", galaxy: "flavors", topic: "best-fruit", candidate: "mango", amount: 1 });
  await espera(80);
  assert.equal(s.solicitudes.length, 3, "se le dio por suyo el voto de otra persona");
  await act(async () => { s.solicitudes[2].firmada = true; assert.equal((await suyo).before, undefined); });
});

test("el equipo cierra la hoja y vuelve: se espera a su voto, sin pedir otro ni dar una fiesta que no es", async () => {
  s.equipo = true;
  await pedir();
  s.solicitudes[0].firmada = true;
  await espera();
  assert.match(dice(), /Signed!/);
  await act(async () => { hoja().close(); await respiro(60); });
  await abrir();
  await tocar(T.unaFirma.votar);
  await contestar("30");
  assert.equal(s.solicitudes.length, 1, "pidió otro pago");
  assert.ok(dice().includes(T.anterior.espera));
  s.lector = "contado";
  await espera(300);
  assert.doesNotMatch(dice(), new RegExp(T.titulo.confirmado));
  assert.ok(boton(T.unaFirma.votar), "la hoja vuelve a servir");
});

test("con otro candidato abierto, enterarse del voto anterior no cambia la hoja de candidato", async () => {
  await pedir();
  s.solicitudes[0].vista = true;
  await tocar(T.firma.cancelar, 100);
  await act(async () => { hoja().close(); await respiro(60); });
  s.solicitudes[0].firmada = true;
  await act(async () => { [...caja.querySelectorAll<HTMLButtonElement>(".arena button")].filter((b) => b.textContent === EN.voto.mesa.votar)[1].click(); await respiro(60); });
  await tocar(T.unaFirma.votar);
  await contestar("30");
  assert.equal(w.account, ANA);
  assert.match(dice(), /Vote for avocado/);
  s.lector = "contado";
  await espera(300);
  assert.match(dice(), /Vote for avocado/);
  assert.ok(!dice().includes(T.anterior.buscando), "se quedó esperando para siempre");
  assert.equal(s.solicitudes.length, 1);
});

test("votando desde la hoja de la barra, la mesa de la página no abre otra encima", async () => {
  avisarHoja("barra", true);
  try {
    let r!: ReturnType<typeof w.voteIn>;
    await act(async () => {
      r = w.voteIn({ chain: w.chain, projectAccount: "rProyecto", galaxy: "flavors", topic: "best-fruit", candidate: "mango", amount: 1 }, 30);
      await respiro(40);
      s.solicitudes[0].firmada = true;
      await respiro(120);
    });
    assert.equal((await r).txid, "AB12");
    assert.equal(w.account, ANA);
    assert.equal(hoja().open, false);
  } finally {
    avisarHoja("barra", false);
  }
});

test("con el servidor de antes, o apagado, siguen las dos firmas", async () => {
  s.votaAlEntrar = false;
  await cargar();
  await abrir();
  assert.equal(w.votesIn, false);
  assert.equal(boton(T.unaFirma.votar), undefined);
  assert.ok(boton(T.conectar.conectarXaman));
});

test("quien ya entró no lo ve: vota como siempre", async () => {
  s.sesion = ANA;
  await cargar(150);
  await abrir();
  assert.equal(w.votesIn, false);
  assert.equal(boton(T.unaFirma.votar), undefined);
  assert.ok(boton(T.opciones.gratis("mango")));
});

test("si al volver la página está en otro idioma, el voto firmado es el mismo y se celebra", async () => {
  // Quien ya tenía cuenta en español y vota en /en: al abrirse su sesión el sitio pasa a /es.
  await pedir();
  await otraPagina(250, () => { p.window.history.replaceState(null, "", "/es"); s.solicitudes[0].firmada = true; s.lector = "contado"; });
  p.window.history.replaceState(null, "", "/en");
  assert.match(dice(), new RegExp(T.titulo.confirmado));
  assert.equal(s.solicitudes.length, 1);
});

test("si el servidor no contestó al llegar, se le pregunta otra vez: vuelve la firma única", async () => {
  w.connector.viaServidor?.(false);
  s.falla.me = [503, "no_server"];
  await cargar();
  assert.equal(w.votesIn, false);
  s.falla = {};
  p.window.dispatchEvent(new p.window.Event("focus"));
  await espera();
  assert.equal(w.votesIn, true, "sigue pidiendo dos firmas");
  await abrir();
  assert.ok(boton(T.unaFirma.votar));
});

test("y quien ya había entrado vuelve a verse dentro, sin tocar nada ni firmar otra vez", async () => {
  Object.assign(SIN_SABER, { cada: 40 });
  w.connector.viaServidor?.(false);
  s.sesion = ANA;
  s.falla.me = [429, "slow_down"];
  await cargar();
  assert.equal(w.account, null);
  s.falla = {};
  await espera(200);
  assert.equal(w.account, ANA);
  assert.equal(w.member?.address, ANA);
  assert.equal(s.solicitudes.length, 0);
  // En cuanto contesta, ya no se le pregunta más.
  s.orden = [];
  await espera(150);
  assert.equal(s.orden.filter((r) => r === "me").length, 0);
});

test("borrar la cuenta quita de Xaman el voto que seguía sin firmar", async () => {
  s.sesion = ANA;
  await cargar(150);
  await abrir();
  await tocar(T.opciones.gratis("mango"));
  assert.equal(s.solicitudes.length, 1);
  s.orden = [];
  const borrar = EN.cuenta.borrar;
  await act(async () => { caja.querySelector<HTMLButtonElement>(".account-chip")!.click(); await respiro(60); });
  await tocar(borrar.boton, 40, caja);
  // Borrar la cuenta pregunta en la hoja de confirmar, la misma de todo el sitio (lib/confirmar.ts).
  await tocar(borrar.confirmar, 100, caja.querySelector(".confirm-sheet")!);
  const cancela = s.orden.indexOf("wallet-requests/cancel");
  assert.ok(cancela >= 0, "la solicitud se quedó viva en Xaman");
  assert.ok(cancela < s.orden.indexOf("account"), "se cancela con la sesión todavía abierta");
  if (boton(T.firma.cancelar)) await tocar(T.firma.cancelar, 100); // que nadie siga esperando
});
