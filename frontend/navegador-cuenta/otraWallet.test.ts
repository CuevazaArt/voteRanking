// Conectar y votar con una wallet que no es Xaman, en un navegador de verdad
// (docs/OTHER_WALLETS.md): que apagado nadie descargue nada nuevo, que la ventana quepa y se
// pueda usar en la computadora y en el celular, en los seis idiomas, y el voto de principio a
// fin. La extensión, nuestro servidor y el lector los contesta la prueba.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { DICCIONARIOS, IDIOMAS } from "../lib/i18n/index.ts";
import { EN } from "../lib/i18n/en.ts";
import { ANUNCIO } from "../lib/i18n/wallets/anuncio.ts";
import { WALLETS_DE } from "../lib/i18n/wallets/de.ts";
import { WALLETS_EN } from "../lib/i18n/wallets/en.ts";
import { WALLETS_ES } from "../lib/i18n/wallets/es.ts";
import { WALLETS_JA } from "../lib/i18n/wallets/ja.ts";
import { WALLETS_KO } from "../lib/i18n/wallets/ko.ts";
import { WALLETS_PT } from "../lib/i18n/wallets/pt.ts";
import { ENSAYO } from "../lib/wallets/otras/ensayo.ts";
import { abrirMenu } from "../navegador/menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const CAPTURAS = fileURLToPath(new URL("../capturas/", import.meta.url));
const PUERTO = 3223;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ANA = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
const PROYECTO = "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe";
const HEX = "1200002200000000240008BA51201B000013EC614000000000000001";
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
const TEXTOS = { en: WALLETS_EN, es: WALLETS_ES, ja: WALLETS_JA, ko: WALLETS_KO, pt: WALLETS_PT, de: WALLETS_DE };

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

type Mundo = { sinXrp: boolean; dentro: boolean; contado: boolean; candidato: string; llamadas: string[]; codigo: string[]; dicho: Promise<unknown>[] };

const TODAS = { open: ["xyra", "ghostsig", "joey", "crossmark", "otsu", "metamask"], paused: [] as string[], trial: false };
const EN_PRUEBA = { open: [], paused: [], trial: true };
const SOLO_JOEY = { open: ["joey"], paused: [], trial: false };
/** El día que se abran: las de todos, y una en mantenimiento. */
const ABIERTAS = { open: [...ENSAYO.open], paused: [...ENSAYO.paused], trial: false };

/** La página de Xyra, de mentira: avisa que cargó y contesta cuando la persona aprueba. */
const XYRA = `<!doctype html><html lang="en"><title>Xyra</title><h1>Xyra</h1><button id="si">Approve</button><button id="no">Reject</button><script>
  const sitio = window.opener, entra = location.pathname === "/connect";
  const manda = (que) => sitio.postMessage(que, "*");
  window.addEventListener("message", (e) => { if (e.data?.type === "XYRA_SITE_HELLO") document.title = "Xyra lista"; });
  manda({ type: "XYRA_WALLET_READY", nonce: new URLSearchParams(location.search).get("hs") });
  si.onclick = () => manda(entra ? { type: "CONNECT_RESPONSE", address: "${ANA}", publicKey: "ED00", network: "xrpl-testnet" } : { type: "SIGN_RESPONSE", tx_blob: "${HEX}", hash: "x" });
  no.onclick = () => manda(entra ? { type: "CONNECT_RESPONSE", address: "" } : { type: "SIGN_RESPONSE", tx_blob: "" });
</script></html>`;

/** `otras`: lo que contesta el servidor. `instalada`: la extensión está en este navegador. `desbloqueo`:
 * el equipo tiene activada la huella, la cara o un PIN. `zorro`: MetaMask está instalada, ya con su complemento. */
