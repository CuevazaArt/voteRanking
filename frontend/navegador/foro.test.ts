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
import { contestada, decirQueNo, decirQueSi, hojaDeConfirmar, laPregunta } from "./confirmar.ts";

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
  topic: { galaxy: "science", galaxy_name: "Science", slug: "most-fascinating-planet", title: "What is the most fascinating planet?" },
  proposal: null,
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
  { ...HILO, id: 8, kind: "topic_proposal", title: "Which board game ruins the most friendships?", topic: null, post_count: 1,
    excerpt: "People would vote for the game that ends with somebody leaving the table.", people: 1, posts_today: 0, face: null },
  { ...HILO, id: 9, title: "Mango season should count double", post_count: 4, people: 4, posts_today: 0, face: "mango",
    topic: { galaxy: "flavors", galaxy_name: "Flavors", slug: "best-fruit", title: "What is the best fruit?" }, excerpt: "Hear me out." },
].map((h) => ({ ...h, waiting: h.id === 8, comment: null as number | null }));
// Los comentarios de un tema, en la misma plaza: una tarjeta con el más nuevo.
const DE_RANKING = {
  ...LISTA[2], id: 20, kind: "comments", title: "Comments: What is the best fruit?", post_count: 26, people: 6, posts_today: 2,
  excerpt: "Avocado is a fruit and I will not be taking questions.", waiting: true, comment: 41,
};
const COMENTARIOS = {
  topic: { galaxy: "flavors", slug: "best-fruit", title: "What is the best fruit?" }, thread_id: 20, hidden: false, locked: false,
  open: true, count: 2, more: true, max_length: 1000, replies: true,
  candidates: [{ candidate: "avocado", name: "Avocado" }, { candidate: "mango", name: "Mango" }],
};

const EN_DUELO = {
  id: 4, title: "Coffee vs. tea", lang: "en", phase: "open", thread_id: 7, opens_at: hace(72), closes_at: hace(-90),
  topic: { galaxy: "dev-craft", slug: "programmers-drink", title: "What is the programmer's official drink?" },
  sides: [{ candidate: "coffee", name: "Coffee", votes: 4 }, { candidate: "tea", name: "Tea", votes: 3 }], people: 5, ahead: "coffee",
};
const TERMINADO = {
  ...EN_DUELO, id: 3, title: "Mango vs. avocado", phase: "closed", thread_id: 9, closes_at: hace(72),
  sides: [{ candidate: "mango", name: "Mango", votes: 2 }, { candidate: "avocado", name: "Avocado", votes: 2 }], ahead: null,
};
const contesto = (id: number, con: object = {}) => ({
  id, thread_id: 30, kind: "discussion", title: "x", lang: "en", created_at: hace(5), author: "rBetoXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  excerpt: `Answer ${id}`, to: "post", topic: null, ...con,
});
type Extra = { duelo?: { current: object | null; last: object | null }; respuestas?: object[]; role?: string };

/** Abre una página del foro con el puente contestando desde aquí. Con `fuera`,
 * quien mira no ha entrado; entra con la wallet de práctica al pulsar el botón. */
