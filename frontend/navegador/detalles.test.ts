// Los detalles que quedaron de la última revisión del sitio, en un navegador de verdad: la barra y la
// elección guardada en el idioma de la página, cada pestaña con su tema, las secciones que se piden al
// llegar (su lugar y su aviso) y el foco y el desplazamiento de las hojas. Corre contra el sitio
// compilado, sin lector: lo que se le pide desde la página lo contesta esta prueba.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3467;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CAPTURAS = process.env.CAPTURAS;

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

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

/** Una puerta: las respuestas esperan hasta que se abre. */
function puerta() {
  let abrir = () => {};
  const espera = new Promise<void>((listo) => { abrir = listo; });
  return { abrir, espera };
}

const COMENTARIOS = {
  topic: { galaxy: "wizards", slug: "most-powerful", title: "x" }, thread_id: null, hidden: false, locked: false, open: true, count: 0, more: false,
  max_length: 1000, replies: true, candidates: ["merlin", "faust"].map((candidate) => ({ candidate })), comments: [],
};
const CICLO = {
  topic: { stage: "voting" }, current_round: null, rounds: [], proposals: [], next_new_member_round_at: "2027-03-01T00:00:00Z",
  rules: { proposal_days: 14, curation_days: 7 },
};

async function visita(opciones: BrowserContextOptions, { espera, caido }: { espera?: Promise<void>; caido?: () => boolean } = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") return route.fulfill({ json: { member: null } });
    await espera;
    if (caido?.()) return route.fulfill({ status: 503, json: { error: "no_server", detail: "" } });
    if (camino.endsWith("/comments")) return route.fulfill({ json: COMENTARIOS });
    if (camino.endsWith("/cycle")) return route.fulfill({ json: CICLO });
    if (camino === "threads") return route.fulfill({ json: [] });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const pagina = await contexto.newPage();
  const ir = (ruta: string, p: Page = pagina) => p.goto(`${SITIO}${ruta}`, { waitUntil: "load" });
  return { contexto, pagina, ir };
}

/** El lector contesta el nombre del tema y sus candidatos en el idioma que se le pide, cuando se abre la puerta. */
async function lector(pagina: Page, espera: Promise<void>) {
  await pagina.route(/\/topics\/most-powerful(\/info)?\?/, async (route) => {
    const url = new URL(route.request().url());
    const es = url.searchParams.get("lang") === "es";
    await espera;
    const json = url.pathname.endsWith("/info")
      ? { galaxy: "wizards", topic: "most-powerful", title: es ? "¿Qué mago es el más poderoso?" : "Which wizard is the most powerful?", seasons: [] }
      : [{ candidate: "merlin", name: es ? "Merlín" : "Merlin", votes: 0 }];
    return route.fulfill({ json, headers: { "access-control-allow-origin": "*" } });
  });
}

