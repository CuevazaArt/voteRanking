// La prueba de lectura en un navegador de verdad (docs/MISIONES.md): desde un voto
// de Trove, la hoja que lleva al explorador y da a elegir su número de ledger. Como
// estado.test.ts, usa el sitio compilado con su clave de Xaman; el lector y el
// puente contestan desde aquí, y el explorador no se abre.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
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
const LEDGERS: Record<string, number> = { [VOTO]: 14203517, [EMPUJON]: 14209981, [OTRO]: 14198820 };
const HORA = 3600;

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
async function visita({ leidos = [] as string[], idioma = "en", ancho = 390, lectorAnterior = false, crece = true, descanso = 0, fuera = [] as object[], locale = "en-US" } = {}) {
  const yaLeidos = new Map(leidos.map((tx) => [tx, "2026-12-20T18:00:00Z"]));
  const mandados: { tx: string; ledger: number }[] = [];
  /** Hasta cuándo descansa la pregunta después de un fallo. */
  let abre = Date.now() + descanso * 1000;
  const espera = () => Math.max(0, Math.ceil((abre - Date.now()) / 1000));
  const contexto = await navegador!.newContext({
    locale, reducedMotion: "reduce", viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: ancho < 700, hasTouch: ancho < 700,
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
      return dar({ wallet: ANA, chain: "xrpl-testnet", sanction: null, topics: temas(), voted: TEMAS.map(({ galaxy, topic }) => ({ galaxy, topic })), ...(lectorAnterior ? {} : { left_out_boosts: fuera }) });
    }
    if (camino === "account/ledger-reads") {
      if (ruta.request().method() === "GET") {
        const n = LEDGERS[new URL(ruta.request().url()).searchParams.get("tx") ?? ""];
        return dar({ choices: espera() ? [] : [n - 1207, n, n + 2946], wait: espera() });
      }
      const pedido = ruta.request().postDataJSON() as { tx: string; ledger: number };
      mandados.push(pedido);
      if (espera()) return dar({ match: null, wait: espera() });
      if (LEDGERS[pedido.tx] !== pedido.ledger) {
        abre = Date.now() + HORA * 1000;
        return dar({ match: false, wait: HORA });
      }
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
  // El explorador no se abre de verdad: se contesta en su lugar.
  await contexto.route("https://testnet.xrpl.org/**", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<title>Explorer</title>" }));
  await contexto.route(/xumm\.app/, (ruta) => ruta.fulfill({ headers: CORS, json: { pong: true, sub: ANA, account: ANA } }));
  const pagina = await contexto.newPage();
  await pagina.goto(`${SITIO}/${idioma}/trove`, { waitUntil: "networkidle" });
  await pagina.locator(".my-ranking").first().waitFor();
  return { contexto, pagina, mandados, pasaLaHora: () => { abre = 0; } };
}

const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const captura = (p: Page, n: string) => p.screenshot({ path: `${CAPTURAS}lectura-${n}.jpg`, type: "jpeg", quality: 88 });
async function cumple(p: Page, donde: string, contexto: string) {
  const r = await new AxeBuilder({ page: p }).withTags(ETIQUETAS).include(donde).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), [], contexto);
  const sobra = await p.locator(donde).first().evaluate((d) => Math.max(d.scrollWidth - d.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  assert.ok(sobra <= 0, `${contexto} se sale ${sobra} px de lado`);
  // En un celular, una página más ancha que la pantalla no se desplaza: se encoge entera.
  const ancho = p.viewportSize()!.width;
  const [mide, culpables] = await p.evaluate((w) => [document.documentElement.clientWidth, [...document.querySelectorAll("body *")]
    .filter((e) => e.getBoundingClientRect().right > w + 1).slice(0, 6).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`)] as const, ancho);
  assert.equal(mide, ancho, `${contexto} ensancha la página: ${culpables.join(", ")}`);
}
/** Los pasos de la hoja van uno bajo otro y a lo ancho: nada encima de nada. */
async function acomodada(p: Page, contexto: string) {
  const mal = await hoja(p).locator(".lectura-pasos > li").evaluateAll((pasos) => pasos.flatMap((li, i) => {
    const hijos = [...li.children].map((e) => e.getBoundingClientRect());
    const cabe = li.clientWidth - 42;
    return [
      ...hijos.slice(1).filter((r, n) => r.top < hijos[n].bottom - 1).map(() => `el paso ${i + 1} se encima`),
      ...[...li.querySelectorAll(":scope > p, :scope > form")].filter((e) => e.scrollHeight > 60 && e.clientWidth < cabe * 0.8).map(() => `el paso ${i + 1} sale apretado`),
    ];
  }));
  assert.deepEqual(mal, [], contexto);
}
const alCentro = (p: Page, cual: string) => p.locator(cual).first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200));

/** Va al explorador desde la hoja, y vuelve. */
async function vaYVuelve(contexto: BrowserContext, pagina: Page) {
  await acomodada(pagina, "la hoja antes de ir al explorador");
  const [otra] = await Promise.all([contexto.waitForEvent("page"), hoja(pagina).locator("a.button-link").click()]);
  await otra.close();
  await pagina.bringToFront();
}

test("lee su voto: va al explorador, elige su número entre tres y la llave crece", async () => {
  const { contexto, pagina, mandados } = await visita();
  try {
    const pulpo = pagina.locator(".my-ranking").first();
    const boton = pulpo.getByRole("button", { name: /^Read it on the ledger ?: Octopus$/ });
    await alCentro(pagina, ".my-candidates");
    await captura(pagina, "1-trove-celular");
    await cumple(pagina, "main", "Trove con votos por leer");
    await boton.click();
    // Primero el Empujón, que es su voto más nuevo: el enlace abre ese pago, en otra pestaña.
    // Sale del sitio: lo dice en su nombre y no le cuenta al explorador de dónde viene (docs/ACCESIBILIDAD.md).
    const enlace = hoja(pagina).getByRole("link", { name: /^Open my vote in the explorer \(opens in a new tab\)$/ });
    assert.equal(await enlace.getAttribute("href"), `https://testnet.xrpl.org/transactions/${EMPUJON}`);
    assert.equal(await enlace.getAttribute("target"), "_blank");
    assert.equal(await enlace.getAttribute("rel"), "noopener noreferrer");
    // Parece botón: conserva su aspecto, sin la flecha de los enlaces de texto.
    assert.equal(await enlace.getAttribute("class"), "button-link");
    await hoja(pagina).getByText("it shows your address and every vote").waitFor();
    // Sin haber ido no hay nada que tocar.
    await hoja(pagina).getByText("Open your vote first.").waitFor();
    assert.equal(await hoja(pagina).getByRole("radio").count(), 0);
    await captura(pagina, "2-hoja-celular");
    // La guía dibujada: dónde está el número, con otro que no es el suyo.
    const guia = hoja(pagina).getByRole("img", { name: /the line “Ledger Index” has its number circled/ });
    assert.doesNotMatch(await hoja(pagina).innerText(), /14209981/);
    await guia.scrollIntoViewIfNeeded();
    await captura(pagina, "2b-guia-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja de lectura");
    await vaYVuelve(contexto, pagina);
    const numeros = hoja(pagina).getByRole("group", { name: "Which number did you read?" }).getByRole("radio");
    await numeros.first().waitFor();
    assert.equal(await numeros.count(), 3);
    const comprobar = hoja(pagina).getByRole("button", { name: "Check it" });
    // Elegir no contesta: un toque sin querer se corrige antes de comprobar.
    assert.equal(await comprobar.isDisabled(), true);
    await hoja(pagina).getByRole("radio", { name: "14208774" }).check();
    await hoja(pagina).getByRole("radio", { name: "14209981" }).check();
    assert.equal(mandados.length, 0);
    await comprobar.scrollIntoViewIfNeeded();
    await captura(pagina, "3-tres-numeros-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja con los tres números");
    await comprobar.click();
    await hoja(pagina).getByText("The key grew.").waitFor();
    assert.deepEqual(mandados, [{ tx: EMPUJON, ledger: 14209981 }]);
    assert.ok(await pagina.evaluate(() => document.activeElement?.classList.contains("lectura-hecha")));
    await captura(pagina, "4-crecio-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja al acertar");
    await hoja(pagina).getByRole("button", { name: "Back to my votes" }).click();
    await hoja(pagina).waitFor({ state: "detached" });
    // Le queda el voto sin precio de ese tema: el botón sigue, ahora con ese pago.
    await boton.click();
    assert.equal(await enlace.getAttribute("href"), `https://testnet.xrpl.org/transactions/${VOTO}`);
    await vaYVuelve(contexto, pagina);
    await hoja(pagina).getByRole("radio", { name: "14203517" }).check();
    await comprobar.click();
    await hoja(pagina).getByRole("button", { name: "Back to my votes" }).click();
    // Ya leyó todos: queda el enlace para mirarlo y cuándo lo leyó, con el foco ahí.
    await pulpo.getByText(/^Read on /).waitFor();
    assert.equal(await boton.count(), 0);
    const enLaCadena = pulpo.getByRole("link", { name: /^See your vote on the ledger ?: Octopus \(opens in a new tab\)$/ });
    assert.equal(await enLaCadena.count(), 1);
    assert.equal(await enLaCadena.getAttribute("href"), `https://testnet.xrpl.org/transactions/${EMPUJON}`);
    assert.equal(await enLaCadena.getAttribute("target"), "_blank");
    assert.equal(await enLaCadena.getAttribute("rel"), "noopener noreferrer");
    await pagina.waitForFunction(() => document.activeElement?.classList.contains("voto-leido"));
    await alCentro(pagina, ".my-candidates");
    await captura(pagina, "5-leido-celular");
    await cumple(pagina, "main", "Trove con un voto leído");
  } finally {
    await contexto.close();
  }
});

test("al fallar no pierde nada, pero la pregunta descansa para todos sus votos", async () => {
  const { contexto, pagina, mandados, pasaLaHora } = await visita();
  try {
    await pagina.locator(".leer-voto").first().click();
    await vaYVuelve(contexto, pagina);
    await hoja(pagina).getByRole("radio", { name: "14212927" }).check();
    await hoja(pagina).getByRole("button", { name: "Check it" }).click();
    const aviso = hoja(pagina).getByText("That's not this vote's number. Your key keeps every step it has.");
    await aviso.waitFor();
    assert.match(await aviso.innerText(), /opens again in 60 minutes\.$/);
    // No dice cuál era, no deja tocar otro, y el foco queda en lo que pasó.
    assert.doesNotMatch(await aviso.innerText(), /142/);
    assert.equal(await hoja(pagina).getByRole("radio").count(), 0);
    assert.ok(await pagina.evaluate(() => document.activeElement?.classList.contains("lectura-descansa")));
    await captura(pagina, "9-fallo-celular");
    await cumple(pagina, "dialog.sheet[open]", "la hoja con un fallo");
    await acomodada(pagina, "la hoja con un fallo");
    await pagina.keyboard.press("Escape");
    await hoja(pagina).waitFor({ state: "detached" });
    // En otro voto tampoco se puede probar suerte, pero sí ir a leerlo.
    await pagina.locator(".leer-voto").nth(1).click();
    await hoja(pagina).getByText("The question is resting after a miss").waitFor();
    await vaYVuelve(contexto, pagina);
    assert.equal(await hoja(pagina).getByRole("radio").count(), 0);
    await pagina.keyboard.press("Escape");
    await hoja(pagina).waitFor({ state: "detached" });
    // Pasada la hora, la pregunta vuelve, y recuerda que ya abrió ese voto.
    pasaLaHora();
    await pagina.locator(".leer-voto").nth(1).click();
    await hoja(pagina).getByRole("radio", { name: "14198820" }).check();
    await hoja(pagina).getByRole("button", { name: "Check it" }).click();
    await hoja(pagina).locator(".lectura-hecha").waitFor();
    assert.deepEqual(mandados.map((m) => m.ledger), [14212927, 14198820]);
  } finally {
    await contexto.close();
  }
});

test("con la hoja abierta, la pregunta vuelve sola al terminar el descanso", async () => {
  const { contexto, pagina } = await visita({ descanso: 6 });
  try {
    await pagina.locator(".leer-voto").first().click();
    await hoja(pagina).getByText("opens again in 1 minute.").waitFor();
    await vaYVuelve(contexto, pagina);
    await hoja(pagina).getByRole("radio").first().waitFor({ timeout: 15_000 });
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

test("la guía dice el nombre que esa persona verá en el explorador, aunque lea el sitio en otro idioma", async () => {
  for (const [locale, idioma, ledger, secuencia, ancho] of [
    ["es-MX", "en", "Índice del Libro Contable", "Número de Secuencia", 390], ["pt-BR", "pt", "Ledger Index", "Sequence Number", 390],
    ["es-ES", "es", "Índice del Libro Contable", "Número de Secuencia", 1280],
  ] as const) {
    const { contexto, pagina } = await visita({ locale, idioma, ancho });
    try {
      await pagina.locator(".leer-voto").first().click();
      const guia = hoja(pagina).locator(".gled");
      assert.equal(await guia.locator(".gled-este span").innerText(), ancho < 900 ? ledger : ledger.toUpperCase());
      assert.deepEqual(await guia.locator("p strong").allInnerTexts(), [ledger, secuencia]);
      assert.equal(await guia.locator("p span[lang=en]").count(), ledger === "Ledger Index" ? 0 : 1);
      // Como allá: en un celular va bajo el destino; en una pantalla ancha, a su derecha.
      const [destino, fila] = await Promise.all([".gled-datos > div:first-child", ".gled-este"].map((q) => guia.locator(q).boundingBox()));
      if (ancho < 900) assert.ok(fila!.y >= destino!.y + destino!.height - 1); else assert.ok(fila!.x >= destino!.x + destino!.width - 1);
      await cumple(pagina, "dialog.sheet[open]", `la guía con el navegador en ${locale}`);
      await guia.scrollIntoViewIfNeeded();
      await captura(pagina, `10-guia-${idioma}-navegador-${locale}`);
      // Para qué sirve: lleva a su apartado de la ayuda.
      const ayuda = hoja(pagina).locator('a[href$="/help#read-the-ledger-section"]');
      await ayuda.click();
      await pagina.locator("#read-the-ledger").waitFor();
      assert.ok(pagina.url().endsWith(`/${idioma}/help#read-the-ledger-section`));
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
      await vaYVuelve(contexto, pagina);
      await hoja(pagina).getByRole("radio", { name: "14198820" }).check();
      await cumple(pagina, "dialog.sheet[open]", `los tres números en ${idioma}`);
      await acomodada(pagina, `los tres números en ${idioma}`);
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

test("un Empujón que no contó por la edad se lo dice solo a su dueño, en Trove", async () => {
  const pago = (n: number, reason: string) => ({
    tx_hash: String(n).repeat(64), cast_at: ahora() - DIA, paid_drops: 1_000_000, reason,
    galaxy: "nature", topic: "most-amazing-animal", title: "What is the most amazing animal?", candidate: "octopus", name: "Octopus",
  });
  const { contexto, pagina } = await visita({ fuera: [pago(1, "boost_age")] });
  try {
    const aviso = pagina.getByRole("region", { name: "Boosts that didn't count" });
    await aviso.getByText("1 XRP for Octopus in What is the most amazing animal?").waitFor();
    await aviso.getByText("Boosts don't count for the age you gave us.").waitFor();
    await aviso.getByText("The test XRP you paid stays with the project. Only you can see this.").waitFor();
    assert.equal(await aviso.getByText("They're waiting for your age.").count(), 0);
    await captura(pagina, "9-empujon-fuera-celular");
    await cumple(pagina, "main", "Trove con un Empujón que no contó");
  } finally {
    await contexto.close();
  }
});
