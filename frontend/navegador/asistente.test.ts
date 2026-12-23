// El asistente de propuestas en un navegador de verdad (docs/ASISTENTE.md). El
// puente /api/forum contesta desde aquí: ni lector, ni base, ni IA. Se revisa
// lo que ve el fan con cada luz, que nada estorbe si el asistente falla, y la
// vista del equipo.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada pantalla.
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
const PUERTO = 3221;
const LECTOR = 3222;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = "/en/r/wizards/most-powerful";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CAPTURAS = process.env.CAPTURAS;
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const dias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

const fila = (candidate: string, position: number, votes: number) => ({
  candidate, name: candidate[0].toUpperCase() + candidate.slice(1), position, rank: position, tied: false, votes,
  free_votes: votes - 2, paid_votes: 2, fans: votes - 1,
});
const INFO = {
  community: "wizards", community_name: "Wizards", ranking: "most-powerful", title: "Which wizard is the most powerful?",
  description: "Books, legends, and myths.", status: "consolidated", general: null, dimension: null, dimension_name: null, dimensions: [],
  seasons: [{ number: 1, starts_at: dias(-20), ends_at: dias(60), snapshot_hash: null }],
  cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null, region: null, group: null, siblings: [],
};
function responder(camino: string): unknown {
  if (camino === "/rankings/wizards/most-powerful") return [fila("merlin", 1, 41), fila("morgana", 2, 33)];
  if (camino === "/rankings/wizards/most-powerful/info") return INFO;
  if (camino === "/rankings/wizards/most-powerful/history") return { season: 1, changes: [] };
  return undefined;
}
const CICLO = {
  ranking: { community: "wizards", slug: "most-powerful", title: INFO.title, stage: "consolidated" },
  rounds: [], nominations: [], next_new_member_round_at: null, rules: { nomination_days: 14, curation_days: 7, provisional: true },
  current_round: {
    number: 1, kind: "new_members", phase: "nomination", opens_at: dias(-3), nominations_close_at: dias(11), closes_at: dias(18),
    list_closed_at: null, list_hash: null, list_text: null, list_tx_hash: null, list_verified: false, list_memo: null,
  },
};

// El revisor de mentira: la luz sale del título.
type Luz = { light: string; reason: string; suggestion: { title: string; text: string } | null };
const CORREGIDA = { title: "Which programming language is the most fun?", text: "Names only, no logos." };
const LUCES: Record<string, Luz> = {
  "Which fruit is the best?": { light: "green", reason: "idea", suggestion: null },
  "Best programming logo?": { light: "yellow", reason: "brand_name", suggestion: CORREGIDA },
  "Which old queen was the boldest?": { light: "yellow", reason: "historical_person", suggestion: null },
  "Which coin is the best?": { light: "red", reason: "investment", suggestion: null },
  "Merlin's teacher": { light: "green", reason: "public_domain", suggestion: null },
};
const propuesta = (id: number, con: object) => ({
  id, kind: "ranking", lang: "en", author: YO, title: "Which coin is the best?", text: "Everyone talks about them.", original: null,
  light: "red", reason: "investment", note: "People could read the result as advice.", mark: null, ranking: null, thread_id: null,
  at: dias(-1), ...con,
});

type Opciones = { encendido?: boolean; rol?: "fan" | "admin"; falla?: boolean };

