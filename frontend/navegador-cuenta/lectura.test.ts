// La prueba de lectura en un navegador de verdad (docs/MISIONES.md): desde un voto
// de Trove, la hoja que lleva al explorador y pide su número de ledger. Como
// estado.test.ts, usa el sitio compilado con su clave de Xaman; el lector y el
// puente contestan desde aquí, y el explorador no se abre.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { muestra, type Pieza } from "../lib/misiones/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3199;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const DIA = 86_400;
const ahora = () => Math.floor(Date.now() / 1000);
const VOTO = "AB".repeat(32), EMPUJON = "CD".repeat(32), OTRO = "EF".repeat(32);
/** El ledger que selló cada pago. */
const LEDGERS: Record<string, string> = { [VOTO]: "14203517", [EMPUJON]: "14209981", [OTRO]: "14198820" };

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

type Mio = { candidate: string; tx: string[] };
const TEMAS: { galaxy: string; galaxy_name: string; topic: string; title: string; filas: [string, string][]; mio: Mio }[] = [
  { galaxy: "nature", galaxy_name: "Nature", topic: "most-amazing-animal", title: "What is the most amazing animal?",
    filas: [["octopus", "Octopus"], ["axolotl", "Axolotl"]], mio: { candidate: "octopus", tx: [VOTO, EMPUJON] } },
  { galaxy: "universe", galaxy_name: "The Universe", topic: "most-fascinating-planet", title: "Which planet is the most fascinating?",
    filas: [["jupiter", "Jupiter"], ["saturn", "Saturn"]], mio: { candidate: "saturn", tx: [OTRO] } },
];

/** `lectorAnterior`: uno que todavía no sabe de lecturas. */
async function visita({ leidos = [] as string[], idioma = "en", ancho = 390, lectorAnterior = false, crece = true } = {}) {
  const yaLeidos = new Map(leidos.map((tx) => [tx, "2026-12-20T18:00:00Z"]));
  const mandados: { tx: string; ledger: string }[] = [];
  const contexto = await navegador!.newContext({
    locale: "en-US", reducedMotion: "reduce", viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: ancho < 700, hasTouch: ancho < 700,
  });
  await contexto.addInitScript((c) => {
    localStorage.setItem("vr_medicion", "no");
    localStorage.setItem("XummPkceJwt", c);
  }, JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }));
  const miembro = {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult",
    votes_hidden: false, tastes: [], language: idioma,
  };
  const temas = () => TEMAS.map(({ filas, mio, ...t }, i) => ({
    ...t, season: 1, season_ends_at: new Date(Date.now() + 66 * DIA * 1000).toISOString(), last_vote: ahora() - 3600 * (i + 1),
    status: {
      votes: mio.tx.length, paid_votes: mio.tx.length - 1, max_paid_votes: 10, next_cost_drops: 1000, season: 1,
      free_vote: { candidate: mio.candidate, cast_at: ahora() - 2 * DIA, can_move_at: ahora() + 5 * DIA },
      by_candidate: [{
        candidate: mio.candidate, votes: mio.tx.length, free: true, last_tx: mio.tx.at(-1),
        ...(lectorAnterior ? {} : {
          unread_tx: mio.tx.filter((tx) => !yaLeidos.has(tx)).at(-1) ?? null,
          read_at: mio.tx.map((tx) => yaLeidos.get(tx)).filter(Boolean).at(-1) ?? null,
        }),
      }],
    },
    rows: filas.map(([candidate, name], n) => ({ candidate, name, votes: 9 - 4 * n, position: n + 1, fans: 1, first_vote: 1 })),
  }));
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    const dar = (json: object) => ruta.fulfill({ json });
    if (camino === "me") return dar({ member: miembro, account: { single_signature: true, pay_permit: true, owner_votes: true } });
    if (camino === "account/votes") {
      return dar({ wallet: ANA, chain: "xrpl-testnet", sanction: null, topics: temas(), voted: TEMAS.map(({ galaxy, topic }) => ({ galaxy, topic })) });
    }
    if (camino === "account/ledger-reads") {
      const pedido = ruta.request().postDataJSON() as { tx: string; ledger: string };
      mandados.push(pedido);
      if (!LEDGERS[pedido.tx]?.endsWith(pedido.ledger)) return dar({ match: false });
      const again = yaLeidos.has(pedido.tx);
      if (!again) yaLeidos.set(pedido.tx, new Date().toISOString());
      return dar({ match: true, read_at: yaLeidos.get(pedido.tx)!, again, grew: crece && !again, stage: 1, waiting: 0 });
    }
    if (camino === "account/missions") {
      const pasos = yaLeidos.size;
      const piezas: Pieza[] = muestra().map((p) => (p.piece === "read"
        ? { ...p, state: "open", stage: pasos ? 1 : 0, steps: pasos, next: pasos ? { stage: 2, at: 6, missing: 6 - pasos } : { stage: 1, at: 1, missing: 1 } }
        : { ...p, state: p.state === "soon" ? "soon" : p.after === null || p.after === "evolve" ? "open" : "locked",
            stage: ["evolve", "arrive"].includes(p.piece) ? 1 : 0, steps: ["evolve", "arrive"].includes(p.piece) ? 2 : 0 }));
      return dar({ pieces: piezas, party: null, season_ends_at: null, stamps: [], seasons: [], banned: false });
    }
    return ruta.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.route("http://localhost:8000/**", (ruta) => ruta.fulfill({ status: 404, headers: CORS, json: {} }));
  await contexto.route(/xumm\.app/, (ruta) => ruta.fulfill({ headers: CORS, json: { pong: true, sub: ANA, account: ANA } }));
  const pagina = await contexto.newPage();
  await pagina.goto(`${SITIO}/${idioma}/trove`, { waitUntil: "networkidle" });
  await pagina.locator(".my-ranking").first().waitFor();
  return { contexto, pagina, mandados };
}

