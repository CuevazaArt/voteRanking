// La cuenta del fan en un navegador de verdad (docs/CUENTA.md): conectar y
// entrar con una sola firma, la edad, el apodo y la salida.
//
// Usa la librería de Xaman de verdad con un Xaman de mentira: la ventana que
// abre la contesta esta prueba, y el servidor del foro también es de mentira
// (el de verdad se prueba en indexer/tests/test_cuenta.py). Necesita un sitio
// compilado con una clave de Xaman, que no es la que usan las otras pruebas:
//
//   NEXT_PUBLIC_XAMAN_API_KEY=6b0b1c1e-0000-4000-8000-0000000000aa npm run build
//   npm run test:cuenta
//
// Deja capturas en capturas/ para revisarlas a ojo.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page, type Route } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { decirQueNo, decirQueSi, laPregunta } from "../navegador/confirmar.ts";
import { abrirMenu } from "../navegador/menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3190;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const LEO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const TEMAS = [["flavors", "Flavors"], ["nature", "Nature"], ["planets", "Planets"], ["science", "Science"], ["wizards", "Wizards"]]
  .map(([slug, name]) => ({ slug, name }));
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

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

after(async () => {
  await navegador?.close();
  servidor?.kill();
});

type Fan = { address: string; nickname: string; nickname_custom: boolean; age: string | null; votes_hidden: boolean; tastes: string[]; language: string | null; role?: string };
type Mundo = {
  /** Las ventanas de Xaman que se abrieron: cada una es una firma. */
  firmas: URL[];
  llamadas: string[];
  sesion: Fan | null;
  /** Qué hace la persona en Xaman. */
  enXaman: "firma" | "cancela" | "espera";
  cuenta: string;
  /** false: el lector publicado hoy, que no sabe de firmas únicas ni de cuentas. */
  nuevo: boolean;
  /** El servidor le pide las firmas a Xaman (docs/CUENTA.md, sección 2). */
  porServidor?: boolean;
  /** Cuántas entradas pidió el servidor, y si la persona ya firmó la última. */
  pedidas: number;
  firmado: boolean;
  /** Lo que tarda el lector en decir quién está dentro, en milisegundos. */
  tarda?: number;
  falla?: { ruta: string; status: number; error: string };
  /** La imagen del código de Xaman no llega. */
  sinCodigo?: boolean;
};

const jwt = (sub: string) => {
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const ahora = Math.floor(Date.now() / 1000);
  return `${parte({ alg: "RS256" })}.${parte({ sub, iat: ahora, exp: ahora + 86_400, network_type: "TESTNET" })}.firma`;
};

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };

async function visita(cambios: Partial<Mundo> = {}, celular = false): Promise<{ pagina: Page; mundo: Mundo; contexto: BrowserContext }> {
  const mundo: Mundo = { pedidas: 0, firmado: false, firmas: [], llamadas: [], sesion: null, enXaman: "firma", cuenta: ANA, nuevo: true, ...cambios };
  const contexto = await navegador!.newContext({
    locale: "en", reducedMotion: "reduce",
    ...(celular ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 860 } }),
  });
  const miembro = (f: Fan | null) => f && ({ role: "fan", muted_until: null, practice: false, ...f });
  let nonce = 0;
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    const metodo = ruta.request().method();
    mundo.llamadas.push(`${metodo} ${camino}`);
    const dar = (json: object, status = 200) => ruta.fulfill({ status, json });
    if (mundo.falla?.ruta === camino) return dar({ error: mundo.falla.error, detail: "nope" }, mundo.falla.status);
    const cuerpo = ruta.request().postDataJSON() ?? {};
    switch (camino) {
      case "me":
        if (mundo.tarda) await new Promise((listo) => setTimeout(listo, mundo.tarda));
        return dar(mundo.nuevo
          ? { member: miembro(mundo.sesion), account: { single_signature: true, pay_permit: true, owner_votes: true, max_tastes: 3, server_requests: Boolean(mundo.porServidor) } }
          : { member: null });
      case "sign-in/receipt/challenge":
        nonce += 1;
        return dar({ nonce: `reto-${nonce}`, expires_at: new Date(Date.now() + 600_000).toISOString() });
      case "sign-in/receipt": {
        assert.equal(cuerpo.nonce, mundo.firmas.at(-1)?.searchParams.get("state") ?? cuerpo.nonce, "el comprobante va con su reto");
        const { sub } = JSON.parse(Buffer.from(cuerpo.receipt.split(".")[1], "base64url").toString());
        mundo.sesion = { address: sub, nickname: "Violet Axolotl", nickname_custom: false, age: null, votes_hidden: false, tastes: [], language: null };
        return dar({ member: miembro(mundo.sesion) });
      }
      case "sign-in/wallet": {
        mundo.pedidas += 1;
        mundo.firmado = false;
        const uuid = `00000000-0000-4000-8000-00000000000${mundo.pedidas}`;
        return dar({ uuid, nonce: `n${mundo.pedidas}`, link: `https://xumm.app/sign/${uuid}`, qr: "https://xumm.app/codigo.svg", pushed: false });
      }
      case "sign-in/wallet/check": {
        const meta = { signed: mundo.firmado, resolved: mundo.firmado, cancelled: false, expired: false, app_opened: false };
        if (!mundo.firmado) return dar({ meta });
        mundo.sesion = { address: mundo.cuenta, nickname: "Violet Axolotl", nickname_custom: false, age: null, votes_hidden: false, tastes: [], language: null };
        return dar({ meta, member: miembro(mundo.sesion), push: null });
      }
      case "sign-in/wallet/cancel":
        return dar({ result: { cancelled: true } });
      case "account/age":
        if (cuerpo.years < 13) { mundo.sesion = null; return dar({ member: null }); }
        mundo.sesion!.age = cuerpo.years < 18 ? "teen" : "adult";
        return dar({ member: miembro(mundo.sesion) });
      case "account/nickname":
        Object.assign(mundo.sesion!, metodo === "DELETE"
          ? { nickname: "Sunny Otter", nickname_custom: false } : { nickname: cuerpo.nickname, nickname_custom: true });
        return dar({ member: miembro(mundo.sesion) });
      case "account/tastes":
        if (metodo === "GET") return dar({ max: 3, options: TEMAS });
        mundo.sesion!.tastes = cuerpo.tastes;
        return dar({ member: miembro(mundo.sesion) });
      case "account/language":
        mundo.sesion!.language = cuerpo.lang;
        return dar({ member: miembro(mundo.sesion) });
      case "account":
        assert.equal(metodo, "DELETE");
        mundo.sesion = null;
        return dar({ member: null });
      case "account/votes-hidden":
        mundo.sesion!.votes_hidden = cuerpo.hidden;
        return dar({ member: miembro(mundo.sesion) });
      case "sign-out":
        mundo.sesion = null;
        return dar({ ok: true });
      default:
        return dar({ error: "no_server", detail: "" }, 503);
    }
  });
  // Xaman de mentira: la ventana contesta como lo hace la suya.
  await contexto.route("https://oauth2.xumm.app/**", async (ruta) => {
    const url = new URL(ruta.request().url());
    if (url.pathname === "/userinfo") {
      return ruta.fulfill({ json: { sub: mundo.cuenta, account: mundo.cuenta }, headers: CORS });
    }
    mundo.firmas.push(url);
    const vuelta = `${SITIO}/en?access_token=${jwt(mundo.cuenta)}&state=${url.searchParams.get("state")}&token_type=bearer`;
    const mensaje = mundo.enXaman === "firma"
      ? { source: "xumm_sign_request_resolved", options: { full_redirect_uri: vuelta } }
      : { source: "xumm_sign_request_rejected", options: { error_description: "cancelled" } };
    return ruta.fulfill({
      contentType: "text/html",
      body: mundo.enXaman === "espera" ? "<p>Xaman</p>" : `<script>opener.postMessage(${JSON.stringify(JSON.stringify(mensaje))}, "*"); close();</script>`,
    });
  });
  await contexto.routeWebSocket("wss://xumm.app/**", () => {});
  await contexto.route("https://xumm.app/codigo.svg", (ruta) => mundo.sinCodigo ? ruta.abort() : ruta.fulfill({
    contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><path d="M0 0h60v60H0zM120 0h60v60h-60zM0 120h60v60H0zM80 80h20v20H80z"/></svg>',
  }));
  await contexto.route((url) => url.host === "xumm.app" && url.pathname !== "/codigo.svg", (ruta) =>
    ruta.fulfill({ json: { pong: true, auth: {}, jwtData: { sub: mundo.cuenta } }, headers: CORS }));
  const pagina = await contexto.newPage();
  return { pagina, mundo, contexto };
}

