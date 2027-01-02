// Votar y conectar con una sola firma, en un navegador de verdad (docs/CUENTA.md,
// sección 2): cuántas veces se sale de la página, qué se ve en cada paso, la pestaña
// que abre Xaman al volver y que todo quepa y se pueda usar. Usa el sitio compilado
// con su clave de Xaman; nuestro servidor, Xaman y el lector contestan desde aquí.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { DE } from "../lib/i18n/de.ts";
import { EN } from "../lib/i18n/en.ts";
import { ES, type Textos } from "../lib/i18n/es.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { JA } from "../lib/i18n/ja.ts";
import { KO } from "../lib/i18n/ko.ts";
import { PT } from "../lib/i18n/pt.ts";
import { walletLabel } from "../lib/vote.ts";
import { abrirMenu } from "../navegador/menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3195;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const PROYECTO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const T = EN.voto.hoja;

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

type Solicitud = { candidato: string; edad: number; firmada: boolean; usada: boolean; cancelada: boolean };
type Mundo = { dentro: boolean; solicitudes: Solicitud[]; contado: boolean; llamadas: string[]; veredicto: object | null; cerrada: boolean; solo: boolean };

/** `reservado`: si un voto contó lo lee solo su dueño, por el puente (docs/CLEAN_COUNT.md). `lenta`: la página se ve y su programa no llega hasta `soltar()`. `sinContestar`: no ha dicho nada de la medición. */
async function visita({ celular = true, idioma = "en", lenta = false, sinContestar = false, reservado = false, dentro = false, solo = false, toca = false, ancho = 390, llega = "", pidio = false } = {}) {
  const m: Mundo = { dentro, solo, solicitudes: [], contado: false, llamadas: [], veredicto: null, cerrada: false };
  const contexto = await navegador!.newContext({
    locale: idioma, reducedMotion: "reduce",
    ...(celular ? { viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 860 } }),
  });
  if (!sinContestar) await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  if (pidio) await contexto.addInitScript(() => localStorage.setItem("vr-pidio", String(Date.now() - 60_000)));
  let soltar = () => {};
  if (lenta) {
    const llega = new Promise<void>((listo) => { soltar = listo; });
    await contexto.route("**/_next/static/**/*.js", async (ruta) => { await llega; await ruta.continue(); });
  }
  const miembro = () => (m.dentro ? {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult", age_due: toca,
    votes_hidden: false, tastes: [], language: idioma,
  } : null);
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    m.llamadas.push(camino);
    const dar = (json: object, status = 200) => ruta.fulfill({ status, json });
    const cuerpo = ruta.request().postDataJSON() ?? {};
    const mia = () => m.solicitudes[Number(String(cuerpo.uuid).at(-1)) - 1];
    switch (camino) {
      case "me":
        return dar({ member: miembro(), account: { single_signature: true, pay_permit: true, owner_votes: true, max_tastes: 3, server_requests: true, vote_sign_in: true } });
      case "sign-in/vote": {
        if (cuerpo.years < 13) return dar({ member: null });
        m.solicitudes.push({ candidato: cuerpo.candidate, edad: cuerpo.years, firmada: false, usada: false, cancelada: false });
        const n = m.solicitudes.length;
        const uuid = `00000000-0000-4000-8000-00000000000${n}`;
        return dar({ uuid, nonce: `n${n}`, link: `https://xumm.app/sign/${uuid}`, qr: "https://xumm.app/codigo.svg", pushed: false });
      }
      case "sign-in/wallet/check": {
        const s = mia();
        const estado = {
          meta: { signed: s.firmada, resolved: s.firmada, cancelled: s.cancelada, expired: false, app_opened: false },
          response: { txid: s.firmada ? "TX1" : null, hex: null, dispatched_result: s.firmada ? "tesSUCCESS" : null, dispatched_to: null },
        };
        if (!s.firmada || cuerpo.look_only) return dar(estado);
        if (s.usada) return dar({ ...estado, address: ANA, refused: { error: "bad_challenge", detail: "" } });
        s.usada = true;
        m.dentro = true;
        return dar({ ...estado, member: miembro(), first_time: true, push: null });
      }
      case "sign-in/wallet/cancel":
        mia().cancelada = !mia().firmada;
        return dar({ result: { cancelled: mia().cancelada } });
      case "sign-in/wallet": {
        m.solicitudes.push({ candidato: "", edad: 0, firmada: false, usada: false, cancelada: false });
        const n = m.solicitudes.length;
        const uuid = `00000000-0000-4000-8000-00000000000${n}`;
        return dar({ uuid, nonce: `n${n}`, link: `https://xumm.app/sign/${uuid}`, qr: "https://xumm.app/codigo.svg", pushed: false });
      }
      case "account/age":
        if (cuerpo.season && cuerpo.years < 18) return dar({ error: "age_lower", detail: "" }, 409);
        toca = false;
        return dar({ member: miembro() });
      // Quien ya conectó: el servidor pide el pago y, encendido, dice qué cuenta puede firmarlo.
      case "wallet-requests": {
        m.solicitudes.push({ candidato: cuerpo.candidate, edad: 0, firmada: false, usada: false, cancelada: false });
        const uuid = `00000000-0000-4000-8000-00000000000${m.solicitudes.length}`;
        return dar({ uuid, link: `https://xumm.app/sign/${uuid}`, qr: "https://xumm.app/codigo.svg", pushed: false, ...(m.solo ? { only: ANA } : {}) });
      }
      case "wallet-requests/check": return dar({ meta: { signed: false, resolved: false, cancelled: false, expired: false, app_opened: false }, response: {} });
      case "account/language": return dar({ member: miembro() });
      case "account/votes/most-powerful": {
        const v = m.contado ? m.solicitudes[0] : null;
        const ahora = Math.floor(Date.now() / 1000);
        return dar({
          votes: v ? 1 : 0, paid_votes: 0, max_paid_votes: 10, next_cost_drops: v ? 1000 : 0, season: 1,
          free_vote: v ? { candidate: v.candidato, cast_at: ahora, can_move_at: ahora + 604_800 } : null,
          by_candidate: v ? [{ candidate: v.candidato, votes: 1, free: true, last_tx: "TX1" }] : [],
        });
      }
      case "account/payments/TX1":
        return m.dentro && !m.cerrada ? dar({ found: true, ...veredicto() }) : dar({ error: "login_required", detail: "" }, 401);
      default: return dar({ error: "not_found", detail: "" }, 404);
    }
  });
  const veredicto = () => m.veredicto ?? {
    accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0,
    candidate: m.solicitudes[0].candidato, position: 3, rank: 3, candidate_votes: 9,
  };
  await contexto.route("http://localhost:8000/**", (ruta) => {
    const camino = new URL(ruta.request().url()).pathname;
    if (!camino.startsWith("/votes/")) return ruta.fulfill({ status: 503, headers: CORS, json: {} }); // lo demás, como si no hubiera lector
    return ruta.fulfill({ headers: CORS, json: !m.contado ? { found: false } : reservado ? { found: true, private: true } : { found: true, ...veredicto() } });
  });
  // Los datos de muestra no traen la cuenta del proyecto, y sin ella no se vota.
  await contexto.route(`${SITIO}/${idioma}/topic/most-powerful**`, async (ruta) => {
    const res = await ruta.fetch();
    const texto = await res.text();
    return ruta.fulfill({ response: res, body: texto.replaceAll('projectAccount\\":\\"\\"', `projectAccount\\":\\"${PROYECTO}\\"`).replaceAll('"projectAccount":""', `"projectAccount":"${PROYECTO}"`) });
  });
  await contexto.route("https://xumm.app/**", (ruta) => (ruta.request().url().endsWith("codigo.svg")
    ? ruta.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><path d="M0 0h60v60H0zM120 0h60v60h-60zM0 120h60v60H0zM80 80h20v20H80z"/></svg>' })
    : ruta.fulfill({ contentType: "text/html", body: "<title>Xaman</title><p>Xaman</p>" })));
  await contexto.routeWebSocket(/xumm\.app/, () => {}); // el aviso de Xaman no llega: la pestaña dormía
  const cerrar = contexto.close.bind(contexto);
  contexto.close = async (opciones) => { await contexto.unrouteAll({ behavior: "ignoreErrors" }); await cerrar(opciones); };
  const pagina = await contexto.newPage();
  await pagina.goto(`${SITIO}/${idioma}/topic/most-powerful${llega}`, { waitUntil: lenta ? "commit" : "networkidle" });
  return { m, contexto, pagina, soltar };
}

