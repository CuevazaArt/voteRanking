// Clean Count en un navegador de verdad (docs/CLEAN_COUNT.md): la galería, un
// caso Unmasked, su corrección, la señal desde un tema, el estado de la cuenta
// en Trove, la invitación al votar y los casos en la moderación. El lector y el
// puente son de mentira; las wallets y los casos, inventados.
//
// Con CAPTURAS=<carpeta> guarda además una imagen de cada pantalla.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import type { CasoDelEquipo, MiEstado, PaginaDelCaso, Tablero } from "../lib/cleanCount.ts";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { muestra } from "../lib/misiones/index.ts";
import { decirQueNo, decirQueSi, laPregunta } from "./confirmar.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3341;
const LECTOR = 3342;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CAPTURAS = process.env.CAPTURAS;
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const ANGOSTO: BrowserContextOptions = { ...CELULAR, viewport: { width: 320, height: 700 } };

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const wallet = (n: number) => `rInventada${"ABCDEFGHJKLMNP"[n]}XXXXXXXXXXXXXXXXXXXXXXX`;
const FIN = "2027-03-01T00:00:00Z";
const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString();

const fila = (candidate: string, position: number, votes: number) => ({
  candidate, name: candidate[0].toUpperCase() + candidate.slice(1), position, rank: position, tied: false, votes,
  free_votes: votes, paid_votes: 2, fans: votes,
});
const INFO = {
  galaxy: "flavors", galaxy_name: "Flavors", topic: "best-dessert", title: "What is the best dessert?",
  description: "From every kitchen on Earth.", status: "consolidated", main: null, dimension: null, dimension_name: null, dimensions: [],
  seasons: [{ number: 1, starts_at: hace(24 * 20), ends_at: hace(-24 * 60), snapshot_hash: null }],
  cost_unit: 1000, max_paid_votes: 10, move_cooldown_seconds: 604800, price_scale: null, region: null, siblings: [],
};
const TEMAS = [
  { topic: "best-dessert", title: INFO.title, votes: 33, candidates: [{ candidate: "baklava", name: "Baklava", votes: 33 }] },
  { topic: "best-hot-drink", title: "What is the best hot drink?", votes: 9, candidates: [{ candidate: "tea", name: "Tea", votes: 9 }] },
];
const CASO = {
  id: 7, trick: "crowd" as const, wallets: 14, votes: 42, topics: TEMAS,
  invited_at: "2027-01-04T00:00:00Z", closed_at: "2027-01-12T00:00:00Z", comes_down_at: FIN,
};
const CORRECCION = { id: 5, at: "2027-01-20T00:00:00Z", wallets: 3, votes: 9, days: 6 };
const TABLERO: Tablero = {
  enabled: true, season: { number: 1, ends_at: FIN }, counted: 1204, removed: 42, given_back: 9, cases: [CASO], corrections: [CORRECCION],
};
const PAGINA: PaginaDelCaso = { ...CASO, corrections: [] };

let modo: "casos" | "vacio" | "apagado" = "casos";
function responder(camino: string): unknown {
  if (camino === "/topics/best-dessert") return [fila("baklava", 1, 41), fila("tiramisu", 2, 33), fila("mochi", 3, 12)];
  if (camino === "/topics/best-dessert/info") return INFO;
  if (camino === "/topics/best-dessert/history") return { season: 1, changes: [] };
  if (modo === "apagado") return camino === "/clean-count" ? { enabled: false } : undefined;
  if (camino === "/clean-count") return modo === "vacio" ? { ...TABLERO, counted: 6, removed: 0, given_back: 0, cases: [], corrections: [] } : TABLERO;
  if (camino === "/clean-count/7") return PAGINA;
  if (camino === "/clean-count/5") return { id: 5, wallets: 0, votes: 0, topics: [], corrections: [CORRECCION] };
  return undefined;
}

