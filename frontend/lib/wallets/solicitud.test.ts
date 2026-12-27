import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import {
  cancelarSueltas, enCamino, leerEstado, MINUTOS_DE_VIDA, olvidar, pedirFirma, revisarVencidas, soltarApuntes, TOPES, vencidasPorRevisar,
  type Opciones, type Payloads, type Pedido,
} from "./solicitud.ts";
import { NO_ENTRO, type Resultado } from "../veredicto.ts";

// Un Xaman de mentira: guarda cada solicitud y lo que la persona hizo con ella.
type Vida = "abierta" | "firmada" | "rechazada" | "cancelada" | "vencida";
type Solicitud = { vida: Vida; txid?: string; enElTelefono?: boolean; cuerpo: { txjson: Record<string, unknown>; options: Record<string, unknown> } };

const { window } = new JSDOM("", { url: "https://voteranking.example/en", pretendToBeVisual: true });
Object.assign(globalThis, { window, document: window.document, localStorage: window.localStorage });
Object.assign(TOPES, { preparar: 60, pregunta: 40, cada: 15, retomar: 5, gracia: 0, abandono: 250 });
const respiro = (ms = 10) => new Promise((r) => setTimeout(r, ms));

function xaman() {
  const todas = new Map<string, Solicitud>();
  const avisos = new Map<string, (e: { data: Record<string, unknown> }) => unknown>();
  const x = {
    todas,
    vivas: () => [...todas.values()].filter((s) => s.vida === "abierta").length,
    sinRed: false,
    demora: 0,
    /** La persona firma en su teléfono. `avisa: false`: la pestaña dormía y el mensaje se perdió. */
    firmar(uuid: string, avisa = true) {
      Object.assign(todas.get(uuid)!, { vida: "firmada", txid: `TX-${uuid}` });
      if (avisa) avisos.get(uuid)?.({ data: { signed: true, txid: `TX-${uuid}` } });
    },
    api: {
      async create(cuerpo) {
        if (x.demora) await respiro(x.demora);
        const uuid = `u${todas.size + 1}`;
        todas.set(uuid, { vida: "abierta", cuerpo: cuerpo as Solicitud["cuerpo"] });
        return { uuid, next: { always: `https://xumm.app/sign/${uuid}` }, refs: { qr_png: "qr" }, pushed: true };
      },
      async get(uuid) {
        if (x.sinRed) throw new Error("sin red");
        const s = todas.get(uuid);
        return s ? {
          meta: { signed: s.vida === "firmada", resolved: s.vida === "firmada" || s.vida === "rechazada", cancelled: s.vida === "cancelada", expired: s.vida === "vencida" },
          response: { txid: s.txid ?? null, hex: null },
        } : null;
      },
      async cancel(uuid) {
        if (x.sinRed) throw new Error("sin red");
        const s = todas.get(uuid)!;
        if (s.vida !== "abierta" || s.enElTelefono) return { result: { cancelled: false, reason: "ALREADY_OPENED" } };
        s.vida = "cancelada";
        return { result: { cancelled: true, reason: "OK" } };
      },
      async subscribe(uuid, aviso) {
        avisos.set(uuid, aviso);
        return { resolve: () => avisos.delete(uuid) };
      },
    } satisfies Payloads,
  };
  return x;
}

const voto = (candidate = "mango", monto = 1): Pedido => ({
  tx: { TransactionType: "Payment", Amount: String(monto), k: candidate }, red: "TESTNET", cuenta: "rAna",
  ranura: "voto", voto: { galaxy: "flavors", topic: "best-fruit", candidate, move: false }, monto,
});
const otroTema = (): Pedido => ({ ...voto("zeus"), voto: { galaxy: "classical-culture", topic: "greatest-ancient-wonder", candidate: "zeus", move: false } });
const pedir = (x: ReturnType<typeof xaman>, que = voto(), opciones: Opciones = {}) => pedirFirma(x.api, que, opciones);

beforeEach(() => { olvidar("voto"); olvidar("apoyo"); });

