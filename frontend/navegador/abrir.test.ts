// Abrir al toque (docs/ABRIR_AL_TOQUE.md) en un navegador de verdad, con un lector
// de mentira que tarda lo que se le pida: el enlace responde en el acto, la silueta
// sale solo si hace falta, no atrapa a nadie y no cambia lo que contesta el sitio.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3307;
const LECTOR = 3308;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const CAPTURAS = process.env.CAPTURAS;
const pausa = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

const TEMAS = ["uno", "dos", "tres", "nunca", "junto"];
const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const titulo = (tema: string) => `Which one is ${tema}?`;
const filas = (n: number) => Array.from({ length: n }, (_, i) => ({
  candidate: `c${i}`, name: `Candidate ${i}`, position: i + 1, rank: i + 1, tied: false, votes: 20 - i, free_votes: 20 - i, paid_votes: 0, fans: 20 - i,
}));
function contesta(camino: string): unknown {
  const [, raiz, tema, que] = camino.split("/");
  if (raiz !== "topics" || !TEMAS.includes(tema)) return null;
  if (!que) return filas(8);
  if (que === "history") return { season: 1, changes: [] };
  if (que !== "info") return null;
  return {
    galaxy: "wizards", galaxy_name: "Wizards", topic: tema, title: titulo(tema), description: "Test.", status: "consolidated", main: null,
    dimension: null, dimension_name: null, region: null, siblings: [], cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null,
    dimensions: TEMAS.filter((t) => t !== tema).map((t) => ({ topic: t, title: titulo(t), dimension: t, dimension_name: t })),
    seasons: [{ number: 1, starts_at: dia(-20), ends_at: dia(60), snapshot_hash: null }],
  };
}

/** Lo que tarda el lector en cada dirección que contenga esto. */
const tarda = new Map<string, number>();
const pedidos: { que: string; entra: number; sale: number }[] = [];
let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let navegador: Browser | null = null;
let salida = "";