const PERMISO = { can: true, why: null, since: null, left: 2, per_week: 3, min_age_days: 7 };
const senal = (topic: string, title: string, status: "checking" | "confirmed" | "not_proven", case_id: number | null = null) =>
  ({ topic, title, kind: "burst" as const, created_at: "2027-01-02T00:00:00Z", status, answered_at: null, case_id });
const ESTADO: MiEstado = {
  enabled: true, allowance: PERMISO, votes: { counted: 5, not_counted: [{ reason: "cooldown", votes: 1 }] },
  signals: [senal("best-hot-drink", "What is the best hot drink?", "confirmed", 7), senal("most-fascinating-planet", "Which planet is the most fascinating?", "checking"),
    senal("best-season", "What is the best season of the year?", "not_proven")],
  seals: [{ season: 1, earned_at: "2027-01-12T00:00:00Z" }],
};
const INVITADA = { status: "warned", since: "2027-01-04T00:00:00Z", reason: "All these wallets voted for the same candidates.", until: FIN, wallets: 14, one_vote: false };
const DEL_EQUIPO: CasoDelEquipo = {
  id: 9, funder: "rFondeaTodasXXXXXXXXXXXXXXXXXXXXXX", opened_at: "2027-01-04T00:00:00Z", ends_at: FIN, one_vote_at: null, banned_at: null,
  published_at: null, trick: null, wallets: 14, addresses: Array.from({ length: 14 }, (_, i) => wallet(i)), newcomers: ["rNuevaXXXXXXXXXXXXXXXXXXXXXXXXXXXX"],
  again: 6, counted: 42, boosts: 3, boost_drops: 14000, topics: [],
};

type Opciones = { dentro?: boolean; rol?: "fan" | "admin"; encendido?: boolean; estado?: MiEstado; sancion?: object | null; casos?: CasoDelEquipo[] };

async function abrir(ruta: string, vista: BrowserContextOptions,
  { dentro = true, rol = "fan", encendido = true, estado = ESTADO, sancion = null, casos = [DEL_EQUIPO] }: Opciones = {}, espera = 200) {
  const contexto = await navegador!.newContext({ ...vista, locale: "en" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const mandados: { camino: string; cuerpo: unknown }[] = [];
  let senalados = [{ topic: "best-dessert", title: INFO.title, people: 6, signals: 7, kinds: { burst: 5, new_wallets: 2 }, first_at: hace(90), last_at: hace(3) }];
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    const da = (json: unknown) => route.fulfill({ json: json as object });
    if (pedido.method() === "POST") mandados.push({ camino, cuerpo: pedido.postDataJSON() });
    if (camino === "me") {
      return da({ member: dentro ? { address: YO, role: rol, muted_until: null, nickname: "Amber Axolotl", age: "adult", sanction: sancion } : null,
        account: { single_signature: true, owner_votes: true }, clean_count: encendido });
    }
    if (camino === "account/standing") return da(estado);
    if (camino === "account/votes") return da({ topics: [], voted: [], sanction: null });
    if (camino === "account/missions") return da({ pieces: muestra(), party: null, stamps: [], seasons: [], season_ends_at: FIN, banned: false });
    if (camino === "clean-signals") return da({ sent: true, left: 1 });
    if (camino === "moderation/clean-signals") {
      if (pedido.method() === "POST") senalados = [];
      return da(pedido.method() === "POST" ? { answered: 7 } : { enabled: true, topics: senalados });
    }
    if (camino.startsWith("sanctions/cases/")) return da({ one_vote: true });
    if (camino === "sanctions") {
      return da({ clusters: [], sanctions: [], blacklist: [], funders_pending: 0, min_cluster: 2, min_cluster_set: false,
        clean_count: encendido ? { enabled: true, season_ends_at: FIN, cases: casos } : { enabled: false } });
    }
    if (["threads", "moderation/queue", "moderation/log", "team"].includes(camino)) return da([]);
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), espera, ruta);
  return { contexto, pagina, mandados };
}

