// La cinta en el teatro de la portada (docs/CINTA.md, "La cinta en el teatro"),
// en un navegador de verdad y con un lector de mentira:
//
// - al terminar la función, los dos rivales vuelan a su lugar en la cinta,
// - mover una pieza dice cuántos votos harían falta, con ratón, botones o teclado,
// - bajar a alguien se cuenta como los votos que otros necesitan para rebasarlo,
// - no manda ningún voto ni guarda nada,
// - con menos movimiento no hay función ni vuelo: la cinta se abre con un botón,
// - en un celular, debajo de la cinta solo manda votar y lo demás espera en More,
// - compartir y la Sala del jurado van juntos (en la hoja del voto, cinta.test.ts).
//
// - la portada abre con un tema de verdad, tenga los votos que tenga, y con los
//   temas del frente (docs/PORTADA.md, sección 0).
//
// El lector de mentira da en cada idioma un momento distinto: en inglés, un
// duelo muy reñido; en español, ocho candidatos con empates y uno sin votos; y
// en los demás, el tema que abre el frente, con sus seis candidatos de verdad,
// con un solo voto (pt), con ninguno (ja), con dos empatados (de) y con tres (ko).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { TEMAS_AL_FRENTE } from "../lib/frente.ts";
import { DICCIONARIOS, type Textos } from "../lib/i18n/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3213;
const LECTOR = 3214;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference",
};
const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.locator(".teatro").screenshot({ path: `${CAPTURAS}/${nombre}.png` });
}