const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const captura = (p: Page, n: string) => p.screenshot({ path: `${CAPTURAS}lectura-${n}.jpg`, type: "jpeg", quality: 88 });
async function cumple(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
  const sobra = await p.locator(donde).first().evaluate((d) => Math.max(d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  assert.ok(sobra <= 0, `${contexto} se sale ${sobra} px de lado`);
}
const alCentro = (p: Page, cual: string) => p.locator(cual).first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200));

test("lee su voto: va al explorador, falla sin perder nada, acierta y la llave crece", async () => {
  const { contexto, pagina, mandados } = await visita();
  try {
    const pulpo = pagina.locator(".my-ranking").first();
    const boton = pulpo.getByRole("button", { name: /^Read it on the ledger ?: Octopus$/ });
    await alCentro(pagina, ".my-candidates");
    await captura(pagina, "1-trove-celular");
    await cumple(pagina, "main", "Trove con votos por leer");
    await boton.click();
    // Primero el Empujón, que es su voto más nuevo: el enlace abre ese pago, en otra pestaña.
    const enlace = hoja(pagina).getByRole("link", { name: /^Open my vote in the explorer/ });
    assert.equal(await enlace.getAttribute("href"), `https://testnet.xrpl.org/transactions/${EMPUJON}`);
    assert.equal(await enlace.getAttribute("target"), "_blank");
    await hoja(pagina).getByText("it shows your address and every vote").waitFor();
    // La hoja no puede decir la respuesta.
    assert.doesNotMatch(await hoja(pagina).innerText(), /9981/);
    await captura(pagina, "2-hoja-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja de lectura");
    const campo = hoja(pagina).getByLabel("The last 4 digits of that number");
    const comprobar = hoja(pagina).getByRole("button", { name: "Check it" });
    // Con menos cifras ni siquiera se pregunta.
    await campo.fill("981");
    await comprobar.click();
    await hoja(pagina).getByRole("alert").getByText("Enter at least the last 4 digits.").waitFor();
    assert.equal(mandados.length, 0);
    await campo.fill("9918");
    await campo.press("Enter");
    await hoja(pagina).getByRole("alert").getByText("That's not the number of this vote.").waitFor();
    assert.equal(await campo.getAttribute("aria-invalid"), "true");
    await captura(pagina, "3-fallo-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja con un fallo");
    // El número entero, pegado con comas, también vale.
    await campo.fill("14,209,981");
    await comprobar.click();
    await hoja(pagina).getByText("The key grew.").waitFor();
    assert.deepEqual(mandados.map((m) => m.ledger), ["9918", "14209981"]);
    assert.ok(await pagina.evaluate(() => document.activeElement?.classList.contains("lectura-hecha")));
    await captura(pagina, "4-crecio-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja al acertar");
    await hoja(pagina).getByRole("button", { name: "Back to my votes" }).click();
    await hoja(pagina).waitFor({ state: "detached" });
    // Le queda el voto sin precio de ese tema: el botón sigue, ahora con ese pago.
    await boton.click();
    assert.equal(await enlace.getAttribute("href"), `https://testnet.xrpl.org/transactions/${VOTO}`);
    await campo.fill("3517");
    await comprobar.click();
    await hoja(pagina).getByRole("button", { name: "Back to my votes" }).click();
    // Ya leyó todos: queda el enlace para mirarlo y cuándo lo leyó, con el foco ahí.
    await pulpo.getByText(/^Read on /).waitFor();
    assert.equal(await boton.count(), 0);
    assert.equal(await pulpo.getByRole("link", { name: /^See your vote on the ledger/ }).count(), 1);
    await pagina.waitForFunction(() => document.activeElement?.classList.contains("voto-leido"));
    await alCentro(pagina, ".my-candidates");
    await captura(pagina, "5-leido-celular");
    await cumple(pagina, "main", "Trove con un voto leído");
  } finally {
    await contexto.close();
  }
});

