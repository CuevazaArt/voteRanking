// Una conversación del foro en un navegador de verdad (docs/FORO_Y_CICLO.md,
// sección 8). Las pruebas de accesibilidad.test.ts abren el foro sin servidor,
// y ahí no hay hilos que leer. Aquí el puente /api/forum contesta con hilos de
// ejemplo, sin lector ni base, y se revisa lo que solo existe ya pintado: las
// tarjetas, las ramas que se pliegan, saltar a lo nuevo y contestar a un mensaje.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3190;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const OTRA = "rOtraWalletXXXXXXXXXXXXXXXXXXXXXXX";
const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

const mensaje = (id: number, body: string, reply_to: number | null = null, branch: number | null = null) => ({
  id, author: id % 2 ? OTRA : YO, author_role: "fan", lang: "en", created_at: hace(40 - id), edited_at: null, reply_to, branch,
  hidden: false, deleted: false, body, mine: id % 2 === 0, author_sanctioned: false, folded: false, pending: false, removed: false,
  backs: id === 9 ? "neptune" : id === 2 ? "jupiter" : null,
  reactions: id === 3 ? { applause: 2, fun: 1 } : {}, reacted: [] as string[], support: id === 3 ? 3 : 0,
});

const HILO = {
  id: 7, kind: "discussion", lang: "en", title: "Saturn or Jupiter?", author: OTRA, author_role: "fan",
  created_at: hace(39), last_post_at: hace(1), post_count: 10, hidden: false, locked: false,
  ranking: { community: "science", community_name: "Science", slug: "most-fascinating-planet", title: "What is the most fascinating planet?" },
  nomination: null,
  candidates: [{ candidate: "jupiter", name: "Jupiter" }, { candidate: "neptune", name: "Neptune" }, { candidate: "saturn", name: "Saturn" }],
};

function mensajes() {
  return [
    mensaje(1, "Which one would you miss more?"),
    mensaje(2, "Jupiter, easily."),
    ...[3, 4, 5, 6, 7, 8].map((n) => mensaje(n, `Reply number ${n}`, n === 4 ? 3 : 2, 2)),
    mensaje(9, "Neither. Neptune."),
    mensaje(10, "It rains diamonds there.", 9, 9),
  ];
}

const LISTA = [
  { ...HILO, excerpt: "Which one would you miss more?", people: 2, posts_today: 3, support: 3, face: "saturn" },
  { ...HILO, id: 8, kind: "ranking_proposal", title: "Which board game ruins the most friendships?", ranking: null, post_count: 1,
    excerpt: "People would vote for the game that ends with somebody leaving the table.", people: 1, posts_today: 0, face: null },
  { ...HILO, id: 9, title: "Mango season should count double", post_count: 4, people: 4, posts_today: 0, face: "mango",
    ranking: { community: "flavors", community_name: "Flavors", slug: "best-fruit", title: "What is the best fruit?" }, excerpt: "Hear me out." },
];

/** Abre una página del foro con el puente contestando desde aquí. */
async function abrir(ruta: string, opciones: BrowserContextOptions) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  const posts = mensajes();
  const mandados: unknown[] = [];
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    if (camino === "me") return route.fulfill({ json: { member: { address: YO, role: "fan", muted_until: null } } });
    if (camino === "threads") return route.fulfill({ json: LISTA });
    if (camino === "threads/7/posts" && pedido.method() === "POST") {
      const cuerpo = pedido.postDataJSON() as { body: string; reply_to?: number; backs?: string };
      mandados.push(cuerpo);
      const padre = posts.find((p) => p.id === cuerpo.reply_to);
      posts.push({ ...mensaje(12, cuerpo.body, cuerpo.reply_to ?? null, padre ? padre.branch ?? padre.id : null), backs: cuerpo.backs ?? null });
      return route.fulfill({ status: 201, json: { id: 12 } });
    }
    if (camino === "posts/3/reactions") {
      const { kind, on } = pedido.postDataJSON() as { kind: string; on: boolean };
      mandados.push({ kind, on });
      return route.fulfill({ json: on
        ? { id: 3, reactions: { applause: 2, fun: 1, convinced: 1 }, reacted: [kind], support: 4 }
        : { id: 3, reactions: { applause: 2, fun: 1 }, reacted: [], support: 3 } });
    }
    if (camino === "threads/7") return route.fulfill({ json: { ...HILO, post_count: posts.length, posts } });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  // Ya había leído hasta el mensaje 6: de otra persona son nuevos el 7 y el 9.
  await contexto.addInitScript(() => {
    if (!localStorage.getItem("vr-foro-visto")) {
      localStorage.setItem("vr-foro-visto", JSON.stringify({ 7: { hasta: 6, cuenta: 6, at: 1 } }));
    }
  });
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200);
  return { pagina, mandados };
}