/** La pantalla entera, como la ve la persona. */
async function capturaDeTodo(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/${nombre}.png` });
}

const BEBIDAS = { galaxy: "dev-craft", topic: "programmers-drink", title: "What is the programmer's official drink?" };
/** Los votos de cada quien al cierre de cada uno de los últimos ocho días. */
const EN_LA_SEMANA: [string, string, number[]][] = [
  ["coffee", "Coffee", [1210, 1262, 1318, 1371, 1420, 1476, 1529, 1583]],
  ["tea", "Tea", [1224, 1270, 1309, 1380, 1414, 1481, 1522, 1579]],
  ["hot-chocolate", "Hot chocolate", [1120, 1165, 1212, 1258, 1305, 1352, 1400, 1448]],
  ["mate", "Mate", [640, 668, 699, 731, 760, 792, 821, 850]],
  ["water", "Water", [410, 431, 455, 478, 500, 524, 547, 569]],
];
/** La contienda de verdad: dos empatados en tercero y uno sin votos. */
const FRUTAS: [string, string, number][] = [
  ["mango", "Mango", 40], ["watermelon", "Sandía", 38], ["pineapple", "Piña", 21], ["guava", "Guayaba", 21],
  ["papaya", "Papaya", 12], ["tamarind", "Tamarindo", 9], ["soursop", "Guanábana de la costa", 4], ["quince", "Membrillo", 0],
];
const HOY = Math.floor(Date.now() / 1000);
const FRUTA = { galaxy: "fruits", galaxy_name: "Frutas", topic: "best-fruit", title: "¿Cuál es la mejor fruta?" };


/** El primero y el tercero de la lista del frente (lib/frente.ts), y uno que no va al frente. */
const FRENTE = { galaxy: "crypto", topic: TEMAS_AL_FRENTE[0], title: "What is the best consensus mechanism?" };
const OTRO_DEL_FRENTE = { galaxy: "crypto", topic: TEMAS_AL_FRENTE[2], title: "What is the worst crypto nightmare?" };
/** Los seis candidatos de verdad del tema que abre: sus nombres largos son los que tienen que caber. */
const CONSENSOS: [string, string][] = [
  ["proof-of-work", "Proof of work"], ["validator-list-consensus", "Validator-list consensus"], ["proof-of-stake", "Proof of stake"],
  ["byzantine-fault-tolerance", "Byzantine fault tolerance"], ["proof-of-authority", "Proof of authority"],
  ["directed-acyclic-graph", "The directed acyclic graph"],
];
/** Por nombre, como los ordena la tira de "elige tu favorito". */
const POR_NOMBRE = ["Byzantine fault tolerance", "Proof of authority", "Proof of stake", "Proof of work", "The directed acyclic graph", "Validator-list consensus"];
const conVotos = (...votos: number[]) => CONSENSOS.map(([id, nombre], i): [string, string, number] => [id, nombre, votos[i] ?? 0]);
const VOTOS_DEL_FRENTE: Record<string, [string, string, number][]> = {
  pt: conVotos(1), ja: conVotos(), de: conVotos(1, 1), ko: conVotos(1, 1, 1),
};

/** El tema que abre en cada idioma, con su tabla y su historia. */
function loQueAbre(idioma: string) {
  const dia = (k: number) => Math.floor(HOY / 86400) * 86400 - (6 - k) * 86400;
  if (idioma === "es") return { tema: FRUTA, tabla: FRUTAS, changes: [] };
  if (VOTOS_DEL_FRENTE[idioma]) {
    const tabla = VOTOS_DEL_FRENTE[idioma];
    return { tema: FRENTE, tabla, changes: tabla.filter(([, , v]) => v).map(([candidate, , votes], i) => ({ at: dia(3 + i) + 60, candidate, position: 1, votes })) };
  }
  return {
    tema: BEBIDAS,
    tabla: EN_LA_SEMANA.map(([id, nombre, serie]): [string, string, number] => [id, nombre, serie[7]]),
    changes: EN_LA_SEMANA.flatMap(([candidate, , serie]) => serie.slice(0, 7).map((votes, k) => ({ at: dia(k) - 60, candidate, position: 1, votes }))),
  };
}

function contesta(ruta: URL): unknown {
  const idioma = ruta.searchParams.get("lang") ?? "en";
  const { tema, tabla, changes } = loQueAbre(idioma);
  const filas = tabla.map(([candidate, name, votes], i) => ({ position: i + 1, candidate, name, votes, fans: votes, first_vote: null }));
  const resumen = { ...tema, status: "voting", season: 1, votes: tabla.reduce((n, [, , v]) => n + v, 0) };
  // El que no va al frente siempre lleva más votos: aun así no abre la portada.
  const resto = { ...FRUTA, topic: "other-fruit", status: "voting", season: 1, votes: 99_999 };
  const delFrente = tema === FRENTE;
  if (ruta.pathname === "/trends") return { days: 7, topics: [] };
  if (ruta.pathname === "/topics") return delFrente ? [resto, { ...OTRO_DEL_FRENTE, status: "voting", season: 1, votes: 0 }, resumen] : [resumen];
  if (ruta.pathname === "/config") return { project_account: "", cost_unit_drops: 1000, move_cooldown_seconds: 604800, chains: ["xrpl-testnet"], paradigm: null };
  if (ruta.pathname === "/everyone") return { topics: [{ ...tema, candidates: filas.map(({ candidate, name, votes }) => ({ candidate, name, votes })) }] };
  if (ruta.pathname === `/topics/${tema.topic}`) return filas;
  if (ruta.pathname === `/topics/${tema.topic}/history`) return { season: 1, changes };
  if (ruta.pathname === `/topics/${tema.topic}/info`) {
    return {
      ...resumen, description: "", siblings: [], dimensions: [], main: null, cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null,
      seasons: [{ number: 1, starts_at: "2026-12-01T00:00:00+00:00", ends_at: new Date((HOY + 60 * 86400) * 1000).toISOString(), snapshot_hash: null, total_votes: null }],
    };
  }
  return null;
}

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
  lector = createServer((pedido, respuesta) => {
    const cuerpo = contesta(new URL(pedido.url!, "http://lector"));
    respuesta.writeHead(cuerpo ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(cuerpo));
  }).listen(LECTOR, "127.0.0.1");
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  // La portada compilada trae los datos de muestra: se espera a que se rehaga con los del lector.
  const limite = Date.now() + 90_000;
  const espera = { en: "Coffee vs. Tea", es: "Mango contra Sandía", de: "Proof of work gegen Validator-list consensus", pt: FRENTE.title, ja: FRENTE.title, ko: FRENTE.title };
  for (const [idioma, texto] of Object.entries(espera)) {
    for (;;) {
      try {
        if ((await (await fetch(`${SITIO}/${idioma}`)).text()).includes(texto)) break;
      } catch { /* todavía no escucha */ }
      if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`la portada en "${idioma}" no llegó a decir "${texto}":\n${salida}`);
      await new Promise((listo) => setTimeout(listo, 400));
    }
  }
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  sitio?.kill();
  lector?.close();
});

async function conPortada(opciones: BrowserContextOptions, idioma: string, prueba: (p: Page) => Promise<void>, disfraz?: string) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  // Cada `evaluate` de Playwright cuenta como un toque; sin esto, el sitio creería que ya lo tocaron (navegador/sonido.test.ts).
  await contexto.addInitScript(() => Object.defineProperty(Navigator.prototype, "userActivation", { value: undefined }));
  if (disfraz) await contexto.addInitScript((id) => localStorage.setItem("vr-disfraz", id), disfraz);
  const p = await contexto.newPage();
  const errores: string[] = [];
  const mandados: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  p.on("request", (r) => { if (r.method() !== "GET" && !/measure|medicion/.test(r.url())) mandados.push(`${r.method()} ${r.url()}`); });
  try {
    await p.goto(`${SITIO}/${idioma}`, { waitUntil: "load" });
    await prueba(p);
    assert.deepEqual(errores, [], "la página tiró errores");
    assert.deepEqual(mandados, [], "mover piezas no manda nada");
    assert.equal(await p.evaluate(() => localStorage.getItem("vr-cintas")), null, "ni se guarda en la cinta propia");
  } finally {
    await contexto.close();
  }
}

const escenario = (p: Page) => p.locator(".teatro-escenario");
const pieza = (p: Page, n: number) => p.locator(".teatro .cinta-pieza button").nth(n);
const orden = (p: Page) => p.locator(".teatro .cinta-pieza .cinta-nombre").allInnerTexts();
const cuenta = (p: Page) => p.locator(".teatro-cuenta-frase").innerText();
const consejo = (p: Page) => p.locator(".teatro-cuenta-consejo").innerText();
/** La cinta puesta, sin esperar la función: se salta. Con menos movimiento no hay función y se abre con el botón. */
const abre = async (p: Page) => {
  await escenario(p).scrollIntoViewIfNeeded();
  if (await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)) await p.locator(".teatro-ver").click();
  else await p.locator(".teatro-saltar").click();
  await p.locator(".teatro-cinta").waitFor();
  await p.locator(".teatro .cinta-riel").scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
};

/** La esquina de la marimba no tapa nada que se lea o se toque: su rincón es el de lib/teatro/marimba.ts. */
async function rinconLibre(p: Page) {
  const choca = await p.evaluate(() => {
    const c = document.querySelector(".teatro canvas")!.getBoundingClientRect();
    const ancho = Math.min(300, 60 + c.width * 0.26);
    const u = ancho / 620;
    const suelo = c.width < 640 ? 52 + 262 * u : 72 + 270 * u;
    const caja = { l: c.right - ancho - 50 * u - 8, t: c.top + suelo - 230 * u, r: c.right, b: c.top + suelo };
    return [...document.querySelectorAll(".teatro-escenario button, .teatro-escenario a, .teatro-cuenta, .teatro-cinta-titulo span, .teatro-cinta-como")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.right > caja.l && r.left < caja.r && r.bottom > caja.t && r.top < caja.b;
    }).map((e) => `${e.className} ${e.textContent}`);
  });
  assert.deepEqual(choca, []);
}
const seVe = (p: Page, sel: string) => p.locator(sel).evaluate((e) => Number(getComputedStyle(e).opacity));

test("tres momentos: el duelo sin adelantar quién gana, el marcador con la marimba y la cinta; en computadora y en celular", async () => {
  await Promise.all(([["computadora", ESCRITORIO], ["celular", CELULAR]] as const).map(([nombre, como]) => conPortada(como, "en", async (p) => {
    // Al cargar: los dos rivales, y lo que dice quién va ganando todavía no se ve. El lector de pantalla ya lo tiene.
    await p.locator(".teatro[data-secreto]").waitFor({ timeout: 10_000 });
    assert.equal(await seVe(p, ".teatro-resultado"), 0);
    assert.equal(await seVe(p, ".teatro-datos"), 0);
    assert.match(await p.locator(".teatro-resultado").innerText(), /Coffee leads by 4 votes/);
    await p.locator(".teatro canvas").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await p.locator('.teatro[data-estado="funcion"][data-momento="duelo"]').waitFor({ timeout: 20_000 });
    await captura(p, `momento-1-al-cargar-${nombre}`);
    await p.waitForTimeout(3_600);
    assert.equal(await seVe(p, ".teatro-resultado"), 0, "a media pelea sigue sin decirse");
    await captura(p, `momento-1-el-duelo-${nombre}`);

    await p.locator('.teatro[data-momento="marcador"]').waitFor({ timeout: 30_000 });
    assert.equal(await p.locator(".teatro[data-secreto]").count(), 0);
    await p.waitForTimeout(3_300);
    assert.equal(await seVe(p, ".teatro-resultado"), 1);
    await captura(p, `momento-2-marcador-y-marimba-${nombre}`);

    await p.locator('.teatro[data-momento="cinta"][data-estado="funcion"]').waitFor({ timeout: 10_000 });
    await p.locator(".teatro-rival").first().waitFor({ state: "attached" });
    const alto = () => p.locator(".teatro-escenario").evaluate((e) => Math.round(e.getBoundingClientRect().height));
    const primero = await alto();
    await p.waitForTimeout(900);
    await captura(p, `momento-3-volando-${nombre}`);
    await p.waitForFunction(() => !document.querySelector(".teatro-rival, .teatro [data-espera]"), undefined, { timeout: 20_000 });
    assert.equal(await p.locator(".teatro").getAttribute("data-estado"), "funcion", "las piezas llegaron y la marimba sigue tocando");
    await rinconLibre(p);
    // La cinta ya se usa aunque la marimba siga.
    await pieza(p, 1).focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("ArrowLeft");
    assert.deepEqual((await orden(p)).slice(0, 2), ["Tea", "Coffee"]);
    await p.keyboard.press("Enter");
    await p.waitForTimeout(1_800);
    await captura(p, `momento-3-la-fiesta-${nombre}`);
    await p.locator('.teatro[data-estado="reposo"]').waitFor({ timeout: 30_000 });
    assert.deepEqual((await orden(p)).slice(0, 2), ["Tea", "Coffee"], "al terminar la fiesta, el orden de la persona se queda");
    await p.waitForTimeout(300);
    assert.ok(Math.abs(await alto() - primero) < 90, `la escena no brinca: ${primero} y ${await alto()}`);
    assert.equal(await p.locator(".teatro canvas").evaluate((c) => getComputedStyle(c).visibility), "visible");
    await rinconLibre(p);
    await captura(p, `momento-3-en-reposo-${nombre}`);
  })));
});

test("saltar el duelo enseña el resultado y la cinta; con la fiesta en quieta se ve desde el principio", async () => {
  await conPortada(ESCRITORIO, "en", async (p) => {
    await abre(p);
    assert.equal(await p.locator(".teatro[data-secreto]").count(), 0);
    await p.waitForTimeout(700);
    assert.equal(await seVe(p, ".teatro-resultado"), 1);
  });
  await conPortada({ ...ESCRITORIO, reducedMotion: "reduce" }, "en", async (p) => {
    assert.equal(await seVe(p, ".teatro-resultado"), 1);
    assert.equal(await seVe(p, ".teatro-datos"), 1);
  });
});

test("al terminar la función, los dos rivales vuelan a su lugar y las demás piezas llegan después", async () => {
  await conPortada(ESCRITORIO, "en", async (p) => {
    await escenario(p).scrollIntoViewIfNeeded();
    await p.locator('.teatro[data-estado="funcion"]').waitFor({ timeout: 10_000 });
    await p.locator(".teatro-rival").first().waitFor({ state: "attached", timeout: 60_000 });
    assert.equal(await p.locator(".teatro-rival").count(), 2);
    assert.deepEqual((await p.locator(".teatro-rival .cinta-nombre").allInnerTexts()).sort(), ["Coffee", "Tea"]);
    assert.equal(await p.locator(".teatro .cinta-pieza[data-espera]").count(), 5, "la cinta guarda sus huecos");
    await p.locator(".teatro-rival").first().waitFor({ state: "detached", timeout: 5_000 });
    await p.waitForFunction(() => !document.querySelector(".teatro-rival, .teatro [data-espera]"), undefined, { timeout: 15_000 });
    await p.waitForTimeout(700);
    assert.deepEqual(await orden(p), ["Coffee", "Tea", "Hot chocolate", "Mate", "Water"]);
    assert.match(await cuenta(p), /Tea is 5 votes away from passing Coffee/);
    assert.match(await consejo(p), /You can give it 1 vote today\. Invite 4 more fans\./);
    await captura(p, "teatro-3-la-cinta");
    // Se puede volver al duelo, y la cinta sigue a un botón.
    await p.getByRole("button", { name: "Back to the stage" }).click();
    assert.equal(await p.locator(".teatro-cinta").count(), 0);
    assert.ok(await p.locator(".teatro canvas").isVisible());
    await captura(p, "teatro-6-de-vuelta-al-duelo");
  });
});

test("la guirnalda del teatro sigue al disfraz: papel picado solo con Verbena", async () => {
  // El disfraz se fija a mano, como en el guardarropa de /identity: la prueba no depende del día en que corra.
  await Promise.all(["base", "verbena", "winter-lights"].map((id) => conPortada(ESCRITORIO, "en", async (p) => {
    await escenario(p).scrollIntoViewIfNeeded();
    await p.locator(`.teatro canvas[data-guirnalda="${id}"]`).waitFor({ state: "attached", timeout: 60_000 });
    assert.equal(await p.locator("html").getAttribute("data-disfraz"), id);
    await p.waitForTimeout(2_600);
    await captura(p, `teatro-guirnalda-${id}`);
  }, id)));
});

test("con el ratón: la cuenta cambia al pasar por cada lugar, y al soltar se queda", async () => {
  await conPortada(ESCRITORIO, "en", async (p) => {
    await abre(p);
    const centro = async (n: number) => { const c = (await pieza(p, n).boundingBox())!; return { x: c.x + c.width / 2, y: c.y + c.height / 2 }; };
    const de = await centro(0), a = await centro(2);
    await p.mouse.move(de.x, de.y);
    await p.mouse.down();
    await p.mouse.move(a.x, a.y, { steps: 14 });
    await p.waitForTimeout(350);
    assert.match(await cuenta(p), /There are no votes against\. For Coffee to be in 3rd place, others have to pass it: Tea needs 6 votes and Hot chocolate needs 136 votes\./);
    assert.deepEqual(await p.locator(".teatro .cinta-falta > [aria-hidden]").allInnerTexts(), ["+6", "+136"]);
    await captura(p, "teatro-4-bajando-a-coffee");
    await p.mouse.up();
    await p.waitForTimeout(900);
    assert.deepEqual(await orden(p), ["Tea", "Hot chocolate", "Coffee", "Mate", "Water"]);
    assert.match(await cuenta(p), /For Coffee to be in 3rd place/);
    // El voto que se ofrece es para quien está más cerca de lograrlo.
    assert.equal(await p.locator(".teatro-cinta-pie").getByRole("link", { name: "Vote for Tea" }).count(), 1);
    await p.getByRole("button", { name: "Back to today's order" }).click();
    assert.deepEqual((await orden(p)).slice(0, 2), ["Coffee", "Tea"]);
    assert.equal(await p.locator(".teatro .cinta-falta").count(), 0);
  });
});

test("con el teclado y con los botones: lo mismo, y se anuncia", async () => {
  await conPortada(ESCRITORIO, "en", async (p) => {
    await abre(p);
    await pieza(p, 1).focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("ArrowLeft");
    assert.match(await cuenta(p), /Tea needs 5 more votes to pass Coffee\./);
    assert.match(await p.locator(".teatro-cinta > [role=status]").innerText(), /Tea is now 1st of 5\. Tea needs 5 more votes to pass Coffee\./);
    await p.keyboard.press("Escape");
    assert.deepEqual((await orden(p)).slice(0, 2), ["Coffee", "Tea"]);
    // La sugerencia mueve la pieza sola, y el foco no se pierde.
    await p.getByRole("button", { name: "Try Tea in 1st place" }).click();
    await p.waitForTimeout(700);
    assert.deepEqual((await orden(p)).slice(0, 2), ["Tea", "Coffee"]);
    assert.equal(await p.evaluate(() => document.activeElement?.textContent), "Back to today's order");
    await captura(p, "teatro-5-tea-arriba");
    // Y a mano, con los botones.
    await pieza(p, 4).click();
    await p.getByRole("button", { name: "Up one" }).click();
    assert.match(await cuenta(p), /Water needs 282 more votes to pass Mate\. The whole order would take 287 votes\./);
  });
});

test("en un celular con menos movimiento: sin función ni vuelo, con un botón, y sin fallas de axe", async () => {
  await conPortada({ ...CELULAR, reducedMotion: "reduce" }, "en", async (p) => {
    await p.waitForTimeout(1_200);
    assert.equal(await p.locator('.teatro[data-estado="funcion"]').count(), 0);
    await captura(p, "teatro-celular-duelo");
    await abre(p);
    assert.equal(await p.locator(".teatro-rival, .teatro [data-espera]").count(), 0);
    await p.locator(".teatro-mas").click();
    await p.getByRole("button", { name: "Try Tea in 1st place" }).click();
    await p.waitForTimeout(200);
    await captura(p, "teatro-celular-cinta");
    await pieza(p, 0).click();
    const { violations } = await new AxeBuilder({ page: p }).include(".teatro").withTags(ETIQUETAS).analyze();
    assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`), []);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, "no ensancha la página");
  });
});