const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const abrirHoja = (p: Page, votar: string = EN.voto.mesa.votar) =>
  p.locator('.arena button[aria-haspopup="dialog"]').filter({ hasText: votar }).first().click();

/** Accesible, nada se sale a lo ancho, y lo que se toca mide al menos 44 px. */
async function cumple(p: Page, donde: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include("dialog.sheet[open]").analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const mal = await hoja(p).evaluate((d) => ({
    sobra: Math.max(0, d.scrollWidth - d.clientWidth),
    chicos: [...d.querySelectorAll("button:not(.link-button), input, a.button-link")]
      .filter((e) => { const { height } = e.getBoundingClientRect(); return height > 0 && height < 43.5; }).map((e) => e.textContent),
  }));
  assert.deepEqual(mal, { sobra: 0, chicos: [] }, donde);
}

test("un fan nuevo vota con un solo viaje a Xaman, y queda dentro", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    let paginas = 0; // las que abre esta página; axe abre las suyas aparte
    pagina.on("popup", () => { paginas += 1; });
    await abrirHoja(pagina);
    const boton = hoja(pagina).getByRole("button", { name: T.unaFirma.votar });
    await boton.waitFor();
    await cumple(pagina, "elegir");
    await pagina.screenshot({ path: `${CAPTURAS}una-firma-1-elegir.png` });

    await boton.click();
    const edad = hoja(pagina).getByRole("textbox", { name: EN.cuenta.edad.campo });
    assert.equal(await edad.evaluate((e) => e === document.activeElement), true, "el foco va a la pregunta");
    await cumple(pagina, "edad");
    await pagina.screenshot({ path: `${CAPTURAS}una-firma-2-edad.png` });
    await edad.fill("30");
    await edad.press("Enter");

    const enlace = hoja(pagina).getByRole("link", { name: T.firma.abrir });
    await enlace.waitFor();
    assert.equal(await enlace.getAttribute("href"), "https://xumm.app/sign/00000000-0000-4000-8000-000000000001");
    await cumple(pagina, "abrir Xaman");
    await pagina.screenshot({ path: `${CAPTURAS}una-firma-3-xaman.png` });
    assert.equal(paginas, 0, "hasta aquí nada sale de la página");

    m.solicitudes[0].firmada = true;
    await hoja(pagina).getByText("Signed!").waitFor();
    assert.equal(await hoja(pagina).getByRole("heading", { name: T.titulo.confirmado }).count(), 0, "todavía no lo cuenta nadie");
    await pagina.screenshot({ path: `${CAPTURAS}una-firma-4-firmado.png` });
    m.contado = true;
    await hoja(pagina).getByRole("heading", { name: T.titulo.confirmado }).waitFor();
    assert.equal(await pagina.locator("dialog.age-sheet[open]").count(), 0);
    assert.equal(m.solicitudes.length, 1, "una sola firma");
    assert.equal(paginas, 0);
    await pagina.waitForTimeout(400);
    await cumple(pagina, "confirmado");
    await pagina.screenshot({ path: `${CAPTURAS}una-firma-5-confirmado.png` });
    await pagina.keyboard.press("Escape");
    await pagina.locator(".account-chip").getByText("Violet Axolotl").waitFor({ state: "attached" });
  } finally {
    await contexto.close();
  }
});

