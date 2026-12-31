// La espera a Xaman en un navegador de verdad (docs/FIRMA_EN_XAMAN.md): la
// pestaña que se queda esperando, la que se duerme, cancelar, el tope de tiempo
// y recargar a media firma. Como cuenta.test.ts, usa la librería de Xaman de
// verdad con un Xaman de mentira, y el mismo sitio compilado con su clave.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { abrirMenu } from "../navegador/menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3191;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = "/en/topic/most-powerful";
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const PROYECTO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" };

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  mkdirSync(CAPTURAS, { recursive: true });
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en`, { redirect: "manual" })).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); servidor?.kill(); });

const jwt = (sub: string) => {
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const ahora = Math.floor(Date.now() / 1000);
  return `${parte({ alg: "RS256" })}.${parte({ sub, iat: ahora, exp: ahora + 86_400, network_type: "TESTNET" })}.firma`;
};

type Solicitud = {
  txid: string | null; cancelada: boolean; candidato: string;
  /** La persona ya la abrió en su Xaman. */
  vista?: boolean;
  /** Lo que contestó la red al recibir el pago. */
  red?: string;
  /** Firmada, pero el lector todavía no la ve. */
  enCamino?: boolean;
  /** El pago firmado, si la prueba necesita hasta qué ledger puede entrar. */
  hex?: string;
};
type Mundo = { dentro: boolean; ventanas: URL[]; recibidos: string[]; solicitudes: Solicitud[]; votos: Solicitud[]
  /** El lugar que dice el lector para el voto. */
  lugar: number;
  /** Con qué cuenta quedó firmado el voto, si el lector lo dice. */
  cuenta?: string;
  /** Hasta qué ledger dice el lector que ya leyó. */
  leido?: number;
};

/** Un celular (o una computadora) con su Xaman y su servidor de mentira. */
async function visita({ dentro = false, celular = true, edad = "adult" as string | null } = {}) {
  const m: Mundo = { dentro, ventanas: [], recibidos: [], solicitudes: [], votos: [], lugar: 3 };
  const contexto = await navegador!.newContext({
    locale: "en-US", reducedMotion: "reduce",
    ...(celular ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 860 } }),
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  if (dentro) {
    await contexto.addInitScript((c) => {
      if (!sessionStorage.getItem("lista")) localStorage.setItem("XummPkceJwt", c);
      sessionStorage.setItem("lista", "sí");
    }, JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }));
  }
  const miembro = () => (m.dentro ? {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: edad,
    votes_hidden: false, tastes: [], language: "en",
  } : null);
  let retos = 0;
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return ruta.fulfill({ json: { member: miembro(), account: { single_signature: true, pay_permit: true, owner_votes: true } } });
    }
    if (camino === "sign-in/receipt/challenge") {
      retos += 1;
      return ruta.fulfill({ json: { nonce: `reto-${retos}`, expires_at: new Date(Date.now() + 600_000).toISOString() } });
    }
    if (camino === "sign-in/receipt") {
      m.recibidos.push(ruta.request().postDataJSON().nonce);
      m.dentro = true;
      return ruta.fulfill({ json: { member: miembro() } });
    }
    if (camino === "account/votes/most-powerful") {
      const v = m.votos[0];
      return ruta.fulfill({ json: {
        votes: m.votos.length, paid_votes: 0, max_paid_votes: 10, next_cost_drops: v ? 1000 : 0, season: 1,
        free_vote: v ? { candidate: v.candidato, cast_at: Math.floor(Date.now() / 1000), can_move_at: Math.floor(Date.now() / 1000) + 600 } : null,
        by_candidate: v ? [{ candidate: v.candidato, votes: 1, free: true, last_tx: v.txid }] : [],
      } });
    }
    return ruta.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  // El lector, para el veredicto del pago.
  await contexto.route("http://localhost:8000/**", (ruta) => {
    const camino = new URL(ruta.request().url()).pathname;
    if (!camino.startsWith("/votes/")) return ruta.fulfill({ status: 503, headers: CORS, json: {} }); // lo demás, como si no hubiera lector
    const tx = camino.split("/").at(-1);
    const s = m.solicitudes.find((x) => x.txid === tx);
    const visto = s && !s.enCamino;
    if (visto && !m.votos.includes(s)) m.votos.push(s);
    return ruta.fulfill({ headers: CORS, json: visto ? {
      found: true, accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0,
      candidate: s.candidato, position: m.lugar, rank: m.lugar, candidate_votes: 9, ...(m.cuenta && { wallet: m.cuenta }),
    } : { found: false, ...(m.leido && { read_until: m.leido }) } });
  });
  // Los datos de muestra no traen la cuenta del proyecto, y sin ella no se vota.
  await contexto.route(`${SITIO}${RANKING}**`, async (ruta) => {
    const res = await ruta.fetch();
    const texto = await res.text();
    return ruta.fulfill({ response: res, body: texto.replaceAll('projectAccount\\":\\"\\"', `projectAccount\\":\\"${PROYECTO}\\"`).replaceAll('"projectAccount":""', `"projectAccount":"${PROYECTO}"`) });
  });
  // Xaman: la ventana de conectar se queda abierta, y la persona no contesta ahí.
  await contexto.route("https://oauth2.xumm.app/**", (ruta) => {
    const url = new URL(ruta.request().url());
    if (url.pathname === "/userinfo") return ruta.fulfill({ json: { sub: ANA, account: ANA }, headers: CORS });
    m.ventanas.push(url);
    return ruta.fulfill({ contentType: "text/html", body: "<title>Xaman</title><p>Xaman</p>" });
  });
  await contexto.route("https://xumm.app/**", (ruta) => {
    const pedido = ruta.request();
    if (pedido.method() === "OPTIONS") return ruta.fulfill({ status: 204, headers: CORS });
    const dar = (json: object) => ruta.fulfill({ json, headers: CORS });
    const partes = new URL(pedido.url()).pathname.split("/");
    if (partes.at(-1) === "ping") return dar({ client_id: "app", usertoken_uuidv4: "u", sub: ANA });
    if (partes.at(-1) === "payload") {
      const memo = JSON.parse(Buffer.from(pedido.postDataJSON().txjson.Memos[0].Memo.MemoData, "hex").toString());
      m.solicitudes.push({ txid: null, cancelada: false, candidato: memo.c });
      const uuid = `s${m.solicitudes.length}`;
      return dar({ uuid, next: { always: `https://xumm.app/sign/${uuid}` }, refs: { qr_png: "https://xumm.app/qr.png" }, pushed: true });
    }
    const uuid = partes.at(-1)!;
    const s = m.solicitudes[Number(uuid.slice(1)) - 1];
    if (!s) return ruta.fulfill({ status: 404, headers: CORS });
    if (pedido.method() === "DELETE") {
      s.cancelada = !s.txid;
      return dar({ result: { cancelled: s.cancelada, reason: s.cancelada ? "OK" : "ALREADY_RESOLVED" }, meta: { uuid } });
    }
    return dar({ meta: { uuid, signed: Boolean(s.txid), resolved: Boolean(s.txid), cancelled: s.cancelada, expired: false, app_opened: Boolean(s.vista) },
      response: { txid: s.txid, hex: s.hex ?? null, dispatched_result: s.red ?? null } });
  });
  // El canal de avisos de Xaman calla: es lo que le pasa a una pestaña dormida.
  await contexto.routeWebSocket(/xumm\.app/, () => {});
  // Al terminar, la página puede estar pidiéndose otra vez (router.refresh tras el voto): esa
  // respuesta a medias no es de la prueba, y sin soltarla el archivo entero fallaba a ratos.
  const cerrar = contexto.close.bind(contexto);
  contexto.close = async (opciones) => { await contexto.unrouteAll({ behavior: "ignoreErrors" }); await cerrar(opciones); };
  const pagina = await contexto.newPage();
  return { m, contexto, pagina };
}

