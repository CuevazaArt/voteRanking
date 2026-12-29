// Las puertas y el menú del celular (docs/PUERTAS.md): se abren con teclado, con su dirección y sin
// JavaScript; lo que guardan viaja en la página para los buscadores; y la cuenta de lo que se puede tocar
// en cada pantalla no vuelve a crecer sin que alguien lo decida. Usa los datos de ejemplo.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { abrirMenu } from "./menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3361;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const TEMA = "/en/topic/most-powerful";
const CAPTURAS = process.env.CAPTURAS;
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const COMPUTADORA: BrowserContextOptions = { viewport: { width: 1280, height: 900 } };
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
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

after(async () => { await navegador?.close(); servidor?.kill(); });

async function en(ruta: string, opciones: BrowserContextOptions, prueba: (p: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ reducedMotion: "reduce", locale: "en-US", ...opciones });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const p = await contexto.newPage();
  p.setDefaultTimeout(10_000);
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await p.goto(`${SITIO}${ruta}`, { waitUntil: opciones.javaScriptEnabled === false ? "load" : "networkidle" });
    await prueba(p);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
}

const abierta = (p: Page, id: string) => p.locator(`#${id} > details`).evaluate((d: HTMLDetailsElement) => d.open);
const arriba = async (p: Page, sel: string) => (await p.locator(sel).boundingBox())!.y;

async function cumple(p: Page, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], contexto);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${contexto}: se sale de lado`);
}

/** Todo lo que se puede tocar y está a la vista en la página, sin abrir nada. */
const toques = (p: Page, raiz = "body") => p.locator(raiz).first().evaluate((r) => [...r.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), summary, input:not([type=hidden]), select, textarea")]
  .filter((e) => {
    if (e.closest(".skip") || !e.checkVisibility({ visibilityProperty: true })) return false;
    const { width, height } = e.getBoundingClientRect();
    return width > 1 && height > 1;
  }).length);

test("lo que guardan las puertas viaja en la página, con sus enlaces, para los buscadores", async () => {
  const portada = await (await fetch(`${SITIO}/en`)).text();
  for (const id of ["tendencias", "grand-ranking", "pulse", "party"]) assert.ok(portada.includes(`id="${id}"`), id);
  assert.ok(new Set([...portada.matchAll(/href="(\/en\/topic\/[^"?#]+)"/g)].map((m) => m[1])).size >= 5, "los temas siguen enlazados");
  const tema = await (await fetch(`${SITIO}${TEMA}`)).text();
  for (const algo of ['id="posiciones-hoy-titulo"', 'id="temporadas-titulo"', "view=alltime#charts"]) assert.ok(tema.includes(algo), algo);
  for (const enlace of ["/en/help", "/en/identity", "/en/contact"]) assert.ok(tema.includes(`href="${enlace}"`), enlace);
});

test("sin JavaScript, las puertas y el menú abren igual", () => en(TEMA, { ...CELULAR, javaScriptEnabled: false }, async (p) => {
  await p.locator("#charts > details > summary").click();
  await p.locator("#charts .view-tabs, #charts nav").first().waitFor();
  await p.locator(".menu-boton").click();
  await p.locator(".menu-hoja nav a").first().waitFor();
}));

test("con el teclado: Enter abre, Escape cierra el menú y el foco vuelve a su botón", () => en(TEMA, CELULAR, async (p) => {
  await p.locator("#charts > details > summary").focus();
  await p.keyboard.press("Enter");
  assert.equal(await abierta(p, "charts"), true);
  await p.keyboard.press("Enter");
  assert.equal(await abierta(p, "charts"), false);
  await p.locator(".menu-boton").focus();
  await p.keyboard.press("Enter");
  await p.locator(".menu-hoja").waitFor();
  await p.keyboard.press("Tab");
  assert.ok(await p.locator(".menu-hoja").evaluate((h) => h.contains(document.activeElement)), "el siguiente paso es su primer enlace");
  await p.keyboard.press("Escape");
  await p.locator(".menu-hoja").waitFor({ state: "hidden" });
  assert.ok(await p.locator(".menu-boton").evaluate((b) => b === document.activeElement));
}));

test("ninguna dirección deja de servir: llegar con la de algo guardado abre su puerta", async () => {
  for (const [ruta, puerta, destino] of [
    [`${TEMA}#my-ribbon`, "my-ribbon", "#my-ribbon"], [`${TEMA}#historia-titulo`, "charts", "#historia-titulo"],
    [`${TEMA}?view=alltime`, "charts", "#charts"], ["/en#party", "party", "#party"], ["/en#pulse", "pulse", "#pulse"],
  ]) {
    await en(ruta, CELULAR, async (p) => {
      await p.waitForTimeout(500);
      assert.equal(await abierta(p, puerta), true, ruta);
      if (ruta.includes("#")) {
        const y = await arriba(p, destino);
        assert.ok(y > -60 && y < 700, `${ruta} quedó a ${y}`);
      }
    });
  }
});