async function visita({ celular = false, idioma = "en", otras = SOLO_JOEY as typeof TODAS | null, instalada = true, desbloqueo = true, zorro = false, llega = "", en = "/topic/most-powerful", ancho = 390, alto = 0 } = {}) {
  const m: Mundo = { sinXrp: false, dentro: false, contado: false, candidato: "", llamadas: [], codigo: [], dicho: [] };
  const contexto = await navegador!.newContext({
    locale: idioma, reducedMotion: "reduce",
    ...(celular ? { viewport: { width: ancho, height: alto || 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: alto || 860 } }),
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  await contexto.addInitScript((si) => { PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable = async () => si; }, desbloqueo);
  // Una extensión de mentira: contesta cuando la prueba dice que la persona aprobó.
  if (instalada) {
    await contexto.addInitScript(({ ANA, HEX }) => {
      const pedidas: { method: string; params: unknown }[] = [];
      let aprobar: ((si: boolean) => void) | null = null;
      Object.assign(window, {
        joey: {
          on: () => () => {},
          request: ({ method, params }: { method: string; params: unknown }) => new Promise((si, no) => {
            if (method === "getNetwork") return si({ chain: "xrpl:1", networkId: 1, name: "Testnet" });
            pedidas.push({ method, params });
            aprobar = (ok) => (ok ? si(method === "connect" ? { accounts: [{ address: ANA }], chain: "xrpl:1" } : { tx_blob: HEX }) : no({ code: 4001 }));
          }),
        },
        pedidas,
        aprueba: (ok = true) => aprobar?.(ok),
      });
    }, { ANA, HEX });
  }
  // Con el complemento ya puesto no pregunta nada: contesta al momento.
  if (zorro) {
    await contexto.addInitScript((ANA) => {
      const provider = {
        request: async ({ method, params }: { method: string; params?: { request?: { method: string } } }) => {
          if (method === "wallet_requestSnaps") return {};
          return params?.request?.method === "xrpl_getActiveNetwork" ? { chainId: 1 } : { account: ANA };
        },
      };
      window.addEventListener("eip6963:requestProvider", () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { rdns: "io.metamask" }, provider } })));
    }, ANA);
  }
  const miembro = () => (m.dentro ? {
    address: ANA, role: "fan", muted_until: null, practice: false, nickname: "Violet Axolotl", nickname_custom: false, age: "adult", age_due: false,
    votes_hidden: false, tastes: [], language: idioma,
  } : null);
  await contexto.route("**/api/forum/**", async (ruta) => {
    const camino = new URL(ruta.request().url()).pathname.replace("/api/forum/", "");
    m.llamadas.push(camino);
    const dar = (json: object, status = 200) => ruta.fulfill({ status, json });
    const cuerpo = ruta.request().postDataJSON() ?? {};
    switch (camino) {
      case "me":
        return dar({ member: miembro(), account: { single_signature: true, pay_permit: true, owner_votes: true, max_tastes: 3, server_requests: true, vote_sign_in: true }, ...(otras ? { other_wallets: otras } : {}) });
      case "sign-in/challenge": return m.sinXrp ? dar({ error: "no_test_xrp", detail: "" }, 409) : dar({ nonce: "n1", memo: { Memo: { MemoType: "AA", MemoData: "BB" } } });
      case "sign-in": m.dentro = true; return dar({ member: miembro() });
      case "signed-votes":
        m.candidato = cuerpo.candidate;
        return dar({ tx: { TransactionType: "Payment", Account: ANA, Destination: PROYECTO, Amount: "1", LastLedgerSequence: 5100 }, seal: "sello", network: "TESTNET" });
      case "signed-votes/send": m.contado = true; return dar({ txid: "TX1", hex: HEX, dispatched_result: "tesSUCCESS" });
      case "account/language": return dar({ member: miembro() });
      case "account/votes/most-powerful": return dar({ votes: 0, paid_votes: 0, max_paid_votes: 10, next_cost_drops: 0, season: 1, free_vote: null, by_candidate: [] });
      case "account/payments/TX1": return dar({ found: true, ...veredicto() });
      default: return dar({ error: "not_found", detail: "" }, 404);
    }
  });
  const veredicto = () => ({
    accepted: true, reason: null, kind: "free", moved: false, moved_from: null, vote_number: 1, cost_drops: 0,
    candidate: m.candidato, position: 3, rank: 3, candidate_votes: 9,
  });
  await contexto.route("http://localhost:8000/**", (ruta) => (new URL(ruta.request().url()).pathname.startsWith("/votes/")
    ? ruta.fulfill({ headers: CORS, json: m.contado ? { found: true, ...veredicto() } : { found: false } })
    : ruta.fulfill({ status: 503, headers: CORS, json: {} })));
  // Los datos de muestra no traen la cuenta del proyecto, y sin ella no se vota.
  await contexto.route(`${SITIO}/${idioma}/topic/most-powerful**`, async (ruta) => {
    const res = await ruta.fetch();
    const texto = await res.text();
    return ruta.fulfill({ response: res, body: texto.replaceAll('projectAccount\\":\\"\\"', `projectAccount\\":\\"${PROYECTO}\\"`).replaceAll('"projectAccount":""', `"projectAccount":"${PROYECTO}"`) });
  });
  await contexto.route("https://xumm.app/**", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<title>Xaman</title>" }));
  await contexto.routeWebSocket(/xumm\.app/, () => {});
  await contexto.route("https://wallet.xyra.now/**", (ruta) => ruta.fulfill({ contentType: "text/html", body: XYRA }));
  contexto.on("response", (r) => {
    if (r.url().includes("/_next/static/")) m.dicho.push(r.text().then((t) => m.codigo.push(t), () => {}));
  });
  const cerrar = contexto.close.bind(contexto);
  contexto.close = async (opciones) => { await contexto.unrouteAll({ behavior: "ignoreErrors" }); await cerrar(opciones); };
  const pagina = await contexto.newPage();
  await pagina.goto(`${SITIO}/${idioma}${en}${llega}`, { waitUntil: "networkidle" });
  /** ¿Lo que descargó trae algo de otra wallet? `que`: qué buscar. */
  const descargo = async (que = /joey|wallet\.xyra|ghostsig\.dev|wallets-sheet/i) => { await Promise.all(m.dicho); return m.codigo.some((c) => que.test(c)); };
  return { m, contexto, pagina, descargo };
}