test("si un voto contó lo lee solo su dueño: quien acaba de votar lo ve igual, con su motivo exacto", async () => {
  const noConto = { accepted: false, reason: "group_one_vote", kind: null, moved: false, moved_from: null, vote_number: null, cost_drops: null, candidate: "" };
  for (const [nombre, veredicto, cerrada, dice] of [
    ["contó", null, false, T.titulo.confirmado],
    ["no contó", noConto, false, EN.voto.rechazos.group_one_vote],
    ["sin sesión", noConto, true, EN.voto.rechazos.private],
  ] as const) {
    const { m, contexto, pagina } = await visita({ reservado: true });
    try {
      Object.assign(m, { veredicto, cerrada });
      await abrirHoja(pagina);
      await hoja(pagina).getByRole("button", { name: T.unaFirma.votar }).click();
      await hoja(pagina).getByRole("textbox").fill("30");
      await hoja(pagina).getByRole("button", { name: EN.cuenta.edad.seguir }).click();
      await hoja(pagina).getByRole("link", { name: T.firma.abrir }).waitFor();
      m.solicitudes[0].firmada = true;
      m.contado = true;
      await hoja(pagina).getByText(dice).first().waitFor({ timeout: 60_000 });
      if (cerrada) assert.equal(await hoja(pagina).getByText(EN.voto.rechazos.group_one_vote).count(), 0, "sin sesión no se dice si contó");
      await cumple(pagina, nombre);
      if (cerrada) await pagina.screenshot({ path: `${CAPTURAS}una-firma-solo-su-dueno.png` });
    } finally {
      await contexto.close();
    }
  }
});

