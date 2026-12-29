// Compartir en un toque, en un navegador de verdad (docs/COMPARTIR.md).
//
// Chromium sin pantalla no trae el menú de compartir del sistema: la prueba
// pone uno de mentira que apunta lo que recibe. Así se comprueba lo que de
// verdad se le entrega al teléfono (imagen, texto y enlace de vuelta) y qué
// pasa donde el navegador no puede. Lo que no se prueba aquí es el menú de un
// teléfono real ni cómo recibe cada aplicación lo compartido.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada pantalla.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3191;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = "/en/topic/most-powerful";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CAPTURAS = process.env.CAPTURAS;

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

type Compartido = { texto: string; url: string; archivos: { nombre: string; tipo: string; peso: number }[] };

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
  // La primera tarjeta tarda más, porque el servidor carga lo que dibuja. El sitio
  // la espera 2.5 segundos y después comparte sin imagen: en un equipo cargado la
  // prueba medía eso, no el botón.
  await (await fetch(`${SITIO}${RANKING}/image`)).arrayBuffer();
});

after(async () => {
  await navegador?.close();
  servidor?.kill();
});

/** Un menú de compartir de mentira. `falla`: el error con que responde (un nombre de DOMException). */
async function abrir(ruta: string, opciones: BrowserContextOptions, menu: { archivos: boolean; falla?: string } | null): Promise<Page> {
  const contexto = await navegador!.newContext({ ...opciones, locale: ruta.split("/")[1], permissions: ["clipboard-read", "clipboard-write"] });
  const pagina = await contexto.newPage();
  // Ya se respondió el aviso de medición: no tapa los botones.
  await pagina.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  await pagina.addInitScript((m) => {
    const compartido: unknown[] = [];
    Object.assign(window, { compartido });
    const poner = (nombre: string, valor: unknown) =>
      Object.defineProperty(Navigator.prototype, nombre, { value: valor, configurable: true, writable: true });
    if (!m) { poner("share", undefined); poner("canShare", undefined); return; }
    poner("canShare", (d: ShareData) => !d.files || m.archivos);
    poner("share", async (d: ShareData) => {
      if (m.falla) throw new DOMException("de mentira", m.falla);
      compartido.push({
        texto: d.text ?? "", url: d.url ?? "",
        archivos: (d.files ?? []).map((f) => ({ nombre: f.name, tipo: f.type, peso: f.size })),
      });
    });
  }, menu);
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  return pagina;
}

const compartido = (pagina: Page) =>
  pagina.evaluate(() => (window as unknown as { compartido: Compartido[] }).compartido);

async function captura(pagina: Page, nombre: string, completa = false) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await pagina.screenshot({ path: join(CAPTURAS, `${nombre}.png`), fullPage: completa });
}

async function sinFallas(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), []);
}

const rapido = (pagina: Page) => pagina.locator(".ranking-head .compartir-boton");

test("en el celular, un toque comparte la imagen con el texto y el enlace de vuelta", async () => {
  const pagina = await abrir(RANKING, CELULAR, { archivos: true });
  try {
    await rapido(pagina).scrollIntoViewIfNeeded();
    await captura(pagina, "celular-ranking");
    await rapido(pagina).tap();
    await pagina.waitForFunction(() => (window as unknown as { compartido: unknown[] }).compartido.length > 0, null, { timeout: 8000 });
    const [c] = await compartido(pagina);
    assert.equal(c.archivos.length, 1, "no viajó la imagen");
    assert.equal(c.archivos[0].tipo, "image/png");
    assert.ok(c.archivos[0].peso > 5_000);
    assert.ok(c.texto.endsWith(`${SITIO}${RANKING}?via=menu`), c.texto);
    assert.equal(await pagina.locator("dialog[open]").count(), 0, "no debía abrir la hoja");
    await sinFallas(pagina, ".ranking-head");
  } finally {
    await pagina.context().close();
  }
});