test("firma normal: se muestra, se firma y queda apuntada hasta el veredicto", async () => {
  const x = xaman();
  let enlace = "";
  const firma = pedir(x, voto(), { alPedir: (a) => { enlace = a.link; } });
  await respiro();
  assert.equal(enlace, "https://xumm.app/sign/u1");
  assert.deepEqual(x.todas.get("u1")!.cuerpo.options, { force_network: "TESTNET", expire: MINUTOS_DE_VIDA });
  x.firmar("u1");
  assert.deepEqual(await firma, { signed: true, txid: "TX-u1", hex: undefined });
  assert.equal(enCamino("voto")?.uuid, "u1");
});

test("si se sabe adónde volver, Xaman lo recibe con la solicitud", async () => {
  const x = xaman();
  const pagina = "https://voteranking.example/en/topic/best-fruit";
  void pedir(x, { ...voto(), regreso: { app: pagina, web: pagina } });
  await respiro();
  assert.deepEqual(x.todas.get("u1")!.cuerpo.options.return_url, { app: pagina, web: pagina });
  x.firmar("u1");
});

test("retomar cuando otra pestaña ya lo terminó no es una cancelación", async () => {
  const x = xaman();
  assert.deepEqual(await pedir(x, voto(), { soloRetomar: true }), { signed: false, nothing: true });
  assert.equal(x.todas.size, 0);
});

test("al volver a una página nueva, que Xaman no conteste no es un error si el lector ya cuenta el voto", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.sinRed = true;
  x.firmar("u1", false);
  const porque: string[] = [];
  const firma = await pedir(x, voto(), { soloRetomar: true, visto: async () => "TX-LECTOR", alNoSaber: (p) => porque.push(p) });
  assert.deepEqual(firma, { signed: true, txid: "TX-LECTOR" });
  assert.deepEqual(porque, ["no answer"]);
  x.sinRed = false; // la pestaña de antes también termina
});

test("al volver, si Xaman tarda en contestar se le pregunta otra vez, y si sigue callado se espera la misma solicitud", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.sinRed = true;
  x.firmar("u1", false);
  setTimeout(() => { x.sinRed = false; }, 8);
  assert.equal((await pedir(x, voto(), { soloRetomar: true })).txid, "TX-u1");

  olvidar("voto");
  const y = xaman();
  void pedir(y);
  await respiro();
  y.sinRed = true;
  let ensenada = 0;
  const firma = pedir(y, voto(), { soloRetomar: true, alPedir: () => { ensenada += 1; } });
  await respiro(60);
  assert.equal(ensenada, 1, "se enseña la misma, sin dar un error");
  y.firmar("u1", false);
  y.sinRed = false;
  assert.equal((await firma).txid, "TX-u1");
  assert.equal(y.todas.size, 1, "nunca se crea otra");
});

test("si algo se mueve a media pregunta, se vuelve a preguntar: esa respuesta pudo salir antes", async () => {
  const x = xaman();
  let ya = 0;
  let avisar: (e: { data: Record<string, unknown> }) => unknown = () => {};
  let firmada = false;
  const abierta = { meta: { signed: false } };
  const api: Payloads = {
    ...x.api,
    // De memoria, y despacio: contesta lo que sabía cuando se le preguntó.
    get: async () => { await respiro(25); return abierta; },
    getNow: async () => { ya += 1; return firmada ? { meta: { signed: true }, response: { txid: "TX" } } : abierta; },
    subscribe: async (_uuid, aviso) => { avisar = aviso; return { resolve() {} }; },
  };
  const firma = pedirFirma(api, voto());
  await respiro(20); // la primera vuelta ya salió y no ha llegado
  firmada = true;
  avisar({ data: { moved: true } });
  assert.deepEqual(await firma, { signed: true, txid: "TX", hex: undefined });
  assert.equal(ya, 1);
});

test("la pestaña dormía y el aviso se perdió: al preguntar, el voto aparece", async () => {
  const x = xaman();
  const firma = pedir(x);
  await respiro();
  x.firmar("u1", false);
  assert.equal((await firma).txid, "TX-u1");
});

