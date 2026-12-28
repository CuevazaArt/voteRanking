// La música y los sonidos empiezan encendidos (docs/SONIDO_Y_ANIMACION.md), en
// un navegador de verdad: qué suena al abrir, qué con el primer toque y que
// apagar sea un solo toque. No se puede oír aquí: se apunta cada nota que la
// página le pide al navegador y a qué hora la quiere.
//
// Usa el teatro de prueba (/theater): es el mismo de la portada y siempre tiene
// función, sin necesitar un lector. Esa página abre solo para el admin
// (components/SoloElAdmin.tsx), así que aquí se entra como admin.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { entrarComoAdmin } from "./admin.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3291;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference",
};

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

type Apuntes = { contextos: number; notas: { pedida: number; para: number }[]; bajadas: number };

// Playwright mira la página como si la persona la hubiera tocado (cada
// `evaluate` cuenta como un gesto). Por eso aquí se le quita al navegador su
// propia cuenta de toques y el sitio usa la suya; la última prueba lo revisa
// con la cuenta de verdad, sin preguntarle nada a la página.
async function en(
  ruta: string, opciones: BrowserContextOptions, elegido: string | null, prueba: (p: Page) => Promise<void>, deVerdad = false,
) {
  const contexto = await navegador!.newContext(opciones);
  await entrarComoAdmin(contexto);
  const p = await contexto.newPage();
  p.setDefaultTimeout(15_000);
  const quejas: string[] = [];
  p.on("pageerror", (e) => quejas.push(String(e)));
  p.on("console", (m) => { if (/audiocontext|autoplay/i.test(m.text())) quejas.push(m.text()); });
  await p.addInitScript(([valor, deVerdad]) => {
    if (!deVerdad) Object.defineProperty(Navigator.prototype, "userActivation", { value: undefined });
    localStorage.setItem("vr_medicion", "no");
    if (typeof valor === "string" && !localStorage.getItem("vr-sound")) localStorage.setItem("vr-sound", valor);
    const apuntes: Apuntes = { contextos: 0, notas: [], bajadas: 0 };
    Object.assign(window, { apuntes });
    const Original = window.AudioContext;
    window.AudioContext = class extends Original { constructor() { super(); apuntes.contextos++; } };
    for (const clase of [OscillatorNode, AudioBufferSourceNode]) {
      const start = clase.prototype.start;
      clase.prototype.start = function (this: AudioScheduledSourceNode, ...que: [number?]) {
        apuntes.notas.push({ pedida: this.context.currentTime, para: que[0] ?? 0 });
        return start.apply(this, que);
      };
    }
    const apaga = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (...que) { apuntes.bajadas++; return apaga.apply(this, que); };
    // Lo que la página cuenta sola, para no tener que preguntárselo.
    if (deVerdad) setInterval(() => console.log(`apuntes ${JSON.stringify([apuntes.contextos, apuntes.notas.length, soundState()])}`), 200);
    function soundState() { return document.querySelector(".sound-toggle")?.hasAttribute("data-espera") ? "espera" : "suena"; }
  }, [elegido, deVerdad] as const);
  try {
    // La muestra sale cuando la página sabe que quien mira es admin. Se espera esa respuesta sin
    // preguntarle nada a la página, que para el navegador contaría como un toque.
    const sesion = p.waitForResponse((r) => new URL(r.url()).pathname === "/api/forum/me");
    await p.goto(`${SITIO}${ruta}`, { waitUntil: "load" });
    await sesion;
    await prueba(p);
    assert.deepEqual(quejas, [], "el navegador no se queja del audio");
  } finally {
    await contexto.close();
  }
}

const apuntes = (p: Page) => p.evaluate(() => (window as unknown as { apuntes: Apuntes }).apuntes);
const boton = (p: Page) => p.locator(".sound-toggle");
const enFuncion = (p: Page) => p.locator('.teatro[data-estado="funcion"]').waitFor();
const conNotas = (p: Page) => p.waitForFunction(() => (window as unknown as { apuntes: Apuntes }).apuntes.notas.length > 0);
const elegido = (p: Page) => p.evaluate(() => localStorage.getItem("vr-sound"));

