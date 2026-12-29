// Las misiones en un navegador de verdad (docs/MISIONES.md): la muestra para
// quien no ha entrado, y la estantería de quien sí, con el puente /api/forum
// contestando desde aquí, sin lector ni base.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { muestra, type Misiones, type Pieza } from "../lib/misiones/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3197;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };

const CAPTURAS = process.env.CAPTURAS;
async function captura(p: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.screenshot({ path: `${CAPTURAS}/mi-pagina-${nombre}.png`, scale: "css" });
}

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const RANKING = { galaxy: "languages", galaxy_name: "Languages", topic: "best-programming-language", title: "What is the best programming language?" };

function estanteria(): Misiones {
  const cambios: Partial<Record<string, Partial<Pieza>>> = {
    evolve: { stage: 4, steps: 20, waiting: 7, next: { stage: 5, at: 21, missing: 1 }, reached: [{ stage: 4, at: "2026-12-20T00:00:00Z", topic: RANKING }] },
    arrive: { stage: 1, steps: 9, ready: true, next: { stage: 2, at: 9, missing: 0 }, reached: [{ stage: 1, at: "2026-12-19T00:00:00Z", topic: RANKING }] },
    climb: { stage: 0, steps: 0, next: { stage: 1, at: 1, missing: 1 } },
    cook: { stage: 5, steps: 10 },
  };
  return {
    pieces: muestra().map((p) => ({ ...p, state: p.state === "soon" ? "soon" : "locked", stage: 0, steps: 0,
      ...(cambios[p.piece] ? { state: "open" as const, ...cambios[p.piece] } : {}) })),
    party: { starts_at: "2027-02-22T00:00:00Z", ends_at: "2027-03-01T00:00:00Z", on: false },
    season_ends_at: "2027-06-01T00:00:00Z",
    stamps: [{ ...RANKING, first_vote: "2026-12-05T00:00:00Z", last_vote: "2026-12-05T00:00:00Z", votes: 1, candidate: "python", name: "Python", season: 1 }],
    seasons: [{ season: 1, closed: "2027-03-01", ends_at: "2027-03-01T00:00:00Z", topics: 12, votes: 15, shelf: { evolve: 5 } }],
    banned: false,
  };
}

let servidor: ChildProcess | null = null;
let salida = "";
let navegador: Browser | null = null;

async function abrir(ruta: string, opciones: BrowserContextOptions, dentro: { oculto?: boolean } | null) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "en" });
  await contexto.route("**/api/forum/**", async (route) => {
    const camino = new URL(route.request().url()).pathname.replace("/api/forum/", "");
    if (camino === "me") {
      return route.fulfill({ json: { member: dentro && { address: YO, role: "fan", muted_until: null, nickname: "Violet Axolotl", age: "adult", votes_hidden: Boolean(dentro.oculto) } } });
    }
    if (camino === "account/missions" && dentro) return route.fulfill({ json: estanteria() });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  await contexto.addInitScript(([quien]) => {
    localStorage.setItem("vr_medicion", "no");
    // En la visita pasada el gatito iba en papel.
    if (!sessionStorage.getItem(`vr-misiones:${quien}`)) localStorage.setItem(`vr-misiones:${quien}`, JSON.stringify({ evolve: 2, arrive: 1, cook: 5 }));
  }, [YO]);
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200);
  return pagina;
}