const llegar = (p: Page) => p.goto(`${SITIO}${RANKING}`, { waitUntil: "networkidle" });
const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const abrirHoja = (p: Page) => p.getByRole("button", { name: /^Vote for / }).first().click();
const votar = (p: Page) => hoja(p).getByRole("button", { name: /^Give my vote to/ }).click();
/**
 * Irse a Xaman con la página cerrada, y volver. Lo que pasa allá se pone con la página ya fuera: si
 * se pone con ella viva, a veces alcanza a verlo, confirma el voto ella misma y no deja nada que
 * retomar al recargar. La prueba fallaba entonces a ratos sin que el sitio fallara.
 */
async function irseYVolver(p: Page, mientras: () => unknown) {
  const donde = p.url();
  await p.goto("about:blank");
  await mientras();
  await p.goto(donde, { waitUntil: "load" });
}
const vueltaDeXaman = (reto: string) => `${SITIO}${RANKING}?access_token=${jwt(ANA)}&state=${reto}&token_type=bearer`;

async function sinFallas(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
}

async function cumple(p: Page, contexto: string) {
  await sinFallas(p, "dialog.sheet[open]", contexto);
  const alto = (await hoja(p).getByRole("button", { name: /^Cancel/ }).boundingBox())!.height;
  assert.ok(alto >= 43.5, `cancelar mide ${alto} px de alto`);
  const sobra = await hoja(p).evaluate((d) => d.scrollWidth - d.clientWidth);
  assert.ok(sobra <= 0, `la hoja se sale ${sobra} px de lado`);
}

/** Congela la pestaña, como el celular al pasar a otra app. */
async function dormir(contexto: BrowserContext, p: Page) {
  const cdp = await contexto.newCDPSession(p);
  await cdp.send("Page.enable");
  await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
  return () => cdp.send("Page.setWebLifecycleState", { state: "active" });
}