test("Xaman abre otra pestaña al volver: esa entra y enseña el voto, sin pedir nada más", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    await abrirHoja(pagina);
    await hoja(pagina).getByRole("button", { name: T.unaFirma.votar }).click();
    await hoja(pagina).getByRole("textbox").fill("30");
    await hoja(pagina).getByRole("button", { name: EN.cuenta.edad.seguir }).click();
    await hoja(pagina).getByRole("link", { name: T.firma.abrir }).waitFor();
    // La de antes se queda dormida, como en el celular al pasar a otra app.
    const cdp = await contexto.newCDPSession(pagina);
    await cdp.send("Page.enable");
    await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
    m.solicitudes[0].firmada = true;
    m.contado = true;
    const nueva = await contexto.newPage();
    await nueva.goto(`${SITIO}/en/topic/most-powerful`);
    await hoja(nueva).getByRole("heading", { name: T.titulo.confirmado }).waitFor();
    assert.equal(await nueva.locator("dialog.age-sheet[open]").count(), 0);
    await cdp.send("Page.setWebLifecycleState", { state: "active" });
    await hoja(pagina).getByRole("heading", { name: T.titulo.confirmado }).waitFor();
    assert.equal(await hoja(pagina).locator("[role=alert]").getByText(/\S/).count(), 0, "la primera enseñó un error");
    assert.equal(m.solicitudes.length, 1);
  } finally {
    await contexto.close();
  }
});

test("Xaman regresa a la misma pestaña con la respuesta en camino: la página nueva recoge la sesión", async () => {
  const { m, contexto, pagina } = await visita({ pidio: true });
  try {
    await abrirHoja(pagina);
    await hoja(pagina).getByRole("button", { name: T.unaFirma.yaTengo }).click();
    await hoja(pagina).getByRole("link", { name: /Xaman/ }).first().waitFor();
    // El servidor abre la sesión y su respuesta nunca llega: la página ya se estaba yendo.
    let perdidas = 0;
    await contexto.route("**/api/forum/sign-in/wallet/check", async (ruta) => {
      if (!m.solicitudes[0].firmada || perdidas) return ruta.fallback();
      perdidas += 1;
      return ruta.abort();
    });
    m.solicitudes[0].firmada = true;
    await pagina.waitForRequest("**/api/forum/sign-in/wallet/check");
    await pagina.goto(`${SITIO}/en/topic/most-powerful?back=xaman`);
    await pagina.locator(".wallet-chip").getByText("Violet Axolotl").first().waitFor({ state: "attached" });
    assert.equal(perdidas, 1);
    assert.equal(m.solicitudes.length, 1, "pidió otra firma");
    assert.equal(await pagina.locator(".otro-navegador").count(), 0);
  } finally {
    await contexto.close();
  }
});

test("en la computadora sale el código para escanear, y quien ya tiene cuenta puede entrar primero", async () => {
  const { contexto, pagina } = await visita({ celular: false });
  try {
    await abrirHoja(pagina);
    await hoja(pagina).getByRole("button", { name: T.unaFirma.yaTengo }).waitFor();
    await hoja(pagina).getByRole("button", { name: T.unaFirma.votar }).click();
    await hoja(pagina).getByRole("button", { name: T.unaFirma.volver }).click();
    await pagina.waitForTimeout(100);
    assert.equal(await hoja(pagina).getByRole("button", { name: T.unaFirma.votar }).evaluate((b) => b === document.activeElement), true);
    await pagina.keyboard.press("Enter");
    await pagina.keyboard.type("30");
    await pagina.keyboard.press("Enter");
    await hoja(pagina).locator(".qr").waitFor();
    await cumple(pagina, "código");
    await pagina.screenshot({ path: `${CAPTURAS}una-firma-computadora.png` });
  } finally {
    await contexto.close();
  }
});