const hoja = (p: Page) => p.locator("dialog.sheet[open][aria-labelledby=voto-titulo]");
const ventana = (p: Page) => p.locator("dialog.wallets-sheet[open]");
const abrirHoja = (p: Page, votar: string = EN.voto.mesa.votar) =>
  p.locator('.arena button[aria-haspopup="dialog"]').filter({ hasText: votar }).first().click();
const aprueba = (p: Page, si = true) => p.evaluate((ok) => (window as unknown as { aprueba(ok: boolean): void }).aprueba(ok), si);

/** El foco llega al botón que dice eso. Si no llega, falla diciendo dónde quedó. */
async function enfocado(p: Page, texto: string) {
  const donde = () => p.evaluate(() => { const e = document.activeElement; return `${e?.tagName} ${e?.textContent?.slice(0, 80)}`; });
  await p.waitForFunction((t) => document.activeElement?.tagName === "BUTTON" && document.activeElement.textContent?.includes(t), texto, { timeout: 3_000 })
    .catch(async () => assert.fail(`el foco quedó en ${await donde()}`));
}

/** Accesible, nada se sale a lo ancho, y lo que se toca mide al menos 44 px. */
async function cumple(p: Page, cual: string, donde: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(cual).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const mal = await p.locator(cual).evaluate((d) => ({
    sobra: Math.max(0, d.scrollWidth - d.clientWidth),
    chicos: [...d.querySelectorAll("button:not(.link-button), input, a.wallets-una")]
      .filter((e) => { const { height } = e.getBoundingClientRect(); return height > 0 && height < 43.5; }).map((e) => e.textContent),
  }));
  assert.deepEqual(mal, { sobra: 0, chicos: [] }, donde);
}
const VENTANA = "dialog.wallets-sheet[open]";
const HOJA = "dialog.sheet[open][aria-labelledby=voto-titulo]";

