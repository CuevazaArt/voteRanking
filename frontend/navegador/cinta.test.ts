// La cinta, "Your Ribbon" (docs/CINTA.md), en un navegador de verdad:
//
// - se arrastra con el ratón y con el dedo, y también se mueve sin arrastrar:
//   con los botones y con el teclado (WCAG 2.5.7 y 2.1.1),
// - deslizar el dedo recorre la cinta sin mover piezas,
// - sin cuenta se queda en el navegador; con cuenta pasa a ella, y si había
//   dos pregunta con cuál quedarse (la cuenta es de mentira: se contesta aquí),
// - nunca cambia la tabla ni manda un voto,
// - después de votar, la cámara empieza de cerca y termina en la cinta entera.
//
// Corre después de `npm run build`, con `npm run test:navegador`.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Locator, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { decirQueNo, decirQueSi } from "./confirmar.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3205;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RUTA = "/en/topic/most-powerful";

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "no-preference" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference",
};
const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string, selector?: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  const path = `${CAPTURAS}/${nombre}.png`;
  if (selector) await p.locator(selector).screenshot({ path });
  else await p.screenshot({ path });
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

/** La cinta espera detrás de su puerta (docs/PUERTAS.md). */
async function abrirCinta(p: Page) {
  await p.locator("#my-ribbon > details > summary").click();
  await p.locator(".cinta-pieza").first().waitFor();
}

async function conPagina(opciones: BrowserContextOptions, prueba: (p: Page) => Promise<void>, antes?: (p: Page) => Promise<void>) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en-US" });
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await antes?.(p);
    await p.goto(`${SITIO}${RUTA}`, { waitUntil: "networkidle" });
    await abrirCinta(p);
    await p.locator(".cinta-riel").scrollIntoViewIfNeeded();
    await prueba(p);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
}

/** Los nombres de las piezas, de izquierda a derecha como están en el documento. */
const orden = (p: Page) => p.locator(".cinta-nombre").allInnerTexts();
/** Lo mismo, pero como se ven: por su lugar en la pantalla. */
const aLaVista = (p: Page) => p.locator(".cinta-pieza").evaluateAll((l) => l
  .map((e) => ({ x: e.getBoundingClientRect().left, n: e.querySelector(".cinta-nombre")!.textContent! }))
  .sort((a, b) => a.x - b.x).map((e) => e.n));
const pieza = (p: Page, n: number) => p.locator(".cinta-pieza button").nth(n);
const centro = async (p: Page, n: number) => {
  const c = (await pieza(p, n).boundingBox())!;
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
};
const tabla = (p: Page) => p.locator(".arena-list").innerText();
const aviso = (p: Page) => p.locator(".cinta > [role=status]").innerText();
const asentada = (p: Page) => p.waitForTimeout(900);

