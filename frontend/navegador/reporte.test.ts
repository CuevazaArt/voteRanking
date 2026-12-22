// El reporte de un toque en un navegador de verdad (docs/REPORTE_RAPIDO.md). El
// puente /api/forum contesta desde aquí, sin lector ni base: se revisa el botón
// en un ranking, en sus comentarios y en un hilo, y la vista del equipo.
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
const PUERTO = 3196;
const LECTOR = 3197;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = "/en/r/wizards/most-powerful";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CAPTURAS = process.env.CAPTURAS;
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const OTRA = "rOtraWalletXXXXXXXXXXXXXXXXXXXXXXX";
const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

// Un lector de mentira con un solo ranking: sin él la página sería de ejemplo, y
// lo de ejemplo no se reporta.
const fila = (candidate: string, position: number, votes: number) => ({
  candidate, name: candidate[0].toUpperCase() + candidate.slice(1), position, rank: position, tied: false, votes,
  free_votes: votes - 2, paid_votes: 2, fans: votes - 1,
});
const FILAS = [fila("merlin", 1, 41), fila("morgana", 2, 33), fila("circe", 3, 12)];
const INFO = {
  community: "wizards", community_name: "Wizards", ranking: "most-powerful", title: "Which wizard is the most powerful?",
  description: "Books, legends, and myths.", status: "consolidated", general: null, dimension: null, dimension_name: null, dimensions: [],
  seasons: [{ number: 1, starts_at: hace(24 * 20), ends_at: hace(-24 * 60), snapshot_hash: null }],
  cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null, region: null, group: null, siblings: [],
};
function responder(camino: string): unknown {
  if (camino === "/rankings/wizards/most-powerful") return FILAS;
  if (camino === "/rankings/wizards/most-powerful/info") return INFO;
  if (camino === "/rankings/wizards/most-powerful/history") return { season: 1, changes: [] };
  return undefined;
}

const comentario = (id: number, body: string, author: string) => ({
  id, author, author_role: "fan", lang: "en", created_at: hace(id), edited_at: null, reply_to: null, branch: null,
  hidden: false, deleted: false, body, mine: author === YO, author_sanctioned: false, folded: false, pending: false, removed: false,
  backs: null, reactions: {}, reacted: [], support: 0,
});
const COMENTARIOS = {
  ranking: { community: "wizards", slug: "most-powerful", title: INFO.title }, thread_id: 5, hidden: false, locked: false, open: true,
  count: 2, comments: [comentario(2, "Merlin taught everyone else.", OTRA), comentario(1, "Circe, and it isn't close.", YO)],
  more: false, replies: true, max_length: 1000, candidates: [],
};
const HILO = {
  id: 7, kind: "discussion", lang: "en", title: "Merlin or Morgana?", author: OTRA, author_role: "fan", created_at: hace(9), last_post_at: hace(1),
  post_count: 2, hidden: false, locked: false, ranking: null, nomination: null, candidates: [],
  posts: [comentario(1, "Who wins a duel?", OTRA), {
    ...comentario(2, "Morgana, by cunning.", OTRA),
    image: { id: 33, status: "published", url: "/icon.svg", width: 64, height: 64, alt: "Morgana with a raven" },
  }],
};
const cartera = (n: number) => `rReporta${"ABCDEFG"[n]}XXXXXXXXXXXXXXXXXXXXXXXXX`;
const SENALES = {
  enabled: true, keep_days: 30, targets_total: 2, people_last_day: 9,
  targets: [
    { kind: "post", id: 2, title: "Comments: Which wizard is the most powerful?", thread_id: 5, excerpt: "Buy cheap potions at my shop", hidden: false,
      author: OTRA, people: 8, signed_out: 3, last_day: 8, last_hour: 6, first_at: hace(5), last_at: hace(0.2),
      langs: { en: 6, es: 2 }, pages: ["/en/r/wizards/most-powerful"],
      wallets: [0, 1, 2, 3, 4].map((n) => ({ address: cartera(n), since: hace(300), sanctioned: n === 4 })), wallets_total: 5,
      origins: [{ funder: "rFondeaTodasXXXXXXXXXXXXXXXXXXXXXX", wallets: 4 }], origins_unread: 1, with_author_origin: 0,
      formal_reports: 1, same_author: 0 },
    { kind: "candidate", id: 31, title: "Circe", community: "wizards", ranking: "most-powerful", ranking_title: INFO.title, candidate: "circe",
      people: 1, signed_out: 1, last_day: 1, last_hour: 0, first_at: hace(7), last_at: hace(7), langs: { ja: 1 },
      pages: ["/ja/r/wizards/most-powerful"], wallets: [], wallets_total: 0, origins: [], origins_unread: 0, with_author_origin: 0,
      formal_reports: 0, same_author: 0 },
  ],
};