test("Xaman volvió en otra pestaña: la que esperaba se conecta sola y conserva al candidato", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    const titulo = await hoja(pagina).getByRole("heading", { level: 2 }).innerText();
    const ventana = contexto.waitForEvent("page");
    await hoja(pagina).getByRole("button", { name: "Connect wallet" }).click();
    await ventana;
    await hoja(pagina).getByRole("button", { name: "Connecting…" }).waitFor();
    await cumple(pagina, "esperando a Xaman");
    await pagina.screenshot({ path: `${CAPTURAS}espera-1-conectando.png` });
    const despertar = await dormir(contexto, pagina);
    const nueva = await contexto.newPage();
    await nueva.goto(vueltaDeXaman(m.ventanas[0].searchParams.get("state")!));
    await nueva.locator(".account-chip").waitFor({ state: "attached" });
    await despertar();
    await hoja(pagina).getByRole("button", { name: /^Give my vote to/ }).waitFor();
    assert.equal(await hoja(pagina).getByRole("heading", { level: 2 }).innerText(), titulo);
    assert.deepEqual(m.recibidos, ["reto-1"], "una sola firma y un solo reto");
  } finally {
    await contexto.close();
  }
});

test("Xaman contesta a las dos pestañas con el mismo reto: ninguna se queda sin wallet, y una cuenta nueva ve la pregunta de la edad", async () => {
  const { m, contexto, pagina } = await visita({ edad: null });
  try {
    // Las dos mandan la respuesta. Entra la que abrió Xaman; la que esperaba llega tarde.
    let manda = false, perdio = false;
    const hasta = async (listo: () => boolean) => { for (let i = 0; i < 200 && !listo(); i += 1) await new Promise((r) => setTimeout(r, 50)); };
    await contexto.route("**/api/forum/sign-in/receipt", async (ruta) => {
      if (ruta.request().frame().page() !== pagina) {
        await hasta(() => manda);
        return ruta.fallback();
      }
      manda = true;
      await hasta(() => m.dentro);
      perdio = true;
      return ruta.fulfill({ status: 401, json: { error: "bad_challenge", detail: "" } });
    });
    await llegar(pagina);
    const ventana = contexto.waitForEvent("page");
    await abrirMenu(pagina);
    await pagina.getByRole("button", { name: "Connect wallet" }).first().click();
    const xaman = await ventana;
    await xaman.waitForLoadState();
    const vuelta = vueltaDeXaman(m.ventanas[0].searchParams.get("state")!);
    const nueva = await contexto.newPage();
    const entra = nueva.waitForRequest("**/api/forum/sign-in/receipt");
    await nueva.goto(vuelta);
    await entra;
    await xaman.evaluate((url) => (window.opener as Window).postMessage(
      JSON.stringify({ source: "xumm_sign_request_resolved", options: { full_redirect_uri: url } }), "*"), vuelta);
    for (const p of [nueva, pagina]) await p.locator("dialog.age-sheet[open]").getByRole("textbox").waitFor();
    await hasta(() => perdio);
    assert.equal(perdio, true);
    await pagina.waitForTimeout(500);
    assert.equal(await pagina.locator("dialog.age-sheet[open]").count(), 1);
    assert.ok(await pagina.evaluate(() => localStorage.getItem("XummPkceJwt")), "se borró el comprobante");
    assert.deepEqual(m.recibidos, ["reto-1"]);
  } finally {
    await contexto.close();
  }
});

test("cancelar la conexión deja volver a intentar, con el foco en su sitio", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    const conectar = hoja(pagina).getByRole("button", { name: "Connect wallet" });
    const ventana = contexto.waitForEvent("page");
    await conectar.click();
    await (await ventana).waitForLoadState();
    await hoja(pagina).getByRole("button", { name: "Cancel", exact: true }).click();
    await conectar.waitFor();
    assert.equal(await conectar.isEnabled(), true);
    await pagina.waitForTimeout(150);
    assert.equal(await conectar.evaluate((b) => b === document.activeElement), true);
    await conectar.click();
    await hoja(pagina).getByRole("button", { name: "Connecting…" }).waitFor();
    for (let i = 0; i < 50 && m.ventanas.length < 2; i += 1) await pagina.waitForTimeout(100);
    assert.deepEqual(m.ventanas.map((v) => v.searchParams.get("state")), ["reto-1", "reto-2"]);
  } finally {
    await contexto.close();
  }
});

test("esperando a Xaman, Escape no cierra la hoja; cerrarla con la ✕ cancela la conexión y al volver se puede pedir otra", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    const conectar = hoja(pagina).getByRole("button", { name: "Connect wallet" });
    const ventana = contexto.waitForEvent("page");
    await conectar.click();
    await (await ventana).waitForLoadState();
    await hoja(pagina).getByRole("button", { name: "Connecting…" }).waitFor();
    await pagina.keyboard.press("Escape");
    await pagina.waitForTimeout(300);
    assert.equal(await hoja(pagina).count(), 1, "la hoja se cerró a media conexión");
    await hoja(pagina).locator(".sheet-close").click();
    await hoja(pagina).waitFor({ state: "detached" });
    await abrirHoja(pagina);
    await conectar.waitFor();
    assert.equal(await conectar.isEnabled(), true, "la conexión que se dejó seguía esperando");
    await conectar.click();
    for (let i = 0; i < 50 && m.ventanas.length < 2; i += 1) await pagina.waitForTimeout(100);
    assert.deepEqual(m.ventanas.map((v) => v.searchParams.get("state")), ["reto-1", "reto-2"]);
  } finally {
    await contexto.close();
  }
});