test("la rama del ledger en las misiones, y de ahí a sus votos", async () => {
  for (const [ancho, donde] of [[390, "celular"], [1280, "computadora"]] as const) {
    const { contexto, pagina } = await visita({ leidos: [OTRO], ancho });
    try {
      await pagina.goto(`${SITIO}/en/trove/missions`, { waitUntil: "networkidle" });
      const rama = pagina.locator('section[data-rama="ledger"]');
      await rama.getByRole("heading", { name: "Read the ledger" }).waitFor();
      assert.equal(await rama.locator(".mision").count(), 1);
      await rama.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 220));
      await captura(pagina, `6-rama-${donde}`);
      await cumple(pagina, "main", `las misiones (${donde})`);
      assert.equal(await rama.getByRole("link", { name: "Read one of my votes" }).getAttribute("href"), "/en/trove");
    } finally {
      await contexto.close();
    }
  }
});

test("cabe en un celular angosto en los seis idiomas", async () => {
  for (const idioma of ["en", "es", "ja", "ko", "pt", "de"]) {
    const { contexto, pagina } = await visita({ idioma, ancho: 320, crece: false });
    try {
      await cumple(pagina, "main", `Trove en ${idioma}`);
      await pagina.locator(".leer-voto").nth(1).click();
      await cumple(pagina, "dialog.sheet[open]", `la hoja en ${idioma}`);
      if (idioma === "es") await captura(pagina, "7-hoja-es-angosta");
      await hoja(pagina).locator("input").fill("8820");
      await hoja(pagina).locator("button[type=submit]").click();
      await hoja(pagina).locator(".lectura-hecha").waitFor();
      await cumple(pagina, "dialog.sheet[open]", `el acierto en ${idioma}`);
      if (idioma === "es") await captura(pagina, "8-un-paso-es-angosta");
    } finally {
      await contexto.close();
    }
  }
});

test("con un lector que todavía no sabe de lecturas queda el enlace de siempre", async () => {
  const { contexto, pagina } = await visita({ lectorAnterior: true });
  try {
    assert.equal(await pagina.locator(".leer-voto, .voto-leido").count(), 0);
    assert.equal(await pagina.getByRole("link", { name: /^See your vote on the ledger/ }).count(), 2);
  } finally {
    await contexto.close();
  }
});
