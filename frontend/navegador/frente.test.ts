// Los temas del frente con el catálogo de verdad (docs/PORTADA.md, sección 0), en un
// navegador de verdad y con un lector de mentira que contesta con el catálogo fundador
// (indexer/voteranking_indexer/fundacion) y los votos de un día cualquiera de la alpha:
//
// - la portada abre con el primero de la lista, que es el del frente con más votos,
// - "Start here" enseña los ocho en su orden, con su título y cómo va cada uno,
// - el tema de frases cripto ya no va al frente: espera más abajo, con los demás y con su voto,
// - en un celular nada se sale de lado.
//
// Con CAPTURAS=<carpeta> guarda la portada y "Start here" en un celular.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import { TEMAS_AL_FRENTE } from "../lib/frente.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3451;
const LECTOR = 3452;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const CAPTURAS = process.env.CAPTURAS;
const HOY = Math.floor(Date.now() / 1000);

// ---- El catálogo fundador, como lo carga el lector ----
type Tema = { slug: string; title: string; candidates: string[] };
type Nodo = { kind: string; slug: string; name: string };
const CARPETA = new URL("../../indexer/voteranking_indexer/fundacion/", import.meta.url);
// El Gran Ranking tiene su propio lugar en la portada y no es un tema de la lista.
const CATALOGOS = readdirSync(CARPETA).filter((n) => n.endsWith(".json") && n !== "gran-ranking.json")
  .map((n) => JSON.parse(readFileSync(new URL(n, CARPETA), "utf8")) as { nodes: Nodo[]; topics: Tema[] });
const TEMAS = CATALOGOS.flatMap((c) => c.topics);
const NOMBRES = new Map(CATALOGOS.flatMap((c) => c.nodes).filter((n) => n.kind === "candidate").map((n) => [n.slug, n.name]));
const tema = (slug: string) => {
  const hallado = TEMAS.find((t) => t.slug === slug);
  assert.ok(hallado, `el catálogo fundador no trae "${slug}"`);
  return hallado;
};

/** Un voto en el tema que abre, y uno en dos temas que no van al frente: aun así no abren la portada. */
const VOTOS: Record<string, Record<string, number>> = {
  "best-consensus": { "proof-of-work": 1 },
  "most-iconic-crypto-phrase": { hodl: 1 },
  "most-fascinating-planet": { earth: 1 },
};
const filasDe = (t: Tema) => t.candidates.map((candidate) => ({ candidate, name: NOMBRES.get(candidate) ?? candidate, votes: VOTOS[t.slug]?.[candidate] ?? 0 }));
const resumenDe = (t: Tema) => ({
  galaxy: "catalog", topic: t.slug, title: t.title, status: "voting", season: 1, votes: filasDe(t).reduce((n, f) => n + f.votes, 0),
});