test("si en Xaman se firmó con otra cuenta, la hoja dice de quién es el voto", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    m.cuenta = PROYECTO;
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    m.solicitudes[0].txid = "A".repeat(64);
    await irseYVolver(pagina, () => {});
    await hoja(pagina).getByText("You signed with another account in Xaman").waitFor();
  } finally {
    await contexto.close();
  }
});

test("sin respuesta de Xaman, a los tres minutos el botón vuelve con un aviso", async () => {
  const { contexto, pagina } = await visita();
  try {
    await pagina.clock.install();
    await llegar(pagina);
    await abrirHoja(pagina);
    const ventana = contexto.waitForEvent("page");
    await hoja(pagina).getByRole("button", { name: "Connect wallet" }).click();
    await ventana;
    await hoja(pagina).getByRole("button", { name: "Connecting…" }).waitFor();
    await pagina.clock.fastForward("03:01");
    await hoja(pagina).getByText("Xaman hasn't answered yet").waitFor();
    assert.equal(await hoja(pagina).getByRole("button", { name: "Connect wallet" }).isEnabled(), true);
    await pagina.screenshot({ path: `${CAPTURAS}espera-2-tope.png` });
  } finally {
    await contexto.close();
  }
});

test("la pestaña durmió mientras se firmaba: al despertar pasa sola a la fiesta", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    assert.equal(await hoja(pagina).locator(".qr").isVisible(), false, "en el celular el código no sirve");
    assert.equal(await hoja(pagina).getByText("on its way").count(), 0, "sin firma no hay voto en camino");
    await cumple(pagina, "esperando la firma");
    await pagina.screenshot({ path: `${CAPTURAS}espera-3-firma.png` });
    const despertar = await dormir(contexto, pagina);
    m.solicitudes[0].txid = "TX1";
    await new Promise((r) => setTimeout(r, 1500));
    await despertar();
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(m.solicitudes.length, 1);
  } finally {
    await contexto.close();
  }
});

test("recargar con el voto ya firmado lo retoma: no se pide otro pago", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    await irseYVolver(pagina, () => { m.solicitudes[0].txid = "TX1"; });
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(m.solicitudes.length, 1);
    assert.equal(await pagina.evaluate(() => localStorage.getItem("vr-solicitud:voto")), null);
  } finally {
    await contexto.close();
  }
});

test("la hoja no se contradice: si la tabla de la página ya no va con el lugar del voto, de los demás no dice nada", async () => {
  for (const lugar of [3, 1]) { // con 9 votos va en 3.er lugar en la tabla de la página; 1 es que otros votaron después
    const { m, contexto, pagina } = await visita({ dentro: true });
    try {
      m.lugar = lugar;
      await llegar(pagina);
      await abrirHoja(pagina);
      await votar(pagina);
      await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
      m.solicitudes[0].txid = "TX1";
      await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
      assert.match(await hoja(pagina).locator(".standing").innerText(), new RegExp(`#${lugar} with 9 votes`));
      const coincide = lugar === 3 ? 1 : 0;
      assert.equal(await hoja(pagina).locator(".sheet-rival").count(), coincide, `lugar ${lugar}: la rivalidad`);
      await hoja(pagina).locator(".sigue-mas > summary").click(); // la cinta espera detrás de "More"
      assert.equal(await hoja(pagina).locator(".camara").count(), coincide, `lugar ${lugar}: la cinta`);
      if (coincide) assert.match(await hoja(pagina).locator(".camara").innerText(), /3rd of 5/);
    } finally {
      await contexto.close();
    }
  }
});

test("el voto confirmado enlaza su pago en el ledger, con el símbolo oficial de XRP Ledger al lado", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    m.solicitudes[0].txid = "A".repeat(64); // un número de pago como los de la red: sin él no hay enlace
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    // Su nombre no cambia para quien usa lector de pantalla: el símbolo no se anuncia.
    const enlace = hoja(pagina).getByRole("link", { name: "See your vote on the ledger (opens in a new tab)" });
    await enlace.scrollIntoViewIfNeeded();
    const simbolo = enlace.locator("img.simbolo-xrpl");
    await simbolo.evaluate((i: HTMLImageElement) => i.decode());
    assert.deepEqual(await simbolo.evaluate((i: HTMLImageElement) => [i.width, i.height, i.alt]), [23, 20, ""]);
    assert.ok((await enlace.boundingBox())!.height >= 43.5, "se toca con comodidad");
    await sinFallas(pagina, "dialog.sheet[open] .voto-en-cadena", "el enlace al ledger");
    await pagina.screenshot({ path: `${CAPTURAS}voto-en-el-ledger.png` });
  } finally {
    await contexto.close();
  }
});

