// Las misiones en un navegador de verdad (docs/MISIONES.md): la muestra para
// quien no ha entrado, y la estantería de quien sí, con el puente /api/forum
// contestando desde aquí, sin lector ni base.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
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

const YO = "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX";
const RANKING = { community: "languages", community_name: "Languages", ranking: "best-programming-language", title: "What is the best programming language?" };

function estanteria(): Misiones {
  const cambios: Partial<Record<string, Partial<Pieza>>> = {
    evolve: { stage: 4, steps: 10, waiting: 7, next: { stage: 5, at: 11, missing: 1 }, reached: [{ stage: 4, at: "2026-12-20T00:00:00Z", ranking: RANKING }] },
    arrive: { stage: 1, steps: 4, next: { stage: 2, at: 5, missing: 1 }, reached: [{ stage: 1, at: "2026-12-19T00:00:00Z", ranking: RANKING }] },
    climb: { stage: 0, steps: 0, next: { stage: 1, at: 1, missing: 1 } },
    cook: { stage: 5, steps: 10 },
  };
  return {
    pieces: muestra().map((p) => ({ ...p, state: p.state === "soon" ? "soon" : "locked", stage: 0, steps: 0,
      ...(cambios[p.piece] ? { state: "open" as const, ...cambios[p.piece] } : {}) })),
    party: { starts_at: "2027-02-22T00:00:00Z", ends_at: "2027-03-01T00:00:00Z", on: false },
    season_ends_at: "2027-06-01T00:00:00Z",
    stamps: [{ ...RANKING, first_vote: "2026-12-05T00:00:00Z", last_vote: "2026-12-05T00:00:00Z", votes: 1, candidate: "python", name: "Python", season: 1 }],
    seasons: [{ season: 1, closed: "2027-03-01", ends_at: "2027-03-01T00:00:00Z", rankings: 12, votes: 15, shelf: { evolve: 5 } }],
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

test("sin entrar se ven las trece piezas en boceto, y nada dice en qué se convierten", async () => {
  const pagina = await abrir("/en/missions", ESCRITORIO, null);
  assert.equal(await pagina.locator(".mision").count(), 13);
  // Todas a lápiz: lo único que no es secreto. Ya no hay etapas que elegir.
  assert.equal(await pagina.locator('.mision .mision-dibujo[data-aspecto="1"]').count(), 13);
  assert.equal(await pagina.getByRole("radio").count(), 0);
  assert.ok(await pagina.getByText("What each piece turns into is a secret. You find out by playing.").first().isVisible());
  assert.doesNotMatch(await pagina.locator("main").innerText(), /\bof \d|\bsteps? to [A-Z]|\bstage \d|\b(Sketch|Paper|Alive)\b/);
  // Una muestra no se comparte: no es de nadie.
  assert.equal(await pagina.locator(".mision .compartir-boton").count(), 0);
  await cumple(pagina, "la muestra");
});

test("la estantería dice qué creció y qué tan cerca está el cambio, sin números ni etapas por venir", async () => {
  const pagina = await abrir("/en/missions", ESCRITORIO, {});
  const gatito = pagina.locator(".mision").first();
  // Cuántas formas lleva, nunca de cuántas; y una pista en lugar de la cuenta de pasos.
  await gatito.getByText("4th form").waitFor();
  assert.ok(await gatito.getByText("It's about to change!").isVisible());
  assert.equal(await gatito.locator(".mision-peldanos i[data-hecho]").count(), 4);
  assert.equal(await gatito.locator(".mision-peldanos i[data-misterio]").count(), 1);
  assert.ok(await gatito.getByText("7 more steps come in over the next few days.").isVisible());
  assert.ok(await gatito.getByText("It grew!").isVisible());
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
  assert.ok(await pagina.getByRole("button", { name: "Share the shelf from season 1" }).isVisible());
  await cumple(pagina, "la estantería");
});

test("el enlace de una pieza lleva a su ranking; con el voto oculto, a las misiones", async () => {
  const enlace = async (oculto: boolean) => {
    const pagina = await abrir("/en/missions", ESCRITORIO, { oculto });
    await pagina.getByRole("button", { name: "Share: the kitten" }).click();
    const tarjeta = await pagina.locator("dialog[open] a[download]").getAttribute("href");
    assert.equal(tarjeta, "/api/forum/missions/evolve/image?lang=en");
    return decodeURIComponent(await pagina.locator('dialog[open] a[data-red="whatsapp"]').getAttribute("href") ?? "");
  };
  const abierto = await enlace(false);
  assert.match(abierto, /\/en\/r\/languages\/best-programming-language\?piece=evolve&via=whatsapp$/);
  assert.match(abierto, /The kitten on my shelf just changed/);
  assert.doesNotMatch(abierto, new RegExp(YO));
  const oculto = await enlace(true);
  assert.match(oculto, /\/en\/missions\?piece=evolve&via=whatsapp$/);
  assert.doesNotMatch(oculto, /languages/);
});

test("en el celular cabe, y la estantería corta sale en Mis votos solo con la sesión", async () => {
  await cumple(await abrir("/es/missions", CELULAR, {}), "las misiones en el celular");
  const dentro = await abrir("/en/my-votes", CELULAR, {});
  await dentro.getByRole("heading", { name: "Your shelf" }).waitFor();
  assert.equal(await dentro.locator(".repisas li").count(), 13);
  assert.ok(await dentro.getByText("Closest to changing:").isVisible());
  await cumple(dentro, "Mis votos en el celular");
  const fuera = await abrir("/en/my-votes", CELULAR, null);
  assert.equal(await fuera.locator(".repisas").count(), 0);
});
