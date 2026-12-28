// El orden oficial sale solo de los votos gratis, y los Empujones van en su
// propia tabla al lado (decisión del fundador, 27 de diciembre de 2026). Aquí el
// candidato con más Empujones va en segundo lugar: la página no lo confunde.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3441;
const LECTOR = 3442;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

const fila = (candidate: string, position: number, votes: number, paid_votes: number) => ({
  candidate, name: candidate[0].toUpperCase() + candidate.slice(1), position, rank: position, tied: false, votes,
  free_votes: votes, paid_votes, fans: votes, first_vote: 1,
});
const FILAS: Record<string, unknown[]> = {
  "with-boosts": [fila("merlin", 1, 5, 0), fila("morgana", 2, 4, 23), fila("circe", 3, 1, 2)],
  "no-boosts": [fila("merlin", 1, 5, 0), fila("morgana", 2, 4, 0)],
};
const info = (topic: string) => ({
  galaxy: "wizards", galaxy_name: "Wizards", topic, title: `Which wizard, ${topic}?`, description: null, status: "consolidated",
  main: null, dimension: null, dimension_name: null, dimensions: [], region: null, siblings: [],
  seasons: [{ number: 1, starts_at: dia(-20), ends_at: dia(60), snapshot_hash: null }],
  cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null,
});
function responder(camino: string): unknown {
  const [, , topic, cual] = camino.split("/");
  if (!camino.startsWith("/topics/") || !FILAS[topic]) return undefined;
  if (!cual) return FILAS[topic];
  if (cual === "info") return info(topic);
  if (cual === "history") return { season: 1, changes: [] };
  return undefined;
}

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let navegador: Browser | null = null;
let salida = "";

before(async () => {
  lector = createServer((pedido, respuesta) => {
    const cuerpo = responder(new URL(pedido.url!, "http://lector").pathname);
    respuesta.writeHead(cuerpo ? 200 : 404, { "content-type": "application/json", "access-control-allow-origin": "*" }).end(JSON.stringify(cuerpo ?? {}));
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
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); sitio?.kill(); lector?.closeAllConnections(); lector?.close(); });

const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const COMPUTADORA: BrowserContextOptions = { viewport: { width: 1280, height: 900 } };

async function en(ruta: string, vista: BrowserContextOptions, prueba: (p: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ ...vista, reducedMotion: "reduce" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  await contexto.route("**/api/forum/**", (r) => r.fulfill({ status: 404, json: { error: "not_found", detail: "" } }));
  const p = await contexto.newPage();
  try {
    await p.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    await p.locator("#charts > details > summary").click(); // las gráficas esperan detrás de su puerta
    await prueba(p);
  } finally {
    await contexto.close();
  }
}

for (const [donde, vista] of [["celular", CELULAR], ["computadora", COMPUTADORA]] as const) {
  test(`los Empujones van en su tabla, sin lugares, y el orden es el de los votos (${donde})`, async () => {
    await en("/en/topic/with-boosts", vista, async (p) => {
      const tabla = p.getByRole("region", { name: "Boosts" });
      assert.deepEqual(await tabla.locator("tbody tr").allInnerTexts().then((t) => t.map((x) => x.replace(/\s+/g, " ").trim())), ["Morgana 23", "Circe 2"]);
      assert.match(await tabla.innerText(), /Boosts don't change the ranking/);
      // La lista donde se vota y la tabla de la gráfica: cinco votos ganan a cuatro con 23 Empujones.
      const ranking = p.getByRole("region", { name: "Today's ranking" });
      await ranking.locator("summary").click();
      assert.deepEqual(await ranking.locator("tbody tr").allInnerTexts().then((t) => t.map((x) => x.replace(/\s+/g, " ").trim())), ["Merlin 1 5", "Morgana 2 4", "Circe 3 1"]);
      const [a, b] = [(await ranking.boundingBox())!, (await tabla.boundingBox())!];
      if (donde === "computadora") assert.ok(b.x >= a.x + a.width, "al lado");
      else assert.ok(b.y >= a.y + a.height, "debajo");
      const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(sobra <= 0, `se sale ${sobra} px de lado`);
      const { violations } = await new AxeBuilder({ page: p }).include(".empujones").analyze();
      assert.deepEqual(violations.map((v) => v.id), []);
    });
  });
}

test("sin Empujones no hay tabla", async () => {
  await en("/en/topic/no-boosts", CELULAR, async (p) => {
    await p.getByRole("region", { name: "Today's ranking" }).waitFor();
    assert.equal(await p.getByRole("region", { name: "Boosts" }).count(), 0);
  });
});