test("si Xaman no contesta pero el lector ya cuenta el voto, la espera termina", async () => {
  const x = xaman();
  const firma = pedir(x, voto(), { visto: async () => (x.sinRed ? "TX-LECTOR" : null) });
  await respiro();
  x.sinRed = true;
  assert.deepEqual(await firma, { signed: true, txid: "TX-LECTOR" });
});

test("rechazarla o que venza en Xaman termina la espera", async () => {
  for (const vida of ["rechazada", "vencida"] as const) {
    const x = xaman();
    const firma = pedir(x);
    await respiro();
    x.todas.get("u1")!.vida = vida;
    assert.equal((await firma).signed, false);
    assert.equal(enCamino("voto"), null);
  }
});

test("cancelar aquí también la cancela en Xaman", async () => {
  const x = xaman();
  const corte = new AbortController();
  const firma = pedir(x, voto(), { corte: corte.signal });
  await respiro();
  corte.abort();
  assert.deepEqual(await firma, { signed: false });
  assert.equal(x.vivas(), 0);
  assert.equal(enCamino("voto"), null);
});

test("cancelar justo cuando ya se firmó: el voto cuenta, no se pierde", async () => {
  const x = xaman();
  const corte = new AbortController();
  const firma = pedir(x, voto(), { corte: corte.signal });
  await respiro();
  x.firmar("u1", false);
  corte.abort();
  assert.equal((await firma).txid, "TX-u1");
});

test("abierta en el teléfono no se puede cancelar: se avisa, y reintentar retoma esa misma", async () => {
  const x = xaman();
  const corte = new AbortController();
  const primera = pedir(x, voto(), { corte: corte.signal });
  await respiro();
  x.todas.get("u1")!.enElTelefono = true;
  corte.abort();
  assert.deepEqual(await primera, { signed: false, open: true });
  // Otro candidato: no se crea una segunda.
  await assert.rejects(pedir(x, voto("avocado")), { code: "sigue_abierta" });
  // El mismo: se sigue con la que hay.
  const segunda = pedir(x);
  await respiro();
  x.firmar("u1");
  assert.equal((await segunda).txid, "TX-u1");
  assert.equal(x.todas.size, 1);
});

test("un voto firmado con la pestaña perdida no se pide dos veces", async () => {
  const x = xaman();
  void pedir(x); // la página se recarga aquí: nadie vio el final
  await respiro();
  x.sinRed = true;
  x.firmar("u1", false);
  await assert.rejects(pedir(x), { code: "sin_revisar" }, "sin poder revisar no se crea otra");
  assert.equal(x.todas.size, 1);
  x.sinRed = false;
  const otra = await pedir(x);
  assert.equal(otra.txid, "TX-u1");
  assert.equal(otra.before, undefined);
  // Y si se pide para otro candidato, se dice cuál fue el que entró.
  const distinto = await pedir(x, voto("avocado"));
  assert.equal(distinto.before?.target?.candidate, "mango");
  assert.equal(x.todas.size, 1);
});

test("cambiar de candidato cancela la anterior: nunca dos vivas", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  const nueva = pedir(x, voto("avocado"));
  await respiro(30);
  assert.equal(x.vivas(), 1);
  x.firmar("u2");
  assert.equal((await nueva).txid, "TX-u2");
});

test("preparar tiene tope, y la solicitud que llega tarde se cancela antes de crear otra", async () => {
  const x = xaman();
  x.demora = 100;
  await assert.rejects(pedir(x), { code: "tarda" });
  x.demora = 0;
  const segunda = pedir(x); // la primera todavía no llega: espera a que se limpie
  await respiro(70);
  assert.equal(x.todas.get("u1")!.vida, "cancelada");
  assert.equal(x.vivas(), 1);
  x.firmar("u2");
  assert.equal((await segunda).txid, "TX-u2");
});