test("con el ratón: la pieza se levanta, las vecinas se abren y se queda donde cae", async () => {
  await conPagina(ESCRITORIO, async (p) => {
    const antes = await orden(p);
    const votos = await tabla(p);
    assert.ok(antes.length >= 4);
    const de = await centro(p, 3), a = await centro(p, 1);
    await p.mouse.move(de.x, de.y);
    await p.mouse.down();
    await p.mouse.move(de.x - 30, de.y - 6, { steps: 4 });
    await p.mouse.move(a.x, a.y, { steps: 12 });
    await p.waitForTimeout(350);
    assert.equal(await p.locator(".cinta-pieza[data-en-mano]").count(), 1);
    assert.equal(await p.locator(".cinta-hueco").count(), 1, "se ve dónde va a caer");
    // Las vecinas ya hicieron lugar, sin haber soltado.
    const vista = await aLaVista(p);
    assert.equal(vista[1], antes[3]);
    assert.equal(vista[2], antes[1]);
    assert.deepEqual(await orden(p), antes, "todavía no cambia nada");
    await captura(p, "ribbon-arrastrando-computadora", ".cinta");
    await p.mouse.up();
    // El jugo de la caída: chispas, la onda del listón, el aplastón y el empujón a las vecinas.
    await p.waitForTimeout(240);
    assert.ok(await p.locator(".cinta-chispas i").count() >= 10, "saltan chispas");
    assert.equal(await p.locator(".cinta-onda").count(), 1, "la onda corre por el listón");
    assert.equal(await p.locator(".cinta-rebote[data-rebote]").count(), 1, "la pieza se aplasta al caer");
    assert.equal(await p.locator(".cinta-rebote[data-empuje]").count(), 2, "las dos vecinas sienten el golpe");
    await captura(p, "ribbon-cayendo", ".cinta");
    await asentada(p);
    const espero = [antes[0], antes[3], antes[1], antes[2], ...antes.slice(4)];
    assert.deepEqual(await orden(p), espero);
    assert.deepEqual(await aLaVista(p), espero);
    assert.match(await aviso(p), new RegExp(`${antes[3]} is now 2nd of ${antes.length}`));
    assert.equal(await tabla(p), votos, "la tabla de la comunidad no se mueve");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    // Y al otro lado: del segundo al último.
    const b = await centro(p, 1), fin = await centro(p, antes.length - 1);
    await p.mouse.move(b.x, b.y);
    await p.mouse.down();
    await p.mouse.move(fin.x + 20, fin.y, { steps: 14 });
    await p.mouse.up();
    await asentada(p);
    assert.equal((await orden(p)).at(-1), antes[3]);
    // Sigue ahí al volver a la página.
    const quedo = await orden(p);
    await p.reload({ waitUntil: "networkidle" });
    await abrirCinta(p);
    assert.deepEqual(await orden(p), quedo);
    assert.match(await p.locator(".cinta-guardado").innerText(), /Saved in this browser/);
    // Empezar de nuevo pregunta antes: sin el sí la cinta sigue como estaba y el foco vuelve al botón.
    const empezar = p.locator(".cinta-pie").getByRole("button", { name: "Start over" });
    await empezar.click();
    await decirQueNo(p, "Start over");
    assert.deepEqual(await orden(p), quedo, "decir que no cambió la cinta");
    assert.ok(await empezar.evaluate((b) => b === document.activeElement), "el foco no volvió a Empezar de nuevo");
    // Con el sí vuelve al orden de todos, y se puede deshacer.
    await empezar.click();
    await decirQueSi(p, "Start over");
    assert.deepEqual(await orden(p), antes);
    await p.getByRole("button", { name: "Undo" }).click();
    assert.deepEqual(await orden(p), quedo);
  });
});

test("Escape a medio arrastre la regresa, y un clic suelto solo la levanta", async () => {
  await conPagina(ESCRITORIO, async (p) => {
    const antes = await orden(p);
    const de = await centro(p, 0), a = await centro(p, 2);
    await p.mouse.move(de.x, de.y);
    await p.mouse.down();
    await p.mouse.move(a.x, a.y, { steps: 10 });
    await p.keyboard.press("Escape");
    await p.mouse.up();
    await asentada(p);
    assert.deepEqual(await aLaVista(p), antes);
    await pieza(p, 2).click();
    assert.equal(await pieza(p, 2).getAttribute("aria-pressed"), "true");
    assert.deepEqual(await orden(p), antes);
    await pieza(p, 2).click();
    assert.equal(await pieza(p, 2).getAttribute("aria-pressed"), "false");
  });
});

test("sin arrastrar: con los botones, y el primer lugar ofrece el voto de siempre", async () => {
  await conPagina(ESCRITORIO, async (p) => {
    const antes = await orden(p);
    assert.match(await p.locator(".cinta-voto").innerText(), /Put your favorite first/);
    await pieza(p, 2).click();
    const mandos = p.getByRole("group", { name: `Move ${antes[2]}` });
    await mandos.getByRole("button", { name: "Up one" }).click();
    assert.equal((await orden(p))[1], antes[2]);
    await mandos.getByRole("button", { name: "To the top" }).click();
    assert.equal((await orden(p))[0], antes[2]);
    // En la orilla el botón no hace nada, pero no pierde el foco.
    const sube = mandos.getByRole("button", { name: "Up one" });
    await sube.focus();
    await p.keyboard.press("Enter");
    assert.equal(await sube.getAttribute("aria-disabled"), "true");
    assert.ok(await sube.evaluate((b) => b === document.activeElement));
    assert.equal(await mandos.getByRole("link").getAttribute("href"), "/en/jury-room?topic=most-powerful");
    await asentada(p);
    await captura(p, "ribbon-computadora", ".cinta");
    const voto = p.locator(".cinta-voto");
    assert.match(await voto.innerText(), new RegExp(`${antes[2]}[\\s\\S]*has no price`));
    await voto.getByRole("button", { name: "Make this my vote" }).click();
    await p.locator("dialog[open]").waitFor({ state: "visible" });
    assert.match(await p.locator("#voto-titulo").innerText(), new RegExp(antes[2]));
  });
});