async function revisar(pagina: Page, donde: string) {
  await pagina.waitForFunction(() => document.title.length > 0);
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

async function captura(pagina: Page, nombre: string, donde?: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  const path = join(CAPTURAS, `clean-count-${nombre}.png`);
  await (donde ? pagina.locator(donde).first().screenshot({ path }) : pagina.screenshot({ path, fullPage: true }));
}

let sitio: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

before(async () => {
  lector = createServer((req, res) => {
    const dato = responder(new URL(req.url ?? "/", "http://x").pathname);
    res.writeHead(dato === undefined ? 404 : 200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(dato ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => lector!.listen(LECTOR, "127.0.0.1", listo));
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${LECTOR}`, NEXT_TELEMETRY_DISABLED: "1" },
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  while (!(await fetch(`${SITIO}/en/contact`).then((r) => r.status < 500, () => false))) {
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  // Las páginas compiladas sin lector se refrescan en segundo plano: se espera a que lleguen las de estas pruebas.
  for (const codigo of CODIGOS) {
    while (!(await fetch(`${SITIO}/${codigo}/clean-count`).then((r) => r.text())).includes("Baklava")) {
      if (Date.now() > limite) throw new Error(`/${codigo}/clean-count no trajo los casos`);
      await new Promise((listo) => setTimeout(listo, 300));
    }
  }
  navegador = await chromium.launch();
});
after(async () => { await navegador?.close(); sitio?.kill(); lector?.close(); });

test("la galería se burla de la maña, y cada caso dice el tema, el candidato y que él no tuvo que ver", async () => {
  for (const [nombre, vista] of [["celular", CELULAR], ["escritorio", ESCRITORIO]] as const) {
    const { contexto, pagina } = await abrir("/en/clean-count", vista, { dentro: false });
    assert.deepEqual(await pagina.locator(".mana h3").allTextContents(), ["The Crowd of One", "The Robot Choir", "The Cardboard Fans"]);
    assert.equal(await pagina.locator(".mana svg[role=img][aria-label]").count(), 3);
    const caso = pagina.locator(".clean-casos > li").first();
    const texto = await caso.innerText();
    assert.match(texto, /14 wallets acting as one group/);
    assert.match(texto, /What is the best dessert\?\s*Baklava \(33\)/);
    assert.match(texto, /The candidate and its fans had nothing to do with it\./);
    // Ninguna dirección, ni en el tablero ni en la página del caso.
    assert.doesNotMatch(await pagina.locator("main").innerText(), /rInventada/);
    await revisar(pagina, `galería, ${nombre}`);
    await captura(pagina, `galeria-${nombre}`);
    await contexto.close();
  }
});

test("Unmasked dice la maña y cuántas wallets, sin direcciones, y no se puede comentar ni compartir", async () => {
  for (const [nombre, vista] of [["celular", CELULAR], ["escritorio", ESCRITORIO]] as const) {
    const { contexto, pagina } = await abrir("/en/clean-count/7", vista, { dentro: false });
    const texto = await pagina.locator("main").innerText();
    assert.match(texto, /The Crowd of One/);
    assert.match(texto, /14 masks on the floor/);
    assert.match(texto, /There are no addresses here\./);
    assert.doesNotMatch(texto, /\br[1-9A-HJ-NP-Za-km-z]{24,}|rInventada|aren't shown|\bage|minor|teen|13|17/i, "ni una dirección, ni una pista de que falte algo");
    assert.match(texto, /comes down on March 1, 2027/);
    // Los botones para compartir y responder de la página no están.
    assert.equal(await pagina.locator("main button, main textarea, main .compartir").count(), 0);
    assert.match(await pagina.locator('meta[name="robots"]').getAttribute("content") ?? "", /noindex/);
    await revisar(pagina, `caso, ${nombre}`);
    await captura(pagina, `caso-${nombre}`);
    await contexto.close();
  }
});

test("un error corregido queda a la vista en la misma dirección, sin las wallets", async () => {
  const { contexto, pagina } = await abrir("/en/clean-count/5", CELULAR, { dentro: false });
  const texto = await pagina.locator("main").innerText();
  assert.match(texto, /Our mistake/);
  assert.match(texto, /3 wallets did nothing wrong\. Their 9 votes count again\./);
  assert.match(texto, /For 6 days, this page counted 3 wallets/);
  assert.doesNotMatch(texto, /rInventada/);
  await revisar(pagina, "corrección");
  await captura(pagina, "correccion");
  await contexto.close();
  for (const mala of ["/en/clean-count/99", "/en/clean-count/x"]) await (await abrir(mala, CELULAR, { dentro: false }, 404)).contexto.close();
});

test("las dos páginas caben y son accesibles en los seis idiomas", async () => {
  for (const codigo of CODIGOS) {
    for (const [ruta, nombre] of [["", "galeria"], ["/7", "caso"]] as const) {
      const { contexto, pagina } = await abrir(`/${codigo}/clean-count${ruta}`, ANGOSTO, { dentro: false });
      await revisar(pagina, `${codigo}${ruta} a 320 px`);
      if (codigo === "de" || codigo === "ja") await captura(pagina, `${nombre}-${codigo}-320`);
      await contexto.close();
    }
  }
});

test("un fan avisa de un tema en dos toques, sin escribir ni nombrar a nadie", async () => {
  const { contexto, pagina, mandados } = await abrir("/en/topic/best-dessert", CELULAR);
  const avisa = pagina.getByRole("button", { name: "See something odd? Tell the team" });
  await captura(pagina, "tema");
  await avisa.click();
  const hoja = pagina.locator("dialog[open]");
  await hoja.getByText("2 of 3 signals left this week").waitFor();
  assert.equal(await hoja.locator("textarea, input[type=text]").count(), 0);
  const manda = hoja.getByRole("button", { name: "Send signal" });
  assert.equal(await manda.isDisabled(), true, "sin elegir no se manda");
  await hoja.getByLabel("Lots of votes in a few minutes").check();
  await revisar(pagina, "hoja de la señal");
  await captura(pagina, "senal", "dialog[open]");
  await manda.click();
  await hoja.getByText("please don't accuse anyone in the Jury Room").waitFor();
  assert.deepEqual(mandados.filter((m) => m.camino === "clean-signals").map((m) => m.cuerpo), [{ topic: "best-dessert", kind: "burst" }]);
  await captura(pagina, "senal-enviada", "dialog[open]");
  await contexto.close();
});

test("quien todavía no puede avisar lee por qué, y sin sesión se le ofrece entrar", async () => {
  const con = (allowance: object, signals: MiEstado["signals"] = []): MiEstado => ({ ...ESTADO, allowance: { ...PERMISO, can: false, ...allowance } as MiEstado["allowance"], signals });
  for (const [estado, dice] of [
    [con({ why: "age", since: "2027-01-09T00:00:00Z" }), /from January 9, 2027.*7 days old/],
    [con({ why: "votes" }), /once you have a counted vote/],
    [con({ why: "used", left: 0 }), /You've sent your 3 signals for this week/],
    [con({ can: true }, [senal("best-dessert", INFO.title, "checking")]), /You already told us about this topic/],
  ] as const) {
    const { contexto, pagina } = await abrir("/en/topic/best-dessert", CELULAR, { estado });
    await pagina.getByRole("button", { name: "See something odd? Tell the team" }).click();
    const dicho = pagina.locator("dialog[open] [role=status]");
    await dicho.first().waitFor();
    assert.match(await pagina.locator("dialog[open]").innerText(), dice);
    assert.equal(await pagina.locator("dialog[open] input").count(), 0);
    await contexto.close();
  }
  const { contexto, pagina } = await abrir("/en/topic/best-dessert", CELULAR, { dentro: false });
  await pagina.getByRole("button", { name: "See something odd? Tell the team" }).click();
  await pagina.locator("dialog[open]").getByText("Connect your wallet to send a signal.").waitFor();
  await contexto.close();
});

test("en Trove cada quien lee cómo va su cuenta y en qué acabaron sus señales, sin puntaje", async () => {
  const { contexto, pagina } = await abrir("/en/trove", CELULAR);
  const caja = pagina.locator("#standing");
  await caja.getByText("All clear.").waitFor();
  assert.equal(await caja.getAttribute("open"), null, "sin aviso va cerrada");
  await caja.locator("summary").click();
  const texto = await caja.innerText();
  assert.match(texto, /5 of your votes count this season\. Every vote weighs the same\./);
  assert.match(texto, /Not counted/);
  assert.match(texto, /Confirmed\. Thank you/);
  assert.match(texto, /Not proven\. Nothing changed/);
  assert.equal(await caja.getByRole("link", { name: "See the case" }).getAttribute("href"), "/en/clean-count/7");
  await revisar(pagina, "estado de la cuenta");
  await captura(pagina, "trove-estado", "#standing");
  await pagina.goto(`${SITIO}/en/trove/trophies`, { waitUntil: "networkidle" });
  await pagina.getByRole("heading", { name: "Keen Eye" }).waitFor();
  await revisar(pagina, "sello");
  await captura(pagina, "sello", "section:has(#keen-eye-titulo)");
  await contexto.close();
});

test("la invitación dice hasta cuándo vale, qué hacer y cómo explicar un error; en Trove sale abierta", async () => {
  const { contexto, pagina } = await abrir("/en/trove", CELULAR, { sancion: INVITADA });
  const aviso = pagina.locator("#standing .invitacion");
  await aviso.waitFor({ state: "visible" });
  const texto = await aviso.innerText();
  assert.match(texto, /14 wallets, this one included/);
  assert.match(texto, /good until March 1, 2027/);
  assert.match(texto, /the trick and how many wallets there were, with no addresses/);
  assert.equal(await aviso.getByRole("link", { name: "It's a mistake: tell us why" }).getAttribute("href"), "/en/contact");
  await revisar(pagina, "invitación");
  await captura(pagina, "invitacion", "#standing");
  await contexto.close();
  // Al votar sale lo esencial, con el camino a lo demás: ahí la ve quien nunca abre el Jury Room.
  const voto = await abrir("/en/topic/best-dessert", CELULAR, { sancion: INVITADA });
  await voto.pagina.locator(".arena-list button").first().click();
  const breve = voto.pagina.locator("dialog[open] .invitacion");
  await breve.waitFor({ state: "visible" });
  assert.match(await breve.innerText(), /good until March 1, 2027/);
  assert.equal(await breve.getByRole("link").getAttribute("href"), "/en/trove#standing");
  await captura(voto.pagina, "invitacion-al-votar", "dialog[open]");
  await voto.contexto.close();
});

test("el equipo ve cada caso con lo que ayuda a decidir, y nada pasa sin su confirmación", async () => {
  const { contexto, pagina, mandados } = await abrir("/en/jury-room/moderation", ESCRITORIO, { rol: "admin" });
  const casos = pagina.locator(".casos-equipo");
  await casos.waitFor();
  const texto = await casos.innerText();
  assert.match(texto, /6 votes came in after the invitation/);
  assert.match(texto, /3 Boosts for 0\.014 XRP\. If they stop counting, the money stays in the project account\./);
  assert.match(texto, /server still needs the number of wallets/);
  assert.equal(await casos.getByRole("button", { name: "Publish the case" }).count(), 0, "sin expulsar no se publica");
  await casos.getByLabel("Reason").fill("They stopped after the invitation");
  await revisar(pagina, "moderación");
  await captura(pagina, "equipo-caso", "section:has(#granjas-titulo)");
  await captura(pagina, "equipo-senales", "section:has(#senales-fans-titulo)");
  const boton = casos.getByRole("button", { name: "They stopped: one vote per topic" });
  // Pregunta en la hoja del sitio, y el botón que sí lo hace dice lo mismo que el que se tocó.
  await boton.click();
  const pregunta = await laPregunta(pagina, "They stopped: one vote per topic");
  assert.match(await pregunta.innerText(), /The whole group will count as one person/);
  await revisar(pagina, "la pregunta antes de decidir un caso");
  await captura(pagina, "equipo-caso-pregunta", "dialog.confirm-sheet[open]");
  await decirQueNo(pagina);
  assert.equal(mandados.length, 0, "si no confirma, no se manda");
  assert.ok(await boton.evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
  await boton.click();
  await decirQueSi(pagina, "They stopped: one vote per topic");
  await casos.getByText("Done.").waitFor();
  assert.deepEqual(mandados, [{ camino: "sanctions/cases/9", cuerpo: { action: "one_vote", reason: "They stopped after the invitation", trick: "" } }]);
  await pagina.getByRole("button", { name: /^Not proven/ }).click();
  await pagina.getByText("No signals to check.").waitFor();
  await contexto.close();
});

test("publicar pide la maña y es un paso aparte de la expulsión", async () => {
  const fuera: CasoDelEquipo = { ...DEL_EQUIPO, banned_at: "2027-01-12T00:00:00Z", newcomers: [], counted: 0, topics: TEMAS };
  const { contexto, pagina, mandados } = await abrir("/en/jury-room/moderation", CELULAR, { rol: "admin", casos: [fuera] });
  await pagina.getByLabel("Which trick was it?").selectOption({ label: "The Robot Choir" });
  await revisar(pagina, "publicar");
  await captura(pagina, "equipo-publicar", "section:has(#granjas-titulo)");
  await pagina.getByRole("button", { name: "Publish the case" }).click();
  await decirQueSi(pagina, "Publish the case");
  await pagina.locator(".casos-equipo").getByText("Done.").waitFor();
  assert.deepEqual(mandados.map((m) => m.cuerpo), [{ action: "publish", reason: "", trick: "choir" }]);
  await contexto.close();
});

test("sin casos lo dice, y el pie enlaza la página", async () => {
  modo = "vacio";
  const { contexto, pagina } = await abrir("/en/clean-count", CELULAR, { dentro: false });
  // La página se refresca cada 15 segundos: la siguiente visita ya trae lo nuevo.
  await assertPronto(async () => {
    await pagina.reload({ waitUntil: "networkidle" });
    return (await pagina.locator("main").innerText()).includes("None yet.");
  });
  await pagina.locator("footer .pie-mas > summary").click();
  assert.equal(await pagina.locator("footer").getByRole("link", { name: "Clean Count" }).count(), 1);
  await revisar(pagina, "sin casos");
  await captura(pagina, "sin-casos");
  await contexto.close();
});

test("apagado, nada de esto existe: ni página, ni botón, ni pestaña, ni panel", async () => {
  modo = "apagado";
  await assertPronto(async () => (await fetch(`${SITIO}/en/clean-count`)).status === 404);
  await (await abrir("/en/clean-count/7", CELULAR, { encendido: false }, 404)).contexto.close();
  const { contexto, pagina } = await abrir("/en/topic/best-dessert", CELULAR, { encendido: false });
  assert.equal(await pagina.getByText("See something odd?").count(), 0);
  assert.equal(await pagina.locator("footer").getByRole("link", { name: "Clean Count" }).count(), 0);
  await pagina.goto(`${SITIO}/en/trove`, { waitUntil: "networkidle" });
  assert.equal(await pagina.locator("#standing").count(), 0);
  await contexto.close();
  const equipo = await abrir("/en/jury-room/moderation", ESCRITORIO, { rol: "admin", encendido: false });
  await equipo.pagina.locator("#granjas-titulo").waitFor();
  assert.equal(await equipo.pagina.locator(".casos-equipo, #senales-fans-titulo").count(), 0);
  await equipo.contexto.close();
});

async function assertPronto(listo: () => Promise<boolean>) {
  const limite = Date.now() + 40_000;
  while (!(await listo())) {
    assert.ok(Date.now() < limite, "no llegó a tiempo");
    await new Promise((r) => setTimeout(r, 500));
  }
}
