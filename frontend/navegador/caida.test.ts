// Lo que ve un visitante del sitio publicado cuando el lector no contesta y no
// hay copia guardada (lib/lectorCaido.ts): la página lo dice en su idioma, con
// la cabecera en su lugar y un botón para reintentar. Nunca el catálogo de
// ejemplo, que trae personajes que no son del proyecto, ni un "no existe".
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3299;
const SITIO = `http://127.0.0.1:${PUERTO}`;

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  // VERCEL=1 es lo que distingue al sitio publicado; el lector apunta a un puerto donde nadie escucha.
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, VERCEL: "1", NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      // La ayuda no lee del lector: contesta aunque esté caído.
      if ((await fetch(`${SITIO}/en/help`, { redirect: "manual" })).status < 500) break;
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

async function en(ruta: string, prueba: (pagina: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(10_000);
  await pagina.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  try {
    await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    await prueba(pagina);
  } finally {
    await contexto.close();
  }
}

test("un tema con el lector caído dice que no se pudo cargar, no que no existe ni enseña el catálogo de ejemplo", () =>
  en("/en/topic/most-fascinating-planet", async (pagina) => {
    await pagina.getByRole("heading", { level: 1, name: "We couldn't load this page" }).waitFor();
    assert.equal(await pagina.getByText("We couldn't find that page").count(), 0, "no es una página que no existe");
    const todo = await pagina.locator("body").innerText();
    assert.doesNotMatch(todo, /Gandalf|Merlin|Godzilla|Dumbledore/, "ningún personaje del catálogo de ejemplo");
    // La página sigue siendo el sitio: cabecera con su menú, y dos salidas.
    assert.ok(await pagina.getByRole("banner").count(), "la cabecera sigue en su lugar");
    await pagina.getByRole("button", { name: "Try again" }).waitFor();
    assert.equal(await pagina.getByRole("link", { name: "Back to the home page" }).getAttribute("href"), "/en");
    assert.equal(await pagina.title(), "We couldn't load this page · voteRanking");
  }));

test("lo dice en el idioma de la dirección", () =>
  en("/es/galaxy", async (pagina) => {
    await pagina.getByRole("heading", { level: 1, name: "No pudimos cargar esta página" }).waitFor();
    assert.equal(await pagina.getByRole("link", { name: "Volver a la portada" }).getAttribute("href"), "/es");
  }));

test("una página que no lee del lector sigue abriendo igual", () =>
  en("/en/help", async (pagina) => {
    await pagina.getByRole("heading", { level: 1, name: "Help" }).waitFor();
  }));