test("volver con el voto ya contado y Xaman sin contestar: se confirma, sin un aviso de error", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    await irseYVolver(pagina, () => {
      m.solicitudes[0].txid = "TX1";
      m.votos.push(m.solicitudes[0]);
      return contexto.route("https://xumm.app/api/**", (ruta) => ruta.fulfill({ status: 503, headers: CORS }));
    });
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(await hoja(pagina).getByText("couldn't check").count(), 0);
    assert.equal(m.solicitudes.length, 1);
    await pagina.screenshot({ path: `${CAPTURAS}espera-volver-ya-contado.png` });
  } finally {
    await contexto.close();
  }
});

// La wallet se conoce antes que la sesión: el lector tiene que preguntar con la sesión en cuanto llega. Sin ella,
// a quien oculta sus votos el lector no le dice nada, y la hoja se quedaba en "te toca abrir Xaman".
test("volver con el voto ya contado y la sesión tardando: se confirma igual", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    await irseYVolver(pagina, async () => {
      m.solicitudes[0].txid = "TX1";
      m.votos.push(m.solicitudes[0]);
      await contexto.route("https://xumm.app/api/**", (ruta) => ruta.fulfill({ status: 503, headers: CORS }));
      await contexto.route("**/api/forum/me", async (ruta) => {
        await new Promise((listo) => setTimeout(listo, 1_000));
        await ruta.fallback();
      });
    });
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(m.solicitudes.length, 1, "un solo pago");
  } finally {
    await contexto.close();
  }
});

test("votar desde la barra, lejos del tema, y volver con el voto ya contado: se confirma ahí mismo, sin un aviso de error", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    // Fuera de la página del tema, la hoja le pide sus datos al lector.
    const fila = (candidate: string, position: number, votes: number) => ({ position, rank: position, candidate, votes, fans: votes, first_vote: 1 });
    const datos: Record<string, object> = {
      "/topics/most-powerful": [fila("faust", 1, 9), fila("merlin", 2, 8)],
      "/topics/most-powerful/info": {
        galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", status: "consolidated", dimension: null, main: null,
        dimensions: [], move_cooldown_seconds: 604_800, cost_unit: 1000, max_paid_votes: 10,
        seasons: [{ number: 1, starts_at: "2020-01-01T00:00:00Z", ends_at: null, snapshot_hash: null, total_votes: null }],
      },
      "/config": { project_account: PROYECTO, cost_unit_drops: 1000, move_cooldown_seconds: 604_800, chains: ["xrpl-testnet"] },
    };
    await contexto.route("http://localhost:8000/**", (ruta) => {
      const dato = datos[new URL(ruta.request().url()).pathname];
      return dato ? ruta.fulfill({ headers: CORS, json: dato }) : ruta.fallback();
    });
    await contexto.addInitScript(() => {
      if (localStorage.getItem("vr-ultimo")) return;
      localStorage.setItem("vr-ultimo", JSON.stringify({
        galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", candidate: "merlin", name: "Merlin", lang: "en", at: Date.now(),
      }));
    });
    await pagina.goto(`${SITIO}/en/fans`, { waitUntil: "networkidle" });
    const mitad = pagina.getByRole("navigation", { name: "Quick access" }).locator(".barra-voto");
    await pagina.locator('.barra-voto[data-ev="libre"]').waitFor();
    await mitad.click();
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    await irseYVolver(pagina, () => {
      m.solicitudes[0].txid = "TX1";
      m.votos.push(m.solicitudes[0]);
      return contexto.route("https://xumm.app/api/**", (ruta) => ruta.fulfill({ status: 503, headers: CORS }));
    });
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(await hoja(pagina).getByText("couldn't check").count(), 0);
    assert.equal(new URL(pagina.url()).pathname, "/en/fans");
    assert.deepEqual(m.solicitudes.map((x) => x.candidato), ["merlin"], "un solo pago");
    await pagina.screenshot({ path: `${CAPTURAS}barra-volver-ya-contado.png` });
    await pagina.keyboard.press("Escape");
    await pagina.locator('.barra-voto:is([data-ev="contado"], [data-ev="aqui"])').waitFor();
  } finally {
    await contexto.close();
  }
});

test("cancelar la firma, o cerrar la hoja, la cancela también en Xaman", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true, celular: false });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).locator(".qr").waitFor();
    await hoja(pagina).getByRole("button", { name: "Cancel this request" }).click();
    await hoja(pagina).getByText("Signature canceled").waitFor();
    assert.equal(m.solicitudes[0].cancelada, true);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    // A medio firmar, Escape y un toque en el fondo no cierran la hoja ni cancelan nada: la cierra la ✕.
    await pagina.keyboard.press("Escape");
    await pagina.mouse.click(8, 8);
    await pagina.waitForTimeout(400);
    assert.equal(await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).isVisible(), true, "la hoja se cerró a media firma");
    assert.equal(m.solicitudes[1].cancelada, false, "la solicitud se canceló sin pedirlo");
    await hoja(pagina).locator(".sheet-close").click();
    for (let i = 0; i < 50 && !m.solicitudes[1].cancelada; i += 1) await pagina.waitForTimeout(100);
    assert.equal(m.solicitudes[1].cancelada, true);
  } finally {
    await contexto.close();
  }
});