async function cumple(pagina: Page, donde: string) {
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

before(async () => {
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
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

test("sin entrar se ven las catorce piezas en boceto, y nada dice en qué se convierten", async () => {
  const pagina = await abrir("/en/trove/missions", ESCRITORIO, null);
  assert.equal(await pagina.locator(".mision").count(), 14);
  // Todas a lápiz: lo único que no es secreto. Ya no hay etapas que elegir.
  assert.equal(await pagina.locator('.mision .mision-dibujo[data-aspecto="1"]').count(), 14);
  assert.equal(await pagina.getByRole("radio").count(), 0);
  assert.ok(await pagina.getByText("What each piece turns into is a secret. You find out by playing.").first().isVisible());
  assert.doesNotMatch(await pagina.locator("main").innerText(), /\bof \d|\bsteps? to [A-Z]|\bstage \d|\b(Sketch|Paper|Alive)\b/);
  // Una muestra no se comparte: no es de nadie.
  assert.equal(await pagina.locator(".mision .compartir-boton").count(), 0);
  // Siguen siendo catorce, y la que hoy no se puede empezar lo dice: por qué está cerrada y qué la abre.
  const cerrada = pagina.locator('.mision[data-estado="soon"]');
  assert.equal(await cerrada.count(), 1);
  assert.ok(await cerrada.locator(".mision-cerrada").getByText("Closed for now").isVisible());
  assert.match(await cerrada.innerText(), /It's closed because how that counts isn't decided yet\. It opens once it is\./);
  assert.match(await pagina.locator("main").innerText(), /Fourteen pieces start as a sketch/);
  await cumple(pagina, "la muestra");
});

test("la estantería dice qué creció y qué tan cerca está el cambio, sin números ni etapas por venir", async () => {
  const pagina = await abrir("/en/trove/missions", ESCRITORIO, {});
  const gatito = pagina.locator(".mision").first();
  // Cuántas formas lleva, nunca de cuántas; y una pista en lugar de la cuenta de pasos.
  await gatito.getByText("4th form").waitFor();
  assert.ok(await gatito.getByText("It's about to change!").isVisible());
  assert.equal(await gatito.locator(".mision-peldanos i[data-hecho]").count(), 4);
  assert.equal(await gatito.locator(".mision-peldanos i[data-misterio]").count(), 1);
  assert.ok(await gatito.getByText("7 more steps come in over the next few days.").isVisible());
  assert.ok(await gatito.getByText("It grew!").isVisible());
  // La que ya ganó su siguiente forma y espera su semana lo dice, sin decir en qué se convierte.
  assert.equal(await pagina.getByText("Its next form is already yours.").count(), 1);
  assert.ok(await pagina.getByText("Since your last visit, this grew: The kitten.").isVisible());
  assert.ok(await pagina.getByText("Opens once the mountain has grown a bit more.").isVisible());
  // La estufa llegó a su última etapa: lo dice, y ya no le late ningún peldaño.
  const estufa = pagina.locator(".mision[data-completa]");
  assert.equal(await estufa.count(), 1);
  assert.ok(await estufa.getByText("Finished!").isVisible());
  assert.equal(await estufa.locator(".mision-peldanos i[data-misterio]").count(), 0);
  assert.doesNotMatch(await pagina.locator(".arbol").innerText(), /\bof \d|\bsteps? to [A-Z]|\bstage \d|\b(Sketch|Paper|Alive)\b/);
  assert.equal(await pagina.locator(".arbol progress").count(), 0);
  // Abierta y sin empezar no se comparte; las que ya tienen etapa, sí.
  assert.equal(await pagina.locator(".mision .compartir-boton").count(), 3);
  // La estantería va arriba, con las catorce y la más cercana a cambiar.
  assert.equal(await pagina.locator(".estanteria .repisas li").count(), 14);
  assert.ok(await pagina.getByText("Closest to changing:").isVisible());
  await cumple(pagina, "la estantería");
});

test("el enlace de una pieza lleva a su tema; con el voto oculto, a las misiones", async () => {
  const enlace = async (oculto: boolean) => {
    const pagina = await abrir("/en/trove/missions", ESCRITORIO, { oculto });
    await pagina.getByRole("button", { name: "Share: the kitten" }).click();
    const tarjeta = await pagina.locator("dialog[open] a[download]").getAttribute("href");
    assert.equal(tarjeta, "/api/forum/missions/evolve/image?lang=en");
    return decodeURIComponent(await pagina.locator('dialog[open] a[data-red="whatsapp"]').getAttribute("href") ?? "");
  };
  const abierto = await enlace(false);
  assert.match(abierto, /\/en\/topic\/best-programming-language\?piece=evolve&via=whatsapp$/);
  assert.match(abierto, /The kitten on my shelf just changed/);
  assert.doesNotMatch(abierto, new RegExp(YO));
  const oculto = await enlace(true);
  assert.match(oculto, /\/en\/trove\/missions\?piece=evolve&via=whatsapp$/);
  assert.doesNotMatch(oculto, /languages/);
});

test("en el celular cabe, y es una pestaña de Trove", async () => {
  const pagina = await abrir("/es/trove/missions", CELULAR, {});
  await captura(pagina, "misiones");
  await cumple(pagina, "las misiones en el celular");
  const pestanas = pagina.getByRole("navigation", { name: "Trove" });
  assert.deepEqual(await pestanas.getByRole("link").allInnerTexts(), ["Votos", "Misiones", "Trofeos", "Comentarios"]);
  assert.equal(await pestanas.locator('[aria-current="page"]').innerText(), "Misiones");
  assert.ok(await pagina.locator(".mi-pagina").getByText("Violet Axolotl").isVisible());
  // Van de dos en dos, parejas, y se tocan bien.
  const cajas = await Promise.all((await pestanas.getByRole("link").all()).map((x) => x.boundingBox()));
  assert.ok(cajas.every((c) => c!.height >= 43.5 && Math.abs(c!.width - cajas[0]!.width) < 1), JSON.stringify(cajas));
  assert.equal(new Set(cajas.map((c) => Math.round(c!.y))).size, 2, JSON.stringify(cajas));
  await pestanas.getByRole("link", { name: "Trofeos" }).click();
  await pagina.waitForURL(/\/es\/trove\/trophies$/);
  await pagina.getByRole("heading", { level: 1, name: "Trofeos" }).waitFor();
  await pagina.locator(".sellos li").first().waitFor();
  await captura(pagina, "trofeos");
});

test("la dirección de antes lleva para siempre a su pestaña, con lo que traía", async () => {
  for (const [vieja, nueva] of [["/en/missions", "/en/trove/missions"], ["/missions?piece=evolve", "/trove/missions?piece=evolve"]]) {
    const res = await fetch(`${SITIO}${vieja}`, { redirect: "manual" });
    assert.equal(res.status, 308, vieja);
    assert.equal(new URL(res.headers.get("location")!, SITIO).pathname + new URL(res.headers.get("location")!, SITIO).search, nueva);
  }
});

test("los trofeos: el sello de cada temporada y el de cada tema; sin entrar, cómo tenerlos", async () => {
  const dentro = await abrir("/en/trove/trophies", CELULAR, {});
  assert.ok(await dentro.getByRole("button", { name: "Share the shelf from season 1" }).isVisible());
  assert.equal(await dentro.locator(".sellos li").count(), 1);
  assert.ok(await dentro.getByText("Your favorite: Python").isVisible());
  await cumple(dentro, "los trofeos en el celular");
  const fuera = await abrir("/en/trove/trophies", CELULAR, null);
  await fuera.getByText("Connect your wallet to see your trophies.").waitFor();
  assert.equal(await fuera.locator(".sellos").count(), 0);
  await captura(fuera, "trofeos-sin-entrar");
  await cumple(fuera, "los trofeos sin entrar");
  // La de votos solo habla de los votos.
  const votos = await abrir("/en/trove", CELULAR, {});
  assert.equal(await votos.locator(".repisas, .sellos-temporada").count(), 0);
});
