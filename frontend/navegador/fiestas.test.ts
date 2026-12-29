// Las fiestas y la cuenta del cierre en un navegador de verdad
// (docs/VOTO_Y_FIESTA.md, sección 8). Revisa lo que solo existe ya pintado:
//
// - la fiesta sale por encima de la hoja del voto, que es un diálogo modal,
//   no estorba los toques y se quita sola del todo,
// - Escape la termina; con las animaciones en pausa no sale,
// - las siete fiestas por hitos dibujan algo y se pueden detener,
// - la cuenta regresiva llega a cero, avisa y trae su fiesta.
//
// También mide la fluidez, en una computadora y simulando un teléfono modesto
// (el procesador seis veces más lento). El Chromium de GitHub dibuja sin
// tarjeta gráfica: es el peor caso. Las cifras se escriben en el registro; no
// hacen fallar la prueba, porque dependen de la máquina que toque.
//
// Corre después de `npm run build`, con `npm run test:navegador`.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { entrarComoAdmin } from "./admin.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3193;
const SITIO = `http://127.0.0.1:${PUERTO}`;

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 800 }, reducedMotion: "no-preference" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference",
};
/** Si se pide (en GitHub), aquí se guarda cómo se ve cada cosa. */
const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/${nombre}.png`, scale: "css" });
}
const LIENZO = "canvas.fiesta-encima";
/** La muestra de las fiestas abre solo para el admin (components/SoloElAdmin.tsx): aquí se entra como admin. */
const MUESTRA = "/en/parties";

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

async function conPagina(ruta: string, opciones: BrowserContextOptions, prueba: (p: Page) => Promise<void>, disfraz?: string) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  if (disfraz) await contexto.addInitScript((id) => localStorage.setItem("vr-disfraz", id), disfraz);
  if (ruta === MUESTRA) await entrarComoAdmin(contexto);
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  try {
    await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    if (ruta === MUESTRA) await pagina.locator("#fiestas-voto").waitFor();
    await prueba(pagina);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
}

/** Cuántos puntos de un lienzo tienen algo pintado, de 0 a 1. */
const llenura = (p: Page, selector: string) => p.locator(selector).evaluate((c: HTMLCanvasElement) => {
  const chico = document.createElement("canvas");
  chico.width = 160; chico.height = 100;
  const ctx = chico.getContext("2d")!;
  ctx.drawImage(c, 0, 0, 160, 100);
  const d = ctx.getImageData(0, 0, 160, 100).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++;
  return n / 16_000;
});

test("la fiesta sale por encima de la hoja del voto, no estorba y se quita sola", async () => {
  await conPagina("/en/topic/most-powerful", ESCRITORIO, async (p) => {
    // Sin la clave de Xaman, la web compilada vota en modo práctica: no sale de este navegador.
    await p.locator(".arena-list li button").first().click();
    const hoja = p.locator("dialog[open]");
    await hoja.waitFor({ state: "visible" });
    const conectar = hoja.locator(".choices > button");
    if (await conectar.count()) await conectar.first().click();
    await hoja.locator("ul.choices button").first().click();
    // El primer tiempo, al firmar; el segundo, al confirmarse.
    await hoja.locator(".stamp").waitFor({ state: "visible", timeout: 20_000 });
    // La de la firma se desvanece mientras entra la grande: por un momento hay dos lienzos.
    const GRANDE = `${LIENZO}[data-guirnalda]`;
    await p.locator(GRANDE).waitFor({ state: "attached", timeout: 5_000 });
    // La fiesta tarda en llenar el lienzo, y en una máquina lenta, más: se mira varias veces hasta verla
    // pintada, en vez de medirla una sola vez a los 900 ms y después de tomar la captura.
    let pintado = 0;
    for (const fin = Date.now() + 5_000; pintado <= 0.05 && Date.now() < fin;) {
      await p.waitForTimeout(150);
      pintado = Math.max(pintado, await llenura(p, GRANDE));
    }
    const lugar = await p.evaluate((sel) => {
      const c = document.querySelector<HTMLCanvasElement>(sel)!;
      const encima = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      return { capa: c.matches(":popover-open"), toques: getComputedStyle(c).pointerEvents, debajo: encima?.tagName };
    }, GRANDE);
    await captura(p, "voto-sobre-la-hoja");
    assert.ok(lugar.capa, "el lienzo está en la capa superior, delante del diálogo");
    assert.equal(lugar.toques, "none");
    assert.notEqual(lugar.debajo, "CANVAS", "los toques pasan a la hoja");
    assert.ok(pintado > 0.05, `hay fiesta pintada (se llenó ${pintado})`);
    await p.locator(GRANDE).waitFor({ state: "detached", timeout: 12_000 });
    assert.equal(await p.locator(LIENZO).count(), 0, "no queda ningún lienzo");
    assert.equal(await p.locator("dialog[open]").count(), 1, "la hoja sigue abierta");
  });
});

test("la guirnalda de la fiesta del voto sigue al disfraz: papel picado solo con Verbena", async () => {
  for (const id of ["base", "verbena", "winter-lights"]) {
    await conPagina(MUESTRA, ESCRITORIO, async (p) => {
      await p.locator(".fiestas-voto button").nth(3).click();
      const GUIRNALDA = `${LIENZO}[data-guirnalda="${id}"]`;
      await p.locator(GUIRNALDA).waitFor({ state: "attached" });
      // Como en la prueba de arriba: la fiesta tarda en llenar el lienzo, y en una máquina lenta, más.
      // Se mira varias veces hasta verla pintada, en vez de medirla una sola vez a los 1,300 ms. La
      // captura sigue saliendo a los 1,300 ms o después.
      const inicio = Date.now();
      let pintado = 0;
      while ((pintado <= 0.05 || Date.now() - inicio < 1_300) && Date.now() - inicio < 5_000) {
        await p.waitForTimeout(150);
        pintado = Math.max(pintado, await llenura(p, GUIRNALDA));
      }
      await captura(p, `voto-guirnalda-${id}`);
      assert.ok(pintado > 0.05, `${id}: hay fiesta pintada (se llenó ${pintado})`);
    }, id);
  }
});

test("Escape termina la fiesta, y con las animaciones en pausa no sale", async () => {
  await conPagina(MUESTRA, ESCRITORIO, async (p) => {
    await p.locator(".fiestas-voto button").nth(3).click();
    await p.locator(LIENZO).waitFor({ state: "attached" });
    await p.waitForTimeout(1_000);
    await p.keyboard.press("Escape");
    await p.locator(LIENZO).waitFor({ state: "detached", timeout: 2_000 });
  });
  await conPagina(MUESTRA, { ...ESCRITORIO, reducedMotion: "reduce" }, async (p) => {
    await p.locator(".fiestas-voto button").nth(3).click();
    await p.waitForTimeout(700);
    assert.equal(await p.locator(LIENZO).count(), 0);
  });
});

test("las siete fiestas por hitos dibujan y se detienen", async () => {
  await conPagina(MUESTRA, CELULAR, async (p) => {
    const botones = p.locator(".fiestas-hitos button");
    assert.equal(await botones.count(), 7);
    for (let i = 0; i < 7; i++) {
      await botones.nth(i).click();
      await p.waitForTimeout(700);
      assert.match(await botones.nth(i).getAttribute("aria-label") ?? "", /^Stop/, `la ${i + 1} corre`);
      await botones.nth(i).click();
      assert.match(await botones.nth(i).getAttribute("aria-label") ?? "", /^Play/, `la ${i + 1} se detuvo`);
      assert.ok(await llenura(p, ".fiestas-escenario canvas") > 0.9, `la ${i + 1} dejó su cuadro`);
      await captura(p, `hito-${i + 1}-celular`);
    }
  });
});

test("la cuenta regresiva llega a cero, avisa y trae su fiesta", async () => {
  await conPagina(MUESTRA, ESCRITORIO, async (p) => {
    const cuentas = p.locator(".fiestas-cuentas .cierre");
    assert.deepEqual(await cuentas.evaluateAll((l) => l.map((c) => (c as HTMLElement).dataset.etapa)), ["lejos", "semana", "dia"]);
    assert.match(await cuentas.nth(0).innerText(), /closes in 69 days/);
    assert.match(await cuentas.nth(1).innerText(), /closes in 5 days and 7 hours[\s\S]*still waiting/);
    assert.match(await cuentas.nth(2).innerText(), /closes in 5 hours and 1 minute/);
    await p.locator("#fiestas-cuenta").scrollIntoViewIfNeeded();
    await captura(p, "cuenta-etapas");
    await p.locator("section:has(#fiestas-cuenta) button").click();
    const ultima = p.locator("section:has(#fiestas-cuenta) > .cierre");
    await ultima.getByText(/closes in 1\d seconds/).waitFor({ timeout: 3_000 });
    await p.locator(LIENZO).waitFor({ state: "attached", timeout: 25_000 });
    assert.match(await ultima.locator("[role=timer]").innerText(), /Season 1 is closed/);
    await p.waitForTimeout(1_500);
    await captura(p, "cierre-de-temporada");
    assert.match(await ultima.locator("[role=status]").innerText(), /Season 1 is closed/, "el lector de pantalla se entera");
  });
});

test("la cuenta del cierre está en la portada y en cada tema, con su fecha exacta", async () => {
  for (const [ruta, nombre] of [["/en", "portada"], ["/en/topic/most-powerful", "topic"]]) {
    await conPagina(ruta, CELULAR, async (p) => {
      // Con los datos de muestra, la temporada 1 cierra el 1 de marzo de 2027 a medianoche UTC.
      const cuenta = p.locator(ruta === "/en" ? ".cierre.season-banner" : ".arena .cierre").first();
      await cuenta.waitFor({ state: "visible" });
      assert.equal(await cuenta.locator("time").getAttribute("datetime").then((d) => Date.parse(d ?? "")), Date.UTC(2027, 2, 1));
      await cuenta.scrollIntoViewIfNeeded();
      await captura(p, `cuenta-${nombre}-celular`);
    });
  }
});

/** Corre una fiesta y cuenta los cuadros que de verdad se pintaron. */
async function fluidez(p: Page, boton: string, lienzo: string, segundos: number) {
  await p.locator(boton).click();
  await p.locator(lienzo).waitFor({ state: "attached" });
  return p.evaluate(({ lienzo, segundos }) => new Promise<Record<string, unknown>>((listo) => {
    const c = document.querySelector<HTMLCanvasElement>(lienzo)!;
    const cuadros: number[] = [];
    const empieza = performance.now();
    let antes = empieza;
    const paso = (t: number) => {
      cuadros.push(t - antes);
      antes = t;
      if (t - empieza < segundos * 1000) return requestAnimationFrame(paso);
      const orden = cuadros.slice(3).sort((a, b) => a - b);
      listo({
        via: c.dataset.via, nivel: c.dataset.nivel, cuadrosPorSegundo: Math.round(cuadros.length / segundos),
        mediana: Math.round(orden[Math.floor(orden.length / 2)]), peor5: Math.round(orden[Math.floor(orden.length * 0.95)]),
      });
    };
    requestAnimationFrame(paso);
  }), { lienzo, segundos });
}

test("fluidez: la fiesta del voto y la gran piñata, en computadora y en un teléfono modesto", async (t) => {
  for (const [equipo, opciones, freno] of [["computadora", ESCRITORIO, 1], ["teléfono modesto", CELULAR, 6]] as const) {
    await conPagina(MUESTRA, opciones, async (p) => {
      if (freno > 1) await (await p.context().newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: freno });
      const voto = await fluidez(p, ".fiestas-voto li:nth-child(4) button", LIENZO, 5);
      t.diagnostic(`${equipo} · voto más grande: ${JSON.stringify(voto)}`);
      assert.ok(Number(voto.cuadrosPorSegundo) >= 1, "la página no se congela");
      await p.keyboard.press("Escape");
      const pinata = await fluidez(p, ".fiestas-hitos li:nth-child(7) button", ".fiestas-escenario canvas", 11);
      t.diagnostic(`${equipo} · la gran piñata: ${JSON.stringify(pinata)}`);
      assert.ok(Number(pinata.cuadrosPorSegundo) >= 1, "la página no se congela");
    });
  }
});