test("apagado, o en prueba sin la puerta, conectar va directo a Xaman y no se descarga nada nuevo", async () => {
  for (const otras of [null, EN_PRUEBA]) {
    const { contexto, pagina, descargo } = await visita({ otras });
    try {
      await abrirHoja(pagina);
      assert.equal(await hoja(pagina).getByText(/another wallet/i).count(), 0);
      const pidio = pagina.waitForRequest("**/api/forum/sign-in/wallet");
      await hoja(pagina).getByRole("button", { name: EN.voto.hoja.unaFirma.yaTengo }).click();
      await pidio;
      assert.equal(await ventana(pagina).count(), 0);
      assert.equal(await descargo(), false, JSON.stringify(otras));
      assert.equal(await pagina.getByText(/joey|xyra/i).count(), 0);
    } finally {
      await contexto.close();
    }
  }
});

test("encendido, quien no la abre solo descarga el anuncio: ni la ventana ni los conectores", async () => {
  const { contexto, pagina, descargo } = await visita();
  try {
    await pagina.locator("footer").getByText("Joey").first().waitFor({ state: "attached" });
    assert.equal(await descargo(/wallets-sheet|wallet\.xyra|CONNECT_RESPONSE|signTransaction/), false);
  } finally {
    await contexto.close();
  }
});