// Decisión del 30 de diciembre de 2026 (docs/FIRMA_EN_XAMAN.md, sección 7).
for (const idioma of ["en", "es", "ja", "ko", "pt", "de"] as const) {
  test(`junto al botón de Xaman dice qué cuenta puede firmar, solo si la solicitud lo pide (${idioma})`, async () => {
    const t = DICCIONARIOS[idioma];
    for (const solo of [true, false]) {
      const { contexto, pagina } = await visita({ idioma, dentro: true, solo });
      try {
        await abrirHoja(pagina, t.voto.mesa.votar);
        await hoja(pagina).locator(".choices button").first().click();
        await hoja(pagina).getByRole("link", { name: t.voto.hoja.firma.abrir }).waitFor();
        const nota = hoja(pagina).locator(".solo-esa");
        assert.equal(await nota.count(), solo ? 1 : 0);
        if (!solo) continue;
        assert.equal(await nota.innerText(), t.wallet.soloEsa.replace("{cuenta}", walletLabel(ANA)));
        await cumple(pagina, idioma);
        await nota.scrollIntoViewIfNeeded();
        await pagina.screenshot({ path: `${CAPTURAS}solo-la-conectada-${idioma}.png` });
      } finally {
        await contexto.close();
      }
    }
  });
}

// Visto en un celular el 30 de diciembre de 2026: se volvía a votar porque Xaman regresó en otro navegador.
for (const [idioma, t] of Object.entries({ en: EN, es: ES, ja: JA, ko: KO, pt: PT, de: DE })) {
  test(`si Xaman regresa en otro navegador, se dice arriba y no se pierde nada (${idioma})`, async () => {
    const { contexto, pagina } = await visita({ idioma, ancho: 320, llega: "?back=xaman#comments" });
    try {
      const aviso = pagina.locator(".otro-navegador");
      await aviso.getByText(t.wallet.otroNavegador.que).waitFor();
      assert.equal(new URL(pagina.url()).search, "", "la marca se quedó en la dirección");
      const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).include(".otro-navegador").analyze();
      assert.deepEqual(r.violations.map((v) => v.id), []);
      assert.ok(await pagina.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "se sale a lo ancho");
      await aviso.scrollIntoViewIfNeeded();
      await pagina.screenshot({ path: `${CAPTURAS}otro-navegador-${idioma}.png` });
      const cerrar = aviso.getByRole("button", { name: t.wallet.otroNavegador.cerrar });
      assert.ok((await cerrar.boundingBox())!.height >= 43.5);
      await cerrar.click();
      assert.equal(await aviso.count(), 0);
    } finally {
      await contexto.close();
    }
  });
}

test("de vuelta en el mismo navegador, o con la sesión también aquí, ese aviso no sale", async () => {
  for (const mundo of [{ pidio: true }, { dentro: true }, { llega: "" }]) {
    const { contexto, pagina } = await visita({ llega: "?back=xaman", ...mundo });
    try {
      await pagina.waitForTimeout(400);
      assert.equal(await pagina.locator(".otro-navegador").count(), 0, JSON.stringify(mundo));
      assert.equal(new URL(pagina.url()).search, "");
    } finally {
      await contexto.close();
    }
  }
});

