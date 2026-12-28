// La accesibilidad en un navegador de verdad (docs/ACCESIBILIDAD.md).
//
// compilado/accesibilidad.test.ts pasa axe sobre el HTML que manda el servidor,
// sin navegador. Esta prueba abre el sitio compilado en Chromium (con
// Playwright) y revisa lo que solo existe ya pintado:
//
// - el contraste de los colores pintados (la regla color-contrast de axe),
// - las gráficas ya dibujadas,
// - la hoja de voto abierta y el menú de idioma desplegado,
// - el tamaño de los toques en un celular,
// - el aviso que pide permiso para contar visitas (docs/MEDICION.md),
// - el teclado: el primer Tab llega a "Saltar al contenido", Escape cierra la
//   hoja del voto y el foco vuelve al botón que la abrió.
//
// Corre después de `npm run build`, con `npm run test:navegador`. Necesita
// Chromium de Playwright (`npx playwright install chromium`); en GitHub lo
// instala el paso de la prueba.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { entrarComoAdmin } from "./admin.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3189;
const SITIO = `http://127.0.0.1:${PUERTO}`;

/** Las reglas que se revisan: WCAG 2.2 A y AA y las buenas prácticas de axe. */
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/** Páginas que se revisan pintadas en una pantalla de computadora. */
export const PAGINAS_ESCRITORIO: readonly string[] = [
  "/es",
  "/en",
  "/ja",
  "/es/topic/most-powerful",
  "/en/topic/best-dessert",
  "/es/topic/best-dessert-es",
  "/es/galaxy",
  "/en/galaxy?at=topic:1",
  "/es/search?q=mago",
  "/en/search?q=mrlin",
  "/es/jury-room",
  "/en/archive",
  "/es/trove",
  "/en/trove/missions",
  "/es/trove/missions",
  "/en/trove/trophies",
  "/es/trove/comments",
  "/es/contact",
  "/es/guide/wallet",
  "/es/agents",
  "/es/contribute",
  "/en/grand-ribbon",
  "/en/parties",
  "/es/animations",
  "/en/theater",
  "/en/help",
  "/en/privacy",
  "/en/alpha",
  "/es/alpha",
];

/** Páginas que se revisan en la pantalla de un celular. */
export const PAGINAS_CELULAR: readonly string[] = [
  "/es",
  "/es/topic/most-powerful",
  "/es/jury-room",
  "/es/galaxy",
  "/en/archive",
  "/en/alpha",
];

/**
 * Las páginas de muestra abren solo para el admin (components/SoloElAdmin.tsx). Estas dos se revisan
 * con la muestra pintada, entrando como admin; cada una dice aquí algo que solo pinta su muestra.
 * /en/theater se revisa sin entrar: es lo que ve todo el que no es admin, la página de "no existe".
 */
const MUESTRAS: Record<string, string> = { "/en/parties": ".fiestas-voto", "/es/animations": ".escenas canvas" };

const RANKING = "/es/topic/most-powerful";

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};

type Falla = { regla: string; impacto: string; ayuda: string; donde: string[] };

const enPalabras = (fallas: Falla[]) =>
  fallas.map((f) => `- [${f.impacto}] ${f.regla}: ${f.ayuda}\n    ${f.donde.join("\n    ")}`).join("\n");

/** Pasa axe a la página tal como está pintada (o solo a una parte de ella). */
async function revisar(pagina: Page, dentroDe?: string): Promise<Falla[]> {
  let axe = new AxeBuilder({ page: pagina }).withTags(ETIQUETAS);
  if (dentroDe) axe = axe.include(dentroDe);
  const r = await axe.analyze();
  return r.violations.map((v) => ({
    regla: v.id, impacto: v.impact ?? "?", ayuda: v.help,
    donde: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")}${n.failureSummary ? ` (${n.failureSummary.split("\n").slice(1).join(" ").trim()})` : ""}`),
  }));
}

/** Abre una página y espera a que termine de cargar y de dibujar las gráficas. */
async function abrir(navegador: Browser, ruta: string, opciones: BrowserContextOptions): Promise<Page> {
  const contexto = await navegador.newContext({ ...opciones, locale: ruta.split("/")[1] });
  if (MUESTRAS[ruta]) await entrarComoAdmin(contexto);
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, `${ruta} no respondió 200`);
  if (MUESTRAS[ruta]) await pagina.locator(MUESTRAS[ruta]).first().waitFor({ state: "attached" });
  // Las gráficas se dibujan en el navegador después de cargar.
  await pagina.waitForTimeout(800);
  return pagina;
}

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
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
      if ((await fetch(`${SITIO}/es`, { redirect: "manual" })).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) {
      throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    }
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  servidor?.kill();
});