test("si la primera nunca contesta, se puede volver a intentar pasado un rato, y si llega al fin se cancela", async () => {
  const x = xaman();
  x.demora = 420;
  await assert.rejects(pedir(x), { code: "tarda" });
  x.demora = 0;
  await assert.rejects(pedir(x), { code: "tarda" }, "todavía puede llegar: no se crea otra");
  await respiro(260);
  const otra = pedir(x);
  await respiro();
  assert.equal(x.todas.size, 1);
  await respiro(150); // aquí llega la primera
  assert.equal(x.vivas(), 1);
  x.firmar("u1");
  assert.equal((await otra).txid, "TX-u1");
});

test("se puede cancelar mientras se prepara, y tampoco queda una suelta", async () => {
  const x = xaman();
  x.demora = 40;
  const corte = new AbortController();
  const firma = pedir(x, voto(), { corte: corte.signal });
  await respiro();
  corte.abort();
  assert.deepEqual(await firma, { signed: false });
  await respiro(60);
  assert.equal(x.todas.get("u1")!.vida, "cancelada");
  assert.equal(enCamino("voto"), null);
});

test("vencida hace rato y sin respuesta, no bloquea para siempre", async () => {
  const x = xaman();
  localStorage.setItem("vr-solicitud:voto", JSON.stringify({
    uuid: "perdida", cuenta: "rAna", tx: "{}", aviso: { link: "", pushed: false }, desde: Date.now() - (MINUTOS_DE_VIDA + 1) * 60_000, monto: 1,
  }));
  const firma = pedir(x);
  await respiro();
  x.firmar("u1");
  assert.equal((await firma).txid, "TX-u1");
});

test("retomar nunca crea una solicitud nueva", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.todas.get("u1")!.vida = "rechazada";
  assert.deepEqual(await pedir(x, voto(), { soloRetomar: true }), { signed: false });
  assert.equal(x.todas.size, 1);
});

test("un voto firmado hace horas no pasa por el de hoy", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.firmar("u1", false);
  const viejo = { ...enCamino("voto")!, desde: Date.now() - 2 * 3_600_000 };
  localStorage.setItem("vr-solicitud:voto", JSON.stringify(viejo));
  const hoy = pedir(x);
  await respiro();
  x.firmar("u2");
  assert.equal((await hoy).txid, "TX-u2");
});

const guardado = () => localStorage.getItem("vr-solicitud:voto") ?? "";
/** Hace vieja la solicitud apuntada. */
const envejecer = (minutos: number) =>
  localStorage.setItem("vr-solicitud:voto", JSON.stringify({ ...enCamino("voto")!, desde: Date.now() - minutos * 60_000 }));

test("al salir no quedan ni la wallet ni el candidato, y la solicitud se cancela", async () => {
  const x = xaman();
  const primera = pedir(x);
  await respiro();
  assert.match(guardado(), /rAna.*mango/);
  const sueltas = soltarApuntes(null);
  assert.doesNotMatch(guardado(), /rAna|mango|sign\//, "enseguida, sin esperar a Xaman");
  await cancelarSueltas(x.api, sueltas);
  assert.equal(guardado(), "");
  assert.equal(x.vivas(), 0);
  assert.equal((await primera).signed, false);
});

test("un pago firmado que ya no puede entrar deja firmar otro; si todavía puede, no", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.firmar("u1", false);
  const preguntas: [string, number | null][] = [];
  let fin: Resultado | null = null;
  const resuelto = async (tx: string, limite: number | null) => { preguntas.push([tx, limite]); return fin; };
  for (const que of [voto(), voto("avocado"), otroTema()]) {
    assert.equal((await pedir(x, que, { resuelto })).txid, "TX-u1", "sin saberlo, sigue siendo el mismo pago");
  }
  assert.equal((await pedir(x, voto(), { resuelto: async () => { throw new Error("sin red"); } })).txid, "TX-u1");
  assert.equal(x.todas.size, 1);
  assert.deepEqual(preguntas[0], ["TX-u1", null]);
  fin = NO_ENTRO;
  assert.equal((await pedir(x, voto(), { resuelto, soloRetomar: true })).txid, "TX-u1", "retomar nunca pide otra");
  const nueva = pedir(x, voto("avocado"), { resuelto });
  await respiro();
  x.firmar("u2");
  const r = await nueva;
  assert.deepEqual([r.txid, r.before], ["TX-u2", undefined]);
});