test("con el teclado: recorrer, levantar, mover, soltar y arrepentirse", async () => {
  await conPagina(ESCRITORIO, async (p) => {
    const antes = await orden(p);
    const foco = () => p.evaluate(() => document.activeElement?.querySelector(".cinta-nombre")?.textContent ?? null);
    await pieza(p, 0).focus();
    // Un solo alto del tabulador para toda la cinta.
    assert.equal(await p.locator('.cinta-pieza button[tabindex="0"]').count(), 1);
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("ArrowRight");
    assert.equal(await foco(), antes[2]);
    assert.deepEqual(await orden(p), antes, "recorrer no mueve");
    await p.keyboard.press("Enter");
    await p.keyboard.press("ArrowLeft");
    assert.equal(await foco(), antes[2], "el foco se queda en la pieza que se mueve");
    await p.keyboard.press("Home");
    assert.equal(await foco(), antes[2]);
    assert.equal((await orden(p))[0], antes[2]);
    assert.match(await aviso(p), /now 1st of/);
    // Caer en el primer lugar se festeja: gira la roseta y las chispas son las grandes.
    assert.equal(await p.locator(".cinta-roseta[data-fiesta]").count(), 1);
    assert.equal(await p.locator(".cinta-chispas[data-primero]").count(), 1);
    await p.waitForTimeout(260);
    await captura(p, "ribbon-primer-lugar", ".cinta");
    // Más allá de la orilla no hay nada: la pieza topa y se queda.
    await p.keyboard.press("ArrowLeft");
    assert.equal(await p.locator(".cinta-rebote[data-tope]").count(), 1, "en la orilla, la pieza topa");
    assert.equal((await orden(p))[0], antes[2]);
    await p.keyboard.press("Escape");
    assert.deepEqual(await orden(p), antes, "Escape la regresa a donde estaba");
    assert.equal(await foco(), antes[2]);
    await p.keyboard.press("Enter");
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Enter");
    assert.equal((await orden(p))[3], antes[2]);
    assert.match(await aviso(p), /stays 4th/);
  });
});

/** Un dedo de verdad, por el protocolo del navegador: Playwright solo sabe dar toques. */
async function dedo(p: Page) {
  const cdp = await p.context().newCDPSession(p);
  const manda = (type: "touchStart" | "touchMove" | "touchEnd", punto?: { x: number; y: number }) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: punto ? [punto] : [] });
  return {
    baja: (x: number, y: number) => manda("touchStart", { x, y }),
    async va(de: { x: number; y: number }, a: { x: number; y: number }, pasos = 12) {
      for (let i = 1; i <= pasos; i++) {
        await manda("touchMove", { x: de.x + ((a.x - de.x) * i) / pasos, y: de.y + ((a.y - de.y) * i) / pasos });
        await p.waitForTimeout(16);
      }
    },
    sube: () => manda("touchEnd"),
  };
}

test("con el dedo: deslizar recorre la cinta; dejar presionada levanta la pieza", async () => {
  await conPagina(CELULAR, async (p) => {
    const antes = await orden(p);
    const d = await dedo(p);
    const corrido = () => p.locator(".cinta-riel").evaluate((r) => r.scrollLeft);
    const de = await centro(p, 2);
    await d.baja(de.x, de.y);
    await d.va(de, { x: de.x - 150, y: de.y });
    await d.sube();
    await p.waitForTimeout(500);
    assert.ok(await corrido() > 40, "la cinta se recorrió");
    assert.deepEqual(await orden(p), antes, "sin mover ninguna pieza");
    await p.locator(".cinta-riel").evaluate((r) => { r.scrollLeft = 0; });
    await p.waitForTimeout(200);

    const a = await centro(p, 0), b = await centro(p, 2);
    const arriba = await p.evaluate(() => window.scrollY);
    await d.baja(b.x, b.y);
    await p.waitForTimeout(420);
    assert.equal(await p.locator(".cinta-pieza[data-en-mano]").count(), 1, "se levantó sin moverse");
    await d.va(b, { x: a.x, y: a.y + 12 });
    await p.waitForTimeout(350);
    await captura(p, "ribbon-arrastrando-celular");
    await d.sube();
    await asentada(p);
    assert.equal((await orden(p))[0], antes[2]);
    assert.equal(await p.evaluate(() => window.scrollY), arriba, "la página no se movió debajo");
    // La que ya está levantada se arrastra sin esperar.
    const c = await centro(p, 0), e = await centro(p, 1);
    await d.baja(c.x, c.y);
    await d.va(c, e);
    await d.sube();
    await asentada(p);
    assert.equal((await orden(p))[1], antes[2]);
  });
});

