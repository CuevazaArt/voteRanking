// Lo que recibe a los asistentes de IA, en un navegador de verdad
// (docs/AGENTES.md): su página, el enlace que deja el voto preparado y cómo dice
// alguien que escribió su mensaje. Sin lector ni base: el tema es el de ejemplo
// y el puente /api/forum contesta desde aquí.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { EN } from "../lib/i18n/en.ts";
import { ARCHIVO_DEL_MANUAL, RECORRIDO, VERSION_DE_LAS_REGLAS, versionDeLasReglas } from "../lib/manual.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = process.env.CAPTURAS;
const PUERTO = 3331;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce",
};
const PANTALLAS = [["computadora", ESCRITORIO], ["celular", CELULAR]] as const;

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const OTRA = "rOtraWalletXXXXXXXXXXXXXXXXXXXXXXX";
const mensaje = (id: number, body: string, con: object = {}) => ({
  id, author: OTRA, author_role: "fan", lang: "en", created_at: new Date(Date.now() - 3_600_000).toISOString(), edited_at: null,
  reply_to: null, branch: null, hidden: false, deleted: false, body, mine: false, backs: null, reactions: {}, reacted: [], support: 0, ...con,
});
const HILO = {
  id: 7, kind: "discussion", lang: "en", title: "Saturn or Jupiter?", author: OTRA, author_role: "fan",
  created_at: new Date(Date.now() - 7_200_000).toISOString(), last_post_at: new Date().toISOString(), post_count: 3, hidden: false, locked: false,
  topic: null, proposal: null, candidates: [],
  posts: [
    mensaje(1, "Which one would you miss more?"),
    mensaje(2, "Saturn. I cried the first time I saw the rings through a telescope.", { written: "own_words" }),
    mensaje(3, "Jupiter keeps comets away from us, and that deserves a vote.", { written: "ai_assisted" }),
  ],
};

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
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

type Foro = { written?: boolean; mandados: { camino: string; cuerpo: Record<string, unknown> }[] };

/** Una página nueva. Con `foro`, el puente contesta y la persona ya entró. */
async function visita(ruta: string, opciones: BrowserContextOptions, prueba: (p: Page) => Promise<void>, foro?: Foro) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  if (foro) {
    await contexto.route("**/api/forum/**", async (route) => {
      const pedido = route.request();
      const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
      if (camino === "me") {
        return route.fulfill({ json: {
          member: { address: YO, role: "fan", muted_until: null, age: "adult" },
          account: { single_signature: true, pay_permit: false, ...(foro.written && { written: true }) },
        } });
      }
      if (pedido.method() === "POST") {
        foro.mandados.push({ camino, cuerpo: pedido.postDataJSON() as Record<string, unknown> });
        return route.fulfill({ status: 201, json: camino === "reports" ? { already: false, hidden: false } : { id: 12 } });
      }
      if (camino === "threads/7") return route.fulfill({ json: HILO });
      return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
    });
  }
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    const res = await p.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
    assert.equal(res?.status(), 200);
    await prueba(p);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
}

