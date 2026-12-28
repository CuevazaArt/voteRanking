// El panel de IA de un tema en un navegador de verdad (docs/PANEL_DE_IA.md). El
// lector y sus favoritos contestan desde aquí, inventados: no se le pregunta
// nada a ningún modelo. Se revisa que nada se enseñe antes de votar, que la
// página no lo espere y que se lea bien, al ancho de un celular y de una computadora.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada momento.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3351;
const LECTOR = 3352;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CAPTURAS = process.env.CAPTURAS;
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};
const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

const NOMBRES: Record<string, string> = { merlin: "Merlin", gandalf: "Gandalf", morgana: "Morgana", circe: "Circe" };
const FILAS = Object.keys(NOMBRES).map((candidate, i) => ({
  candidate, name: NOMBRES[candidate], position: i + 1, rank: i + 1, tied: false, votes: 41 - i * 8, free_votes: 39 - i * 8, paid_votes: 2, fans: 40 - i * 8,
}));
const info = (topic: string, con: object) => ({
  galaxy: "wizards", galaxy_name: "Wizards", topic, title: "Which wizard is the most powerful?",
  description: "Books, legends, and myths.", status: "consolidated", main: null, dimension: null, dimension_name: null, dimensions: [],
  seasons: [{ number: 1, starts_at: hace(24 * 20), ends_at: hace(-24 * 60), snapshot_hash: null }],
  cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null, region: null, ...con,
});
// Tres temas: uno con panel, uno sin él y uno archivado, que ya no recibe votos.
const TEMAS: Record<string, object> = {
  "most-powerful": info("most-powerful", { ai_panel: 3 }),
  "sin-panel": info("sin-panel", {}),
  "archivado": info("archivado", { ai_panel: 3, status: "archived" }),
};
function responder(camino: string): unknown {
  const [, topics, topic, parte] = camino.split("/");
  if (topics !== "topics" || !TEMAS[topic]) return undefined;
  if (!parte) return FILAS;
  if (parte === "info") return TEMAS[topic];
  if (parte === "history") return { season: 1, changes: [] };
  return undefined;
}

const TODOS = Object.keys(NOMBRES);
// Cada modelo dice quién lo hizo ("Casa Grande"), y el panel quién los sirve a los tres.
const pick = (model: string, model_name: string, candidate: string | null, vuelta: number, state = "picked") => ({
  model, model_name, maker: model_name.replace("Modelo", "Casa"), asked_at: "2026-12-27T03:00:00Z", state, candidate,
  name: candidate && NOMBRES[candidate], shown: [...TODOS.slice(vuelta), ...TODOS.slice(0, vuelta)],
});
const PANEL = {
  topic: "most-powerful", season: 1, times: 1, newer: 0, served_by: "Servidor de Prueba",
  question: "Which wizard is the most powerful?",
  instructions: "Pick your one favorite from the numbered list.",
  candidates: TODOS.map((candidate) => ({ candidate, name: NOMBRES[candidate] })),
  picks: [pick("modelo-grande-1", "Modelo Grande", "merlin", 1), pick("modelo-medio-1", "Modelo Medio", "gandalf", 2), pick("modelo-chico-1", "Modelo Chico", "merlin", 3)],
};

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

type Visita = { panel?: object | null | "falla"; medicion?: boolean };