test("un enlace de la misma página a algo guardado abre su puerta y baja hasta ahí", () => en(TEMA, CELULAR, async (p) => {
  assert.equal(await abierta(p, "charts"), false);
  await p.evaluate(() => { const a = document.createElement("a"); a.href = "#temporadas-titulo"; a.id = "prueba"; a.textContent = "x"; document.querySelector("main")!.prepend(a); });
  await p.locator("#prueba").click();
  await p.waitForTimeout(400);
  assert.equal(await abierta(p, "charts"), true);
  const y = await arriba(p, "#temporadas-titulo");
  assert.ok(y > -60 && y < 844, `quedó a ${y}`);
}));

test("el menú guarda todo lo de la cabecera y del pie, se cierra al elegir y no aparece en la computadora", async () => {
  await en("/en/help", CELULAR, async (p) => {
    await abrirMenu(p);
    const hoja = p.locator(".menu-hoja");
    for (const destino of ["/en#topics", "/en/jury-room", "/en/search", "/en/guide/wallet", "/en/contribute", "/en/identity"]) assert.ok(await hoja.locator(`a[href="${destino}"]`).first().isVisible(), destino);
    assert.ok(await hoja.locator(".idioma summary").isVisible() && await hoja.locator(".wallet-chip").isVisible());
    // Todo mide lo de un dedo.
    const chicos = await hoja.evaluate((h) => [...h.querySelectorAll<HTMLElement>("a, button, summary")].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).map((e) => e.innerText));
    assert.deepEqual(chicos, []);
    await cumple(p, "el menú abierto");
    if (CAPTURAS) { mkdirSync(CAPTURAS, { recursive: true }); await p.screenshot({ path: `${CAPTURAS}/menu-celular.png` }); }
    await hoja.locator('a[href="/en/jury-room"]').click();
    await p.waitForURL(/\/en\/jury-room$/);
    await hoja.waitFor({ state: "hidden" });
  });
  await en("/en/help", COMPUTADORA, async (p) => {
    assert.equal(await p.locator(".menu-boton").isVisible(), false);
    assert.equal(await p.locator(".solo-en-el-menu").isVisible(), false);
    assert.ok(await p.locator('.site-header nav a[href="/en/jury-room"]').isVisible());
  });
});

test("cerradas y abiertas cumplen WCAG 2.2 AA y caben, de 320 px a la computadora", async () => {
  for (const [ruta, puertas] of [["/en", ["more-topics", "topics", "tendencias", "grand-ranking", "pulse", "party"]], [TEMA, ["how-voting-works", "my-ribbon", "charts"]]] as const) {
    for (const opciones of [{ ...CELULAR, viewport: { width: 320, height: 720 } }, CELULAR, COMPUTADORA]) {
      const donde = `${ruta} a ${opciones.viewport!.width} px`;
      await en(ruta, opciones, async (p) => {
        await cumple(p, `${donde}, cerradas`);
        for (const id of puertas) {
          const renglon = p.locator(`#${id} > details:not([open]) > summary`);
          if (await renglon.count()) { assert.ok((await renglon.boundingBox())!.height >= 44); await renglon.click(); }
        }
        await p.waitForTimeout(700);
        await cumple(p, `${donde}, abiertas`);
      });
    }
  }
});

