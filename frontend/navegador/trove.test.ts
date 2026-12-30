// Trove en un navegador de verdad (docs/ACCESO_RAPIDO.md): su botón en la
// cabecera de la computadora, su signo en la barra del celular y la pestaña con
// lo que cada quien dijo y lo que le contestaron. Corre contra el sitio
// compilado, sin lector: el puente /api/forum contesta desde aquí. Cómo se junta
// lo suyo lo revisa lib/misComentarios.test.ts. En GitHub guarda capturas (CAPTURAS).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { CODIGOS } from "../lib/i18n/idiomas.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3297;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const celular = (width: number): BrowserContextOptions => ({ viewport: { width, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
const CAPTURAS = process.env.CAPTURAS;

async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${CAPTURAS}/trove-${nombre}.png`, scale: "css" });
}

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const BETO = "rBetoXXXXXXXXXXXXXXXXXXXXXXXXXXXXX";
const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();
const mensaje = (id: number, body: string, con: object = {}) => ({
  id, author: BETO, author_role: "fan", created_at: hace(200 - id), edited_at: null, hidden: false, deleted: false, body, mine: false,
  lang: "es", reply_to: null, branch: null, backs: null, reactions: {}, reacted: [], support: 0, ...con,
});
const POSTRES = { galaxy: "flavors", slug: "best-dessert", title: "¿Cuál es el mejor postre?" };
const hilo = (id: number, con: object = {}) => ({
  id, kind: "comments", title: `Comments: ${id}`, author: BETO, author_role: "fan", created_at: hace(90), last_post_at: hace(id), post_count: 2, hidden: false,
  locked: false, topic: { galaxy: "flavors", slug: `tema-${id}`, title: `Tema ${id}` }, proposal: null, ...con,
});
const PLUTON = hilo(2, { kind: "discussion", title: "¿Y si Plutón volviera?", author: YO, topic: null, lang: "es" });
const RESPUESTAS = [
  { id: 150, thread_id: 1, kind: "comments", title: "x", lang: "es", created_at: hace(2), author: BETO, excerpt: "El tiramisú también es dulce, y además despierta.", to: "post", topic: POSTRES },
  { id: 140, thread_id: 2, kind: "discussion", title: PLUTON.title, lang: "es", created_at: hace(26), author: BETO, excerpt: "Yo firmaría eso mañana mismo.", to: "thread", topic: null },
];

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

async function visita(ruta: string, opciones: BrowserContextOptions, { dentro = true, vacio = false } = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "es-MX" });
  const pedidos: string[] = [];
  await contexto.route("**/api/forum/**", async (route) => {
    const url = new URL(route.request().url());
    const camino = url.pathname.replace("/api/forum/", "");
    pedidos.push(camino);
    const da = (json: unknown) => route.fulfill({ json: json as object });
    if (camino === "me") return da({ member: dentro ? { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: false } : null });
    if (camino === "account/replies" && dentro) return da({ answers: vacio ? [] : RESPUESTAS });
    if (camino === "threads") {
      return da(vacio ? [] : [hilo(1, { topic: POSTRES }), ...Array.from({ length: 7 }, (_, i) => hilo(i + 3)), PLUTON]);
    }
    if (camino === "threads/2") return da({ ...PLUTON, posts: [mensaje(120, "Le devolvemos su lugar y ya: nadie lo olvidó.", { mine: true, author: YO }), mensaje(140, "x")] });
    if (camino.endsWith("/comments")) {
      const [, slug] = camino.split("/");
      const suyos = slug === POSTRES.slug
        ? [mensaje(150, "x", { reply_to: 130, branch: 130 }), mensaje(130, "Es dulce, muy dulce, y cada capa cruje distinto.", { mine: true, author: YO, backs: "baklava", support: 3 })]
        : slug === "tema-9" ? [mensaje(60, "El otoño, por el olor a tierra mojada.", { mine: true, author: YO })] : [];
      return da({
        topic: slug === POSTRES.slug ? POSTRES : { galaxy: "flavors", slug, title: "¿Cuál es la mejor estación del año?" }, thread_id: 1, hidden: false, locked: false,
        open: true, count: suyos.length, more: false, max_length: 1000, replies: true, candidates: [{ candidate: "baklava", name: "Baklava" }], comments: suyos,
      });
    }
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  return { contexto, pagina, errores, pedidos };
}

async function cumple(p: Page, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], contexto);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${contexto} se sale ${sobra} px de lado`);
}

