// Las páginas de muestra cerradas, en un navegador de verdad (docs/VOTO_Y_FIESTA.md,
// "Who can open the sample pages"). Desde el 28 de diciembre de 2026 /animations,
// /parties y /theater abren solo para el admin (components/SoloElAdmin.tsx):
//
// - el servidor nunca manda la muestra: contesta con la página de "no existe",
//   en el idioma de la dirección, y pide quedar fuera de los buscadores,
// - quien no entró, un fan y alguien del equipo que no es admin ven lo mismo
//   que en una dirección que no existe, sin que la muestra asome ni un momento,
// - mientras no se sabe quién mira tampoco asoma,
// - el admin ve la muestra, con su título en la pestaña,
// - si el admin sale de su cuenta, la página se cierra ahí mismo.
//
// Corre contra el sitio compilado, sin lector: el puente /api/forum contesta
// desde aquí quién está dentro.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { DICCIONARIOS, type Textos } from "../lib/i18n/index.ts";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { tituloDePagina } from "../lib/titulos.ts";
import { ADMIN } from "./admin.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3463;
const SITIO = `http://127.0.0.1:${PUERTO}`;

/** Cada muestra: su dirección, su título y entrada, y algo que solo ella pinta. */
const MUESTRAS: { ruta: string; de: (t: Textos) => { titulo: string; entrada: string }; pinta: string }[] = [
  { ruta: "/animations", de: (t) => t.escenasPrueba, pinta: ".escenas canvas" },
  { ruta: "/parties", de: (t) => t.fiestasPrueba, pinta: ".fiestas-voto button" },
  { ruta: "/theater", de: (t) => t.teatroPrueba, pinta: ".teatro canvas" },
];
/** Lo que delata a cualquiera de las tres: su título (las tres lo llevan en #titulo) o su contenido. */
const ALGO_DE_LA_MUESTRA = "#titulo, .escenas-pagina, .escenas, .fiestas-voto, .fiestas-momento, .teatro";

type Quien = "nadie" | "fan" | "moderator" | "admin";
const MIEMBROS: Record<Quien, object | null> = {
  nadie: null,
  fan: { address: "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX", role: "fan", muted_until: null },
  moderator: { address: "rEquipoDePruebaXXXXXXXXXXXXXXXXXXX", role: "moderator", muted_until: null },
  admin: ADMIN,
};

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

/** Como escribe React un texto dentro del HTML. */
const enHtml = (texto: string) => texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
/** ¿El HTML trae ese texto, pintado o entre los datos que acompañan a la página? */
const trae = (html: string, texto: string) => html.includes(texto) || html.includes(enHtml(texto)) || html.includes(JSON.stringify(texto).slice(1, -1));

type Visita = {
  p: Page; errores: string[];
  /** ¿Asomó algo de la muestra en algún momento de la visita? */
  asomo: () => Promise<boolean>;
  /** Deja contestar al puente, si se le había detenido. */
  soltar: () => void;
  /** Se cumple cuando la página ya preguntó quién está dentro. */
  pregunto: Promise<void>;
};

/** Abre una dirección con esa sesión. `detenida`: el puente no contesta quién está dentro hasta `soltar()`. */
async function visitar(ruta: string, quien: Quien, detenida = false): Promise<Visita> {
  const contexto = await navegador!.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", locale: "en-US" });
  let soltar = () => {};
  const espera = detenida ? new Promise<void>((listo) => { soltar = listo; }) : Promise.resolve();
  let yaPregunto = () => {};
  const pregunto = new Promise<void>((listo) => { yaPregunto = listo; });
  let salio = false;
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    // Salir de la cuenta: desde ahí el puente ya no conoce a nadie.
    if (camino === "sign-out") { salio = true; return route.fulfill({ json: { ok: true } }); }
    if (camino !== "me") return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
    yaPregunto();
    await espera;
    return route.fulfill({ json: { member: salio ? null : MIEMBROS[quien] } });
  });
  await contexto.addInitScript((selector) => {
    localStorage.setItem("vr_medicion", "no");
    const marca = window as unknown as { asomo?: boolean };
    new MutationObserver(() => { if (document.querySelector(selector)) marca.asomo = true; }).observe(document, { childList: true, subtree: true });
  }, ALGO_DE_LA_MUESTRA);
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  const res = await p.goto(`${SITIO}${ruta}`, { waitUntil: detenida ? "load" : "networkidle" });
  // La sesión se conoce en el navegador: el servidor contesta 200 a todos (un 404 de verdad solo lo da una dirección que no es página).
  if (!ruta.includes("no-such-page")) assert.equal(res?.status(), 200, ruta);
  return { p, errores, asomo: () => p.evaluate(() => (window as unknown as { asomo?: boolean }).asomo === true), soltar, pregunto };
}

