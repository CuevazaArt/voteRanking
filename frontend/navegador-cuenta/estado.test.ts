// El estado del voto en la hoja, los votos en Trove con los 43 temas y la
// invitación a la Sala del jurado, con la sesión abierta y en un navegador de
// verdad (docs/PERMANENCIA.md). Como cuenta.test.ts, usa el sitio compilado con
// su clave de Xaman; el lector y el puente contestan desde aquí.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Locator, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { NODOS, TEMAS } from "../lib/pruebas/catalogos.ts";
import { QR_DEL_VOTO_EN_LETRAS, VOTO_EN_LETRAS } from "../lib/pruebas/votoEnLetras.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { CODIGOS } from "../lib/i18n/idiomas.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3193;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = "/en/topic/most-powerful";
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const DIA = 86_400;
const ahora = () => Math.floor(Date.now() / 1000);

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

// ---- Los temas del catálogo de verdad, con votos inventados ----

const nombre = (slug: string) => NODOS.get(slug)?.name ?? slug;
const CIERRE = new Date(Date.now() + 66 * DIA * 1000).toISOString();
const ABIERTOS = TEMAS.filter((r) => r.category).map((r, i) => ({
  galaxy: r.galaxy, galaxy_name: nombre(r.galaxy), topic: r.slug, title: r.title, status: "voting", season: 1,
  is_group: false, votes: Math.max(0, 14 - i), alltime_votes: Math.max(0, 14 - i),
  candidatos: r.candidates,
}));

const estado = (gratis: string | null, { otros = {} as Record<string, number>, hace = 2 * DIA, espera = 7 * DIA } = {}) => {
  const pagados = Object.values(otros).reduce((a, b) => a + b, 0);
  const por = new Map(Object.entries(otros));
  if (gratis) por.set(gratis, (por.get(gratis) ?? 0) + 1);
  return {
    votes: pagados + (gratis ? 1 : 0), paid_votes: pagados, max_paid_votes: 10, next_cost_drops: gratis ? 1000 * (pagados + 1) ** 2 : 0, season: 1,
    free_vote: gratis ? { candidate: gratis, cast_at: ahora() - hace, can_move_at: ahora() - hace + espera } : null,
    by_candidate: [...por].map(([candidate, votes]) => ({ candidate, votes, free: candidate === gratis })),
  };
};

/** Lo que manda el lector de un tema donde ya votó. */
const votado = (r: (typeof ABIERTOS)[number], i: number) => ({
  galaxy: r.galaxy, galaxy_name: r.galaxy_name, topic: r.topic, title: r.title, season: 1, season_ends_at: CIERRE,
  last_vote: ahora() - 3600 * (i + 1), status: estado(r.candidatos[1], i === 0 ? { otros: { [r.candidatos[0]]: 1 } } : {}),
  rows: r.candidatos.map((c, n) => ({ candidate: c, name: nombre(c), votes: Math.max(0, 9 - 2 * n), position: n + 1, fans: 1, first_vote: 1 })),
});

// El arte de los votos (docs/ARTE_DEL_VOTO.md): las piezas de verdad, como las manda el servidor.
const PIEZAS: Record<string, string> = JSON.parse(
  readFileSync(new URL("../../indexer/voteranking_indexer/arte_del_voto.json", import.meta.url), "utf8"),
).pieces;
const TX_CON_ARTE = "AB".repeat(32);
const TX_SIN_ARTE = "CD".repeat(32);
const arteDe = (tema: string, candidato: string) => `${PIEZAS[`${tema}/${candidato}`]}\n${"\\/".repeat(19)}\nvoteRanking.app  season 1  2026-12-25`;
// El QR hacia la web (docs/QR_DEL_VOTO.md): el mismo voto con su QR en bits, como se escribe hoy.
const CON_QR: { bits: { data: string; pieces: Record<string, string> } } = JSON.parse(
  readFileSync(new URL("../../indexer/voteranking_indexer/arte_del_voto_qr.json", import.meta.url), "utf8"),
);
const SELLO_QR = "voteRanking.app  season 1  2026-12-28";
function arteConQr(forma: "letters" | "bits", tema: string, candidato: string) {
  if (forma === "bits") {
    return { found: true, text: `${CON_QR.bits.pieces[`${tema}/${candidato}`]}\n${SELLO_QR}`, qr: { form: "bits", side: 21, data: CON_QR.bits.data } };
  }
  // El voto que quedó escrito con el QR en letras: lo que el lector contesta por él.
  return { found: true, text: VOTO_EN_LETRAS, qr: QR_DEL_VOTO_EN_LETRAS };
}