for (const ruta of PAGINAS_ESCRITORIO) {
  test(`${ruta} en computadora: cumple WCAG 2.2 AA ya pintada`, async () => {
    const pagina = await abrir(navegador!, ruta, ESCRITORIO);
    try {
      const fallas = await revisar(pagina);
      assert.equal(fallas.length, 0, `axe encontró problemas en ${ruta}:\n${enPalabras(fallas)}`);
    } finally {
      await pagina.context().close();
    }
  });
}

for (const ruta of PAGINAS_CELULAR) {
  test(`${ruta} en celular: cumple WCAG 2.2 AA, toques incluidos`, async () => {
    const pagina = await abrir(navegador!, ruta, CELULAR);
    try {
      const fallas = await revisar(pagina);
      assert.equal(fallas.length, 0, `axe encontró problemas en ${ruta} (celular):\n${enPalabras(fallas)}`);
    } finally {
      await pagina.context().close();
    }
  });
}

test("el primer Tab llega a «Saltar al contenido» y lleva al contenido", async () => {
  const pagina = await abrir(navegador!, RANKING, ESCRITORIO);
  try {
    await pagina.keyboard.press("Tab");
    const primero = await pagina.evaluate(() => {
      const a = document.activeElement as HTMLAnchorElement | null;
      return { clase: a?.className ?? "", destino: a?.getAttribute("href") ?? "" };
    });
    assert.match(primero.clase, /\bskip\b/, "el primer Tab no llegó al enlace para saltar al contenido");
    assert.equal(primero.destino, "#contenido");
    await pagina.keyboard.press("Enter");
    await pagina.waitForTimeout(200);
    assert.ok(pagina.url().endsWith("#contenido"));
  } finally {
    await pagina.context().close();
  }
});

test("la hoja de voto abierta cumple WCAG 2.2 AA y se maneja con teclado", async () => {
  const pagina = await abrir(navegador!, RANKING, ESCRITORIO);
  try {
    const boton = pagina.locator('button[aria-haspopup="dialog"][aria-label^="Votar por"]').first();
    await boton.focus();
    await pagina.keyboard.press("Enter");
    const hoja = pagina.locator("dialog[open]");
    await hoja.waitFor({ state: "visible", timeout: 5000 });
    await pagina.waitForTimeout(400);

    // El foco queda dentro de la hoja.
    const dentro = await pagina.evaluate(() => !!document.activeElement?.closest("dialog[open]"));
    assert.ok(dentro, "al abrir la hoja, el foco no quedó dentro de ella");

    const fallas = await revisar(pagina, "dialog[open]");
    assert.equal(fallas.length, 0, `axe encontró problemas en la hoja de voto:\n${enPalabras(fallas)}`);

    // Escape la cierra y el foco vuelve al botón que la abrió.
    await pagina.keyboard.press("Escape");
    await hoja.waitFor({ state: "detached", timeout: 5000 }).catch(() => undefined);
    assert.equal(await pagina.locator("dialog[open]").count(), 0, "Escape no cerró la hoja de voto");
    const devuelto = await boton.evaluate((b) => b === document.activeElement);
    assert.ok(devuelto, "al cerrar la hoja, el foco no volvió al botón Votar");
  } finally {
    await pagina.context().close();
  }
});

test("el menú de idioma desplegado cumple WCAG 2.2 AA", async () => {
  const pagina = await abrir(navegador!, "/es", ESCRITORIO);
  try {
    await pagina.locator("details.idioma summary").first().click();
    await pagina.locator("details.idioma[open] .idioma-lista").first().waitFor({ state: "visible", timeout: 5000 });
    const fallas = await revisar(pagina, "details.idioma[open]");
    assert.equal(fallas.length, 0, `axe encontró problemas en el menú de idioma:\n${enPalabras(fallas)}`);
  } finally {
    await pagina.context().close();
  }
});

test("el aviso de medición cumple WCAG 2.2 AA y su respuesta se recuerda", async () => {
  const pagina = await abrir(navegador!, "/es", ESCRITORIO);
  try {
    const aviso = pagina.locator("section.aviso-medicion");
    await aviso.waitFor({ state: "visible", timeout: 5000 });
    const fallas = await revisar(pagina, "section.aviso-medicion");
    assert.equal(fallas.length, 0, `axe encontró problemas en el aviso de medición:\n${enPalabras(fallas)}`);
    await aviso.locator("button.secondary").click();
    await aviso.waitFor({ state: "detached", timeout: 5000 });
    assert.equal(await pagina.evaluate(() => localStorage.getItem("vr_medicion")), "no");
    await pagina.reload({ waitUntil: "networkidle" });
    await pagina.waitForTimeout(500);
    assert.equal(await pagina.locator("section.aviso-medicion").count(), 0, "el aviso volvió después de decir que no");
  } finally {
    await pagina.context().close();
  }
});