type Opciones = { encendido?: boolean; rol?: "fan" | "admin" | null; falla?: boolean };

async function abrir(ruta: string, vista: BrowserContextOptions, { encendido = true, rol = null, falla = false }: Opciones = {}) {
  const contexto = await navegador!.newContext({ ...vista, locale: "en" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const mandados: unknown[] = [];
  let senales = SENALES;
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return route.fulfill({ json: { member: rol && { address: YO, role: rol, muted_until: null }, quick_report: encendido } });
    }
    if (camino === "quick-reports") {
      if (falla) return route.fulfill({ status: 429, json: { error: "rate_limited", detail: "" } });
      mandados.push(pedido.postDataJSON());
      return route.fulfill({ json: { sent: true } });
    }
    if (camino === "rankings/wizards/most-powerful/comments") return route.fulfill({ json: COMENTARIOS });
    if (camino === "threads/7") return route.fulfill({ json: HILO });
    if (camino === "moderation/signals") return route.fulfill({ json: senales });
    if (camino === "moderation/signals/review") {
      const { kind, id } = pedido.postDataJSON() as { kind: string; id: number };
      senales = { ...senales, targets_total: 1, targets: senales.targets.filter((s) => s.kind !== kind || s.id !== id) };
      return route.fulfill({ json: { reviewed: 8 } });
    }
    if (camino === "sanctions") {
      return route.fulfill({ json: { clusters: [], sanctions: [], blacklist: [], funders_pending: 1, min_cluster: 3 } });
    }
    if (["moderation/queue", "moderation/log", "team"].includes(camino)) return route.fulfill({ json: [] });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  return { pagina, mandados };
}

async function revisar(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

async function captura(pagina: Page, nombre: string, donde: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await pagina.locator(donde).first().screenshot({ path: join(CAPTURAS, `reporte-${nombre}.png`) });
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
  test(`un toque en un candidato manda el reporte y dice Sent, en ${nombre}`, async () => {
    const { pagina, mandados } = await abrir(RANKING, vista);
    try {
      const banderas = pagina.locator(".arena-list .report-flag");
      await banderas.first().waitFor();
      assert.equal(await banderas.count(), 3);
      const merlin = banderas.first();
      assert.equal((await merlin.innerText()).trim().split("\n")[0].startsWith("Report"), true);
      await merlin.click();
      await pagina.locator('.arena-list .report-flag[data-enviado="true"]').waitFor();
      assert.match(await merlin.innerText(), /^Sent/);
      // Otro toque no manda otro. Con force: el botón ya se declara apagado y
      // Playwright esperaría a que se encendiera.
      await merlin.click({ force: true });
      assert.deepEqual(mandados, [{ kind: "candidate", community: "wizards", ranking: "most-powerful", candidate: "merlin", page: RANKING, lang: "en" }]);
      assert.equal(await pagina.locator("dialog[open]").count(), 0);
      // El foco se queda donde estaba, y el aviso formal está a un paso.
      assert.ok(await merlin.evaluate((b) => b === document.activeElement));
      assert.match(await pagina.locator(".arena .report-note").innerText(), /Need an answer\? Write to us\./);
      assert.equal(await pagina.locator(".arena .report-note a").getAttribute("href"), "/en/contact");
      await captura(pagina, `candidatos-${nombre}`, ".arena");
      await revisar(pagina, `el ranking (${nombre})`);
    } finally {
      await pagina.context().close();
    }
  });

  test(`la vista del equipo dice quiénes y con quién, en ${nombre}`, async () => {
    const { pagina } = await abrir("/en/forum/moderation", vista, { rol: "admin" });
    try {
      const vistaDeSenales = pagina.locator('section[aria-labelledby="senales-titulo"]');
      await vistaDeSenales.locator(".signal").first().waitFor();
      assert.equal(await vistaDeSenales.locator(".signal").count(), 2);
      assert.match(await vistaDeSenales.innerText(), /9 people in the last 24 hours\. 2 things to look at\./);
      const primera = vistaDeSenales.locator(".signal").first();
      assert.match(await primera.innerText(), /4 wallets reporting this were funded by/);
      assert.equal(await primera.locator("a").first().getAttribute("href"), "/en/forum/thread/5#m2");
      await primera.locator("summary").click();
      await captura(pagina, `equipo-${nombre}`, 'section[aria-labelledby="senales-titulo"]');
      await revisar(pagina, `la moderación (${nombre})`);
      await primera.getByRole("button", { name: /Mark as seen/ }).click();
      await pagina.waitForFunction(() => document.querySelectorAll(".signal").length === 1);
    } finally {
      await pagina.context().close();
    }
  });
}

test("si no se pudo mandar, no dice Sent", async () => {
  const { pagina } = await abrir(RANKING, ESCRITORIO, { falla: true });
  try {
    const bandera = pagina.locator(".ranking-head .report-flag");
    await bandera.click();
    await pagina.waitForFunction(() => !document.querySelector(".ranking-head .report-flag[aria-disabled]"));
    assert.match(await bandera.innerText(), /^Report/);
    assert.equal(await pagina.locator('[data-enviado="true"]').count(), 0);
  } finally {
    await pagina.context().close();
  }
});

test("en comentarios y en un hilo se reporta lo ajeno, no lo propio", async () => {
  const { pagina, mandados } = await abrir(RANKING, CELULAR, { rol: "fan" });
  try {
    const ajeno = pagina.locator("#comment-2 .report-flag");
    await ajeno.waitFor();
    assert.equal(await pagina.locator("#comment-1 .report-flag").count(), 0);
    // El reporte con motivo, el que cuenta para ocultar, sigue aparte y con otro nombre.
    assert.equal(await pagina.locator("#comment-2").getByRole("button", { name: "Report with a reason" }).count(), 1);
    await ajeno.click();
    await pagina.locator('#comment-2 .report-flag[data-enviado="true"]').waitFor();
    await captura(pagina, "comentarios-celular", ".comments");
    await pagina.goto(`${SITIO}/en/forum/thread/7`, { waitUntil: "networkidle" });
    await pagina.locator("#m1 .report-flag").click();
    // El fan art de un mensaje lleva su propia bandera.
    await pagina.locator("#m2 .fan-art .report-flag").click();
    await pagina.locator("#m2 .post-actions .report-flag").click();
    await pagina.waitForFunction(() => document.querySelectorAll('#m2 .report-flag[data-enviado="true"]').length === 2);
    assert.deepEqual(mandados, [
      { kind: "post", id: 2, page: RANKING, lang: "en" },
      { kind: "thread", id: 7, page: "/en/forum/thread/7", lang: "en" },
      { kind: "image", id: 33, page: "/en/forum/thread/7", lang: "en" },
      { kind: "post", id: 2, page: "/en/forum/thread/7", lang: "en" },
    ]);
    await revisar(pagina, "el hilo");
  } finally {
    await pagina.context().close();
  }
});

test("apagado en el servidor, el botón no existe", async () => {
  const { pagina } = await abrir(RANKING, ESCRITORIO, { encendido: false });
  try {
    await pagina.locator("#comment-2").waitFor();
    assert.equal(await pagina.locator(".report-flag, .report-note").count(), 0);
  } finally {
    await pagina.context().close();
  }
});
