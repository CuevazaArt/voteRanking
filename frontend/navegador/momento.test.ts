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
import { muestra, type Misiones, type Pieza } from "../lib/misiones/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3207;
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
const RANKING = { community: "wizards", community_name: "Wizards", ranking: "most-powerful", title: "Which wizard is the most powerful?" };

/** Una estantería con piezas en todas las etapas, para ver el árbol entero. */
function estanteria(): Misiones {
  const etapas: Record<string, number> = {
    evolve: 5, arrive: 4, complete: 3, open: 2, climb: 3, repair: 1, build: 0, distill: 2, help: 0, fill: 4, cook: 5,
  };
  return {
    pieces: muestra(0).map((p): Pieza => {
      const stage = etapas[p.piece];
      if (stage === undefined) return { ...p, state: p.state === "soon" ? "soon" : "locked", stage: 0, steps: 0 };
      return {
        ...p, state: "open", stage, steps: stage * 2,
        next: stage < 5 ? { stage: stage + 1, at: stage * 2 + 3, missing: 3 } : null,
        reached: stage ? [{ stage, at: "2026-12-20T00:00:00Z", ranking: RANKING }] : [],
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
  ranking: { community: "wizards", slug: "most-powerful", title: RANKING.title }, thread_id: 7, hidden: false, locked: false, open: true,
  count: 4, more: false, max_length: 500, replies: true,
  candidates: ["merlin", "gandalf", "dumbledore", "rincewind", "zatanna"].map((candidate) => ({ candidate })),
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

async function abrir(ruta: string, opciones: BrowserContextOptions, dentro: boolean) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return route.fulfill({ json: { member: dentro ? { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: false } : null } });
    }
    if (camino === "account/missions" && dentro) return route.fulfill({ json: estanteria() });
    if (camino === "rankings/wizards/most-powerful/comments" && route.request().method() === "GET") return route.fulfill({ json: COMENTARIOS });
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

test("las trece piezas se ven en sus cinco etapas, y cada una toca su tonada", async () => {
  const { pagina, errores } = await abrir("/en/missions", QUIETO, false);
  // La tira del gatito enseña las cinco etapas de un vistazo.
  assert.deepEqual(await pagina.locator(".mision-cinco .mision-dibujo").evaluateAll((l) => l.map((e) => e.getAttribute("data-etapa"))), ["1", "2", "3", "4", "5"]);
  for (const [i, etapa] of ["Sketch", "Paper", "Color", "Alive", "Party"].entries()) {
    await pagina.getByRole("radio", { name: etapa }).check();
    assert.equal(await pagina.locator(`.mision .mision-dibujo[data-etapa="${i + 1}"]`).count(), 13);
    // Cada etapa trae más dibujo que la anterior.
    await captura(pagina, `piezas-${i + 1}-${etapa.toLowerCase()}`, true);
  }
  // El boceto es solo lápiz; la fiesta se mueve.
  await pagina.getByRole("radio", { name: "Sketch" }).check();
  assert.equal(await pagina.locator(".mision .mision-dibujo path[fill]:not([fill='none'])").count(), 0);
  await pagina.getByRole("radio", { name: "Party" }).check();
  assert.ok(await pagina.locator(".mision .mision-dibujo path[class^='mision-']").count() > 60);
  // El botón de la tonada: uno por pieza, con su nombre, y la pieza baila mientras suena.
  assert.equal(await pagina.getByRole("button", { name: /^Play the tune: / }).count(), 13);
  await pagina.getByRole("button", { name: "Play the tune: the kitten" }).click();
  await pagina.locator(".mision[data-sonando]").waitFor();
  await cumple(pagina, "la muestra de las piezas");
  assert.deepEqual(errores, []);
});

test("el árbol de logros: pedestales, peldaños y ramas maduran con cada pieza", async () => {
  const { pagina, errores } = await abrir("/en/missions", QUIETO, true);
  await pagina.locator('.mision[data-etapa="5"]').first().waitFor();
  // Los peldaños dicen la etapa: la montaña va en la cuarta.
  const montana = pagina.locator(".mision", { hasText: "The mountain" }).first();
  assert.equal(await montana.locator(".mision-peldanos i[data-hecho]").count(), 4);
  assert.equal(await pagina.locator(".rama-emblema").count(), 4);
  assert.equal(await pagina.locator(".arbol-tronco").count(), 1);
  await captura(pagina, "arbol-de-logros", true);
  await cumple(pagina, "el árbol");
  const { pagina: celular } = await abrir("/es/missions", CELULAR, true);
  await celular.locator('.mision[data-etapa="5"]').first().waitFor();
  await captura(celular, "arbol-en-el-celular", true);
  await cumple(celular, "el árbol en el celular");
  assert.deepEqual(errores, []);
});

test("después de votar entra el avatar del fan, y luego lo que ganó", async () => {
  const { pagina, errores } = await abrir("/en/parties", ESCRITORIO, false);
  const muestra = pagina.locator(".fiestas-momento");
  await muestra.getByRole("button", { name: "A piece grows" }).click();
  // Primero la fiesta sola; luego entra el avatar, y después el premio.
  assert.equal(await pagina.locator(".premio").count(), 0);
  await pagina.getByText("Whistling Parrot joins the party for Axolotl.").waitFor({ timeout: 4_000 });
  assert.equal(await pagina.locator(".premio").count(), 0);
  await pagina.locator(".premio").waitFor({ timeout: 6_000 });
  assert.ok(await pagina.getByText("The kitten grew: now it's Color.").isVisible());
  assert.ok(await pagina.getByText("7 steps to Alive").isVisible());
  assert.ok(await pagina.getByText("New stamp on your shelf: Which animal is the most amazing?").isVisible());
  await pagina.locator("canvas.fiesta-encima").waitFor({ state: "detached", timeout: 12_000 });
  await pagina.locator(".momento-muestra").scrollIntoViewIfNeeded();
  await captura(pagina, "momento-una-pieza-crece");
  await cumple(pagina, "el momento del fan");
  // Si no creció nada, no dice "no ganaste": enseña lo que falta.
  await muestra.getByRole("button", { name: "Almost there" }).click();
  await pagina.getByText("The bridge: 1 step to Color.").waitFor({ timeout: 8_000 });
  await captura(pagina, "momento-ya-casi");
  assert.deepEqual(errores, []);

  // Con las animaciones en pausa sale todo de una vez, sin fiesta.
  const { pagina: quieta } = await abrir("/en/parties", QUIETO, false);
  await quieta.locator(".fiestas-momento").getByRole("button", { name: "A piece is finished" }).click();
  await quieta.getByText("You finished it: the mountain!").waitFor({ timeout: 1_500 });
  assert.ok(await quieta.getByText("Whistling Parrot joins the party for Axolotl.").isVisible());
  assert.equal(await quieta.locator("canvas.fiesta-encima").count(), 0);
  await quieta.locator(".momento-muestra").scrollIntoViewIfNeeded();
  await captura(quieta, "momento-una-pieza-se-termina");
});

test("en la hoja del voto: el avatar abraza al favorito, y en la fila queda junto a su elección con las voces", async () => {
  const { pagina, errores } = await abrir("/en/r/wizards/most-powerful", CELULAR, false);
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