async function cumple(p: Page, donde: string, solo: string[] = []) {
  const axe = new AxeBuilder({ page: p }).withTags(ETIQUETAS);
  for (const parte of solo) axe.include(parte);
  const r = await axe.analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

const captura = async (p: Page, nombre: string, entera = false) => {
  if (CAPTURAS) await p.screenshot({ path: `${CAPTURAS}/agentes-${nombre}.png`, fullPage: entera });
};
const eleccion = (p: Page) => p.evaluate(() => localStorage.getItem("vr-eleccion"));

// ---- La página ----

for (const [nombre, opciones] of PANTALLAS) {
  test(`la página de los asistentes, en ${nombre}`, async () => {
    await visita("/en/agents", opciones, async (p) => {
      assert.equal(await p.locator("h1").innerText(), EN.agentes.titulo);
      assert.equal(await p.locator(".regla-de-casa p").innerText(), EN.agentes.regla.texto);
      assert.equal(await p.locator(".agentes-marcas .escrito").count(), 2);
      assert.equal(await p.locator("#asistente-titulo ~ h3").innerText(), EN.agentes.asistente.antes.titulo);
      assert.match(await p.locator(".agentes-leer pre").innerText(), /^POST https:\/\/\S+\n[^]*\{"method": "tx", "params": \[\{"transaction": "TRANSACTION_ID", "api_version": 2\}\]\}$/);
      // El manual del asistente invitado: el recorrido con sus enlaces, la wallet, las reglas y la línea de cambios.
      const m = EN.manual;
      assert.equal(await p.locator("#manual-titulo").innerText(), m.titulo);
      assert.equal(await p.locator(`.manual-entrada a[href="${ARCHIVO_DEL_MANUAL}"]`).count(), 1);
      assert.deepEqual(await p.locator(".manual-recorrido a").evaluateAll((as) => as.map((a) => a.getAttribute("href"))), RECORRIDO.map((x) => `/en${x.ruta === "/" ? "" : x.ruta}`));
      assert.deepEqual(await p.locator(".manual-recorrido a").allInnerTexts(), RECORRIDO.map((x) => x.nombre(EN)));
      assert.equal(await p.locator("#cadena-titulo ~ ul li").count(), m.cadena.lista.length);
      assert.equal(await p.locator("#cuidado-titulo ~ ul li").count(), m.cuidado.lista.length);
      assert.equal(await p.locator(".reglas-vigentes").innerText(), `${m.cambios.texto} ${m.cambios.antes} ${versionDeLasReglas(EN, VERSION_DE_LAS_REGLAS.agentes)}`);
      assert.equal(await p.locator(".reglas-vigentes time").getAttribute("datetime"), VERSION_DE_LAS_REGLAS.agentes);
      await cumple(p, `los asistentes (${nombre})`);
      if (CAPTURAS) await p.locator("#invitar-titulo").scrollIntoViewIfNeeded();
      await captura(p, `1c-manual-${nombre}`);
      await p.locator(".agentes-leer").scrollIntoViewIfNeeded();
      if (CAPTURAS) await p.locator(".agentes-leer").screenshot({ path: `${CAPTURAS}/agentes-1b-leer-${nombre}.png` });
      await captura(p, `1-pagina-${nombre}`, true);
    });
  });
}

test("la página cabe en un celular en los seis idiomas", async () => {
  for (const idioma of Object.keys(DICCIONARIOS)) {
    await visita(`/${idioma}/agents`, CELULAR, (p) => cumple(p, `los asistentes en ${idioma}`));
  }
});

test("cómo leer un voto va en el HTML, sin JavaScript, en los seis idiomas", async () => {
  for (const idioma of Object.keys(DICCIONARIOS)) {
    const html = await (await fetch(`${SITIO}/${idioma}/agents`)).text();
    assert.match(html, /<h2 id="leer-titulo">/, idioma);
    assert.match(html, /<code>ledger_index<\/code>/, idioma);
    assert.match(html, /<pre><code>POST https:/, idioma);
  }
});

test("el manual del asistente invitado va en el HTML, sin JavaScript, en los seis idiomas", async () => {
  const escapado = (texto: string) =>
    texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
  for (const [idioma, t] of Object.entries(DICCIONARIOS)) {
    const html = await (await fetch(`${SITIO}/${idioma}/agents`)).text();
    const m = t.manual;
    for (const texto of [m.titulo, m.invitar.titulo, m.invitar.que.trove, m.cadena.titulo, m.cadena.lista[5], m.cuidado.titulo, m.cuidado.lista[2], m.cambios.texto, m.cambios.antes]) {
      assert.ok(html.includes(escapado(texto)), `${idioma}: ${texto}`);
    }
    assert.ok(html.includes(`href="${ARCHIVO_DEL_MANUAL}"`), idioma);
    // La fecha de la versión, escrita en ese idioma, dentro de su <time>.
    assert.match(html, new RegExp(`<time datetime="${VERSION_DE_LAS_REGLAS.agentes}">`, "i"), idioma);
    assert.ok(html.includes(`>${escapado(versionDeLasReglas(t, VERSION_DE_LAS_REGLAS.agentes))}</time>`), idioma);
  }
});

test("el mismo manual se sirve como texto simple, sin idioma delante", async () => {
  const res = await fetch(`${SITIO}${ARCHIVO_DEL_MANUAL}`, { redirect: "manual" });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /^text\/plain; charset=utf-8/);
  const texto = await res.text();
  assert.ok(texto.startsWith(`# voteRanking: ${EN.manual.titulo}\n`));
  for (const frase of [EN.agentes.regla.texto, EN.manual.cambios.texto, EN.manual.cambios.antes, versionDeLasReglas(EN, VERSION_DE_LAS_REGLAS.agentes), EN.manual.cuidado.lista[2]]) {
    assert.ok(texto.includes(frase), frase);
  }
  assert.match(texto, /\]\(https?:\/\/[^)]+\/en\/agents\)/);
  assert.doesNotMatch(texto, /\{[a-zA-Z0-9_]+(:[^{}]*)?\}|<\/?[a-z]|undefined/);
});

