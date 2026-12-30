// La tira de candidatos de la portada con cuenta abierta (docs/PORTADA.md, sección 0;
// components/EligeFavorito.tsx), en un navegador de verdad. A quien ya votó en el tema que
// abre no se le invita a votar otra vez: se le dice con quién está su voto. Sin sesión, o
// sin saberlo, sale la invitación. Usa el sitio compilado con su clave de Xaman, con un
// lector de mentira que contesta con el catálogo fundador; la cuenta contesta desde aquí.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { TEMAS_AL_FRENTE } from "../lib/frente.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { CODIGOS } from "../lib/i18n/idiomas.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3461;
const LECTOR = 3462;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const DIA = 86_400;
const ahora = () => Math.floor(Date.now() / 1000);

type Tema = { slug: string; title: string; candidates: string[] };
type Nodo = { kind: string; slug: string; name: string };
const CARPETA = new URL("../../indexer/voteranking_indexer/fundacion/", import.meta.url);
const CATALOGOS = readdirSync(CARPETA).filter((n) => n.endsWith(".json") && n !== "gran-ranking.json")
  .map((n) => JSON.parse(readFileSync(new URL(n, CARPETA), "utf8")) as { nodes: Nodo[]; topics: Tema[] });
const TEMAS = CATALOGOS.flatMap((c) => c.topics);
const NOMBRES = new Map(CATALOGOS.flatMap((c) => c.nodes).filter((n) => n.kind === "candidate").map((n) => [n.slug, n.name]));
const ABRE = TEMAS.find((t) => t.slug === TEMAS_AL_FRENTE[0])!;
/** Quien va arriba es otro: el voto de Ana no puede delatarlo. */
const [ARRIBA, SUYO] = ABRE.candidates;
const nombre = (slug: string) => NOMBRES.get(slug) ?? slug;

const filasDe = (t: Tema) => t.candidates.map((candidate) => ({
  candidate, name: nombre(candidate), votes: t !== ABRE ? 0 : candidate === ARRIBA ? 3 : candidate === SUYO ? 1 : 0,
}));
const resumenDe = (t: Tema) => ({ galaxy: "catalog", topic: t.slug, title: t.title, status: "voting", season: 1, votes: filasDe(t).reduce((n, f) => n + f.votes, 0) });

function contesta(ruta: URL): unknown {
  if (ruta.pathname === "/trends") return { days: 7, topics: [] };
  if (ruta.pathname === "/topics") return TEMAS.map(resumenDe);
  if (ruta.pathname === "/config") return { project_account: "", cost_unit_drops: 1000, move_cooldown_seconds: 7 * DIA, chains: ["xrpl-testnet"], paradigm: null };
  if (ruta.pathname === "/everyone") return { topics: TEMAS.map((t) => ({ ...resumenDe(t), candidates: filasDe(t) })) };
  const [, slug, resto = ""] = /^\/topics\/([^/]+)(\/.*)?$/.exec(ruta.pathname) ?? [];
  const elegido = TEMAS.find((t) => t.slug === slug);
  if (!elegido) return null;
  const filas = filasDe(elegido).sort((a, b) => b.votes - a.votes).map((f, i) => ({ position: i + 1, ...f, fans: f.votes, first_vote: null }));
  if (resto === "") return filas;
  if (resto === "/history") return { season: 1, changes: filas.filter((f) => f.votes).map((f, i) => ({ at: ahora() - 3 * DIA, candidate: f.candidate, position: i + 1, votes: f.votes })) };
  if (resto === "/info") {
    return {
      ...resumenDe(elegido), description: "", siblings: [], dimensions: [], main: null, cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 7 * DIA, price_scale: null,
      seasons: [{ number: 1, starts_at: "2026-12-01T00:00:00+00:00", ends_at: new Date((ahora() + 60 * DIA) * 1000).toISOString(), snapshot_hash: null, total_votes: null }],
    };
  }
  return null;
}

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  mkdirSync(CAPTURAS, { recursive: true });
  lector = createServer((pedido, respuesta) => {
    const cuerpo = contesta(new URL(pedido.url!, "http://lector"));
    respuesta.writeHead(cuerpo ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(cuerpo));
  }).listen(LECTOR, "127.0.0.1");
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  // La portada compilada no tiene lector: se espera a que se rehaga con los datos de este, en los seis idiomas.
  const limite = Date.now() + 90_000;
  for (const idioma of CODIGOS) {
    for (;;) {
      try {
        if ((await (await fetch(`${SITIO}/${idioma}`)).text()).includes('class="elige-favorito"')) break;
      } catch { /* todavía no escucha */ }
      if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`la portada (${idioma}) no llegó a enseñar la tira:\n${salida}`);
      await new Promise((listo) => setTimeout(listo, 400));
    }
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); sitio?.kill(); lector?.close(); });