test("salir a media firma no deja en el teléfono ni la wallet ni el candidato", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await contexto.route("**/api/forum/sign-out", (ruta) => { m.dentro = false; return ruta.fulfill({ json: { ok: true } }); });
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    const apunte = () => pagina.evaluate(() => localStorage.getItem("vr-solicitud:voto") ?? "");
    assert.match(await apunte(), new RegExp(ANA));
    // Otra pestaña del mismo teléfono sale de la cuenta.
    const otra = await contexto.newPage();
    // A los 1.5 s la barra de esa pestaña abre la hoja para retomar la firma, y tapa la cabecera. Aquí sale
    // antes: sin alargar esa espera, la prueba dependía de qué tan rápido corriera la máquina.
    await otra.addInitScript(() => {
      const poner = window.setTimeout.bind(window);
      window.setTimeout = ((hacer: TimerHandler, ms?: number, ...con: unknown[]) => poner(hacer, ms === 1_500 ? 60_000 : ms, ...con)) as typeof window.setTimeout;
    });
    await otra.goto(`${SITIO}/en`, { waitUntil: "networkidle" });
    await abrirMenu(otra);
    await otra.locator(".account-chip").click();
    await otra.locator("dialog.account-sheet").getByRole("button", { name: "Sign out" }).click();
    await otra.locator("dialog[open]").waitFor({ state: "detached" });
    await abrirMenu(otra);
    await otra.getByRole("button", { name: "Connect wallet" }).first().waitFor();
    for (let i = 0; i < 50 && await apunte(); i += 1) await otra.waitForTimeout(100);
    assert.equal(await apunte(), "");
    assert.equal(m.solicitudes[0].cancelada, true);
  } finally {
    await contexto.close();
  }
});

// El comprobador del voto (docs/FASES_DEL_VOTO.md), con sus textos a la vista.
test("la hoja dice en qué va el voto, y al cerrarla lo sigue diciendo la barra, también en otra página", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    const estado = (que: string) => hoja(pagina).locator(`.recorrido[data-estado="${que}"]`);
    await estado("te_toca").getByText("Your turn: open Xaman").waitFor();
    m.solicitudes[0].vista = true;
    await estado("abierto").getByText("It's open in Xaman").waitFor();
    await cumple(pagina, "abierto en Xaman");
    // El dibujo va con el texto, cabe en la hoja y la papeleta ya viajó al teléfono.
    const escena = hoja(pagina).locator(".escena-voto");
    const papeleta = () => escena.locator(".ev-pap-pos").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e);
    assert.equal(await escena.getAttribute("data-e"), "4");
    const ancho = (await escena.boundingBox())!;
    assert.ok(ancho.width > 200 && ancho.x >= 0 && ancho.x + ancho.width <= 390, JSON.stringify(ancho));
    await pagina.waitForFunction(() => new DOMMatrix(getComputedStyle(document.querySelector(".sheet .ev-pap-pos")!).transform).e > 159);
    await pagina.screenshot({ path: `${CAPTURAS}recorrido-1-abierto.png` });

    // Se firma, y la red lo deja en la fila: lo que salió como "Transaction queued!".
    Object.assign(m.solicitudes[0], { txid: "TX1", red: "terQUEUED", enCamino: true });
    await estado("en_fila").getByText("your vote is in line").waitFor();
    await hoja(pagina).getByRole("button", { name: "Copy details" }).waitFor();
    assert.equal(await escena.getAttribute("data-e"), "7");
    await pagina.waitForFunction(() => new DOMMatrix(getComputedStyle(document.querySelector(".sheet .ev-pap-pos")!).transform).e > 198);
    assert.ok(await papeleta() < 200);
    await sinFallas(pagina, "dialog.sheet[open]", "en la fila");
    await pagina.screenshot({ path: `${CAPTURAS}recorrido-2-en-fila.png` });

    await pagina.keyboard.press("Escape");
    const barra = pagina.getByRole("navigation", { name: "Quick access" });
    const mitad = barra.locator(".barra-voto");
    const dice = barra.getByRole("status");
    await mitad.getByText("Your vote is on its way").waitFor();
    assert.equal(await mitad.getAttribute("data-ev"), "camino");
    await dice.getByText("your vote is in line").waitFor(); // lo que oye quien no ve la barra
    await sinFallas(pagina, ".barra", "la barra con el voto en la fila");
    const caja = (await barra.boundingBox())!;
    assert.ok(caja.x >= 0 && caja.x + caja.width <= 390 && caja.y + caja.height <= 844.5, `la barra se sale: ${JSON.stringify(caja)}`);
    assert.ok(caja.height <= 90, `la barra tapa ${caja.height} px`);
    for (const boton of await barra.locator("a, button").filter({ visible: true }).all()) assert.ok((await boton.boundingBox())!.height >= 43.5);
    await pagina.screenshot({ path: `${CAPTURAS}recorrido-3-barra.png` });

    await contexto.setOffline(true);
    await dice.getByText("You're offline").waitFor();
    await contexto.setOffline(false);
    await dice.getByText("your vote is in line").waitFor();

    // Al tocarla abre el recorrido completo, con el mismo dibujo de la hoja del voto.
    await mitad.click();
    assert.equal(await hoja(pagina).locator(".escena-voto").getAttribute("data-e"), "7");
    await sinFallas(pagina, "dialog.sheet[open]", "el recorrido desde la barra");
    await pagina.screenshot({ path: `${CAPTURAS}recorrido-3b-desde-la-barra.png` });
    await pagina.keyboard.press("Escape");

    // Se va a otra página del sitio, sin recargar, y ahí se entera de que ya cuenta.
    await pagina.locator(".site-header a").first().click();
    await pagina.waitForURL((url) => !url.pathname.startsWith(RANKING));
    await mitad.getByText("Your vote is on its way").waitFor();
    m.solicitudes[0].enCamino = false;
    await barra.locator('.barra-voto[data-ev="contado"]').waitFor();
    await dice.getByText("counts!").waitFor();
    await sinFallas(pagina, ".barra", "la barra con el voto contado");
    await pagina.screenshot({ path: `${CAPTURAS}recorrido-4-cuenta.png` });
    // Se dice un rato, y la barra vuelve a lo suyo: tu voto está aquí.
    await barra.locator('.barra-voto[data-ev="aqui"]').waitFor({ timeout: 15_000 });
    assert.equal(m.solicitudes.length, 1, "un solo pago");
  } finally {
    await contexto.close();
  }
});