test("en la computadora: la puerta de prueba, conectar con dos aprobaciones y votar", async () => {
  const { contexto, pagina, m } = await visita({ otras: EN_PRUEBA, llega: "?wallets=try" });
  try {
    await pagina.locator(".wallet-chip button, button.wallet-chip").filter({ hasText: EN.wallet.conectar }).first().click();
    await ventana(pagina).waitFor();
    await cumple(pagina, VENTANA, "elegir");
    await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-1-elegir.png` });
    await ventana(pagina).getByRole("button", { name: /Joey/ }).click();
    await ventana(pagina).getByText(WALLETS_EN.conectar.cuenta("Joey")).waitFor();
    await cumple(pagina, VENTANA, "paso 1");
    await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-2-compartir.png` });
    await aprueba(pagina);
    await ventana(pagina).getByText(WALLETS_EN.conectar.firma).waitFor();
    await cumple(pagina, VENTANA, "paso 2");
    await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-3-firmar.png` });
    await aprueba(pagina);
    await ventana(pagina).waitFor({ state: "detached" });
    await enfocado(pagina, "Violet Axolotl");

    await abrirHoja(pagina);
    await hoja(pagina).locator(".choices button").first().click();
    await hoja(pagina).getByRole("button", { name: WALLETS_EN.voto.cancelar }).waitFor();
    await cumple(pagina, HOJA, "firmar el voto");
    await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-4-voto.png` });
    assert.equal(await hoja(pagina).locator("a[href*=xumm]").count(), 0);
    await aprueba(pagina);
    await hoja(pagina).getByRole("heading", { name: EN.voto.hoja.titulo.confirmado }).waitFor();
    await cumple(pagina, HOJA, "confirmado");
    await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-5-confirmado.png` });
    const pedidas = await pagina.evaluate(() => (window as unknown as { pedidas: { method: string }[] }).pedidas.map((x) => x.method));
    assert.deepEqual(pedidas, ["connect", "signTransaction", "signTransaction"]);
    assert.equal(m.llamadas.filter((l) => l === "signed-votes/send").length, 1);
    assert.ok(!m.llamadas.some((l) => l.startsWith("sign-in/wallet") || l.startsWith("wallet-requests")));
  } finally {
    await contexto.close();
  }
});

test("con el teclado: Escape cancela y cierra, y el foco vuelve a donde estaba", async () => {
  const { contexto, pagina, m } = await visita();
  try {
    await abrirHoja(pagina);
    const otra = hoja(pagina).getByRole("button", { name: WALLETS_EN.otras });
    await otra.focus();
    await pagina.keyboard.press("Enter");
    await ventana(pagina).getByRole("button", { name: /Joey/ }).click();
    await ventana(pagina).getByText(WALLETS_EN.conectar.cuenta("Joey")).waitFor();
    // El primero cancela y deja elegir otra vez. El segundo cierra, y el navegador ya no avisa antes.
    await pagina.keyboard.press("Escape");
    await ventana(pagina).getByRole("heading", { name: WALLETS_EN.ventana.titulo }).waitFor();
    await pagina.keyboard.press("Escape");
    await ventana(pagina).waitFor({ state: "detached" });
    await enfocado(pagina, WALLETS_EN.otras);
    await aprueba(pagina);
    await pagina.waitForTimeout(200);
    assert.equal(m.dentro, false);
  } finally {
    await contexto.close();
  }
});

// En la primera prueba con MetaMask la lista estaba abajo, falló por falta de XRP de prueba, y lo que
// nos llegó fue "No pasa nada": el aviso salía hasta arriba, lejos de la wallet que se había tocado.
test("si falla con la lista bajada, el aviso sale junto a la que se tocó", async () => {
  for (const celular of [false, true]) {
    const { contexto, pagina, m } = await visita({ celular, otras: TODAS, instalada: !celular, zorro: !celular, alto: 600 });
    const cual = celular ? "Xyra" : "MetaMask", aqui = celular ? "celular" : "computadora";
    try {
      m.sinXrp = true;
      await abrirHoja(pagina);
      await hoja(pagina).getByRole("button", { name: WALLETS_EN.otras }).click();
      const boton = ventana(pagina).getByRole("button", { name: new RegExp(`^${cual}`) });
      await boton.waitFor();
      const donde = () => ventana(pagina).evaluate((d) => ({ bajada: Math.round(d.scrollTop), alto: d.clientHeight, todo: d.scrollHeight }));
      await boton.evaluate((b) => b.scrollIntoView({ block: "start" }));
      const antes = await donde();
      assert.ok(antes.bajada > 0, `la lista cabe entera, y así no se prueba nada: ${JSON.stringify(antes)}`);
      const aviso = ventana(pagina).getByText(WALLETS_EN.errores.no_test_xrp);
      // Dos veces: quien vuelve a tocarla también tiene que ver que volvió a fallar.
      for (const vez of [1, 2]) {
        if (celular) {
          const [suya] = await Promise.all([contexto.waitForEvent("page"), boton.click()]);
          await suya.getByRole("button", { name: "Approve" }).click();
        } else await boton.click();
        await ventana(pagina).getByRole("heading", { name: WALLETS_EN.ventana.titulo }).waitFor();
        await aviso.waitFor();
        await pagina.waitForTimeout(300);
        const visto = await boton.evaluate((b, texto) => {
          const d = b.closest("dialog")!.getBoundingClientRect(), e = [...b.closest("dialog")!.querySelectorAll("p")].find((p) => p.textContent === texto)!;
          const ve = (x: Element) => { const r = x.getBoundingClientRect(); return { entero: r.top >= d.top && r.bottom <= d.bottom, de: Math.round(r.top), a: Math.round(r.bottom) }; };
          return { boton: ve(b), aviso: ve(e), ventana: [Math.round(d.top), Math.round(d.bottom)], foco: document.activeElement === b };
        }, WALLETS_EN.errores.no_test_xrp);
        const dicho = `${aqui}, vez ${vez}: ${JSON.stringify({ visto, antes, despues: await donde() })}`;
        assert.ok(visto.aviso.entero, `no se ve el aviso. ${dicho}`);
        assert.ok(visto.boton.entero, `no se ve la wallet que se tocó. ${dicho}`);
        assert.ok(visto.aviso.de >= visto.boton.a && visto.aviso.de - visto.boton.a < 40, `el aviso queda lejos de la que se tocó. ${dicho}`);
        assert.ok(visto.foco, `el foco no regresa a la que se tocó. ${dicho}`);
      }
      await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-aviso-${aqui}.png` });
    } finally {
      await contexto.close();
    }
  }
});