test("el buscador lleva la cinta hasta la pieza, y Enter la levanta", async () => {
  await conPagina(CELULAR, async (p) => {
    const antes = await orden(p);
    const ultima = antes.at(-1)!;
    await p.locator("#cinta-buscar").fill(ultima.slice(0, 5));
    await p.waitForTimeout(900);
    const caja = (await pieza(p, antes.length - 1).boundingBox())!;
    assert.ok(caja.x >= 0 && caja.x + caja.width <= 390, "la pieza quedó a la vista");
    assert.equal(await p.locator(".cinta-pieza[data-hallada]").count(), 1);
    await p.locator("#cinta-buscar").press("Enter");
    assert.equal(await pieza(p, antes.length - 1).getAttribute("aria-pressed"), "true");
    await p.locator("#cinta-buscar").fill("qqqqqq");
    assert.match(await p.locator(".cinta-buscar").innerText(), /no candidate with that name/);
  });
});

// ---- La cuenta, de mentira: la contesta esta prueba en lugar del puente del foro ----

type Cuenta = { orden: string[]; llegaron: { metodo: string; orden?: string[] }[]; falla?: boolean };

const conCuenta = (cuenta: Cuenta, delNavegador?: string[]) => async (p: Page) => {
  if (delNavegador) {
    await p.addInitScript((o) => {
      if (!sessionStorage.getItem("puesta")) localStorage.setItem("vr-cintas", JSON.stringify({ "wizards/most-powerful": o }));
      sessionStorage.setItem("puesta", "1");
    }, delNavegador);
  }
  await p.route("**/api/forum/me", (r) => r.fulfill({ json: {
    member: { address: "rFanAnaXXXXXXXXXXXXXXXXXXXXXXX", role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl",
              nickname_custom: false, age: "adult", votes_hidden: false },
    account: { single_signature: true, pay_permit: true, owner_votes: true, ribbons: true },
  } }));
  await p.route("**/api/forum/account/ribbons/**", async (r) => {
    const metodo = r.request().method();
    if (metodo === "GET") return r.fulfill({ json: { order: cuenta.orden, complete: cuenta.orden.length > 0, saved_at: null } });
    if (cuenta.falla) return r.fulfill({ status: 503, json: { error: "no_server", detail: "" } });
    const enviado = metodo === "POST" ? (r.request().postDataJSON() as { order: string[] }).order : undefined;
    cuenta.llegaron.push({ metodo, orden: enviado });
    cuenta.orden = enviado ?? [];
    return r.fulfill({ json: { order: cuenta.orden, complete: true, saved_at: null } });
  });
};
const slugs = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem("vr-cintas") ?? "{}") as Record<string, string[]>);

test("con cuenta: se guarda sola, y lo del navegador pasa a ella", async () => {
  const cuenta: Cuenta = { orden: [], llegaron: [] };
  await conPagina(ESCRITORIO, async (p) => {
    await p.getByText("Saved in your account.").waitFor({ timeout: 5_000 });
    assert.deepEqual(cuenta.llegaron[0].orden?.slice(0, 2), ["prospero", "merlin"]);
    assert.deepEqual(await slugs(p), {}, "ya no queda copia en el navegador");
    // Varios movimientos seguidos salen en un solo envío.
    await pieza(p, 0).focus();
    await p.keyboard.press("Enter");
    for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowRight");
    await p.waitForTimeout(1_500);
    assert.equal(cuenta.llegaron.length, 2);
    assert.equal(cuenta.llegaron[1].orden?.indexOf("prospero"), 3);
    // Si no se puede guardar, se dice y se puede intentar otra vez.
    cuenta.falla = true;
    await p.keyboard.press("ArrowLeft");
    const otra = p.locator(".cinta-guardado").getByRole("button", { name: "Try again" });
    await otra.waitFor({ timeout: 5_000 });
    cuenta.falla = false;
    await otra.click();
    await p.getByText("Saved in your account.").waitFor({ timeout: 5_000 });
    assert.equal(cuenta.orden.indexOf("prospero"), 2);
    await p.getByRole("button", { name: "Start over" }).click();
    await decirQueSi(p, "Start over");
    await p.waitForTimeout(1_300);
    assert.equal(cuenta.llegaron.at(-1)?.metodo, "DELETE");
  }, conCuenta(cuenta, ["prospero", "merlin"]));
});

