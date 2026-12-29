// Los votos de práctica por wallet en un navegador de verdad (docs/PRACTICA.md): practicar en la
// hoja del voto, verlo en la mesa y en Trove, y quitarlo. Usa el sitio compilado con su clave de
// Xaman; el lector y el puente contestan desde aquí.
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
import { decirQueNo, decirQueSi } from "../navegador/confirmar.ts";
import type { VotoDePractica } from "../lib/practica.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3209;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const DIA = 86_400;
const ahora = () => Math.floor(Date.now() / 1000);
const t = EN.practica;
// El tema de ejemplo del sitio sin lector (lib/demo.ts).
const TEMA = "/topic/most-powerful";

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
const NOMBRES: Record<string, string> = { merlin: "Merlin", faust: "Faust", circe: "Circe", nimue: "Nimue", prospero: "Prospero" };
const practica = (candidate: string): VotoDePractica => ({
  galaxy: "wizards", galaxy_name: "Wizards", topic: "most-powerful", title: "Which wizard is the most powerful?", season: 1,
  season_ends_at: "2027-03-01T00:00:00Z", candidate, name: NOMBRES[candidate],
});

type Opciones = {
  ruta?: string; idioma?: string; ancho?: number; dentro?: boolean; encendida?: boolean; falla?: boolean;
  /** Lo que ya guardó, por ejemplo desde otro aparato. */
  guardado?: string;
  /** Su voto de verdad en este tema. */
  voto?: string;
};
async function visita({ ruta = TEMA, idioma = "en", ancho = 390, dentro = true, encendida = true, falla = false, guardado, voto }: Opciones = {}) {
  let votos = guardado ? [practica(guardado)] : [];
  const pedidos: string[] = [];
  const contexto = await navegador!.newContext({
    locale: "en-US", reducedMotion: "reduce", viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: ancho < 700, hasTouch: ancho < 700,
  });
  await contexto.addInitScript((c) => {
    localStorage.setItem("vr_medicion", "no");
    if (c) localStorage.setItem("XummPkceJwt", c);
  }, dentro ? JSON.stringify({ jwt: jwt(ANA), me: { sub: ANA } }) : "");
  const miembro = {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult",
    votes_hidden: false, tastes: [], language: idioma,
  };
  await contexto.route("**/api/forum/**", async (pedido) => {
    const camino = new URL(pedido.request().url()).pathname.replace("/api/forum/", "");
    const metodo = pedido.request().method();
    const dar = (json: object, status = 200) => pedido.fulfill({ status, json });
    if (camino === "me") {
      return dar({ member: dentro ? miembro : null, practice_votes: encendida, account: { single_signature: true, pay_permit: true, owner_votes: true } });
    }
    if (camino.startsWith("account/practice") || camino.startsWith("wallet-requests")) pedidos.push(`${metodo} ${camino}`);
    if (camino.startsWith("account/practice")) {
      if (falla && metodo !== "GET") return dar({ error: "slow_down", detail: "" }, 429);
      if (metodo === "POST") votos = [practica((pedido.request().postDataJSON() as { candidate: string }).candidate)];
      if (metodo === "DELETE") votos = [];
      return dar({ votes: votos });
    }
    if (camino.startsWith("account/votes/")) {
      return dar({
        votes: voto ? 1 : 0, paid_votes: 0, max_paid_votes: 10, next_cost_drops: 1000, season: 1,
        free_vote: voto ? { candidate: voto, cast_at: ahora() - DIA, can_move_at: ahora() + 6 * DIA } : null,
        by_candidate: voto ? [{ candidate: voto, votes: 1, free: true, last_tx: "9".repeat(64) }] : [],
      });
    }
    if (camino === "account/votes") return dar({ wallet: ANA, chain: "xrpl-testnet", sanction: null, voted: [], topics: [] });
    return dar({ error: "not_found", detail: "" }, 404);
  });
  await contexto.route("http://localhost:8000/**", (pedido) => pedido.fulfill({ status: 404, headers: CORS, json: {} }));
  await contexto.route(/xumm\.app/, (pedido) => pedido.fulfill({ headers: CORS, json: { pong: true, sub: ANA, account: ANA } }));
  const pagina = await contexto.newPage();
  await pagina.goto(`${SITIO}/${idioma}${ruta}`, { waitUntil: "networkidle" });
  return { contexto, pagina, pedidos };
}

const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const votar = (p: Page, quien: string, textos: Textos = EN) => p.locator(".arena").first().getByRole("button", { name: textos.voto.mesa.votarPor(quien), exact: true }).click();
const captura = (p: Page, n: string) => p.screenshot({ path: `${CAPTURAS}practica-${n}.jpg`, type: "jpeg", quality: 88 });
const lugares = (p: Page) => p.locator(".arena-list li").evaluateAll((l) => l.map((e) => `${e.querySelector(".arena-place")?.textContent} ${e.querySelector(".arena-votes")?.textContent}`));