for (const [equipo, opciones] of [["computadora", ESCRITORIO], ["celular", CELULAR]] as const) {
  test(`en ${equipo}: nada antes del primer toque; con él, la música entra a tiempo y sin golpe`, () => en("/en/theater", opciones, null, async (p) => {
    await enFuncion(p);
    // La función corre callada, sin pedir audio, y el botón lo dice.
    await p.waitForTimeout(1500);
    assert.deepEqual([(await apuntes(p)).contextos, (await apuntes(p)).notas.length], [0, 0]);
    assert.equal(await boton(p).getAttribute("aria-pressed"), "true");
    assert.equal(await boton(p).getAttribute("title"), "Sound is on. It starts with your first tap or key");
    assert.equal(await p.locator(".sound-toggle[data-espera]").count(), 1);

    // Un toque en cualquier parte, donde no hay nada que apretar.
    if (equipo === "celular") await p.locator("#titulo").tap();
    else await p.locator("#titulo").click();
    await conNotas(p);
    await p.locator(".sound-toggle:not([data-espera])").waitFor();
    assert.equal(await boton(p).getAttribute("title"), "Turn the sound off");
    const { contextos, notas } = await apuntes(p);
    assert.equal(contextos, 1, "un solo contexto para todo el sitio");
    // Lo que ya pasó no suena: nada se pide para antes, ni se amontona al entrar.
    assert.ok(notas.every((n) => n.para === 0 || n.para >= n.pedida - 0.01), "ninguna nota atrasada");
    const alEntrar = notas.filter((n) => n.para - n.pedida < 0.15).length;
    assert.ok(alEntrar <= 12, `${alEntrar} notas de golpe`);
    assert.ok(notas.length > 40, "sigue la música de la función");
    assert.equal(await elegido(p), null, "tocar la página no elige por la persona");

    // Apagar: un toque en la cabecera, y se calla en el momento.
    await boton(p).click();
    assert.equal(await boton(p).getAttribute("aria-pressed"), "false");
    assert.ok((await apuntes(p)).bajadas > 0, "la música que ya sonaba se baja");
    assert.equal(await elegido(p), "off");
  }));
}

test("si lo primero que se toca es el botón de sonido, se apaga sin que suene nada, y así se queda", () => en("/en/theater", ESCRITORIO, null, async (p) => {
  await enFuncion(p);
  await boton(p).click();
  assert.equal(await boton(p).getAttribute("aria-pressed"), "false");
  await p.locator("#titulo").click();
  await p.waitForTimeout(600);
  assert.equal((await apuntes(p)).notas.length, 0);
  // Con el teclado es igual, y la próxima visita lo recuerda.
  await p.reload();
  await enFuncion(p);
  assert.equal(await boton(p).getAttribute("aria-pressed"), "false");
  await p.locator("#titulo").click();
  await p.waitForTimeout(600);
  assert.equal((await apuntes(p)).notas.length, 0);
  // Encenderlo a media función trae la música desde donde va.
  await boton(p).press("Enter");
  await p.waitForFunction(() => (window as unknown as { apuntes: Apuntes }).apuntes.notas.length > 40);
  assert.equal(await elegido(p), "on");
}));

test("quien ya lo había apagado sigue en silencio", () => en("/en/theater", ESCRITORIO, "off", async (p) => {
  await enFuncion(p);
  assert.equal(await boton(p).getAttribute("aria-pressed"), "false");
  await p.locator("#titulo").click();
  await p.locator(".idioma summary, details summary").first().click();
  await p.waitForTimeout(500);
  assert.deepEqual([(await apuntes(p)).contextos, (await apuntes(p)).notas.length], [0, 0]);
}));

test("al irse a otra pestaña la música se calla", () => en("/en/theater", ESCRITORIO, null, async (p) => {
  await enFuncion(p);
  await p.locator("#titulo").click();
  await conNotas(p);
  const antes = (await apuntes(p)).bajadas;
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  assert.ok((await apuntes(p)).bajadas > antes);
}));

test("con menos movimiento no hay función ni música: el primer toque solo hace su propio sonido", () => en("/en/theater", { ...ESCRITORIO, reducedMotion: "reduce" }, null, async (p) => {
  await p.waitForTimeout(800);
  await p.locator("#titulo").click();
  await p.locator(".sound-toggle:not([data-espera])").waitFor();
  assert.equal((await apuntes(p)).notas.length, 0);
  // Los sonidos cortos también empiezan encendidos: abrir el menú de idioma suena, y es corto.
  await p.locator("header details summary").first().click();
  await conNotas(p);
  assert.ok((await apuntes(p)).notas.length <= 4);
}));

test("con las reglas de verdad del navegador: callado hasta un toque real", () => en("/en/theater", ESCRITORIO, null, async (p) => {
  const dicho: string[] = [];
  p.on("console", (m) => { if (m.text().startsWith("apuntes ")) dicho.push(m.text().slice(8)); });
  await new Promise((listo) => setTimeout(listo, 3000));
  assert.equal(dicho.at(-1), '[0,0,"espera"]');
  await p.mouse.click(640, 700);
  await new Promise((listo) => setTimeout(listo, 1500));
  const [contextos, notas, estado] = JSON.parse(dicho.at(-1)!);
  assert.deepEqual([contextos, estado], [1, "suena"]);
  assert.ok(notas > 40, `${notas} notas`);
}, true));