test("con dos cintas distintas pregunta con cuál quedarse, y no pisa ninguna antes", async () => {
  for (const cual of ["navegador", "cuenta"] as const) {
    const cuenta: Cuenta = { orden: ["merlin", "faust", "prospero"], llegaron: [] };
    await conPagina(ESCRITORIO, async (p) => {
      const pregunta = p.locator(".cinta-dos");
      await pregunta.waitFor({ timeout: 5_000 });
      assert.match(await pregunta.innerText(), /two ribbons/);
      assert.equal(cuenta.llegaron.length, 0);
      await pregunta.getByRole("button", { name: cual === "navegador" ? /this browser/ : /my account/ }).click();
      await p.waitForTimeout(600);
      assert.equal(await pregunta.count(), 0);
      assert.equal(cuenta.orden[0], cual === "navegador" ? "prospero" : "merlin");
      assert.deepEqual(await slugs(p), {});
    }, conCuenta(cuenta, ["prospero", "merlin"]));
  }
});

/** Vota en modo práctica por el candidato de una fila. */
async function votar(p: Page, fila: number) {
  await p.locator(".arena-list li button").nth(fila).click();
  const hoja = p.locator("dialog[open]");
  const conectar = hoja.locator(".choices > button");
  if (await conectar.count()) await conectar.first().click();
  await hoja.locator("ul.choices button").first().click();
  await hoja.locator(".stamp").waitFor({ state: "visible", timeout: 20_000 });
  return hoja;
}

/** La cinta de después de votar espera detrás de "More" (docs/PUERTAS.md). Con teclado: la fiesta tapa el toque. */
const abrirMas = (hoja: Locator) => hoja.locator(".sigue-mas > summary").press("Enter");