type Voto = { candidate: string; cast_at: number; can_move_at: number };
/** `voto`: el suyo en el tema que abre; "falla": el servidor no contesta por él. `hasta`: no contesta antes de eso. */
async function visita({ voto = null, dentro = true, oculto = false, idioma = "en", ancho = 390, conFuncion = false, hasta, empujones = 0, reporte = false }: {
  voto?: Voto | null | "falla"; dentro?: boolean; oculto?: boolean; idioma?: string; ancho?: number; conFuncion?: boolean; hasta?: Promise<void>; empujones?: number; reporte?: boolean;
}) {
  const contexto = await navegador!.newContext({
    locale: idioma, reducedMotion: conFuncion ? "no-preference" : "reduce", viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  await contexto.addInitScript((quien) => {
    localStorage.setItem("vr_medicion", "no");
    if (quien) localStorage.setItem("vr-xaman", JSON.stringify({ address: quien }));
  }, dentro ? ANA : null);
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    const member = dentro ? {
      address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult",
      votes_hidden: oculto, tastes: [], language: idioma,
    } : null;
    if (camino === "me") {
      return ruta.fulfill({ json: { member, quick_report: reporte, account: { single_signature: true, pay_permit: true, owner_votes: true, max_tastes: 3, server_requests: true, vote_sign_in: true } } });
    }
    if (camino === `account/votes/${ABRE.slug}` && voto !== "falla") {
      await hasta;
      return ruta.fulfill({ json: {
        votes: voto ? 1 + empujones : 0, paid_votes: empujones, max_paid_votes: 10, next_cost_drops: voto ? 1000 : 0, season: 1, hidden: oculto, free_vote: voto,
        by_candidate: voto ? [{ candidate: voto.candidate, votes: 1 + empujones, free: true }] : [],
      } });
    }
    return ruta.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.route("http://localhost:8000/**", (ruta) => ruta.fulfill({ status: 404, headers: { "Access-Control-Allow-Origin": "*" }, json: {} }));
  const pagina = await contexto.newPage();
  return { contexto, pagina, tira: pagina.locator(".elige-dice") };
}

const hace = (dias: number): Voto => ({ candidate: SUYO, cast_at: ahora() - dias * DIA, can_move_at: ahora() + (7 - dias) * DIA });
const frase = (idioma: keyof typeof DICCIONARIOS, seMueve: boolean, espera = "") =>
  DICCIONARIOS[idioma].voto.mesa.gratisCon(seMueve, espera).replace("{nombre}", nombre(SUYO));
const INVITA = `${DICCIONARIOS.en.teatro.elige} ${DICCIONARIOS.en.teatro.eligeNota}`;

test("quien ya votó en el tema que abre lee con quién está su voto, no una invitación a votar", async () => {
  let contestar = () => {};
  const { contexto, pagina, tira } = await visita({ voto: hace(8), hasta: new Promise<void>((listo) => { contestar = listo; }) });
  try {
    // La portada no espera por ese dato: mientras llega, sale la invitación de siempre.
    await pagina.goto(`${SITIO}/en`, { waitUntil: "load" });
    assert.equal(await tira.innerText(), INVITA);
    contestar();
    await tira.getByText(nombre(SUYO)).waitFor();
    assert.equal(await tira.innerText(), frase("en", true));
    // Los candidatos siguen por nombre: quién va ganando no se adelanta.
    const porNombre = ABRE.candidates.map(nombre).sort((a, b) => a.localeCompare(b, "en", { ignorePunctuation: true }));
    assert.deepEqual(await pagina.locator(".elige-favorito li").allInnerTexts(), porNombre);
    await pagina.screenshot({ path: `${CAPTURAS}portada-con-su-voto.jpg`, type: "jpeg", quality: 85 });
  } finally {
    await contexto.close();
  }
});

test("si todavía no puede moverlo, la tira dice cuánto falta", async () => {
  const { contexto, pagina, tira } = await visita({ voto: hace(4) });
  try {
    await pagina.goto(`${SITIO}/en`, { waitUntil: "load" });
    await tira.getByText(nombre(SUYO)).waitFor();
    assert.equal(await tira.innerText(), frase("en", false, DICCIONARIOS.en.tiempo.dias(3)));
  } finally {
    await contexto.close();
  }
});

for (const [caso, opciones] of [
  ["sin sesión", { dentro: false, voto: hace(8) }],
  ["sin voto en ese tema", { voto: null }],
  ["si el servidor no contesta por su voto", { voto: "falla" }],
] as const) {
  test(`${caso}, la tira invita a votar como siempre`, async () => {
    const { contexto, pagina, tira } = await visita(opciones);
    try {
      await pagina.goto(`${SITIO}/en`, { waitUntil: "networkidle" });
      assert.equal(await tira.innerText(), INVITA);
    } finally {
      await contexto.close();
    }
  });
}

test("cabe en un celular angosto y se puede leer en los seis idiomas", async () => {
  for (const idioma of CODIGOS) {
    const { contexto, pagina, tira } = await visita({ voto: hace(8), idioma, ancho: 320 });
    try {
      await pagina.goto(`${SITIO}/${idioma}`, { waitUntil: "load" });
      await tira.getByText(nombre(SUYO)).waitFor();
      assert.equal(await tira.innerText(), frase(idioma, true), idioma);
      assert.ok(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${idioma}: la portada se sale de lado`);
      const r = await new AxeBuilder({ page: pagina }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).include(".elige-favorito").analyze();
      assert.deepEqual(r.violations.map((v) => v.id), [], idioma);
    } finally {
      await contexto.close();
    }
  }
});

// La mesa de un tema de verdad: la de muestra no lleva el botón de reportar.
test("en la mesa de un celular, con o sin el botón de reportar, nada de su fila se encima ni se sale", async () => {
  for (const reporte of [false, true]) for (const ancho of [390, 360, 320]) {
    const caso = `${ancho} px${reporte ? ", con reporte" : ""}`;
    const { contexto, pagina } = await visita({ voto: hace(8), empujones: 10, reporte, ancho });
    try {
      await pagina.goto(`${SITIO}/en/topic/${ABRE.slug}`, { waitUntil: "networkidle" });
      const suya = pagina.locator(".arena-list > li[data-mine]");
      await suya.locator(".arena-mine").first().waitFor();
      assert.equal(await suya.locator(".report-flag").count(), reporte ? 1 : 0, caso);
      const mal = await suya.evaluate((li) => {
        const fila = li.getBoundingClientRect();
        const cajas = [".arena-place", ".arena-name", ".arena-votes", "[data-toque]", ".report-flag"].flatMap((s) => {
          const e = li.querySelector(s);
          return e ? [{ s, r: e.getBoundingClientRect() }] : [];
        });
        const encima = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        return [
          ...cajas.filter((a) => a.r.left < fila.left || a.r.right > fila.right).map((a) => `${a.s} se sale`),
          ...cajas.flatMap((a, i) => cajas.slice(i + 1).filter((b) => encima(a.r, b.r)).map((b) => `${a.s} con ${b.s}`)),
        ];
      });
      assert.deepEqual(mal, [], caso);
      await suya.screenshot({ path: `${CAPTURAS}mesa-${ancho}${reporte ? "-reporte" : ""}.png` });
    } finally {
      await contexto.close();
    }
  }
});

/** Apunta lo que el lienzo escribe debajo del letrero, cuadro por cuadro. */
const VIGILA = () => {
  const visto = { textos: 0, tapados: [] as string[] };
  Object.assign(window, { visto });
  const escribe = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (this: CanvasRenderingContext2D, texto: string, x: number, y: number, ...cabe: number[]) {
    escribe.call(this, texto, x, y, ...cabe as []);
    const letrero = document.querySelector<HTMLElement>(".teatro-tulado");
    if (!this.canvas.isConnected || !this.canvas.closest(".teatro-escenario") || !letrero?.offsetWidth || this.globalAlpha < 0.1) return;
    const m = this.measureText(texto), t = this.getTransform(), c = this.canvas.getBoundingClientRect(), l = letrero.getBoundingClientRect();
    const [ex, ey] = [c.width / this.canvas.width, c.height / this.canvas.height];
    const de = [[x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent], [x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]].map(([a, b]) => t.transformPoint(new DOMPoint(a, b)));
    const [izq, der] = [c.left + Math.min(de[0].x, de[1].x) * ex, c.left + Math.max(de[0].x, de[1].x) * ex];
    const [arr, aba] = [c.top + Math.min(de[0].y, de[1].y) * ey, c.top + Math.max(de[0].y, de[1].y) * ey];
    visto.textos++;
    if (der > l.left + 1 && izq < l.right - 1 && aba > l.top + 1 && arr < l.bottom - 1) visto.tapados.push(texto);
  };
};

for (const ancho of [390, 360, 320, 1280]) {
  test(`a ${ancho} px, «Estás con…» cabe junto a «Saltar» en los seis idiomas y no tapa nada de lo escrito en la función`, async () => {
    for (const idioma of CODIGOS) {
      const { contexto, pagina } = await visita({ voto: hace(5), idioma, ancho, conFuncion: true });
      try {
        await pagina.addInitScript(VIGILA);
        await pagina.goto(`${SITIO}/${idioma}`, { waitUntil: "load" });
        await pagina.locator(".teatro-escenario").evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
        const letrero = pagina.locator(".teatro-tulado");
        await letrero.waitFor({ timeout: 20_000 });
        assert.equal(await letrero.locator("span").textContent(), DICCIONARIOS[idioma].teatro.tuLado(nombre(SUYO)));
        const mide = await pagina.evaluate(() => {
          const [l, s, e] = [".teatro-tulado", ".teatro-saltar", ".teatro-escenario"].map((q) => document.querySelector(q)!.getBoundingClientRect());
          return { junto: l.right <= s.left, dentro: l.left >= e.left && l.bottom <= e.bottom && l.top >= e.top };
        });
        assert.deepEqual(mide, { junto: true, dentro: true }, idioma);
        await pagina.locator(".teatro-escenario").screenshot({ path: `${CAPTURAS}tu-lado-${idioma}-${ancho}.png` });
        // La función entera, con un idioma por ancho: lo que escribe el lienzo son los nombres del catálogo, iguales en los seis.
        if (idioma !== (ancho === 320 ? "de" : "es")) continue;
        // Se va antes de que el marcador escriba en esa esquina.
        await letrero.waitFor({ state: "hidden", timeout: 40_000 });
        const visto = await pagina.evaluate(() => (window as unknown as { visto: { textos: number; tapados: string[] } }).visto);
        assert.ok(visto.textos > 0, `${idioma}: no se vio escribir al lienzo`);
        assert.deepEqual([...new Set(visto.tapados)], [], idioma);
      } finally {
        await contexto.close();
      }
    }
  });
}