// ---- La ayuda del ledger, para la persona (docs/MISIONES.md, "La guía dibujada") ----

for (const [nombre, opciones] of PANTALLAS) {
  test(`la ayuda explica cómo leer un voto en el ledger y para qué sirve, en ${nombre}`, async () => {
    await visita("/en/help", opciones, async (p) => {
      const parte = p.locator("#read-the-ledger-section");
      assert.equal(await parte.locator("h2").innerText(), "Read your vote on the ledger");
      await parte.getByRole("img", { name: /has its number circled/ }).waitFor();
      // Va antes de "Escríbenos" y no le corre el ancla a nadie.
      assert.equal(await p.locator("#support-5").innerText(), "Write to us");
      assert.equal(await p.locator("#read-the-ledger-section + #support-5-section").count(), 1);
      assert.equal(await p.locator('.legal-indice a[href="#read-the-ledger-section"]').count(), 1);
      await cumple(p, `la ayuda (${nombre})`);
      await parte.scrollIntoViewIfNeeded();
      if (CAPTURAS) await parte.screenshot({ path: `${CAPTURAS}/ledger-1-ayuda-${nombre}.png` });
    });
  });
}

test("la ayuda del ledger cabe en un celular angosto en los seis idiomas, y la guía de la wallet lleva a ella", async () => {
  for (const idioma of Object.keys(DICCIONARIOS)) {
    await visita(`/${idioma}/guide/wallet`, { ...CELULAR, viewport: { width: 320, height: 720 } }, async (p) => {
      await p.locator('a[href$="/help#read-the-ledger-section"]').click();
      const parte = p.locator("#read-the-ledger-section");
      await parte.waitFor();
      await cumple(p, `la ayuda en ${idioma}`);
      if (CAPTURAS && (idioma === "es" || idioma === "ja")) await parte.screenshot({ path: `${CAPTURAS}/ledger-2-ayuda-${idioma}-angosta.png` });
    });
  }
});

// ---- El voto preparado ----

for (const [nombre, opciones] of PANTALLAS) {
  test(`un enlace abre el voto con el candidato elegido y nada firmado, en ${nombre}`, async () => {
    await visita("/en/topic/most-powerful?vote=merlin", opciones, async (p) => {
      const hoja = p.locator("dialog.sheet[open]");
      await hoja.waitFor();
      assert.match(await hoja.locator("h2").first().innerText(), /Merlin/);
      assert.equal(await p.locator("#voto-preparado").innerText(), "This link came with Merlin already picked. Nothing is signed: you decide.");
      assert.equal(await hoja.getAttribute("aria-describedby"), "voto-preparado");
      // Todavía no es la elección de nadie: ni se guarda ni se celebra.
      assert.equal(await eleccion(p), null);
      assert.equal(await hoja.locator(".eleccion").count(), 0);
      await cumple(p, `el voto preparado (${nombre})`);
      await captura(p, `2-voto-preparado-${nombre}`);
      // Verlos a todos cierra la hoja, lleva a la lista y deja la dirección limpia.
      await hoja.getByRole("button", { name: EN.voto.hoja.preparado.todos }).click();
      await hoja.waitFor({ state: "detached" });
      await p.locator("#votar-titulo:focus").waitFor();
      // El cierre de la hoja avisa un instante después de quitarse.
      await p.waitForFunction(() => location.search === "", undefined, { timeout: 5_000 });
      assert.equal(await eleccion(p), null);
      await p.reload({ waitUntil: "networkidle" });
      assert.equal(await p.locator("dialog.sheet[open]").count(), 0, "recargar volvió a abrirla");
      // Tocar a alguien aquí ya es elegirlo: esta hoja no lleva el aviso.
      await p.getByRole("button", { name: EN.voto.mesa.votarPor("Merlin") }).click();
      await p.locator("dialog.sheet[open] .eleccion").waitFor();
      assert.equal(await p.locator("#voto-preparado").count(), 0);
    });
  });
}

test("con el voto preparado se vota igual que siempre", async () => {
  await visita("/en/topic/most-powerful?vote=Merlin", CELULAR, async (p) => {
    const hoja = p.locator("dialog.sheet[open]");
    await hoja.getByRole("button", { name: EN.voto.hoja.conectar.usarPractica }).click();
    await hoja.getByRole("button", { name: EN.voto.hoja.opciones.gratis("Merlin") }).click();
    await hoja.getByRole("heading", { name: EN.voto.hoja.titulo.confirmado }).waitFor();
    assert.equal(await p.locator("#voto-preparado").count(), 0, "el voto dado no dice que venía preparado");
  });
});

