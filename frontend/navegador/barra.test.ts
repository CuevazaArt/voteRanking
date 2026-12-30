// La barra de acceso rápido en un navegador de verdad (docs/ACCESO_RAPIDO.md):
// sus estados al ancho de un celular, el recorrido de votar, comentar, compartir y
// pasar al siguiente tema sin salir de la página, y que no tape nada. Corre contra
// el sitio compilado, sin lector: los temas son los de ejemplo, los votos son de
// práctica y el puente /api/forum contesta desde aquí. La lógica ya la revisan
// lib/barra.test.ts y lib/barraRapida.test.ts. En GitHub guarda capturas (CAPTURAS).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { CODIGOS, DICCIONARIOS } from "../lib/i18n/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3253;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CAPTURAS = process.env.CAPTURAS;

async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/barra-${nombre}.png`, scale: "css" });
}

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const comentario = (id: number, body: string, con: object = {}) => ({
  id, author: "rOtraFanXXXXXXXXXXXXXXXXXXXXXXXXXX", author_role: "fan", created_at: "2026-12-21T20:00:00Z", edited_at: null, hidden: false, deleted: false,
  body, mine: false, lang: "es", reply_to: null, branch: null, backs: null, reactions: {}, reacted: [], support: 0, ...con,
});
const DEFENSA = {
  id: 31, thread_id: 7, kind: "comments", candidate: "merlin", support: 5, author: "rDefensoraXXXXXXXXXXXXXXXXXXXXXXXX",
  excerpt: "Educó a un rey. Nadie más puede decir eso.", lang: "es",
};
type Mundo = { dentro?: boolean; defensas?: object[]; comentarios?: object[]; respuestas?: object[]; defendio?: string[] };

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

async function visita(opciones: BrowserContextOptions, mundo: Mundo = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "es-MX" });
  const mandados: Record<string, unknown>[] = [];
  const comentarios = [...(mundo.comentarios ?? [])];
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return route.fulfill({ json: { member: mundo.dentro ? { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: false } : null } });
    }
    if (camino === "account/replies" && mundo.respuestas) return route.fulfill({ json: { answers: mundo.respuestas } });
    if (camino.endsWith("/defenses")) return route.fulfill({ json: { defenses: camino.includes("most-powerful") ? mundo.defensas ?? [] : [] } });
    if (camino.endsWith("/comments")) {
      const [, topic] = camino.split("/");
      if (pedido.method() === "POST") {
        const cuerpo = pedido.postDataJSON() as { body: string };
        mandados.push(cuerpo);
        comentarios.push(comentario(90 + mandados.length, cuerpo.body, { mine: true, author: YO }));
        return route.fulfill({ status: 201, json: comentarios.at(-1) });
      }
      const suyos = topic === "most-powerful" ? comentarios : [];
      return route.fulfill({ json: {
        topic: { galaxy: "wizards", slug: topic, title: "x" }, thread_id: 7, hidden: false, locked: false, open: true, count: suyos.length, more: false,
        max_length: 1000, replies: true, candidates: ["merlin", "faust"].map((candidate) => ({ candidate })), comments: [...suyos].reverse(),
        ...(mundo.defendio && { defended: topic === "most-powerful" ? mundo.defendio : [] }),
      } });
    }
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(() => {
    localStorage.setItem("vr_medicion", "no");
    // El menú de compartir del teléfono, de mentira: apunta lo que recibe.
    const compartido: string[] = [];
    Object.assign(window, { compartido });
    const poner = (nombre: string, value: unknown) => Object.defineProperty(Navigator.prototype, nombre, { value, configurable: true, writable: true });
    poner("canShare", () => true);
    poner("share", async (d: ShareData) => { compartido.push(`${d.text ?? ""} ${d.url ?? ""} ${d.files?.length ?? 0}`); });
  });
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const ir = async (ruta: string) => {
    const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    assert.equal(res?.status(), 200, ruta);
  };
  return { contexto, pagina, errores, mandados, ir };
}

const barra = (p: Page) => p.locator("nav.barra");
const voto = (p: Page) => p.locator(".barra .barra-voto");
const jurado = (p: Page) => p.locator(".barra .barra-jurado");
const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const estado = (p: Page, ev: string) => p.locator(`.barra .barra-voto[data-ev="${ev}"]`).waitFor({ timeout: 10_000 });
/** Sin animaciones no hay que esperar, pero las letras y las imágenes llegan un instante después. */
const quieta = (p: Page) => p.waitForTimeout(350);

async function sinFallas(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], contexto);
}

/** La barra cabe, se toca bien, no se corta de lado y no pasa de un renglón. */
async function cabe(p: Page, contexto: string) {
  const { width, height } = p.viewportSize()!;
  const caja = (await barra(p).boundingBox())!;
  assert.ok(caja.x >= -0.5 && caja.x + caja.width <= width + 0.5, `${contexto}: se sale de lado ${JSON.stringify(caja)}`);
  assert.ok(Math.abs(caja.y + caja.height - height) <= 1, `${contexto}: no está al pie ${JSON.stringify(caja)}`);
  assert.ok(caja.height <= 80, `${contexto}: mide ${caja.height} px de alto`);
  for (const parte of await barra(p).locator("button, a").filter({ visible: true }).all()) {
    const c = (await parte.boundingBox())!;
    assert.ok(c.height >= 43.5 && c.width >= 43.5, `${contexto}: un botón de ${c.width} por ${c.height} px`);
  }
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${contexto}: la página se sale ${sobra} px de lado`);
  await sinFallas(p, "nav.barra", contexto);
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
  await (await fetch(`${SITIO}/es/vote/most-powerful/merlin/image`)).arrayBuffer(); // la primera tarjeta tarda más
});

