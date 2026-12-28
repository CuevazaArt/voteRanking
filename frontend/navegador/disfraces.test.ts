// Los disfraces de temporada (docs/DISFRACES.md), en un navegador de verdad:
//
// - la página se pone sola el disfraz de la fecha, antes de pintar: luces de
//   invierno en diciembre, la base en julio, Verbena el 5 de mayo y el 16 de septiembre;
// - la guirnalda es la del disfraz, y nunca se ve la de otro;
// - el marco de papel picado de los dibujos solo sale con Verbena: en lo demás
//   son medallones;
// - el probador de /identity cambia el disfraz solo en ese navegador, se
//   maneja con el teclado y se puede regresar al de la fecha;
// - ningún disfraz rompe el contraste ni la accesibilidad (axe).
//
// Corre después de `npm run build`, con `npm run test:navegador`.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { IDS_DE_DISFRAZ, type IdDeDisfraz } from "../lib/disfraces.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3277;
const SITIO = `http://127.0.0.1:${PUERTO}`;

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" };
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference" };
const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string, selector?: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  const path = `${CAPTURAS}/${nombre}.png`;
  if (selector) await p.locator(selector).first().screenshot({ path });
  else await p.screenshot({ path });
}

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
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

/** Abre una página un día dado (mediodía, hora de quien mira) y, si se pide, con un disfraz ya probado. */
async function conPagina(
  ruta: string, dia: string, prueba: (p: Page) => Promise<void>,
  { opciones = ESCRITORIO, probado }: { opciones?: BrowserContextOptions; probado?: IdDeDisfraz } = {},
) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await p.clock.setFixedTime(new Date(`${dia}T12:00:00`));
    if (probado) await p.addInitScript((id) => localStorage.setItem("vr-disfraz", id), probado);
    await p.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    await prueba(p);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
}

const puesto = (p: Page) => p.locator("html").getAttribute("data-disfraz");
const guirnalda = (p: Page) => p.locator("main .banderines:not(.banderines-muestra)").first();
/** El recorte del primer dibujo de la página: "none" es la hoja entera de papel picado. */
const recorte = (p: Page) => p.locator(".pimg").first().evaluate((e) => getComputedStyle(e).clipPath);

test("la página se pone el disfraz de la fecha, con su guirnalda", async () => {
  const casos: [string, IdDeDisfraz][] = [
    ["2026-12-22", "winter-lights"], ["2027-01-06", "winter-lights"], ["2027-02-10", "carnival"], ["2027-04-01", "hanami"],
    ["2027-05-05", "verbena"], ["2027-07-04", "base"], ["2027-09-01", "base"], ["2027-09-16", "verbena"], ["2027-10-05", "harvest-moon"], ["2027-10-31", "halloween"], ["2027-11-15", "base"],
  ];
  for (const [dia, disfraz] of casos) {
    await conPagina("/en", dia, async (p) => {
      assert.equal(await puesto(p), disfraz, dia);
      const hilera = guirnalda(p);
      await p.waitForFunction((d) => document.querySelector("main .banderines")?.getAttribute("data-de") === d, disfraz);
      assert.equal(await hilera.evaluate((e) => getComputedStyle(e).visibility), "visible", `${dia}: la guirnalda se ve`);
      assert.equal(await hilera.locator("svg").count(), 16);
    });
  }
});

test("antes de que cargue el código, nunca se ve la guirnalda de otro disfraz", async () => {
  const contexto = await navegador!.newContext({ ...ESCRITORIO, locale: "en-US", javaScriptEnabled: true });
  const p = await contexto.newPage();
  try {
    await p.clock.setFixedTime(new Date("2027-10-31T12:00:00"));
    // Sin el código de la página: solo corre el guion del principio y manda la hoja de estilos.
    await p.route("**/_next/static/chunks/**", (r) => r.abort());
    await p.goto(`${SITIO}/en`, { waitUntil: "domcontentloaded" });
    assert.equal(await puesto(p), "halloween", "el guion ya vistió a la página");
    assert.equal(await guirnalda(p).getAttribute("data-de"), "base", "el servidor mandó la de la base");
    assert.equal(await guirnalda(p).evaluate((e) => getComputedStyle(e).visibility), "hidden", "y no se ve");
  } finally {
    await contexto.close();
  }
});

