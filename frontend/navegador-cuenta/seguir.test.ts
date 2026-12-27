// El toque "Sigo con…" en un navegador de verdad (docs/SEGUIR_UN_TEMA.md): la tarjeta en
// la página de un tema y el botón en Trove. Usa el sitio compilado con su clave de Xaman;
// el lector y el puente contestan desde aquí.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { DE } from "../lib/i18n/de.ts";
import { EN } from "../lib/i18n/en.ts";
import { ES, type Textos } from "../lib/i18n/es.ts";
import { JA } from "../lib/i18n/ja.ts";
import { KO } from "../lib/i18n/ko.ts";
import { PT } from "../lib/i18n/pt.ts";
import type { AlSeguir, TemaSeguido } from "../lib/seguir.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3203;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const DIA = 86_400;
const ahora = () => Math.floor(Date.now() / 1000);
const t = EN.seguir;

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  mkdirSync(CAPTURAS, { recursive: true });
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"],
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

after(async () => { await navegador?.close(); servidor?.kill(); });

const jwt = (sub: string) => {
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${parte({ alg: "RS256" })}.${parte({ sub, iat: ahora(), exp: ahora() + DIA, network_type: "TESTNET" })}.firma`;
};

const TEMAS = [
  { galaxy: "nature", galaxy_name: "Nature", topic: "most-amazing-animal", title: "What is the most amazing animal?", filas: [["axolotl", "Axolotl"], ["octopus", "Octopus"]], mio: "octopus" },
  { galaxy: "universe", galaxy_name: "The Universe", topic: "most-fascinating-planet", title: "Which planet is the most fascinating?", filas: [["jupiter", "Jupiter"], ["saturn", "Saturn"]], mio: "saturn" },
];
const TERMINA = "2027-01-11T00:00:00Z";

type Opciones = { ruta?: string; idioma?: string; ancho?: number; dentro?: boolean; recuerda?: boolean; estado?: "llega" | "falla"; tema?: Partial<TemaSeguido>; grew?: AlSeguir["grew"]; lectorAnterior?: boolean; cuentan?: number };
async function visita({ ruta = "/topic/most-powerful", idioma = "en", ancho = 390, dentro = true, recuerda = true, estado: leido = "llega", tema = {}, grew = [], lectorAnterior = false, cuentan = 1 }: Opciones = {}) {
  const tocados: string[] = [];
  const seguidos = new Set<string>();
  const contexto = await navegador!.newContext({
    locale: "en-US", reducedMotion: "reduce", viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: ancho < 700, hasTouch: ancho < 700,
  });
  await contexto.addInitScript((c) => {
    localStorage.setItem("vr_medicion", "no");
    if (c) localStorage.setItem("XummPkceJwt", c);
  }, dentro && recuerda ? JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }) : "");
  const miembro = {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult",
    votes_hidden: false, tastes: [], language: idioma,
  };
  const semana = () => ({ counted: cuentan + seguidos.size, limit: 3, week_ends_at: TERMINA });
  const estado = (topic: string): TemaSeguido => ({
    topic, ...semana(), followed: seguidos.has(topic), favorite: { candidate: "merlin", name: "Merlin" },
    news: { since: "2026-12-30T00:00:00Z", place: { was: 1, is: 2 }, gained: { candidate: "gandalf", name: "Gandalf", votes: 4 }, messages: 3 }, ...tema,
    ...(seguidos.has(topic) && { followed: true }),
  });
  await contexto.route("**/api/forum/**", async (pedido) => {
    const url = new URL(pedido.request().url());
    const camino = url.pathname.replace("/api/forum/", "");
    const dar = (json: object, status = 200) => pedido.fulfill({ status, json });
    if (camino === "me") return dar({ member: dentro ? miembro : null, account: { single_signature: true, pay_permit: true, owner_votes: true } });
    if (camino === "account/follows") {
      if (!dentro) return dar({ error: "login_required", detail: "" }, 401);
      if (lectorAnterior) return dar({ detail: "Not Found" }, 404);
      if (pedido.request().method() === "GET") return dar(estado(url.searchParams.get("topic")!));
      const { topic } = pedido.request().postDataJSON() as { topic: string };
      tocados.push(topic);
      seguidos.add(topic);
      return dar({ ...estado(topic), added: true, grew });
    }
    if (camino.startsWith("account/votes/")) {
      if (leido === "falla") return dar({ error: "server", detail: "" }, 503);
      return dar({
        votes: 1, paid_votes: 0, max_paid_votes: 10, next_cost_drops: 1000, season: 1,
        free_vote: { candidate: "merlin", cast_at: ahora() - 10 * DIA, can_move_at: ahora() - 3 * DIA },
        by_candidate: [{ candidate: "merlin", votes: 1, free: true, last_tx: "9".repeat(64) }],
      });
    }
    if (camino === "account/votes") {
      return dar({
        wallet: ANA, chain: "xrpl-testnet", sanction: null, voted: TEMAS.map(({ galaxy, topic }) => ({ galaxy, topic })),
        ...(lectorAnterior ? {} : { week: semana() }),
        topics: TEMAS.map(({ filas, mio, ...r }, i) => ({
          ...r, season: 1, season_ends_at: new Date(Date.now() + 66 * DIA * 1000).toISOString(), last_vote: ahora() - 10 * DIA - i,
          ...(lectorAnterior ? {} : { followed: seguidos.has(r.topic) }),
          status: {
            votes: 1, paid_votes: 0, max_paid_votes: 10, next_cost_drops: 1000, season: 1,
            free_vote: { candidate: mio, cast_at: ahora() - 10 * DIA, can_move_at: ahora() - 3 * DIA },
            by_candidate: [{ candidate: mio, votes: 1, free: true, last_tx: String(i + 1).repeat(64) }],
          },
          rows: filas.map(([candidate, name], n) => ({ candidate, name, votes: 9 - 4 * n, position: n + 1, fans: 1, first_vote: 1 })),
        })),
      });
    }
    return dar({ error: "not_found", detail: "" }, 404);
  });
  await contexto.route("http://localhost:8000/**", (pedido) => pedido.fulfill({ status: 404, headers: CORS, json: {} }));
  await contexto.route(/xumm\.app/, (pedido) => pedido.fulfill({ headers: CORS, json: { pong: true, sub: ANA, account: ANA } }));
  const pagina = await contexto.newPage();
  await pagina.goto(`${SITIO}/${idioma}${ruta}`, { waitUntil: "networkidle" });
  return { contexto, pagina, tocados };
}

const tarjeta = (p: Page) => p.locator(".seguir");
const captura = (p: Page, n: string) => p.screenshot({ path: `${CAPTURAS}seguir-${n}.jpg`, type: "jpeg", quality: 88 });
const alCentro = (p: Page, cual: string) => p.locator(cual).first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 120));

/** Accesible, nada se sale a lo ancho y lo que se toca mide al menos 44 px. */
async function cumple(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
  const mal = await p.locator(donde).first().evaluate((d) => ({
    sobra: Math.max(0, d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - innerWidth),
    chicos: [...d.querySelectorAll(".seguir-botones > *, .my-actions > button, .seguir-marca")]
      .filter((e) => { const { height } = e.getBoundingClientRect(); return height > 0 && height < 43.5; }).map((e) => e.textContent),
  }));
  assert.deepEqual(mal, { sobra: 0, chicos: [] }, contexto);
}

test("quien vuelve a un tema ve qué cambió y dice que sigue con su favorito, con un toque", async () => {
  const { contexto, pagina, tocados } = await visita({ grew: ["evolve"] });
  try {
    await tarjeta(pagina).getByRole("heading", { name: t.titulo("Merlin") }).waitFor();
    const texto = await tarjeta(pagina).innerText();
    assert.match(texto, /Gandalf received 4 votes\./);
    assert.match(texto, /There are 3 new messages\./);
    assert.match(texto, /1 of 3 topics this week\./);
    // Dice, ahí mismo, que es privado, qué se guarda y que no es un voto.
    assert.ok(texto.includes(t.guarda));
    // Va antes de la mesa de voto.
    assert.ok(await pagina.evaluate(() => Boolean(document.querySelector(".seguir")!.compareDocumentPosition(document.querySelector(".arena")!) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.equal(await tarjeta(pagina).getByRole("link", { name: t.cambio }).getAttribute("href"), "#votar-titulo");
    assert.equal(await tarjeta(pagina).getByRole("link", { name: t.digo }).getAttribute("href"), "#comments");
    assert.ok(await pagina.evaluate(() => Boolean(document.querySelector("#votar-titulo"))));
    assert.deepEqual(tocados, []);
    await alCentro(pagina, ".seguir");
    await captura(pagina, "1-tarjeta-celular");
    await cumple(pagina, ".seguir", "la tarjeta");
    await tarjeta(pagina).getByRole("button", { name: t.sigo("Merlin") }).click();
    await tarjeta(pagina).getByRole("heading", { name: t.yaCuenta }).waitFor();
    assert.deepEqual(tocados, ["most-powerful"]);
    // Ya no hay botón que tocar; el foco queda en lo que pasó, y dice qué pieza creció.
    assert.equal(await tarjeta(pagina).getByRole("button").count(), 0);
    await pagina.waitForFunction(() => document.activeElement?.closest(".seguir") !== null);
    await tarjeta(pagina).getByText(/^Grew: /).waitFor();
    assert.match(await tarjeta(pagina).innerText(), /2 of 3 topics this week\./);
    await captura(pagina, "2-ya-cuenta-celular");
    await cumple(pagina, ".seguir", "la tarjeta después del toque");
  } finally {
    await contexto.close();
  }
});

test("la mesa de voto nunca contradice a la tarjeta", async () => {
  const mesa = EN.voto.mesa;
  // Con Xaman conectado; cuando Xaman ya olvidó la firma (24 horas) y la sesión sigue abierta, que es como llega
  // quien vuelve otra semana; y cuando el lector no contesta cómo va su voto.
  for (const [caso, dice] of [
    [{}, "Your vote is with Merlin, and you can move it now."],
    [{ recuerda: false }, "Your vote is with Merlin, and you can move it now."],
    [{ estado: "falla" }, EN.permanencia.misVotos.sinLector],
  ] as [Opciones, string][]) {
    const { contexto, pagina } = await visita(caso);
    try {
      await tarjeta(pagina).getByRole("heading", { name: t.titulo("Merlin") }).waitFor();
      const arena = pagina.locator(".arena").first();
      await arena.locator(".summary").filter({ hasText: dice }).waitFor();
      const texto = await arena.innerText();
      assert.ok(!texto.includes(mesa.sinVotar), JSON.stringify(caso));
      assert.ok(!texto.includes(mesa.sinWallet.split(".")[0]), JSON.stringify(caso));
      if (caso.recuerda === false) {
        await alCentro(pagina, ".seguir");
        await captura(pagina, "7-xaman-ya-olvido-celular");
        await cumple(pagina, ".arena", "la mesa sin Xaman conectado");
      }
    } finally {
      await contexto.close();
    }
  }
});

test("con sus tres temas ya contados no hay botón, y dice cuándo empieza otra semana", async () => {
  const { contexto, pagina } = await visita({ cuentan: 3, tema: { news: null } });
  try {
    await tarjeta(pagina).getByText("Your topics for this week already count.").waitFor();
    assert.equal(await tarjeta(pagina).getByRole("button").count(), 0);
    assert.equal(await tarjeta(pagina).getByRole("link", { name: t.cambio }).count(), 1);
    await alCentro(pagina, ".seguir");
    await captura(pagina, "3-semana-llena-celular");
    await cumple(pagina, ".seguir", "la semana llena");
  } finally {
    await contexto.close();
  }
});

test("sin sesión, sin voto en el tema o con un lector que no lo conoce, la página sigue igual", async () => {
  const casos: Opciones[] = [{ dentro: false }, { tema: { favorite: null, news: null } }, { lectorAnterior: true }];
  for (const caso of casos) {
    const { contexto, pagina } = await visita(caso);
    try {
      await pagina.locator(".arena").first().waitFor();
      assert.equal(await tarjeta(pagina).count(), 0, JSON.stringify(caso));
    } finally {
      await contexto.close();
    }
  }
});

test("en Trove, el mismo toque en cada tema y cuántos cuentan esta semana", async () => {
  for (const [ancho, donde] of [[390, "celular"], [1280, "computadora"]] as const) {
    const { contexto, pagina, tocados } = await visita({ ruta: "/trove", ancho });
    try {
      const pulpo = pagina.locator(".my-ranking").first();
      const boton = pulpo.getByRole("button", { name: t.sigo("Octopus") });
      await boton.waitFor();
      await pagina.locator(".seguir-semana").getByText("1 of 3 topics this week.").waitFor();
      await alCentro(pagina, ".seguir-semana");
      await captura(pagina, `4-trove-${donde}`);
      await cumple(pagina, "main", `Trove (${donde})`);
      await boton.click();
      await pulpo.getByText(t.listo).waitFor();
      await pagina.waitForFunction(() => document.activeElement?.classList.contains("seguir-marca"));
      await pagina.locator(".seguir-semana").getByText("2 of 3 topics this week.").waitFor();
      assert.deepEqual(tocados, ["most-amazing-animal"]);
      await pagina.locator(".my-ranking").nth(1).getByRole("button", { name: t.sigo("Saturn") }).click();
      await pagina.locator(".seguir-semana").getByText("Your topics for this week already count.").waitFor();
      await alCentro(pagina, ".seguir-semana");
      await captura(pagina, `5-trove-lleno-${donde}`);
      await cumple(pagina, "main", `Trove con la semana llena (${donde})`);
    } finally {
      await contexto.close();
    }
  }
});

test("con un lector anterior, Trove no enseña la semana ni el botón", async () => {
  const { contexto, pagina } = await visita({ ruta: "/trove", lectorAnterior: true });
  try {
    await pagina.locator(".my-ranking").first().waitFor();
    assert.equal(await pagina.locator(".seguir-semana, .seguir-marca").count(), 0);
    assert.equal(await pagina.getByRole("button", { name: t.sigo("Octopus") }).count(), 0);
  } finally {
    await contexto.close();
  }
});

test("cabe en un celular angosto en los seis idiomas", async () => {
  const idiomas: [string, Textos][] = [["en", EN], ["es", ES], ["ja", JA], ["ko", KO], ["pt", PT], ["de", DE]];
  for (const [idioma, textos] of idiomas) {
    const { contexto, pagina } = await visita({ idioma, ancho: 320 });
    try {
      const boton = tarjeta(pagina).getByRole("button", { name: textos.seguir.sigo("Merlin") });
      await boton.waitFor();
      await cumple(pagina, ".seguir", `la tarjeta en ${idioma}`);
      await alCentro(pagina, ".seguir");
      if (idioma === "es" || idioma === "de") await captura(pagina, `6-angosta-${idioma}`);
      await boton.click();
      await tarjeta(pagina).getByRole("heading", { name: textos.seguir.yaCuenta }).waitFor();
      await cumple(pagina, ".seguir", `ya cuenta en ${idioma}`);
      await pagina.goto(`${SITIO}/${idioma}/trove`, { waitUntil: "networkidle" });
      await pagina.locator(".seguir-semana").waitFor();
      await cumple(pagina, "main", `Trove en ${idioma}`);
    } finally {
      await contexto.close();
    }
  }
});