test("un voto anterior ya contado no estorba en otro tema, y en el mismo no se paga dos veces", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.firmar("u1", false);
  const resuelto = async () => ({ accepted: true, candidate: "mango" }) as Resultado;
  assert.equal((await pedir(x, voto("avocado"), { resuelto })).before?.target?.candidate, "mango");
  assert.equal(x.todas.size, 1);
  const nueva = pedir(x, otroTema(), { resuelto });
  await respiro();
  x.firmar("u2");
  assert.equal((await nueva).txid, "TX-u2");
});

test("salir justo después de firmar no hace pagar dos veces al volver", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.firmar("u1", false);
  await cancelarSueltas(x.api, soltarApuntes(null));
  assert.doesNotMatch(guardado(), /rAna|mango/);
  const otra = await pedir(x);
  assert.equal(otra.txid, "TX-u1");
  assert.ok(otra.before, "se dice que era un voto anterior");
  assert.equal(x.todas.size, 1);
});

test("lo que dejó otra persona no bloquea a quien entra después", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  soltarApuntes("rLeo");
  assert.doesNotMatch(guardado(), /rAna|mango/);
  x.todas.delete("u1"); // la wallet nueva no puede ver la solicitud ajena
  const nueva = pedir(x, { ...voto(), cuenta: "rLeo" });
  await respiro();
  x.firmar("u1");
  assert.equal((await nueva).txid, "TX-u1");
});

test("lo propio no se toca al volver a entrar con la misma wallet", async () => {
  const x = xaman();
  const primera = pedir(x);
  await respiro();
  assert.deepEqual(soltarApuntes("rAna"), []);
  assert.match(guardado(), /rAna.*mango/);
  x.todas.get("u1")!.vida = "rechazada";
  await primera;
});

test("al cargar, una vencida se borra; si se firmó, solo cuando el lector ya la cuenta", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  assert.deepEqual(vencidasPorRevisar("rAna"), [], "todavía viva: se queda");
  x.firmar("u1", false);
  await respiro(30);
  envejecer(20);
  const vencidas = vencidasPorRevisar("rAna");
  await revisarVencidas(x.api, vencidas, async () => false);
  assert.notEqual(guardado(), "", "el lector no la ve: no se pierde");
  await revisarVencidas(x.api, vencidas, async (tx) => tx === "TX-u1");
  assert.equal(guardado(), "");
});

test("una vencida sin firmar, de otra wallet o de hace más de una hora se borra al cargar", async () => {
  const x = xaman();
  void pedir(x);
  await respiro();
  x.todas.get("u1")!.vida = "vencida";
  const suya = { ...enCamino("voto")! };
  const poner = (minutos: number) =>
    localStorage.setItem("vr-solicitud:voto", JSON.stringify({ ...suya, desde: Date.now() - minutos * 60_000 }));
  poner(20);
  await revisarVencidas(x.api, vencidasPorRevisar("rAna"), async () => false);
  assert.equal(guardado(), "");
  poner(20);
  assert.deepEqual(vencidasPorRevisar(null), []);
  assert.equal(guardado(), "", "sin nadie dentro no hace falta preguntar");
  poner(90);
  assert.deepEqual(vencidasPorRevisar("rAna"), []);
  assert.equal(guardado(), "");
});

test("lo que no se entiende de Xaman no se toma por firmado ni por cerrado", () => {
  assert.equal(leerEstado(null).estado, "no_se_sabe");
  assert.equal(leerEstado({ meta: {} }).estado, "abierta");
  assert.equal(leerEstado({ meta: { resolved: true, signed: false } }).estado, "cerrada");
  assert.equal(leerEstado({ meta: { signed: true, expired: true } }).estado, "firmada");
  const enviada = (dispatched_to: string) => leerEstado({ meta: { signed: true }, response: { dispatched_result: "terQUEUED", dispatched_to } });
  assert.equal((enviada("wss://prueba.example/ws?k=1") as { servidor?: string }).servidor, "prueba.example");
  assert.equal("servidor" in enviada("no es una dirección"), false);
});