test("debajo de la lista de votar: las reglas a un toque y, en un celular, los tres primeros en una fila", async () => {
  await en(TEMA, CELULAR, async (p) => {
    const reglas = p.locator("#how-voting-works .note");
    assert.ok(await reglas.isHidden());
    // Lo de adentro viaja en la página, y se lee completo al abrir.
    assert.match((await reglas.textContent())!, /one per wallet in this topic each season.*These settings are provisional/s);
    await p.locator("#how-voting-works > details > summary").click();
    assert.ok(await reglas.isVisible());
    const cajas = await p.locator(".podium-big li").evaluateAll((l) => l.map((e) => {
      const r = e.getBoundingClientRect();
      return { lugar: e.className, x: r.x, abajo: Math.round(r.bottom), alto: r.height };
    }));
    assert.equal(cajas.length, 3);
    assert.equal(new Set(cajas.map((c) => c.abajo)).size, 1, "en la misma fila");
    assert.deepEqual([...cajas].sort((a, b) => a.x - b.x).map((c) => c.lugar), ["place-2", "place-1", "place-3"]);
    assert.ok(Math.max(...cajas.map((c) => c.alto)) < 230, `el podio mide ${JSON.stringify(cajas)}`);
    if (CAPTURAS) {
      mkdirSync(CAPTURAS, { recursive: true });
      await p.locator("#how-voting-works > details > summary").click();
      await p.locator(".podium-big").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
      await p.screenshot({ path: `${CAPTURAS}/podio-chico-celular.png` });
    }
  });
});

// Con los datos de ejemplo. El número con el sitio de verdad va en docs/PUERTAS.md.
test("la cuenta de lo que se puede tocar no vuelve a crecer sola", async () => {
  await en("/en", CELULAR, async (p) => { const n = await toques(p); assert.ok(n <= 50, `la portada tiene ${n}`); });
  await en("/en/trove", CELULAR, async (p) => { const n = await toques(p); assert.ok(n <= 24, `Trove tiene ${n}`); });
  await en(TEMA, CELULAR, async (p) => {
    const n = await toques(p);
    assert.ok(n <= 36, `el tema tiene ${n}`);
    // Lo primero que se puede hacer en un tema es votar, sin bajar más de una pantalla y media.
    assert.ok(await arriba(p, ".arena-list li button >> nth=0") < 844 * 1.5);
    assert.ok(await arriba(p, ".arena") < await arriba(p, ".podium-big"), "la mesa va antes que el podio");
    await p.locator(".arena-list li button").first().click();
    const hoja = p.locator("dialog.sheet[open]");
    const conectar = hoja.locator(".choices > button");
    if (await conectar.count()) await conectar.first().click();
    await hoja.locator("ul.choices button").first().click();
    await hoja.locator(".sigue").waitFor({ timeout: 20_000 });
    await p.waitForTimeout(1_500);
    const despues = await toques(p, "dialog.sheet[open]");
    assert.ok(despues <= 8, `después de votar hay ${despues}`);

    // Con el voto confirmado: compartir una sola vez, el siguiente tema y "More". Nada se pierde: lo demás está dentro.
    const sigue = hoja.locator(".sigue");
    const aLaVista = () => sigue.locator("button:visible, a:visible, summary:visible").allInnerTexts();
    const pocos = await aLaVista();
    assert.equal(pocos.length, 3, pocos.join(" | "));
    assert.equal(pocos.filter((x) => /^Share/.test(x.trim())).length, 1);
    assert.equal(pocos.at(-1)!.trim(), "More");
    const mas = sigue.locator(".sigue-mas > summary");
    assert.ok((await mas.boundingBox())!.height >= 44);
    await mas.press("Enter");
    await hoja.locator(".next-card").first().waitFor();
    for (const cosa of ["Say why", "Back to the options", "Trove"]) assert.ok((await sigue.innerText()).includes(cosa), `falta ${cosa}`);
    for (const donde of ['a[href*="/jury-room?topic="]', ".next-list a", ".camara", 'a[href$="/trove"]']) {
      assert.ok(await sigue.locator(donde).first().isVisible(), `falta ${donde}`);
    }
    await cumple(p, "la hoja del voto con More abierto");
  });
});