const DEFENSA = {
  candidate: "merlin", id: 14, thread_id: 7, kind: "comments", lang: "en", author: "rOtraFanXXXXXXXXXXXXXXXXXXXXXXXXXX", support: 5,
  excerpt: "Merlin taught a king and planned a whole kingdom. Faust had an army; Merlin only had advice.",
};

async function visita({ aqui = estado(null), votados = 0, tarda = 0, defensa = false, celular = true, ancho = 390, arte = false, qr, defendio = [], idioma = "en", conEmpujones = false }: {
  aqui?: ReturnType<typeof estado>; votados?: number; tarda?: number; defensa?: boolean; celular?: boolean; ancho?: number; arte?: boolean;
  qr?: "letters" | "bits";
  /** A quiénes ya defendió Ana en los comentarios. */
  defendio?: string[];
  idioma?: string;
  /** En Trove, su voto y diez Empujones van al mismo candidato. */
  conEmpujones?: boolean;
}) {
  const contexto = await navegador!.newContext({
    locale: idioma === "en" ? "en-US" : idioma, reducedMotion: "reduce",
    ...(celular ? { viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 900 } }),
  });
  await contexto.addInitScript((c) => {
    localStorage.setItem("vr_medicion", "no");
    localStorage.setItem("XummPkceJwt", c);
  }, JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }));
  const miembro = {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult",
    votes_hidden: false, tastes: [], language: idioma,
  };
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    const dar = (json: object) => ruta.fulfill({ json });
    if (camino === "me") return dar({ member: miembro, account: { single_signature: true, pay_permit: true, owner_votes: true, vote_art: arte } });
    if (camino === "account/votes/most-powerful") {
      if (tarda) await new Promise((listo) => setTimeout(listo, tarda));
      return dar(aqui);
    }
    if (camino === "account/votes") {
      const mios = ABIERTOS.slice(0, votados);
      // Cada voto con su pago: el del favorito del primer tema lleva arte; los demás viajaron sin él.
      const topics = mios.map((r, i) => ({ ...votado(r, i), ...(conEmpujones ? { status: estado(r.candidatos[1], { otros: { [r.candidatos[1]]: 10 } }) } : {}) })).map((t, i) => ({
        ...t, status: { ...t.status, by_candidate: t.status.by_candidate.map((v) => ({ ...v, last_tx: i === 0 && v.free ? TX_CON_ARTE : TX_SIN_ARTE })) },
      }));
      return dar({ wallet: ANA, chain: "xrpl-testnet", sanction: null, topics, voted: mios.map(({ galaxy, topic }) => ({ galaxy, topic })) });
    }
    if (/^topics\/.+\/defenses$/.test(camino)) return dar({ defenses: defensa ? [{ ...DEFENSA, candidate: ABIERTOS[0].candidatos[1], excerpt: "It was found in the Sun before anyone found it on Earth. No other element made that trip." }] : [] });
    if (/^topics\/.+\/comments$/.test(camino)) {
      return dar({
        defended: defendio, topic: { galaxy: "wizards", slug: camino.split("/")[1], title: "" }, thread_id: 7, hidden: false, locked: false, open: true, count: 0, more: false,
        max_length: 500, replies: true, comments: [], candidates: ["merlin", "faust", "circe", "nimue", "prospero"].map((candidate) => ({ candidate })),
      });
    }
    return ruta.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.route("http://localhost:8000/**", (ruta) => {
    const camino = new URL(ruta.request().url()).pathname;
    if (camino === "/topics") return ruta.fulfill({ headers: CORS, json: ABIERTOS.map(({ candidatos: _, ...r }) => r) });
    if (/^\/votes\/[^/]+\/[0-9A-F]{64}\/art$/.test(camino)) {
      const con = camino.includes(TX_CON_ARTE);
      if (con && qr) return ruta.fulfill({ headers: CORS, json: arteConQr(qr, ABIERTOS[0].topic, ABIERTOS[0].candidatos[1]) });
      return ruta.fulfill({ headers: CORS, json: con ? { found: true, text: arteDe(ABIERTOS[0].topic, ABIERTOS[0].candidatos[1]) } : { found: false } });
    }
    return ruta.fulfill({ status: 404, headers: CORS, json: {} });
  });
  await contexto.route(/xumm\.app/, (ruta) => ruta.fulfill({ headers: CORS, json: { pong: true, sub: ANA, account: ANA } }));
  const pagina = await contexto.newPage();
  return { contexto, pagina };
}