async function abrir(ruta: string, vista: BrowserContextOptions, { panel = PANEL, medicion = false }: Visita = {}) {
  const contexto = await navegador!.newContext({ ...vista, locale: "en" });
  await contexto.addInitScript((si) => localStorage.setItem("vr_medicion", si ? `si:${"a".repeat(32)}` : "no"), medicion);
  const contado: { name: string; detail: string }[] = [];
  const pedidos: string[] = [];
  const mundo = { panel };
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") return route.fulfill({ json: { member: null } });
    if (camino === "measure") {
      contado.push(...(route.request().postDataJSON() as { events: typeof contado }).events);
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.route("**/topics/*/ai-panel*", async (route) => {
    pedidos.push(new URL(route.request().url()).search);
    const headers = { "Access-Control-Allow-Origin": "*" };
    if (mundo.panel === "falla") return route.fulfill({ status: 503, headers, json: {} });
    return route.fulfill({ headers, json: { panel: mundo.panel } });
  });
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  return { pagina, contado, pedidos, errores, mundo };
}

const panel = (p: Page) => p.locator("section.panel-ia");

async function revisar(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).include("section.panel-ia").analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

async function captura(pagina: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await panel(pagina).scrollIntoViewIfNeeded();
  await pagina.waitForTimeout(350); // las imágenes de los candidatos llegan un instante después
  await panel(pagina).screenshot({ path: join(CAPTURAS, `panel-${nombre}.png`) });
}

/** Vota con la wallet de práctica, desde la lista del tema, y cierra la hoja. */
async function votarPor(pagina: Page, nombre: string) {
  await pagina.locator(".arena-list li").filter({ hasText: nombre }).getByRole("button", { name: /vote/i }).first().click();
  const hoja = pagina.locator("dialog.sheet[open]");
  await hoja.locator(".choices > button").click(); // la wallet de práctica
  await hoja.locator("ul.choices button").first().click(); // el voto gratis
  await hoja.locator(".sigue").waitFor({ timeout: 10_000 });
  await pagina.keyboard.press("Escape");
  await hoja.waitFor({ state: "detached" });
}

before(async () => {
  lector = createServer((req, res) => {
    const dato = responder(new URL(req.url ?? "/", "http://x").pathname);
    res.writeHead(dato === undefined ? 404 : 200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(dato ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => lector!.listen(LECTOR, "127.0.0.1", listo));
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en`, { redirect: "manual" })).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  sitio?.kill();
  lector?.close();
});

for (const [nombre, vista] of [["celular", CELULAR], ["computadora", ESCRITORIO]] as const) {
  test(`primero se vota y luego se abre, en ${nombre}`, async () => {
    const { pagina, contado, pedidos, errores } = await abrir("/en/topic/most-powerful", vista, { medicion: true });
    try {
      // Antes de votar no hay botón, ni favoritos escondidos en la página, ni se pidieron.
      await panel(pagina).getByText("Vote first, then see if they agree with you.").waitFor();
      assert.equal(await panel(pagina).getByRole("button").count(), 0);
      assert.deepEqual(pedidos, []);
      assert.doesNotMatch(await pagina.content(), /Modelo Grande/);
      await captura(pagina, `antes-de-votar-${nombre}`);
      await revisar(pagina, `antes de votar (${nombre})`);

      await votarPor(pagina, "Merlin");
      const boton = panel(pagina).getByRole("button", { name: "See their picks" });
      await boton.waitFor({ timeout: 10_000 }); // aparece solo, sin volver a cargar
      assert.deepEqual(pedidos, [], "votar tampoco los pide");
      await captura(pagina, `despues-de-votar-${nombre}`);
      await boton.click();
      const lista = panel(pagina).locator(".panel-ia-lista");
      await lista.waitFor();
      assert.deepEqual(pedidos, ["?lang=en"]);
      assert.ok(await lista.evaluate((e) => document.activeElement === e), "el foco pasa a lo que salió");
      const dice = await panel(pagina).innerText();
      for (const algo of ["Modelo Grande", "Modelo Medio", "Modelo Chico", "Casa Grande", "Casa Medio", "Casa Chico",
        "2 of 3 picked Merlin, like you.", "Fans today: Merlin",
        "Each model was asked just once.", "These aren't votes and never count."]) assert.ok(dice.includes(algo), `falta: ${algo}\n${dice}`);
      assert.equal(await lista.locator('li[data-igual="true"]').count(), 2);
      await captura(pagina, `favoritos-${nombre}`);
      await revisar(pagina, `los favoritos (${nombre})`);

      await panel(pagina).locator("summary").click();
      assert.match(await panel(pagina).innerText(), /about 3 of every 10 topics/);
      assert.match(await panel(pagina).innerText(), /The models are served by Servidor de Prueba\. Under each name is who made the model\./);
      assert.deepEqual((await panel(pagina).locator(".panel-ia-ordenes dd").first().locator("li").allInnerTexts()), ["Gandalf", "Morgana", "Circe", "Merlin"]);
      await captura(pagina, `como-preguntamos-${nombre}`);
      await revisar(pagina, `cómo les preguntamos (${nombre})`);

      // Se cuenta una vez, sin decir a quién votó ni qué salió.
      const enviado = pagina.waitForResponse("**/api/forum/measure");
      await pagina.evaluate(() => window.dispatchEvent(new Event("pagehide")));
      await enviado;
      assert.deepEqual(contado.filter((e) => e.name === "ai_panel_open").map((e) => e.detail), ["voted"]);
      assert.deepEqual(errores, []);
    } finally {
      await pagina.context().close();
    }
  });
}

test("si el lector falla lo dice y se puede volver a intentar", async () => {
  const { pagina, mundo } = await abrir("/en/topic/archivado", CELULAR, { panel: "falla" });
  try {
    // Un tema que ya no recibe votos se abre sin votar: no hay en qué influir.
    const boton = panel(pagina).getByRole("button", { name: "See their picks" });
    await boton.click();
    await panel(pagina).getByText("Their picks couldn't be loaded.").waitFor();
    await captura(pagina, "falla-celular");
    await revisar(pagina, "la falla");
    // Uno no quiso, otro no contestó, el equipo preguntó dos veces y entró un candidato después.
    // Y el lector es uno de antes, que no dice quién sirve los modelos ni quién hizo cada uno.
    const sinCasa = { ...PANEL.picks[0], maker: undefined };
    mundo.panel = { ...PANEL, served_by: undefined, times: 2, newer: 1, picks: [sinCasa, pick("modelo-medio-1", "Modelo Medio", null, 2, "declined"), pick("modelo-chico-1", "Modelo Chico", null, 3, "failed")] };
    await boton.click();
    await panel(pagina).locator(".panel-ia-lista").waitFor();
    await panel(pagina).locator("summary").click();
    const dice = await panel(pagina).innerText();
    assert.doesNotMatch(dice, /served by|Casa Grande/, "sin ese dato no se dice nada de quién los sirve");
    assert.ok(dice.includes("Casa Medio"));
    for (const algo of ["Chose not to answer", "No answer", "The team has asked 2 times this season.", "it could change if we ask again", "One candidate joined later"]) assert.ok(dice.includes(algo), `falta: ${algo}\n${dice}`);
    assert.doesNotMatch(dice, /like you/, "sin voto no hay con qué comparar");
    await captura(pagina, "sin-respuesta-celular");
    await revisar(pagina, "sin respuesta");
  } finally {
    await pagina.context().close();
  }
});

test("sin panel, o fuera de la temporada de hoy, el tema se ve como siempre", async () => {
  for (const ruta of ["/en/topic/sin-panel", "/en/topic/most-powerful?view=alltime"]) {
    const { pagina } = await abrir(ruta, ESCRITORIO);
    try {
      assert.equal(await panel(pagina).count(), 0, ruta);
    } finally {
      await pagina.context().close();
    }
  }
});

test("cabe en el celular en los otros cinco idiomas", async () => {
  for (const lang of ["es", "ja", "ko", "pt", "de"]) {
    const { pagina } = await abrir(`/${lang}/topic/archivado`, CELULAR);
    try {
      await panel(pagina).getByRole("button").click();
      await panel(pagina).locator(".panel-ia-lista").waitFor();
      await captura(pagina, `favoritos-${lang}-celular`);
      await revisar(pagina, lang);
    } finally {
      await pagina.context().close();
    }
  }
});