test("si a la wallet no le alcanza el XRP de prueba, la hoja y la barra lo dicen y enlazan la guía", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    const estado = (que: string) => hoja(pagina).locator(`.recorrido[data-estado="${que}"]`);
    await estado("te_toca").waitFor();
    m.leido = 499;
    Object.assign(m.solicitudes[0], { txid: "TX1", red: "tecUNFUNDED_PAYMENT", enCamino: true, hex: "1200002200000000240008BA51201B000001F4614000000000000001" });
    await estado("tarda").getByText("doesn't have enough test XRP").waitFor();
    const enlace = hoja(pagina).getByRole("link", { name: "How to get free test XRP" });
    assert.equal(await enlace.getAttribute("href"), "/en/guide/wallet#pasos-titulo");
    assert.ok((await enlace.boundingBox())!.height >= 43.5, "se toca con el dedo");
    await sinFallas(pagina, "dialog.sheet[open]", "sin XRP de prueba");
    await enlace.scrollIntoViewIfNeeded();
    await pagina.screenshot({ path: `${CAPTURAS}sin-xrp-1-espera.png` });

    // Con la hoja cerrada lo dice la barra, y al tocarla está el mismo enlace.
    await pagina.keyboard.press("Escape");
    const barra = pagina.getByRole("navigation", { name: "Quick access" });
    await barra.getByRole("status").getByText("doesn't have enough test XRP").waitFor();
    await barra.locator(".barra-voto").click();
    await enlace.waitFor();
    m.leido = 500; // el último ledger en que podía entrar ya pasó
    await estado("no_entro").getByText("didn't make it onto the ledger: this wallet doesn't have enough test XRP").waitFor();
    await sinFallas(pagina, "dialog.sheet[open]", "no entró por falta de XRP de prueba");
    await pagina.screenshot({ path: `${CAPTURAS}sin-xrp-2-no-entro.png` });
    await enlace.click();
    await pagina.waitForURL(/\/en\/guide\/wallet#pasos-titulo$/);
    await pagina.getByRole("heading", { name: "Create your wallet in six steps" }).waitFor();
  } finally {
    await contexto.close();
  }
});

test("al firmar, Xaman abre otra vez la página del tema, y ahí se ve el voto", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    const pedido = pagina.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname.endsWith("/payload"));
    await votar(pagina);
    const { options } = (await pedido).postDataJSON() as { options: { return_url?: { app: string; web: string } } };
    assert.deepEqual(options.return_url, { app: `${SITIO}${RANKING}`, web: `${SITIO}${RANKING}` });
    await hoja(pagina).getByText("Xaman brings you back here").waitFor();
    await cumple(pagina, "con el aviso de volver");
    // La pestaña de antes duerme, y Xaman abre la dirección en otra.
    await dormir(contexto, pagina);
    m.solicitudes[0].txid = "TX1";
    const nueva = await contexto.newPage();
    await nueva.goto(options.return_url!.app);
    await hoja(nueva).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(m.solicitudes.length, 1, "un solo pago");
    await nueva.screenshot({ path: `${CAPTURAS}vuelta-1-voto.png` });
  } finally {
    await contexto.close();
  }
});