before(async () => {
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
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

test("en la computadora, Trove tiene su botón en la cabecera y dice cuando ya se está ahí", async () => {
  const { contexto, pagina, errores } = await visita("/es", ESCRITORIO);
  try {
    const boton = pagina.locator(".site-header .trove-link");
    assert.equal(await boton.innerText(), "Trove");
    assert.equal(await boton.getAttribute("aria-current"), null);
    assert.ok((await boton.boundingBox())!.height >= 43.5);
    await captura(pagina, "1-cabecera-computadora");
    await boton.focus();
    await pagina.keyboard.press("Enter");
    await pagina.waitForURL(/\/es\/trove$/);
    await pagina.getByRole("heading", { level: 1, name: "Tus votos" }).waitFor();
    assert.equal(await boton.getAttribute("aria-current"), "page");
    assert.match(await pagina.title(), /^Trove · /);
    await pagina.getByRole("navigation", { name: "Trove" }).getByRole("link", { name: "Comentarios" }).click();
    await pagina.waitForURL(/\/es\/trove\/comments$/);
    assert.equal(await boton.getAttribute("aria-current"), "true");
    await pagina.locator(".mi-dicho").nth(3).waitFor();
    await captura(pagina, "2-comentarios-computadora");
    await cumple(pagina, "los comentarios en la computadora");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

for (const dentro of [false, true]) {
  test(`el botón cabe en la cabecera de los seis idiomas ${dentro ? "con la cuenta abierta" : "sin entrar"}, y en el celular va con su avatar`, async () => {
    const { contexto, pagina } = await visita("/en", ESCRITORIO, { dentro, vacio: true });
    try {
      for (const idioma of CODIGOS) {
        await pagina.goto(`${SITIO}/${idioma}/fans`, { waitUntil: "networkidle" });
        for (const width of [900, 1024, 1280]) {
          await pagina.setViewportSize({ width, height: 900 });
          // Con menos movimiento, los márgenes tardan un cuadro en tomar la medida nueva: se espera a que la cabecera ya sea la de la computadora.
          await pagina.waitForFunction(() => getComputedStyle(document.querySelector(".site-header")!).padding === "16px 24px");
          const mide = await pagina.evaluate(() => {
            const cabecera = document.querySelector<HTMLElement>(".site-header")!, boton = document.querySelector<HTMLElement>(".trove-link")!;
            const con = cabecera.offsetHeight, visible = boton.offsetWidth > 0;
            boton.style.display = "none";
            const sin = cabecera.offsetHeight;
            boton.style.display = "";
            return { con, sin, visible, sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth };
          });
          assert.ok(mide.visible, `${idioma} a ${width}`);
          assert.ok(mide.sobra <= 0, `${idioma} a ${width} se sale ${mide.sobra} px`);
          assert.equal(mide.con, mide.sin, `${idioma} a ${width}: la cabecera creció`);
        }
        await pagina.setViewportSize({ width: 390, height: 780 });
        assert.equal(await pagina.locator(".trove-link").isVisible(), false, `${idioma}: el de la computadora no sale`);
        assert.equal(await pagina.locator(".site-header .trove-del-celular").innerText(), "Trove");
      }
    } finally {
      await contexto.close();
    }
  });
}

for (const ancho of [360, 320]) {
  test(`en el celular (${ancho} px): lo que le contestaron y lo que dijo`, async () => {
    const { contexto, pagina, errores, pedidos } = await visita("/es/trove/comments", celular(ancho));
    try {
      // Lo suyo sale del tema y del hilo que empezó, de lo más nuevo a lo más viejo.
      const [respuestas, tuyos] = [pagina.locator("section.card").filter({ hasText: "Te contestaron" }), pagina.locator("section.card").filter({ hasText: "Lo que dijiste" })];
      await tuyos.locator(".mi-dicho").nth(1).waitFor();
      assert.deepEqual(await tuyos.locator("h3").allInnerTexts(), [POSTRES.title, PLUTON.title]);
      assert.equal(await tuyos.getByRole("link", { name: POSTRES.title }).getAttribute("href"), "/es/topic/best-dessert#comment-130");
      assert.equal(await tuyos.getByRole("link", { name: PLUTON.title }).getAttribute("href"), "/es/jury-room/thread/2#m120");
      assert.match((await tuyos.locator(".mi-dicho").first().innerText()), /Defiende a Baklava[\s\S]*3 personas reaccionaron/i);
      // Abrir la pestaña lee seis conversaciones, no las nueve.
      assert.equal(pedidos.filter((r) => r === "threads/2" || r.endsWith("/comments")).length, 6);

      // Las dos respuestas van marcadas; darlas por vistas aquí las quita también de la barra.
      assert.equal(await respuestas.locator(".mi-dicho-nueva").count(), 2);
      await pagina.locator(".barra-punto").waitFor();
      await captura(pagina, `3-comentarios-${ancho}`);
      await cumple(pagina, `los comentarios a ${ancho} px`);
      for (const parte of await pagina.locator(".trove-del-celular, .mi-pagina a, .mi-dicho a, section.card button").all()) {
        const c = (await parte.boundingBox())!;
        assert.ok(c.height >= 43.5, `${await parte.innerText()}: ${c.height} px`);
      }
      await respuestas.getByRole("button", { name: "Entendido" }).tap();
      await pagina.locator(".barra-punto").waitFor({ state: "detached" });
      assert.equal(await respuestas.locator(".mi-dicho-nueva").count(), 0);
      assert.equal(await respuestas.locator(".mi-dicho").count(), 2, "siguen a la vista");

      // Buscar más lee las que faltan, suma lo que halla y dice cuándo ya no queda nada.
      await tuyos.getByRole("button", { name: "Buscar en conversaciones más viejas" }).tap();
      await tuyos.getByText("Es todo lo que has dicho en los temas abiertos.").waitFor();
      assert.equal(await tuyos.locator(".mi-dicho").count(), 3);
      assert.equal(await tuyos.getByRole("button").count(), 0);
      // El foco no se pierde: pasa al aviso en el cuadro siguiente al texto, así que se espera en vez de leerlo una vez.
      await tuyos.locator('[role="status"]:focus').waitFor();
      await tuyos.scrollIntoViewIfNeeded();
      await captura(pagina, `4-lo-que-dije-${ancho}`);
      assert.deepEqual(errores, []);
    } finally {
      await contexto.close();
    }
  });
}

test("sin entrar invita a entrar; sin haber dicho nada, a decir algo", async () => {
  const fuera = await visita("/es/trove/comments", celular(360), { dentro: false });
  await fuera.pagina.getByText("Conecta tu wallet para ver tus comentarios y lo que te contestaron.").waitFor();
  // El botón de la página, no el de la cabecera, que ahora se llama igual.
  assert.ok(await fuera.pagina.locator("main").getByRole("button", { name: "Conectar wallet" }).isVisible());
  assert.equal(await fuera.pagina.locator(".mi-pagina-nombre").innerText(), "Tus votos, misiones, trofeos y comentarios");
  await captura(fuera.pagina, "5-sin-entrar");
  await cumple(fuera.pagina, "los comentarios sin entrar");
  await fuera.contexto.close();

  const nuevo = await visita("/es/trove/comments", celular(360), { vacio: true });
  await nuevo.pagina.getByText("Todavía no dices nada en la Sala del jurado.").waitFor();
  assert.ok(await nuevo.pagina.getByText("Nadie te ha contestado en estos días.").isVisible());
  assert.equal(await nuevo.pagina.getByRole("link", { name: "Ir a la Sala del jurado" }).getAttribute("href"), "/es/jury-room");
  await captura(nuevo.pagina, "6-sin-comentarios");
  await cumple(nuevo.pagina, "los comentarios de quien no ha dicho nada");
  await nuevo.contexto.close();
});

test("las direcciones de antes siguen abriendo", async () => {
  for (const [vieja, nueva] of [["/es/my-votes", "/es/trove"], ["/my-votes/trophies", "/trove/trophies"], ["/en/my-votes/missions?piece=evolve", "/en/trove/missions?piece=evolve"]]) {
    const res = await fetch(`${SITIO}${vieja}`, { redirect: "manual" });
    assert.equal(res.status, 308, vieja);
    const a = new URL(res.headers.get("location")!, SITIO);
    assert.equal(a.pathname + a.search, nueva);
  }
});