function contesta(ruta: URL): unknown {
  if (ruta.pathname === "/trends") return { days: 7, topics: [] };
  if (ruta.pathname === "/topics") return TEMAS.map(resumenDe);
  if (ruta.pathname === "/config") return { project_account: "", cost_unit_drops: 1000, move_cooldown_seconds: 604800, chains: ["xrpl-testnet"], paradigm: null };
  if (ruta.pathname === "/everyone") return { topics: TEMAS.map((t) => ({ ...resumenDe(t), candidates: filasDe(t) })) };
  const [, slug, resto = ""] = /^\/topics\/([^/]+)(\/.*)?$/.exec(ruta.pathname) ?? [];
  const elegido = TEMAS.find((t) => t.slug === slug);
  if (!elegido) return null;
  const filas = filasDe(elegido).sort((a, b) => b.votes - a.votes).map((f, i) => ({ position: i + 1, ...f, fans: f.votes, first_vote: null }));
  if (resto === "") return filas;
  if (resto === "/history") {
    return { season: 1, changes: filas.filter((f) => f.votes).map((f) => ({ at: HOY - 3 * 86400, candidate: f.candidate, position: 1, votes: f.votes })) };
  }
  if (resto === "/info") {
    return {
      ...resumenDe(elegido), description: "", siblings: [], dimensions: [], main: null, cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null,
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
  // Esta frase solo sale con los votos del lector: la portada de muestra no la trae.
  const texto = DICCIONARIOS.en.portada.frente.va("Proof of work", 1);
  for (;;) {
    try {
      if ((await (await fetch(`${SITIO}/en`)).text()).includes(texto)) break;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`la portada no llegó a decir "${texto}":\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 400));
  }
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  sitio?.kill();
  lector?.close();
});

test("con el catálogo de verdad: abre el consenso, van los ocho en su orden y las frases cripto esperan más abajo", async () => {
  const contexto = await navegador!.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", locale: "en-US",
  });
  const p = await contexto.newPage();
  const errores: string[] = [];
  p.on("pageerror", (e) => errores.push(String(e)));
  try {
    await p.goto(`${SITIO}/en`, { waitUntil: "load" });
    const t = DICCIONARIOS.en;
    const abre = tema(TEMAS_AL_FRENTE[0]);

    // El teatro abre con el primero de la lista, y su tira trae a todos sus candidatos, por nombre.
    assert.equal(await p.locator("#teatro-titulo").innerText(), abre.title);
    const porNombre = filasDe(abre).map((f) => f.name).sort((a, b) => a.localeCompare(b, "en", { ignorePunctuation: true }));
    assert.deepEqual(await p.locator(".elige-favorito li").allInnerTexts(), porNombre);

    // "Start here": los ocho, en el orden de la lista, cada uno con cómo va.
    assert.deepEqual(await p.locator("#topics li strong").allInnerTexts(), TEMAS_AL_FRENTE.map((slug) => tema(slug).title));
    const comoVan = await p.locator("#topics .frente-va").allInnerTexts();
    assert.deepEqual(comoVan, [t.portada.frente.va("Proof of work", 1), ...TEMAS_AL_FRENTE.slice(1).map(() => t.portada.frente.nadie)]);
    assert.doesNotMatch(await p.locator("#topics").innerText(), /iconic phrase|fascinating planet|best dessert/i);

    // En un celular nada se sale de lado.
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "la portada se sale de lado");

    if (CAPTURAS) {
      mkdirSync(CAPTURAS, { recursive: true });
      // Con el aviso de medición ya contestado, como lo ve quien regresa.
      await p.locator(".aviso-medicion .secondary").click({ timeout: 2_000 }).catch(() => undefined);
      await p.evaluate(() => scrollTo(0, 0));
      await p.waitForTimeout(600);
      await p.screenshot({ path: `${CAPTURAS}/frente-1-portada-celular.png` });
      // La lista sola: la barra de abajo va fija y taparía sus últimas tarjetas.
      await p.addStyleTag({ content: ".barra { visibility: hidden !important; }" });
      await p.locator("#topics").screenshot({ path: `${CAPTURAS}/frente-2-start-here-celular.png` });
    }

    // Los que no van al frente esperan detrás de su puerta, con su voto (docs/PUERTAS.md).
    await p.locator("#more-topics > details > summary").click();
    const demas = await p.locator("#more-topics").innerText();
    assert.match(demas, /most iconic phrase in crypto/i);
    assert.match(demas, /most fascinating planet/i);
    assert.doesNotMatch(demas, /consensus mechanism/i);
    assert.deepEqual(errores, [], "la página tiró errores");
  } finally {
    await contexto.close();
  }
});

// Decisión del 28 de diciembre de 2026 (docs/PORTADA.md, "Lists with no votes yet").
test("en un tema con un solo candidato votado, los demás dicen que aún no tienen votos, sin lugar y sin carrera", async () => {
  const contexto = await navegador!.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale: "en-US" });
  const p = await contexto.newPage();
  try {
    await p.goto(`${SITIO}/en/topic/best-consensus`, { waitUntil: "load" });
    const t = DICCIONARIOS.en;
    const filas = p.locator(".arena-list > li");
    await filas.first().waitFor();
    assert.equal(await filas.first().locator(".arena-place").innerText(), t.comun.lugar(1));
    const lugares = await filas.locator(".arena-place").allInnerTexts();
    const votos = await filas.locator(".arena-votes").allInnerTexts();
    assert.ok(lugares.length > 1);
    assert.deepEqual(lugares.slice(1), lugares.slice(1).map(() => ""));
    assert.deepEqual(votos.slice(1), votos.slice(1).map(() => t.comun.sinVotos));
    assert.equal(await p.locator(".arena-race").count(), 0);
  } finally {
    await contexto.close();
  }
});