async function abrir(ruta: string, opciones: BrowserContextOptions, fuera = false, extra: Extra = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  const posts = mensajes();
  const mandados: unknown[] = [];
  const pedidos: string[] = [];
  /** Los mensajes que su autor retiró: quedan en su lugar, sin texto. */
  const retirados = new Set<number>();
  let dentro = !fuera;
  const yo = { address: YO, role: extra.role ?? "fan", muted_until: null, age: "adult" };
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    if (camino === "me") return route.fulfill({ json: { member: dentro ? yo : null } });
    if (camino === "sign-in/practice") { dentro = true; return route.fulfill({ json: { member: yo } }); }
    if (camino === "sign-out") { dentro = false; return route.fulfill({ json: { ok: true } }); }
    if (camino === "duel" && extra.duelo) return route.fulfill({ json: extra.duelo });
    if (camino === "account/replies" && extra.respuestas) return route.fulfill({ json: { answers: extra.respuestas } });
    if (camino === "threads" && pedido.method() === "GET") {
      const q = new URL(pedido.url()).searchParams;
      pedidos.push(q.toString());
      const todos = q.get("comments") ? [DE_RANKING, ...LISTA] : LISTA;
      return route.fulfill({ json: q.get("waiting") ? todos.filter((h) => h.waiting) : todos });
    }
    if (camino === "threads") {
      mandados.push(pedido.postDataJSON());
      return route.fulfill({ status: 201, json: { ...HILO, id: 30, posts: [mensaje(50, "x")] } });
    }
    if (camino.endsWith("/comments")) {
      const q = new URL(pedido.url()).searchParams;
      pedidos.push(q.toString());
      const viejo = { ...mensaje(41, "Avocado is a fruit."), created_at: hace(30) };
      const nuevo = { ...mensaje(90, retirados.has(90) ? "" : "Mango, always."), deleted: retirados.has(90), created_at: hace(1) };
      return route.fulfill({ json: q.get("include") === "41" ? { ...COMENTARIOS, included: 41, comments: [nuevo, viejo] } : { ...COMENTARIOS, comments: [nuevo] } });
    }
    if (/^posts\/\d+$/.test(camino) && pedido.method() === "DELETE") {
      const id = Number(camino.split("/")[1]);
      retirados.add(id);
      mandados.push({ retirado: id });
      return route.fulfill({ json: { ok: true } });
    }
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
    if (camino === "threads/7") return route.fulfill({ json: { ...HILO, post_count: posts.length, posts, ...(extra.duelo?.current && { duel: extra.duelo.current }) } });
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
  return { pagina, mandados, pedidos };
}

async function cumple(pagina: Page, donde: string) {
  // Al pasar de una página a otra, el título llega un instante después que el contenido.
  await pagina.waitForFunction(() => document.title.trim() !== "", undefined, { timeout: 5_000 });
  // Al entrar o salir de un campo, en el celular la barra de abajo se quita o vuelve (app/barra.css), y sus letras
  // tardan unos cuadros más que ella: se espera a que esté entera o quitada, para que axe no la lea a medias.
  await pagina.waitForFunction(() => {
    const barra = document.querySelector(".barra");
    return !barra || [...barra.querySelectorAll("*")].every((e) => getComputedStyle(e).visibility === getComputedStyle(barra).visibility);
  }, undefined, { timeout: 5_000 });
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
    const { pagina } = await abrir("/en/jury-room", opciones);
    try {
      await pagina.locator(".thread-card").first().waitFor();
      assert.equal(await pagina.locator(".thread-card").count(), 4);
      // Las reglas y los filtros esperan a un toque: antes de la primera conversación quedan pocos controles.
      const antes = await pagina.locator("main").evaluate((m) => {
        const primera = m.querySelector(".thread-card")!.getBoundingClientRect().top;
        return [...m.querySelectorAll<HTMLElement>("a, button, select, input, textarea, summary")]
          .filter((e) => e.checkVisibility() && e.getBoundingClientRect().top < primera).map((e) => e.innerText);
      });
      assert.ok(antes.length <= 5, antes.join(" | "));
      await cumple(pagina, `el foro sin abrir nada (${nombre})`);
      await pagina.locator("#house-rules > details > summary").click();
      assert.equal(await pagina.locator(".house-rules li").first().innerText(), "Defend your favorite.");
      assert.ok(await pagina.getByText("These rules can change at any time.").isVisible());
      assert.ok(await pagina.locator('#house-rules a[href="/en/jury-room/moderation"]').isVisible());
      assert.match(await pagina.locator("#filtro-puesto").innerText(), /^All.+Latest activity$/);
      await pagina.getByRole("button", { name: "Filter" }).click();
      await cumple(pagina, `el foro (${nombre})`);
      await cabe(pagina, `el foro (${nombre})`);
    } finally {
      await pagina.context().close();
    }
  });

  test(`un hilo con ramas, en ${nombre}`, async () => {
    const { pagina } = await abrir("/en/jury-room/thread/7", opciones);
    try {
      await pagina.locator(".branch-group").first().waitFor();
      assert.equal(await pagina.locator(".branch-group").count(), 2);
      await pagina.locator("#m9 .reply-button").click();
      // El foco llega al campo un instante después que el campo. Si se sigue sin esperarlo, puede llegar mientras
      // axe revisa, y en el celular eso esconde la barra de abajo a media revisión (app/barra.css).
      await pagina.locator(".reply-form textarea:focus").waitFor();
      await pagina.locator("#m3 .reactions .link-button").click();
      assert.equal(await pagina.locator("#m3 .reaction-menu .reaction").count(), 4);
      // Al salir del campo la barra de abajo vuelve, y sin movimiento cada elemento cambia un cuadro después que el que
      // lo contiene (el `transition-duration` de globals.css): por un instante el botón se ve y su texto todavía no.
      await pagina.waitForFunction(() => [...document.querySelectorAll(".barra, .barra *")].every((e) => getComputedStyle(e).visibility === "visible"));
      await cumple(pagina, `el hilo (${nombre})`);
      await cabe(pagina, `el hilo (${nombre})`);
      // Al dejar de escribir, la barra vuelve con sus textos en el mismo instante, no unos cuadros después.
      const alVolver = await pagina.evaluate(() => {
        const campo = document.querySelector<HTMLElement>(".reply-form textarea")!, dice = document.querySelector(".barra-voto .barra-dice")!;
        campo.focus();
        const escribiendo = getComputedStyle(dice).visibility;
        campo.blur();
        return { escribiendo, despues: getComputedStyle(dice).visibility };
      });
      assert.deepEqual(alVolver, { escribiendo: nombre === "celular" ? "hidden" : "visible", despues: "visible" });
    } finally {
      await pagina.context().close();
    }
  });
}

