// La cinta como mapa (docs/CINTA_DE_TODOS.md), en un navegador de verdad y con
// un lector de mentira:
//
// - /grand-ribbon: todos los candidatos, solo para mirar. En inglés el lector es uno
//   anterior, que no conoce /everyone, y sale la muestra; en español responde,
// - con 368 y con 1,000 inventados: de lejos cabe, de cerca solo existen las
//   piezas a la vista, y siempre dice que son inventados,
// - buscar, ir a un lugar, teclado, montones de empatados,
// - la cinta del teatro con 1,000: se busca la pieza y se escribe el lugar.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { entrarComoAdmin } from "./admin.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3215;
const LECTOR = 3216;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string, sel = "main") {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.locator(sel).first().screenshot({ path: `${CAPTURAS}/${nombre}.png` });
}

const TODOS = {
  topics: [
    { galaxy: "flavors", galaxy_name: "Sabores", topic: "best-fruit", title: "¿Cuál es la mejor fruta?",
      candidates: [{ candidate: "mango", name: "Mango", votes: 9 }, { candidate: "strawberry", name: "Fresa", votes: 3 }, { candidate: "guava", name: "Guayaba", votes: 0 }] },
    { galaxy: "science", galaxy_name: "Ciencia", topic: "most-fascinating-planet", title: "¿Cuál es el planeta más fascinante?",
      candidates: [{ candidate: "saturn", name: "Saturno", votes: 60 }, { candidate: "earth", name: "Tierra", votes: 40 }] },
  ],
};

/** Un sitio que empieza: 40 candidatos y dos votos, cada uno en un tema. Nadie llega a los 10 que pide el podio. */
const EMPIEZA = {
  topics: Array.from({ length: 5 }, (_, r) => ({
    galaxy: "flavors", galaxy_name: "Flavors", topic: `r-${r}`, title: `Ranking ${r}`,
    candidates: Array.from({ length: 8 }, (_, c) => ({ candidate: ["mango", "strawberry", "guava", "banana", "pineapple", "watermelon", "coffee", "tea"][c], name: `N${r}-${c}`, votes: r < 2 && c === 0 ? 1 : 0 })),
  })),
};

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let navegador: Browser | null = null;
let salida = "";

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
  lector = createServer((pedido, respuesta) => {
    const ruta = new URL(pedido.url!, "http://lector");
    const cuerpo = ruta.pathname === "/everyone" && ruta.searchParams.get("lang") === "es" ? TODOS
      : ruta.pathname === "/everyone" && ruta.searchParams.get("lang") !== "en" ? EMPIEZA
      : ruta.pathname === "/topics" ? [{ galaxy: "flavors", topic: "best-fruit", title: "What is the best fruit?", votes: 0 }]
      : ruta.pathname === "/topics/best-fruit" ? [{ position: 1, candidate: "mango", name: "Mango", votes: 0 }]
      : null;
    respuesta.writeHead(cuerpo ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(cuerpo));
  }).listen(LECTOR, "127.0.0.1");
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try { if ((await fetch(`${SITIO}/en/grand-ribbon`)).ok) break; } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});
after(async () => { await navegador?.close(); sitio?.kill(); lector?.close(); });