// Preguntar primero, y la edad una vez por temporada (docs/CUENTA.md, secciones 2 y 6).
for (const [idioma, t] of Object.entries({ en: EN, es: ES, ja: JA, ko: KO, pt: PT, de: DE })) {
  const una = t.voto.hoja.unaFirma;
  test(`la hoja pregunta primero si ya votó aquí, y recuerda que ya se conectó una wallet (${idioma})`, async () => {
    const { m, contexto, pagina } = await visita({ idioma, ancho: 320 });
    const orden = () => hoja(pagina).locator(".primera-vez button").allInnerTexts();
    try {
      await abrirHoja(pagina, t.voto.mesa.votar);
      await hoja(pagina).getByRole("heading", { name: una.pregunta }).waitFor();
      assert.deepEqual(await orden(), [una.votar, una.yaTengo]);
      await cumple(pagina, `${idioma}: primera vez`);
      await hoja(pagina).getByRole("heading", { name: una.pregunta }).scrollIntoViewIfNeeded();
      await pagina.screenshot({ path: `${CAPTURAS}primera-vez-${idioma}.png` });
      await pagina.evaluate(() => localStorage.setItem("vr-ya-conecto", "1"));
      await pagina.reload({ waitUntil: "networkidle" });
      await abrirHoja(pagina, t.voto.mesa.votar);
      await hoja(pagina).getByText(una.yaConecto).waitFor();
      assert.deepEqual(await orden(), [una.yaTengo, una.votar]);
      await cumple(pagina, `${idioma}: ya se conectó`);
      await hoja(pagina).getByRole("heading", { name: una.pregunta }).scrollIntoViewIfNeeded();
      await pagina.screenshot({ path: `${CAPTURAS}primera-vez-${idioma}-vuelve.png` });
      assert.equal(m.solicitudes.length, 0);
    } finally {
      await contexto.close();
    }
  });

  test(`en una temporada nueva pregunta la edad una vez antes de votar (${idioma})`, async () => {
    const edad = t.cuenta.edad;
    const { contexto, pagina } = await visita({ idioma, ancho: 320, dentro: true, toca: true });
    try {
      await abrirHoja(pagina, t.voto.mesa.votar);
      await hoja(pagina).getByRole("heading", { name: edad.temporada }).waitFor();
      // La línea de ambiente se lee antes, y no entra en el nombre ni en la nota del campo.
      await hoja(pagina).getByText(edad.mundo).waitFor();
      const campo = hoja(pagina).getByRole("textbox", { name: edad.campo, exact: true });
      assert.ok(!(await campo.evaluate((c) => document.getElementById(c.getAttribute("aria-describedby")!.split(" ")[0])!.textContent!)).includes(edad.mundo));
      await hoja(pagina).getByRole("textbox").fill("12");
      await hoja(pagina).getByRole("button", { name: edad.seguir }).click();
      await hoja(pagina).getByText(t.foro.errores.age_lower).waitFor();
      await hoja(pagina).getByRole("button", { name: edad.corregir }).waitFor();
      await cumple(pagina, `${idioma}: temporada nueva`);
      await hoja(pagina).getByRole("heading", { name: edad.temporada }).scrollIntoViewIfNeeded();
      await pagina.screenshot({ path: `${CAPTURAS}edad-de-temporada-${idioma}.png` });
      await hoja(pagina).getByRole("textbox").fill("30");
      await pagina.keyboard.press("Enter");
      const votar = hoja(pagina).locator(".choices button").first();
      await votar.waitFor();
      assert.equal(await votar.evaluate((b) => b === document.activeElement), true, "el foco se perdió");
      assert.equal(await hoja(pagina).getByRole("textbox").count(), 0);
    } finally {
      await contexto.close();
    }
  });
}

test("quien ya votó por ese candidato conecta y ve su voto: no se le pide otra firma de pago", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    await abrirHoja(pagina);
    await hoja(pagina).getByRole("button", { name: T.unaFirma.yaTengo }).click();
    await pagina.waitForTimeout(300);
    assert.equal(m.solicitudes.length, 1);
    const candidato = (await hoja(pagina).locator("#voto-titulo").innerText()).replace(/^Vote for /, "");
    m.solicitudes[0].candidato = candidato.toLowerCase().replaceAll(" ", "-");
    Object.assign(m, { contado: true });
    m.solicitudes[0].firmada = true;
    await hoja(pagina).getByRole("heading", { name: T.estado.titulo }).waitFor();
    await hoja(pagina).getByText("You've already used your vote here").waitFor();
    assert.equal(await hoja(pagina).getByRole("button", { name: T.opciones.gratis(candidato) }).count(), 0);
    assert.equal(m.solicitudes.length, 1);
    await cumple(pagina, "ya votó aquí");
    await pagina.screenshot({ path: `${CAPTURAS}ya-vote-aqui.png` });
  } finally {
    await contexto.close();
  }
});

test("con menos de 13 no se pide ninguna firma y no se dice por qué", async () => {
  const { m, contexto, pagina } = await visita();
  try {
    await abrirHoja(pagina);
    await hoja(pagina).getByRole("button", { name: T.unaFirma.votar }).click();
    await hoja(pagina).getByRole("textbox").fill("9");
    await hoja(pagina).getByRole("button", { name: EN.cuenta.edad.seguir }).click();
    await hoja(pagina).getByText(EN.cuenta.edad.sinCuenta.texto).waitFor();
    assert.equal(m.solicitudes.length, 0);
    await cumple(pagina, "sin cuenta");
  } finally {
    await contexto.close();
  }
});

const TEXTOS: Record<string, Textos> = { es: ES, pt: PT, de: DE, ja: JA, ko: KO };
for (const idioma of Object.keys(TEXTOS)) {
  test(`en ${idioma} caben los dos pasos, en el celular`, async () => {
    const { contexto, pagina } = await visita({ idioma });
    try {
      const textos = TEXTOS[idioma];
      await abrirHoja(pagina, textos.voto.mesa.votar);
      await hoja(pagina).getByRole("button", { name: textos.voto.hoja.unaFirma.votar }).waitFor();
      await cumple(pagina, `${idioma}: elegir`);
      await pagina.screenshot({ path: `${CAPTURAS}una-firma-${idioma}-1.png` });
      await hoja(pagina).getByRole("button", { name: textos.voto.hoja.unaFirma.votar }).click();
      await hoja(pagina).getByRole("textbox").waitFor();
      await cumple(pagina, `${idioma}: edad`);
      await pagina.screenshot({ path: `${CAPTURAS}una-firma-${idioma}-2.png` });
    } finally {
      await contexto.close();
    }
  });
}