for (const celular of [true, false]) {
  test(`sin instalar nada: conecta y vota con la ventana de la wallet (${celular ? "celular" : "computadora"})`, async () => {
    const { contexto, pagina, m } = await visita({ celular, otras: TODAS, instalada: false });
    /** Toca algo que abre la ventana de la wallet, y espera a que cargue. */
    const abre = async (que: () => Promise<void>) => {
      const [suya] = await Promise.all([contexto.waitForEvent("page"), que()]);
      await suya.waitForFunction(() => document.title === "Xyra lista");
      return suya;
    };
    const aqui = celular ? "celular" : "computadora";
    try {
      await abrirHoja(pagina);
      await hoja(pagina).getByRole("button", { name: EN.voto.hoja.unaFirma.yaTengo }).click();
      await ventana(pagina).waitFor();
      await cumple(pagina, VENTANA, "elegir");
      await pagina.screenshot({ path: `${CAPTURAS}wallet-web-1-elegir-${aqui}.png` });
      const una = await abre(() => ventana(pagina).getByRole("button", { name: /Xyra/ }).click());
      assert.match(una.url(), /^https:\/\/wallet\.xyra\.now\/connect\?network=xrpl-testnet&hs=[0-9a-f]{32}$/);
      await cumple(pagina, VENTANA, "paso 1");
      await una.getByRole("button", { name: "Approve" }).click();
      await enfocado(pagina, WALLETS_EN.conectar.abrir("Xyra"));
      assert.equal(una.isClosed(), true);
      await cumple(pagina, VENTANA, "paso 2");
      await pagina.screenshot({ path: `${CAPTURAS}wallet-web-2-firmar-${aqui}.png` });
      const dos = await abre(() => ventana(pagina).getByRole("button", { name: WALLETS_EN.conectar.abrir("Xyra") }).click());
      await dos.getByRole("button", { name: "Approve" }).click();
      await ventana(pagina).waitFor({ state: "detached" });

      // La hoja del voto sigue abierta detrás: primero no la firma, y luego sí.
      const votar = async (boton: string) => {
        await hoja(pagina).locator(".choices button").first().click();
        const abridor = hoja(pagina).getByRole("button", { name: WALLETS_EN.conectar.abrir("Xyra") });
        await abridor.waitFor();
        await cumple(pagina, HOJA, "el voto está listo");
        await pagina.screenshot({ path: `${CAPTURAS}wallet-web-3-voto-${aqui}.png` });
        const suya = await abre(() => abridor.click());
        const pedida = JSON.parse(atob(new URL(suya.url()).searchParams.get("tx")!));
        assert.deepEqual([pedida.Account, pedida.Amount, pedida.LastLedgerSequence], [ANA, "1", 5100]);
        await suya.getByRole("button", { name: boton }).click();
      };
      await votar("Reject");
      await hoja(pagina).getByText(EN.voto.hoja.errores.cancelada).waitFor();
      assert.ok(!m.llamadas.includes("signed-votes/send"));
      await votar("Approve");
      await hoja(pagina).getByRole("heading", { name: EN.voto.hoja.titulo.confirmado }).waitFor();
      assert.equal(m.llamadas.filter((l) => l === "signed-votes/send").length, 1);
      assert.equal(contexto.pages().length, 1, "quedó abierta una ventana de la wallet");
    } finally {
      await contexto.close();
    }
  });
}