test("las sugerencias del buscador se recorren con el teclado y cumplen WCAG 2.2 AA", async () => {
  const pagina = await abrir(navegador!, "/en/search", ESCRITORIO);
  try {
    const campo = pagina.locator("#buscar-grande");
    await campo.fill("mrlin"); // con un error de dedo
    const opcion = pagina.locator("[role=option]").first();
    await opcion.waitFor();
    assert.match(await opcion.innerText(), /Merlin/);
    assert.equal(await campo.getAttribute("aria-expanded"), "true");
    await pagina.keyboard.press("ArrowDown");
    assert.equal(await campo.getAttribute("aria-activedescendant"), await opcion.getAttribute("id"));
    const fallas = await revisar(pagina);
    assert.equal(fallas.length, 0, `axe encontró problemas con las sugerencias abiertas:\n${enPalabras(fallas)}`);
    // Escape cierra la lista sin borrar lo escrito; abajo la vuelve a abrir.
    await pagina.keyboard.press("Escape");
    assert.equal(await campo.getAttribute("aria-expanded"), "false");
    assert.equal(await campo.inputValue(), "mrlin");
    await pagina.keyboard.press("ArrowDown");
    await pagina.keyboard.press("Enter");
    await pagina.waitForURL(/\/en\/(r|galaxy)/);
  } finally {
    await pagina.context().close();
  }
});

test("la galaxia se recorre: buscar, filtrar, volver, y la dirección vieja sigue sirviendo", async () => {
  const pagina = await abrir(navegador!, "/en/network", ESCRITORIO);
  try {
    assert.ok(pagina.url().endsWith("/en/galaxy"), "la dirección anterior no llevó a la nueva");
    await pagina.locator("#buscar-mapa").fill("wizrds"); // con un error de dedo
    await pagina.locator(".mapa [role=option]").first().click();
    await pagina.waitForURL(/\/en\/galaxy\?at=node:/);
    await pagina.locator(".mapa-ficha").waitFor();
    const lista = pagina.locator(".edges > li");
    const antes = await lista.count();
    const filtro = pagina.locator(".mapa-filtros button[aria-pressed=true]").first();
    await filtro.click();
    await pagina.waitForURL(/show=/);
    await pagina.waitForFunction((n) => document.querySelectorAll(".edges > li").length < n, antes);
    // Acercar y ver todo: los botones dicen en qué estado están.
    const [acercar, alejar, todo] = await pagina.locator(".mapa-controles button").all();
    assert.equal(await alejar.isDisabled(), true);
    await acercar.click();
    await pagina.waitForFunction(() => !document.querySelector<HTMLButtonElement>(".mapa-controles button:nth-child(2)")!.disabled);
    await todo.click();
    await pagina.waitForFunction(() => document.querySelector<HTMLButtonElement>(".mapa-controles button:nth-child(2)")!.disabled);
    await pagina.goBack();
    await pagina.waitForFunction((n) => document.querySelectorAll(".edges > li").length === n, antes);
  } finally {
    await pagina.context().close();
  }
});

// Lo visto el 24 de diciembre: el mapa no llevaba a votar. Desde un candidato solo se llegaba al buscador.
for (const [nombre, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`del mapa se llega a votar por un candidato en dos toques, con cualquier filtro (${nombre})`, async () => {
    const pagina = await abrir(navegador!, "/en/galaxy", opciones);
    try {
      await pagina.locator("#buscar-mapa").fill("merlin");
      await pagina.locator(".mapa [role=option]").first().click();
      await pagina.waitForURL(/\/en\/galaxy\?at=node:/);
      await pagina.goto(`${pagina.url()}&show=category`);
      const votar = pagina.locator(".mapa-boletas a").first();
      assert.match(await votar.innerText(), /^Vote: /);
      const fallas = await revisar(pagina, ".mapa-ficha");
      assert.equal(fallas.length, 0, enPalabras(fallas));
      await votar.click();
      await pagina.waitForURL(/\/en\/topic\/[^/]+#votar-titulo$/);
      await pagina.locator("#votar-titulo").waitFor();
      // Lo que importa es tener a la vista un botón para votar, sin bajar por la página.
      const alturas = () => pagina.locator(".arena-list button").evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)));
      const alto = pagina.viewportSize()!.height;
      const aLaVista = async () => (await alturas()).some((y) => y >= 0 && y < alto - 44);
      for (let i = 0; i < 25 && !(await aLaVista()); i++) await pagina.waitForTimeout(200);
      assert.ok(await aLaVista(), `ningún botón para votar a la vista: ${await alturas()} en una pantalla de ${alto}`);
    } finally {
      await pagina.context().close();
    }
  });
}

