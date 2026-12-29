// El recorrido completo de un fan nuevo con lo que abre la primera alpha encendido a la vez: voto,
// voto de práctica, retos con perfil y el QR dentro del voto (docs/PRACTICA.md, RETOS_Y_PERFIL.md y
// QR_DEL_VOTO.md). Cada pieza tiene sus pruebas; aquí se mira que convivan, en un celular y en los
// seis idiomas. Usa el sitio compilado con su clave de Xaman; todo lo demás contesta desde aquí.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { CODIGOS, type Idioma } from "../lib/i18n/idiomas.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { CODIGO_DEL_PERFIL, CODIGO_DEL_RETO, miPerfilDePrueba, miRetoDePrueba, perfilDePrueba, retoDePrueba } from "../lib/retosDePrueba.ts";
import type { MiPerfil, MiReto } from "../lib/social.ts";
import type { VotoDePractica } from "../lib/practica.ts";
import { abrirMenu } from "../navegador/menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3473;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const PROYECTO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const TX = "A".repeat(64);
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const TEMA = { galaxy: "wizards", galaxy_name: "Wizards", topic: "most-powerful", title: "Which wizard is the most powerful?" };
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

/** Un fan que llega sin cuenta. Lo que hace se queda en `m`, y cada página lo lee de ahí. */
async function fan(idioma: Idioma) {
  const m = {
    dentro: false, firmada: false, usada: false, contado: false, practica: [] as VotoDePractica[], retos: [] as MiReto[],
    perfil: miPerfilDePrueba() as MiPerfil,
  };
  const contexto = await navegador!.newContext({
    locale: idioma, reducedMotion: "reduce", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const miembro = () => (m.dentro ? {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult",
    votes_hidden: false, tastes: [], language: idioma,
  } : null);
  const estado = () => ({
    votes: m.contado ? 1 : 0, paid_votes: 0, max_paid_votes: 10, next_cost_drops: 1000, season: 1,
    free_vote: m.contado ? { candidate: "merlin", cast_at: ahora(), can_move_at: ahora() + 604_800 } : null,
    by_candidate: m.contado ? [{ candidate: "merlin", votes: 1, free: true, last_tx: TX, unread_tx: TX, read_at: null }] : [],
  });
  const veredicto = {
    accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0,
    candidate: "merlin", position: 3, rank: 3, candidate_votes: 9,
  };
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    const metodo = ruta.request().method();
    const dar = (json: object, status = 200) => ruta.fulfill({ status, json });
    const cuerpo = (metodo === "POST" ? ruta.request().postDataJSON() : null) ?? {};
    const xaman = { uuid: "00000000-0000-4000-8000-000000000001", nonce: "n1", link: "https://xumm.app/sign/1", qr: "https://xumm.app/codigo.svg", pushed: false };
    switch (camino) {
      case "me":
        return dar({
          member: miembro(), practice_votes: true, social: true,
          account: { single_signature: true, pay_permit: true, owner_votes: true, max_tastes: 3, server_requests: true, vote_sign_in: true, fan_ranking: true, vote_art: true },
        });
      case "sign-in/vote": return dar(xaman);
      case "sign-in/wallet/check": {
        const visto = {
          meta: { signed: m.firmada, resolved: m.firmada, cancelled: false, expired: false, app_opened: false },
          response: { txid: m.firmada ? TX : null, hex: null, dispatched_result: m.firmada ? "tesSUCCESS" : null, dispatched_to: null },
        };
        if (!m.firmada || cuerpo.look_only || m.usada) return dar(visto);
        m.usada = true;
        m.dentro = true;
        return dar({ ...visto, member: miembro(), first_time: true, push: null });
      }
      case "account/language": return dar({ member: miembro() });
      case "account/votes/most-powerful": return dar(estado());
      case `account/payments/${TX}`: return dar({ found: true, ...veredicto });
      case "account/votes":
        return dar({
          wallet: ANA, chain: "xrpl-testnet", sanction: null, voted: m.contado ? [{ galaxy: TEMA.galaxy, topic: TEMA.topic }] : [], left_out_boosts: [],
          topics: m.contado ? [{
            ...TEMA, season: 1, season_ends_at: new Date(Date.now() + 60 * 86_400_000).toISOString(), last_vote: ahora(), status: estado(),
            rows: [["nimue", "Nimue", 25], ["faust", "Faust", 13], ["merlin", "Merlin", 11]].map(([candidate, name, votes], i) => ({ candidate, name, votes, position: i + 1, fans: 1, first_vote: 1 })),
          }] : [],
        });
      case "account/practice":
        if (metodo === "POST") {
          m.practica = [{ ...TEMA, season: 1, season_ends_at: "2027-03-01T00:00:00Z", candidate: cuerpo.candidate, name: cuerpo.candidate === "faust" ? "Faust" : "Merlin" }];
        }
        return dar({ votes: m.practica });
      case "account/profile":
        if ("part" in cuerpo) m.perfil = { ...m.perfil, parts: { ...m.perfil.parts, [String(cuerpo.part)]: Boolean(cuerpo.on) } };
        else if (metodo === "POST") m.perfil = miPerfilDePrueba({ open: Boolean(cuerpo.open), code: cuerpo.open ? CODIGO_DEL_PERFIL : null });
        return dar(m.perfil);
      case "account/challenges":
        if (metodo === "GET") return dar({ available: true, challenges: m.retos, answers_at: null });
        m.retos = [miRetoDePrueba()];
        return dar(m.retos[0]);
      case `profiles/${CODIGO_DEL_PERFIL}`: return dar(perfilDePrueba(true));
      case `challenges/${CODIGO_DEL_RETO}`: return dar(retoDePrueba({ mine: true }));
      default: return dar({ error: "not_found", detail: "" }, 404);
    }
  });
  await contexto.route("http://localhost:8000/**", (ruta) => {
    const camino = new URL(ruta.request().url()).pathname;
    if (camino.endsWith("/art")) {
      return ruta.fulfill({ headers: CORS, json: { found: true, text: ARTE, qr: { form: "bits", side: 21, data: QR.bits.data } } });
    }
    if (!camino.startsWith("/votes/")) return ruta.fulfill({ status: 503, headers: CORS, json: {} });
    return ruta.fulfill({ headers: CORS, json: m.contado ? { found: true, ...veredicto } : { found: false } });
  });
  // Los datos de muestra no traen la cuenta del proyecto, y sin ella no se vota.
  await contexto.route(`${SITIO}/${idioma}/topic/most-powerful**`, async (ruta) => {
    const res = await ruta.fetch();
    const texto = await res.text();
    return ruta.fulfill({ response: res, body: texto.replaceAll('projectAccount\\":\\"\\"', `projectAccount\\":\\"${PROYECTO}\\"`).replaceAll('"projectAccount":""', `"projectAccount":"${PROYECTO}"`) });
  });
  await contexto.route("https://xumm.app/**", (ruta) => ruta.fulfill({ contentType: "text/html", headers: CORS, body: "<title>Xaman</title>" }));
  await contexto.routeWebSocket(/xumm\.app/, () => {});
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  return { m, contexto, pagina, errores, ir: (r: string) => pagina.goto(`${SITIO}/${idioma}${r}`, { waitUntil: "networkidle" }) };
}
/** El QR de verdad, el mismo que escribe el servidor. */
const QR: { bits: { data: string } } = JSON.parse(readFileSync(new URL("../../indexer/voteranking_indexer/arte_del_voto_qr.json", import.meta.url), "utf8"));
const ARTE = ["          I voted for Merlin", " Which wizard is the most powerful?", "\\/".repeat(19), ...Array.from({ length: 14 }, (_, i) => " ".repeat(14 - i) + "MERLIN".repeat(4).slice(0, 2 * i + 2)), "\\/".repeat(19), "voteRanking.app  season 1  2026-12-29"].join("\n");