after(async () => { await navegador?.close(); servidor?.kill(); });

test("en el celular, de la primera visita al siguiente tema, sin salir de la página", async () => {
  const { contexto, pagina, errores, ir } = await visita(CELULAR, { defensas: [DEFENSA] });
  try {
    await ir("/es");
    await estado(pagina, "nuevo");
    await quieta(pagina);
    await captura(pagina, "01-primera-visita");
    await cabe(pagina, "la primera visita");

    // Sin nada tocado, la barra ayuda a elegir el tema y luego el candidato.
    await voto(pagina).tap();
    await hoja(pagina).locator(".next-card").first().waitFor();
    await quieta(pagina);
    await captura(pagina, "02-elegir-tema");
    await laHojaCumple(pagina, "elegir tema");
    await hoja(pagina).locator(".next-card").first().tap();
    await hoja(pagina).locator(".elegir-candidato button").first().waitFor();
    await quieta(pagina);
    await captura(pagina, "03-elegir-candidato");
    await laHojaCumple(pagina, "elegir candidato");
    await pagina.keyboard.press("Escape");
    await hoja(pagina).waitFor({ state: "detached" });

    // Tocar a alguien en otra página lo deja cargado. Sin wallet no dice si ya votó.
    await ir("/es/vote/most-powerful/merlin");
    await ir("/es/fans");
    await estado(pagina, "neutro");
    await jurado(pagina).getByText("Educó a un rey").waitFor();
    await quieta(pagina);
    await captura(pagina, "04-sin-wallet");
    await cabe(pagina, "sin wallet");

    // Su hoja es la del voto, con la wallet de práctica.
    await voto(pagina).tap();
    await hoja(pagina).locator(".choices > button").tap();
    await hoja(pagina).locator("ul.choices button").first().waitFor();
    await quieta(pagina);
    await captura(pagina, "05-la-hoja-del-voto");
    await laHojaCumple(pagina, "la hoja del voto");
    await pagina.keyboard.press("Escape");
    await estado(pagina, "libre");
    assert.ok(await voto(pagina).evaluate((e) => document.activeElement === e), "el foco vuelve a la barra");
    await quieta(pagina);
    await captura(pagina, "06-aun-no-vota");
    await cabe(pagina, "aún no vota");

    await voto(pagina).tap();
    await hoja(pagina).locator("ul.choices button").first().tap();
    const sigue = hoja(pagina).locator(".sigue");
    await sigue.waitFor({ timeout: 10_000 });
    await sigue.locator("button.destello").waitFor({ timeout: 15_000 });
    await sigue.scrollIntoViewIfNeeded();
    await quieta(pagina);
    await captura(pagina, "07-lo-que-sigue-en-la-hoja");
    await laHojaCumple(pagina, "el voto contado");
    await pagina.keyboard.press("Escape");

    // La guía: un solo destello, en el orden elegido.
    const destellos = pagina.locator(".barra .destello");
    await pagina.locator(".barra-jurado.destello").waitFor();
    assert.equal(await destellos.count(), 1);
    await estado(pagina, "aqui");
    await quieta(pagina);
    await captura(pagina, "08-guia-1-comentar");
    await cabe(pagina, "la guía, comentar");
    await jurado(pagina).tap();
    await hoja(pagina).locator("textarea").waitFor();
    await quieta(pagina);
    await captura(pagina, "09-guia-1-la-hoja");
    await laHojaCumple(pagina, "la hoja del Jury Room");
    await hoja(pagina).getByRole("button", { name: "Ahora no" }).tap();

    await pagina.locator(".barra-voto.destello").getByText("Comparte").waitFor();
    assert.equal(await destellos.count(), 1);
    await quieta(pagina);
    await captura(pagina, "10-guia-2-compartir");
    await cabe(pagina, "la guía, compartir");
    await voto(pagina).tap();
    await pagina.waitForFunction(() => (window as unknown as { compartido: string[] }).compartido.length > 0, null, { timeout: 10_000 });
    const [mandado] = await pagina.evaluate(() => (window as unknown as { compartido: string[] }).compartido);
    assert.match(mandado, /\/es\/vote\/most-powerful\/merlin\?via=menu .*1$/, "va con su imagen");

    await pagina.locator('.barra-voto.destello[data-ev="libre"]').waitFor();
    assert.equal(await destellos.count(), 1);
    await quieta(pagina);
    await captura(pagina, "11-guia-3-siguiente");
    await cabe(pagina, "la guía, siguiente tema");
    await voto(pagina).tap();
    await hoja(pagina).locator(".elegir-candidato button").first().waitFor();
    assert.equal(await destellos.count(), 0);
    await pagina.keyboard.press("Escape");

    // Y si vuelve al tema donde votó, tocando a otro, se lo recuerda.
    await ir("/es/vote/most-powerful/faust");
    await estado(pagina, "otro");
    await quieta(pagina);
    await captura(pagina, "12-tu-voto-esta-con-otro");
    await cabe(pagina, "su voto está con otro");

    // Su página: lo votado, lo que falta y un botón que vota en el siguiente sin salir.
    await pagina.locator(".trove-del-celular").tap();
    await pagina.waitForURL(/\/es\/trove$/);
    await pagina.locator(".my-ranking").first().waitFor();
    assert.equal(await pagina.locator(".trove-del-celular").getAttribute("aria-current"), "page");
    await quieta(pagina);
    await captura(pagina, "19-trove");
    await cabe(pagina, "Trove");
    await pagina.locator(".my-sigue").tap();
    await hoja(pagina).locator(".elegir-candidato button").first().tap();
    await hoja(pagina).locator("ul.choices button").first().tap();
    await pagina.waitForFunction(() => document.querySelectorAll(".my-ranking").length === 2, null, { timeout: 15_000 });
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("en el celular Trove va arriba y el volumen abajo; en pantallas anchas, como siempre", async () => {
  const { contexto, pagina, errores, ir } = await visita(CELULAR);
  const abajo = pagina.locator(".barra-sonido .sound-toggle"), arriba = pagina.locator(".ambiente .sound-toggle");
  const trove = pagina.locator(".trove-del-celular");
  try {
    for (const idioma of CODIGOS) {
      const t = DICCIONARIOS[idioma];
      await ir(`/${idioma}/fans`);
      for (const width of [390, 360, 320]) {
        const donde = `${idioma} a ${width} px`;
        await pagina.setViewportSize({ width, height: 780 });
        await quieta(pagina);
        // Se ve uno de cada uno, en su lugar nuevo. La pausa se queda arriba.
        assert.deepEqual([await trove.isVisible(), await pagina.locator(".barra-tu").isVisible()], [true, false], donde);
        assert.deepEqual([await abajo.isVisible(), await arriba.isVisible()], [true, false], donde);
        assert.ok(await pagina.locator(".site-header .motion-toggle").isVisible(), donde);
        const mide = await pagina.evaluate(() => {
          const cajas = [".brand", ".motion-toggle", ".trove-del-celular", ".ajustes-en-el-celular", ".menu-boton"]
            .map((s) => document.querySelector(`.site-header ${s}`)!.getBoundingClientRect());
          return {
            enOrden: cajas.every((c, i) => !i || cajas[i - 1].right <= c.left + 0.5), chicos: cajas.slice(1).filter((c) => c.width < 43.5 || c.height < 43.5).length,
            unRenglon: cajas.every((c) => c.top < cajas[0].bottom && c.bottom > cajas[0].top), derecha: cajas.at(-1)!.right,
            alto: document.querySelector<HTMLElement>(".site-header")!.offsetHeight,
          };
        });
        assert.ok(mide.enOrden && mide.unRenglon && !mide.chicos && mide.derecha <= width - 8 && mide.alto <= 64, `${donde}: ${JSON.stringify(mide)}`);
        assert.equal((await trove.innerText()).trim(), "Trove");
        assert.equal((await abajo.innerText()).trim(), t.cabecera.sonido);
        await cabe(pagina, donde);
        // Contesta arriba de la barra, sin salirse ni tapar el voto ni el Jury Room.
        const antes = await abajo.getAttribute("aria-pressed");
        await abajo.tap();
        const aviso = pagina.locator(".barra-sonido .ambiente-aviso span");
        await aviso.waitFor();
        assert.equal(await aviso.innerText(), antes === "true" ? t.cabecera.sonidoApagado : t.cabecera.sonidoEncendido);
        assert.deepEqual([await abajo.getAttribute("aria-pressed"), await arriba.getAttribute("aria-pressed")], Array(2).fill(antes === "true" ? "false" : "true"), "los dos dicen lo mismo");
        await quieta(pagina);
        const [a, b] = [(await aviso.boundingBox())!, (await barra(pagina).boundingBox())!];
        assert.ok(a.x >= 0 && a.x + a.width <= width && a.y + a.height <= b.y, `${donde}: ${JSON.stringify([a, b])}`);
        await captura(pagina, `cambio-${idioma}-${width}`);
        await pagina.locator(".site-header .motion-toggle").tap();
        const pausa = (await pagina.locator(".ambiente .ambiente-aviso span").boundingBox())!;
        assert.ok(pausa.x >= 0 && pausa.x + pausa.width <= width, `${donde}: ${JSON.stringify(pausa)}`);
      }
    }
    await sinFallas(pagina, ".site-header", "la cabecera con Trove");
    // Trove no pierde nada al subir: el avatar, su cofre y el nombre con el que se oye.
    assert.deepEqual([await trove.locator(".avatar").count(), await trove.locator(".barra-cofre .cofre").count()], [1, 1]);
    assert.match((await trove.getAttribute("aria-label"))!, /^Trove/);
    for (const width of [719, 720, 1280]) {
      await pagina.setViewportSize({ width, height: 780 });
      await quieta(pagina);
      const ancha = width >= 720;
      assert.deepEqual([await trove.isVisible(), await abajo.isVisible(), await pagina.locator(".barra-tu").isVisible(), await arriba.isVisible()], [!ancha, !ancha, ancha, ancha], `${width} px`);
    }
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("a quien ya dijo por qué, la guía empieza en compartir", async () => {
  const { contexto, pagina, errores, ir } = await visita(CELULAR, { dentro: true, defendio: ["merlin"] });
  try {
    await ir("/es/vote/most-powerful/merlin");
    await voto(pagina).tap();
    await hoja(pagina).locator(".choices > button").tap();
    await hoja(pagina).locator("ul.choices button").first().tap();
    const sigue = hoja(pagina).locator(".sigue");
    await sigue.waitFor({ timeout: 10_000 });
    await sigue.locator(".destello").waitFor({ timeout: 15_000 });
    assert.equal(await sigue.getByText("Di por qué").count(), 0);
    await pagina.keyboard.press("Escape");
    await pagina.locator(".barra-voto.destello").getByText("Comparte").waitFor();
    assert.equal(await pagina.locator(".barra-jurado.destello").count(), 0);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("comentar desde la barra se publica, y lo tuyo queda a la vista", async () => {
  const { contexto, pagina, errores, mandados, ir } = await visita(CELULAR, { dentro: true });
  try {
    await ir("/es/topic/most-powerful");
    await ir("/es/help");
    await jurado(pagina).tap();
    const campo = hoja(pagina).locator("textarea");
    await campo.waitFor();
    await campo.fill("Porque nunca llegó tarde.");
    await hoja(pagina).locator('button[type="submit"]').tap();
    await hoja(pagina).waitFor({ state: "detached" });
    assert.equal(mandados[0].body, "Porque nunca llegó tarde.");
    await jurado(pagina).getByText("Porque nunca llegó tarde.").waitFor();
    await quieta(pagina);
    await captura(pagina, "13-tu-comentario");
    await cabe(pagina, "tu comentario");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("si te contestaron, sale primero, con la cuenta", async () => {
  const respuesta = (id: number) => ({
    id, thread_id: 7, kind: "comments", title: "x", lang: "es", created_at: "2026-12-24T20:00:00Z", author: "rBetoXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    excerpt: "Pero Faust volvió de la muerte, eso cuenta doble.", to: "post", topic: { galaxy: "wizards", slug: "most-powerful", title: "Which wizard is the most powerful?" },
  });
  const { contexto, pagina, ir } = await visita(CELULAR, { dentro: true, defensas: [DEFENSA], comentarios: [comentario(8, "Mío", { mine: true })], respuestas: [respuesta(24), respuesta(22)] });
  try {
    await ir("/es/topic/most-powerful");
    await pagina.locator(".barra-jurado[data-nuevas]").waitFor();
    assert.equal(await pagina.locator(".barra-punto").innerText(), "2");
    await quieta(pagina);
    await captura(pagina, "14-te-contestaron");
    await cabe(pagina, "te contestaron");
    await jurado(pagina).tap();
    await hoja(pagina).locator(".replied li").first().waitFor();
    await quieta(pagina);
    await captura(pagina, "15-te-contestaron-la-hoja");
    await laHojaCumple(pagina, "te contestaron");
  } finally {
    await contexto.close();
  }
});

test("la barra no tapa lo último de la página ni lo que tiene el foco, y se quita al escribir", async () => {
  const { contexto, pagina, ir } = await visita(CELULAR);
  try {
    await ir("/es/contact");
    await pagina.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const tope = (await barra(pagina).boundingBox())!.y;
    const enlaces = pagina.locator("footer a, footer button");
    const ultimo = (await enlaces.last().boundingBox())!;
    assert.ok(ultimo.y + ultimo.height <= tope + 1, `lo último queda debajo: ${JSON.stringify(ultimo)} y la barra empieza en ${tope}`);
    // Con el teclado, cada enlace se ve entero al llegar a él.
    await pagina.evaluate(() => window.scrollTo(0, 0));
    for (const enlace of await pagina.locator("main a, main button, footer a").all()) {
      if (!await enlace.isVisible()) continue;
      await enlace.focus();
      const c = (await enlace.boundingBox())!;
      assert.ok(c.y + Math.min(c.height, 40) <= tope + 1, `${await enlace.innerText()} queda debajo de la barra`);
    }
    await pagina.locator("main textarea").first().focus();
    await barra(pagina).waitFor({ state: "hidden", timeout: 3_000 }); // con el teclado abierto deja su lugar
    await pagina.locator("main textarea").first().blur();
    await barra(pagina).waitFor({ state: "visible", timeout: 3_000 });
  } finally {
    await contexto.close();
  }
});

test("cabe en el celular más angosto y en los seis idiomas, y en la computadora queda al centro", async () => {
  const { contexto, pagina, ir } = await visita({ ...CELULAR, viewport: { width: 320, height: 640 } }, { defensas: [DEFENSA] });
  try {
    for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
      await ir(`/${idioma}/vote/most-powerful/merlin`);
      await estado(pagina, "neutro");
      await jurado(pagina).getByText("Educó a un rey").waitFor();
      await quieta(pagina);
      await captura(pagina, `16-320-${idioma}`);
      await cabe(pagina, `320 px en ${idioma}`);
    }
  } finally {
    await contexto.close();
  }
  const grande = await visita(ESCRITORIO, { defensas: [DEFENSA] });
  try {
    await grande.ir("/es/vote/most-powerful/merlin");
    await grande.ir("/es/galaxy");
    await estado(grande.pagina, "neutro");
    await quieta(grande.pagina);
    await captura(grande.pagina, "17-computadora");
    await cabe(grande.pagina, "la computadora");
    const caja = (await barra(grande.pagina).boundingBox())!;
    assert.ok(caja.width < 800 && Math.abs(caja.x + caja.width / 2 - 640) < 10, JSON.stringify(caja));
  } finally {
    await grande.contexto.close();
  }
});

test("con las animaciones encendidas el destello cruza tres veces y para; en pausa no se mueve", async () => {
  const pasadas = async (opciones: BrowserContextOptions) => {
    const { contexto, pagina, ir } = await visita(opciones, { defensas: [DEFENSA] });
    try {
      await ir("/es/vote/most-powerful/merlin");
      await voto(pagina).tap();
      await hoja(pagina).locator(".choices > button").tap();
      await hoja(pagina).locator("ul.choices button").first().tap();
      const boton = hoja(pagina).locator(".sigue button.destello");
      await boton.waitFor({ timeout: 25_000 });
      await boton.scrollIntoViewIfNeeded();
      const veces = await boton.evaluate((b) => b.getAnimations({ subtree: true })
        .filter((a) => (a as CSSAnimation).animationName === "destello").map((a) => {
          const { iterations, duration } = a.effect!.getComputedTiming();
          a.pause(); // a media pasada, para la captura
          a.currentTime = 250 + 560;
          return { iterations, duration: Number(duration) };
        }));
      await captura(pagina, opciones.reducedMotion === "reduce" ? "18-destello-en-pausa" : "18-destello");
      return veces;
    } finally {
      await contexto.close();
    }
  };
  assert.deepEqual(await pasadas({ ...CELULAR, reducedMotion: "no-preference" }), [{ iterations: 3, duration: 2600 }]);
  assert.ok((await pasadas(CELULAR)).every((v) => v.duration <= 1), "en pausa no se mueve");
});