for (const { codigo: idioma } of IDIOMAS) {
  test(`la ventana cabe y se entiende, en el celular y en la computadora (${idioma})`, async () => {
    const t = DICCIONARIOS[idioma];
    const w = TEXTOS[idioma];
    for (const [nombre, como] of [["celular", { celular: true, instalada: false, ancho: 320 }], ["computadora", { instalada: false, desbloqueo: false }]] as const) {
      const { contexto, pagina, m } = await visita({ idioma, otras: TODAS, ...como });
      try {
        await abrirHoja(pagina, t.voto.mesa.votar);
        const otra = hoja(pagina).getByRole("button", { name: w.otras });
        await otra.waitFor();
        await cumple(pagina, HOJA, `${idioma} ${nombre}: la hoja`);
        if (idioma === "en") await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-hoja-${nombre}.png` });
        await otra.click();
        await ventana(pagina).getByRole("heading", { name: w.ventana.titulo }).waitFor();
        if (nombre === "computadora") await ventana(pagina).locator(".wallets-faltan > summary").click(); // de dónde se baja cada una
        // Sin huella, cara ni PIN se avisa junto a la que los pide, y solo en la computadora.
        const aviso = ventana(pagina).getByText(w.ventana.sinDesbloqueo("GHOSTSIG"));
        if (nombre === "computadora") await aviso.waitFor();
        else assert.equal(await aviso.count(), 0);
        await cumple(pagina, VENTANA, `${idioma} ${nombre}: la ventana`);
        await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-ventana-${nombre}-${idioma}.png` });
        // Una cuenta sin XRP de prueba: su dirección sale entera, cabe y se copia.
        m.sinXrp = true;
        await contexto.grantPermissions(["clipboard-read", "clipboard-write"]);
        const [suya] = await Promise.all([contexto.waitForEvent("page"), ventana(pagina).getByRole("button", { name: /Xyra/ }).click()]);
        await suya.getByRole("button", { name: "Approve" }).click();
        await ventana(pagina).getByText(w.conectar.compartio("Xyra")).waitFor();
        assert.equal(await ventana(pagina).locator("code").textContent(), ANA);
        await ventana(pagina).getByRole("button", { name: t.cuenta.direccion.copiar }).click();
        await ventana(pagina).getByText(t.cuenta.direccion.copiada, { exact: true }).waitFor();
        assert.equal(await pagina.evaluate(() => navigator.clipboard.readText()), ANA);
        await cumple(pagina, VENTANA, `${idioma} ${nombre}: la cuenta sin XRP de prueba`);
        await pagina.screenshot({ path: `${CAPTURAS}otra-wallet-sin-xrp-${nombre}-${idioma}.png` });
      } finally {
        await contexto.close();
      }
    }
  });
}

/** Cada parte donde se anuncian, en una página: accesible, sin salirse a lo ancho, y con su captura. */
async function mira(p: Page, cual: string, nombre: string) {
  const parte = p.locator(cual);
  await parte.scrollIntoViewIfNeeded();
  await cumple(p, cual, nombre);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, `${nombre}: la página se sale a lo ancho`);
  await p.waitForFunction((que) => [...document.querySelectorAll<HTMLImageElement>(`${que} img`)].every((i) => i.complete && i.naturalWidth > 0), cual);
  await parte.screenshot({ path: `${CAPTURAS}${nombre}.png` });
}