/** Lo que dice la página: su encabezado, todo su contenido y la pestaña. */
const loQueDice = async (p: Page) => ({
  h1: await p.locator("main h1").allInnerTexts(),
  contenido: (await p.locator("main").innerText()).trim(),
  buscador: await p.locator("main form[role=search]").count(),
  volver: await p.locator("main a").last().getAttribute("href"),
  titulo: await p.title(),
});

test("el servidor no manda la muestra: contesta con la página de «no existe», en cada idioma, fuera de los buscadores", async () => {
  for (const idioma of CODIGOS) {
    const t = DICCIONARIOS[idioma];
    for (const { ruta, de } of MUESTRAS) {
      for (const consulta of ruta === "/theater" ? ["", "?view=calm", "?pieces=1000"] : [""]) {
        const donde = `/${idioma}${ruta}${consulta}`;
        const res = await fetch(`${SITIO}${donde}`, { redirect: "manual" });
        const html = await res.text();
        assert.equal(res.status, 200, donde);
        assert.match(html, new RegExp(`<html[^>]* lang="${idioma}"`), donde);
        assert.match(html, /<meta name="robots" content="noindex, nofollow"\/>/, donde);
        assert.ok(html.includes(`<title>${enHtml(tituloDePagina(t.noEncontrado.titulo, t.sitio.nombre))}</title>`), `${donde}: la pestaña dice que no existe`);
        assert.ok(html.includes(`<h1>${enHtml(t.noEncontrado.titulo)}</h1>`), `${donde}: el encabezado es el de «no existe»`);
        assert.ok(trae(html, t.noEncontrado.texto), `${donde}: trae el texto de «no existe»`);
        assert.ok(!trae(html, de(t).titulo), `${donde}: no trae el título de la muestra`);
        assert.ok(!trae(html, de(t).entrada), `${donde}: no trae la entrada de la muestra`);
        assert.doesNotMatch(html, /id="titulo"|class="[^"]*\b(teatro|fiestas-voto|escenas)\b/, `${donde}: no trae nada pintado de la muestra`);
        // La contienda inventada del teatro y sus mil candidatos tampoco viajan entre los datos de la página.
        assert.ok(!trae(html, t.teatroPrueba.fiesta) && !trae(html, t.todos.candidatoDePrueba(7)), `${donde}: no trae la contienda inventada`);
      }
    }
  }
});

test("quien no entró, un fan y alguien del equipo que no es admin ven la página de «no existe», sin que asome la muestra", async () => {
  for (const idioma of ["en", "es"] as const) {
    const t = DICCIONARIOS[idioma];
    // La página de "no existe" de verdad, para comparar: una dirección que no es de ninguna página.
    const deVerdad = await visitar(`/${idioma}/no-such-page`, "nadie");
    await deVerdad.p.locator("main h1").waitFor();
    const noExiste = await loQueDice(deVerdad.p);
    assert.deepEqual(noExiste.h1, [t.noEncontrado.titulo]);
    assert.equal(noExiste.titulo, tituloDePagina(t.noEncontrado.titulo, t.sitio.nombre));
    assert.ok(noExiste.contenido.includes(t.noEncontrado.texto) && noExiste.contenido.includes(t.noEncontrado.volver));
    assert.deepEqual([noExiste.buscador, noExiste.volver], [1, `/${idioma}`]);
    await deVerdad.p.context().close();

    for (const { ruta } of MUESTRAS) {
      for (const quien of ["nadie", "fan", "moderator"] as const) {
        const donde = `/${idioma}${ruta} (${quien})`;
        const { p, errores, asomo } = await visitar(`/${idioma}${ruta}`, quien);
        // Se le da tiempo a la sesión de llegar y a la página de cambiar, si fuera a cambiar.
        await p.waitForTimeout(400);
        assert.deepEqual(await loQueDice(p), noExiste, `${donde}: dice lo mismo que la página de «no existe»`);
        assert.equal(await p.locator(ALGO_DE_LA_MUESTRA).count(), 0, `${donde}: no hay nada de la muestra`);
        assert.equal(await asomo(), false, `${donde}: la muestra no asomó en ningún momento`);
        assert.deepEqual(errores, [], donde);
        await p.context().close();
      }
    }
  }
});