// El primer toque en un teléfono lento (docs/ABRIR_AL_TOQUE.md, "El primer toque").
test("Vote, tocado antes de que cargue la página, abre su hoja al terminar de cargar", async () => {
  const { m, contexto, pagina, soltar } = await visita({ lenta: true });
  try {
    const boton = pagina.locator(".arena-list [data-toque]").nth(1);
    await boton.waitFor();
    const nombre = (await boton.getAttribute("aria-label"))!.replace("Vote for ", "");
    await boton.tap();
    await boton.tap(); // con prisa
    await pagina.waitForTimeout(300);
    assert.equal(await hoja(pagina).count(), 0, "la página todavía no puede responder");
    await pagina.screenshot({ path: `${CAPTURAS}primer-toque-1-sin-cargar.png` });
    soltar();
    await hoja(pagina).getByText(`${nombre} is your pick!`).waitFor();
    await pagina.waitForTimeout(400);
    await pagina.screenshot({ path: `${CAPTURAS}primer-toque-2-responde.png` });
    assert.equal(m.solicitudes.length, 0, "abrir la hoja no pide ninguna firma");
    await pagina.keyboard.press("Escape");
    await pagina.waitForTimeout(500);
    assert.equal(await hoja(pagina).count(), 0, "la hoja volvió a abrirse sola");
  } finally {
    soltar();
    await contexto.close();
  }
});

test("el menú, abierto antes de que cargue la página, no se cierra solo al terminar de cargar", async () => {
  const { contexto, pagina, soltar } = await visita({ lenta: true });
  try {
    await pagina.locator(".menu-boton").tap();
    await pagina.locator(".menu-hoja").waitFor();
    soltar();
    await pagina.waitForLoadState("networkidle");
    await pagina.waitForTimeout(500);
    assert.equal(await pagina.locator(".menu-hoja").isVisible(), true, "el menú se cerró solo");
    // Al ir a otra página sí se cierra.
    await pagina.locator(".menu-hoja a[href='/en/galaxy']").click();
    await pagina.waitForURL("**/en/galaxy");
    await pagina.locator(".menu-hoja").waitFor({ state: "hidden" });
  } finally {
    soltar();
    await contexto.close();
  }
});

test("Connect wallet, tocado tres veces antes de cargar, pide una sola firma", async () => {
  const { m, contexto, pagina, soltar } = await visita({ lenta: true });
  try {
    const boton = pagina.locator(".wallet-chip");
    // La visita lenta vuelve en cuanto la página empieza a llegar. `abrirMenu` mira una sola vez si
    // el botón del menú se ve: si todavía no está pintado, no lo toca y el menú se queda cerrado.
    await pagina.locator(".menu-boton").waitFor();
    await abrirMenu(pagina); // el menú abre sin JavaScript
    await boton.waitFor();
    for (let i = 0; i < 3; i += 1) await boton.tap();
    soltar();
    await pagina.locator('a[href^="https://xumm.app/sign/"]').first().waitFor();
    await pagina.waitForTimeout(800);
    assert.equal(m.solicitudes.length, 1);
    await pagina.screenshot({ path: `${CAPTURAS}primer-toque-3-conectar.png` });
  } finally {
    soltar();
    await contexto.close();
  }
});