for (const celular of [true, false]) {
  const aqui = celular ? "celular" : "computadora";
  test(`el día que se abran: la portada, la guía y el pie las anuncian (${aqui})`, async () => {
    for (const { codigo: idioma } of IDIOMAS) {
      const t = ANUNCIO[idioma];
      const { contexto, pagina } = await visita({ celular, idioma, otras: ABIERTAS, instalada: false, en: "", ancho: idioma === "en" ? 390 : 320 });
      try {
        const portada = pagina.locator(".anuncio-de-wallets");
        await portada.getByRole("heading", { name: t.portada.titulo }).waitFor();
        assert.deepEqual(await portada.locator("li strong").allInnerTexts(), ["Xaman", "Xyra", "Joey", "Crossmark", "MetaMask", "GHOSTSIG"]);
        // Las demás no se ofrecen para el celular, y la que está en mantenimiento lo dice.
        assert.deepEqual(await portada.locator(".anuncio-nota").allInnerTexts(),
          [t.portada.donde.ambas, ...Array(4).fill(t.portada.donde.computadora), t.mantenimiento]);
        await mira(pagina, ".anuncio-de-wallets", `abiertas-portada-${aqui}-${idioma}`);
        await mira(pagina, ".indicativos", `abiertas-pie-${aqui}-${idioma}`);
        if (idioma !== "en") continue;
        await pagina.screenshot({ path: `${CAPTURAS}abiertas-portada-entera-${aqui}.png`, fullPage: true });
        await pagina.goto(`${SITIO}/en/guide/wallet`, { waitUntil: "networkidle" });
        await pagina.getByRole("heading", { name: t.guia.titulo }).waitFor();
        await mira(pagina, ".anuncio-de-wallets", `abiertas-guia-${aqui}`);
      } finally {
        await contexto.close();
      }
    }
  });

  test(`el ensayo: conectar, la cuenta y el voto se ven como el día que se abran (${aqui})`, async () => {
    const { contexto, pagina, m } = await visita({ celular, otras: EN_PRUEBA, instalada: !celular, llega: "?wallets=fans" });
    try {
      await abrirHoja(pagina);
      await hoja(pagina).getByRole("button", { name: WALLETS_EN.otras }).click();
      await ventana(pagina).getByRole("heading", { name: WALLETS_EN.ventana.titulo }).waitFor();
      await ventana(pagina).getByText(WALLETS_EN.ventana.enPausa).waitFor();
      assert.equal(await ventana(pagina).getByRole("button", { name: /GHOSTSIG/ }).count(), 0);
      assert.equal(await ventana(pagina).getByText("Otsu").count(), 0);
      await cumple(pagina, VENTANA, `la ventana el día que se abran: ${aqui}`);
      await pagina.screenshot({ path: `${CAPTURAS}abiertas-ventana-${aqui}.png` });

      if (celular) { // en el celular, lo de siempre: con Xaman
        m.dentro = true;
        await pagina.reload({ waitUntil: "networkidle" });
      } else {
        await ventana(pagina).getByRole("button", { name: /Joey/ }).click();
        await ventana(pagina).getByText(WALLETS_EN.conectar.cuenta("Joey")).waitFor();
        await aprueba(pagina);
        await ventana(pagina).getByText(WALLETS_EN.conectar.firma).waitFor();
        await aprueba(pagina);
        await ventana(pagina).waitFor({ state: "detached" });
        await hoja(pagina).locator(".choices button").first().click();
        await hoja(pagina).locator(".quien-firma").getByText("Joey").waitFor();
        await hoja(pagina).getByText(WALLETS_EN.voto.sigueSola("Joey")).waitFor();
        await cumple(pagina, HOJA, "firmar el voto, el día que se abran");
        await pagina.screenshot({ path: `${CAPTURAS}abiertas-voto-${aqui}.png` });
        await aprueba(pagina);
        await hoja(pagina).getByRole("heading", { name: EN.voto.hoja.titulo.confirmado }).waitFor();
        await hoja(pagina).locator(".sheet-close").click();
      }
      // La cuenta dice con qué wallet estás.
      await abrirMenu(pagina);
      await pagina.locator(".account-chip").click();
      const cuenta = pagina.locator("dialog.account-sheet[open]");
      await cuenta.getByText(`Connected with ${celular ? "Xaman" : "Joey"}`).waitFor();
      await cumple(pagina, "dialog.account-sheet[open]", `la cuenta: ${aqui}`);
      await pagina.screenshot({ path: `${CAPTURAS}abiertas-cuenta-${aqui}.png` });
    } finally {
      await contexto.close();
    }
  });
}