test("sin servidor del foro tampoco abren: nadie puede decir que es admin", async () => {
  // Sin tocar el puente: el lector de esta prueba no existe, y el puente contesta que no hay servidor.
  const contexto = await navegador!.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", locale: "en-US" });
  const p = await contexto.newPage();
  const yo = p.waitForResponse((r) => new URL(r.url()).pathname === "/api/forum/me");
  await p.goto(`${SITIO}/en/theater`, { waitUntil: "networkidle" });
  assert.equal((await yo).status(), 503);
  await p.waitForTimeout(400);
  assert.deepEqual(await p.locator("main h1").allInnerTexts(), [DICCIONARIOS.en.noEncontrado.titulo]);
  assert.equal(await p.locator(ALGO_DE_LA_MUESTRA).count(), 0);
  await contexto.close();
});

test("el admin ve la muestra, con su título en la pestaña", async () => {
  for (const idioma of ["en", "es"] as const) {
    const t = DICCIONARIOS[idioma];
    for (const { ruta, de, pinta } of MUESTRAS) {
      const donde = `/${idioma}${ruta}`;
      const { p, errores, asomo } = await visitar(donde, "admin");
      await p.locator(pinta).first().waitFor({ state: "attached" });
      assert.equal(await asomo(), true, `${donde}: la prueba sí nota cuando la muestra sale`);
      assert.deepEqual(await p.locator("main h1").allInnerTexts(), [de(t).titulo], donde);
      assert.equal(await p.locator("#titulo").innerText(), de(t).titulo, donde);
      assert.equal(await p.locator("main p.lead").first().innerText(), de(t).entrada, donde);
      assert.equal(await p.title(), tituloDePagina(de(t).titulo, t.sitio.nombre), `${donde}: la pestaña lleva el título de la muestra`);
      assert.equal(await p.getByText(t.noEncontrado.texto).count(), 0, `${donde}: ya no dice que no existe`);
      assert.deepEqual(errores, [], donde);
      await p.context().close();
    }
  }
});

test("el admin recorre el teatro de prueba: sus vistas, la dirección de antes y el enlace desde las fiestas", async () => {
  const t = DICCIONARIOS.en;
  const marcada = (p: Page) => p.locator('.chips [aria-current="page"]').innerText();
  const calma = await visitar("/en/theater?view=calm", "admin");
  await calma.p.locator(".teatro").waitFor();
  assert.equal(await marcada(calma.p), t.teatroPrueba.calma);
  // Cambiar de vista con su enlace no vuelve a pasar por la página de "no existe".
  await calma.p.locator(".chips a", { hasText: t.teatroPrueba.fiesta }).click();
  await calma.p.waitForURL(`${SITIO}/en/theater`);
  await calma.p.waitForFunction((nombre) => document.querySelector('.chips [aria-current="page"]')?.textContent?.includes(nombre), t.teatroPrueba.fiesta);
  // Al cambiar de vista, Next vuelve a poner el título que mandó el servidor: la pestaña recupera el de la muestra y se queda con él.
  await calma.p.waitForFunction((titulo) => document.title === titulo, tituloDePagina(t.teatroPrueba.titulo, t.sitio.nombre));
  await calma.p.waitForTimeout(800);
  assert.equal(await calma.p.title(), tituloDePagina(t.teatroPrueba.titulo, t.sitio.nombre));
  assert.deepEqual(await calma.p.locator("main h1").allInnerTexts(), [t.teatroPrueba.titulo]);
  assert.deepEqual(calma.errores, []);
  await calma.p.context().close();

  // `?ver=calma`, la dirección de antes en español de la vista en calma, y los mil candidatos inventados.
  const vieja = await visitar("/en/theater?ver=calma&pieces=1000", "admin");
  await vieja.p.locator(".teatro").waitFor();
  assert.equal(await marcada(vieja.p), t.teatroPrueba.calma);
  assert.equal(await vieja.p.locator("p.demo").innerText(), t.todos.muestraGrande(1000));
  await vieja.p.context().close();

  // Desde la muestra de las fiestas, su enlace lleva al teatro de prueba, ya abierto.
  const fiestas = await visitar("/en/parties", "admin");
  await fiestas.p.locator("section:has(#fiestas-teatro) a").click();
  await fiestas.p.waitForURL(`${SITIO}/en/theater`);
  await fiestas.p.locator(".teatro").waitFor();
  await fiestas.p.waitForFunction((titulo) => document.title === titulo, tituloDePagina(t.teatroPrueba.titulo, t.sitio.nombre));
  await fiestas.p.waitForTimeout(800);
  assert.equal(await fiestas.p.title(), tituloDePagina(t.teatroPrueba.titulo, t.sitio.nombre));
  assert.deepEqual(await fiestas.p.locator("main h1").allInnerTexts(), [t.teatroPrueba.titulo]);
  assert.deepEqual(fiestas.errores, []);
  await fiestas.p.context().close();
});