test("en el celular, las redes siguen a un toque, en «Más formas de compartir»", async () => {
  const pagina = await abrir(RANKING, CELULAR, { archivos: true });
  try {
    await pagina.locator(".ranking-head .compartir-rapido .link-button").tap();
    const hoja = pagina.locator("dialog[open]");
    await hoja.waitFor({ state: "visible" });
    await pagina.waitForTimeout(400);
    assert.equal(await hoja.locator("a.red").count(), 7);
    // Cada red sale del sitio: otra pestaña, sin decir de dónde viene la persona, y lo avisa en su nombre.
    assert.deepEqual(
      await hoja.locator("a.red").evaluateAll((redes) => redes.map((a) => [a.getAttribute("target"), a.getAttribute("rel"), a.className,
        /^Share on .+ \(opens in a new tab\)$/.test(a.getAttribute("aria-label") ?? "")].join(" | "))),
      Array(7).fill("_blank | noopener noreferrer | red | true"),
    );
    assert.equal(await hoja.locator('[data-estado="proximamente"]').count(), 3);
    await captura(pagina, "celular-hoja");
    await sinFallas(pagina, "dialog[open]");
  } finally {
    await pagina.context().close();
  }
});

test("si el navegador no acepta imágenes, comparte el enlace; si el menú falla, abre las redes", async () => {
  const sinImagen = await abrir(RANKING, CELULAR, { archivos: false });
  try {
    await rapido(sinImagen).tap();
    await sinImagen.waitForFunction(() => (window as unknown as { compartido: unknown[] }).compartido.length > 0);
    const [c] = await compartido(sinImagen);
    assert.deepEqual(c.archivos, []);
    assert.equal(c.url, `${SITIO}${RANKING}?via=menu`);
  } finally {
    await sinImagen.context().close();
  }
  const roto = await abrir(RANKING, CELULAR, { archivos: false, falla: "DataError" });
  try {
    await rapido(roto).tap();
    await roto.locator("dialog[open] a.red").first().waitFor({ state: "visible", timeout: 5000 });
  } finally {
    await roto.context().close();
  }
  const cerrado = await abrir(RANKING, CELULAR, { archivos: false, falla: "AbortError" });
  try {
    await rapido(cerrado).tap();
    await cerrado.waitForTimeout(500);
    assert.equal(await cerrado.locator("dialog[open]").count(), 0, "cerrar el menú no debe insistir");
  } finally {
    await cerrado.context().close();
  }
});

