// La música y los sonidos empiezan encendidos (docs/SONIDO_Y_ANIMACION.md), en
// un navegador de verdad: qué suena al abrir, qué con el primer toque y que
// apagar sea un solo toque. No se puede oír aquí: se apunta cada nota que la
// página le pide al navegador y a qué hora la quiere, y se mide la señal que
// llega a la bocina. También que todo lo que se toca conteste y que la fiesta
// espere a quien está en Xaman.
//
// Usa el teatro de prueba (/theater): es el mismo de la portada y siempre tiene
// función, sin necesitar un lector. Esa página abre solo para el admin
// (components/SoloElAdmin.tsx), así que aquí se entra como admin.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { EN } from "../lib/i18n/en.ts";
import { familyNotes } from "../lib/sound.ts";
import { SE_TOCA } from "../lib/toques.ts";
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

type Apuntes = {
  contextos: number; notas: { pedida: number; para: number }[]; bajadas: number;
  /** Lo más fuerte que ha salido hacia la bocina desde que se puso en cero, y la energía de ese rato. */
  pico: number; energia: number; desde: number;
};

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
    const apuntes: Apuntes = { contextos: 0, notas: [], bajadas: 0, pico: 0, energia: 0, desde: 0 };
    Object.assign(window, { apuntes });
    // Un medidor en todo lo que se conecta a la bocina: lo que se mide es lo que se oiría.
    const conecta = AudioNode.prototype.connect as (this: AudioNode, a: AudioNode | AudioParam, ...que: number[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, a: AudioNode | AudioParam, ...que: number[]) {
      if (a === this.context.destination) {
        const medidor = this.context.createAnalyser();
        // Guarda dos tercios de segundo: si la página está ocupada y tarda en mirar, no se le va un toque.
        medidor.fftSize = 32768;
        const onda = new Float32Array(32768);
        const ritmo = this.context.sampleRate;
        conecta.call(this, medidor);
        setInterval(() => {
          medidor.getFloatTimeDomainData(onda);
          // Solo lo que salió desde que se puso en cero.
          const viejo = Math.max(0, onda.length - Math.floor((performance.now() - apuntes.desde) / 1000 * ritmo));
          let suma = 0;
          for (let i = viejo; i < onda.length; i++) {
            apuntes.pico = Math.max(apuntes.pico, Math.abs(onda[i]));
            suma += onda[i] ** 2 - (i - viejo >= 2048 ? onda[i - 2048] ** 2 : 0);
            if (i - viejo >= 2047) apuntes.energia = Math.max(apuntes.energia, suma / 2048);
          }
        }, 60);
      }
      return conecta.call(this, a, ...que);
    } as typeof AudioNode.prototype.connect;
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
/** El altavoz que se ve: arriba en la computadora, en la barra en el celular. */
const boton = (p: Page) => p.locator(".sound-toggle:visible");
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
    assert.equal(await p.locator(".sound-toggle[data-espera]:visible").count(), 1);

    // Un toque en cualquier parte, donde no hay nada que apretar.
    if (equipo === "celular") await p.locator("#titulo").tap();
    else await p.locator("#titulo").click();
    await conNotas(p);
    await p.locator(".sound-toggle:not([data-espera]):visible").waitFor();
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

const letrero = (p: Page) => p.locator(".teatro-letrero");

test("el letrero: apagar desde ahí, como primer toque, no deja oír nada y se recuerda", () => en("/en/theater", CELULAR, null, async (p) => {
  await letrero(p).waitFor({ timeout: 20_000 });
  assert.equal(await letrero(p).locator("p").innerText(), EN.ajustes.letrero.espera);
  // Un toque como el de un dedo, ya con el letrero quieto. El `tap` de Playwright desliza la página si algo
  // se mueve: el letrero se iba al escenario y el toque caía en la guirnalda, que sí enciende la música.
  const apagar = letrero(p).getByRole("button", { name: EN.ajustes.letrero.apagar });
  await letrero(p).evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
  const donde = (await apagar.boundingBox())!;
  await p.touchscreen.tap(donde.x + donde.width / 2, donde.y + donde.height / 2);
  await letrero(p).getByText(EN.ajustes.letrero.apagado).waitFor();
  await p.waitForTimeout(600);
  assert.deepEqual([(await apuntes(p)).contextos, (await apuntes(p)).notas.length], [0, 0]);
  assert.equal(await elegido(p), "off");
  assert.equal(await boton(p).getAttribute("aria-pressed"), "false");
  await letrero(p).waitFor({ state: "detached" });
  // Otra visita: sigue apagado y ya no hay nada que preguntar.
  await p.evaluate(() => sessionStorage.clear());
  await p.reload();
  await enFuncion(p);
  await p.waitForTimeout(400);
  assert.equal(await letrero(p).count(), 0);
}));

test("el letrero sale en las dos primeras visitas, una vez en cada una; con el teclado, el foco no se pierde", () => en("/en/theater", ESCRITORIO, null, async (p) => {
  for (let visita = 1; visita <= 3; visita++) {
    if (visita > 1) { await p.evaluate(() => sessionStorage.clear()); await p.reload(); }
    await enFuncion(p);
    if (visita === 3) break;
    await letrero(p).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await p.waitForFunction((n) => localStorage.getItem("vr-letrero-sonido") === String(n), visita);
    await p.reload();
    await enFuncion(p);
    await p.waitForTimeout(400);
    assert.equal(await letrero(p).count(), 0, "en la misma visita no se repite");
  }
  await p.waitForTimeout(400);
  assert.equal(await letrero(p).count(), 0, "a la tercera ya no");
  // Con el teclado: elegir y, cuando el letrero se va, seguir donde estaba: en el altavoz.
  await p.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
  await p.reload();
  await letrero(p).getByRole("button", { name: EN.ajustes.letrero.bajar }).focus();
  await p.keyboard.press("Enter");
  await letrero(p).getByText(EN.ajustes.letrero.bajo).waitFor();
  assert.ok(await letrero(p).locator("p").evaluate((e) => document.activeElement === e), "el foco, en lo que contesta");
  await letrero(p).waitFor({ state: "detached" });
  await p.waitForFunction(() => Boolean(document.activeElement?.closest(".ambiente, .teatro-escenario")));
  assert.equal(await p.evaluate(() => localStorage.getItem("vr-sound-low")), "on");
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
  await p.locator(".sound-toggle:not([data-espera]):visible").waitFor();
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

// ---- Todo lo que se toca contesta ----

const cuantas = async (p: Page) => (await apuntes(p)).notas.length;
/** Mide lo que sale hacia la bocina mientras pasa `ms`. */
async function mide(p: Page, haz: () => Promise<unknown>, ms = 700) {
  await p.evaluate(() => Object.assign((window as unknown as { apuntes: Apuntes }).apuntes, { pico: 0, energia: 0, desde: performance.now() }));
  await haz();
  await p.waitForTimeout(ms);
  const { pico, energia } = await apuntes(p);
  return { pico, dB: Math.round(10 * Math.log10(energia || 1e-9)) };
}
/** Espera a que se apague la cola de lo que sonó antes: si no, se mide la suma de los dos. */
async function calmado(p: Page) {
  for (let i = 0; i < 25; i++) if ((await mide(p, async () => {}, 160)).pico < 0.002) return;
}
const enDecibeles = (x: number) => `${Math.round(20 * Math.log10(x || 1e-6))} dB`;

/** Cuántas cosas se tocan en cada página, repartidas de arriba a abajo. */
const POR_PAGINA = 24;
for (const ruta of ["/en", "/en/guide/wallet", "/en/help", "/en/trove", "/en/jury-room", "/en/search", "/en/galaxy", "/en/identity"]) {
  test(`en el celular, todo lo que se toca en ${ruta} contesta`, () => en(ruta, { ...CELULAR, reducedMotion: "reduce" }, null, async (p) => {
    await p.locator(".sound-toggle:visible").waitFor();
    await p.waitForTimeout(400);
    await p.touchscreen.tap(2, 400);
    await p.locator(".sound-toggle:not([data-espera]):visible").waitFor();
    // Se oye el toque, pero la página no hace nada con él: aquí solo importa si contesta.
    await p.evaluate(() => document.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); }, true));
    const total = await p.evaluate((sel) => {
      const seVe = (el: Element) => (el as HTMLElement).checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getBoundingClientRect().width > 8;
      const todos = [...document.querySelectorAll(sel)].filter((el) => seVe(el)
        && !el.matches(':disabled, [aria-disabled="true"], .sound-toggle, select, input'));
      Object.assign(window, { todos });
      return todos.length;
    }, SE_TOCA);
    assert.ok(total > 5, `${total} cosas que se tocan`);
    const mudos: string[] = [];
    let tocados = 0;
    for (let i = 0; i < Math.min(POR_PAGINA, total); i++) {
      const lugar = await p.evaluate((cual) => {
        const el = (window as unknown as { todos: HTMLElement[] }).todos[cual];
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const { x, y, width, height } = el.getBoundingClientRect();
        const [cx, cy] = [x + width / 2, y + height / 2];
        const arriba = document.elementFromPoint(cx, cy);
        return arriba && el.contains(arriba) ? { cx, cy, que: `${el.tagName.toLowerCase()} "${el.textContent!.trim().slice(0, 40)}"` } : null;
      }, Math.floor((i * total) / Math.min(POR_PAGINA, total)));
      if (!lugar) continue; // la barra de abajo lo tapa, o el enlace se parte en dos renglones
      const antes = await cuantas(p);
      await p.waitForTimeout(90);
      await p.touchscreen.tap(lugar.cx, lugar.cy);
      await p.waitForTimeout(30);
      tocados++;
      if (await cuantas(p) === antes) mudos.push(lugar.que);
    }
    console.log(`toques ${ruta}: ${total} en la página, ${tocados} tocados, ${mudos.length} mudos`);
    assert.ok(tocados > 5, `solo ${tocados} tocados`);
    assert.deepEqual(mudos, []);
  }));
}

test("cada sonido llega a la bocina, y el del toque no se pierde junto a la fiesta", () => en("/en/identity", { ...ESCRITORIO, reducedMotion: "reduce" }, null, async (p) => {
  // Lo primero que se toca en la página, que además despierta el audio: el botón de Ajustes.
  const unToque = () => mide(p, () => p.locator(".ajustes-boton:visible").first().click());
  const primero = await unToque();
  await p.locator(".sound-toggle:not([data-espera]):visible").waitFor();
  await p.keyboard.press("Escape");
  await p.locator("dialog[open]").waitFor({ state: "detached" });
  await calmado(p);
  const silencio = await mide(p, async () => {}, 300);
  assert.ok(silencio.pico < 0.001, `sin tocar nada hay señal: ${silencio.pico}`);
  const botones = p.locator(".id-sonidos button");
  const medidas: Record<string, { pico: number; dB: number }> = {};
  for (let i = 0; i < await botones.count(); i++) {
    const nombre = (await botones.nth(i).textContent())!.trim();
    await calmado(p);
    medidas[nombre] = await mide(p, () => botones.nth(i).click(), 1100);
  }
  for (const [nombre, m] of Object.entries(medidas)) console.log(`medida ${nombre}: pico ${enDecibeles(m.pico)}, cuerpo ${m.dB} dB`);
  assert.equal(Object.keys(medidas).length, 16);
  for (const [nombre, m] of Object.entries(medidas)) {
    assert.ok(m.pico > 0.05, `${nombre} casi no sale: ${enDecibeles(m.pico)}`);
    assert.ok(m.pico <= 1, `${nombre} satura`);
  }
  // El primer toque de la página sale tan fuerte como los que siguen.
  await calmado(p);
  const otro = await unToque();
  for (const [cual, m] of [["el primer toque", primero], ["otro toque", otro]] as const) {
    console.log(`medida (${cual}): pico ${enDecibeles(m.pico)}, cuerpo ${m.dB} dB`);
    assert.ok(m.pico > 0.12, `${cual} casi no sale: ${enDecibeles(m.pico)}`);
  }
  assert.ok(primero.pico > otro.pico * 0.7, `el primer toque sale más bajo: ${enDecibeles(primero.pico)} contra ${enDecibeles(otro.pico)}`);
  // Con el volumen bajo, el mismo toque sale unos 10 dB menos, y todavía se oye.
  const hoja = p.locator("dialog[open]");
  await hoja.getByRole("switch", { name: EN.ajustes.volumen.titulo }).click();
  await p.keyboard.press("Escape");
  await hoja.waitFor({ state: "detached" });
  await calmado(p);
  const bajito = await unToque();
  console.log(`medida (volumen bajo): pico ${enDecibeles(bajito.pico)}, cuerpo ${bajito.dB} dB`);
  assert.ok(bajito.pico > otro.pico * 0.22 && bajito.pico < otro.pico * 0.4, `${enDecibeles(bajito.pico)} contra ${enDecibeles(otro.pico)}`);
}));

test("lo que no salió se dice con su sonido, además del aviso escrito: una vez, y no por escribir", () => en("/en/contact", { ...CELULAR, reducedMotion: "reduce" }, null, async (p) => {
  const mandar = p.locator(".contact-form button[type=submit]");
  await mandar.waitFor();
  await p.touchscreen.tap(2, 400);
  await p.locator(".sound-toggle:not([data-espera]):visible").waitFor();
  await p.waitForTimeout(400);
  const antes = await cuantas(p);
  const { pico } = await mide(p, () => mandar.tap(), 900);
  await p.locator('.contact [role="alert"]').first().waitFor();
  // Primero la tecla del toque, y luego las del fallo: su ritmo es suyo.
  const horas = (await apuntes(p)).notas.slice(antes).map((n) => n.para);
  const ritmo = (de: number[]) => [...new Set(de.map((h) => Math.round((h - Math.min(...de)) * 100)))];
  const golpes = familyNotes("fallo").map((n) => n.at);
  assert.deepEqual(ritmo(horas.slice(-3 * golpes.length)), ritmo(golpes), horas.join(" "));
  assert.equal(horas.length, 3 + 3 * golpes.length, "la tecla del toque y el fallo, nada más");
  assert.ok(pico > 0.05, `casi no sale: ${enDecibeles(pico)}`);
}));

test("apagar calla lo que va sonando, y encender contesta en el momento", () => en("/en/parties", ESCRITORIO, null, async (p) => {
  const boton1 = p.locator(".fiestas-voto button");
  await boton1.first().waitFor();
  // Es el primer toque de la página: el audio apenas despierta, y la fiesta lo espera hasta cinco segundos
  // (PARTY_PATIENCE, lib/sound.ts). Aquí se espera igual: en una máquina cargada tarda más de un segundo.
  await mide(p, () => boton1.nth(3).click(), 0);
  await p.waitForFunction(() => (window as unknown as { apuntes: Apuntes }).apuntes.energia > 1e-5, undefined, { timeout: 7_000 })
    .catch(() => assert.fail("la fiesta más grande no llegó a sonar"));
  await p.waitForTimeout(500);
  await boton(p).click();
  await p.waitForTimeout(400);
  const callada = await mide(p, async () => {}, 900);
  assert.ok(callada.pico < 0.002, `apagado sigue saliendo ${enDecibeles(callada.pico)}`);
  const saludo = await mide(p, () => boton(p).click(), 700);
  assert.ok(saludo.pico > 0.05);
}));

test("el voto que se confirma con la persona en Xaman: la fanfarria y el papel salen al volver", () => en("/en/parties", CELULAR, null, async (p) => {
  const gratis = p.locator(".fiestas-voto button").nth(1);
  await gratis.waitFor();
  await p.locator("#titulo").tap();
  await p.locator(".sound-toggle:not([data-espera]):visible").waitFor();
  const seVe = (como: string) => p.evaluate((v) => {
    Object.defineProperty(document, "visibilityState", { value: v, configurable: true });
    Object.defineProperty(document, "hidden", { value: v === "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, como);
  await p.waitForTimeout(300);
  const antes = await cuantas(p);
  await seVe("hidden");
  await gratis.tap();
  await p.waitForTimeout(1500);
  assert.equal(await cuantas(p), antes, "nada suena mientras no está");
  assert.equal(await p.locator(".fiesta-encima").count(), 0, "ni cae papel");
  const alVolver = await mide(p, () => seVe("visible"), 1000);
  assert.ok(await cuantas(p) > antes + 15, "la fanfarria entera");
  assert.ok(alVolver.pico > 0.05);
  assert.equal(await p.locator(".fiesta-encima").count(), 1);
}));

test("Ajustes: el sonido al tocar está a la vista y manda solo sobre los toques", () => en("/en/help", { ...CELULAR, reducedMotion: "reduce" }, null, async (p) => {
  await p.locator(".ajustes-boton:visible").first().tap();
  const hoja = p.locator("dialog[open]");
  const toques = hoja.getByRole("switch", { name: EN.ajustes.toques.titulo });
  assert.equal(await toques.getAttribute("aria-checked"), "true");
  await toques.tap();
  assert.equal(await toques.getAttribute("aria-checked"), "false");
  await p.waitForTimeout(300);
  let antes = await cuantas(p);
  await hoja.getByRole("switch", { name: EN.cabecera.animaciones }).tap();
  await p.waitForTimeout(200);
  assert.equal(await cuantas(p), antes);
  await toques.tap();
  await p.waitForTimeout(200);
  assert.ok(await cuantas(p) > antes, "al encenderlo se oye");
  // Con el sonido apagado no hay nada que encender aquí: lo dice.
  await hoja.getByRole("switch", { name: EN.cabecera.sonido, exact: true }).tap();
  antes = await cuantas(p);
  // `force`: está marcado como apagado, pero se deja tocar para decir por qué.
  await toques.tap({ force: true });
  await hoja.getByText(EN.ajustes.toques.primero).waitFor();
  assert.equal(await cuantas(p), antes);
}));
