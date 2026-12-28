// El arte de las misiones y el momento del fan, en un navegador de verdad
// (docs/MISIONES.md, "El arte"; docs/MOMENTO_DEL_FAN.md). Corre contra el
// sitio compilado, sin lector: el puente /api/forum contesta desde aquí. En
// GitHub guarda capturas de cada cosa (CAPTURAS).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { etapasDe } from "../lib/misiones/dibujos.ts";
import { muestra, type Misiones, type Pieza } from "../lib/misiones/index.ts";
import { ADMIN } from "./admin.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3231;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" };
const QUIETO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" };

const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string, entera = false) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/arte-${nombre}.png`, scale: "css", fullPage: entera });
}

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const RANKING = { galaxy: "wizards", galaxy_name: "Wizards", topic: "most-powerful", title: "Which wizard is the most powerful?" };

/** Una estantería con piezas en etapas muy distintas (dos ya terminadas), para ver el árbol entero. */
function estanteria(): Misiones {
  const etapas: Record<string, number> = {
    evolve: etapasDe("evolve"), arrive: 4, complete: 3, open: 2, climb: 6, repair: 1, build: 0, distill: 2, help: 0, fill: 4, cook: etapasDe("cook"),
  };
  return {
    pieces: muestra().map((p): Pieza => {
      const stage = etapas[p.piece];
      if (stage === undefined) return { ...p, state: p.state === "soon" ? "soon" : "locked", stage: 0, steps: 0 };
      return {
        ...p, state: "open", stage, steps: stage * 2,
        next: stage < etapasDe(p.piece) ? { stage: stage + 1, at: stage * 2 + 3, missing: 3 } : null,
        reached: stage ? [{ stage, at: "2026-12-20T00:00:00Z", topic: RANKING }] : [],
      };
    }),
    party: { starts_at: "2027-02-22T00:00:00Z", ends_at: "2027-03-01T00:00:00Z", on: false },
    season_ends_at: "2027-06-01T00:00:00Z", stamps: [], seasons: [], banned: false,
  };
}

const comentario = (id: number, author: string, body: string, backs: string | null) => ({
  id, author, author_role: "fan", created_at: "2026-12-21T20:00:00Z", edited_at: null, hidden: false, deleted: false, body, mine: false,
  lang: "en", reply_to: null, branch: null, backs, reactions: {}, reacted: [], support: 0,
});
const COMENTARIOS = {
  topic: { galaxy: "wizards", slug: "most-powerful", title: RANKING.title }, thread_id: 7, hidden: false, locked: false, open: true,
  count: 4, more: false, max_length: 500, replies: true,
  candidates: ["merlin", "faust", "circe", "nimue", "prospero"].map((candidate) => ({ candidate })),
  comments: [
    comentario(14, "rOtraFanXXXXXXXXXXXXXXXXXXXXXXXXXX", "Merlin taught a king. Nobody tops that!", "merlin"),
    comentario(13, "rTercerFanXXXXXXXXXXXXXXXXXXXXXXXX", "I just like the hats.", null),
    comentario(12, "rCuartoFanXXXXXXXXXXXXXXXXXXXXXXXX", "The original. Everyone else is a remix.", "merlin"),
    comentario(11, "rOtraFanXXXXXXXXXXXXXXXXXXXXXXXXXX", "Still Merlin.", "merlin"),
  ],
};

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

/** `dentro`: con la sesión de una fan (true), sin sesión (false) o con la de un admin, para la página de muestra. */
async function abrir(ruta: string, opciones: BrowserContextOptions, dentro: boolean | "admin", defensas: object[] | null = null) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      if (dentro === "admin") return route.fulfill({ json: { member: ADMIN } });
      return route.fulfill({ json: { member: dentro ? { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: false } : null } });
    }
    if (camino === "account/missions" && dentro === true) return route.fulfill({ json: estanteria() });
    if (camino === "topics/most-powerful/comments" && route.request().method() === "GET") return route.fulfill({ json: COMENTARIOS });
    if (camino === "topics/most-powerful/defenses" && defensas) return route.fulfill({ json: { defenses: defensas } });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200);
  return { pagina, errores };
}

async function cumple(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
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

test("quien todavía no juega ve catorce bocetos con su tonada, y ninguna etapa por venir", async () => {
  const { pagina, errores } = await abrir("/en/trove/missions", QUIETO, false);
  // Ya no hay tira con el camino ni botones para ver las etapas: la evolución es secreta.
  assert.equal(await pagina.locator(".mision-cinco").count(), 0);
  assert.equal(await pagina.getByRole("radio").count(), 0);
  assert.equal(await pagina.locator('.mision .mision-dibujo[data-aspecto="1"]').count(), 14);
  // El boceto es solo lápiz, y no se mueve.
  assert.equal(await pagina.locator(".mision .mision-dibujo path[fill]:not([fill='none'])").count(), 0);
  assert.equal(await pagina.locator(".mision .mision-dibujo path[class^='mision-']").count(), 0);
  assert.equal(await pagina.locator(".mision-peldanos").count(), 0);
  // El botón de la tonada: uno por pieza, con su nombre, y la pieza baila mientras suena.
  assert.equal(await pagina.getByRole("button", { name: /^Play the tune: / }).count(), 14);
  await pagina.getByRole("button", { name: "Play the tune: the kitten" }).click();
  await pagina.locator(".mision[data-sonando]").waitFor();
  await captura(pagina, "piezas-en-boceto", true);
  await cumple(pagina, "la muestra de las piezas");
  assert.deepEqual(errores, []);
});

test("el árbol de logros: cada pieza va a su ritmo, y los peldaños no dicen cuántos faltan", async () => {
  const { pagina, errores } = await abrir("/en/trove/missions", QUIETO, true);
  // Dos terminadas: el gatito (nueve etapas) y la estufa (cinco).
  await pagina.locator(".mision[data-completa]").first().waitFor();
  assert.equal(await pagina.locator(".mision[data-completa]").count(), 2);
  assert.equal(await pagina.locator('.mision[data-aspecto="5"]').count(), 2);
  // La montaña va en la cuarta: cuatro peldaños ganados y uno que late, sin decir cuántos quedan.
  const montana = pagina.locator(".mision", { hasText: "The mountain" }).first();
  assert.equal(await montana.locator(".mision-peldanos i[data-hecho]").count(), 4);
  assert.equal(await montana.locator(".mision-peldanos i[data-misterio]").count(), 1);
  assert.ok(await montana.getByText("4th form").isVisible());
  const gatito = pagina.locator(".mision", { hasText: "The kitten" }).first();
  assert.equal(await gatito.locator(".mision-peldanos i[data-hecho]").count(), 9);
  assert.equal(await gatito.locator(".mision-peldanos i[data-misterio]").count(), 0);
  // La misma segunda etapa se ve distinta en cada pieza: la bóveda ya es de papel y el perfume sigue a lápiz.
  assert.equal(await pagina.locator(".mision", { hasText: "The vault" }).first().getAttribute("data-aspecto"), "2");
  assert.equal(await pagina.locator(".mision", { hasText: "The perfume" }).first().getAttribute("data-aspecto"), "1");
  assert.doesNotMatch(await pagina.locator(".arbol").innerText(), /\bof \d|\bsteps? to [A-Z]|\bstage \d|\b(Sketch|Paper|Alive)\b/);
  assert.equal(await pagina.locator(".rama-emblema").count(), 5);
  assert.equal(await pagina.locator(".arbol-tronco").count(), 1);
  await captura(pagina, "arbol-de-logros", true);
  await cumple(pagina, "el árbol");
  const { pagina: celular } = await abrir("/es/trove/missions", CELULAR, true);
  await celular.locator(".mision[data-completa]").first().waitFor();
  await captura(celular, "arbol-en-el-celular", true);
  await cumple(celular, "el árbol en el celular");
  assert.deepEqual(errores, []);
});

test("después de votar entra el avatar del fan, y luego lo que ganó", async () => {
  // La muestra vive en la página de prueba de las fiestas, que abre solo para el admin (components/SoloElAdmin.tsx).
  const { pagina, errores } = await abrir("/en/parties", ESCRITORIO, "admin");
  const muestra = pagina.locator(".fiestas-momento");
  await muestra.getByRole("button", { name: "A piece grows" }).click();
  // Primero la fiesta sola; luego entra el avatar, y después el premio.
  assert.equal(await pagina.locator(".premio").count(), 0);
  await pagina.getByText("Whistling Parrot joins the party for Axolotl.").waitFor({ timeout: 4_000 });
  assert.equal(await pagina.locator(".premio").count(), 0);
  await pagina.locator(".premio").waitFor({ timeout: 6_000 });
  // No dice a qué llegó ni cuánto falta: el dibujo nuevo es la sorpresa.
  assert.ok(await pagina.getByText("The kitten changed!").isVisible());
  assert.doesNotMatch(await pagina.locator(".premio").innerText(), /steps? to|\bof \d/i);
  assert.equal(await pagina.locator(".premio .mision-dibujo[data-velada]").count(), 0);
  assert.ok(await pagina.getByText("New stamp in your Trophies: Which animal is the most amazing?").isVisible());
  await pagina.locator("canvas.fiesta-encima").waitFor({ state: "detached", timeout: 12_000 });
  await pagina.locator(".momento-muestra").scrollIntoViewIfNeeded();
  await captura(pagina, "momento-una-pieza-crece");
  await cumple(pagina, "el momento del fan");
  // Si no creció nada, no dice "no ganaste": enseña lo que falta.
  await muestra.getByRole("button", { name: "Almost there" }).click();
  await pagina.getByText("The bridge: It's about to change!").waitFor({ timeout: 8_000 });
  assert.equal(await pagina.locator(".premio progress").count(), 0);
  await captura(pagina, "momento-ya-casi");
  assert.deepEqual(errores, []);

  // Con las animaciones en pausa sale todo de una vez, sin fiesta.
  const { pagina: quieta } = await abrir("/en/parties", QUIETO, "admin");
  await quieta.locator(".fiestas-momento").getByRole("button", { name: "A piece is finished" }).click();
  await quieta.getByText("You finished it: the mountain!").waitFor({ timeout: 1_500 });
  // En la muestra la pieza terminada sale en sombra, sin contar en qué se convirtió (components/MomentoDeMuestra.tsx).
  assert.equal(await quieta.locator(".premio .mision-dibujo[data-velada]").count(), 2);
  assert.ok(await quieta.getByText("Whistling Parrot joins the party for Axolotl.").isVisible());
  assert.equal(await quieta.locator("canvas.fiesta-encima").count(), 0);
  await quieta.locator(".momento-muestra").scrollIntoViewIfNeeded();
  await captura(quieta, "momento-una-pieza-se-termina");
});

test("en la hoja del voto: el avatar abraza al favorito, y en la fila queda junto a su elección con las voces", async () => {
  const { pagina, errores } = await abrir("/en/topic/most-powerful", CELULAR, false);
  // Las voces: quienes hablaron por Merlín en los comentarios, no quienes votaron.
  const fila = pagina.locator(".arena-list li", { hasText: "Merlin" }).first();
  const voces = fila.locator("a.voces");
  await voces.waitFor();
  assert.equal(await voces.getAttribute("href"), "#comment-14");
  assert.equal(await voces.getAttribute("aria-label"), "2 fans speak up for Merlin: Merlin taught a king. Nobody tops that!");
  assert.equal(await pagina.locator("a.voces").count(), 1);
  assert.equal(await pagina.locator(".arena-yo").count(), 0);
  // Un voto de práctica (el sitio compilado sin clave de Xaman vota así).
  await fila.getByRole("button", { name: "Vote for Merlin" }).click();
  const hoja = pagina.locator("dialog[open]");
  await hoja.waitFor({ state: "visible" });
  const conectar = hoja.locator(".choices > button");
  if (await conectar.count()) await conectar.first().click();
  await hoja.locator("ul.choices button").first().click();
  await hoja.locator(".stamp").waitFor({ state: "visible", timeout: 20_000 });
  await hoja.getByText("You join the party for Merlin.").waitFor({ timeout: 3_000 });
  assert.ok(await hoja.locator(".momento-fan .avatar").isVisible());
  // Los votos de práctica no hacen crecer piezas, y la hoja lo dice en lugar de inventar un premio.
  await hoja.getByText("Practice votes don't grow pieces. A real vote does.").waitFor({ timeout: 3_000 });
  assert.equal(await hoja.locator(".premio").count(), 0);
  await captura(pagina, "momento-en-la-hoja-del-voto");
  await new AxeBuilder({ page: pagina }).include("dialog[open]").withTags(ETIQUETAS).analyze()
    .then((r) => assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), []));
  await hoja.getByRole("button", { name: "Close" }).last().click();
  // Su avatar queda pegado a su elección: solo en la fila donde votó.
  assert.equal(await pagina.locator(".arena-yo").count(), 1);
  assert.equal(await fila.locator(".arena-yo .avatar").count(), 1);
  await fila.scrollIntoViewIfNeeded();
  await captura(pagina, "avatar-y-voces-junto-al-favorito");
  await cumple(pagina, "el ranking con voces");
  assert.deepEqual(errores, []);
});

test("la mejor defensa va junto a su candidato, en lugar de las voces, y lleva al mensaje", async () => {
  const d = { thread_id: 8, lang: "en", author: "rCuartoFanXXXXXXXXXXXXXXXXXXXXXXXX", support: 4 };
  const defensas = [
    { ...d, candidate: "merlin", id: 12, kind: "comments", excerpt: "The original. Everyone else is a remix." },
    { ...d, candidate: "faust", id: 31, kind: "discussion", excerpt: `He came back. ${"And again. ".repeat(30)}` },
  ];
  for (const vista of [ESCRITORIO, CELULAR]) {
    const { pagina, errores } = await abrir("/en/topic/most-powerful", vista, false, defensas);
    const merlin = pagina.locator(".arena-list li", { hasText: "Merlin" }).first();
    await merlin.locator("a.defensa").waitFor();
    assert.match((await merlin.locator("a.defensa").innerText()).replace(/\s+/g, " "), /Best defense.*The original\. Everyone else is a remix\..*4 people reacted/);
    assert.equal(await merlin.locator("a.defensa").getAttribute("href"), "#comment-12");
    assert.equal(await merlin.locator("a.voces").count(), 0);
    // La de un hilo lleva a su conversación. Una larga se corta.
    const otra = pagina.locator(".arena-list li", { hasText: "Faust" }).first().locator("a.defensa");
    assert.equal(await otra.getAttribute("href"), "/en/jury-room/thread/8#m31");
    assert.ok((await otra.locator("q").innerText()).length < 130);
    await cumple(pagina, "la mejor defensa");
    assert.deepEqual(errores, []);
  }
});