const hoja = (p: Page) => p.locator("dialog.sheet[open]");
async function abrirHoja(p: Page, candidato: string) {
  await p.goto(`${SITIO}${RANKING}`, { waitUntil: "networkidle" });
  await p.locator(".arena").getByRole("button", { name: `Vote for ${candidato}` }).click();
}
const captura = (p: Page, n: string) => p.screenshot({ path: `${CAPTURAS}estado-${n}.jpg`, type: "jpeg", quality: 85 });
/** ¿`uno` está más arriba que `otro`? Se miden a la vez: la hoja sube al abrirse, y medidos
 * uno tras otro el segundo puede salir más arriba solo porque la hoja se movió entre los dos. */
async function vaAntes(uno: Locator, otro: Locator): Promise<boolean> {
  const [a, b] = [await uno.first().elementHandle(), await otro.first().elementHandle()];
  return a!.evaluate((x, y) => (x as Element).getBoundingClientRect().top < (y as Element).getBoundingClientRect().top, b!);
}
const dice = (p: Page, texto: string | RegExp) => hoja(p).getByText(texto);

async function cumple(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
  const sobra = await p.locator(donde).evaluate((d) => Math.max(d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  assert.ok(sobra <= 0, `${contexto} se sale ${sobra} px de lado`);
}

test("sin haber votado, la hoja lo dice y ofrece el voto, no un Boost", async () => {
  const { contexto, pagina } = await visita({});
  try {
    await abrirHoja(pagina, "Merlin");
    await hoja(pagina).getByText("You haven't used your vote here yet.").waitFor();
    await hoja(pagina).getByRole("button", { name: "Give my vote to Merlin" }).waitFor();
    assert.equal(await hoja(pagina).getByRole("button", { name: /Boost/ }).count(), 0);
    await captura(pagina, "1-hoja-sin-voto-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja sin voto");
  } finally {
    await contexto.close();
  }
});

for (const celular of [true, false]) {
  const donde = celular ? "celular" : "computadora";
  test(`con el voto en otro candidato, primero se dice con quién está y luego se ofrece el Boost (${donde})`, async () => {
    const { contexto, pagina } = await visita({ celular, aqui: estado("faust", { otros: { faust: 1 } }) });
    try {
      await abrirHoja(pagina, "Merlin");
      const boost = hoja(pagina).getByRole("button", { name: "Add a Boost for 0.004 XRP" });
      await boost.waitFor();
      const texto = await hoja(pagina).locator(".mi-voto").innerText();
      assert.match(texto, /You've already used your vote here: it's with Faust\. You can move it in 5 days, at no price\. You've also added 1 Boost out of 10\./);
      assert.ok(await vaAntes(dice(pagina, /You've already used your vote here/), dice(pagina, "A Boost is paid support. It shows in a table of its own and doesn't change the ranking")));
      assert.ok(await vaAntes(dice(pagina, "A Boost is paid support."), boost));
      assert.match((await boost.getAttribute("class"))!, /secondary/);
      assert.equal(await hoja(pagina).getByRole("button", { name: "Move my vote here" }).count(), 0);
      await captura(pagina, `2-hoja-voto-usado-${donde}`);
      await cumple(pagina, "dialog.sheet[open]", `la hoja con el voto usado (${donde})`);
    } finally {
      await contexto.close();
    }
  });
}

test("si ya se puede mover, moverlo es lo primero y el Boost queda después", async () => {
  const { contexto, pagina } = await visita({ aqui: estado("faust", { hace: 8 * DIA }) });
  try {
    await abrirHoja(pagina, "Merlin");
    const mover = hoja(pagina).getByRole("button", { name: "Move my vote here" });
    await mover.waitFor();
    assert.ok(await vaAntes(mover, hoja(pagina).getByRole("button", { name: /Boost/ })));
    await hoja(pagina).getByText("You can move it now, at no price.").waitFor();
    await captura(pagina, "3-hoja-se-puede-mover-celular");
  } finally {
    await contexto.close();
  }
});

test("mientras no se sabe cómo va su voto, la hoja no ofrece nada que firmar", async () => {
  const { contexto, pagina } = await visita({ aqui: estado("faust"), tarda: 3000 });
  try {
    await pagina.goto(`${SITIO}${RANKING}`, { waitUntil: "domcontentloaded" });
    await pagina.locator(".account-chip").waitFor({ state: "attached" });
    await pagina.locator(".arena").getByRole("button", { name: "Vote for Merlin" }).click();
    await hoja(pagina).getByText("Checking your vote in this topic").waitFor();
    assert.equal(await hoja(pagina).locator("ul.choices button").count(), 0);
    await hoja(pagina).getByRole("button", { name: /^Add a Boost/ }).waitFor();
    assert.equal(await hoja(pagina).getByRole("button", { name: /^Give my vote/ }).count(), 0);
  } finally {
    await contexto.close();
  }
});

test("desde la hoja de su favorito se llega a defenderlo, con él ya elegido", async () => {
  const { contexto, pagina } = await visita({ aqui: estado("merlin") });
  try {
    await abrirHoja(pagina, "Merlin");
    await hoja(pagina).getByRole("link", { name: "Make the case for Merlin in the Jury Room" }).click();
    await pagina.waitForURL(/\?defend=merlin#comments$/);
    await hoja(pagina).waitFor({ state: "detached" });
    const elegido = pagina.locator(".comment-form .pick-favorite select");
    await pagina.waitForFunction(() => document.querySelector<HTMLSelectElement>(".comment-form .pick-favorite select")?.value === "merlin");
    // Lo que la persona elija aquí manda sobre el enlace.
    await elegido.selectOption("");
    assert.equal(await elegido.inputValue(), "");
    // Y quien llega de otra página también cae en los comentarios, aunque se pinten después.
    await pagina.goto("about:blank");
    await pagina.goto(`${SITIO}${RANKING}?defend=merlin#comments`, { waitUntil: "networkidle" });
    await pagina.waitForTimeout(500);
    const y = await pagina.locator("#comments").evaluate((e) => e.getBoundingClientRect().top);
    assert.ok(y >= 60 && y < 200, `el título de los comentarios quedó en ${y} px`); // bajo la cabecera fija
    await captura(pagina, "6-defender-celular");
  } finally {
    await contexto.close();
  }
});

for (const celular of [true, false]) {
  const donde = celular ? "celular" : "computadora";
  test(`Trove: lo votado, lo que falta y la invitación (${donde})`, async () => {
    const { contexto, pagina } = await visita({ votados: 4, defensa: celular, celular });
    try {
      await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
      await pagina.getByText(`You've voted in 4 of ${ABIERTOS.length} open topics.`).waitFor();
      assert.equal(await pagina.locator(".my-ranking").count(), 4);
      const invita = pagina.locator(".al-jurado");
      const favorito = nombre(ABIERTOS[0].candidatos[1]);
      await invita.getByRole("heading", { name: `Why ${favorito}?` }).waitFor();
      if (celular) await invita.getByText("React to it, or write a better one").waitFor();
      else await invita.getByText("it shows up right next to").waitFor();
      assert.match((await invita.getByRole("link", { name: `Make the case for ${favorito}` }).getAttribute("href"))!, /\?defend=.+#comments$/);
      await pagina.locator(".my-progress").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 110));
      await captura(pagina, `4-mis-votos-votados-${donde}`);
      await invita.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 110));
      await captura(pagina, `5-invitacion-${donde}`);
      await cumple(pagina, "main", `los votos (${donde})`);
      await pagina.getByRole("button", { name: /^Still to vote/ }).click();
      assert.equal(await pagina.locator(".my-ranking").count(), 0);
      assert.equal(await pagina.locator(".por-votar .next-card").count(), 12);
      await pagina.locator(".my-progress").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 110));
      await captura(pagina, `4-mis-votos-por-votar-${donde}`);
      await pagina.getByRole("button", { name: `See all ${ABIERTOS.length - 4}` }).click();
      assert.equal(await pagina.locator(".por-votar .next-card").count(), ABIERTOS.length - 4);
      const primero = pagina.locator(".por-votar .next-card").first();
      assert.equal(await primero.getAttribute("href"), `/en/topic/${ABIERTOS[4].topic}`);
      await cumple(pagina, "main", `lo que falta (${donde})`);
    } finally {
      await contexto.close();
    }
  });
}

test("a quien ya dijo por qué, ni Trove ni la hoja se lo vuelven a pedir", async () => {
  const favorito = ABIERTOS[0].candidatos[1];
  const { contexto, pagina } = await visita({ aqui: estado("merlin"), votados: 4, defendio: [favorito, "merlin"] });
  try {
    const leidos = pagina.waitForResponse((r) => r.url().includes(`/topics/${ABIERTOS[0].topic}/comments`));
    await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
    await leidos;
    assert.equal(await pagina.locator(".my-ranking").count(), 4);
    assert.equal(await pagina.locator(".al-jurado").count(), 0);
    await pagina.locator(".my-progress").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 110));
    await captura(pagina, "5-sin-invitacion-celular");
    await abrirHoja(pagina, "Merlin");
    await hoja(pagina).getByText("You've already used your vote here").waitFor();
    assert.equal(await hoja(pagina).getByRole("link", { name: /Make the case/ }).count(), 0);
  } finally {
    await contexto.close();
  }
});