async function abrir(ruta: string, vista: BrowserContextOptions, { encendido = true, rol = "fan", falla = false }: Opciones = {}) {
  const contexto = await navegador!.newContext({ ...vista, locale: "en" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const revisados: unknown[] = [];
  const publicados: { title?: string; name?: string }[] = [];
  const decididos: unknown[] = [];
  const pedidas: object[] = [];
  let ultima: (Luz & { id: number; title: string }) | null = null;
  let espera = [propuesta(3, {})];
  let notas = [propuesta(2, {
    title: CORREGIDA.title, text: CORREGIDA.text, original: { title: "Best programming logo?", text: "The logos." }, light: "yellow",
    reason: "sensitive_topic", note: "Took the version without logos.", mark: "sensitive", thread_id: 21,
  })];
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    const manda = pedido.method() === "POST";
    if (camino === "me") {
      return route.fulfill({ json: { member: { address: YO, role: rol, muted_until: null }, assistant: encendido } });
    }
    if (camino === "proposals/check") {
      const cuerpo = pedido.postDataJSON() as { title: string };
      revisados.push(cuerpo);
      if (falla) return route.fulfill({ status: 502, json: { error: "assistant_busy", detail: "" } });
      ultima = { id: 11, title: cuerpo.title, ...LUCES[cuerpo.title] };
      return route.fulfill({ json: { ...ultima, review: null } });
    }
    if (camino === "proposals/11/person") {
      pedidas.push({ id: 11, kind: "ranking", title: ultima!.title, review: "waiting", reason: null, thread_id: null, asked_at: dias(0) });
      return route.fulfill({ json: { ...ultima, review: "waiting" } });
    }
    if (camino === "proposals") return route.fulfill({ json: pedidas });
    if (camino === "threads" && manda) {
      publicados.push(pedido.postDataJSON());
      return route.fulfill({ status: 201, json: { id: 31, posts: [{ id: 90 }] } });
    }
    if (camino === "rankings/wizards/most-powerful/nominations") {
      publicados.push(pedido.postDataJSON());
      return route.fulfill({ status: 201, json: { thread_id: 32 } });
    }
    if (camino === "rankings/wizards/most-powerful/cycle") return route.fulfill({ json: CICLO });
    if (camino === "moderation/proposals") {
      return route.fulfill({ json: { enabled: encendido, model: "prueba", month_used: 12, month_limit: 3000, waiting: espera, notes: notas } });
    }
    if (camino.startsWith("moderation/proposals/")) {
      decididos.push(pedido.postDataJSON());
      if (camino.endsWith("/3")) espera = [];
      else notas = [];
      return route.fulfill({ json: { id: 3, review: "approved", thread_id: 40 } });
    }
    if (camino === "moderation/signals") return route.fulfill({ json: { enabled: false, keep_days: 30, targets_total: 0, people_last_day: 0, targets: [] } });
    if (camino === "sanctions") return route.fulfill({ json: { clusters: [], sanctions: [], blacklist: [], funders_pending: 0, min_cluster: 3 } });
    if (["threads", "moderation/queue", "moderation/log", "team"].includes(camino)) return route.fulfill({ json: [] });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  return { pagina, revisados, publicados, decididos };
}

/** Abre el formulario de la Jury Room y propone un ranking nuevo. */
async function proponer(pagina: Page, titulo: string) {
  if (!(await pagina.locator("#hilo-titulo").isVisible())) {
    await pagina.locator('[aria-controls="abrir-hilo"]').click();
    await pagina.locator('#abrir-hilo input[type="radio"]').nth(1).check();
  }
  await pagina.locator("#hilo-titulo").fill(titulo);
  await pagina.locator("#hilo-mensaje").fill("People would love to argue about it.");
  await pagina.locator('#abrir-hilo button[type="submit"]').click();
}
const boton = (pagina: Page, nombre: string) => pagina.locator(".asistente").getByRole("button", { name: nombre, exact: true });

async function revisar(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

async function captura(pagina: Page, nombre: string, donde = "#abrir-hilo") {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await pagina.locator(donde).first().screenshot({ path: join(CAPTURAS, `asistente-${nombre}.png`) });
}

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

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
  test(`verde, amarillo y rojo, en ${nombre}`, async () => {
    const { pagina, publicados } = await abrir("/en/forum", vista);
    try {
      // Verde: entra sin más pasos.
      await proponer(pagina, "Which fruit is the best?");
      const listo = pagina.locator(".asistente-green");
      await listo.waitFor();
      assert.match(await listo.innerText(), /your proposal is in/);
      assert.equal(await listo.locator("a").getAttribute("href"), "/en/forum/thread/31");
      assert.equal(publicados.length, 1);
      await captura(pagina, `verde-${nombre}`);
      await revisar(pagina, `verde (${nombre})`);

      // Amarillo con versión: nada se publica hasta que el fan elige.
      await proponer(pagina, "Best programming logo?");
      const amarillo = pagina.locator(".asistente-yellow");
      await amarillo.waitFor();
      assert.equal(publicados.length, 1);
      assert.match(await amarillo.innerText(), /Yellow light[\s\S]*This version works[\s\S]*most fun\?/);
      assert.ok(await amarillo.locator("h3").evaluate((h) => h === document.activeElement), "el foco llega a la respuesta");
      await captura(pagina, `amarillo-${nombre}`);
      await revisar(pagina, `amarillo (${nombre})`);
      await boton(pagina, "Use this version").click();
      await listo.waitFor();
      assert.equal(publicados[1].title, CORREGIDA.title);

      // Rojo: no hay forma de publicarlo, y sí de pedir que lo vea alguien.
      await proponer(pagina, "Which coin is the best?");
      const rojo = pagina.locator(".asistente-red");
      await rojo.waitFor();
      assert.deepEqual(await rojo.getByRole("button").allInnerTexts(), ["Ask a person to look at it", "Change my text"]);
      await captura(pagina, `rojo-${nombre}`);
      await revisar(pagina, `rojo (${nombre})`);
      await boton(pagina, "Ask a person to look at it").click();
      await pagina.locator(".asistente-peticiones li").waitFor();
      assert.match(await rojo.innerText(), /A person on the team will read it/);
      assert.match(await pagina.locator(".asistente-peticiones").innerText(), /Waiting for an answer Which coin is the best\?/);
      assert.equal(publicados.length, 2);
      await captura(pagina, `persona-${nombre}`);
      await revisar(pagina, `la petición (${nombre})`);
    } finally {
      await pagina.context().close();
    }
  });

  test(`la vista del equipo, en ${nombre}`, async () => {
    const { pagina, decididos } = await abrir("/en/forum/moderation", vista, { rol: "admin" });
    try {
      const caja = pagina.locator('section[aria-labelledby="propuestas-titulo"]');
      await caja.locator(".queue-item").first().waitFor();
      assert.match(await caja.innerText(), /Reviews this month: 12 of 3,000\./);
      assert.match(await caja.innerText(), /Suggested label: Sensitive/);
      await captura(pagina, `equipo-${nombre}`, 'section[aria-labelledby="propuestas-titulo"]');
      await revisar(pagina, `la vista del equipo (${nombre})`);
      // Sin motivo no se decide: la persona que la escribió lo va a leer.
      await caja.getByRole("button", { name: /^Let it in/ }).click();
      await caja.locator('[role="alert"]').waitFor();
      assert.equal(decididos.length, 0);
      await caja.locator("#propuesta-motivo-3").fill("Fine as an idea.");
      await caja.getByRole("button", { name: /^Let it in/ }).click();
      await pagina.waitForFunction(() => !document.querySelector("#propuesta-motivo-3"));
      await caja.getByRole("button", { name: /^Mark as seen/ }).click();
      await pagina.waitForFunction(() => !document.querySelector('section[aria-labelledby="propuestas-titulo"] .queue-item'));
      assert.deepEqual(decididos, [{ decision: "approve", reason: "Fine as an idea." }, { decision: "seen", reason: "" }]);
    } finally {
      await pagina.context().close();
    }
  });
}

test("cambiar el texto cierra la respuesta y vuelve al campo", async () => {
  const { pagina, publicados } = await abrir("/en/forum", CELULAR);
  try {
    await proponer(pagina, "Which old queen was the boldest?");
    const amarillo = pagina.locator(".asistente-yellow");
    await amarillo.waitFor();
    assert.match(await amarillo.innerText(), /The team will look at this one/);
    await boton(pagina, "Change my text").click();
    assert.equal(await amarillo.count(), 0);
    assert.ok(await pagina.locator("#hilo-titulo").evaluate((c) => c === document.activeElement));
    // Sin tocar el botón pasa igual: lo revisado ya no es lo escrito.
    await proponer(pagina, "Which old queen was the boldest?");
    await amarillo.waitFor();
    await pagina.locator("#hilo-mensaje").fill("Another reason.");
    assert.equal(await amarillo.count(), 0);
    await proponer(pagina, "Which old queen was the boldest?");
    await boton(pagina, "Post it").click();
    await pagina.locator(".asistente-green").waitFor();
    assert.equal(publicados.length, 1);
  } finally {
    await pagina.context().close();
  }
});

test("un candidato se revisa con su ranking y no saca de la página", async () => {
  const { pagina, revisados, publicados } = await abrir(RANKING, CELULAR);
  try {
    await pagina.locator("#postular-nombre").fill("Merlin's teacher");
    await pagina.locator("#postular-por-que").fill("Someone had to teach him everything.");
    await pagina.locator('#ciclo form button[type="submit"]').click();
    await pagina.locator("#ciclo .asistente-green").waitFor();
    assert.equal(new URL(pagina.url()).pathname, RANKING);
    assert.deepEqual(revisados, [{
      kind: "candidate", title: "Merlin's teacher", text: "Someone had to teach him everything.", community: "wizards", ranking: "most-powerful", lang: "en",
    }]);
    assert.equal(publicados[0].name, "Merlin's teacher");
    await captura(pagina, "candidato-celular", "#ciclo");
    await revisar(pagina, "el candidato");
  } finally {
    await pagina.context().close();
  }
});

test("si el asistente no contesta, la propuesta se publica como siempre", async () => {
  const { pagina, publicados } = await abrir("/en/forum", ESCRITORIO, { falla: true });
  try {
    await proponer(pagina, "Which coin is the best?");
    const listo = pagina.locator(".asistente-green");
    await listo.waitFor();
    assert.match(await listo.innerText(), /isn't available right now\. Your proposal was posted/);
    assert.equal(publicados.length, 1);
  } finally {
    await pagina.context().close();
  }
});

test("apagado en el servidor, todo queda como antes", async () => {
  const { pagina, revisados, publicados } = await abrir("/en/forum", ESCRITORIO, { encendido: false });
  try {
    await proponer(pagina, "Which coin is the best?");
    await pagina.locator('#abrir-hilo a[href="/en/forum/thread/31"]').waitFor();
    assert.equal(revisados.length, 0);
    assert.equal(publicados.length, 1);
    assert.equal(await pagina.locator(".asistente, .asistente-peticiones").count(), 0);
    assert.ok(!(await pagina.locator("#abrir-hilo").innerText()).includes("An AI reads"));
  } finally {
    await pagina.context().close();
  }
});
