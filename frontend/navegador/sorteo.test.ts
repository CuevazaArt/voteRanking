// El Lucky Draw en un navegador de verdad (docs/SORTEO.md): lo que ve cada fan con su
// sesión (sus boletos, a qué sorteos entró, el botón para entrar), la cuenta que el
// navegador repite solo ("Check it yourself"), el estante de Treasures en Trophies y que
// todo cumple accesibilidad y cabe en el celular. Corre contra el sitio compilado, con un
// lector de mentira para lo público y el puente /api/forum contestando desde aquí.
// Nadie firma: la solicitud de Xaman la revisan las pruebas del lector. En GitHub guarda capturas.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { EN } from "../lib/i18n/en.ts";
import { ES } from "../lib/i18n/es.ts";
import { muestra, type Misiones } from "../lib/misiones/index.ts";
import { respuestaDelLector, sorteosDePrueba, YO, type SorteosDePrueba } from "../lib/sorteoDePrueba.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3327;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const CAPTURAS = process.env.CAPTURAS;

async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${CAPTURAS}/sorteo-${nombre}.png`, fullPage: true, scale: "css" });
}

/** La estantería de las misiones, vacía: lo que necesita Trophies para pintarse. */
const estanteria = (): Misiones => ({
  pieces: muestra().map((p) => ({ ...p, state: p.state === "soon" ? "soon" : "locked", stage: 0, steps: 0 })),
  party: { starts_at: "2027-02-22T00:00:00Z", ends_at: "2027-03-01T00:00:00Z", on: false },
  season_ends_at: "2027-03-01T00:00:00Z", stamps: [], seasons: [], banned: false,
});

let datos: SorteosDePrueba;
let lector: Server | null = null;
let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

async function visita(ruta: string, opciones: BrowserContextOptions, { dentro = true, idioma = "en" } = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: idioma });
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    const da = (json: unknown) => route.fulfill({ json: json as object });
    if (camino === "me") {
      return da({ member: dentro ? { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: true } : null, draws: true });
    }
    if (camino === "account/draws" && dentro) return da(datos.mio);
    if (camino === "account/missions" && dentro) return da(estanteria());
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, `${ruta}\n${salida}`);
  return { contexto, pagina, errores };
}

async function cumple(p: Page, donde: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], donde);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

before(async () => {
  datos = await sorteosDePrueba();
  lector = createServer((req, res) => {
    const da = respuestaDelLector(datos, (req.url ?? "").split("?")[0], true);
    res.writeHead(da ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(da ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => lector!.listen(0, "127.0.0.1", listo));
  const direccion = `http://127.0.0.1:${(lector.address() as AddressInfo).port}`;
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, INDEXER_URL: direccion, NEXT_PUBLIC_INDEXER_URL: direccion, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en/support`)).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); servidor?.kill(); lector?.close(); });

for (const [donde, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`con la cuenta abierta (${donde}): sus boletos, a qué sorteos ya entró y el botón para entrar`, async () => {
    const { contexto, pagina, errores } = await visita("/en/lucky-draw", opciones);
    const t = EN.sorteo;
    try {
      await pagina.locator(".sorteo-boletos").waitFor();
      assert.equal(await pagina.locator(".sorteo-boletos strong").innerText(), "3");
      // Tiene sus votos ocultos: antes de firmar se le dice qué queda a la vista.
      assert.equal((await pagina.locator(".sorteo-aviso").innerText()).trim(), t.mio.oculto);
      const abiertos = pagina.locator('section[aria-labelledby="sorteo-abiertos-titulo"] .sorteos > li');
      assert.equal(await abiertos.count(), 3);
      // El semanal: puede entrar, con sus 3 boletos.
      const semanal = abiertos.nth(0);
      assert.equal(await semanal.getByRole("heading", { level: 3 }).innerText(), t.nombres.weekly);
      const entrar = semanal.getByRole("button", { name: t.abiertos.entrar });
      assert.ok(await entrar.isEnabled());
      assert.ok((await semanal.innerText()).includes(t.abiertos.conBoletos(3)));
      // El de su tema: ya entró, y no se le ofrece firmar otra vez.
      const delTema = abiertos.nth(1);
      assert.ok((await delTema.locator(".sorteo-dentro").innerText()).includes(t.abiertos.dentro));
      assert.equal(await delTema.getByRole("button").count(), 0);
      // El de la temporada: todavía no puede, y se le dice por qué.
      const corona = abiertos.nth(2);
      assert.ok((await corona.innerText()).includes(t.abiertos.porQue.too_new(7)));
      assert.equal(await corona.getByRole("button").count(), 0);
      // El resultado trae su pieza dibujada, con nombre para quien no la ve.
      const pieza = pagina.locator('section[aria-labelledby="sorteo-resultados-titulo"] .treasure').first();
      assert.equal(await pieza.locator(".treasure-nombre").innerText(), datos.hecho.treasure!.name);
      assert.equal(await pieza.locator("svg").getAttribute("aria-label"), t.pieza.titulo(datos.hecho.treasure!.name));
      assert.ok((await pieza.locator("svg").boundingBox())!.width >= 100);
      // El acta: los datos y, debajo, la corona hecha con letras.
      const nota = await pagina.locator(".sorteo-nota").innerText();
      assert.ok(nota.startsWith("voteRanking  *  SEASON 1 RECORD") && nota.includes("~ * ~  SEASON 1 IS CLOSED  ~ * ~"));
      // La nota trae renglones de 95 letras: se desliza dentro de su caja y no ensancha la página.
      const caja = await pagina.locator(".sorteo-nota").evaluate((e) => ({ ancho: e.clientWidth, texto: e.scrollWidth, pagina: document.documentElement.clientWidth }));
      assert.ok(caja.ancho <= caja.pagina && caja.texto >= caja.ancho, JSON.stringify(caja));
      await captura(pagina, `1-lucky-draw-${donde}`);
      await cumple(pagina, `el Lucky Draw en ${donde}`);
      assert.deepEqual(errores, []);
    } finally {
      await contexto.close();
    }
  });
}

test("sin entrar: se ven los sorteos y los resultados, y se invita a conectar la wallet", async () => {
  const { contexto, pagina, errores } = await visita("/es/lucky-draw", CELULAR, { dentro: false, idioma: "es-MX" });
  const t = ES.sorteo;
  try {
    await pagina.getByText(t.mio.sinWallet).waitFor();
    assert.equal(await pagina.getByRole("button", { name: t.abiertos.entrar }).count(), 0);
    assert.equal(await pagina.locator('section[aria-labelledby="sorteo-abiertos-titulo"] .sorteos > li').count(), 3);
    assert.ok(await pagina.getByText(t.reglas.sitio).isVisible());
    await captura(pagina, "2-lucky-draw-celular-sin-entrar");
    await cumple(pagina, "el Lucky Draw en el celular, sin entrar");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

for (const [donde, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`un sorteo hecho (${donde}): la lista, quién quedó fuera y la cuenta que el navegador repite solo`, async () => {
    const { contexto, pagina, errores } = await visita(`/en/lucky-draw/${datos.hecho.id}`, opciones);
    const t = EN.sorteo;
    try {
      await pagina.getByRole("heading", { level: 1, name: t.nombres.weekly }).waitFor();
      assert.equal(await pagina.locator(".sorteo-entrantes tbody tr").count(), datos.hecho.entrants.length);
      // El pago mandado directo a la red sale en la lista, marcado.
      assert.ok((await pagina.locator(".sorteo-entrantes tbody tr").last().innerText()).includes(t.abiertos.porQue.not_from_site));
      assert.equal((await pagina.locator(".sorteo-lista").innerText()).trim(), datos.hecho.list_text);
      // "Check it yourself": el navegador rehace la huella de la lista, revisa los sellos y señala al mismo ganador.
      await pagina.getByRole("button", { name: t.comprobar.boton }).click();
      const pasos = pagina.locator(".sorteo-cuenta li");
      await pasos.nth(4).waitFor();
      assert.equal(await pagina.locator('.sorteo-cuenta li[data-bien="true"]').count(), 5);
      assert.equal(await pagina.locator('.sorteo-cuenta li[data-bien="false"]').count(), 0);
      assert.ok((await pasos.nth(0).innerText()).includes(t.comprobar.lista.bien));
      assert.ok((await pasos.nth(1).innerText()).includes(t.comprobar.sellos.bien));
      assert.ok((await pasos.nth(2).innerText()).includes(t.comprobar.boletos.bien(3)));
      assert.ok((await pasos.nth(3).innerText()).includes(t.comprobar.ganador.bien(datos.hecho.winner!.position + 1)));
      assert.ok((await pasos.nth(4).innerText()).includes(t.comprobar.pieza.bien));
      await captura(pagina, `3-sorteo-hecho-${donde}`);
      await cumple(pagina, `un sorteo hecho en ${donde}`);
      assert.deepEqual(errores, []);
    } finally {
      await contexto.close();
    }
  });
}

test("en Trophies, el estante enseña los Treasures de quien tiene la sesión abierta", async () => {
  const { contexto, pagina, errores } = await visita("/en/trove/trophies", CELULAR);
  const t = EN.sorteo;
  try {
    const estante = pagina.locator('section[aria-labelledby="tesoros-titulo"]');
    await estante.waitFor();
    assert.equal(await estante.getByRole("heading", { level: 2 }).innerText(), t.estante.titulo);
    assert.equal(await estante.locator(".tesoros > li").count(), 1);
    assert.equal(await estante.locator(".treasure-nombre").innerText(), datos.hecho.treasure!.name);
    assert.equal(await estante.getByRole("link", { name: t.estante.ir }).getAttribute("href"), "/en/lucky-draw");
    await captura(pagina, "4-estante-en-trophies-celular");
    await cumple(pagina, "el estante de Treasures en Trophies");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});