// Decisión del 28 de diciembre de 2026 (docs/ACCESIBILIDAD.md, "Links that leave the site"): todo enlace
// a otro sitio abre en otra pestaña, lo dice en su nombre y no le cuenta al otro sitio de dónde viene la
// persona. Los avisos son los de cada diccionario (compartir.nuevaPestana).
const AVISOS: Record<string, string> = {
  en: "opens in a new tab", es: "se abre en otra pestaña", pt: "abre em outra aba",
  de: "öffnet sich in einem neuen Tab", ja: "新しいタブで開きます", ko: "새 탭에서 열려요",
};

test("un enlace del pie, uno de una página legal y el de Contacto salen en otra pestaña y lo avisan", async () => {
  const casos = [
    { ruta: "/en", dentro: "footer", nombre: /Runs on XRP Ledger.*On the test network \(Testnet\) \(opens in a new tab\)$/, href: "https://xrpl.org" },
    { ruta: "/en/help", dentro: "main", nombre: /^Xaman's official help \(opens in a new tab\)$/, href: "https://help.xaman.app" },
    { ruta: "/es/contact", dentro: "main", nombre: /^cómo avisar \(se abre en otra pestaña\)$/, href: "https://github.com/CuevazaArt/voteRanking/security/policy" },
  ];
  for (const caso of casos) {
    const pagina = await abrir(navegador!, caso.ruta, ESCRITORIO);
    try {
      // El nombre con que lo anuncia un lector de pantalla lleva el aviso.
      const enlace = pagina.locator(caso.dentro).getByRole("link", { name: caso.nombre }).first();
      assert.equal(await enlace.getAttribute("href"), caso.href, caso.ruta);
      assert.equal(await enlace.getAttribute("target"), "_blank", caso.ruta);
      assert.equal(await enlace.getAttribute("rel"), "noopener noreferrer", caso.ruta);
    } finally {
      await pagina.context().close();
    }
  }
});

test("al tocar un enlace del pie se abre otra pestaña y la página se queda donde estaba", async () => {
  const pagina = await abrir(navegador!, "/en/topic/most-powerful", ESCRITORIO);
  try {
    const contexto = pagina.context();
    // El otro sitio no se abre de verdad: se contesta en su lugar.
    await contexto.route("https://xrpl.org/**", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<title>XRPL</title>" }));
    const [otra] = await Promise.all([contexto.waitForEvent("page"), pagina.locator("footer a.indicativo").first().click()]);
    await otra.waitForLoadState();
    assert.equal(new URL(otra.url()).hostname, "xrpl.org");
    // La otra página no recibe esta pestaña ni sabe de dónde viene la persona.
    assert.deepEqual(await otra.evaluate(() => [window.opener === null, document.referrer]), [true, ""]);
    assert.ok(pagina.url().endsWith("/en/topic/most-powerful"), "la página del voto se fue");
    assert.equal(contexto.pages().length, 2);
  } finally {
    await pagina.context().close();
  }
});

// En los seis idiomas, ningún enlace a otro sitio queda sin su otra pestaña, su rel y su aviso.
for (const ruta of ["/en", "/es/contact", "/pt/help", "/de/terms", "/ja/privacy", "/ko/guide/wallet"]) {
  test(`${ruta}: todos sus enlaces a otro sitio abren otra pestaña y lo avisan en su idioma`, async () => {
    const pagina = await abrir(navegador!, ruta, ESCRITORIO);
    try {
      const fuera = await pagina.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
        .filter((a) => /^https?:$/.test(a.protocol) && a.host !== location.host)
        .map((a) => ({ href: a.href, target: a.target, rel: a.rel, nombre: a.getAttribute("aria-label") ?? a.textContent ?? "" })));
      // Los tres indicativos del pie salen en todas las páginas.
      assert.ok(fuera.length >= 3, `${ruta}: ${fuera.length} enlaces a otro sitio`);
      const aviso = `(${AVISOS[ruta.split("/")[1]]})`;
      const sueltos = fuera.filter((a) => a.target !== "_blank" || a.rel !== "noopener noreferrer" || !a.nombre.trimEnd().endsWith(aviso));
      assert.deepEqual(sueltos, [], ruta);
      const fallas = await revisar(pagina);
      assert.equal(fallas.length, 0, `axe encontró problemas en ${ruta}:\n${enPalabras(fallas)}`);
    } finally {
      await pagina.context().close();
    }
  });
}