/** Las etiquetas "Tu voto" y "N Empujones tuyos": si alguna va en más de un renglón o sus letras se salen de su fondo. */
const etiquetasRotas = (p: Page, donde: string) => p.locator(`${donde} .arena-mine`).evaluateAll((todas) => todas.flatMap((e) => {
  const letras = document.createRange();
  letras.selectNodeContents(e);
  const renglones = new Set([...letras.getClientRects()].map((r) => Math.round(r.top))).size;
  const [l, c] = [letras.getBoundingClientRect(), e.getBoundingClientRect()];
  return renglones > 1 || l.left < c.left || l.right > c.right ? [`${e.textContent} (${renglones} renglones)`] : [];
}));

test("en un celular, su voto y sus Empujones se leen enteros en la fila de su candidato, en los seis idiomas", async () => {
  for (const idioma of CODIGOS) {
    const t = DICCIONARIOS[idioma].voto.mesa;
    for (const ancho of [390, 360, 320]) {
      const caso = `${idioma}, ${ancho} px`;
      const { contexto, pagina } = await visita({ aqui: estado("faust", { otros: { faust: 10, merlin: 3 } }), idioma, ancho });
      try {
        await pagina.goto(`${SITIO}/${idioma}/topic/most-powerful`, { waitUntil: "networkidle" });
        const suya = pagina.locator(".arena-list > li[data-mine]").first();
        await suya.locator(".arena-mine").first().waitFor();
        assert.deepEqual(await etiquetasRotas(pagina, ".arena-list"), [], caso);
        assert.deepEqual(await suya.locator(".arena-mine").allInnerTexts(), [t.tuVotoGratis, t.empujonesTuyos(10)], caso);
        assert.ok(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${caso}: se sale de lado`);
        if (ancho !== 390) await suya.screenshot({ path: `${CAPTURAS}estado-9-fila-${idioma}-${ancho}.png` });
      } finally {
        await contexto.close();
      }
    }
  }
});

test("en Trove, esas etiquetas tampoco se parten en un celular angosto, en los seis idiomas", async () => {
  for (const idioma of CODIGOS) {
    const { contexto, pagina } = await visita({ votados: 2, idioma, ancho: 320, conEmpujones: true });
    try {
      await pagina.goto(`${SITIO}/${idioma}/trove`, { waitUntil: "networkidle" });
      await pagina.locator(".my-candidates .arena-mine").first().waitFor({ state: "attached" });
      for (const d of await pagina.locator("details:has(.my-candidates)").all()) await d.evaluate((x) => { (x as HTMLDetailsElement).open = true; });
      assert.deepEqual(await etiquetasRotas(pagina, ".my-candidates"), [], idioma);
    } finally {
      await contexto.close();
    }
  }
});

test("con más de 30 temas votados la lista no se corta y se sigue sabiendo cuántos faltan", async () => {
  const { contexto, pagina } = await visita({ votados: 40, ancho: 320 });
  try {
    await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
    await pagina.getByText(`You've voted in 40 of ${ABIERTOS.length} open topics.`).waitFor();
    assert.equal(await pagina.locator(".my-ranking").count(), 40);
    await cumple(pagina, "main", "los votos a 320 px");
    await pagina.getByRole("button", { name: /^Still to vote/ }).click();
    assert.equal(await pagina.locator(".por-votar .next-card").count(), ABIERTOS.length - 40);
  } finally {
    await contexto.close();
  }
});

test("Trove enseña el arte escrito en cada voto, a quien lo lleva", async () => {
  const { contexto, pagina } = await visita({ votados: 2, arte: true, ancho: 360 });
  try {
    await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
    const favorito = nombre(ABIERTOS[0].candidatos[1]);
    const tarjeta = pagina.locator(".my-ranking").first();
    await tarjeta.getByRole("button", { name: `See the art in this vote: ${favorito}` }).click();
    const dibujo = tarjeta.getByRole("img", { name: `The art written into your vote for ${favorito}` });
    await dibujo.waitFor();
    const texto = (await dibujo.textContent())!;
    assert.match(texto, /I voted for /);
    assert.match(texto, /voteRanking\.app {2}season 1 {2}2026-12-25/);
    // Las 38 letras de ancho caben en un celular angosto sin moverse de lado.
    const mide = await dibujo.evaluate((e) => ({ texto: e.scrollWidth, hueco: e.clientWidth, letra: parseFloat(getComputedStyle(e).fontSize) }));
    assert.ok(mide.texto <= mide.hueco && mide.letra >= 8, `el dibujo no cabe o queda muy chico: ${JSON.stringify(mide)}`);
    await dibujo.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 150));
    await captura(pagina, "7-arte-del-voto-celular");
    await cumple(pagina, "main", "el arte del voto");
    // Un voto que viajó sin arte lo dice, y el dibujo se puede guardar.
    const otra = pagina.locator(".my-ranking").nth(1);
    await otra.getByRole("button", { name: /^See the art in this vote/ }).first().click();
    await otra.getByText("This vote went out without art.").waitFor();
    await tarjeta.getByRole("button", { name: `Hide the art: ${favorito}` }).click();
    assert.equal(await tarjeta.getByRole("img", { name: /^The art written/ }).count(), 0);
  } finally {
    await contexto.close();
  }
});

// La prueba del QR (docs/QR_DEL_VOTO.md): Trove pinta el QR con cuadritos de verdad, oscuros sobre cempasúchil.
const COLORES_DEL_QR = { fondo: "rgb(255, 181, 46)", tinta: "rgb(26, 20, 48)" };
async function abreElArte(pagina: Page) {
  await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
  const favorito = nombre(ABIERTOS[0].candidatos[1]);
  const tarjeta = pagina.locator(".my-ranking").first();
  await tarjeta.getByRole("button", { name: `See the art in this vote: ${favorito}` }).click();
  const dibujo = tarjeta.getByRole("img", { name: `The art written into your vote for ${favorito}` });
  await dibujo.waitFor();
  return { tarjeta, dibujo };
}
const coloresDe = (qr: ReturnType<Page["locator"]>) => qr.evaluate((e) => ({
  fondo: getComputedStyle(e.querySelector(".arte-qr-fondo")!).fill, tinta: getComputedStyle(e.querySelector(".arte-qr-tinta")!).fill,
}));

test("Trove sigue pintando el voto que quedó con el QR en letras: en su lugar del dibujo, sobre fondo cempasúchil", async () => {
  const { contexto, pagina } = await visita({ votados: 2, arte: true, qr: "letters", ancho: 360 });
  try {
    const { tarjeta, dibujo } = await abreElArte(pagina);
    const texto = (await dibujo.textContent())!;
    assert.match(texto, /I voted for /);
    assert.match(texto, /voteRanking\.app {2}season 1 {2}2026-12-28/);
    // Los medios bloques no se pintan como letras: en su lugar va el QR, con sus cuadritos.
    assert.doesNotMatch(texto, /[\u2580\u2584\u2588]/);
    const qr = dibujo.locator("svg.arte-qr");
    assert.equal(await qr.count(), 1);
    assert.deepEqual(await coloresDe(qr), COLORES_DEL_QR);
    // Ocupa el lugar de sus letras: a la derecha del retrato, dentro del dibujo, con cuadritos casi cuadrados.
    const [caja, marco, lado] = await Promise.all([qr.boundingBox(), dibujo.boundingBox(), dibujo.locator(".arte-qr-lado").boundingBox()]);
    assert.ok(caja && marco && lado);
    assert.ok(caja.x >= lado.x + lado.width - 1 && caja.x + caja.width <= marco.x + marco.width + 1, JSON.stringify({ caja, marco, lado }));
    assert.ok(Math.abs(caja.height - lado.height) <= 2, `el QR no mide lo que sus renglones: ${caja.height} y ${lado.height}`);
    const forma = (caja.width / 24) / (caja.height / 26);
    assert.ok(forma > 0.8 && forma < 1.3, `los cuadritos del QR salen deformes: ${forma}`);
    assert.ok(caja.width / 24 >= 3, `los cuadritos del QR quedan muy chicos: ${caja.width / 24} px`);
    // Las 39 letras de ancho caben en un celular angosto sin moverse de lado.
    const mide = await dibujo.evaluate((e) => ({ texto: e.scrollWidth, hueco: e.clientWidth, letra: parseFloat(getComputedStyle(e).fontSize) }));
    assert.ok(mide.texto <= mide.hueco && mide.letra >= 8, `el dibujo no cabe o queda muy chico: ${JSON.stringify(mide)}`);
    await tarjeta.getByText("The QR code is part of the drawing").waitFor();
    await dibujo.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 150));
    await captura(pagina, "8-qr-en-letras-celular");
    await cumple(pagina, "main", "el QR del voto en letras");
  } finally {
    await contexto.close();
  }
});

