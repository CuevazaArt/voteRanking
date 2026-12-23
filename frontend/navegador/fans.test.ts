// El ranking de fans en un navegador de verdad (docs/RANKING_DE_FANS.md), con
// un lector de mentira para la tabla y el puente contestando desde aquí.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada pantalla.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { MEDIDAS, REGLAS_DE_FANS, type FilaDeFan, type Medida, type MiLugar, type TablaDeFans } from "../lib/fans.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3207;
const LECTOR = 3208;
const CAPTURAS = process.env.CAPTURAS;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const TEMPORADA = { number: 1, starts_at: "2026-12-01T00:00:00Z", ends_at: "2027-03-01T00:00:00Z" };
// [apodo, visión, constancia, jurado]
const GENTE: [string, number, number, number][] = [
  ["Cosmic Quetzal", 9, 6, 4], ["Violet Hummingbird", 3, 7, 8], ["Golden Narwhal", 8, 5, 1], ["Thoughtful Salamander", 2, 7, 4],
  ["Zesty Capybara", 4, 4, 0], ["さくら", 1, 6, 1], ["Lucky Otter", 0, 5, 3], ["Whistling Woodpecker", 0, 2, 0],
];

function tabla(por: Medida, conmigo: boolean): FilaDeFan[] {
  const gente = [...GENTE, ...(conmigo ? [["Amber Axolotl", 5, 4, 2] as [string, number, number, number]] : [])];
  const filas = gente.map(([nickname, visionary, steady, juror], i) => ({
    address: nickname === "Amber Axolotl" ? YO : `rFanInventado${i}XXXXXXXXXXXXXXXXXXX`, nickname, photo: null, visionary, steady, juror,
    points: por === "overall" ? visionary + steady + juror : { visionary, steady, juror }[por],
  })).filter((f) => f.points > 0).sort((a, b) => b.points - a.points);
  return filas.map((f) => ({ ...f, place: filas.findIndex((g) => g.points === f.points) + 1, tied: filas.filter((g) => g.points === f.points).length > 1 }));
}

let conmigo = false;
let modo: "gente" | "vacio" | "anterior" = "gente";

function mio(joined: boolean, votes_hidden: boolean): MiLugar {
  const measures = Object.fromEntries(MEDIDAS.map((m) => {
    const fila = tabla(m, true).find((f) => f.address === YO)!;
    return [m, { points: fila.points, place: fila.place, tied: fila.tied }];
  })) as MiLugar["measures"];
  return { joined, votes_hidden, banned: false, period: "season", season: TEMPORADA, measures, hits: [
    { community: "wizards", ranking: "most-powerful", title: "Which wizard is the most powerful?", candidate: "circe", name: "Circe", followers: 12, at: "2026-12-04T00:00:00Z" },
  ] };
}

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

async function abrir(ruta: string, opciones: BrowserContextOptions, dentro: { oculto?: boolean; antes?: number } | null) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  const mandados: unknown[] = [];
  const cuenta = dentro && { address: YO, role: "fan", muted_until: null, nickname: "Amber Axolotl", age: "adult",
    votes_hidden: Boolean(dentro.oculto), fan_ranking: conmigo };
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    if (camino === "me") return route.fulfill({ json: { member: cuenta, account: { single_signature: true, pay_permit: true, owner_votes: true, fan_ranking: modo !== "anterior" } } });
    if (camino === "account/fan-ranking" && cuenta) {
      if (pedido.method() === "POST") {
        mandados.push(pedido.postDataJSON());
        conmigo = cuenta.fan_ranking = (pedido.postDataJSON() as { show: boolean }).show;
        return route.fulfill({ json: { member: cuenta } });
      }
      return route.fulfill({ json: mio(cuenta.fan_ranking, cuenta.votes_hidden) });
    }
    if (camino === "account/votes-hidden" && cuenta) {
      cuenta.votes_hidden = (pedido.postDataJSON() as { hidden: boolean }).hidden;
      if (cuenta.votes_hidden) conmigo = cuenta.fan_ranking = false;
      return route.fulfill({ json: { member: cuenta } });
    }
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(([quien, antes]) => {
    localStorage.setItem("vr_medicion", "no");
    if (antes) localStorage.setItem(`vr-fans:${quien}`, antes);
  }, [YO, dentro?.antes ? String(dentro.antes) : ""]);
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  return { pagina, mandados };
}