test("después de votar: primero de cerca, luego la cinta entera con su marca", async () => {
  await conPagina(CELULAR, async (p) => {
    const hoja = await votar(p, 2);
    await abrirMas(hoja);
    const vista = hoja.locator(".camara-vista");
    await vista.waitFor({ state: "attached" });
    assert.equal(await vista.getAttribute("data-lejos"), null, "espera de cerca a que acabe la fiesta");
    const escala = () => vista.locator(".camara-tira").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
    const cerca = await escala();
    // Terminar la fiesta con Escape no cierra la hoja; ahí empieza la cámara.
    await p.keyboard.press("Escape");
    if (!(await p.locator("dialog[open]").count())) assert.fail("Escape cerró la hoja en lugar de la fiesta");
    await hoja.locator(".camara").scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    await captura(p, "ribbon-tras-votar-de-cerca");
    await p.locator(".camara-vista[data-lejos]").waitFor({ timeout: 6_000 });
    await p.waitForTimeout(1_900);
    await captura(p, "ribbon-tras-votar-de-lejos");
    assert.ok(await escala() < cerca * 0.75, "se alejó");
    // De lejos cabe toda, con la marca adentro.
    const caja = (await vista.boundingBox())!;
    const marca = (await vista.locator(".camara-marca").first().boundingBox())!;
    assert.ok(marca.x >= caja.x - 1 && marca.x + marca.width <= caja.x + caja.width + 1);
    assert.match(await hoja.locator(".camara-dice").innerText(), /(\d+(st|nd|rd|th) of \d+, \d+ votes? from the top|is at the top of \d+)/);
    // Se puede repetir, tocándola o con su botón.
    await hoja.getByRole("button", { name: "See it again" }).click();
    await p.waitForTimeout(150);
    assert.equal(await vista.getAttribute("data-lejos"), null);
    // Y de ahí se va a acomodar la propia.
    await hoja.getByRole("link", { name: "Arrange my own ribbon" }).click();
    await p.locator("dialog[open]").waitFor({ state: "detached" });
    await p.waitForURL(/#my-ribbon$/, { timeout: 5_000 });
    await p.waitForTimeout(900);
    const arriba = (await p.locator("#my-ribbon").boundingBox())!.y;
    assert.ok(arriba > -40 && arriba < 500, `la cinta quedó a la vista (${arriba})`);
    assert.equal(await p.locator(".cinta-pieza .cinta-mia").count(), 1, "mi voto se ve en mi cinta");
  });
});

test("con menos movimiento: dos imágenes fijas, y la cinta se acomoda igual", async () => {
  await conPagina({ ...CELULAR, reducedMotion: "reduce" }, async (p) => {
    const antes = await orden(p);
    await pieza(p, 1).click();
    await p.getByRole("button", { name: "To the top" }).click();
    await p.waitForTimeout(120); // un par de cuadros: con movimiento tardaría mucho más
    assert.equal((await aLaVista(p))[0], antes[1], "llega sin volar");
    const chispas = await p.locator(".cinta-chispas i").evaluateAll((l) => l.filter((e) => getComputedStyle(e).opacity !== "0").length);
    assert.equal(chispas, 0, "y sin chispas");
    const hoja = await votar(p, 1);
    await abrirMas(hoja);
    await hoja.locator(".camara-vista").nth(1).waitFor();
    assert.equal(await hoja.locator(".camara-vista").count(), 2);
    await hoja.locator(".camara").scrollIntoViewIfNeeded();
    await captura(p, "ribbon-tras-votar-sin-movimiento");
  });
});

test("axe no encuentra fallas con una pieza levantada ni después de votar", async () => {
  for (const opciones of [ESCRITORIO, CELULAR]) {
    await conPagina(opciones, async (p) => {
      const revisa = async (donde: string, que: string) => {
        const { violations } = await new AxeBuilder({ page: p }).include(donde)
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
        assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(" | ")}`), [], que);
      };
      await revisa(".cinta", "en reposo");
      await pieza(p, 1).click();
      await p.getByRole("button", { name: "To the top" }).click();
      await asentada(p);
      await revisa(".cinta", "con una pieza levantada");
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(ancho <= 0, "la cinta no ensancha la página");
      await abrirMas(await votar(p, 1));
      await p.keyboard.press("Escape");
      await p.locator(".camara-vista[data-lejos]").waitFor({ timeout: 8_000 });
      await p.waitForTimeout(1_500);
      await revisa(".camara", "después de votar");
    });
  }
});

test("cabe y se lee en los seis idiomas en un celular angosto", async () => {
  const contexto = await navegador!.newContext({ ...CELULAR, viewport: { width: 320, height: 720 } });
  const p = await contexto.newPage();
  try {
    for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
      await p.goto(`${SITIO}/${idioma}/topic/most-powerful`, { waitUntil: "networkidle" });
      await abrirCinta(p);
      await pieza(p, 1).click();
      await p.waitForTimeout(400);
      const sobra = await p.locator(".cinta").evaluate((c) => [...c.querySelectorAll("button, a, p, input")].filter((e) => {
        if (e.closest(".cinta-riel") || e.closest(".sr-only") || e.classList.contains("sr-only")) return false;
        const r = e.getBoundingClientRect();
        return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
      }).map((e) => e.textContent));
      assert.deepEqual(sobra, [], idioma);
      if (idioma === "es" || idioma === "de") await captura(p, `ribbon-${idioma}-320`, ".cinta");
    }
  } finally {
    await contexto.close();
  }
});

test("en la hoja del voto, compartir y la Sala del jurado van juntos antes de votar; después, la Sala espera detrás de More", async () => {
  await conPagina({ ...CELULAR, reducedMotion: "reduce" }, async (p) => {
    const foro = "/en/jury-room?topic=most-powerful";
    await p.locator(".arena-list li button").first().click();
    const hoja = p.locator("dialog.sheet[open]");
    await hoja.waitFor();
    const juntos = hoja.locator(".juntos");
    assert.equal(await juntos.count(), 1);
    assert.equal(await juntos.locator("a").getAttribute("href"), foro);
    await juntos.scrollIntoViewIfNeeded();
    await captura(p, "hoja-del-voto-antes");
    // La hoja de redes se abre encima, y Escape cierra solo esa.
    await juntos.getByRole("button", { name: "Share" }).click();
    await p.locator("dialog[open]").nth(1).waitFor();
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    assert.equal(await p.locator("dialog[open]").count(), 1, "la hoja del voto sigue abierta");
    await p.keyboard.press("Escape");
    await hoja.waitFor({ state: "detached" });
    // Con el voto confirmado queda a la vista compartir, una sola vez; la Sala del jurado espera detrás de "More".
    await votar(p, 1);
    assert.equal(await juntos.count(), 0);
    assert.equal(await hoja.getByRole("button", { name: "Share", exact: true }).count(), 1);
    await hoja.locator(".sigue").scrollIntoViewIfNeeded();
    await captura(p, "hoja-del-voto-despues");
    const sala = hoja.locator(`.sigue-mas a[href="${foro}"]`);
    assert.equal(await sala.isVisible(), false);
    await abrirMas(hoja);
    await sala.click();
    await p.waitForURL(/\/en\/jury-room\?topic=most-powerful/);
  });
});