test("en un celular, debajo de la cinta solo manda votar: lo demás espera en More, sin perder nada", async () => {
  await conPortada({ ...CELULAR, reducedMotion: "reduce" }, "en", async (p) => {
    const mas = p.locator(".teatro-mas");
    const votar = p.locator(".teatro-cinta-pie").getByRole("link", { name: "Vote for Tea" });
    const loDemas = [
      p.getByRole("button", { name: "Try Tea in 1st place" }), p.locator(".teatro").getByRole("button", { name: "Invite fans" }),
      p.locator(".teatro .juntos-foro"), p.locator(".teatro-jugar"), p.getByRole("button", { name: "Back to the stage" }), p.locator(".teatro-pie summary"),
    ];
    // En el duelo todo sigue a la vista; al abrir la cinta con el teclado, el foco pasa a More.
    await p.locator(".teatro-ver").waitFor();
    await p.locator(".teatro-ver").focus();
    await p.keyboard.press("Enter");
    await votar.waitFor();
    await p.waitForFunction(() => document.activeElement?.className.includes("teatro-mas"));
    for (const cosa of loDemas) assert.ok(await cosa.isHidden(), String(cosa));
    assert.equal(await mas.getAttribute("aria-expanded"), "false");
    assert.ok((await mas.boundingBox())!.height >= 44);
    await captura(p, "teatro-celular-votar-y-mas");

    await p.keyboard.press("Enter");
    for (const cosa of loDemas) assert.ok(await cosa.isVisible(), String(cosa));
    assert.equal(await mas.getAttribute("aria-expanded"), "true");
    // El único botón del color fuerte es el de votar.
    const fondo = await votar.evaluate((e) => getComputedStyle(e).backgroundColor);
    const fuertes = await p.locator(".teatro").evaluate((t, color) => [...t.querySelectorAll("button, a")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && getComputedStyle(e).backgroundColor === color;
    }).map((e) => e.textContent), fondo);
    assert.deepEqual(fuertes, ["Vote for Tea"]);
    await captura(p, "teatro-celular-mas-abierto");

    // Quien movió una pieza puede deshacerlo aunque cierre More.
    await loDemas[0].click();
    await mas.click();
    assert.ok(await p.getByRole("button", { name: "Back to today's order" }).isVisible());
    // De vuelta al duelo, y otra vez a la cinta: More llega cerrado.
    await mas.click();
    await loDemas[4].click();
    assert.equal(await p.locator(".teatro-cinta").count(), 0);
    assert.ok(await p.locator(".teatro-pie summary").isVisible());
    await p.locator(".teatro-ver").click();
    assert.equal(await mas.getAttribute("aria-expanded"), "false");
  });
  await conPortada({ ...ESCRITORIO, reducedMotion: "reduce" }, "en", async (p) => {
    await p.locator(".teatro-ver").click();
    await p.locator(".teatro-cinta").waitFor();
    assert.ok(await p.locator(".teatro-mas").isHidden(), "con espacio de sobra todo está a la vista");
    assert.ok(await p.getByRole("button", { name: "Try Tea in 1st place" }).isVisible());
    assert.ok(await p.locator(".teatro-jugar").isVisible());
  });
});