test("si el enlace pide a alguien que no compite se dice, y no se abre nada", async () => {
  await visita("/en/topic/most-powerful?vote=%3Cb%3Enobody", CELULAR, async (p) => {
    const aviso = p.locator(".enlace-sin-candidato");
    await aviso.waitFor();
    assert.equal(await aviso.innerText(), EN.voto.mesa.enlaceSinCandidato);
    assert.equal(await p.locator("dialog.sheet[open]").count(), 0);
    await cumple(p, "el enlace sin candidato");
  });
});

test("una dirección sin idioma conserva el voto preparado, y los buscadores guardan una sola página", async () => {
  const res = await fetch(`${SITIO}/topic/most-powerful?vote=merlin`, { redirect: "manual" });
  assert.equal(new URL(res.headers.get("location")!, SITIO).pathname + new URL(res.headers.get("location")!, SITIO).search, "/en/topic/most-powerful?vote=merlin");
  const html = await (await fetch(`${SITIO}/en/topic/most-powerful?vote=merlin`)).text();
  assert.match(html, /<link rel="canonical" href="[^"?]*\/en\/topic\/most-powerful"/);
});

// ---- La Sala del jurado ----

for (const [nombre, opciones] of PANTALLAS) {
  test(`la etiqueta y el sello se leen y se eligen, en ${nombre}`, async () => {
    const foro: Foro = { written: true, mandados: [] };
    await visita("/en/jury-room/thread/7", opciones, async (p) => {
      const t = EN.foro.escritura;
      await p.locator("#m3").waitFor();
      assert.match(await p.locator("#m2 .escrito").innerText(), new RegExp(t.marcas.own_words));
      assert.match(await p.locator("#m3 .escrito").innerText(), new RegExp(t.marcas.ai_assisted));
      assert.equal(await p.locator("#m1 .escrito").count(), 0);
      // El campo aparece al escribir, sin nada elegido por él.
      assert.equal(await p.locator(".como-se-escribio").count(), 0);
      await p.locator("#respuesta").fill("The rings, always.");
      const campo = p.locator(".como-se-escribio");
      await campo.waitFor();
      assert.ok(await campo.getByRole("radio", { name: t.nada }).isChecked());
      await campo.getByRole("radio", { name: t.opciones.ai_assisted }).check();
      await campo.getByRole("radio", { name: t.opciones.own_words }).check();
      assert.equal(await campo.getByRole("radio", { checked: true }).count(), 1);
      // Solo lo nuevo: el hilo entero lo revisa foro.test.ts. Aquí la página quedó bajada hasta el campo, y axe cuenta
      // como chico un botón de más arriba que en ese momento tapa a medias la barra del hilo.
      await cumple(p, `el hilo con marcas (${nombre})`, [".como-se-escribio", "#m2 .post-meta", "#m3 .post-meta"]);
      await captura(p, `3-jury-room-${nombre}`, true);
      await p.locator("form:has(#respuesta) button[type=submit]").click();
      await p.waitForFunction(() => !(document.querySelector("#respuesta") as HTMLTextAreaElement).value);
      assert.deepEqual(foro.mandados, [{ camino: "threads/7/posts", cuerpo: { body: "The rings, always.", lang: "en", written: "own_words" } }]);
    }, foro);
  });
}

test("se puede reportar a quien intenta darle órdenes a un asistente", async () => {
  const foro: Foro = { written: true, mandados: [] };
  await visita("/en/jury-room/thread/7", CELULAR, async (p) => {
    await p.locator("#m3").getByRole("button", { name: EN.foro.hilo.reportar }).click();
    await p.locator("#m3").getByRole("radio", { name: EN.foro.motivos.agent_orders }).check();
    await captura(p, "4-reporte-celular");
    await p.locator("#m3 .report-form button[type=submit]").click();
    await p.locator("#m3 .report-form").waitFor({ state: "detached" });
    assert.equal(foro.mandados[0].cuerpo.reason, "agent_orders");
  }, foro);
});

test("con un lector anterior no se ofrece nada de esto", async () => {
  const foro: Foro = { mandados: [] };
  await visita("/en/jury-room/thread/7", CELULAR, async (p) => {
    await p.locator("#respuesta").fill("The rings, always.");
    await p.locator("#m3").getByRole("button", { name: EN.foro.hilo.reportar }).click();
    assert.equal(await p.locator("#m3 .report-form input[type=radio]").count(), 6);
    assert.equal(await p.locator(".como-se-escribio").count(), 0);
  }, foro);
});