async function llegar(pagina: Page, ruta = "/en") {
  await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
}

/** Este navegador ya había pedido una firma cuando la página vuelve a cargar. Se
 * apunta antes que nada: puesto desde fuera, compite con la página al arrancar. */
const firmaPedida = (contexto: BrowserContext, nonce: string) =>
  contexto.addInitScript((n) => {
    if (sessionStorage.getItem("pedida")) return;
    sessionStorage.setItem("pedida", "sí");
    localStorage.setItem("vr-firma", JSON.stringify({ nonce: n, vence: Date.now() + 600_000 }));
  }, nonce);

async function sinFallasDeAccesibilidad(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), []);
}

/** Nada se sale de la pantalla a lo ancho, y lo que se toca mide al menos 44 px de alto. */
async function cabe(pagina: Page, donde: string) {
  const mal = await pagina.locator(donde).evaluate((caja) => {
    const ancho = document.documentElement.clientWidth;
    const fuera = [caja, ...caja.querySelectorAll("*")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 1 && r.height > 1 && (r.right > ancho + 1 || r.left < -1);
    });
    const chicos = [...caja.querySelectorAll("button:not(.link-button), input")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.height > 0 && r.height < 43.5;
    });
    return [...fuera, ...chicos].map((e) => `${e.tagName}.${e.className} ${JSON.stringify(e.getBoundingClientRect())}`);
  });
  assert.deepEqual(mal, []);
}

const conectar = (pagina: Page) => pagina.getByRole("button", { name: "Connect wallet" }).first();
const chip = (pagina: Page) => pagina.locator(".account-chip");
const edad = (pagina: Page) => pagina.locator("dialog.age-sheet");
/** Contesta la edad y se salta los gustos, como quien tiene prisa. */
async function abrirCuenta(pagina: Page) {
  await abrirMenu(pagina);
  await conectar(pagina).click();
  await edad(pagina).getByRole("textbox").fill("34");
  await edad(pagina).getByRole("button", { name: "Continue" }).click();
  await edad(pagina).getByRole("button", { name: "Skip" }).click();
  await edad(pagina).waitFor({ state: "hidden" });
}
const hoja = (pagina: Page) => pagina.locator("dialog.account-sheet");