async function cumple(pagina: Page, donde: string) {
  // Al refrescar sus datos Next quita el título un instante y lo vuelve a poner: se espera a que esté.
  await pagina.waitForFunction(() => document.title.length > 0);
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

async function captura(pagina: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await pagina.screenshot({ path: join(CAPTURAS, `fans-${nombre}.png`), fullPage: true });
}

before(async () => {
  lector = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const por = (url.searchParams.get("by") ?? "overall") as Medida;
    const rows = modo === "vacio" ? [] : tabla(por, conmigo);
    const dato: TablaDeFans | null = url.pathname === "/fans" && modo !== "anterior" ? {
      by: por, period: url.searchParams.get("period") === "all" ? "all" : "season", season: TEMPORADA, total: rows.length, rows, rules: REGLAS_DE_FANS,
    } : null;
    res.writeHead(dato ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(dato ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => lector!.listen(LECTOR, "127.0.0.1", listo));
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en`, { redirect: "manual" })).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); sitio?.kill(); lector?.close(); });

test("sin entrar se ve la tabla, y cada medida cambia el orden", async () => {
  conmigo = false; modo = "gente";
  const { pagina } = await abrir("/en/fans", ESCRITORIO, null);
  // Nadie empata con el tercero: los tres suben al podio.
  assert.equal(await pagina.locator(".fans-podio li").count(), 3);
  const primero = pagina.locator(".fans-podio li").first();
  assert.match(await primero.innerText(), /1st[\s\S]*Cosmic Quetzal/);
  assert.ok(await primero.getByText("19 points", { exact: true }).isVisible());
  assert.equal(await pagina.locator(".fans-lista li").count(), 5);
  // Nunca sale una dirección.
  assert.doesNotMatch(await pagina.locator("main").innerText(), /rFan/);
  await cumple(pagina, "la tabla");
  await captura(pagina, "tabla");
  await pagina.getByRole("link", { name: /^Steady/ }).focus();
  await pagina.keyboard.press("Enter");
  await pagina.waitForURL(/by=steady/);
  // Dos empatados en 7 semanas: comparten el primer lugar, y el tercero también es un empate de dos.
  await pagina.locator(".fans-podio li").first().getByText("7 points").waitFor();
  assert.equal(await pagina.locator('.fans-podio li[data-lugar="1"]').count(), 2);
  assert.equal(await pagina.getByRole("link", { name: /^Steady/ }).getAttribute("aria-current"), "page");
  // Al cambiar de pestaña Next quita el título un instante y lo vuelve a poner.
  await pagina.waitForFunction(() => document.title.startsWith("Fan Ranking"));
  await cumple(pagina, "la medida Steady");
});

test("antes de entrar se ve qué verían los demás; entrar y salirse cambia la tabla", async () => {
  conmigo = false; modo = "gente";
  const { pagina, mandados } = await abrir("/en/fans", ESCRITORIO, {});
  const mia = pagina.locator(".fan-mio");
  await mia.getByText("You'd be 5th").waitFor();
  assert.ok(await mia.getByText("The ranking doesn't say who you voted for.").isVisible());
  assert.equal(await pagina.locator("[data-yo]").count(), 0);
  await cumple(pagina, "mi lugar sin entrar");
  await captura(pagina, "antes-de-entrar");
  await mia.getByRole("button", { name: "Show me in the ranking" }).click();
  await mia.getByText("You're 5th").waitFor();
  assert.ok(await mia.getByText("You're in! Everyone can see your place now.").isVisible());
  await pagina.locator("[data-yo]").getByText("Amber Axolotl").waitFor();
  assert.ok(await mia.getByRole("button", { name: "Share my place" }).isVisible());
  await cumple(pagina, "mi lugar ya dentro");
  await captura(pagina, "ya-dentro");
  await mia.getByRole("button", { name: "Take me off the ranking" }).click();
  await mia.getByText("You'd be 5th").waitFor();
  await pagina.locator("[data-yo]").waitFor({ state: "detached" });
  assert.deepEqual(mandados, [{ show: true }, { show: false }]);
});

test("con los votos ocultos no se ofrece entrar, y ocultarlos desde la cuenta saca de la tabla", async () => {
  conmigo = false; modo = "gente";
  const oculto = await abrir("/en/fans", ESCRITORIO, { oculto: true });
  await oculto.pagina.getByText("Your votes are hidden on voteRanking, so you can't be in this ranking.").waitFor();
  assert.equal(await oculto.pagina.getByRole("button", { name: "Show me in the ranking" }).count(), 0);
  await cumple(oculto.pagina, "con los votos ocultos");

  conmigo = true;
  const { pagina, mandados } = await abrir("/en/fans", ESCRITORIO, { antes: 7 });
  await pagina.getByText("Up 2 places since your last visit").waitFor();
  await pagina.getByRole("button", { name: /Your account/ }).click();
  const hoja = pagina.getByRole("dialog");
  const salir = hoja.getByRole("switch", { name: "Show me in the Fan Ranking" });
  const ocultar = hoja.getByRole("switch", { name: "Hidden on voteRanking" });
  assert.equal(await salir.getAttribute("aria-checked"), "true");
  assert.ok(await hoja.getByText("Turning this on also takes you off the Fan Ranking.").isVisible());
  await ocultar.click();
  await hoja.getByText("On. The site no longer says which votes are yours.").waitFor();
  assert.equal(await salir.getAttribute("aria-checked"), "false");
  // Tocarlo así solo dice por qué no se puede.
  await salir.click({ force: true }); // con aria-disabled Playwright espera a que se prenda
  await hoja.getByRole("status").getByText("It isn't available while your votes are hidden.").waitFor();
  assert.deepEqual(mandados, []);
  await cumple(pagina, "los interruptores de la cuenta");
  await pagina.keyboard.press("Escape");
  await pagina.locator("[data-yo]").waitFor({ state: "detached" });
});

test("en el celular cabe, en español y en japonés", async () => {
  conmigo = true; modo = "gente";
  const es = await abrir("/es/fans", CELULAR, {});
  await es.pagina.getByText("Vas en el 5º lugar").waitFor();
  await cumple(es.pagina, "el ranking de fans en el celular");
  await captura(es.pagina, "celular");
  const ja = await abrir("/ja/fans?by=visionary&period=all", CELULAR, {});
  await cumple(ja.pagina, "el ranking de fans en japonés");
});

test("sin puntos o con un lector anterior la página lo dice y no inventa a nadie", async () => {
  conmigo = false; modo = "vacio";
  const { pagina } = await abrir("/en/fans", ESCRITORIO, null);
  await pagina.getByRole("heading", { name: "The podium is empty" }).waitFor();
  await cumple(pagina, "el podio vacío");
  modo = "anterior";
  const viejo = await abrir("/en/fans", ESCRITORIO, null);
  await viejo.pagina.getByText("We couldn't read the Fan Ranking right now.").waitFor();
  assert.equal(await viejo.pagina.locator(".fan-mio, .fans-lista, .fans-podio").count(), 0);
  await cumple(viejo.pagina, "sin lector");
  modo = "gente";
});