test("en la computadora, copia el enlace, lo dice y ofrece las redes", async () => {
  const pagina = await abrir(RANKING, ESCRITORIO, null);
  try {
    await captura(pagina, "computadora-ranking");
    await rapido(pagina).focus();
    await pagina.keyboard.press("Enter");
    const hoja = pagina.locator("dialog[open]");
    await hoja.waitFor({ state: "visible" });
    await hoja.getByText("Link copied").waitFor({ state: "visible", timeout: 5000 });
    assert.equal(await pagina.evaluate(() => navigator.clipboard.readText()), `${SITIO}${RANKING}?via=enlace`);
    // La imagen se puede guardar para publicarla desde otra aplicación.
    const guardar = hoja.locator("a[download]");
    assert.equal(await guardar.getAttribute("href"), `${RANKING}/image`);
    assert.equal(await guardar.getAttribute("download"), "voteranking-most-powerful.png");
    await pagina.waitForTimeout(400);
    await captura(pagina, "computadora-hoja");
    await sinFallas(pagina, "dialog[open]");
    await pagina.keyboard.press("Escape");
    assert.ok(await rapido(pagina).evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
  } finally {
    await pagina.context().close();
  }
});

test("cada fila cabe con Votar a la derecha, y a un candidato se le comparte desde su hoja", async () => {
  const pagina = await abrir(RANKING, ESCRITORIO, null);
  try {
    const fila = pagina.locator(".arena-list li").first();
    // En ningún ancho se sale un texto de su fila, se esconde el botón ni el nombre pasa de dos renglones.
    for (const ancho of [1280, 820, 760, 640, 390, 320]) {
      await pagina.setViewportSize({ width: ancho, height: 900 });
      await fila.scrollIntoViewIfNeeded();
      assert.equal(await fila.getByRole("button", { name: /^Vote for/ }).isVisible(), true, `falta el botón a ${ancho} px`);
      const mal = await pagina.evaluate(() => [...document.querySelectorAll<HTMLElement>(".arena-list li")]
        .filter((li) => li.scrollWidth > li.clientWidth + 1
          || li.querySelector<HTMLElement>(".arena-name")!.offsetHeight > 56).map((li) => li.innerText));
      assert.deepEqual(mal, [], `las filas no caben a ${ancho} px`);
      await captura(pagina, `filas-${ancho}`);
    }
    // Compartir a alguien ya no se repite en cada fila: vive en su hoja, con su nombre.
    assert.equal(await fila.getByRole("button").count(), 1);
    await fila.getByRole("button").click();
    const hoja = pagina.locator("dialog.sheet[open]");
    await hoja.locator(".juntos").getByRole("button", { name: "Share" }).click();
    await pagina.locator("dialog[open]").nth(1).waitFor({ state: "visible" });
  } finally {
    await pagina.context().close();
  }
});

test("al confirmarse un voto, compartir lleva la imagen del voto y su texto corto", async () => {
  const pagina = await abrir(RANKING, CELULAR, { archivos: true });
  try {
    await pagina.locator('.arena-list button[aria-label^="Vote for"]').first().tap();
    const hoja = pagina.locator("dialog[open]");
    await hoja.locator(".choices > button").tap(); // conecta la wallet de práctica
    await hoja.locator("ul.choices button").first().tap();
    await hoja.locator(".sigue").waitFor({ state: "visible", timeout: 10_000 });
    // Un solo botón, el de "Lo que sigue": las redes ya no se repiten debajo (docs/PUERTAS.md).
    assert.equal(await hoja.locator(".compartir-propios").count(), 0);
    const compartir = hoja.locator(".sigue").getByRole("button", { name: "Share", exact: true });
    await compartir.scrollIntoViewIfNeeded();
    await pagina.waitForTimeout(600);
    await captura(pagina, "celular-voto-confirmado");
    await compartir.tap();
    await pagina.waitForFunction(() => (window as unknown as { compartido: unknown[] }).compartido.length > 0, null, { timeout: 8000 });
    const [c] = await compartido(pagina);
    assert.match(c.texto, /^I back .+\. Who's with me\? http:\/\/127\.0\.0\.1:\d+\/en\/vote\/most-powerful\/[a-z-]+\?via=menu$/);
    assert.equal(c.archivos[0]?.tipo, "image/png");
    await sinFallas(pagina, "dialog[open]");

    // Trove: compartir también desde ahí, y nada de explorador con un voto de práctica.
    await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
    await pagina.locator(".my-tools .compartir-boton").first().waitFor({ state: "visible", timeout: 10_000 });
    assert.equal(await pagina.locator(".voto-en-cadena").count(), 0);
    await captura(pagina, "celular-mis-votos", true);
    await sinFallas(pagina, ".my-list");
  } finally {
    await pagina.context().close();
  }
});

for (const [nombre, ruta] of [["guia", "/en/guide/wallet"], ["contacto", "/en/contact"], ["mapa", "/en/galaxy"]] as const) {
  test(`${ruta} en celular y en computadora no se desborda`, async () => {
    for (const [tamano, opciones] of [["celular", CELULAR], ["computadora", ESCRITORIO]] as const) {
      const pagina = await abrir(ruta, opciones, tamano === "celular" ? { archivos: true } : null);
      try {
        const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(sobra <= 1, `${ruta} se desborda ${sobra} px en ${tamano}`);
        await captura(pagina, `${tamano}-${nombre}`, nombre === "guia");
      } finally {
        await pagina.context().close();
      }
    }
  });
}

for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
  test(`/${idioma}: el lema cabe en la portada, también en un celular angosto`, async () => {
    const pagina = await abrir(`/${idioma}`, CELULAR, null);
    try {
      for (const ancho of [390, 320]) {
        await pagina.setViewportSize({ width: ancho, height: 844 });
        // Con la letra del sitio y la pantalla ya en su medida: recién cambiada, a veces se medía a medio camino.
        await pagina.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
        });
        const medida = await pagina.locator("h1#titulo").evaluate((h) => ({
          renglones: Math.round(h.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(h).lineHeight)),
          sobra: h.scrollWidth - h.clientWidth,
        }));
        // Dos renglones grandes. En japonés y coreano la letra es la del sistema: se le deja uno más.
        const tope = idioma === "ja" || idioma === "ko" ? 3 : 2;
        assert.ok(medida.sobra <= 1 && medida.renglones >= 2 && medida.renglones <= tope, `${ancho} px: ${JSON.stringify(medida)}`);
        await captura(pagina, `lema-${idioma}-${ancho}`);
      }
    } finally {
      await pagina.context().close();
    }
  });
}