// El aviso de medición (docs/MEDICION.md): al final de la página, y otra vez tras el primer voto que cuenta.
test("el aviso de medición no estorba al llegar, y se pregunta tras el primer voto contado", async () => {
  const { m, contexto, pagina } = await visita({ sinContestar: true });
  try {
    await pagina.screenshot({ path: `${CAPTURAS}medicion-1-al-llegar.png` });
    const abajo = pagina.locator("main .aviso-medicion");
    await abajo.waitFor();
    assert.ok((await abajo.boundingBox())!.y > 844 * 2, "sigue en la primera pantalla");
    await abajo.scrollIntoViewIfNeeded();
    await pagina.waitForTimeout(300);
    await pagina.screenshot({ path: `${CAPTURAS}medicion-2-al-final.png` });

    await abrirHoja(pagina);
    await hoja(pagina).getByRole("button", { name: T.unaFirma.votar }).click();
    assert.equal(await hoja(pagina).locator(".aviso-medicion").count(), 0, "antes de votar no se pregunta");
    await hoja(pagina).getByRole("textbox", { name: EN.cuenta.edad.campo }).fill("30");
    await pagina.keyboard.press("Enter");
    await hoja(pagina).getByRole("link", { name: T.firma.abrir }).waitFor();
    m.solicitudes[0].firmada = true;
    m.contado = true;
    await hoja(pagina).getByRole("heading", { name: T.titulo.confirmado }).waitFor();
    const pregunta = hoja(pagina).locator(".aviso-medicion");
    await pregunta.waitFor();
    await cumple(pagina, "la pregunta tras el voto");
    await pregunta.scrollIntoViewIfNeeded();
    await pagina.waitForTimeout(300);
    await pagina.screenshot({ path: `${CAPTURAS}medicion-3-tras-el-voto.png` });
    await pregunta.getByRole("button", { name: EN.medicion.aviso.si }).click();
    const queda = hoja(pagina).locator(".medicion-contestada");
    await queda.waitFor();
    assert.equal(await queda.evaluate((e) => e === document.activeElement), true, "el foco va a la respuesta");
    assert.equal(await pagina.locator(".aviso-medicion").count(), 0, "contestar en la hoja vale para la página");
    await cumple(pagina, "la respuesta");
    await pagina.screenshot({ path: `${CAPTURAS}medicion-4-contestada.png` });
    assert.match((await pagina.evaluate(() => localStorage.getItem("vr_medicion")))!, /^si:[0-9a-f]{32}$/);
  } finally {
    await contexto.close();
  }
});

// La barra va fuera de <main>, y su hoja también: el 2 de enero de 2027 ahí el "Yes" y el "No thanks" no hacían nada.
for (const [donde, celular, contesta, guarda] of [
  ["en el celular", true, EN.medicion.aviso.si, /^si:[0-9a-f]{32}$/],
  ["en la computadora", false, EN.medicion.aviso.no, /^no$/],
] as const) {
  test(`tras votar desde la barra, lejos del tema, la pregunta de medición se contesta (${donde})`, async () => {
    const { m, contexto, pagina } = await visita({ sinContestar: true, dentro: true, celular });
    try {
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
      await contexto.route("**/api/forum/wallet-requests/check", (ruta) => (m.solicitudes[0]?.firmada ? ruta.fulfill({
        json: { meta: { signed: true, resolved: true, cancelled: false, expired: false, app_opened: true }, response: { txid: "TX1", hex: null, dispatched_result: "tesSUCCESS", dispatched_to: null } },
      }) : ruta.fallback()));
      await contexto.addInitScript(() => localStorage.setItem("vr-ultimo", JSON.stringify({
        galaxy: "wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", candidate: "merlin", name: "Merlin", lang: "en", at: Date.now(),
      })));
      await pagina.goto(`${SITIO}/en/fans`, { waitUntil: "networkidle" });
      await pagina.locator("main .aviso-medicion").waitFor({ state: "attached" });
      await pagina.locator('.barra-voto[data-ev="libre"]').click();
      await hoja(pagina).getByRole("button", { name: T.opciones.gratis("Merlin") }).click();
      await hoja(pagina).getByRole("link", { name: T.firma.abrir }).or(hoja(pagina).locator(".qr")).first().waitFor();
      m.solicitudes[0].firmada = true;
      m.contado = true;
      await hoja(pagina).getByRole("heading", { name: T.titulo.confirmado }).waitFor();
      const pregunta = hoja(pagina).locator(".aviso-medicion");
      await pregunta.getByRole("button", { name: contesta }).click();
      const queda = hoja(pagina).locator(".medicion-contestada");
      await queda.waitFor({ timeout: 5_000 });
      assert.equal(await queda.evaluate((e) => e === document.activeElement), true, "el foco va a la respuesta");
      assert.equal(await pagina.locator(".aviso-medicion").count(), 0, "contestar en la hoja vale para la página");
      assert.match((await pagina.evaluate(() => localStorage.getItem("vr_medicion")))!, guarda);
      await cumple(pagina, "la respuesta");
      await pagina.screenshot({ path: `${CAPTURAS}medicion-5-desde-la-barra-${celular ? "celular" : "computadora"}.png` });
    } finally {
      await contexto.close();
    }
  });
}