for (const celular of [false, true]) {
  test(`una sola firma conecta y entra (${celular ? "celular" : "computadora"})`, async () => {
    const { pagina, mundo, contexto } = await visita({}, celular);
    const nombre = celular ? "celular" : "computadora";
    try {
      await llegar(pagina);
      assert.equal(mundo.firmas.length, 0, "mirar no pide nada");
      await pagina.screenshot({ path: `${CAPTURAS}${nombre}-1-antes.png` });
      await abrirMenu(pagina);
      await conectar(pagina).click();
      // La edad: una pregunta neutral, sin empezar con una respuesta puesta.
      await edad(pagina).getByRole("heading").waitFor();
      assert.equal(await edad(pagina).getByRole("textbox").inputValue(), "");
      await sinFallasDeAccesibilidad(pagina, "dialog.age-sheet");
      await cabe(pagina, "dialog.age-sheet");
      await pagina.screenshot({ path: `${CAPTURAS}${nombre}-2-edad.png` });
      await edad(pagina).getByRole("textbox").fill("doce");
      await edad(pagina).getByRole("button", { name: "Continue" }).click();
      await edad(pagina).getByRole("alert").waitFor();
      await edad(pagina).getByRole("textbox").fill("34");
      await edad(pagina).getByRole("button", { name: "Continue" }).click();
      // Los gustos se ofrecen una vez, sin nada marcado, y se pueden saltar.
      await edad(pagina).getByRole("heading", { name: "What do you like most?" }).waitFor();
      await edad(pagina).getByRole("button", { name: "Flavors" }).waitFor();
      assert.equal(await edad(pagina).locator('[aria-pressed="true"]').count(), 0);
      await sinFallasDeAccesibilidad(pagina, "dialog.age-sheet");
      await cabe(pagina, "dialog.age-sheet");
      await pagina.screenshot({ path: `${CAPTURAS}${nombre}-2b-temas.png` });
      await edad(pagina).getByRole("button", { name: "Skip" }).click();
      await edad(pagina).waitFor({ state: "hidden" });
      assert.deepEqual(mundo.sesion?.tastes, []);
      assert.equal(mundo.sesion?.language, "en", "el idioma sale del sitio");

      await abrirMenu(pagina);
      assert.match(await chip(pagina).innerText(), /Violet Axolotl\s+Connected/);
      assert.ok(!(await pagina.locator("header").innerText()).includes(ANA.slice(0, 6)), "la dirección no sale en la cabecera");
      await sinFallasDeAccesibilidad(pagina, "header");
      await cabe(pagina, ".account-chip");
      await pagina.screenshot({ path: `${CAPTURAS}${nombre}-3-dentro.png` });

      await abrirMenu(pagina);
      await chip(pagina).click();
      await hoja(pagina).getByText(ANA).waitFor();
      await sinFallasDeAccesibilidad(pagina, "dialog.account-sheet");
      await cabe(pagina, "dialog.account-sheet");
      await pagina.screenshot({ path: `${CAPTURAS}${nombre}-4-cuenta.png` });
      await hoja(pagina).getByRole("textbox").fill("Ana Luz");
      await hoja(pagina).getByRole("button", { name: "Save" }).click();
      await hoja(pagina).getByRole("heading", { name: "Ana Luz" }).waitFor();
      // Borrar el apodo pregunta antes, en la hoja de confirmar, que se abre encima de la de la cuenta.
      const borrarApodo = hoja(pagina).getByRole("button", { name: "Delete my nickname" });
      await borrarApodo.click();
      await decirQueNo(pagina, "Delete my nickname");
      assert.ok(await hoja(pagina).evaluate((d) => (d as HTMLDialogElement).open), "decir que no cerró la hoja de la cuenta");
      assert.ok(await borrarApodo.evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
      assert.equal(await hoja(pagina).getByRole("heading", { name: "Ana Luz" }).count(), 1, "decir que no borró el apodo");
      await borrarApodo.click();
      await decirQueSi(pagina, "Delete my nickname");
      await hoja(pagina).getByRole("heading", { name: "Sunny Otter" }).waitFor();

      assert.equal(mundo.firmas.length, 1, "fue una sola firma");
      assert.equal(mundo.firmas[0].searchParams.get("force_network"), "TESTNET");
      assert.match(mundo.firmas[0].searchParams.get("state") ?? "", /^reto-\d+$/);

      await hoja(pagina).getByRole("button", { name: "Sign out" }).click();
      await abrirMenu(pagina);
      await conectar(pagina).waitFor();
      assert.equal(mundo.sesion, null);
      assert.equal(await pagina.evaluate(() => localStorage.getItem("XummPkceJwt")), null, "la firma se olvida en el navegador");
    } finally {
      await contexto.close();
    }
  });
}

// Pedido del 24 de diciembre: que la página en blanco de Xaman no se vea nunca.
for (const celular of [false, true]) {
  test(`cuando el servidor pide la firma, conectar no abre ninguna página de Xaman (${celular ? "celular" : "computadora"})`, async () => {
    const { pagina, mundo, contexto } = await visita({ porServidor: true }, celular);
    const nombre = celular ? "celular" : "computadora";
    try {
      await llegar(pagina);
      await abrirMenu(pagina);
      await conectar(pagina).click();
      const abrir = pagina.getByRole("link", { name: "Open Xaman" });
      await abrir.waitFor();
      assert.match(await abrir.getAttribute("href") ?? "", /^https:\/\/xumm\.app\/sign\//);
      // En la computadora, el código grande va en su propia hoja; en el celular, el aviso con su botón.
      const donde = celular ? ".account-espera" : "dialog.conexion-sheet[open]";
      const codigo = pagina.locator(donde).getByAltText("QR code to connect with Xaman");
      assert.equal(await codigo.isVisible(), !celular, "el código solo sirve en la computadora");
      assert.equal(await pagina.locator('img[alt="QR code to connect with Xaman"]:visible').count(), celular ? 0 : 1, "un solo código a la vista");
      if (!celular) {
        const caja = (await codigo.boundingBox())!;
        assert.ok(caja.width >= 280, `el código mide ${caja.width}`);
        assert.deepEqual(await pagina.locator(`${donde} li strong`).allInnerTexts(), ["Open Xaman", "Scan the code", "Slide to sign"]);
      }
      await sinFallasDeAccesibilidad(pagina, donde);
      await cabe(pagina, donde);
      await pagina.screenshot({ path: `${CAPTURAS}${nombre}-7-abrir-xaman.png` });
      mundo.firmado = true;
      await edad(pagina).getByRole("heading").waitFor();
      await edad(pagina).getByRole("textbox").fill("34");
      await edad(pagina).getByRole("button", { name: "Continue" }).click();
      await edad(pagina).getByRole("button", { name: "Skip" }).click();
      await abrirMenu(pagina);
      await chip(pagina).getByText("Connected").waitFor();
      assert.equal(contexto.pages().length, 1, "se abrió otra página");
      assert.equal(mundo.firmas.length, 0, "se abrió la ventana de Xaman");
      // Al volver otro día sigue conectada: la wallet dura lo que la sesión.
      await llegar(pagina, "/en/jury-room");
      await abrirMenu(pagina);
      await chip(pagina).getByText("Connected").waitFor();
      assert.equal(mundo.pedidas, 1, "pidió otra firma");
    } finally {
      await contexto.close();
    }
  });
}

// La Sala del jurado tiene su propio botón de entrar: con los dos avisos a la vez, y el de
// arriba transparente, no se leía ninguno (visto en el sitio el 24 de diciembre).
for (const celular of [false, true]) {
  test(`conectar desde la cabecera deja un solo aviso, y se lee (${celular ? "celular" : "computadora"})`, async () => {
    const { pagina, contexto } = await visita({ porServidor: true }, celular);
    try {
      await llegar(pagina, "/en/jury-room");
      await abrirMenu(pagina);
      await conectar(pagina).click();
      const aviso = pagina.locator(celular ? ".account-espera" : "dialog.conexion-sheet[open]");
      await aviso.getByRole("link", { name: "Open Xaman" }).waitFor();
      assert.equal(await pagina.getByRole("link", { name: "Open Xaman" }).count(), 1, "sale dos veces");
      assert.equal(await aviso.evaluate((e) => e.contains(document.activeElement)), true, "el foco se fue a otro lado");
      const fondo = await aviso.evaluate((e) => getComputedStyle(e).backgroundColor);
      assert.match(fondo, /^rgb\(/, `el aviso se transparenta: ${fondo}`);
    } finally {
      await contexto.close();
    }
  });
}

test("en la computadora, conectar desde la Sala del jurado abre la misma hoja, y Escape cancela y devuelve el foco", async () => {
  const { pagina, contexto } = await visita({ porServidor: true });
  try {
    await llegar(pagina, "/en/jury-room");
    const boton = pagina.locator(".forum-door button").first();
    await boton.click();
    const hojaDeConectar = pagina.locator("dialog.conexion-sheet[open]");
    await hojaDeConectar.waitFor();
    assert.equal(await pagina.locator(".xaman-espera:visible").count(), 0, "un solo aviso");
    await pagina.keyboard.press("Escape");
    await hojaDeConectar.waitFor({ state: "detached" });
    await pagina.waitForFunction(() => document.activeElement?.closest(".forum-door") !== null);
    assert.equal(await boton.isEnabled(), true);
  } finally {
    await contexto.close();
  }
});

test("en el celular, conectar desde un texto a medias deja a la vista cómo abrir Xaman y cómo cancelar, y el foco vuelve al botón", async () => {
  const { pagina, contexto } = await visita({ porServidor: true }, true);
  try {
    await llegar(pagina, "/en/jury-room");
    await pagina.getByRole("button", { name: "Start a thread" }).click();
    const formulario = pagina.locator("form.forum-form");
    await formulario.locator("#hilo-titulo").fill("Size or texture?");
    await formulario.locator("textarea").fill("Texture matters more than size.");
    const publicar = formulario.locator("button[type=submit]");
    await publicar.click();
    await formulario.getByRole("link", { name: /^Open Xaman/ }).waitFor();
    await formulario.getByRole("button", { name: "Cancel", exact: true }).click();
    await formulario.getByRole("link", { name: /^Open Xaman/ }).waitFor({ state: "detached" });
    await pagina.waitForFunction(() => document.activeElement?.matches("form.forum-form button[type=submit]"));
    assert.equal(await formulario.locator("textarea").inputValue(), "Texture matters more than size.");
  } finally {
    await contexto.close();
  }
});

test("si el código no carga, la hoja lo dice y ofrece abrir Xaman", async () => {
  const { pagina, contexto } = await visita({ porServidor: true, sinCodigo: true });
  try {
    await llegar(pagina);
    await conectar(pagina).click();
    const hojaDeConectar = pagina.locator("dialog.conexion-sheet[open]");
    await hojaDeConectar.getByText("The code didn't load").waitFor();
    const abrir = hojaDeConectar.getByRole("link", { name: "Open Xaman instead" });
    assert.equal(await abrir.count(), 1);
    assert.match(await abrir.getAttribute("href") ?? "", /^https:\/\/xumm\.app\/sign\//);
    await sinFallasDeAccesibilidad(pagina, "dialog.conexion-sheet[open]");
    await cabe(pagina, "dialog.conexion-sheet[open]");
    await pagina.screenshot({ path: `${CAPTURAS}computadora-7-sin-codigo.png` });
  } finally {
    await contexto.close();
  }
});

test("al volver, la sesión sigue abierta sin firmar otra vez", async () => {
  const { pagina, mundo, contexto } = await visita();
  try {
    await llegar(pagina);
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    await chip(pagina).getByText("Connected").waitFor();
    await llegar(pagina, "/en/jury-room");
    await abrirMenu(pagina);
    await chip(pagina).getByText("Connected").waitFor();
    assert.equal(mundo.firmas.length, 1);
    // Cuando Xaman olvida la firma (24 horas), la cuenta sigue y se dice qué falta.
    await pagina.evaluate(() => localStorage.removeItem("XummPkceJwt"));
    await llegar(pagina, "/en/jury-room");
    await abrirMenu(pagina);
    await chip(pagina).getByText("Connect again").waitFor();
    await abrirMenu(pagina);
    await chip(pagina).click();
    await sinFallasDeAccesibilidad(pagina, "dialog.account-sheet");
    await pagina.screenshot({ path: `${CAPTURAS}computadora-5-firma-vencida.png` });
    await hoja(pagina).getByRole("button", { name: "Connect again" }).click();
    await hoja(pagina).getByText("Connected").waitFor();
    assert.equal(mundo.firmas.length, 2);
  } finally {
    await contexto.close();
  }
});

test("sin movimiento, la hoja no salta al abrirse: un toque rápido no se pierde", async () => {
  const { pagina, contexto } = await visita();
  try {
    await llegar(pagina);
    // Dónde está el botón en cada cuadro, desde el primero en que se ve la hoja.
    await pagina.evaluate(() => {
      const vistos: number[] = ((window as unknown as { vistos: number[] }).vistos = []);
      const mira = () => {
        const boton = document.querySelector("dialog.age-sheet[open] button[type=submit]");
        if (boton) vistos.push(Math.round(boton.getBoundingClientRect().y));
        if (vistos.length < 20) requestAnimationFrame(mira);
      };
      new MutationObserver(mira).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
      mira();
    });
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await edad(pagina).getByRole("textbox").waitFor();
    await pagina.waitForFunction(() => (window as unknown as { vistos: number[] }).vistos.length >= 20);
    const vistos = await pagina.evaluate(() => (window as unknown as { vistos: number[] }).vistos);
    assert.equal(new Set(vistos).size, 1, `el botón se movió: ${vistos.join(", ")}`);
  } finally {
    await contexto.close();
  }
});

test("salir y volver a conectar no abre sola la hoja de la cuenta", async () => {
  const { pagina, contexto } = await visita();
  try {
    await llegar(pagina);
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    await chip(pagina).click();
    await hoja(pagina).getByRole("button", { name: "Sign out" }).click();
    await abrirMenu(pagina);
    await conectar(pagina).waitFor();
    // El foco no se pierde con la hoja: pasa al botón que quedó en su lugar.
    await pagina.waitForFunction(() => document.activeElement?.textContent === "Connect wallet");
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    await chip(pagina).getByText("Connected").waitFor();
    assert.equal(await pagina.locator("dialog[open]").count(), 0);
  } finally {
    await contexto.close();
  }
});

// Pedido del 30 de diciembre de 2026: salir es un control básico y tiene que estar a la mano.
test("en el celular se sale desde el menú, junto a la cuenta, y en la hoja está arriba", async () => {
  const { pagina, mundo, contexto } = await visita({}, true);
  try {
    await llegar(pagina);
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    if (CAPTURAS) await pagina.screenshot({ path: `${CAPTURAS}salir-menu.png` });
    await chip(pagina).click();
    // Sin deslizar la hoja, y lejos de borrar la cuenta.
    const arriba = await hoja(pagina).getByRole("button", { name: "Sign out" }).boundingBox();
    const borrar = await hoja(pagina).getByRole("button", { name: "Delete my account" }).boundingBox();
    assert.ok(arriba && arriba.height >= 44 && arriba.y + arriba.height < 400, JSON.stringify(arriba));
    assert.ok(borrar && borrar.y - arriba.y > 400, "salir quedó junto a borrar la cuenta");
    await hoja(pagina).getByRole("button", { name: "Close" }).click();
    await abrirMenu(pagina);
    const salir = pagina.locator(".menu-hoja").getByRole("button", { name: "Sign out" });
    assert.ok((await salir.boundingBox())!.height >= 44);
    // También cabe en el celular más angosto.
    await pagina.setViewportSize({ width: 320, height: 700 });
    const [suya, menu] = await Promise.all([salir.boundingBox(), pagina.locator(".menu-hoja").boundingBox()]);
    assert.ok(suya!.x + suya!.width <= menu!.x + menu!.width - 10, JSON.stringify({ suya, menu }));
    if (CAPTURAS) await pagina.screenshot({ path: `${CAPTURAS}salir-menu-320.png` });
    // Sin conexión la sesión sigue abierta: se dice, y el menú no tapa el aviso.
    const sinRed = (r: Route) => r.abort();
    await pagina.route("**/api/forum/sign-out", sinRed);
    await salir.click();
    await pagina.locator(".account-fallo").getByRole("alert").waitFor();
    assert.equal(await pagina.locator(".menu-hoja:popover-open").count(), 0);
    await pagina.unroute("**/api/forum/sign-out", sinRed);
    await pagina.locator(".account-quitar").click();
    await abrirMenu(pagina);
    await salir.click();
    await conectar(pagina).waitFor();
    await pagina.waitForFunction(() => document.activeElement?.textContent === "Connect wallet");
    assert.equal(mundo.sesion, null);
    assert.equal(await salir.count(), 0);
  } finally {
    await contexto.close();
  }
});

test("cancelar en Xaman no conecta nada y se puede volver a intentar con otro reto", async () => {
  const { pagina, mundo, contexto } = await visita({ enXaman: "cancela" });
  try {
    await llegar(pagina);
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await pagina.locator(".account-error").getByText("You didn't sign").waitFor();
    assert.equal(mundo.sesion, null);
    mundo.enXaman = "firma";
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await edad(pagina).getByRole("heading").waitFor();
    const [uno, dos] = mundo.firmas.map((u) => u.searchParams.get("state"));
    assert.notEqual(uno, dos);
  } finally {
    await contexto.close();
  }
});

test("sin edad para tener cuenta: se dice con amabilidad, y mirar sigue abierto", async () => {
  const { pagina, mundo, contexto } = await visita();
  try {
    await llegar(pagina);
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await edad(pagina).getByRole("textbox").fill("12");
    await edad(pagina).getByRole("button", { name: "Continue" }).click();
    await edad(pagina).getByRole("heading", { name: "Thanks for answering" }).waitFor();
    await sinFallasDeAccesibilidad(pagina, "dialog.age-sheet");
    await pagina.screenshot({ path: `${CAPTURAS}computadora-6-sin-cuenta.png` });
    await edad(pagina).getByRole("button", { name: "Keep exploring" }).click();
    // Este navegador no deja probar otra respuesta enseguida.
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await pagina.locator(".account-error").waitFor();
    assert.equal(mundo.firmas.length, 1);
    assert.equal(mundo.sesion, null);
  } finally {
    await contexto.close();
  }
});

test("Escape en la pregunta de la edad sale: no queda una cuenta a medias", async () => {
  const { pagina, mundo, contexto } = await visita();
  try {
    await llegar(pagina);
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await edad(pagina).getByRole("textbox").waitFor();
    await pagina.evaluate(() => localStorage.setItem("vr-borradores", JSON.stringify({ abrir: { texto: "Mango", at: Date.now() } })));
    await pagina.keyboard.press("Escape");
    await abrirMenu(pagina);
    await conectar(pagina).waitFor();
    assert.ok(mundo.llamadas.includes("POST sign-out"));
    // No terminó de entrar: lo que escribió antes de firmar sigue ahí.
    assert.match(await pagina.evaluate(() => localStorage.getItem("vr-borradores")) ?? "", /Mango/);
  } finally {
    await contexto.close();
  }
});

test("en otra red se dice qué hacer, y la wallet no queda conectada", async () => {
  const { pagina, contexto } = await visita({ falla: { ruta: "sign-in/receipt", status: 401, error: "wrong_network" } });
  try {
    await llegar(pagina);
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await pagina.locator(".account-error").getByText("switch to XRPL Testnet").waitFor();
    await pagina.screenshot({ path: `${CAPTURAS}computadora-7-otra-red.png` });
    assert.equal(await conectar(pagina).count(), 1);
  } finally {
    await contexto.close();
  }
});

test("si Xaman vuelve recargando la página, la firma no se pierde", async () => {
  const { pagina, mundo, contexto } = await visita({}, true);
  try {
    await firmaPedida(contexto, "reto-9");
    await llegar(pagina, `/en?access_token=${jwt(ANA)}&state=reto-9&token_type=bearer`);
    await edad(pagina).getByRole("heading").waitFor();
    assert.equal(mundo.sesion?.address, ANA);
    assert.equal(mundo.firmas.length, 0, "sin abrir otra ventana");
    assert.ok(!pagina.url().includes("access_token"), "el comprobante sale de la dirección");
  } finally {
    await contexto.close();
  }
});

test("al conectar, Xaman vuelve en el idioma que la persona acaba de elegir", async () => {
  const { pagina, mundo, contexto } = await visita({ enXaman: "cancela" }, true);
  try {
    // La librería de Xaman nace en inglés, y el cambio de idioma no recarga la página.
    await llegar(pagina);
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await pagina.getByText("You didn't sign").first().waitFor();
    await abrirMenu(pagina);
    await pagina.locator("details.idioma summary").click();
    await pagina.locator("details.idioma").getByRole("link", { name: "Español" }).click();
    await pagina.waitForURL("**/es");
    mundo.enXaman = "espera";
    await abrirMenu(pagina);
    await pagina.getByRole("button", { name: "Conectar wallet" }).first().click();
    await pagina.waitForTimeout(500);
    const pedida = mundo.firmas.at(-1)!;
    assert.equal(mundo.firmas.length, 2);
    assert.equal(pedida.searchParams.get("redirect_uri"), `${SITIO}/es`);

    // Xaman abre esa dirección en otra pestaña, y ahí sigue en español y ya dentro.
    const nueva = await contexto.newPage();
    await nueva.goto(`${pedida.searchParams.get("redirect_uri")}?access_token=${jwt(ANA)}&state=${pedida.searchParams.get("state")}&token_type=bearer`);
    await edad(nueva).getByRole("textbox").waitFor();
    assert.equal(new URL(nueva.url()).pathname, "/es");
    assert.equal(await nueva.locator("html").getAttribute("lang"), "es");
  } finally {
    await contexto.close();
  }
});

test("si la wallet despierta antes de que conteste el servidor, la vuelta de Xaman no se pierde", async () => {
  const { pagina, mundo, contexto } = await visita({ tarda: 2500 }, true);
  try {
    await firmaPedida(contexto, "reto-9");
    await pagina.goto(`${SITIO}/en?access_token=${jwt(ANA)}&state=reto-9&token_type=bearer`, { waitUntil: "load" });
    // Un dedo cerca del botón con el servidor lento: la librería de Xaman nace
    // ya, lee la respuesta de la dirección y la borra antes de que la página mire.
    await assert.doesNotReject(async () => {
      for (let i = 0; i < 40 && pagina.url().includes("access_token"); i += 1) {
        await abrirMenu(pagina);
        await conectar(pagina).focus();
        await pagina.waitForTimeout(50);
        await conectar(pagina).blur();
      }
    });
    assert.ok(!pagina.url().includes("access_token"), "la librería ya se llevó la respuesta");
    assert.ok(!mundo.llamadas.some((l) => l.includes("receipt")), "y el servidor todavía no contesta");
    await edad(pagina).getByRole("heading").waitFor();
    assert.equal(mundo.sesion?.address, ANA);
    assert.equal(mundo.firmas.length, 0, "sin abrir otra ventana");
  } finally {
    await contexto.close();
  }
});

test("tocar Conectar antes de que conteste el servidor no pierde la firma en camino", async () => {
  const { pagina, contexto } = await visita({ enXaman: "espera", tarda: 3000 });
  try {
    await pagina.goto(`${SITIO}/en`, { waitUntil: "load" });
    const contesta = pagina.waitForResponse("**/api/forum/me");
    const ventana = contexto.waitForEvent("page");
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await ventana;
    const apunte = () => pagina.evaluate(() => localStorage.getItem("vr-firma"));
    assert.ok(await apunte(), "la firma pedida queda apuntada");
    await contesta;
    await pagina.waitForTimeout(500);
    assert.ok(await apunte(), "y sigue ahí cuando el servidor contesta");
  } finally {
    await contexto.close();
  }
});

test("un enlace ajeno con el comprobante de otra persona no mete a nadie en su cuenta", async () => {
  const { pagina, mundo, contexto } = await visita();
  try {
    await llegar(pagina, `/en?access_token=${jwt(LEO)}&state=reto-ajeno&token_type=bearer`);
    await abrirMenu(pagina);
    await conectar(pagina).waitFor();
    await pagina.waitForFunction(() => !location.href.includes("access_token"));
    assert.ok(!mundo.llamadas.includes("POST sign-in/receipt"));
    await pagina.locator(".account-error").getByText("started in another browser").waitFor();
    // Tampoco al abrir una hoja de voto, que carga la librería de Xaman.
    await abrirMenu(pagina);
    await conectar(pagina).hover();
    await pagina.waitForTimeout(1500);
    assert.equal(await pagina.evaluate(() => localStorage.getItem("XummPkceJwt")), null);
  } finally {
    await contexto.close();
  }
});

test("con el lector de hoy, la vuelta de Xaman recargando la página también conecta", async () => {
  const { pagina, contexto } = await visita({ nuevo: false }, true);
  try {
    await firmaPedida(contexto, "mio");
    await llegar(pagina, `/en?access_token=${jwt(ANA)}&state=mio&token_type=bearer`);
    await abrirMenu(pagina);
    await chip(pagina).getByText("Connected").waitFor();
  } finally {
    await contexto.close();
  }
});

test("con el lector de hoy, conectar sigue funcionando como antes", async () => {
  const { pagina, mundo, contexto } = await visita({ nuevo: false });
  try {
    await llegar(pagina);
    await abrirMenu(pagina);
    await conectar(pagina).click();
    await abrirMenu(pagina);
    await chip(pagina).getByText("Connected").waitFor();
    assert.equal(await edad(pagina).isVisible(), false);
    assert.ok(!mundo.llamadas.some((l) => l.includes("receipt")));
    await abrirMenu(pagina);
    await chip(pagina).click();
    await hoja(pagina).getByText(ANA).waitFor();
    assert.equal(await hoja(pagina).getByRole("textbox").count(), 0, "sin apodos no se ofrece cambiarlo");
    await hoja(pagina).getByRole("button", { name: "Sign out" }).click();
    await abrirMenu(pagina);
    await conectar(pagina).waitFor();
  } finally {
    await contexto.close();
  }
});

for (const celular of [false, true]) {
  test(`el voto oculto se prende y se apaga desde la cuenta (${celular ? "celular" : "computadora"})`, async () => {
    const { pagina, mundo, contexto } = await visita({}, celular);
    try {
      await llegar(pagina);
      await abrirCuenta(pagina);
      await abrirMenu(pagina);
      await chip(pagina).click();
      const interruptor = hoja(pagina).getByRole("switch", { name: "Hidden on voteRanking" });
      assert.equal(await interruptor.getAttribute("aria-checked"), "false", "empieza apagado");
      await hoja(pagina).getByText("It isn't a secret vote").waitFor();
      await interruptor.focus();
      await pagina.keyboard.press("Space");
      await hoja(pagina).getByRole("status").getByText("no longer says").waitFor();
      assert.equal(await interruptor.getAttribute("aria-checked"), "true");
      assert.equal(mundo.sesion?.votes_hidden, true);
      await sinFallasDeAccesibilidad(pagina, "dialog.account-sheet");
      await cabe(pagina, "dialog.account-sheet");
      await interruptor.scrollIntoViewIfNeeded();
      await pagina.screenshot({ path: `${CAPTURAS}${celular ? "celular" : "computadora"}-8-voto-oculto.png` });
      // Se queda al recargar, y se apaga igual de fácil.
      await llegar(pagina);
      await abrirMenu(pagina);
      await chip(pagina).click();
      assert.equal(await interruptor.getAttribute("aria-checked"), "true");
      await interruptor.click();
      await hoja(pagina).getByRole("status").getByText("Off.").waitFor();
      assert.equal(mundo.sesion?.votes_hidden, false);
    } finally {
      await contexto.close();
    }
  });
}

test("si el cambio no se guarda, el interruptor no miente", async () => {
  const { pagina, contexto } = await visita({ falla: { ruta: "account/votes-hidden", status: 500, error: "error" } });
  try {
    await llegar(pagina);
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    await chip(pagina).click();
    const interruptor = hoja(pagina).getByRole("switch");
    await interruptor.click();
    await hoja(pagina).getByRole("alert").waitFor();
    assert.equal(await interruptor.getAttribute("aria-checked"), "false");
  } finally {
    await contexto.close();
  }
});

test("hasta tres temas, que van primero en el inicio y se borran con un toque", async () => {
  const { pagina, mundo, contexto } = await visita({}, true);
  try {
    await llegar(pagina);
    await pagina.locator("#more-topics > details > summary").click(); // detrás de su puerta (docs/PUERTAS.md)
    const orden = () => pagina.locator("#more-topics h3").allInnerTexts();
    const antes = await orden();
    assert.ok(antes.length > 1, "la portada de muestra tiene varios temas");
    // El último tema de la portada, sea cual sea, para que se note el cambio.
    const id = await pagina.locator("#more-topics h3").last().getAttribute("id");
    const ultimo = { slug: id!.replace("galaxia-", ""), name: antes.at(-1)! };
    TEMAS.unshift(ultimo);
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    await chip(pagina).click();
    const tema = (name: string) => hoja(pagina).getByRole("button", { name, exact: false }).first();
    await tema(ultimo.name).click();
    await hoja(pagina).getByRole("status").getByText("Saved: 1 of 3").waitFor();
    for (const [i, name] of ["Flavors", "Nature"].entries()) {
      await tema(name).click();
      await hoja(pagina).getByRole("status").getByText(`Saved: ${i + 2} of 3`).waitFor();
    }
    // El cuarto no entra, y se dice por qué.
    await tema("Science").click({ force: true });
    await hoja(pagina).getByRole("status").getByText("That makes 3").waitFor();
    assert.equal(mundo.sesion?.tastes.length, 3);
    await sinFallasDeAccesibilidad(pagina, "dialog.account-sheet");
    await cabe(pagina, "dialog.account-sheet");
    await pagina.screenshot({ path: `${CAPTURAS}celular-9-temas.png` });
    await hoja(pagina).getByRole("button", { name: "Close" }).click();
    assert.equal((await orden())[0], ultimo.name, "su tema va primero");
    await pagina.getByText("Your interests go first").waitFor();
    await abrirMenu(pagina);
    await chip(pagina).click();
    await hoja(pagina).getByRole("button", { name: "Clear my interests" }).click();
    await decirQueNo(pagina, "Clear my interests");
    assert.equal(mundo.sesion?.tastes.length, 3, "decir que no borró los gustos");
    await hoja(pagina).getByRole("button", { name: "Clear my interests" }).click();
    await decirQueSi(pagina, "Clear my interests");
    await hoja(pagina).getByRole("status").getByText("We no longer keep your interests").waitFor();
    assert.deepEqual(mundo.sesion?.tastes, []);
    await hoja(pagina).getByRole("button", { name: "Close" }).click();
    assert.deepEqual(await orden(), antes);
  } finally {
    TEMAS.shift();
    await contexto.close();
  }
});

test("la cuenta abre en su idioma donde nadie eligió otro, y se puede borrar", async () => {
  const sesion: Fan = { address: ANA, nickname: "Violet Axolotl", nickname_custom: false, age: "adult", votes_hidden: false, tastes: [], language: "de" };
  const { pagina, mundo, contexto } = await visita({ sesion });
  try {
    await llegar(pagina, "/en/guide/wallet");
    await pagina.waitForURL(/\/de\/guide\/wallet/);
    // Aquí ya eligió: el botón manda, y la cuenta se queda con lo nuevo.
    await pagina.locator("details.idioma summary").click();
    await pagina.locator("details.idioma").getByRole("link", { name: "English" }).click();
    await pagina.waitForURL(/\/en\/guide\/wallet/);
    await pagina.waitForFunction(() => document.documentElement.lang === "en");
    assert.equal(mundo.sesion?.language, "en");
    await llegar(pagina);
    await abrirMenu(pagina);
    await chip(pagina).click();
    await hoja(pagina).getByRole("button", { name: "Delete my language" }).click();
    await decirQueNo(pagina, "Delete my language");
    assert.equal(mundo.sesion?.language, "en", "decir que no borró el idioma");
    await hoja(pagina).getByRole("button", { name: "Delete my language" }).click();
    await decirQueSi(pagina, "Delete my language");
    await hoja(pagina).getByText("Your account doesn't keep a language.").waitFor();
    assert.equal(mundo.sesion?.language, null);
  } finally {
    await contexto.close();
  }
});

// Quien administra manda pruebas por el mismo formulario (docs/CONTACTO.md, sección 2).
const ADMIN = { address: ANA, nickname: "Violet Axolotl", nickname_custom: false, age: "adult", votes_hidden: false, tastes: [], language: null, role: "admin" };

/** Llena el formulario de contacto, sin tocar la casilla. */
async function escribir(pagina: Page) {
  await pagina.getByLabel("Something isn't working").check();
  await pagina.getByLabel("Your name").fill("Ana");
  await pagina.getByLabel("Your email").fill("ana@example.org");
  await pagina.getByLabel("Your message").fill("Checking that the contact form reaches the inbox and the notice.");
}

/** El servidor del contacto, de mentira: `test` lo decide él, por la sesión. */
async function contacto(contexto: BrowserContext, test: boolean) {
  const enviados: Record<string, unknown>[] = [];
  await contexto.route("**/api/forum/contact/ticket", (r) => r.fulfill({ json: { ticket: "v1.boleto", min_seconds: 0, expires_at: new Date(Date.now() + 7_200_000).toISOString() } }));
  await contexto.route("**/api/forum/contact", (r) => {
    const cuerpo = r.request().postDataJSON() as Record<string, unknown>;
    enviados.push(cuerpo);
    if (!cuerpo.confirmed && !test) return r.fulfill({ status: 422, json: { error: "not_confirmed", detail: "" } });
    return r.fulfill({ json: { folio: "VR-7K2M-9QXD", reason: "support", received_at: "2026-12-29T04:00:00Z", test } });
  });
  return enviados;
}

test("quien administra manda una prueba sin casilla, y se ve que es una prueba en el recibo y en la bandeja", async () => {
  const { pagina, contexto } = await visita({ sesion: ADMIN }, true);
  try {
    const enviados = await contacto(contexto, true);
    await contexto.route("**/api/forum/contact/inbox?*", (r) => r.fulfill({ json: {
      counts: { new: 2, attended: 0, discarded: 0 },
      messages: [true, false].map((test, i) => ({
        id: 2 - i, folio: i ? "VR-4T8N-2WXA" : "VR-7K2M-9QXD", reason: "support", status: "new", name: "Ana", email: "ana@example.org", content_ref: "",
        body: "Checking that the contact form reaches the inbox.", lang: "en", test, created_at: "2026-12-29T04:00:00Z", status_at: null,
      })),
    } }));
    await llegar(pagina, "/en/contact");
    await pagina.getByText("this goes out as a test").waitFor();
    assert.equal(await pagina.getByRole("checkbox").count(), 0, "a quien administra no se le pide la casilla");
    await escribir(pagina);
    await sinFallasDeAccesibilidad(pagina, ".contact");
    await pagina.locator(".contact-prueba").scrollIntoViewIfNeeded();
    await pagina.screenshot({ path: `${CAPTURAS}contacto-1-prueba.png` });
    await pagina.getByRole("button", { name: "Send message" }).click();
    await pagina.getByText("This was a test.").waitFor();
    assert.equal(enviados.length, 1);
    assert.equal("test" in enviados[0], false, "el formulario no dice que es una prueba: lo sabe el servidor");
    await llegar(pagina, "/en/contact/inbox");
    await pagina.locator(".inbox-item").first().waitFor();
    assert.deepEqual(await pagina.locator(".inbox-item").evaluateAll((todos) => todos.map((e) => e.querySelector(".inbox-prueba")?.textContent ?? "")), ["Test", ""]);
    await sinFallasDeAccesibilidad(pagina, ".inbox");
    await pagina.locator(".inbox-item").first().scrollIntoViewIfNeeded();
    await pagina.screenshot({ path: `${CAPTURAS}contacto-2-bandeja.png` });
  } finally {
    await contexto.close();
  }
});

test("si la sesión de quien administra ya venció para el servidor, la casilla vuelve a salir", async () => {
  const { pagina, contexto } = await visita({ sesion: ADMIN });
  try {
    const enviados = await contacto(contexto, false);
    await llegar(pagina, "/en/contact");
    await pagina.getByText("this goes out as a test").waitFor();
    await escribir(pagina);
    await pagina.getByRole("button", { name: "Send message" }).click();
    await pagina.getByText("Check the box to confirm that your message is true.").waitFor();
    await pagina.getByRole("checkbox").check();
    await pagina.getByRole("button", { name: "Send message" }).click();
    await pagina.getByRole("heading", { name: "We got your message" }).waitFor();
    assert.deepEqual(enviados.map((e) => e.confirmed), [false, true]);
    assert.equal(await pagina.getByText("This was a test.").count(), 0);
  } finally {
    await contexto.close();
  }
});

test("un fan ve la casilla de siempre", async () => {
  const { pagina, contexto } = await visita({ sesion: { ...ADMIN, role: "fan" } as never });
  try {
    await llegar(pagina, "/en/contact");
    await pagina.getByRole("checkbox").waitFor();
    assert.equal(await pagina.getByText("this goes out as a test").count(), 0);
  } finally {
    await contexto.close();
  }
});

test("borrar la cuenta dice qué se queda, pide confirmar y no deja nada aquí", async () => {
  const { pagina, mundo, contexto } = await visita({}, true);
  try {
    await llegar(pagina);
    await abrirCuenta(pagina);
    await abrirMenu(pagina);
    await chip(pagina).click();
    // Pregunta en la hoja de confirmar, la misma de todo el sitio, encima de la de la cuenta: dice qué se va y qué se queda.
    const borrar = hoja(pagina).getByRole("button", { name: "Delete my account" });
    await borrar.click();
    const pregunta = await laPregunta(pagina, "Delete my account");
    await pagina.getByRole("alertdialog", { name: "Delete your account?" }).waitFor();
    await pregunta.getByText("Your votes stay: they're written").waitFor();
    assert.ok(mundo.sesion, "abrir la pregunta no borra nada");
    await sinFallasDeAccesibilidad(pagina, "dialog.confirm-sheet");
    await cabe(pagina, "dialog.confirm-sheet");
    // Con un texto así de largo, los dos botones siguen a la vista sin deslizar, y la lista empieza desde arriba.
    const alto = pagina.viewportSize()!.height;
    for (const nombre of ["Delete my account", "Keep my account"]) {
      const caja = (await pregunta.getByRole("button", { name: nombre }).boundingBox())!;
      assert.ok(caja.y >= 0 && caja.y + caja.height <= alto, `"${nombre}" no está a la vista`);
    }
    assert.equal(await pregunta.evaluate((h) => h.scrollTop), 0, "la pregunta se abrió ya deslizada");
    await pagina.screenshot({ path: `${CAPTURAS}celular-10-borrar.png` });
    await decirQueNo(pagina, "Delete my account");
    assert.ok(mundo.sesion, "conservar la cuenta la borró");
    assert.ok(await hoja(pagina).evaluate((d) => (d as HTMLDialogElement).open), "conservar la cuenta cerró su hoja");
    assert.ok(await borrar.evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
    await pagina.evaluate(() => localStorage.setItem("vr-borradores", JSON.stringify({ abrir: { texto: "Mango", at: Date.now() } })));
    await borrar.click();
    await decirQueSi(pagina, "Delete my account");
    await abrirMenu(pagina);
    await conectar(pagina).waitFor();
    assert.equal(mundo.sesion, null);
    assert.equal(await pagina.evaluate(() => localStorage.getItem("XummPkceJwt")), null);
    assert.equal(await pagina.evaluate(() => localStorage.getItem("vr-borradores")), null);
  } finally {
    await contexto.close();
  }
});
