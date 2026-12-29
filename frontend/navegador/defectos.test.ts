// Defectos chicos de docs/DEFECTOS.md, comprobados en un navegador de verdad
// para que no vuelvan. Usa los datos de ejemplo y la wallet de práctica: nunca
// se pulsa el botón que paga.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { abrirMenu } from "./menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3283;
const SITIO = `http://127.0.0.1:${PUERTO}`;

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

async function en(ruta: string, opciones: BrowserContextOptions, prueba: (pagina: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...opciones });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(10_000);
  // Ya se respondió el aviso de medición: no tapa los botones.
  await pagina.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  try {
    await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    await prueba(pagina);
  } finally {
    await contexto.close();
  }
}

test("P11: el monto fuera de rango avisa mientras se escribe, sin pulsar nada", () => en("/en/contribute", {}, async (pagina) => {
  // El radio vive escondido dentro de su etiqueta: se elige como lo haría un dedo.
  await pagina.locator("label.amount").last().click();
  const campo = pagina.locator(".amount-field input");
  const aviso = pagina.locator(".amount-field .sheet-error");
  await campo.pressSequentially("500");
  assert.equal(await aviso.count(), 0);
  await campo.press("0");
  assert.equal(await aviso.innerText(), "The largest amount is 1,000 XRP.");
  assert.equal(await campo.getAttribute("aria-invalid"), "true");
  assert.ok((await campo.getAttribute("aria-describedby"))?.includes((await aviso.getAttribute("id"))!));
  // Al corregirlo se va, y camino de "0.5" no regaña.
  await campo.fill("0");
  assert.equal(await aviso.count(), 0);
  // Si se queda ahí, sí: avisa al salir del campo.
  await campo.blur();
  assert.equal(await aviso.innerText(), "The smallest amount is 0.1 XRP.");
  await campo.fill("0.5");
  assert.equal(await aviso.count(), 0);
  // Otro monto de la lista también lo quita.
  await campo.fill("5000");
  await pagina.locator("label.amount").first().click();
  assert.equal(await aviso.count(), 0);
}));

test("M2: una categoría dice cuántos temas tiene lo que hay dentro", () => en("/en/search?q=chariot", {}, async (pagina) => {
  const fila = pagina.locator("section[aria-labelledby=res-red] li", { hasText: "Great chariot races" });
  assert.match(await fila.innerText(), /Great chariot races.*3 topics/s);
}));

for (const width of [1440, 1280, 500, 390]) {
  test(`P12: la entrada de la portada nombra el ledger y no se sale a ${width} px`, () => en("/en", { viewport: { width, height: 900 } }, async (pagina) => {
    // Decía "on-chain" y la palabra se partía en dos renglones; desde el 28 de diciembre de 2026 dice "the ledger".
    // Que una palabra con guion no se parta lo vigila lib/frases.test.ts.
    assert.match(await pagina.locator(".hero .lead", { hasText: "every vote is written" }).innerText(), /written on the ledger for everyone to see/);
    // Y nada de esto ensancha la página.
    assert.ok(await pagina.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  }));
}

for (const width of [360, 412, 430, 600, 719]) {
  test(`el menú de la cabecera conserva su sitio en un celular de ${width} px, en un renglón y con el menú detrás de su botón`, () => en("/de", { viewport: { width, height: 800 }, isMobile: true, hasTouch: true }, async (pagina) => {
    const mide = () => pagina.evaluate(() => {
      const de = (s: string) => document.querySelector(`.site-header ${s}`)!.getBoundingClientRect();
      const boton = de(".menu-boton"), hoja = de(".menu-hoja");
      return { boton: Math.min(boton.width, boton.height), orilla: innerWidth - boton.right, alto: document.querySelector<HTMLElement>(".site-header")!.offsetHeight,
        hoja: hoja.width, cabe: hoja.left >= 0 && hoja.right <= innerWidth && hoja.bottom <= innerHeight, sobra: document.documentElement.scrollWidth - innerWidth };
    });
    const cerrado = await mide();
    assert.ok(cerrado.boton >= 44 && cerrado.orilla >= 0 && cerrado.orilla <= 20, `el botón: ${JSON.stringify(cerrado)}`);
    assert.ok(cerrado.alto <= 64, `la cabecera mide ${cerrado.alto} px`);
    assert.equal(cerrado.hoja, 0, "cerrado no se ve");
    await pagina.locator(".menu-boton").tap();
    await pagina.locator(".menu-hoja nav a").first().waitFor({ state: "visible" });
    const abierto = await mide();
    assert.ok(abierto.hoja >= 280 && abierto.cabe && abierto.sobra <= 0, `la hoja: ${JSON.stringify(abierto)}`);
  }));
}

test("M3: «Ver la despedida» baja la guirnalda y el papel", () => en("/es/identity", { reducedMotion: "no-preference" }, async (pagina) => {
  await pagina.getByRole("button", { name: "Ver la despedida" }).click();
  await pagina.locator("canvas.fiesta-encima").waitFor({ state: "attached" });
  // Con las animaciones en pausa no sale nada, a propósito, igual que las otras dos muestras.
}));

// Lo visto el 24 de diciembre: al pasar de inglés a español tardaba un poco en cargar. Eran dos
// descargas seguidas, la página y luego sus textos, y nada en pantalla decía que ya venía.
test("al cambiar de idioma se avisa al tocar, y la página y sus textos bajan a la vez", () => en(
  "/en/jury-room", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (pagina) => {
    // La página en español se detiene hasta que el navegador tenga los textos: si los pidiera
    // después, como antes, esta espera se acabaría sin ellos.
    let llegaronTextos = () => {};
    const textos = new Promise<string>((listo) => { llegaronTextos = () => listo("a la vez"); });
    pagina.on("response", (respuesta) => {
      if (!respuesta.url().includes("/_next/static/chunks/")) return;
      respuesta.text().then((js) => { if (js.includes("Elige un idioma")) llegaronTextos(); }, () => {});
    });
    let espera: Promise<string> | null = null;
    await pagina.route(/\/es\/jury-room\?.*_rsc=/, async (ruta) => {
      espera ??= Promise.race([textos, new Promise<string>((listo) => setTimeout(() => listo("después"), 6_000))]);
      await espera;
      await new Promise((listo) => setTimeout(listo, 400));
      await ruta.continue();
    });
    await abrirMenu(pagina);
    await pagina.locator("details.idioma summary").click();
    const espanol = pagina.locator("details.idioma").getByRole("link", { name: "Español" });
    await espanol.click();
    await espanol.getByText("Switching…").waitFor();
    await pagina.getByRole("heading", { level: 1, name: "Sala del jurado" }).waitFor();
    assert.equal(await espera, "a la vez", "los textos esperaron a que llegara la página");
    assert.equal(await pagina.locator("html").getAttribute("lang"), "es");
    assert.equal(await pagina.getByText("Cambiando…").count(), 0, "el aviso no se quitó");
  }));