/** Toca el botón que abre Xaman y vuelve al sitio, como cuando Xaman abrió sin la solicitud. */
async function abrirYVolver(contexto: BrowserContext, p: Page, nombre: string) {
  const otra = contexto.waitForEvent("page");
  await hoja(p).getByRole("link", { name: nombre }).click();
  await (await otra).close();
  await p.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); });
}

test("Xaman abrió sin mostrar la solicitud: al volver se puede abrir otra vez, y es la misma", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    const enlace = hoja(pagina).getByRole("link", { name: "Open Xaman to sign" });
    await enlace.waitFor();
    const antes = await enlace.getAttribute("href");
    // Mirar otra pestaña sin haber tocado el botón no es volver de Xaman.
    await pagina.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); });
    await pagina.waitForTimeout(3_500);
    assert.equal(await hoja(pagina).getByText("Didn't the request show up").count(), 0, "todavía no abrió Xaman");
    await abrirYVolver(contexto, pagina, "Open Xaman to sign");
    await hoja(pagina).getByText("Didn't the request show up in Xaman?").waitFor();
    const otraVez = hoja(pagina).getByRole("link", { name: "Open Xaman again" });
    assert.equal(await otraVez.getAttribute("href"), antes, "es el mismo enlace");
    await cumple(pagina, "con la salida para abrirla otra vez");
    await pagina.screenshot({ path: `${CAPTURAS}espera-4-otra-vez.png` });
    // Al abrirla otra vez, Xaman sí la muestra: el aviso se quita, y se firma.
    m.solicitudes[0].vista = true;
    await abrirYVolver(contexto, pagina, "Open Xaman again");
    await enlace.waitFor();
    await hoja(pagina).getByText("Didn't the request show up").waitFor({ state: "detached" });
    m.solicitudes[0].txid = "TX1";
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.equal(m.solicitudes.length, 1, "nunca se pidió otra firma");
  } finally {
    await contexto.close();
  }
});

test("en la computadora no se ofrece abrir Xaman otra vez: ahí se escanea el código", async () => {
  const { contexto, pagina } = await visita({ dentro: true, celular: false });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    await abrirYVolver(contexto, pagina, "Open Xaman to sign");
    await pagina.waitForTimeout(3_500);
    assert.equal(await hoja(pagina).getByText("Didn't the request show up").count(), 0);
    assert.equal(await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).count(), 1);
  } finally {
    await contexto.close();
  }
});

test("en la computadora no se le pide a Xaman volver a ningún lado", async () => {
  const { contexto, pagina } = await visita({ dentro: true, celular: false });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    const pedido = pagina.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname.endsWith("/payload"));
    await votar(pagina);
    assert.equal((await pedido).postDataJSON().options.return_url, undefined);
    assert.equal(await hoja(pagina).getByText("Xaman brings you back here").isVisible(), false);
  } finally {
    await contexto.close();
  }
});

test("durante la fiesta se deja listo el tema que sigue: al tocarlo ya está", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    m.solicitudes[0].txid = "TX1";
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    const sigue = hoja(pagina).locator(".next-card").first();
    const destino = (await sigue.getAttribute("href"))!;
    const lista = await pagina.waitForResponse((r) => new URL(r.url()).pathname === destino && Boolean(r.request().headers().rsc), { timeout: 15_000 });
    await lista.finished();
    // El servidor deja de contestar por ese tema: lo que se vea es lo que ya estaba.
    await contexto.route(`${SITIO}${destino}**`, (ruta) => ruta.abort());
    await hoja(pagina).locator(".sigue-mas > summary").click(); // seguir votando espera detrás de "More"
    const titulo = await sigue.locator(".next-title").innerText();
    await sigue.click();
    await pagina.waitForURL(`${SITIO}${destino}`, { timeout: 2_000 });
    await pagina.getByRole("heading", { level: 1 }).waitFor({ timeout: 2_000 });
    assert.ok(titulo && await pagina.locator("main h1").innerText());
    assert.equal(await pagina.locator(".silueta").count(), 0);
  } finally {
    await contexto.close();
  }
});

test("con la red fallando a ratos el voto no se da por perdido: se cuenta y una sola vez", async () => {
  const { m, contexto, pagina } = await visita({ dentro: true });
  try {
    await llegar(pagina);
    let preguntas = 0;
    await contexto.route("http://localhost:8000/votes/**", async (ruta) => {
      preguntas += 1;
      if (preguntas === 1) return ruta.abort();
      if (preguntas === 2) return ruta.fulfill({ status: 503, headers: CORS });
      if (preguntas === 3) await new Promise((r) => setTimeout(r, 1_500));
      return ruta.fallback();
    });
    await abrirHoja(pagina);
    await votar(pagina);
    await hoja(pagina).getByRole("link", { name: "Open Xaman to sign" }).waitFor();
    m.solicitudes[0].txid = "TX1";
    await hoja(pagina).getByRole("heading", { name: "Vote confirmed!" }).waitFor();
    assert.ok(preguntas >= 3, `${preguntas} preguntas`);
    assert.equal(m.solicitudes.length, 1);
    assert.equal(m.votos.length, 1);
  } finally {
    await contexto.close();
  }
});