async function cumple(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  const fallas = r.violations.map((v) =>
    `- [${v.impact}] ${v.id}: ${v.help}\n    ${v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} (${n.failureSummary?.split("\n").slice(1).join(" ").trim()})`).join("\n    ")}`);
  assert.equal(fallas.length, 0, `axe encontró problemas en ${donde}:\n${fallas.join("\n")}`);
}

/** Nada se sale de lado: en un celular eso obliga a mover la página para leer. */
async function cabe(pagina: Page, donde: string) {
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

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

after(async () => {
  await navegador?.close();
  servidor?.kill();
});

for (const [nombre, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`la portada del foro con hilos, en ${nombre}`, async () => {
    const { pagina } = await abrir("/en/forum", opciones);
    try {
      await pagina.locator(".thread-card").first().waitFor();
      assert.equal(await pagina.locator(".thread-card").count(), 3);
      await cumple(pagina, `el foro (${nombre})`);
      await cabe(pagina, `el foro (${nombre})`);
    } finally {
      await pagina.context().close();
    }
  });

  test(`un hilo con ramas, en ${nombre}`, async () => {
    const { pagina } = await abrir("/en/forum/thread/7", opciones);
    try {
      await pagina.locator(".branch-group").first().waitFor();
      assert.equal(await pagina.locator(".branch-group").count(), 2);
      await pagina.locator("#m9 .reply-button").click();
      await pagina.locator(".reply-form textarea").waitFor();
      await pagina.locator("#m3 .reactions .link-button").click();
      assert.equal(await pagina.locator("#m3 .reaction-menu .reaction").count(), 4);
      await cumple(pagina, `el hilo (${nombre})`);
      await cabe(pagina, `el hilo (${nombre})`);
    } finally {
      await pagina.context().close();
    }
  });
}

test("una rama se pliega, enseña el resto y salta a lo nuevo", async () => {
  const { pagina } = await abrir("/en/forum/thread/7", ESCRITORIO);
  try {
    const rama = pagina.locator(".branch-group").first();
    await rama.waitFor();
    // Seis respuestas: se ven tres y un botón trae las demás.
    assert.equal(await rama.locator(".branch-replies > li").count(), 3);
    await rama.locator(".branch-more").click();
    assert.equal(await rama.locator(".branch-replies > li").count(), 6);

    const plegar = rama.locator(".branch-fold");
    await plegar.click();
    assert.equal(await plegar.getAttribute("aria-expanded"), "false");
    assert.equal(await rama.locator(".branch-replies").isVisible(), false);

    // Los nuevos son el 7, dentro de la rama plegada, y el 9. El botón abre lo
    // que haga falta, los recorre y da la vuelta.
    assert.equal(await pagina.locator(".post.is-new").count(), 2);
    const saltar = pagina.locator(".thread-jump");
    for (const esperado of ["m7", "m9", "m7"]) {
      await saltar.click();
      await pagina.waitForFunction((id) => document.activeElement?.id === id, esperado, { timeout: 3000 });
    }
  } finally {
    await pagina.context().close();
  }
});

test("contestar a un mensaje lo pone en su rama y lleva a él", async () => {
  const { pagina, mandados } = await abrir("/en/forum/thread/7", CELULAR);
  try {
    await pagina.locator("#m4 .reply-button").click();
    const campo = pagina.locator(".reply-form textarea");
    assert.ok(await campo.evaluate((c) => c === document.activeElement), "el campo no recibió el foco");
    await campo.fill("Saturn has the rings.");
    // El favorito empieza vacío: solo va si la persona lo elige.
    assert.equal(await pagina.locator(".reply-form select").inputValue(), "");
    await pagina.locator(".reply-form select").selectOption("saturn");
    await pagina.locator('.reply-form button[type="submit"]').click();
    await pagina.waitForFunction(() => document.activeElement?.id === "m12", undefined, { timeout: 5000 });
    assert.deepEqual(mandados, [{ body: "Saturn has the rings.", lang: "en", reply_to: 4, backs: "saturn" }]);
    // En la rama del 2, aunque se le contestó al 4, y dice a quién contesta.
    assert.equal(await pagina.locator(".branch-group").first().locator("#m12").count(), 1);
    assert.equal(await pagina.locator("#m12 .reply-to").count(), 1);
    assert.match(await pagina.locator("#m12 .backs").innerText(), /Defends\s+Saturn/);
    assert.equal(await pagina.locator(".reply-form").count(), 0);
  } finally {
    await pagina.context().close();
  }
});

test("una reacción se pone, se cuenta y se quita; lo propio no se reacciona", async () => {
  const { pagina, mandados } = await abrir("/en/forum/thread/7", ESCRITORIO);
  try {
    const de = pagina.locator("#m3 .reactions");
    await de.waitFor();
    assert.equal(await pagina.locator("#m2 .reactions").count(), 0);
    await de.locator(".link-button").click();
    await de.locator(".reaction-menu .reaction").filter({ hasText: "You convinced me" }).click();
    const mia = de.locator(':scope > .reaction[aria-pressed="true"]');
    await mia.waitFor();
    assert.equal(await mia.getAttribute("aria-label"), "You convinced me: 1 person");
    await pagina.waitForFunction(() => !document.querySelector("#m3 .reaction-menu:not([hidden])"));
    await mia.click();
    await mia.waitFor({ state: "detached" });
    assert.deepEqual(mandados, [{ kind: "convinced", on: true }, { kind: "convinced", on: false }]);
    // Quién defiende a quién, de un vistazo, y el orden por apoyo.
    assert.equal(await pagina.locator(".sides li").count(), 2);
    await pagina.locator(".thread-tools select").selectOption("apoyadas");
    assert.equal(await pagina.locator(".branch-group .post").first().getAttribute("id"), "m2");
  } finally {
    await pagina.context().close();
  }
});