test("la bienvenida de los invitados dice en tres pasos cómo se vota, antes del teatro", async () => {
  const contexto = await navegador!.newContext({ ...CELULAR, reducedMotion: "reduce" });
  const p = await contexto.newPage();
  try {
    for (const idioma of ["en", "es", "ja", "ko", "pt", "de"] as const) {
      await p.goto(`${SITIO}/${idioma}/alpha`, { waitUntil: "load" });
      const t = DICCIONARIOS[idioma].alpha;
      const pasos = p.locator(".alpha-pasos li");
      assert.equal(await pasos.count(), 3);
      for (const [i, paso] of t.pasos.entries()) assert.ok((await pasos.nth(i).innerText()).includes(paso), `${idioma}: ${paso}`);
      assert.equal(await p.locator(".alpha-pasos a").getAttribute("href"), `/${idioma}/guide/wallet`);
      const abajo = await p.locator(".alpha-pasos").evaluate((e) => e.getBoundingClientRect().bottom);
      assert.ok(abajo <= await p.locator(".teatro").evaluate((e) => e.getBoundingClientRect().top), `${idioma}: van antes del teatro`);
      if (idioma === "en") assert.equal(new Set(await pasos.evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)))).size, 1, "en un renglón");
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, idioma);
      if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/bienvenida-invitados-${idioma}.png` });
    }
  } finally {
    await contexto.close();
  }
});

test("un tema sin ningún voto invita al primero, y sus filas van limpias; con uno, vuelve a ser una lista", async () => {
  const contexto = await navegador!.newContext({ ...CELULAR, reducedMotion: "reduce" });
  const p = await contexto.newPage();
  try {
    await p.goto(`${SITIO}/ja/topic/${FRENTE.topic}`, { waitUntil: "load" });
    const t = DICCIONARIOS.ja;
    assert.equal(await p.locator(".arena-libre").innerText().then((x) => x.replace(/\s+/g, " ")), `${t.teatro.lienzo.libre} ${t.voto.mesa.coronaLibre}`);
    assert.equal(await p.locator(".arena-list > li").count(), CONSENSOS.length);
    assert.equal(await p.locator(".arena-list :is(.arena-place, .arena-votes):visible").count(), 0);
    assert.equal(await p.locator(".arena-race").count(), 0, "sin votos no hay carrera que contar");
    assert.ok(await p.locator(".arena-list button[data-toque]").first().isVisible());
    const { violations } = await new AxeBuilder({ page: p }).include(".arena").withTags(ETIQUETAS).analyze();
    assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`), []);
    if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/tema-sin-votos-ja.png` });
    await p.goto(`${SITIO}/pt/topic/${FRENTE.topic}`, { waitUntil: "load" });
    await p.locator(".arena-list > li").first().waitFor();
    assert.equal(await p.locator(".arena-libre").count(), 0);
    assert.ok(await p.locator(".arena-list .arena-place").first().isVisible());
  } finally {
    await contexto.close();
  }
});

test("compartir y la Sala del jurado, juntos: en el duelo y en la cinta, y llevan a ese ranking", async () => {
  await conPortada(ESCRITORIO, "en", async (p) => {
    const foro = "/en/jury-room?topic=programmers-drink";
    const juntos = p.locator(".teatro .juntos");
    assert.equal(await juntos.count(), 1);
    assert.equal(await juntos.locator("a").getAttribute("href"), foro);
    await abre(p);
    assert.equal(await juntos.count(), 1, "en la cinta se mudan junto a la cuenta");
    assert.equal(await juntos.locator("a").getAttribute("href"), foro);
    await juntos.getByRole("button", { name: "Invite fans" }).click();
    const hoja = p.locator("dialog[open]");
    await hoja.waitFor();
    assert.match(await hoja.innerHTML(), /programmers-drink/);
  });
});

test("con muchos candidatos: van todos, con empatados y sin votos, y no se dice que son inventados", async () => {
  await conPortada(ESCRITORIO, "es", async (p) => {
    await abre(p);
    assert.deepEqual(await orden(p), FRUTAS.map(([, nombre]) => nombre));
    // Los empatados comparten lugar, y quien no tiene votos no lleva medalla.
    assert.deepEqual(await p.locator(".teatro .cinta-lugar").allInnerTexts(), ["🥇", "🥈", "🥉", "🥉", "5.º", "6.º", "7.º", "8.º"]);
    assert.match(await cuenta(p), /A? ?Guayaba está a 1 voto de pasar a Piña/);
    assert.match(await consejo(p), /Con tu voto basta/);
    assert.doesNotMatch(await p.locator(".teatro-cuenta").innerText(), /inventados/);
    await pieza(p, 7).focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("Home");
    assert.match(await cuenta(p), /A Membrillo le faltan 41 votos para pasar a Mango/);
    await captura(p, "teatro-real-es");
  });
});

test("la cinta del teatro cabe en los seis idiomas en un celular angosto", async () => {
  const contexto = await navegador!.newContext({ ...CELULAR, viewport: { width: 320, height: 720 }, reducedMotion: "reduce" });
  const p = await contexto.newPage();
  try {
    for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
      await p.goto(`${SITIO}/${idioma}`, { waitUntil: "load" });
      await p.locator(".teatro-ver").click();
      await p.locator(".teatro-cinta").waitFor();
      await p.locator(".teatro-mas").click();
      // Con el lector sin votos no hay carrera que probar: queda el botón de volver al orden de hoy.
      await p.locator(".teatro-cinta-probar, .teatro-cinta-volver").click();
      await pieza(p, 0).click();
      await p.waitForTimeout(200);
      const sobra = await p.locator(".teatro").evaluate((c) => [...c.querySelectorAll("button, a, p, h3")].filter((e) => {
        if (e.closest(".cinta-riel, .elige-favorito ul, .sr-only")) return false; // las dos tiras se deslizan
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
      }).map((e) => e.textContent));
      assert.deepEqual(sobra, [], idioma);
      if (idioma === "de" || idioma === "ja") await captura(p, `teatro-${idioma}-320`);
    }
  } finally {
    await contexto.close();
  }
});

test("el letrero del sonido: en los seis idiomas cabe, no tapa nada que se toque ni la función, y no promete que ya suena", async () => {
  const letrero = (p: Page) => p.locator(".teatro-letrero");
  /** Lo que el letrero tapa: nada de esto puede quedar debajo. */
  const tapa = (p: Page) => letrero(p).evaluate((l) => {
    const c = l.getBoundingClientRect();
    const debajo = [...document.querySelectorAll("h1 > *, .teatro canvas, button, a, summary, input")].filter((e) => {
      const r = e.getBoundingClientRect();
      return !l.contains(e) && !e.closest(".barra, .skip") && r.width > 0 && r.right > c.left + 1 && r.left < c.right - 1 && r.bottom > c.top + 1 && r.top < c.bottom - 1;
    }).map((e) => `${e.tagName} ${e.textContent}`);
    return { debajo, seTransparenta: !getComputedStyle(l).backgroundColor.startsWith("rgb("), sobra: c.left < 0 || c.right > innerWidth || [...l.children].some((e) => { const r = e.getBoundingClientRect(); return r.left < c.left || r.right > c.right; }) };
  });
  const seVeLibre = async (p: Page, como: string) => assert.deepEqual(await tapa(p), { debajo: [], seTransparenta: false, sobra: false }, como);
  await Promise.all((["en", "es", "de", "pt", "ja", "ko"] as const).map((idioma) => conPortada(CELULAR, idioma, async (p) => {
    const t = DICCIONARIOS[idioma].ajustes.letrero;
    await letrero(p).waitFor({ timeout: 25_000 });
    assert.equal(await letrero(p).getAttribute("data-estado"), "espera");
    assert.equal(await letrero(p).locator("p").innerText(), t.espera);
    await p.waitForTimeout(500);
    // Al llegar, sin deslizar nada, ya se ve: cuelga de la cabecera, y en la barra el altavoz lleva su aro.
    assert.equal(await p.evaluate(() => scrollY), 0);
    assert.equal(await p.locator(".ambiente > .teatro-letrero").count(), 1);
    assert.notEqual(await p.locator(".barra-altavoz .ambiente-icono").evaluate((e) => getComputedStyle(e).boxShadow), "none");
    await seVeLibre(p, `${idioma}, antes del toque`);
    await capturaDeTodo(p, `letrero-1-${idioma}`);
    if (idioma === "en") {
      const { violations } = await new AxeBuilder({ page: p }).include(".teatro-letrero").withTags(ETIQUETAS).analyze();
      assert.deepEqual(violations.map((v) => v.id), []);
    }
    // Con la cabecera fuera de la vista, sale debajo del escenario.
    await p.locator(".teatro-escenario").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await p.locator(".teatro-escenario > .teatro-letrero").waitFor();
    await p.waitForTimeout(400);
    await seVeLibre(p, `${idioma}, debajo del escenario`);
    if (idioma === "es") await capturaDeTodo(p, "letrero-escenario-es");
    // Un toque donde no hay nada: la música entra y el letrero lo dice.
    await p.locator("#teatro-titulo").tap();
    await p.locator('.teatro-letrero[data-estado="suena"]').waitFor();
    assert.equal(await letrero(p).locator("p").innerText(), t.suena);
    await seVeLibre(p, `${idioma}, sonando`);
    if (idioma === "es") await capturaDeTodo(p, "letrero-2-es");
    // Las dos elecciones, una en cada mitad de los idiomas: contesta y dice dónde se cambia.
    const como = ["en", "de", "ja"].includes(idioma) ? "bajo" : "apagado";
    await letrero(p).getByRole("button", { name: como === "bajo" ? t.bajar : t.apagar, exact: true }).tap();
    await p.locator(`.teatro-letrero[data-estado="${como}"]`).waitFor();
    assert.equal(await letrero(p).locator("p").innerText(), t[como]);
    assert.equal(await letrero(p).locator("button").count(), 0);
    await seVeLibre(p, `${idioma}, elegido`);
    if (idioma === "es" || idioma === "en") await capturaDeTodo(p, `letrero-3-${idioma}`);
    assert.deepEqual(await p.evaluate(() => [localStorage.getItem("vr-sound"), localStorage.getItem("vr-sound-low")]), como === "bajo" ? [null, "on"] : ["off", null]);
    await letrero(p).waitFor({ state: "detached", timeout: 10_000 });
  })));
  // En lo más angosto y en computadora también cabe.
  await Promise.all(([["320", { ...CELULAR, viewport: { width: 320, height: 720 } }, "de"], ["computadora", ESCRITORIO, "en"]] as const).map(([nombre, como, idioma]) => conPortada(como, idioma, async (p) => {
    await letrero(p).waitFor({ timeout: 25_000 });
    await p.waitForTimeout(500);
    await seVeLibre(p, nombre);
    await capturaDeTodo(p, `letrero-${nombre}`);
    await p.locator(".teatro-escenario").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await p.waitForTimeout(500);
    await seVeLibre(p, `${nombre}, con el escenario a la vista`);
    // Quien no toca nada: el letrero le deja su lugar a lo escrito.
    await p.locator('.teatro[data-momento="marcador"]').waitFor({ timeout: 30_000 });
    await letrero(p).waitFor({ state: "detached" });
    await p.waitForTimeout(700);
    assert.equal(await seVe(p, ".teatro-resultado"), 1);
  })));
});

test("con uno, con ninguno, con dos empatados y con tres: siempre hay función, y dice la verdad", async () => {
  const casos = [
    ["pt", "desfile", (t: Textos) => [t.teatro.solo("Proof of work", 1), t.teatro.alcanza], 1],
    ["ja", "desfile", (t: Textos) => [t.teatro.nadie], 0],
    ["de", "duelo", (t: Textos) => [t.teatro.empate("Proof of work", "Validator-list consensus", 1), t.teatro.desempata], 2],
    ["ko", "desfile", (t: Textos) => [t.teatro.empateDeMuchos(3, 1), t.teatro.desempata], 3],
  ] as const;
  await Promise.all(casos.map(([idioma, escena, dice, votos]) => conPortada(CELULAR, idioma, async (p) => {
    const t = DICCIONARIOS[idioma];
    assert.equal(await p.locator("#teatro-titulo").innerText(), FRENTE.title);
    assert.equal(await p.locator(".teatro").getAttribute("data-escena"), escena);
    assert.equal((await p.locator(".teatro .eyebrow").textContent())!.trim(), t.teatro.ceja(votos));
    // No adelanta quién gana, pero el lector de pantalla ya lo tiene.
    assert.equal(await seVe(p, ".teatro-resultado"), 0, idioma);
    assert.equal(await p.locator(".teatro-resultado").innerText(), dice(t).join(t.teatro.entreFrases));
    await p.locator(".teatro canvas").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await p.locator('.teatro[data-estado="funcion"][data-momento="duelo"]').waitFor({ timeout: 20_000 });
    await p.waitForTimeout(2_000);
    await captura(p, `real-${idioma}-1`);
    await p.locator('.teatro[data-momento="marcador"]').waitFor({ timeout: 30_000 });
    await p.waitForTimeout(3_300);
    assert.equal(await seVe(p, ".teatro-resultado"), 1);
    await captura(p, `real-${idioma}-2`);
    await p.locator(".teatro-saltar").click();
    await p.locator(".teatro-cinta").waitFor();
    assert.equal((await orden(p)).length, CONSENSOS.length);
  })));
});

test("en la primera pantalla de un celular se ve el tema y se puede votar: la tira abre la hoja con el favorito elegido", async () => {
  await conPortada({ ...CELULAR, viewport: { width: 390, height: 664 } }, "pt", async (p) => {
    // Con el aviso de medición ya contestado: ese aviso se acomoda en otra parte (components/Medicion.tsx).
    await p.locator(".aviso-medicion .secondary").click({ timeout: 2_000 }).catch(() => undefined);
    await p.locator(".aviso-medicion").waitFor({ state: "detached" });
    await p.evaluate(() => scrollTo(0, 0));
    const abajo = (sel: string) => p.locator(sel).first().evaluate((e) => e.getBoundingClientRect().bottom);
    const barra = await p.locator(".barra-voto").first().evaluate((e) => e.getBoundingClientRect().top);
    assert.ok(await abajo("#teatro-titulo") < barra, "el tema");
    assert.ok(await abajo(".elige-favorito a") < barra, "cómo votar");
    // Por nombre, no por votos.
    assert.deepEqual(await p.locator(".elige-favorito li").allInnerTexts(), POR_NOMBRE);
    const t = DICCIONARIOS.pt;
    const elegido = p.locator(".elige-favorito").getByRole("link", { name: t.teatro.votarPor("Proof of work") });
    assert.ok((await elegido.getAttribute("href"))!.includes(`/topic/${FRENTE.topic}?`), "sin JavaScript también lleva a votar");
    // La hoja le pide el tema al lector desde el navegador, a la dirección con que se compiló el sitio.
    await p.context().route("http://localhost:8000/**", (r) => {
      const cuerpo = contesta(new URL(r.request().url()));
      return r.fulfill({ status: cuerpo ? 200 : 404, headers: { "Access-Control-Allow-Origin": "*" }, json: cuerpo ?? {} });
    });
    await elegido.click();
    const hoja = p.locator("dialog.sheet[open]");
    await hoja.waitFor();
    await hoja.getByText("Proof of work").first().waitFor();
    assert.equal(new URL(p.url()).pathname, "/pt", "sin salir de la portada");
  });
});

test("los temas del frente van primero, en su orden, y los demás más abajo", async () => {
  await conPortada({ ...CELULAR, reducedMotion: "reduce" }, "pt", async (p) => {
    const t = DICCIONARIOS.pt;
    assert.deepEqual(await p.locator("#topics li strong").allInnerTexts(), [FRENTE.title, OTRO_DEL_FRENTE.title]);
    assert.equal(await p.locator("#topics .frente-va").first().innerText(), t.portada.frente.va("Proof of work", 1));
    assert.equal(await p.locator("#topics .frente-va").count(), 1, "de un tema que no llegó con sus votos no se dice nada");
    // Los demás esperan detrás de su puerta (docs/PUERTAS.md).
    assert.doesNotMatch(await p.locator("#more-topics").innerText(), /mejor fruta/);
    await p.locator("#more-topics > details > summary").click();
    assert.match(await p.locator("#more-topics").innerText(), /mejor fruta/);
    assert.doesNotMatch(await p.locator("#more-topics").innerText(), /consensus mechanism/);
    assert.ok(await p.evaluate(() => document.querySelector("#topics")!.getBoundingClientRect().top < document.querySelector("#more-topics")!.getBoundingClientRect().top));
    const { violations } = await new AxeBuilder({ page: p }).include("#topics").include(".teatro").withTags(ETIQUETAS).analyze();
    assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`), []);
  });
});