before(async () => {
  lector = createServer(async (pedido, respuesta) => {
    const url = new URL(pedido.url!, "http://lector");
    const nota = { que: url.pathname + url.search, entra: Date.now(), sale: Infinity };
    pedidos.push(nota);
    await pausa([...tarda].find(([parte]) => nota.que.includes(parte))?.[1] ?? 0);
    nota.sale = Date.now();
    const cuerpo = contesta(url.pathname);
    respuesta.writeHead(cuerpo ? 200 : 404, { "content-type": "application/json", "access-control-allow-origin": "*" }).end(JSON.stringify(cuerpo));
  }).listen(LECTOR, "127.0.0.1");
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en/privacy`)).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await pausa(300);
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); sitio?.kill(); lector?.closeAllConnections(); lector?.close(); });

async function en(ruta: string, prueba: (p: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ locale: "en-US", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  await contexto.route("**/api/forum/**", (r) => r.fulfill({ status: 404, json: { error: "not_found", detail: "" } }));
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await p.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    await prueba(p);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
}
const enlace = (tema: string) => `nav.family a[href="/en/topic/${tema}"]`;
const llego = (p: Page, tema: string) => p.getByRole("heading", { level: 1, name: titulo(tema) }).waitFor();
/** Toca un enlace y dice en cuántos milisegundos se vio que respondió. */
const tocar = (p: Page, selector: string) => p.evaluate((s) => new Promise<number>((listo) => {
  const a = document.querySelector<HTMLAnchorElement>(s)!;
  const inicio = performance.now();
  const mira = () => {
    const lleva = performance.now() - inicio;
    if (a.querySelector(".en-camino")) listo(lleva);
    else if (lleva > 3_000) listo(Infinity);
    else requestAnimationFrame(mira);
  };
  a.click();
  mira();
}), selector);

test("el enlace responde en el acto, sale la silueta del tema y la página de antes no se mueve", async () => {
  tarda.set("/topics/dos", 1_500);
  await en("/en/topic/uno", async (p) => {
    assert.equal(await p.locator(".silueta").count(), 0);
    await p.evaluate(() => window.scrollTo(0, 60));
    const ms = await tocar(p, enlace("dos"));
    assert.ok(ms < 200, `respondió en ${ms} ms`);
    await p.locator('.silueta[data-forma="tema"]').waitFor({ timeout: 1_000 });
    assert.equal(await p.locator("[role=status]", { hasText: "Loading…" }).count(), 1, "también se dice");
    assert.equal(await p.evaluate(() => window.scrollY), 60);
    const caja = (await p.locator(".silueta").boundingBox())!;
    assert.ok(caja.width >= 390 && caja.y + caja.height >= 843, JSON.stringify(caja));
    if (CAPTURAS) {
      mkdirSync(CAPTURAS, { recursive: true });
      await p.waitForTimeout(250);
      await p.screenshot({ path: `${CAPTURAS}/abrir-silueta.png` });
    }
    await llego(p, "dos");
    assert.equal(await p.locator(".silueta, .en-camino").count(), 0);
    assert.equal(await p.locator("[role=status]", { hasText: "Loading…" }).count(), 0);
  });
});

test("si se arrepiente y vuelve, se queda donde volvió", async () => {
  tarda.set("/topics/tres", 2_500);
  await en("/en/topic/uno", async (p) => {
    await tocar(p, enlace("junto"));
    await llego(p, "junto");
    await tocar(p, enlace("tres"));
    await p.locator(".silueta").waitFor();
    await p.goBack();
    await llego(p, "uno");
    await p.locator(".silueta").waitFor({ state: "detached" });
    await p.waitForTimeout(3_000);
    assert.equal(new URL(p.url()).pathname, "/en/topic/uno", "lo que ya no quería no lo arrastra");
    assert.equal(await p.locator(".silueta").count(), 0);
  });
});

test("otra vista del mismo tema no tapa lo que ya se ve", async () => {
  tarda.set("view=alltime", 900);
  await en("/en/topic/uno", async (p) => {
    const vista = 'a[href="/en/topic/uno?view=alltime#charts"]';
    assert.ok(await tocar(p, vista) < 200);
    for (let i = 0; i < 5; i += 1) {
      assert.equal(await p.locator(".silueta").count(), 0);
      await p.waitForTimeout(100);
    }
    await p.waitForURL("**/en/topic/uno?view=alltime#charts");
    assert.ok(await p.locator(vista).isVisible(), "la puerta de las gráficas quedó abierta en la otra vista");
  });
});

test("si la página no llega nunca, la de antes vuelve a servir", async () => {
  tarda.set("/topics/nunca", 60_000);
  await en("/en/topic/uno", async (p) => {
    await tocar(p, enlace("nunca"));
    await p.locator(".silueta").waitFor();
    await p.locator(".silueta").waitFor({ state: "detached", timeout: 10_000 });
    assert.ok(await p.getByRole("heading", { level: 1, name: titulo("uno") }).isVisible());
    await p.locator(enlace("junto")).click();
    await llego(p, "junto");
  });
});

test("todo lo de un tema se pide al lector a la vez, no después de su ficha", async () => {
  tarda.set("/topics/junto/info", 700);
  pedidos.length = 0;
  // Con otro idioma la dirección es otra: lo guardado de las pruebas de antes no cuenta.
  assert.equal((await fetch(`${SITIO}/de/topic/junto`)).status, 200);
  const de = (parte: RegExp) => pedidos.find((x) => parte.test(x.que) && x.que.includes("lang=de"));
  const ficha = de(/^\/topics\/junto\/info/)!;
  for (const parte of [/^\/topics\/junto\?/, /^\/topics\/junto\/history/, /^\/topics\/junto\/radar/]) {
    assert.ok(de(parte)!.entra < ficha.sale - 300, `${parte} esperó a la ficha`);
  }
});

test("un tema que no existe sigue contestando 404", async () => {
  assert.equal((await fetch(`${SITIO}/en/topic/no-such-topic`)).status, 404);
});
