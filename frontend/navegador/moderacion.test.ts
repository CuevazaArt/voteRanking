// El formulario "Crear un tema" del equipo en un navegador de verdad
// (docs/FORO_Y_CICLO.md): todo tema cuelga de una categoría, y la galaxia solo se
// pide cuando la categoría es nueva. El puente /api/forum y la lista de nombres
// contestan desde aquí, sin lector ni base.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada paso.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3247;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const CAPTURAS = process.env.CAPTURAS;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

// [id, clase, nombre corto, nombres en los seis idiomas, comunidad, enlaces]
const NOMBRES = { v: 1, items: [
  ["node:1", "comunidad", "science", ["Science and the cosmos", "Ciencia y cosmos", "", "", "", ""], "", []],
  ["node:2", "categoria", "astronomy", ["Astronomy", "Astronomía", "", "", "", ""], "", []],
  ["node:3", "categoria", "chemistry", ["Chemistry", "Química", "", "", "", ""], "", []],
  ["node:4", "candidato", "saturn", ["Saturn", "Saturno", "", "", "", ""], "", []],
] };

let servidor: ChildProcess | null = null;
let navegador: Browser | null = null;

before(async () => {
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, stdio: "ignore",
    env: { ...process.env, INDEXER_URL: "http://127.0.0.1:9", NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
  });
  const limite = Date.now() + 60_000;
  while (!(await fetch(`${SITIO}/en`).then((r) => r.status < 500, () => false))) {
    if (servidor.exitCode !== null || Date.now() > limite) throw new Error("el sitio compilado no arrancó");
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});
after(async () => { await navegador?.close(); servidor?.kill(); });

async function abrir(idioma: "en" | "es", vista: BrowserContextOptions) {
  const contexto = await navegador!.newContext({ ...vista, locale: idioma });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const mandados: Record<string, unknown>[] = [];
  await contexto.route("**/api/names", (route) => route.fulfill({ json: NOMBRES }));
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return route.fulfill({ json: { member: { address: "rAdminDePruebaXXXXXXXXXXXXXXXXXXXX", role: "admin", muted_until: null } } });
    }
    if (camino === "rankings" && pedido.method() === "POST") {
      const cuerpo = pedido.postDataJSON();
      mandados.push(cuerpo);
      return route.fulfill({ status: 201, json: {
        ranking: { community: cuerpo.galaxy ?? "science", slug: cuerpo.slug, title: cuerpo.title, stage: "nomination" } } });
    }
    if (camino === "sanctions") return route.fulfill({ json: { clusters: [], sanctions: [], blacklist: [], funders_pending: 0, min_cluster: 3 } });
    if (["threads", "moderation/queue", "moderation/log", "team"].includes(camino)) return route.fulfill({ json: [] });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}/${idioma}/forum/moderation`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200);
  return { pagina, mandados, formulario: pagina.locator("form", { has: pagina.locator("#r-categoria") }) };
}

async function capturar(pagina: Page, nombre: string) {
  const r = await new AxeBuilder({ page: pagina }).include("form:has(#r-categoria)").withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), [], nombre);
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await pagina.locator("form:has(#r-categoria)").screenshot({ path: join(CAPTURAS, `crear-tema-${nombre}.png`) });
}

test("un tema en una categoría que ya existe: no se pregunta por la galaxia", async () => {
  const { pagina, mandados, formulario } = await abrir("es", ESCRITORIO);
  await pagina.locator("#r-categoria:not([disabled])").waitFor();
  // En el idioma de la página y por orden; la última opción es crear una.
  assert.deepEqual(await pagina.locator("#r-categoria option").allTextContents(),
    ["Elige una categoría", "Astronomía", "Química", "Una categoría nueva…"]);
  await pagina.locator("#r-titulo").fill("¿Cuál es la luna más rara?");
  await formulario.locator('button[type="submit"]').click();
  assert.equal(await formulario.getByRole("alert").textContent(), "Elige la categoría del tema.");
  assert.equal(mandados.length, 0);
  await pagina.locator("#r-categoria").selectOption("astronomy");
  assert.equal(await formulario.getByRole("alert").count(), 0, "al elegirla, el aviso se quita");
  assert.equal(await pagina.locator("#r-galaxia").count(), 0);
  await capturar(pagina, "categoria-que-existe");
  await formulario.locator('button[type="submit"]').click();
  await pagina.waitForURL("**/es/r/science/cual-es-la-luna-mas-rara**");
  assert.deepEqual(mandados, [{
    category: "astronomy", slug: "cual-es-la-luna-mas-rara", title: "¿Cuál es la luna más rara?", description: "", lang: "es" }]);
});

test("una categoría nueva pide su galaxia, que también puede ser nueva", async () => {
  const { pagina, mandados, formulario } = await abrir("en", CELULAR);
  await pagina.locator("#r-categoria:not([disabled])").waitFor();
  await pagina.locator("#r-categoria").selectOption({ label: "A new category…" });
  await pagina.locator("#r-categoria-nombre").fill("Dragons");
  await pagina.locator("#r-titulo").fill("Which dragon is the most feared?");
  await formulario.locator('button[type="submit"]').click();
  assert.equal(await formulario.getByRole("alert").textContent(), "Choose the galaxy of the new category.");
  await pagina.locator("#r-galaxia").selectOption({ label: "A new galaxy…" });
  assert.equal(await formulario.getByRole("alert").count(), 0);
  await pagina.locator("#r-galaxia-nombre").fill("Legendary creatures");
  await capturar(pagina, "categoria-y-galaxia-nuevas");
  await formulario.locator('button[type="submit"]').click();
  await pagina.waitForURL("**/en/r/legendary-creatures/which-dragon-is-the-most-feared**");
  assert.deepEqual(mandados, [{
    category: "dragons", category_name: "Dragons", galaxy: "legendary-creatures", galaxy_name: "Legendary creatures",
    slug: "which-dragon-is-the-most-feared", title: "Which dragon is the most feared?", description: "", lang: "en" }]);
});