async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/detalles-${nombre}.png`, scale: "css" });
}

test("la barra no pinta los nombres del idioma anterior: espera los de esta página", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  const { abrir, espera } = puerta();
  try {
    await ir("/en/vote/most-powerful/merlin");
    await pagina.locator(".barra-voto .barra-dice").getByText("Merlin").waitFor();
    await lector(pagina, espera);
    await ir("/es/fans");
    await pagina.waitForTimeout(600);
    assert.equal((await pagina.locator(".barra-voto").innerText()).trim(), "", "todavía sin nombres");
    abrir();
    await pagina.locator(".barra-voto .barra-dice").getByText("Merlín").waitFor();
    assert.match(await pagina.locator(".barra-voto").innerText(), /mago/i);
  } finally {
    await contexto.close();
  }
});

test("si los nombres no llegan, la barra queda como estaba", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  try {
    await ir("/en/vote/most-powerful/merlin");
    await pagina.locator(".barra-voto .barra-dice").getByText("Merlin").waitFor();
    await ir("/es/fans"); // sin lector
    await pagina.locator(".barra-voto .barra-dice").getByText("Merlin").waitFor();
  } finally {
    await contexto.close();
  }
});

test("cada pestaña sigue con su tema aunque se abra otro en la de al lado", async () => {
  const { contexto, pagina, ir } = await visita(ESCRITORIO);
  try {
    await ir("/en/vote/most-powerful/merlin");
    const dice = pagina.locator(".barra-voto .barra-dice");
    await dice.getByText("Merlin").waitFor();
    const otra = await contexto.newPage();
    await ir("/en/vote/most-powerful/faust", otra);
    await otra.locator(".barra-voto .barra-dice").getByText("Faust").waitFor();
    await pagina.waitForTimeout(400);
    assert.match(await dice.innerText(), /Merlin/);
    // Una pestaña nueva toma lo más reciente.
    const nueva = await contexto.newPage();
    await ir("/en/fans", nueva);
    await nueva.locator(".barra-voto .barra-dice").getByText("Faust").waitFor();
  } finally {
    await contexto.close();
  }
});

test("la barra invita a abrir una conversación a quien llega por primera vez", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  try {
    await ir("/en/fans");
    await pagina.locator(".barra-jurado").getByText("Start a conversation").waitFor();
  } finally {
    await contexto.close();
  }
});

for (const [donde, opciones] of [["celular", CELULAR], ["computadora", ESCRITORIO]] as const) {
  test(`las secciones que llegan tarde guardan su lugar, en ${donde}`, async () => {
    const { abrir, espera } = puerta();
    const { contexto, pagina, ir } = await visita(opciones, { espera });
    try {
      await ir("/en/topic/most-powerful");
      await pagina.locator("section.comments.en-camino").waitFor();
      const pie = () => pagina.evaluate(() => Math.round(document.querySelector("footer")!.getBoundingClientRect().top + scrollY));
      const antes = await pie();
      await pagina.locator("section.comments").scrollIntoViewIfNeeded();
      await captura(pagina, `en-camino-${donde}`);
      abrir();
      await pagina.locator("section.comments:not(.en-camino)").waitFor();
      await pagina.locator("section.talk:not(.en-camino)").waitFor();
      const corrido = Math.abs((await pie()) - antes);
      assert.ok(corrido <= 60, `el pie se corrió ${corrido} px`);
    } finally {
      await contexto.close();
    }
  });
}

test("si el servidor no contesta, los comentarios lo dicen y se pueden pedir otra vez", async () => {
  let caido = true;
  const { contexto, pagina, ir } = await visita(CELULAR, { caido: () => caido });
  try {
    await ir("/en/topic/most-powerful");
    const seccion = pagina.locator("section.comments");
    await seccion.getByText("The server isn't responding right now.").waitFor();
    await seccion.scrollIntoViewIfNeeded();
    await captura(pagina, "comentarios-sin-servidor");
    caido = false;
    await seccion.getByRole("button", { name: "Try again" }).tap();
    await seccion.getByText("No comments yet.").waitFor();
  } finally {
    await contexto.close();
  }
});

test("al quitar la elección el foco se queda en la mesa, y con una hoja abierta no se mueve lo de atrás", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  try {
    await ir("/en/topic/most-powerful");
    await pagina.getByRole("button", { name: "Vote for Merlin" }).first().tap();
    await pagina.locator("dialog.sheet[open]").waitFor();
    assert.equal(await pagina.evaluate(() => getComputedStyle(document.documentElement).overflowY), "hidden");
    await pagina.keyboard.press("Escape");
    await pagina.locator("dialog.sheet[open]").waitFor({ state: "detached" });
    assert.notEqual(await pagina.evaluate(() => getComputedStyle(document.documentElement).overflowY), "hidden");
    await pagina.getByRole("button", { name: "Remove my pick" }).tap();
    await pagina.waitForFunction(() => document.activeElement?.id === "votar-titulo");
  } finally {
    await contexto.close();
  }
});

test("la elección guardada en otro idioma se lee en el de esta página", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  const { abrir, espera } = puerta();
  try {
    await ir("/en/topic/most-powerful");
    await pagina.getByRole("button", { name: "Vote for Merlin" }).first().tap();
    await pagina.locator("dialog.sheet[open]").waitFor();
    await lector(pagina, espera);
    abrir();
    await ir("/es");
    const recordada = pagina.locator(".eleccion-recordada");
    await recordada.getByText("Merlín").waitFor();
    assert.match(await recordada.innerText(), /¿Qué mago es el más poderoso\?/);
  } finally {
    await contexto.close();
  }
});

test("sin respuesta del servidor, las páginas que pueden estar apagadas no cuentan lo que hay ahí", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  try {
    for (const ruta of ["agents-league", "agents-league/guide", "agents-league/my-agent", "agents-league/team", "agents-league/agent/1", "agents-league/topic/x", "clean-count/1"]) {
      await ir(`/en/${ruta}`);
      await pagina.getByRole("heading", { name: "We couldn't load this page" }).waitFor();
      assert.doesNotMatch(await pagina.locator("main").innerText(), /league|agent|unmasked|count/i, ruta);
    }
  } finally {
    await contexto.close();
  }
});
