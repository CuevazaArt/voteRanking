// Quien llega por primera vez a una dirección sin idioma la ve en el de su
// navegador, y desde que usa el botón manda lo que eligió (docs/IDIOMAS.md).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { abrirMenu } from "./menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3367;
// Con "localhost": es el nombre con que Next contesta el salto, y así la cookie del botón es del mismo sitio.
const SITIO = `http://localhost:${PUERTO}`;

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO)], {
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

/** Una persona que nunca ha entrado, con su navegador en ese idioma. */
async function visita(locale: string, prueba: (pagina: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(15_000);
  try {
    await prueba(pagina);
  } finally {
    await contexto.close();
  }
}

const enPagina = async (pagina: Page, ruta: string, idioma: string) => {
  assert.equal(new URL(pagina.url()).pathname, ruta);
  assert.equal(await pagina.locator("html").getAttribute("lang"), idioma);
};

test("la primera visita abre en el idioma del navegador y el botón manda desde entonces", () =>
  visita("es-MX", async (pagina) => {
    await pagina.goto(SITIO, { waitUntil: "networkidle" });
    await enPagina(pagina, "/es", "es");
    // Adivinar no deja nada guardado.
    assert.deepEqual((await pagina.context().cookies()).filter((c) => c.name === "vr-idioma"), []);
    await abrirMenu(pagina);
    await pagina.locator("details.idioma summary").click();
    await pagina.locator("details.idioma a", { hasText: "English" }).click();
    await pagina.waitForURL((u) => u.pathname === "/en");
    await pagina.goto(SITIO, { waitUntil: "networkidle" });
    await enPagina(pagina, "/en", "en");
  }));

test("con un idioma que no tenemos, la primera visita abre en inglés", () =>
  visita("fr-FR", async (pagina) => {
    await pagina.goto(`${SITIO}/help`, { waitUntil: "networkidle" });
    await enPagina(pagina, "/en/help", "en");
  }));
