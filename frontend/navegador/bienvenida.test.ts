// La bienvenida, la elección sin wallet y los dos dibujos (docs/BIENVENIDA.md),
// en un navegador de verdad:
//
// - la portada dice por qué votar antes de la mesa de votación, cumple WCAG 2.2
//   AA y se puede plegar; el navegador recuerda que se plegó,
// - sin wallet, tocar Vote guarda la elección solo en el navegador: la hoja
//   dice que todavía no cuenta, la fila la marca, la portada y la guía la
//   recuerdan, y se puede quitar. Nunca cambia la tabla,
// - el voto ya no se llama "free" ni "paid": Your vote y Boost,
// - la guía empieza con el dibujo de la wallet y cumple WCAG 2.2 AA.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada pantalla.
// Corre después de `npm run build`, con `npm run test:navegador`.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3211;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = "/en/topic/most-powerful";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};
const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string, selector?: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  const path = `${CAPTURAS}/bienvenida-${nombre}.png`;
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

/** Una página nueva, sin el aviso de medición (ya contestado: no). */
async function conPagina(opciones: BrowserContextOptions, ruta: string, prueba: (p: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  await contexto.addInitScript(() => {
    try {
      if (!localStorage.getItem("vr_medicion")) localStorage.setItem("vr_medicion", "no");
    } catch { /* sin almacenamiento */ }
  });
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await p.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    await prueba(p);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
}

async function fallasDeAxe(p: Page, dentroDe: string): Promise<string[]> {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(dentroDe).analyze();
  return r.violations.map((v) => `[${v.impact}] ${v.id}: ${v.help}\n    ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join("\n    ")}`);
}

/** ¿Algo se sale por la derecha de la pantalla? */
const desborde = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("la portada dice por qué votar antes de la mesa del Gran Ranking, y de ahí lleva a los temas", async () => {
  await conPagina(ESCRITORIO, "/en", async (p) => {
    const b = p.locator("section.bienvenida");
    await b.waitFor({ state: "visible" });
    assert.equal(await b.locator("h2").innerText(), "Your vote moves the list. Everyone sees it move.");
    // Cuatro razones, tres pasos, el dibujo con su descripción y los dos botones.
    assert.equal(await b.locator(".bienvenida-razones li").count(), 4);
    assert.equal(await b.locator(".bienvenida-pasos li").count(), 3);
    assert.match((await b.locator(".bv-escena").getAttribute("aria-label")) ?? "", /axolotl/i);
    assert.equal(await b.locator(".bv-escena .pimg").count(), 4);
    assert.equal(await b.locator(".bienvenida-acciones a").count(), 2);
    // Va antes del Gran Ranking, que espera detrás de su puerta (docs/PUERTAS.md).
    const antes = await p.evaluate(() => {
      const bienvenida = document.querySelector("section.bienvenida")!;
      const mesa = document.querySelector("#grand-ranking")!;
      return Boolean(bienvenida.compareDocumentPosition(mesa) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    assert.ok(antes, "la bienvenida debe ir antes de la mesa de votación");
    assert.deepEqual(await fallasDeAxe(p, "section.bienvenida"), []);
    await b.scrollIntoViewIfNeeded();
    await captura(p, "1-portada-computadora", "section.bienvenida");
    if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/bienvenida-0-portada-entera.png`, fullPage: true });
    // "Pick your favorite" lleva a los temas que ya se pueden votar.
    await b.locator(".bienvenida-acciones a").first().click();
    await p.waitForURL(/#topics$/);
    await p.waitForTimeout(400);
    const y = (await p.locator("#topics").boundingBox())!.y;
    assert.ok(y > -40 && y < 400, `los temas quedaron a la vista (${y})`);
    // Y la mesa del Gran Ranking sale al abrir su puerta.
    await p.locator("#grand-ranking > details > summary").click();
    await p.locator("#votar-titulo").waitFor({ state: "visible" });
    // El dibujo de una categoría llega como imagen, sin que nadie lo mande a una página con idioma.
    const dibujo = await p.request.get(`${SITIO}/categories/chemistry.svg`, { maxRedirects: 0 });
    assert.equal(dibujo.status(), 200);
    assert.match(dibujo.headers()["content-type"], /svg/);
  });
});

test("en el celular la bienvenida cabe sin desbordar y cumple WCAG 2.2 AA", async () => {
  await conPagina(CELULAR, "/en", async (p) => {
    await p.locator("section.bienvenida").waitFor({ state: "visible" });
    assert.ok(await desborde(p) <= 0, "la portada se sale de la pantalla del celular");
    assert.deepEqual(await fallasDeAxe(p, "section.bienvenida"), []);
    await captura(p, "2-portada-celular", "section.bienvenida");
    // En la mesa del Gran Ranking el nombre de cada categoría cabe sin partirse a media palabra.
    await p.locator("#grand-ranking > details > summary").click();
    const fila = p.locator("#grand-ranking .arena-list li").first();
    await fila.waitFor({ state: "visible" });
    assert.ok((await fila.locator(".arena-name").boundingBox())!.width > 170, "el nombre toma el renglón");
    assert.ok(await desborde(p) <= 0, "la mesa se sale de la pantalla del celular");
    await captura(p, "2b-gran-ranking-celular", "#grand-ranking");
  });
  // En japonés, con sus letras y sus frases sin espacios.
  await conPagina(CELULAR, "/ja", async (p) => {
    await p.locator("section.bienvenida").waitFor({ state: "visible" });
    assert.ok(await desborde(p) <= 0, "la portada en japonés se sale de la pantalla del celular");
    await captura(p, "3-portada-celular-japones", "section.bienvenida");
  });
  await conPagina(ESCRITORIO, "/es", async (p) => {
    await captura(p, "4-portada-computadora-espanol", "section.bienvenida");
  });
});

test("la guía de la wallet lleva su índice al lado en una computadora, y en el celular no", async () => {
  await conPagina(ESCRITORIO, "/en/guide/wallet", async (p) => {
    const indice = p.getByRole("navigation", { name: "On this page" });
    assert.deepEqual(await indice.getByRole("link").allInnerTexts(), [
      "Your wallet writes", "First, eight words", "Create your wallet in six steps", "Your first vote", "Three rules to stay safe", "Common questions",
    ]);
    // Cada enlace lleva a un título de verdad.
    for (const href of await indice.getByRole("link").evaluateAll((l) => l.map((a) => a.getAttribute("href")!))) assert.equal(await p.locator(href).count(), 1, href);
    assert.equal(await indice.locator("[aria-current]").innerText(), "Your wallet writes");
    const [guia, lado] = [(await p.locator("article.guide").boundingBox())!, (await indice.boundingBox())!];
    assert.ok(lado.x >= guia.x + guia.width, "va al lado, no encima");
    await indice.getByRole("link", { name: "Your first vote" }).click();
    await p.waitForFunction(() => document.querySelector(".indice-lado [aria-current]")?.textContent === "Your first vote");
    assert.ok(await indice.getByRole("link", { name: "Your wallet writes" }).evaluate((e) => e.getBoundingClientRect().top >= 0), "el índice acompaña al bajar");
    assert.equal(await p.locator(".indice-lado .button-link").getAttribute("href"), "/en#topics");
    assert.deepEqual(await fallasDeAxe(p, ".con-indice"), []);
    assert.ok(await desborde(p) <= 0);
    await captura(p, "9-guia-con-indice", ".con-indice");
  });
  await conPagina(CELULAR, "/en/guide/wallet", async (p) => assert.ok(await p.locator(".indice-lado").isHidden()));
});

test("en el celular, quien llega por primera vez baja del lema a la bienvenida; quien ya la plegó no ve ese enlace", async () => {
  await conPagina(CELULAR, "/en", async (p) => {
    const enlace = p.locator(".hero-nuevo a");
    assert.match(await p.locator(".hero-nuevo").innerText(), /New here\?\s*See how it works/);
    assert.ok((await enlace.boundingBox())!.height >= 44);
    assert.deepEqual(await fallasDeAxe(p, ".hero-nuevo"), []);
    await enlace.click();
    await p.waitForFunction(() => {
      const r = document.querySelector("#bienvenida-titulo")!.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    });
    await p.locator(".bienvenida-boton").click();
    assert.ok(await p.locator(".hero-nuevo").isHidden());
  });
  await conPagina(ESCRITORIO, "/en", async (p) => assert.ok(await p.locator(".hero-nuevo").isHidden(), "en computadora no hace falta"));
});

test("la bienvenida se pliega y el navegador lo recuerda", async () => {
  await conPagina(ESCRITORIO, "/en", async (p) => {
    const cuerpo = p.locator("#bienvenida-cuerpo");
    const boton = p.locator(".bienvenida-boton");
    assert.ok(await cuerpo.isVisible());
    assert.equal(await boton.getAttribute("aria-expanded"), "true");
    assert.equal(await boton.innerText(), "Hide the welcome");
    await boton.click();
    assert.ok(await cuerpo.isHidden());
    assert.equal(await boton.getAttribute("aria-expanded"), "false");
    assert.equal(await boton.innerText(), "How voteRanking works");
    // Al volver llega plegada, sin abrirse y cerrarse; el título sigue ahí.
    await p.reload({ waitUntil: "networkidle" });
    assert.ok(await p.locator("#bienvenida-cuerpo").isHidden());
    assert.ok(await p.locator("#bienvenida-titulo").isVisible());
    assert.equal(await p.locator(".bienvenida-boton").getAttribute("aria-expanded"), "false");
    await captura(p, "5-portada-plegada", "section.bienvenida");
    await p.locator(".bienvenida-boton").click();
    assert.ok(await p.locator("#bienvenida-cuerpo").isVisible());
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-bienvenida")), null);
  });
});

test("sin wallet, tocar Vote guarda la elección y dice que todavía no cuenta", async () => {
  await conPagina(CELULAR, RANKING, async (p) => {
    const tabla = () => p.locator(".arena-list .arena-votes").allInnerTexts();
    const votosAntes = await tabla();
    const fila = p.locator(".arena-list > li").nth(1);
    const nombre = ((await fila.locator(".arena-name").innerText()).split("\n")[0] ?? "").trim();
    assert.ok(nombre.length > 0);
    await fila.locator("button").first().click();
    const hoja = p.locator("dialog.sheet[open]");
    await hoja.waitFor({ state: "visible" });
    // La hoja dice la verdad: es tu elección y todavía no cuenta.
    await hoja.locator(".eleccion-sello").waitFor({ state: "visible" });
    assert.equal((await hoja.locator(".eleccion-sello").innerText()).replace("♥", "").trim(), `${nombre} is your pick!`);
    assert.equal(await hoja.locator(".eleccion-aviso").innerText(), "Not counted yet. Connect a wallet to make it count.");
    assert.match(await hoja.innerText(), /Your pick stays saved in this browser/);
    assert.deepEqual(await fallasDeAxe(p, "dialog.sheet[open]"), []);
    await p.waitForTimeout(700);
    await captura(p, "6-hoja-eleccion-celular");
    await p.keyboard.press("Escape");
    await hoja.waitFor({ state: "hidden" });

    // La fila queda marcada y arriba hay cómo hacer que cuente; la tabla no cambió.
    assert.equal(await p.locator(".arena-list > li[data-pick]").count(), 1);
    assert.equal(await p.locator(".arena-pick").innerText(), "Your pick · not counted yet");
    const espera = p.locator(".arena .eleccion-en-espera");
    assert.match(await espera.innerText(), new RegExp(`You picked ${nombre}\\. Not counted yet`));
    assert.deepEqual(await tabla(), votosAntes);
    assert.deepEqual(await fallasDeAxe(p, ".arena"), []);
    await p.locator(".arena").scrollIntoViewIfNeeded();
    await captura(p, "7-mesa-con-eleccion-celular");

    // Se queda guardada en el navegador y en ningún otro lado.
    const guardado = await p.evaluate(() => JSON.parse(localStorage.getItem("vr-eleccion") ?? "[]"));
    assert.equal(guardado.length, 1);
    assert.equal(guardado[0].name, nombre);
    assert.equal(guardado[0].topic, "most-powerful");

    // La portada y la guía la recuerdan, con el camino de vuelta.
    await p.goto(`${SITIO}/en`, { waitUntil: "networkidle" });
    const recordada = p.locator("section.bienvenida .eleccion-recordada");
    await recordada.waitFor({ state: "visible" });
    assert.match(await recordada.innerText(), new RegExp(`is ${nombre}\\. It isn't counted yet\\.`));
    assert.match((await recordada.locator("a").getAttribute("href")) ?? "", /\/en\/topic\/most-powerful#votar-titulo$/);
    await p.goto(`${SITIO}/en/guide/wallet`, { waitUntil: "networkidle" });
    await p.locator(".guide .eleccion-recordada").waitFor({ state: "visible" });
    await p.locator(".guide .eleccion-recordada a").click();
    await p.waitForURL(/\/en\/topic\/most-powerful/);

    // "Make it count" abre la hoja del mismo candidato; quitarla la olvida.
    await p.locator(".arena .eleccion-en-espera button").first().click();
    await p.locator("dialog.sheet[open]").waitFor({ state: "visible" });
    assert.match(await p.locator("dialog.sheet[open] h2").innerText(), new RegExp(nombre));
    await p.keyboard.press("Escape");
    await p.locator("dialog.sheet[open]").waitFor({ state: "hidden" });
    await p.locator(".arena .eleccion-en-espera .link-button").click();
    await p.locator(".arena .eleccion-en-espera").waitFor({ state: "detached" });
    assert.equal(await p.locator(".arena-list > li[data-pick]").count(), 0);
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-eleccion")), null);
  });
});

test("con la wallet de práctica, el voto cumple la elección y deja de estar en espera", async () => {
  await conPagina(ESCRITORIO, RANKING, async (p) => {
    const fila = p.locator(".arena-list > li").nth(2);
    await fila.locator("button").first().click();
    const hoja = p.locator("dialog.sheet[open]");
    await hoja.locator(".eleccion-sello").waitFor({ state: "visible" });
    await captura(p, "8-hoja-eleccion-computadora");
    // Conecta la wallet de práctica y da su voto: ya no hay elección en espera.
    await hoja.locator(".choices > button").click();
    const dar = hoja.locator("ul.choices button").first();
    await dar.waitFor({ state: "visible" });
    assert.match(await dar.innerText(), /^Give my vote to /);
    assert.equal(await hoja.locator(".eleccion-sello").count(), 0);
    await dar.click();
    await hoja.locator(".stamp").waitFor({ state: "visible", timeout: 15_000 });
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-eleccion")), null);
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    assert.equal(await p.locator(".arena-pick").count(), 0);
    // La etiqueta del voto que sí cuenta: "Your vote", sin "free".
    assert.equal(await p.locator(".arena-list > li[data-mine] .arena-mine").first().innerText(), "Your vote");
  });
});

test("el voto ya no se llama free ni paid: Your vote y Boost", async () => {
  await conPagina(ESCRITORIO, RANKING, async (p) => {
    // Las reglas del voto esperan detrás de su puerta (docs/PUERTAS.md).
    await p.locator("#how-voting-works > details > summary").click();
    const texto = await p.locator("main").innerText();
    assert.doesNotMatch(texto, /free vote|paid vote|love votes|bought boosts/i);
    assert.match(texto, /Your vote: one per wallet in this topic each season, at no price/);
    assert.match(texto, /Boosts: up to \d+ in this topic each season/);
  });
  await conPagina(ESCRITORIO, "/en/terms", async (p) => {
    const texto = await p.locator("main").innerText();
    assert.match(texto, /4\. Your vote, Boosts, and rules/);
    assert.doesNotMatch(texto, /free vote|paid vote/i);
  });
});

/** El símbolo oficial de XRP Ledger, junto a su nombre: cargó, con su proporción, y el texto no se le encima. */
async function simboloDeXrpl(p: Page, caja: string, nombre: string) {
  const img = p.locator(caja, { hasText: nombre }).first().locator("img.simbolo-xrpl");
  await img.scrollIntoViewIfNeeded();
  await img.evaluate((i: HTMLImageElement) => i.decode());
  const { ancho, alto } = await img.evaluate((i) => { const r = i.getBoundingClientRect(); return { ancho: r.width, alto: r.height }; });
  assert.ok(alto >= 20, `mide ${alto} px de alto`);
  assert.ok(Math.abs(ancho / alto - 211 / 180) < 0.02, `deformado: ${ancho} x ${alto}`);
}

test("el pie dice sobre qué red funciona el sitio, con el símbolo oficial", async () => {
  for (const [medida, opciones] of [["computadora", ESCRITORIO], ["celular", { ...CELULAR, viewport: { width: 360, height: 780 } }]] as const) {
    for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
      await conPagina(opciones, `/${idioma}/guide/wallet`, async (p) => {
        await simboloDeXrpl(p, "footer .indicativo", "XRP Ledger");
        assert.equal(await p.locator("footer .indicativo-emblema").count(), 0);
        assert.ok(await desborde(p) <= 0, `${idioma}: el pie se sale de lado`);
        if (idioma !== "en" && idioma !== "es") return;
        assert.deepEqual(await fallasDeAxe(p, "footer"), []);
        await captura(p, `14-pie-${medida}-${idioma}`, "footer .indicativos");
      });
    }
  }
});

test("la guía empieza con el dibujo de la wallet y cumple WCAG 2.2 AA", async () => {
  await conPagina(ESCRITORIO, "/en/guide/wallet", async (p) => {
    const d = p.locator(".guide section.diagrama");
    await d.waitFor({ state: "visible" });
    assert.match(await d.locator("h2").innerText(), /^Your wallet writes\.\s+The blockchain remembers\.$/);
    assert.match((await d.locator(".dwallet").getAttribute("aria-label")) ?? "", /secret key stays on the phone/i);
    assert.match(await d.locator(".diagrama-trampa").innerText(), /it's a trap/);
    // El dibujo va antes de las ocho palabras, que siguen escritas como texto.
    assert.equal(await p.locator(".guide .palabras dt").count(), 8);
    // XRPL lleva su símbolo oficial; las otras siete, su dibujo (docs/INDICATIVOS.md).
    assert.equal(await p.locator(".guide .palabras .palabra-icono").count(), 7);
    await simboloDeXrpl(p, ".guide .palabras dt", "XRPL");
    // La nota de que la wallet sirve para más cosas sigue junto a los pasos.
    assert.match(await p.locator(".guide-aside").innerText(), /isn't only for voteRanking/);
    assert.deepEqual(await fallasDeAxe(p, ".guide"), []);
    await captura(p, "9-guia-dibujo-computadora", ".guide section.diagrama");
    await captura(p, "10-guia-palabras-computadora", ".guide section[aria-labelledby=palabras-titulo]");
  });
  await conPagina(CELULAR, "/en/guide/wallet", async (p) => {
    await p.locator(".guide section.diagrama").waitFor({ state: "visible" });
    assert.ok(await desborde(p) <= 0, "la guía se sale de la pantalla del celular");
    assert.deepEqual(await fallasDeAxe(p, ".guide section.diagrama"), []);
    await captura(p, "11-guia-dibujo-celular", ".guide section.diagrama");
    await simboloDeXrpl(p, ".guide .palabras dt", "XRPL");
    await captura(p, "13-guia-palabras-celular", ".guide section[aria-labelledby=palabras-titulo]");
  });
  await conPagina(CELULAR, "/ko/guide/wallet", async (p) => {
    assert.ok(await desborde(p) <= 0, "la guía en coreano se sale de la pantalla del celular");
    await captura(p, "12-guia-dibujo-celular-coreano", ".guide section.diagrama");
  });
});