test("el papel picado es de Verbena: en lo demás, los dibujos van en medallón", async () => {
  await conPagina("/en/identity", "2027-07-04", async (p) => {
    assert.match(await recorte(p), /^circle\(/, "en la base, medallón");
  });
  await conPagina("/en/identity", "2026-12-22", async (p) => {
    assert.match(await recorte(p), /^circle\(/, "con luces de invierno, medallón");
  });
  await conPagina("/en/identity", "2027-09-16", async (p) => {
    assert.equal(await recorte(p), "none", "el 16 de septiembre, la hoja entera");
    await captura(p, "disfraz-verbena-dibujos", ".id-galeria");
  });
});

test("el probador cambia el disfraz solo en este navegador, y se regresa al de la fecha", async () => {
  await conPagina("/en/identity", "2027-07-04", async (p) => {
    const grupo = p.getByRole("radiogroup", { name: "Try on a costume" });
    assert.equal(await grupo.getByRole("radio").count(), IDS_DE_DISFRAZ.length);
    assert.ok(await grupo.getByRole("radio", { name: /Confetti night/ }).isChecked(), "hoy toca la base");
    assert.match(await p.locator(".probador-dice").innerText(), /Today the site is wearing Confetti night/);
    assert.equal(await p.getByRole("button", { name: "Back to today's costume" }).count(), 0);

    await grupo.getByRole("radio", { name: /Halloween/ }).check();
    assert.equal(await puesto(p), "halloween");
    assert.equal(await guirnalda(p).getAttribute("data-de"), "halloween");
    assert.match(await p.locator(".probador-dice").innerText(), /You're trying on Halloween, only in this browser/);
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-disfraz")), "halloween");

    // Sigue puesto en otra página y al volver.
    await p.goto(`${SITIO}/en`, { waitUntil: "networkidle" });
    assert.equal(await puesto(p), "halloween");
    await p.goto(`${SITIO}/en/identity`, { waitUntil: "networkidle" });
    assert.ok(await grupo.getByRole("radio", { name: /Halloween/ }).isChecked());

    // Con el teclado: las flechas recorren los disfraces.
    await grupo.getByRole("radio", { name: /Halloween/ }).focus();
    await p.keyboard.press("ArrowLeft");
    assert.equal(await puesto(p), "harvest-moon");

    await p.getByRole("button", { name: "Back to today's costume" }).click();
    assert.equal(await puesto(p), "base");
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-disfraz")), null);
    assert.equal(await p.getByRole("button", { name: "Back to today's costume" }).count(), 0);
    // Elegir el de hoy tampoco deja nada guardado: mañana manda la fecha.
    await grupo.getByRole("radio", { name: /Verbena/ }).check();
    await grupo.getByRole("radio", { name: /Confetti night/ }).check();
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-disfraz")), null);
  });
});

test("ningún disfraz rompe la accesibilidad ni ensancha la página", async () => {
  for (const disfraz of IDS_DE_DISFRAZ) {
    for (const opciones of [ESCRITORIO, CELULAR]) {
      await conPagina("/en/identity", "2027-07-04", async (p) => {
        assert.equal(await puesto(p), disfraz);
        const { violations } = await new AxeBuilder({ page: p }).include(".pagina-identidad")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
        assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`), [], disfraz);
        const ancho = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(ancho <= 0, `${disfraz}: no ensancha la página`);
      }, { opciones, probado: disfraz });
    }
  }
});

test("con las animaciones en pausa, la guirnalda se queda quieta", async () => {
  await conPagina("/en", "2026-12-22", async (p) => {
    const corre = await guirnalda(p).locator("svg").first().evaluate((e) => e.getAnimations().filter((a) => a.playState === "running").length);
    assert.equal(corre, 0);
  }, { opciones: { ...ESCRITORIO, reducedMotion: "reduce" } });
});

// Cómo se ve cada disfraz: la portada, el probador y el Tema Ribbon.
test("capturas de cada disfraz", { skip: !CAPTURAS }, async () => {
  for (const disfraz of IDS_DE_DISFRAZ) {
    await conPagina("/en", "2027-07-04", async (p) => {
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${CAPTURAS}/disfraz-${disfraz}-portada.png`, clip: { x: 0, y: 0, width: 1280, height: 560 } });
    }, { probado: disfraz });
    await conPagina("/en/topic/most-powerful", "2027-07-04", async (p) => {
      await p.locator("#my-ribbon > details > summary").click(); // detrás de su puerta (docs/PUERTAS.md)
      await p.locator(".cinta-riel").scrollIntoViewIfNeeded();
      await p.waitForTimeout(400);
      await captura(p, `disfraz-${disfraz}-ribbon`, ".cinta-riel");
    }, { probado: disfraz });
  }
  await conPagina("/en/identity", "2026-12-22", async (p) => {
    await captura(p, "probador-computadora", "section:has(.probador)");
    await captura(p, "identidad-marca", "section:has(.id-marca)");
    await captura(p, "identidad-dibujos", ".id-galeria");
  });
  await conPagina("/en/identity", "2026-12-22", async (p) => {
    await captura(p, "probador-celular", "section:has(.probador)");
  }, { opciones: CELULAR });
  await conPagina("/en", "2026-12-22", async (p) => {
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${CAPTURAS}/disfraz-winter-lights-celular.png` });
  }, { opciones: CELULAR });
});