const hoja = (p: Page) => p.locator("dialog.sheet[open]");

/** Accesible y sin nada que se salga de lado, en la página o en la hoja abierta. */
async function cumple(p: Page, contexto: string, donde = "body") {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
  const sobra = await p.locator(donde).first().evaluate((d) => Math.max(d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - innerWidth));
  const culpables = sobra <= 0 ? [] : await p.locator(donde).first().evaluate((d) => {
    const limite = d.getBoundingClientRect().left + d.clientWidth;
    return [...d.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > limite + 1)
      .slice(0, 6).map((e) => `${e.tagName}.${e.getAttribute("class")} ${Math.round(e.getBoundingClientRect().right - limite)}`);
  });
  assert.ok(sobra <= 0, `${contexto} se sale ${sobra} px de lado: ${culpables.join(", ")}`);
}

for (const idioma of CODIGOS) {
  test(`un fan nuevo vota, reta, practica, abre su perfil y lo encuentra todo en Trove (${idioma})`, async () => {
    const T = DICCIONARIOS[idioma];
    const anuncio = T.practica.antes.replace(/\{conectar:([^}]+)\}/, "$1");
    const { m, contexto, pagina, errores, ir } = await fan(idioma);
    const captura = (n: string, fullPage = false) => pagina.screenshot({ path: `${CAPTURAS}alpha-${idioma}-${n}.jpg`, type: "jpeg", quality: 80, fullPage, scale: "css" });
    try {
      // Antes de conectar: la guía le dice que puede practicar, y el menú del celular lleva a la Ayuda.
      await ir("/guide/wallet");
      await pagina.locator(".practica-antes").scrollIntoViewIfNeeded();
      assert.equal(await pagina.locator(".practica-antes").innerText(), anuncio);
      await captura("0-guia");
      await cumple(pagina, "la guía con la práctica");
      await abrirMenu(pagina);
      const ayuda = pagina.locator(`.menu-hoja .del-sitio a[href="/${idioma}/help"]`);
      assert.equal(await ayuda.count(), 1, "la Ayuda en el menú");
      await ayuda.scrollIntoViewIfNeeded();
      await captura("0-menu");
      await cumple(pagina, "el menú con la Ayuda", ".menu-hoja");

      // Su primer voto, con un solo viaje a Xaman.
      await ir("/topic/most-powerful");
      await captura("1-tema", true);
      const mesa = pagina.locator(".arena").first();
      await mesa.getByRole("button", { name: T.voto.mesa.votarPor("Merlin"), exact: true }).click();
      await hoja(pagina).getByRole("button", { name: T.voto.hoja.unaFirma.votar }).waitFor();
      assert.equal(await hoja(pagina).locator(".practica-antes").innerText(), anuncio);
      const boton = hoja(pagina).locator(".practica-antes .link-button");
      assert.ok(await boton.evaluate((e) => e.clientWidth < e.parentElement!.clientWidth * 0.8), "el enlace no parte la frase");
      await captura("2-hoja");
      await cumple(pagina, "la hoja sin wallet", "dialog.sheet[open]");
      await hoja(pagina).getByRole("button", { name: T.voto.hoja.unaFirma.votar }).click();
      await hoja(pagina).getByRole("textbox").fill("30");
      await hoja(pagina).getByRole("button", { name: T.cuenta.edad.seguir }).click();
      await hoja(pagina).getByRole("link", { name: T.voto.hoja.firma.abrir }).waitFor();
      await captura("3-xaman");
      m.firmada = true;
      m.contado = true;
      await hoja(pagina).getByRole("heading", { name: T.voto.hoja.titulo.confirmado }).waitFor();
      await pagina.waitForTimeout(500);
      await captura("4-confirmado");

      // Retar a un amigo.
      await hoja(pagina).locator(".sigue-mas > summary").click();
      await hoja(pagina).getByRole("button", { name: T.social.crear.boton }).click();
      await hoja(pagina).getByRole("button", { name: T.social.crear.si, exact: true }).click();
      await hoja(pagina).getByText(T.social.crear.listo).waitFor();
      await hoja(pagina).locator(".reto-caja").scrollIntoViewIfNeeded();
      await captura("5-reto");
      await cumple(pagina, "el reto listo", "dialog.sheet[open]");
      await pagina.keyboard.press("Escape");
      await hoja(pagina).waitFor({ state: "detached" });

      // Practicar con otro candidato: su voto de verdad no se mueve.
      await mesa.getByRole("button", { name: T.voto.mesa.votarPor("Faust"), exact: true }).click();
      const practicar = hoja(pagina).getByRole("button", { name: T.practica.boton("Faust") });
      await practicar.scrollIntoViewIfNeeded();
      await captura("6-practicar");
      await cumple(pagina, "la hoja con voto y práctica", "dialog.sheet[open]");
      await practicar.click();
      await hoja(pagina).getByRole("heading", { name: T.practica.titulo }).waitFor();
      assert.equal(await hoja(pagina).getByRole("button", { name: T.social.crear.boton }).count(), 0, "una práctica no se reta");
      await captura("7-practica-guardada");
      await pagina.keyboard.press("Escape");
      await hoja(pagina).waitFor({ state: "detached" });
      await mesa.scrollIntoViewIfNeeded();
      await captura("8-tema-con-voto-y-practica", true);
      await cumple(pagina, "el tema con voto y práctica");

      // Abrir su página pública.
      await ir("/fans");
      await abrirMenu(pagina);
      await pagina.locator(".account-chip").click();
      await hoja(pagina).getByRole("switch", { name: T.social.cuenta.titulo }).click();
      await hoja(pagina).getByRole("switch", { name: T.social.cuenta.partes.votes.titulo }).click();
      await hoja(pagina).locator(".mi-perfil").evaluate((e) => e.scrollIntoView({ block: "start" }));
      await captura("9-cuenta-perfil");
      await cumple(pagina, "la cuenta con el perfil", "dialog.sheet[open]");

      // Trove junta el voto con su arte y su QR, la práctica y los retos, cada cosa en su parte.
      await ir("/guide/wallet");
      assert.equal(await pagina.locator(".practica-antes").count(), 0, "con su wallet ya no se le anuncia");
      await ir("/trove");
      await pagina.locator(".my-ranking").first().waitFor();
      await pagina.locator(".practicas").waitFor();
      await pagina.locator("#challenges").waitFor();
      assert.equal(await pagina.locator(".my-ranking").count(), 1, "la práctica no se cuenta entre sus votos");
      await pagina.locator(".my-arte button").first().click();
      await pagina.locator(".arte-qr-chico").waitFor();
      await captura("10-trove", true);
      await cumple(pagina, "Trove completo");
      assert.deepEqual(errores, []);
    } finally {
      await contexto.unrouteAll({ behavior: "ignoreErrors" });
      await contexto.close();
    }
  });
}
