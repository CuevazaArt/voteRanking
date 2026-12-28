// El ícono en el teléfono, el engranaje y la hoja de Ajustes en un navegador de
// verdad (docs/EN_EL_CELULAR.md): que el teléfono encuentre el manifiesto, que el
// engranaje quepa en la cabecera del celular y abra Ajustes, lo que ve cada
// aparato para poner el ícono, que la invitación salga una sola vez, después de
// un voto que cuenta, y que «Guardar y salir» cierre la hoja y lo confirme. Corre contra el sitio compilado, sin lector: los votos son
// de práctica. El aviso del navegador de que puede instalar (`beforeinstallprompt`)
// se hace aquí, de mentira: el Chromium de las pruebas no instala nada. La lógica
// ya la revisa lib/instalar.test.ts. En GitHub guarda capturas (CAPTURAS).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { EN } from "../lib/i18n/en.ts";
import { ES } from "../lib/i18n/es.ts";
import { CLAVE_DE_LA_INVITACION, GUION_DE_INSTALAR, manifiesto, RUTA_DEL_MANIFIESTO } from "../lib/instalar.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3373;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const CAPTURAS = process.env.CAPTURAS;
const T = EN.ajustes;
const C = EN.cabecera;
/** Lo que espera la invitación a que todo esté en calma (components/Instalar.tsx), y un poco más. */
const CALMA = 2_600;
const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";