test("mientras no se sabe quién mira no asoma nada de la muestra; al saberse que es admin, se abre", async () => {
  const t = DICCIONARIOS.en;
  for (const { ruta, de, pinta } of MUESTRAS) {
    const { p, errores, asomo, soltar, pregunto } = await visitar(`/en${ruta}`, "admin", true);
    // La página ya cargó y ya preguntó quién está dentro, pero la respuesta no ha llegado.
    await pregunto;
    await p.waitForTimeout(600);
    assert.deepEqual(await p.locator("main h1").allInnerTexts(), [t.noEncontrado.titulo], `${ruta}: mientras tanto, la página de «no existe»`);
    assert.equal(await p.locator(ALGO_DE_LA_MUESTRA).count(), 0, `${ruta}: nada de la muestra todavía`);
    assert.equal(await asomo(), false, `${ruta}: no asomó antes de saberse quién mira`);
    soltar();
    await p.locator(pinta).first().waitFor({ state: "attached" });
    assert.deepEqual(await p.locator("main h1").allInnerTexts(), [de(t).titulo]);
    assert.equal(await p.title(), tituloDePagina(de(t).titulo, t.sitio.nombre));
    assert.deepEqual(errores, [], ruta);
    await p.context().close();
  }
});

test("si el admin sale de su cuenta, la muestra se cierra ahí mismo y la pestaña vuelve a decir que no existe", async () => {
  const t = DICCIONARIOS.en;
  const { p, errores } = await visitar("/en/parties", "admin");
  await p.locator("#fiestas-voto").waitFor();
  await p.locator("header .account-chip").click();
  await p.locator("dialog[open]").getByRole("button", { name: t.cuenta.salir }).click();
  await p.locator("#fiestas-voto").waitFor({ state: "detached" });
  assert.deepEqual(await p.locator("main h1").allInnerTexts(), [t.noEncontrado.titulo]);
  assert.equal(await p.locator(ALGO_DE_LA_MUESTRA).count(), 0);
  await p.waitForFunction((titulo) => document.title === titulo, tituloDePagina(t.noEncontrado.titulo, t.sitio.nombre));
  assert.deepEqual(errores, []);
  await p.context().close();
});

test("las direcciones de antes en español llevan a las de hoy, igual de cerradas", async () => {
  for (const [vieja, nueva] of [["/en/teatro", "/en/theater"], ["/es/animaciones", "/es/animations"], ["/teatro", "/theater"]]) {
    const res = await fetch(`${SITIO}${vieja}`, { redirect: "manual" });
    assert.equal(res.status, 308, vieja);
    assert.equal(new URL(res.headers.get("location")!, SITIO).pathname, nueva, vieja);
  }
  const { p, asomo } = await visitar("/es/teatro", "fan");
  assert.equal(new URL(p.url()).pathname, "/es/theater");
  await p.waitForTimeout(400);
  assert.deepEqual(await p.locator("main h1").allInnerTexts(), [DICCIONARIOS.es.noEncontrado.titulo]);
  assert.equal(await asomo(), false);
  await p.context().close();
});