/** Accesible, nada se sale a lo ancho y lo que se toca mide lo suficiente. */
async function cumple(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
  const mal = await p.locator(donde).first().evaluate((d) => ({
    sobra: Math.max(0, d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - innerWidth),
    chicos: [...d.querySelectorAll(".practica-oferta button, .practica-guardada button, .practica-botones > *")]
      .filter((e) => { const { height } = e.getBoundingClientRect(); return height > 0 && height < 43.5; }).map((e) => e.textContent),
  }));
  assert.deepEqual(mal, { sobra: 0, chicos: [] }, contexto);
}

test("practica en la hoja del voto, sin firmar ni pagar, y se ve en la mesa sin mover la tabla", async () => {
  const { contexto, pagina, pedidos } = await visita();
  try {
    const antes = await lugares(pagina);
    await votar(pagina, "Merlin");
    const boton = hoja(pagina).getByRole("button", { name: t.boton("Merlin") });
    await boton.waitFor();
    // El voto de verdad va primero, y practicar se explica junto a su botón.
    const deVerdad = hoja(pagina).getByRole("button", { name: EN.voto.hoja.opciones.gratis("Merlin") });
    assert.ok((await deVerdad.boundingBox())!.y < (await boton.boundingBox())!.y);
    assert.ok((await hoja(pagina).innerText()).includes(t.nota));
    await boton.scrollIntoViewIfNeeded();
    await captura(pagina, "1-hoja-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja con la práctica");
    await boton.click();
    await hoja(pagina).getByRole("heading", { name: t.titulo }).waitFor();
    // El foco va al título, como en los demás pasos.
    assert.equal(await pagina.evaluate(() => document.activeElement?.id), "voto-titulo");
    const dice = await hoja(pagina).innerText();
    assert.ok(dice.includes(t.quedo("Merlin")) && dice.includes(t.deVerdad));
    assert.ok(!dice.includes(EN.voto.hoja.titulo.confirmado));
    await captura(pagina, "2-guardada-celular");
    await cumple(pagina, "dialog.sheet[open]", "la práctica guardada");
    await hoja(pagina).getByRole("button", { name: EN.voto.hoja.cerrar }).click();
    await pagina.locator(".arena .practice-note").getByText("Your practice vote here is with Merlin.").waitFor();
    assert.equal(await pagina.locator(".arena-list li", { has: pagina.locator(".practica-marca") }).count(), 1);
    await pagina.locator(".arena .practice-note").scrollIntoViewIfNeeded();
    await captura(pagina, "3-mesa-celular");
    await cumple(pagina, ".arena", "la mesa con la práctica");
    // Ni un lugar ni un voto cambió, y no se le pidió ninguna firma.
    assert.deepEqual(await lugares(pagina), antes);
    assert.deepEqual(pedidos.filter((x) => !x.startsWith("GET")), ["POST account/practice"]);
  } finally {
    await contexto.close();
  }
});

test("lo que practicó en otro aparato llega aquí: se cambia sin espera y se quita", async () => {
  const { contexto, pagina, pedidos } = await visita({ guardado: "circe", voto: "merlin" });
  try {
    const nota = pagina.locator(".arena .practice-note");
    await nota.getByText("Your practice vote here is with Circe.").waitFor();
    // Su voto de verdad sigue dicho aparte, con el suyo.
    await pagina.locator(".arena .summary").filter({ hasText: "Your vote is with Merlin" }).first().waitFor();
    await votar(pagina, "Faust");
    await hoja(pagina).getByRole("button", { name: t.boton("Faust") }).click();
    await hoja(pagina).getByText(t.quedo("Faust")).waitFor();
    // "Votar de verdad" regresa a las opciones de la misma hoja.
    await hoja(pagina).getByRole("button", { name: t.votar }).click();
    await hoja(pagina).getByRole("heading", { name: EN.voto.hoja.titulo.votarPor("Faust") }).waitFor();
    // Con la práctica ya en este candidato, se ofrece quitarla en vez de repetirla.
    assert.equal(await hoja(pagina).getByRole("button", { name: t.boton("Faust") }).count(), 0);
    await hoja(pagina).getByRole("button", { name: t.quitar }).click();
    await decirQueSi(pagina, t.quitar); // como todo lo que borra, pregunta antes
    await hoja(pagina).getByRole("button", { name: t.boton("Faust") }).waitFor();
    await hoja(pagina).getByRole("button", { name: EN.voto.hoja.cerrar }).first().click();
    await nota.waitFor({ state: "detached" });
    assert.deepEqual(pedidos.filter((x) => !x.startsWith("GET")), ["POST account/practice", "DELETE account/practice/most-powerful"]);
  } finally {
    await contexto.close();
  }
});