async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/ajustes-${nombre}.png`, scale: "css" });
}

type Mundo = {
  /** Con la cuenta abierta. */
  dentro?: boolean;
  /** El navegador avisa que puede poner el ícono, y esto contesta la persona cuando él pregunta. */
  aviso?: "accepted" | "dismissed";
  /** Lo que este navegador recuerda de la invitación al llegar. */
  invitacion?: "toca" | "vista";
  /** La página corre desde su ícono. */
  desdeElIcono?: boolean;
};

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

async function visita(opciones: BrowserContextOptions, mundo: Mundo = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return route.fulfill({ json: { member: mundo.dentro ? { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: false } : null } });
    }
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(({ aviso, invitacion, desdeElIcono, clave }) => {
    localStorage.setItem("vr_medicion", "no");
    // Solo la primera vez: lo que la página guarde después, se queda.
    if (invitacion && !sessionStorage.getItem("puesta")) { localStorage.setItem(clave, invitacion); sessionStorage.setItem("puesta", "1"); }
    if (desdeElIcono) Object.defineProperty(Navigator.prototype, "standalone", { value: true, configurable: true });
    if (!aviso) return;
    // El aviso de mentira: llega cuando la página ya cargó, como el de verdad, y apunta cuántas veces se usó.
    const ventana = window as unknown as { preguntado: number };
    ventana.preguntado = 0;
    window.addEventListener("load", () => {
      const e = new Event("beforeinstallprompt", { cancelable: true });
      Object.assign(e, { prompt: async () => { ventana.preguntado += 1; }, userChoice: Promise.resolve({ outcome: aviso }) });
      window.dispatchEvent(e);
    });
  }, { aviso: mundo.aviso, invitacion: mundo.invitacion, desdeElIcono: mundo.desdeElIcono, clave: CLAVE_DE_LA_INVITACION });
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const ir = async (ruta: string) => {
    const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    assert.equal(res?.status(), 200, ruta);
  };
  return { contexto, pagina, errores, ir };
}

const engranaje = (p: Page) => p.locator(".site-header .ajustes-boton");
const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const invitacion = (p: Page) => p.locator(".invitacion-icono");
const guardada = (p: Page) => p.evaluate((clave) => localStorage.getItem(clave), CLAVE_DE_LA_INVITACION);
/** Sin animaciones no hay que esperar, pero las letras y las imágenes llegan un instante después. */
const quieta = (p: Page) => p.waitForTimeout(350);

async function sinFallas(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], contexto);
}

async function abrirAjustes(p: Page) {
  await engranaje(p).click();
  await hoja(p).getByRole("heading", { level: 2, name: T.titulo }).waitFor();
  await quieta(p);
}

async function laHojaCumple(p: Page, contexto: string) {
  const sobra = await hoja(p).last().evaluate((d) => d.scrollWidth - d.clientWidth);
  assert.ok(sobra <= 0, `${contexto}: la hoja se sale ${sobra} px de lado`);
  await sinFallas(p, "dialog.sheet[open]", contexto);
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

test("el teléfono encuentra el manifiesto y sus íconos, sin pasar por el idioma", async () => {
  const res = await fetch(`${SITIO}${RUTA_DEL_MANIFIESTO}`, { redirect: "manual" });
  assert.equal(res.status, 200, "el manifiesto no se manda a una página con idioma");
  assert.match(res.headers.get("content-type") ?? "", /application\/manifest\+json/);
  const leido = await res.json() as { icons: { src: string }[]; start_url: string };
  assert.deepEqual(leido, JSON.parse(JSON.stringify(manifiesto(EN.sitio.descripcion))));
  for (const icono of leido.icons) {
    const r = await fetch(`${SITIO}${icono.src}`, { redirect: "manual" });
    assert.equal(r.status, 200, icono.src);
    assert.equal(r.headers.get("content-type"), "image/png", icono.src);
  }
  // Quien abre desde el ícono llega a su idioma.
  const inicio = await fetch(`${SITIO}${leido.start_url}`, { redirect: "manual", headers: { "accept-language": "es-MX,es;q=0.9" } });
  assert.equal(inicio.status, 307);
  assert.match(inicio.headers.get("location") ?? "", /\/es$/);

  // Cada página lo anuncia una vez, guarda el aviso del navegador desde <head> y le dice su nombre al iPhone.
  const html = await (await fetch(`${SITIO}/ja`)).text();
  assert.equal(html.match(/<link rel="manifest"/g)?.length, 1);
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest"/);
  const guion = `<script>${GUION_DE_INSTALAR}</script>`;
  assert.ok(html.includes(guion), "el guion no llegó tal cual");
  assert.ok(html.indexOf(guion) < html.indexOf("<body"), "el guion va en <head>");
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="voteRanking"/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png"/);
});

test("en el celular, el engranaje cabe en el primer renglón y abre Ajustes con todo en su lugar", async () => {
  const { contexto, pagina, errores, ir } = await visita(CELULAR);
  try {
    await ir("/en");
    assert.equal(await engranaje(pagina).getAttribute("aria-label"), T.abrir);
    // Junto al idioma, en el renglón del nombre, también en un celular angosto.
    for (const width of [390, 360, 320]) {
      await pagina.setViewportSize({ width, height: 844 });
      await quieta(pagina);
      const mide = await pagina.evaluate(() => {
        const de = (s: string) => document.querySelector(`.site-header ${s}`)!.getBoundingClientRect();
        const [e, i, n, menu] = [de(".ajustes-boton"), de(".idioma summary"), de(".brand"), de("nav")];
        return {
          ancho: e.width, alto: e.height, derecha: e.right, conElIdioma: Math.abs((e.top + e.bottom) / 2 - (i.top + i.bottom) / 2),
          enElRenglonDelNombre: e.top < n.bottom && e.bottom > n.top, menuAbajo: menu.top >= n.bottom - 1, menu: menu.width,
          cabecera: document.querySelector<HTMLElement>(".site-header")!.offsetHeight,
          sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      assert.ok(mide.ancho >= 43.5 && mide.alto >= 43.5, `${width}: el engranaje mide ${mide.ancho} por ${mide.alto} px`);
      assert.ok(mide.conElIdioma <= 1.5 && mide.enElRenglonDelNombre, `${width}: el engranaje no quedó junto al idioma ${JSON.stringify(mide)}`);
      assert.ok(mide.derecha <= width + 0.5 && mide.sobra <= 0, `${width}: se sale de lado ${JSON.stringify(mide)}`);
      assert.ok(mide.menuAbajo && mide.menu >= 50 && mide.cabecera <= 112, `${width}: la cabecera dejó de tener dos renglones ${JSON.stringify(mide)}`);
      if (width === 320) await captura(pagina, "02-engranaje-en-320");
    }
    await pagina.setViewportSize({ width: 390, height: 844 });
    await quieta(pagina);
    await captura(pagina, "01-engranaje-en-la-cabecera");
    await sinFallas(pagina, ".site-header", "la cabecera con el engranaje");

    // Sin aviso del navegador, en un celular: se dice dónde está en su menú.
    await abrirAjustes(pagina);
    const h = hoja(pagina);
    await h.getByRole("heading", { level: 3, name: T.icono.titulo }).waitFor();
    assert.ok(await h.getByText(T.icono.menu).isVisible());
    assert.equal(await h.getByRole("button", { name: T.icono.boton }).count(), 0);
    await captura(pagina, "03-ajustes-en-el-celular");
    await laHojaCumple(pagina, "Ajustes en el celular");

    // El sonido y las animaciones dicen lo mismo aquí que en la cabecera.
    const sonido = h.getByRole("switch", { name: C.sonido });
    assert.equal(await sonido.getAttribute("aria-checked"), "true");
    await sonido.click();
    await h.getByText(C.sonidoApagado).waitFor();
    assert.equal(await sonido.getAttribute("aria-checked"), "false");
    assert.equal(await pagina.locator(".site-header .sound-toggle").getAttribute("aria-pressed"), "false");
    // Este celular pide menos movimiento: el sitio empezó en pausa.
    const animaciones = h.getByRole("switch", { name: C.animaciones });
    assert.equal(await animaciones.getAttribute("aria-checked"), "false");
    await animaciones.click();
    await h.getByText(C.animacionesEnMarcha).waitFor();
    assert.equal(await pagina.evaluate(() => document.documentElement.getAttribute("data-animaciones")), "activas");
    await animaciones.click();
    await h.getByText(C.animacionesEnPausa).waitFor();
    assert.equal(await animaciones.getAttribute("aria-checked"), "false");

    // Escape la cierra y el foco vuelve al engranaje.
    await pagina.keyboard.press("Escape");
    await hoja(pagina).waitFor({ state: "detached" });
    assert.ok(await engranaje(pagina).evaluate((e) => document.activeElement === e), "el foco vuelve al engranaje");

    // Los seis idiomas, cada uno en su lengua. Elegir uno lleva a la misma página y cierra la hoja.
    await abrirAjustes(pagina);
    const idiomas = hoja(pagina).locator(".ajustes-idiomas a");
    assert.equal(await idiomas.count(), 6);
    assert.equal(await hoja(pagina).locator('.ajustes-idiomas a[aria-current="true"]').getAttribute("hreflang"), "en");
    await hoja(pagina).locator('.ajustes-idiomas a[hreflang="es"]').click();
    await pagina.waitForURL(/\/es$/);
    await hoja(pagina).waitFor({ state: "detached" });
    assert.equal(await engranaje(pagina).getAttribute("aria-label"), ES.ajustes.abrir);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("donde el navegador deja, un toque pone el ícono", async () => {
  const { contexto, pagina, errores, ir } = await visita(CELULAR, { aviso: "accepted" });
  try {
    await ir("/en");
    await abrirAjustes(pagina);
    const boton = hoja(pagina).getByRole("button", { name: T.icono.boton });
    await boton.waitFor();
    assert.equal(await hoja(pagina).getByText(T.icono.menu).count(), 0);
    await captura(pagina, "04-android-un-toque");
    await laHojaCumple(pagina, "Ajustes con el botón");
    await boton.click();
    await hoja(pagina).getByText(T.icono.puesta).waitFor();
    assert.equal(await pagina.evaluate(() => (window as unknown as { preguntado: number }).preguntado), 1, "el teléfono preguntó una vez");
    // El aviso sirve una vez: el botón se va, y ya no hace falta invitarle.
    assert.equal(await boton.count(), 0);
    assert.equal(await guardada(pagina), "vista");
    await quieta(pagina);
    await captura(pagina, "05-android-icono-puesto");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("si la persona le dice que no al teléfono, la opción sigue ahí", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR, { aviso: "dismissed" });
  try {
    await ir("/en");
    await abrirAjustes(pagina);
    await hoja(pagina).getByRole("button", { name: T.icono.boton }).click();
    await hoja(pagina).getByText(T.icono.cancelada).waitFor();
    assert.ok(await hoja(pagina).getByText(T.icono.menu).isVisible(), "queda el camino del menú");
    assert.equal(await guardada(pagina), null);
  } finally {
    await contexto.close();
  }
});

test("en iPhone se enseñan los dos pasos dibujados, y no se invita sola", async () => {
  const { contexto, pagina, errores, ir } = await visita({ ...CELULAR, userAgent: IPHONE }, { invitacion: "toca" });
  try {
    await ir("/en");
    await abrirAjustes(pagina);
    const h = hoja(pagina);
    await h.getByRole("heading", { level: 4, name: T.icono.iphone.titulo }).waitFor();
    const pasos = h.locator(".pasos-del-icono li");
    assert.equal(await pasos.count(), 2);
    assert.equal((await pasos.nth(0).innerText()).trim(), T.icono.iphone.compartir);
    assert.equal((await pasos.nth(1).innerText()).trim(), T.icono.iphone.agregar);
    assert.equal(await pasos.locator("svg.paso-dibujo").count(), 2);
    assert.ok(await h.getByText(T.icono.iphone.nota).isVisible());
    assert.equal(await h.getByRole("button", { name: T.icono.boton }).count(), 0);
    await captura(pagina, "06-iphone-dos-pasos");
    await laHojaCumple(pagina, "Ajustes en iPhone");
    await pagina.keyboard.press("Escape");
    // Aunque ya votó, en iPhone la invitación no sale por su cuenta (lib/instalar.ts, FORMAS_QUE_INVITAN).
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0);
    assert.equal(await guardada(pagina), "toca");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("abierta desde su ícono, no se ofrece ponerlo otra vez", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR, { desdeElIcono: true, aviso: "accepted", invitacion: "toca" });
  try {
    await ir("/en");
    await abrirAjustes(pagina);
    await hoja(pagina).getByText(T.icono.yaPuesta).waitFor();
    assert.equal(await hoja(pagina).getByRole("button", { name: T.icono.boton }).count(), 0);
    await captura(pagina, "07-desde-el-icono");
    await pagina.keyboard.press("Escape");
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0);
  } finally {
    await contexto.close();
  }
});

test("la invitación sale una sola vez, después de un voto que cuenta, y un toque pone el ícono", async () => {
  const { contexto, pagina, errores, ir } = await visita(CELULAR, { aviso: "accepted" });
  const t = ES.ajustes;
  try {
    // Como en navegador/barra.test.ts: tocar a alguien lo deja cargado en la barra, y de ahí se vota con la wallet de práctica.
    await ir("/es/vote/most-powerful/merlin");
    await ir("/es/fans");
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0, "antes de votar no se invita");
    assert.equal(await guardada(pagina), null);

    await pagina.locator(".barra .barra-voto").tap();
    await hoja(pagina).locator(".choices > button").tap();
    await hoja(pagina).locator("ul.choices button").first().tap();
    await hoja(pagina).locator(".sigue button.destello").waitFor({ timeout: 25_000 });
    await pagina.keyboard.press("Escape");
    await pagina.locator(".barra .destello").first().waitFor();
    // El voto ya cuenta y quedó apuntado, pero la guía está señalando su paso: la invitación espera.
    assert.equal(await guardada(pagina), "toca");
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0, "no se encima a la guía de después de votar");

    // En la siguiente página, ya en calma, sale. No se lleva el foco ni tapa la barra.
    await ir("/es/fans");
    await invitacion(pagina).waitFor({ timeout: 10_000 });
    assert.equal(await guardada(pagina), "vista", "queda apuntado que ya se le invitó");
    await quieta(pagina);
    await captura(pagina, "08-la-invitacion");
    const mide = await pagina.evaluate(() => {
      const i = document.querySelector(".invitacion-icono")!.getBoundingClientRect(), b = document.querySelector("nav.barra")!.getBoundingClientRect();
      return { izquierda: i.left, derecha: i.right, abajo: i.bottom, barra: b.top, foco: document.activeElement?.closest(".invitacion-icono") !== null };
    });
    assert.ok(mide.izquierda >= 0 && mide.derecha <= 390.5 && mide.abajo <= mide.barra, `la invitación no cabe encima de la barra ${JSON.stringify(mide)}`);
    assert.ok(!mide.foco, "no se lleva el foco");
    for (const boton of await invitacion(pagina).locator("button").all()) {
      const c = (await boton.boundingBox())!;
      assert.ok(c.height >= 43.5 && c.width >= 43.5, `un botón de ${c.width} por ${c.height} px`);
    }
    await sinFallas(pagina, ".invitacion-icono", "la invitación");

    await invitacion(pagina).getByRole("button", { name: t.icono.boton }).tap();
    await invitacion(pagina).getByText(t.icono.puesta).waitFor();
    assert.equal(await pagina.evaluate(() => (window as unknown as { preguntado: number }).preguntado), 1);
    await quieta(pagina);
    await captura(pagina, "09-la-invitacion-icono-puesto");

    // Y no vuelve, ni en otra página ni con otro voto.
    await ir("/es/fans");
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0, "no vuelve a salir");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("«Ahora no» la quita para siempre, y Ajustes la sigue ofreciendo", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR, { aviso: "accepted", invitacion: "toca" });
  try {
    await ir("/en");
    await invitacion(pagina).waitFor({ timeout: 10_000 });
    await invitacion(pagina).getByRole("button", { name: T.invitacion.no }).tap();
    await invitacion(pagina).waitFor({ state: "detached" });
    assert.equal(await pagina.evaluate(() => (window as unknown as { preguntado: number }).preguntado), 0);
    await ir("/en/fans");
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0);
    await abrirAjustes(pagina);
    assert.ok(await hoja(pagina).getByRole("button", { name: T.icono.boton }).isVisible());
  } finally {
    await contexto.close();
  }
});

test("en la computadora no se invita, pero Ajustes tiene su engranaje y, con la cuenta abierta, lleva a ella", async () => {
  const { contexto, pagina, errores, ir } = await visita(ESCRITORIO, { aviso: "accepted", invitacion: "toca", dentro: true });
  try {
    await ir("/en");
    await pagina.waitForTimeout(CALMA);
    assert.equal(await invitacion(pagina).count(), 0, "la invitación es solo para el celular");
    assert.equal(await guardada(pagina), "toca");
    await sinFallas(pagina, ".site-header", "la cabecera de la computadora");
    await engranaje(pagina).focus();
    await pagina.keyboard.press("Enter");
    await hoja(pagina).getByRole("heading", { level: 2, name: T.titulo }).waitFor();
    await quieta(pagina);
    await captura(pagina, "10-ajustes-en-la-computadora");
    await laHojaCumple(pagina, "Ajustes en la computadora");
    // La cuenta no se repite aquí: se abre su hoja, la de siempre.
    await hoja(pagina).getByRole("button", { name: T.cuenta.abrir }).click();
    await pagina.locator("dialog.account-sheet[open]").waitFor();
    assert.equal(await pagina.locator("dialog.sheet[open]").count(), 1, "queda abierta solo la hoja de la cuenta");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("sin la cuenta abierta, Ajustes no ofrece abrirla", async () => {
  const { contexto, pagina, ir } = await visita(ESCRITORIO);
  try {
    await ir("/en");
    await abrirAjustes(pagina);
    assert.equal(await hoja(pagina).getByRole("button", { name: T.cuenta.abrir }).count(), 0);
    // En una computadora sin aviso, se dice que esto es para el teléfono.
    assert.ok(await hoja(pagina).getByText(T.icono.otroAparato).isVisible());
  } finally {
    await contexto.close();
  }
});

test("«Guardar y salir» está siempre a la vista, cierra la hoja, lo confirma y lo elegido sigue ahí", async () => {
  // Un celular bajito: la hoja no cabe entera y hay que deslizarla.
  const { contexto, pagina, errores, ir } = await visita({ ...CELULAR, viewport: { width: 390, height: 640 } });
  try {
    await ir("/en");
    await abrirAjustes(pagina);
    const h = hoja(pagina);
    const guardar = h.getByRole("button", { name: T.guardar.boton });
    const pie = h.locator(".ajustes-pie");
    // Sin deslizar nada, el botón ya se ve entero, pegado al pie, y mide lo que pide un pulgar.
    const sobra = await h.evaluate((d) => d.scrollHeight - d.clientHeight);
    assert.ok(sobra > 0, "esta prueba necesita una hoja que no quepa entera");
    const caja = (await guardar.boundingBox())!;
    assert.ok(caja.y >= 0 && caja.y + caja.height <= 640.5 && caja.height >= 44 && caja.width >= 200, `el botón no se ve entero ${JSON.stringify(caja)}`);
    assert.ok(await h.getByText(T.guardar.nota).isVisible());
    // Nada se le encima: lo que pasa por detrás al deslizar (los idiomas) queda debajo del pie.
    const encima = await guardar.evaluate((b) => {
      const r = b.getBoundingClientRect();
      return [0.1, 0.5, 0.9].every((x) => [0.2, 0.8].every((y) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y) === b));
    });
    assert.ok(encima, "algo se pinta encima del botón de guardar");
    // El pie no tapa lo que tiene el foco: el último idioma sube hasta quedar encima de él.
    const ultimo = h.locator('.ajustes-idiomas a[hreflang="de"]');
    await ultimo.focus();
    await quieta(pagina);
    const [u, p] = [(await ultimo.boundingBox())!, (await pie.boundingBox())!];
    assert.ok(u.y + u.height <= p.y + 1, `el pie tapa el idioma con foco ${JSON.stringify({ u, p })}`);

    // Cada ajuste se guarda al tocarlo; el botón es la salida.
    await h.evaluate((d) => d.scrollTo(0, 0));
    const sonido = h.getByRole("switch", { name: C.sonido });
    await sonido.click();
    await h.getByText(C.sonidoApagado).waitFor();
    await captura(pagina, "11-guardar-y-salir");
    await laHojaCumple(pagina, "Ajustes con su pie");
    await guardar.click();
    await hoja(pagina).waitFor({ state: "detached" });
    assert.ok(await engranaje(pagina).evaluate((e) => document.activeElement === e), "el foco vuelve al engranaje");
    // El engranaje lo confirma: una palomita a la vista y, para quien no ve, dicho en voz alta.
    const palomita = pagina.locator(".site-header .ajustes-palomita");
    await palomita.waitFor();
    assert.equal(await pagina.locator('.site-header [role="status"]').filter({ hasText: T.guardar.dicho }).count(), 1);
    const medidas = await pagina.evaluate(() => ({
      cabecera: document.querySelector<HTMLElement>(".site-header")!.offsetHeight,
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    assert.ok(medidas.cabecera <= 112 && medidas.sobra <= 0, `la palomita movió la cabecera ${JSON.stringify(medidas)}`);
    await captura(pagina, "12-guardado");
    await sinFallas(pagina, ".site-header", "la cabecera con la palomita");
    // La palomita se va sola, y lo dicho también.
    await palomita.waitFor({ state: "detached", timeout: 8_000 });
    assert.equal(await pagina.locator('.site-header [role="status"]').filter({ hasText: T.guardar.dicho }).count(), 0);

    // Al volver a cargar, lo elegido sigue: el sonido quedó apagado.
    await pagina.reload({ waitUntil: "networkidle" });
    await abrirAjustes(pagina);
    assert.equal(await hoja(pagina).getByRole("switch", { name: C.sonido }).getAttribute("aria-checked"), "false");
    // Y abrir otra vez la hoja quita la palomita si todavía estaba.
    await hoja(pagina).getByRole("button", { name: T.guardar.boton }).click();
    await palomita.waitFor();
    await engranaje(pagina).click();
    await hoja(pagina).getByRole("heading", { level: 2, name: T.titulo }).waitFor();
    assert.equal(await palomita.count(), 0);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});