test("una rama se pliega, enseña el resto y salta a lo nuevo", async () => {
  const { pagina } = await abrir("/en/jury-room/thread/7", ESCRITORIO);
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
  const { pagina, mandados } = await abrir("/en/jury-room/thread/7", CELULAR);
  try {
    await pagina.locator("#m4 .reply-button").click();
    const campo = pagina.locator(".reply-form textarea");
    assert.ok(await campo.evaluate((c) => c === document.activeElement), "el campo no recibió el foco");
    await campo.fill("Saturn has the rings.");
    // El favorito empieza vacío: solo va si la persona lo elige.
    assert.equal(await pagina.locator(".reply-form .pick-favorite select").inputValue(), "");
    await pagina.locator(".reply-form .pick-favorite select").selectOption("saturn");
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

test("el idioma se reconoce al escribir, se corrige con un toque y se manda con el mensaje", async () => {
  const { pagina, mandados } = await abrir("/en/jury-room/thread/7", CELULAR);
  try {
    await pagina.locator("#m4 .reply-button").click();
    const campo = pagina.locator(".reply-form textarea");
    const idioma = pagina.locator(".reply-form .idioma-del-texto select");
    const no = pagina.getByRole("button", { name: "No, it's in English" });
    assert.equal(await idioma.count(), 0, "sin nada escrito no estorba");
    // Lo que va en el idioma de la página, o no está claro, no enseña nada.
    for (const escrito of ["Saturno", "The rings are beautiful"]) {
      await campo.fill(escrito);
      assert.equal(await idioma.count(), 0, escrito);
    }
    await campo.fill("Son muy bonitos !");
    assert.equal(await idioma.inputValue(), "es");
    await cumple(pagina, "el idioma de la respuesta");
    // Un toque lo corrige, ya no cambia solo y la lista se queda por si se arrepiente.
    await no.click();
    assert.equal(await idioma.inputValue(), "en");
    assert.equal(await no.count(), 0);
    assert.ok(await idioma.evaluate((e) => e === document.activeElement), "el foco se perdió");
    await campo.fill("Son muy bonitos los anillos !");
    assert.equal(await idioma.inputValue(), "en");
    await idioma.selectOption("es");
    await pagina.locator('.reply-form button[type="submit"]').click();
    await pagina.waitForFunction(() => document.activeElement?.id === "m12", undefined, { timeout: 5000 });
    assert.deepEqual(mandados, [{ body: "Son muy bonitos los anillos !", lang: "es", reply_to: 4 }]);
  } finally {
    await pagina.context().close();
  }
});

test("una reacción se pone, se cuenta y se quita; lo propio no se reacciona", async () => {
  const { pagina, mandados } = await abrir("/en/jury-room/thread/7", ESCRITORIO);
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
    // El foco no se queda en un botón escondido: vuelve a "React". Y Escape cierra el menú.
    const reaccionar = de.locator(".link-button");
    assert.ok(await reaccionar.evaluate((b) => b === document.activeElement), "el foco no volvió a React");
    await reaccionar.click();
    await de.locator(".reaction-menu .reaction").first().focus();
    await pagina.keyboard.press("Escape");
    await pagina.waitForFunction(() => !document.querySelector("#m3 .reaction-menu:not([hidden])"));
    assert.ok(await reaccionar.evaluate((b) => b === document.activeElement), "Escape no devolvió el foco a React");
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

test("la portada junta los comentarios de los temas y filtra lo que nadie ha contestado", async () => {
  const { pagina, pedidos } = await abrir("/en/jury-room", CELULAR);
  try {
    const tarjeta = pagina.locator(".thread-card").first();
    await tarjeta.waitFor();
    // Lleva la pregunta del tema y baja hasta el comentario que enseña.
    assert.equal(await tarjeta.locator(".thread-title a").innerText(), "What is the best fruit?");
    assert.equal(await tarjeta.locator(".thread-title a").getAttribute("href"), "/en/topic/best-fruit#comment-41");
    assert.deepEqual(await pagina.locator(".thread-waiting").allInnerTexts(), ["This comment is waiting for a reply", "Be the first to reply"]);
    const filtro = pagina.getByRole("button", { name: "Waiting for a first reply" });
    await pagina.getByRole("button", { name: "Filter" }).click();
    await filtro.click();
    await pagina.waitForFunction(() => document.querySelectorAll(".thread-card").length === 2);
    assert.match(await pagina.locator("#filtro-puesto").innerText(), /^Waiting for a first reply/);
    assert.equal(await filtro.getAttribute("aria-pressed"), "true");
    assert.match(pedidos.at(-1)!, /comments=1.*waiting=1/);
    await cabe(pagina, "la portada filtrada");
  } finally {
    await pagina.context().close();
  }
});

test("un enlace a un comentario viejo lo trae y lleva a él", async () => {
  const { pagina, pedidos } = await abrir("/en/topic/most-powerful#comment-41", CELULAR);
  try {
    await pagina.waitForFunction(() => document.activeElement?.id === "comment-41", undefined, { timeout: 5000 });
    // Las voces de arriba también leen comentarios: basta con que la sección lo pida.
    assert.ok(pedidos.some((q) => q.includes("include=41")), pedidos.join("\n"));
    // "Anteriores" sigue desde la página de siempre, no desde el que se trajo aparte.
    await pagina.locator(".comments-more button").click();
    await pagina.waitForFunction(() => document.querySelectorAll(".comment").length === 2);
    assert.match(pedidos.at(-1)!, /before=90/);
  } finally {
    await pagina.context().close();
  }
});

for (const [nombre, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`sin haber entrado se escribe, se recuerda y no se publica solo, en ${nombre}`, async () => {
    const { pagina, mandados } = await abrir("/en/jury-room/thread/7", opciones, true);
    try {
      const campo = pagina.locator("#respuesta");
      await campo.fill("Saturn, because of the rings.");
      await pagina.locator("#respuesta-favorito").selectOption("saturn");
      await cumple(pagina, `el hilo sin haber entrado (${nombre})`);
      await cabe(pagina, `el hilo sin haber entrado (${nombre})`);

      // Volver a la página (Xaman la recarga en el teléfono) no pierde nada.
      await pagina.reload({ waitUntil: "networkidle" });
      await pagina.waitForFunction(() => (document.querySelector("#respuesta") as HTMLTextAreaElement | null)?.value.startsWith("Saturn"));
      const formulario = pagina.locator("form.card", { has: campo });
      const boton = formulario.locator('button[type="submit"]');
      assert.equal(await boton.innerText(), "Connect wallet to post");
      await boton.click();
      await formulario.getByText("You're connected, and your text is still here.").waitFor();
      // Entrar no publica: el foco queda en el botón, que ahora sí dice publicar.
      assert.deepEqual(mandados, []);
      assert.equal(await boton.innerText(), "Post reply");
      assert.ok(await boton.evaluate((b) => b === document.activeElement), "el foco no quedó en el botón");
      await boton.click();
      await pagina.waitForFunction(() => document.activeElement?.id === "m12", undefined, { timeout: 5000 });
      assert.deepEqual(mandados, [{ body: "Saturn, because of the rings.", lang: "en", backs: "saturn" }]);
      assert.equal(await campo.inputValue(), "");
      assert.equal(await pagina.evaluate(() => localStorage.getItem("vr-borradores")), null);
    } finally {
      await pagina.context().close();
    }
  });
}

test("la respuesta a un mensaje que quedó a medias se vuelve a abrir, y se puede descartar", async () => {
  const { pagina, mandados } = await abrir("/en/jury-room/thread/7", CELULAR, true);
  try {
    await pagina.locator("#m9 .reply-button").click();
    await pagina.locator(".reply-form textarea").fill("Neptune is cold.");
    await pagina.reload({ waitUntil: "networkidle" });
    const campo = pagina.locator("#m9 .reply-form textarea");
    await campo.waitFor();
    assert.equal(await campo.inputValue(), "Neptune is cold.");
    assert.equal(await campo.evaluate((c) => c === document.activeElement), false, "se llevó el foco al abrir la página");
    // Descartar borra lo escrito y no se recupera: pregunta antes, y con el no todo sigue ahí.
    const formulario = pagina.locator("#m9 .reply-form");
    await formulario.getByRole("button", { name: "Discard it" }).click();
    await decirQueNo(pagina, "Discard what I wrote");
    assert.equal(await campo.inputValue(), "Neptune is cold.");
    await formulario.getByRole("button", { name: "Discard it" }).click();
    await decirQueSi(pagina, "Discard what I wrote");
    await pagina.waitForFunction(() => (document.querySelector("#m9 .reply-form textarea") as HTMLTextAreaElement | null)?.value === "");
    assert.equal(await pagina.evaluate(() => localStorage.getItem("vr-borradores")), null);
    // Cancelar con algo escrito también lo borra, así que también pregunta.
    await campo.fill("Neptune is windy.");
    const cancelar = formulario.getByRole("button", { name: "Cancel" });
    await cancelar.click();
    const pregunta = await laPregunta(pagina, "Discard what I wrote");
    assert.equal(await pregunta.locator("button.secondary").innerText(), "Keep it", "el botón que no hace nada no dice Cancel otra vez");
    await decirQueNo(pagina);
    assert.equal(await campo.inputValue(), "Neptune is windy.");
    assert.ok(await cancelar.evaluate((b) => b === document.activeElement), "el foco no volvió a Cancel");
    await cancelar.click();
    await decirQueSi(pagina);
    await formulario.waitFor({ state: "detached" });
    assert.equal(await pagina.evaluate(() => localStorage.getItem("vr-borradores")), null);
    // Sin nada escrito no hay qué preguntar.
    await pagina.locator("#m9 .reply-button").click();
    await formulario.getByRole("button", { name: "Cancel" }).click();
    await formulario.waitFor({ state: "detached" });
    assert.equal(await hojaDeConfirmar(pagina).count(), 0);
    assert.deepEqual(mandados, []);
  } finally {
    await pagina.context().close();
  }
});

// Una sola hoja para confirmar, y todo lo que borra pregunta antes (decisión del 28 de diciembre de 2026,
// docs/ACCESIBILIDAD.md). En el celular más angosto que se cuida (320 px) y en la computadora.
const ANGOSTO: BrowserContextOptions = { ...CELULAR, viewport: { width: 320, height: 640 } };
for (const [nombre, opciones] of [["computadora", ESCRITORIO], ["un celular de 320 px", ANGOSTO]] as const) {
  test(`retirar un comentario pregunta antes: Escape y Cancelar lo dejan y el foco vuelve al botón, en ${nombre}`, async () => {
    const { pagina, mandados } = await abrir("/en/topic/most-powerful", opciones);
    try {
      const comentario = pagina.locator("#comment-90");
      const retirar = comentario.getByRole("button", { name: "Remove my post" });
      await retirar.scrollIntoViewIfNeeded();
      await retirar.click();
      // Un diálogo de aviso que se llama como lo que va a hacer y dice qué pasa; el foco, en el botón que no hace nada.
      const pregunta = await laPregunta(pagina, "Remove my post");
      await pagina.getByRole("alertdialog", { name: "Remove my post" }).waitFor();
      assert.equal(await pregunta.locator(".confirm-text").innerText(), "Remove your post? Its text will be deleted forever.");
      assert.equal(await pregunta.locator("button.secondary").innerText(), "Cancel");
      await cumple(pagina, `la pregunta antes de retirar un comentario (${nombre})`);
      await cabe(pagina, `la pregunta antes de retirar un comentario (${nombre})`);
      // La hoja cabe entera a lo ancho, con sus dos botones a la vista y del tamaño de un dedo.
      const ancho = pagina.viewportSize()!.width;
      for (const pieza of [pregunta, pregunta.locator("button.danger"), pregunta.locator("button.secondary")]) {
        const caja = (await pieza.boundingBox())!;
        assert.ok(caja.x >= 0 && caja.x + caja.width <= ancho + 0.5, `se sale de la pantalla: ${JSON.stringify(caja)}`);
      }
      for (const boton of [pregunta.locator("button.danger"), pregunta.locator("button.secondary")]) {
        assert.ok((await boton.boundingBox())!.height >= 44, "un botón mide menos de 44 px de alto");
        assert.ok(await boton.isVisible());
      }
      // Sin movimiento (así corren estas pruebas), la hoja aparece ya en su lugar.
      assert.equal(await pregunta.evaluate((h) => getComputedStyle(h).animationName), "none");
      // El tabulador no llega a la página de atrás, hacia adelante ni hacia atrás: pasa por los dos botones de
      // la hoja y, como en todo <dialog> modal, por el propio navegador (ahí la página no tiene nada enfocado).
      const visitados = new Set<string>();
      for (const tecla of ["Tab", "Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
        await pagina.keyboard.press(tecla);
        const donde = await pregunta.evaluate((h) => {
          const e = document.activeElement;
          return !e || e === document.body ? "navegador" : h.contains(e) ? e.className : `fuera: ${e.outerHTML.slice(0, 80)}`;
        });
        assert.doesNotMatch(donde, /^fuera/, `con ${tecla} el foco llegó a la página de atrás`);
        visitados.add(donde);
      }
      assert.ok(visitados.has("danger") && visitados.has("secondary"), `el tabulador no pasó por los dos botones: ${[...visitados].join(", ")}`);
      // El foco vuelve a la hoja antes de seguir.
      await pregunta.locator("button.secondary").focus();
      // Escape la cierra sin hacer nada, y el foco vuelve al botón que la abrió.
      await pagina.keyboard.press("Escape");
      await contestada(pagina);
      assert.deepEqual(mandados, [], "Escape retiró el comentario");
      assert.ok(await retirar.evaluate((b) => b === document.activeElement), "tras Escape el foco no volvió al botón");
      // Enter, recién abierta, cae en el botón que no hace nada.
      await pagina.keyboard.press("Enter");
      await laPregunta(pagina);
      await pagina.keyboard.press("Enter");
      await contestada(pagina);
      assert.deepEqual(mandados, [], "Enter retiró el comentario");
      // Cancelar tampoco hace nada, y devuelve el foco.
      await retirar.click();
      await decirQueNo(pagina);
      assert.deepEqual(mandados, [], "Cancelar retiró el comentario");
      assert.ok(await retirar.evaluate((b) => b === document.activeElement), "tras Cancelar el foco no volvió al botón");
      assert.match(await comentario.innerText(), /Mango, always\./);
      // Solo el botón que dice lo que hace lo retira.
      await retirar.click();
      await decirQueSi(pagina, "Remove my post");
      await comentario.getByText("The author removed this post.").waitFor();
      assert.deepEqual(mandados, [{ retirado: 90 }]);
    } finally {
      await pagina.context().close();
    }
  });
}

test("retirar un mensaje de un hilo pregunta con la misma hoja", async () => {
  const { pagina, mandados } = await abrir("/en/jury-room/thread/7", ESCRITORIO);
  try {
    const retirar = pagina.locator("#m2").getByRole("button", { name: "Remove my post" }).first();
    await retirar.click();
    await decirQueNo(pagina, "Remove my post");
    assert.deepEqual(mandados, []);
    assert.ok(await retirar.evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
    await retirar.click();
    const contesto = pagina.waitForResponse((r) => r.request().method() === "DELETE" && r.url().endsWith("/api/forum/posts/2"));
    await decirQueSi(pagina, "Remove my post");
    await contesto;
    assert.deepEqual(mandados, [{ retirado: 2 }]);
  } finally {
    await pagina.context().close();
  }
});

test("al cerrar sesión se borra lo escrito sin publicar, también en la otra pestaña", async () => {
  const { pagina, mandados } = await abrir("/en/jury-room/thread/7", CELULAR);
  try {
    const guardado = () => pagina.evaluate(() => localStorage.getItem("vr-borradores"));
    await pagina.locator("#respuesta").fill("Saturn, because of the rings.");
    await pagina.locator("#respuesta-favorito").selectOption("saturn");
    assert.match(await guardado() ?? "", /saturn/);
    const otra = await pagina.context().newPage();
    await otra.goto(`${SITIO}/en/jury-room`, { waitUntil: "networkidle" });
    await otra.getByRole("button", { name: "Start a thread" }).click();
    await otra.locator("#hilo-titulo").fill("Coffee or mate?");
    await otra.locator(".forum-door").getByRole("button", { name: "Sign out" }).click();
    await otra.waitForFunction(() => (document.querySelector("#hilo-titulo") as HTMLInputElement | null)?.value === "");
    await pagina.waitForFunction(() => (document.querySelector("#respuesta") as HTMLTextAreaElement | null)?.value === "");
    assert.equal(await pagina.locator("#respuesta-favorito").inputValue(), "");
    assert.equal(await guardado(), null);
    assert.deepEqual(mandados, []);
  } finally {
    await pagina.context().close();
  }
});

test("un hilo se empieza a escribir sin haber entrado", async () => {
  const { pagina, mandados } = await abrir("/en/jury-room", CELULAR, true);
  try {
    await pagina.getByRole("button", { name: "Start a thread" }).click();
    await pagina.locator("#hilo-titulo").fill("Coffee or mate?");
    await pagina.locator("#hilo-mensaje").fill("It is 2 a.m. and the bug is still there.");
    await cumple(pagina, "el hilo nuevo sin haber entrado");
    await cabe(pagina, "el hilo nuevo sin haber entrado");
    await pagina.reload({ waitUntil: "networkidle" });
    // Al volver, el formulario está abierto con lo escrito.
    assert.equal(await pagina.locator("#hilo-titulo").inputValue(), "Coffee or mate?");
    const boton = pagina.locator('#abrir-hilo button[type="submit"]');
    await boton.click();
    await pagina.waitForFunction(() => document.querySelector('#abrir-hilo button[type="submit"]')?.textContent === "Post thread");
    assert.deepEqual(mandados, []);
    await boton.click();
    await pagina.locator('#abrir-hilo [role="status"] a').waitFor();
    assert.deepEqual(mandados, [{ kind: "discussion", title: "Coffee or mate?", body: "It is 2 a.m. and the bug is still there.", lang: "en" }]);
  } finally {
    await pagina.context().close();
  }
});

for (const [nombre, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`el duelo de la semana va fijado arriba y dentro de su conversación, en ${nombre}`, async () => {
    const { pagina } = await abrir("/en/jury-room", opciones, true, { duelo: { current: EN_DUELO, last: TERMINADO } });
    try {
      const [vivo, pasado] = [pagina.locator(".duel").first(), pagina.locator(".duel.is-over")];
      await vivo.waitFor();
      const texto = (await vivo.innerText()).replace(/\s+/g, " ");
      for (const dice of ["Duel of the week", "4 days left", "Coffee vs. tea", "4 votes", "3 votes", "Coffee is ahead this week", "5 people in the conversation"]) {
        assert.ok(texto.includes(dice), `falta "${dice}" en: ${texto}`);
      }
      assert.equal(await vivo.getByRole("link", { name: "Take a side" }).getAttribute("href"), "/en/jury-room/thread/7");
      assert.equal(await vivo.getByRole("link", { name: "Vote in their topic" }).getAttribute("href"), "/en/topic/programmers-drink");
      // El que ya terminó va en chico y dice cómo quedó.
      assert.match(await pasado.innerText(), /How the last duel ended[\s\S]*The week ended in a tie/);
      // Su hilo ya está arriba: no se repite en la lista.
      assert.equal(await pagina.locator('.thread-card a[href="/en/jury-room/thread/7"]').count(), 0);
      await cumple(pagina, `la portada con duelo (${nombre})`);
      await cabe(pagina, `la portada con duelo (${nombre})`);
      // Con un filtro puesto se busca en todo, también en él.
      await pagina.getByRole("button", { name: "Filter" }).click();
      await pagina.getByRole("button", { name: "Conversations" }).click();
      await pagina.locator('.thread-card a[href="/en/jury-room/thread/7"]').waitFor();
      await vivo.getByRole("link", { name: "Take a side" }).click();
      await pagina.locator(".thread-open .duel").waitFor();
      await cumple(pagina, `la conversación del duelo (${nombre})`);
      await cabe(pagina, `la conversación del duelo (${nombre})`);
    } finally {
      await pagina.context().close();
    }
  });

  test(`te avisa quién te contestó, y lo visto no vuelve, en ${nombre}`, async () => {
    const deTema = contesto(24, { thread_id: 20, kind: "comments", topic: { galaxy: "flavors", slug: "best-fruit", title: "x" } });
    // La 5 ya se leyó en su hilo (vr-foro-visto llega hasta el 6): no avisa.
    const { pagina } = await abrir("/en/jury-room", opciones, false, { respuestas: [deTema, contesto(22, { to: "thread" }), contesto(5, { thread_id: 7 })] });
    try {
      // Vive en la barra de abajo: la mitad del Jury Room lo dice y su hoja las trae todas.
      const mitad = pagina.locator(".barra-jurado[data-nuevas]");
      await mitad.waitFor();
      assert.match(await mitad.innerText(), /2 replies[\s\S]*Answer 24/);
      await cumple(pagina, `la barra con respuestas (${nombre})`);
      await mitad.click();
      const aviso = pagina.locator("dialog[open] .replied");
      await aviso.waitFor();
      assert.equal(await aviso.locator("li").count(), 2);
      assert.match(await aviso.locator("li").first().innerText(), /replied to your post\s+Answer 24/);
      assert.equal(await aviso.locator("li a").first().getAttribute("href"), "/en/topic/best-fruit#comment-24");
      assert.match(await aviso.locator("li").nth(1).innerText(), /replied in your thread\s+Answer 22/);
      // Se le contesta ahí mismo.
      await pagina.locator("dialog[open] textarea").waitFor();
      await cumple(pagina, `el aviso de respuesta (${nombre})`);
      await cabe(pagina, `el aviso de respuesta (${nombre})`);
      await aviso.getByRole("button", { name: "Got it" }).click();
      await aviso.waitFor({ state: "detached" });
      await mitad.waitFor({ state: "detached" });
      await pagina.reload({ waitUntil: "networkidle" });
      assert.equal(await mitad.count(), 0);
    } finally {
      await pagina.context().close();
    }
  });
}

test("sin haber entrado no hay aviso, y con un lector anterior no hay duelo ni aviso", async () => {
  const fuera = await abrir("/en/jury-room", CELULAR, true, { respuestas: [contesto(24)] });
  const anterior = await abrir("/en/jury-room", CELULAR);
  try {
    for (const { pagina } of [fuera, anterior]) {
      await pagina.locator(".thread-card").first().waitFor();
      assert.equal(await pagina.locator(".barra-jurado[data-nuevas]").count() + await pagina.locator(".duel").count(), 0);
    }
  } finally {
    await fuera.pagina.context().close();
    await anterior.pagina.context().close();
  }
});