test("si no se pudo guardar, se dice y la hoja sigue donde iba", async () => {
  const { contexto, pagina } = await visita({ falla: true });
  try {
    await votar(pagina, "Merlin");
    await hoja(pagina).getByRole("button", { name: t.boton("Merlin") }).click();
    await hoja(pagina).locator(".practica-oferta [role=alert]").waitFor();
    assert.equal(await hoja(pagina).getByRole("heading", { name: t.titulo }).count(), 0);
    assert.equal(await hoja(pagina).getByRole("button", { name: t.boton("Merlin") }).isEnabled(), true);
  } finally {
    await contexto.close();
  }
});

test("apagada o sin cuenta abierta, la página no la enseña ni pide nada", async () => {
  for (const caso of [{ encendida: false }, { dentro: false }] as Opciones[]) {
    const { contexto, pagina, pedidos } = await visita({ ...caso, guardado: "circe" });
    try {
      await votar(pagina, "Merlin");
      await hoja(pagina).waitFor();
      await pagina.waitForTimeout(500);
      assert.equal(await pagina.locator(".practica-oferta, .practica-marca, .practice-note").count(), 0, JSON.stringify(caso));
      // Sin cuenta solo se le anuncia, y conecta desde ahí mismo.
      assert.equal(await hoja(pagina).locator(".practica-antes button").count(), caso.encendida === false ? 0 : 1, JSON.stringify(caso));
      assert.deepEqual(pedidos, [], JSON.stringify(caso));
    } finally {
      await contexto.close();
    }
  }
});

test("en Trove van aparte de los votos, y al quitar la última se va su parte", async () => {
  for (const [ancho, donde] of [[390, "celular"], [1280, "computadora"]] as const) {
    const { contexto, pagina } = await visita({ ruta: "/trove", ancho, guardado: "circe" });
    try {
      const parte = pagina.locator(".practicas");
      await parte.getByRole("heading", { name: t.trove.titulo }).waitFor();
      assert.ok((await parte.innerText()).includes(t.trove.que));
      assert.equal(await pagina.locator(".my-ranking").count(), 0); // no se cuenta entre sus votos
      assert.equal(await parte.getByRole("link", { name: t.votar }).getAttribute("href"), "/en/topic/most-powerful?vote=circe");
      await parte.scrollIntoViewIfNeeded();
      await captura(pagina, `4-trove-${donde}`);
      await cumple(pagina, "main", `Trove (${donde})`);
      await parte.getByRole("button", { name: t.trove.quitarEn("Which wizard is the most powerful?") }).click();
      await decirQueNo(pagina, t.quitar);
      assert.equal(await parte.count(), 1, "decir que no lo deja como estaba");
      await parte.getByRole("button", { name: t.trove.quitarEn("Which wizard is the most powerful?") }).click();
      await decirQueSi(pagina, t.quitar);
      await parte.waitFor({ state: "detached" });
    } finally {
      await contexto.close();
    }
  }
});

test("cabe en un celular angosto en los seis idiomas", async () => {
  const idiomas: [string, Textos][] = [["en", EN], ["es", ES], ["ja", JA], ["ko", KO], ["pt", PT], ["de", DE]];
  for (const [idioma, textos] of idiomas) {
    const { contexto, pagina } = await visita({ idioma, ancho: 320, guardado: "circe" });
    try {
      await pagina.locator(".arena .practice-note").waitFor();
      await cumple(pagina, ".arena", `la mesa en ${idioma}`);
      await votar(pagina, "Merlin", textos);
      const boton = hoja(pagina).getByRole("button", { name: textos.practica.boton("Merlin") });
      await boton.waitFor();
      await cumple(pagina, "dialog.sheet[open]", `la hoja en ${idioma}`);
      await boton.scrollIntoViewIfNeeded();
      if (idioma === "es") await captura(pagina, "5-hoja-angosta-es");
      await boton.click();
      await hoja(pagina).getByRole("heading", { name: textos.practica.titulo }).waitFor();
      if (idioma === "es") await captura(pagina, "6-guardada-angosta-es");
      await cumple(pagina, "dialog.sheet[open]", `la práctica guardada en ${idioma}`);
      await pagina.goto(`${SITIO}/${idioma}/trove`, { waitUntil: "networkidle" });
      await pagina.locator(".practicas").waitFor();
      await cumple(pagina, "main", `Trove en ${idioma}`);
    } finally {
      await contexto.close();
    }
  }
});