test("Trove pinta el QR del voto debajo del dibujo: chico, sobre fondo cempasúchil, con a dónde lleva al lado", async () => {
  const { contexto, pagina } = await visita({ votados: 2, arte: true, qr: "bits", ancho: 360 });
  try {
    const { tarjeta, dibujo } = await abreElArte(pagina);
    assert.equal(await dibujo.locator("svg").count(), 0); // el dibujo es el arte de siempre, de puro texto
    const qr = tarjeta.getByRole("img", { name: "QR code that leads to voteRanking.app" });
    await qr.waitFor();
    assert.deepEqual(await coloresDe(qr), COLORES_DEL_QR);
    const dice = tarjeta.locator(".arte-qr-dice");
    assert.equal((await dice.innerText()).replace(/\s+/g, " ").trim(), "Scan to open voteRanking.app Painted from the QR note written with this vote.");
    const [caja, marco, letrero] = await Promise.all([qr.boundingBox(), dibujo.boundingBox(), dice.boundingBox()]);
    assert.ok(caja && marco && letrero);
    // Cuadrado, debajo del dibujo y de un tamaño que una cámara lea: cuadritos de 5 px o más.
    assert.ok(Math.abs(caja.width - caja.height) <= 1 && caja.width / 25 >= 5, JSON.stringify(caja));
    assert.ok(caja.y >= marco.y + marco.height, "el QR va debajo del dibujo");
    // El dibujo es lo grande y el QR lo chico; el letrero va a su derecha, sin salirse de la tarjeta.
    assert.ok(caja.width < marco.width * 0.7, `el QR no queda chico junto al dibujo: ${caja.width} y ${marco.width}`);
    assert.ok(letrero.x >= caja.x + caja.width && letrero.y < caja.y + caja.height, `el letrero no quedó junto al QR: ${JSON.stringify({ caja, letrero })}`);
    assert.ok(letrero.x + letrero.width <= marco.x + Math.max(marco.width, caja.width + 16 + letrero.width) + 1);
    assert.equal(await pagina.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, "la página no se mueve de lado");
    await dibujo.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 150));
    await captura(pagina, "9-qr-en-bits-celular");
    // Entero, con el QR y su letrero: la captura de arriba corta el dibujo donde acaba la pantalla.
    await qr.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().bottom + scrollY - innerHeight + 90));
    await captura(pagina, "10-qr-en-bits-con-su-letrero");
    await cumple(pagina, "main", "el QR del voto en bits");
    // Al ocultar el arte se va también su QR.
    await tarjeta.getByRole("button", { name: /^Hide the art/ }).click();
    assert.equal(await tarjeta.getByRole("img", { name: /QR code/ }).count(), 0);
  } finally {
    await contexto.close();
  }
});

test("si los votos de la cuenta no llevan arte, Trove no lo ofrece", async () => {
  const { contexto, pagina } = await visita({ votados: 2 });
  try {
    await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
    await pagina.locator(".my-ranking").first().waitFor();
    assert.equal(await pagina.getByRole("button", { name: /See the art/ }).count(), 0);
  } finally {
    await contexto.close();
  }
});