async function conPagina(ruta: string, opciones: BrowserContextOptions, prueba: (p: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  // El teatro de prueba abre solo para el admin (components/SoloElAdmin.tsx): ahí se entra como admin.
  const deMuestra = ruta.startsWith("/en/theater");
  if (deMuestra) await entrarComoAdmin(contexto);
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await p.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    if (deMuestra) await p.locator(".teatro").waitFor();
    await prueba(p);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
}
const revisa = async (p: Page, que: string) => {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], que);
};
const dibujadas = (p: Page) => p.locator(".mapa-riel .mapa-pieza").count();
const sinDesborde = async (p: Page, que: string) =>
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${que}: se sale de la pantalla`);

test("con votos de verdad: cada quien por su parte, sin aviso de muestra y con el enlace a su ranking", async () => {
  await conPagina("/es/grand-ribbon", ESCRITORIO, async (p) => {
    assert.equal(await p.locator(".demo").count(), 0);
    // 9 de 12 le gana a 60 de 100, aunque sean menos votos. Con pocas, van todas en fila.
    assert.deepEqual(await p.locator(".mapa-riel .cinta-nombre").allInnerTexts(), ["Mango", "Saturno", "Tierra", "Fresa", "Guayaba"]);
    await p.locator(".mapa-riel .mapa-pieza").first().click();
    assert.match(await p.locator(".mapa-ficha-cinta").innerText(), /9 votos de 12 en «¿Cuál es la mejor fruta\?»/);
    assert.equal(await p.locator(".mapa-ficha-cinta a").getAttribute("href"), "/es/topic/best-fruit");
  });
});

test("con dos votos en todo el sitio: el podio sale libre y dice qué falta; los del único voto esperan aparte", async () => {
  for (const [idioma, como, frase, espera] of [
    ["pt", ESCRITORIO, /pódio está livre[\s\S]*10 votos/, "Ainda com poucos votos"],
    ["pt", CELULAR, /pódio está livre[\s\S]*10 votos/, "Ainda com poucos votos"],
    ["de", { ...CELULAR, viewport: { width: 320, height: 720 } }, /Podium ist noch frei[\s\S]*10 Stimmen/, "Noch wenige Stimmen"],
    ["ja", { ...CELULAR, viewport: { width: 320, height: 720 } }, /表彰台[\s\S]*10票/, "まだ票が少なめ"],
    ["ko", { ...CELULAR, viewport: { width: 320, height: 720 } }, /시상대[\s\S]*10표/, "아직 표가 적어요"],
  ] as const) {
    await conPagina(`/${idioma}/grand-ribbon`, como, async (p) => {
      assert.equal(await p.locator(".demo").count(), 0, "son votos de verdad");
      assert.match(await p.locator(".mapa-libre").innerText(), frase);
      assert.equal(await p.locator(".mapa-lejos .mapa-pieza").count(), 0, "nadie en el podio");
      const tramos = p.locator(".mapa-tramo button");
      assert.equal(await tramos.count(), 2);
      assert.equal(await tramos.first().locator("strong").innerText(), espera);
      await sinDesborde(p, `${idioma} con el podio libre`);
      await captura(p, `podio-libre-${idioma}-${como.viewport!.width}`);
      await revisa(p, `${idioma} con el podio libre`);
      await tramos.first().click();
      assert.equal(await p.locator(".mapa-riel .mapa-pieza").count(), 2, "cada quien en su pieza, no en un montón");
      await p.locator(".mapa-riel .mapa-pieza").first().click();
      assert.match(await p.locator(".mapa-ficha-cinta").innerText(), new RegExp(espera));
      await sinDesborde(p, `${idioma} de cerca`);
    });
  }
});

test("sin votos o con un lector anterior: la muestra dice que es inventada y solo enlaza lo que existe", async () => {
  await conPagina("/en/grand-ribbon", ESCRITORIO, async (p) => {
    assert.match(await p.locator(".demo").innerText(), /these votes are made up/);
    await captura(p, "todos-muestra-de-lejos");
    await p.getByLabel("Find a candidate").fill("mangoo");
    await p.keyboard.press("Enter");
    assert.equal(await p.locator(".mapa-ficha-cinta a").getAttribute("href"), "/en/topic/best-fruit");
    await p.getByLabel("Find a candidate").fill("saturn");
    await p.keyboard.press("Enter");
    assert.match(await p.locator(".mapa-ficha-cinta").innerText(), /Saturn/);
    assert.equal(await p.locator(".mapa-ficha-cinta a").count(), 0, "ese ranking no existe en este lector");
  });
});

for (const n of [368, 1000]) {
  test(`con ${n} inventados: de lejos cabe en la pantalla y de cerca solo existe lo que se ve`, async () => {
    for (const [nombre, como] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
      await conPagina(`/en/grand-ribbon?sample=${n}`, como, async (p) => {
        assert.match(await p.locator(".demo").innerText(), new RegExp(`${n.toLocaleString("en-US")} made-up candidates`));
        assert.equal(await p.locator('meta[name="robots"]').getAttribute("content"), "noindex, nofollow");
        assert.ok(await p.locator(".mapa-lejos button").count() <= 8, "de lejos son unas cuantas paradas");
        await sinDesborde(p, "de lejos");
        await captura(p, `mapa-${n}-de-lejos-${nombre}`);
        await revisa(p, "de lejos");

        await p.locator(".mapa-tramo button").nth(1).click();
        await p.locator(".mapa-riel").waitFor();
        assert.ok(await dibujadas(p) <= 18, `dibuja ${await dibujadas(p)}`);
        await p.getByLabel("Go to place").fill("60");
        await p.keyboard.press("Enter");
        await p.waitForTimeout(300);
        assert.ok(await dibujadas(p) <= 18);
        assert.equal(await p.locator('.mapa-riel .mapa-pieza[aria-pressed="true"]').count(), 1, "la del lugar 60 quedó elegida y a la vista");
        await captura(p, `mapa-${n}-de-cerca-${nombre}`);
        await revisa(p, "de cerca");
        await sinDesborde(p, "de cerca");

        // Correrla hasta el final: siguen siendo unas cuantas, y la última es la última.
        await p.locator(".mapa-riel").evaluate((r) => { r.scrollLeft = r.scrollWidth; });
        await p.waitForTimeout(200);
        assert.ok(await dibujadas(p) <= 18);
        const total = await p.locator(".mapa-riel li").first().getAttribute("aria-setsize");
        assert.equal(await p.locator(`.mapa-riel li[aria-posinset="${total}"]`).count(), 1);

        await p.getByRole("button", { name: "See the whole ribbon" }).click();
        assert.equal(await p.locator(".mapa-lejos").count(), 1);
      });
    }
  });
}

test("con el teclado: una sola parada en la cinta, y las flechas la recorren sin perder el foco", async () => {
  await conPagina("/en/grand-ribbon?sample=1000", ESCRITORIO, async (p) => {
    await p.locator(".mapa-tramo button").nth(1).focus();
    await p.keyboard.press("Enter");
    await p.locator(".mapa-riel").waitFor();
    assert.equal(await p.locator('.mapa-riel .mapa-pieza[tabindex="0"]').count(), 1);
    await p.locator('.mapa-riel .mapa-pieza[tabindex="0"]').focus();
    const enfocada = () => p.evaluate(() => Number(document.activeElement?.closest("li")?.getAttribute("aria-posinset")));
    assert.equal(await enfocada(), 1);
    await p.keyboard.press("ArrowRight");
    assert.equal(await enfocada(), 2);
    for (let i = 0; i < 4; i++) await p.keyboard.press("PageDown");
    assert.ok(await enfocada() > 15);
    await p.keyboard.press("End");
    const n = Number(await p.locator(".mapa-riel li").first().getAttribute("aria-setsize"));
    assert.equal(await enfocada(), n);
    assert.equal(await p.locator('.mapa-riel .mapa-pieza[tabindex="0"]').count(), 1);
    await p.keyboard.press("Enter");
    await p.locator(".mapa-ficha-cinta").waitFor();
  });
});

test("los empatados van en un montón: se abre, se ven de a poco y se elige uno", async () => {
  await conPagina("/en/grand-ribbon?sample=1000", ESCRITORIO, async (p) => {
    await p.locator(".mapa-tramo button").last().click();
    await p.locator(".mapa-riel .mapa-pieza").first().click();
    assert.match(await p.locator(".mapa-ficha-cinta").innerText(), /with no votes yet/);
    assert.equal(await p.locator(".mapa-del-monton button").count(), 24);
    await captura(p, "mapa-1000-monton-computadora");
    await p.getByRole("button", { name: /Show more/ }).click();
    assert.equal(await p.locator(".mapa-del-monton button").count(), 72);
    await p.locator(".mapa-del-monton button").nth(30).click();
    assert.match(await p.locator(".mapa-ficha-cinta").innerText(), /0 votes of/);
    await p.getByRole("button", { name: "Back to the tie" }).click();
    assert.ok(await p.locator(".mapa-del-monton").isVisible());
  });
});

test("la cinta del teatro con 1,000: se busca la pieza, se escribe el lugar y la cuenta lo dice", async () => {
  for (const [nombre, como] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
    await conPagina("/en/theater?pieces=1000", como, async (p) => {
      assert.match(await p.locator(".demo").innerText(), /1,000 made-up candidates/);
      await p.locator(".teatro-ver").click();
      await p.locator(".teatro .mapa-lejos").waitFor();
      await sinDesborde(p, "teatro de lejos");
      await captura(p, `teatro-1000-de-lejos-${nombre}`, ".teatro");
      await revisa(p, "teatro de lejos");
      await p.getByLabel("Find a candidate").fill("Candidate 300");
      await p.keyboard.press("Enter");
      const ficha = p.locator(".teatro .mapa-ficha-cinta");
      await ficha.waitFor();
      assert.match(await ficha.innerText(), /Candidate 300/);
      await p.getByLabel("Move to place").fill("4");
      await p.keyboard.press("Enter");
      await p.waitForTimeout(200);
      assert.match(await p.locator(".teatro-cuenta-frase").innerText(), /Candidate 300 needs [\d,]+ more votes to pass/);
      assert.match(await ficha.innerText(), /Candidate 300[\s\S]*4th place/);
      assert.ok(await dibujadas(p) <= 18);
      await captura(p, `teatro-1000-de-cerca-${nombre}`, ".teatro");
      await revisa(p, "teatro de cerca");
      await p.getByRole("button", { name: "Back to today's order" }).click();
      assert.doesNotMatch(await p.locator(".teatro-cuenta-frase").innerText(), /Candidate 300/);
    });
  }
});

test("la cinta como mapa cabe en los seis idiomas en un celular angosto", async () => {
  for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
    await conPagina(`/${idioma}/grand-ribbon?sample=1000`, { ...CELULAR, viewport: { width: 320, height: 720 } }, async (p) => {
      await sinDesborde(p, `${idioma} de lejos`);
      if (idioma === "de" || idioma === "ja") await captura(p, `mapa-${idioma}-320`);
      await p.locator(".mapa-tramo button").nth(1).click();
      await p.locator(".mapa-riel .mapa-pieza").nth(1).click();
      await sinDesborde(p, `${idioma} de cerca`);
    });
  }
});
