// El perfil público y los retos en un navegador de verdad (docs/RETOS_Y_PERFIL.md): los
// interruptores de la cuenta, la página de un fan según quien mira, retar después de votar, el
// enlace que abre el amigo, mandar la respuesta y el aviso en Trove. Corre contra el sitio
// compilado con un lector de mentira; los votos son de práctica y el puente /api/forum
// contesta desde aquí. En GitHub guarda capturas (CAPTURAS).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import {
  CODIGO_DEL_PERFIL, CODIGO_DEL_RETO, CODIGOS_POR_FRASE, miPerfilDePrueba, miRetoDePrueba, misRetosDePrueba, perfilDePrueba, retoDePrueba, YO,
} from "../lib/retosDePrueba.ts";
import { fraseDelReto, imagenDelReto, type MiPerfil, type MisRetos, type Reto } from "../lib/social.ts";
import { decirQueNo, decirQueSi, laPregunta } from "./confirmar.ts";
import { abrirMenu } from "./menu.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3347;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const celular = (width = 390): BrowserContextOptions => ({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
const CAPTURAS = process.env.CAPTURAS;
const PERFIL = `/fan/${CODIGO_DEL_PERFIL}`, RETO = `/challenge/${CODIGO_DEL_RETO}`;
const T = DICCIONARIOS.es.social;
const FRASE = T.nombres.retos[fraseDelReto(CODIGO_DEL_RETO)];
const retoQuePide = (camino: string) => {
  const code = [CODIGO_DEL_RETO, ...CODIGOS_POR_FRASE].find((c) => camino.endsWith(`challenges/${c}`));
  return code ? retoDePrueba({ code }) : null;
};

async function captura(p: Page, nombre: string, fullPage = false) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${CAPTURAS}/retos-${nombre}.png`, scale: "css", fullPage });
}

let servidor: ChildProcess | null = null;
let lector: Server | null = null;
let salida = "";
let navegador: Browser | null = null;

type Mundo = {
  dentro?: boolean; oculto?: boolean; edad?: "adult" | "teen"; encendido?: boolean;
  perfil?: MiPerfil; retos?: MisRetos; reto?: Reto;
};
type Pedido = { metodo: string; camino: string; cuerpo: Record<string, unknown> | null };

async function visita(ruta: string, opciones: BrowserContextOptions, mundo: Mundo = {}) {
  const contexto = await navegador!.newContext({ ...opciones, locale: "es-MX" });
  const pedidos: Pedido[] = [];
  const yo = { address: YO, role: "fan", muted_until: null, nickname: "Amber Fox", age: mundo.edad ?? "adult", votes_hidden: Boolean(mundo.oculto) };
  let perfil = mundo.perfil ?? miPerfilDePrueba();
  let retos: MisRetos = mundo.retos ?? { available: true, challenges: [], answers_at: null };
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    const metodo = pedido.method();
    const cuerpo = (metodo === "POST" ? pedido.postDataJSON() : null) as Pedido["cuerpo"];
    pedidos.push({ metodo, camino, cuerpo });
    const da = (json: unknown) => route.fulfill({ json: json as object });
    const no = (status: number, error: string) => route.fulfill({ status, json: { error, detail: "" } });
    const dentro = mundo.dentro ?? true;
    if (camino === "me") return da({ member: dentro ? yo : null, account: { max_tastes: 3, fan_ranking: true }, social: mundo.encendido ?? true });
    if (!dentro) return no(404, "not_found");
    if (camino === "account/votes-hidden") {
      yo.votes_hidden = Boolean(cuerpo?.hidden);
      if (yo.votes_hidden) { perfil = { ...perfil, parts: { ...perfil.parts, seasons: false, shelf: false, votes: false } }; retos = { ...retos, challenges: [], answers_at: null }; }
      return da({ member: yo });
    }
    if (camino === "account/profile") {
      if (cuerpo && "part" in cuerpo) perfil = { ...perfil, parts: { ...perfil.parts, [String(cuerpo.part)]: Boolean(cuerpo.on) } };
      else if (cuerpo) perfil = cuerpo.open ? miPerfilDePrueba({ open: true, code: CODIGO_DEL_PERFIL }) : miPerfilDePrueba();
      return da({ ...perfil, votes_hidden: yo.votes_hidden });
    }
    if (camino === "account/challenges") {
      if (metodo === "GET") return da(retos);
      if (yo.votes_hidden && !cuerpo?.show_anyway) return no(409, "votes_hidden");
      const nuevo = miRetoDePrueba();
      retos = { ...retos, challenges: [nuevo, ...retos.challenges] };
      return da(nuevo);
    }
    if (camino.startsWith("account/challenges/") && metodo === "DELETE") {
      retos = { ...retos, challenges: retos.challenges.filter((r) => !camino.endsWith(r.code)) };
      return da({ ok: true });
    }
    if (camino === `profiles/${CODIGO_DEL_PERFIL}`) return da(perfilDePrueba(true));
    if (retoQuePide(camino) && metodo === "GET") return da(mundo.reto ?? retoQuePide(camino));
    if (camino === `challenges/${CODIGO_DEL_RETO}/answer`) {
      if (metodo === "DELETE") return da({ ok: true });
      if (yo.votes_hidden && !cuerpo?.show_anyway) return no(409, "votes_hidden");
      return da(retoDePrueba({ answer: { candidate: "merlin", name: "Merlin", together: true } }));
    }
    return no(404, "not_found");
  });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(String(e)));
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, ruta);
  const mandados = (camino: string) => pedidos.filter((p) => p.camino === camino && p.metodo !== "GET").map((p) => p.cuerpo ?? p.metodo);
  return { contexto, pagina, errores, pedidos, mandados };
}

async function cumple(p: Page, contexto: string, donde?: string) {
  await p.waitForFunction(() => document.title.length > 0);
  const axe = new AxeBuilder({ page: p }).withTags(ETIQUETAS);
  const r = await (donde ? axe.include(donde) : axe).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], contexto);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${contexto} se sale ${sobra} px de lado`);
}

const hoja = (p: Page) => p.locator("dialog.sheet[open]");
const cuenta = async (p: Page) => {
  await abrirMenu(p);
  await p.locator(".account-chip").click();
  await hoja(p).waitFor();
  return hoja(p);
};

/** Vota de práctica desde la hoja ya abierta y espera a "lo que sigue". */
async function votar(p: Page) {
  const conectar = hoja(p).locator(".choices > button");
  if (await conectar.count()) await conectar.first().click();
  await hoja(p).locator("ul.choices button").first().click();
  await hoja(p).locator(".sigue").waitFor({ timeout: 15_000 });
}

before(async () => {
  lector = createServer((req, res) => {
    const camino = (req.url ?? "").split("?")[0];
    const da = camino === `/jury-room/profiles/${CODIGO_DEL_PERFIL}` ? perfilDePrueba() : retoQuePide(camino);
    // A lo demás no responde: la página usa sus datos de ejemplo, como en las otras pruebas.
    res.writeHead(da ? 200 : 503, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
    res.end(JSON.stringify(da ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => lector!.listen(0, "127.0.0.1", listo));
  const direccion = `http://127.0.0.1:${(lector.address() as AddressInfo).port}`;
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, INDEXER_URL: direccion, NEXT_PUBLIC_INDEXER_URL: direccion, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en/help`)).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => { await navegador?.close(); servidor?.kill(); lector?.close(); });

test("la página pública nace cerrada, y cada parte se prende por separado", async () => {
  const { contexto, pagina, errores, mandados } = await visita("/es/fans", celular());
  try {
    const h = await cuenta(pagina);
    const abrir = h.getByRole("switch", { name: T.cuenta.titulo });
    await abrir.waitFor();
    assert.equal(await abrir.getAttribute("aria-checked"), "false");
    assert.equal(await h.locator(".mi-perfil-partes").count(), 0);
    await abrir.click();
    await h.getByText(T.cuenta.abierta).waitFor();
    const partes = h.locator(".mi-perfil-partes [role=switch]");
    assert.equal(await partes.count(), 4);
    for (const parte of await partes.all()) assert.equal(await parte.getAttribute("aria-checked"), "false", "todas nacen apagadas");
    await h.getByRole("switch", { name: T.cuenta.partes.jury.titulo }).click();
    await h.getByText(T.cuenta.prendida).waitFor();
    await h.getByRole("switch", { name: T.cuenta.partes.votes.titulo }).click();
    await h.locator(".mi-perfil-partes [aria-checked=true]").nth(1).waitFor();
    assert.deepEqual(mandados("account/profile"), [{ open: true }, { part: "jury", on: true }, { part: "votes", on: true }]);
    assert.equal(await h.getByRole("link", { name: T.cuenta.ver }).getAttribute("href"), `/es${PERFIL}`);
    await abrir.scrollIntoViewIfNeeded();
    await h.locator(".mi-perfil").evaluate((e) => e.scrollIntoView({ block: "start" }));
    await captura(pagina, "01-cuenta-interruptores");
    await cumple(pagina, "los interruptores", "dialog.sheet[open]");

    // Ocultar los votos apaga lo que sale de ellos y avisa antes.
    const oculto = h.getByRole("switch", { name: DICCIONARIOS.es.cuenta.oculto.titulo });
    await h.getByText(T.cuenta.alOcultar).waitFor();
    await oculto.click();
    await h.locator(".mi-perfil-partes [aria-disabled=true]").nth(2).waitFor();
    // El bloqueo llega antes que la respuesta con la que se apagan: se espera a que quede una sola prendida.
    await h.locator(".mi-perfil-partes [aria-checked=true]").nth(1).waitFor({ state: "detached" });
    assert.equal(await h.getByRole("switch", { name: T.cuenta.partes.votes.titulo }).getAttribute("aria-checked"), "false");
    assert.equal(await h.getByRole("switch", { name: T.cuenta.partes.jury.titulo }).getAttribute("aria-checked"), "true");
    await h.getByRole("switch", { name: T.cuenta.partes.votes.titulo }).click({ force: true });
    assert.equal(mandados("account/profile").length, 3, "con los votos ocultos no se manda nada");
    await h.locator(".mi-perfil").evaluate((e) => e.scrollIntoView({ block: "start" }));
    await captura(pagina, "02-cuenta-con-votos-ocultos");

    await abrir.click();
    await h.getByText(T.cuenta.cerrada).waitFor();
    assert.equal(await h.locator(".mi-perfil-partes").count(), 0);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

for (const [nombre, mundo] of [["apagado", { encendido: false }], ["de 13 a 17 años", { edad: "teen" as const }]] as const) {
  test(`${nombre}: la cuenta, el voto y Trove se quedan como estaban, y no se pide nada`, async () => {
    const { contexto, pagina, pedidos } = await visita("/es/topic/most-powerful?vote=merlin", celular(), mundo);
    try {
      await hoja(pagina).waitFor();
      await votar(pagina);
      assert.equal(await pagina.locator(".reta, .reto-caja").count(), 0);
      await pagina.goto(`${SITIO}/es/trove`, { waitUntil: "networkidle" });
      const h = await cuenta(pagina);
      await h.getByRole("switch").first().waitFor();
      assert.equal(await h.getByText(T.cuenta.titulo).count(), 0);
      assert.equal(await h.getByText(T.cuenta.alOcultar).count(), 0);
      assert.deepEqual(pedidos.filter((p) => /profile|challenge/.test(p.camino)), []);
    } finally {
      await contexto.close();
    }
  });
}

test("la página de un fan: en sombra para quien no ha entrado, con las formas que ya alcanzó para quien sí", async () => {
  const fuera = await visita(`/es${PERFIL}`, celular(), { dentro: false });
  try {
    assert.equal(await fuera.pagina.locator(".repisas [data-velada]").count(), 5);
    await fuera.pagina.getByText(T.pagina.estanteria.entra("Violet Axolotl")).waitFor();
    await captura(fuera.pagina, "03-perfil-celular", true);
    await cumple(fuera.pagina, "el perfil en el celular");
    assert.ok(!(await fuera.pagina.content()).includes("rAlguien"));
    assert.deepEqual(fuera.errores, []);
  } finally {
    await fuera.contexto.close();
  }
  const dentro = await visita(`/es${PERFIL}`, ESCRITORIO);
  try {
    await dentro.pagina.getByText(DICCIONARIOS.es.misiones.pieza.forma(3), { exact: true }).waitFor();
    assert.equal(await dentro.pagina.locator(".repisas [data-velada]").count(), 2);
    await dentro.pagina.getByText(T.pagina.estanteria.nota("Violet Axolotl")).waitFor();
    await captura(dentro.pagina, "04-perfil-computadora", true);
    await cumple(dentro.pagina, "el perfil en la computadora");
    assert.deepEqual(dentro.errores, []);
  } finally {
    await dentro.contexto.close();
  }
});

test("retar a un amigo después de votar: primero dice qué se va a ver, luego da el enlace", async () => {
  const { contexto, pagina, errores, mandados } = await visita("/es/topic/most-powerful?vote=merlin", celular());
  try {
    await hoja(pagina).waitFor();
    await votar(pagina);
    await hoja(pagina).locator(".sigue-mas > summary").click(); // retar espera detrás de "Más"
    await hoja(pagina).getByRole("button", { name: T.crear.boton }).click();
    const caja = hoja(pagina).locator(".reto-caja");
    await caja.getByText("Merlin").first().waitFor();
    assert.deepEqual(mandados("account/challenges"), [], "leer el aviso no crea nada");
    assert.equal(await caja.locator(".reto-nombre").innerText(), T.crear.boton, "sin enlace todavía no hay frase");
    await caja.scrollIntoViewIfNeeded();
    await captura(pagina, "05-retar-aviso");
    await cumple(pagina, "el aviso antes de retar", "dialog.sheet[open]");
    await caja.getByRole("button", { name: T.crear.si }).click();
    await caja.getByText(T.crear.listo).waitFor();
    assert.equal(await caja.locator(".reto-nombre").innerText(), FRASE);
    assert.deepEqual(mandados("account/challenges"), [{ topic: "most-powerful", show_anyway: false }]);
    await caja.scrollIntoViewIfNeeded();
    await captura(pagina, "06-reto-listo");
    await cumple(pagina, "el reto listo", "dialog.sheet[open]");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("con los votos ocultos el aviso es otro, y hace falta un sí para ese voto", async () => {
  const { contexto, pagina, mandados } = await visita("/es/topic/most-powerful?vote=merlin", celular(), { oculto: true });
  try {
    await hoja(pagina).waitFor();
    await votar(pagina);
    await hoja(pagina).locator(".sigue-mas > summary").click(); // retar espera detrás de "Más"
    await hoja(pagina).getByRole("button", { name: T.crear.boton }).click();
    const caja = hoja(pagina).locator(".reto-caja");
    await caja.locator(".reto-aviso").waitFor();
    assert.equal(await caja.getByRole("button", { name: T.crear.si, exact: true }).count(), 0);
    await caja.scrollIntoViewIfNeeded();
    await captura(pagina, "07-retar-con-votos-ocultos");
    await caja.getByRole("button", { name: T.crear.no }).click();
    assert.deepEqual(mandados("account/challenges"), []);
    await hoja(pagina).getByRole("button", { name: T.crear.boton }).click();
    await caja.getByRole("button", { name: T.crear.siOculto }).click();
    await caja.getByText(T.crear.listo).waitFor();
    assert.deepEqual(mandados("account/challenges"), [{ topic: "most-powerful", show_anyway: true }]);
  } finally {
    await contexto.close();
  }
});

test("el amigo abre el reto, vota como siempre y solo entonces decide si manda su respuesta", async () => {
  const { contexto, pagina, errores, mandados } = await visita(`/es${RETO}`, celular());
  try {
    await captura(pagina, "08-el-amigo-abre-el-reto");
    assert.equal(await pagina.locator(".reto-quien p").innerText(), T.enlace.voto("Violet Axolotl"));
    assert.equal(await pagina.locator('meta[property="og:description"]').getAttribute("content"), T.enlace.descripcion("Merlin", retoDePrueba({}).title));
    await cumple(pagina, "el enlace del reto");
    await pagina.getByRole("link", { name: T.enlace.contigo("Merlin") }).click();
    await pagina.waitForURL(/\/es\/topic\/most-powerful/);
    await hoja(pagina).waitFor();
    await votar(pagina);
    const caja = hoja(pagina).locator(".sigue .reto-caja").first();
    await caja.getByRole("button", { name: T.responder.enviar }).waitFor();
    assert.deepEqual(mandados(`challenges/${CODIGO_DEL_RETO}/answer`), [], "votar no manda nada solo");
    await caja.scrollIntoViewIfNeeded();
    await captura(pagina, "09-mandar-mi-respuesta");
    await cumple(pagina, "mandar la respuesta", "dialog.sheet[open]");
    await caja.getByRole("button", { name: T.responder.enviar }).click();
    await hoja(pagina).getByText(T.enlace.juntos).waitFor();
    assert.deepEqual(mandados(`challenges/${CODIGO_DEL_RETO}/answer`), [{ show_anyway: false }]);
    assert.equal(await pagina.evaluate(() => localStorage.getItem("vr-reto-abierto")), "[]", "ya contestado, se olvida");
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("quien ya contestó ve si coincidieron, y puede quitar su respuesta", async () => {
  const { contexto, pagina, mandados } = await visita(`/es${RETO}`, celular(), {
    reto: retoDePrueba({ answer: { candidate: "faust", name: "Faust", together: false } }),
  });
  try {
    await pagina.getByText(T.enlace.distintos("Violet Axolotl", "Faust")).waitFor();
    await captura(pagina, "10-no-coincidieron");
    await cumple(pagina, "el resultado");
    // Quitar la respuesta la borra: pregunta antes, y sin el sí no se manda nada.
    const quitar = pagina.getByRole("button", { name: T.enlace.quitar });
    await quitar.click();
    const pregunta = await laPregunta(pagina, T.enlace.quitar);
    assert.ok((await pregunta.innerText()).includes(DICCIONARIOS.es.confirmar.respuesta), "la hoja no dice qué pasa");
    await cumple(pagina, "la pregunta antes de quitar la respuesta", "dialog.confirm-sheet[open]");
    await captura(pagina, "10b-pregunta-antes-de-quitar");
    await decirQueNo(pagina);
    assert.deepEqual(mandados(`challenges/${CODIGO_DEL_RETO}/answer`), [], "decir que no la borró");
    assert.ok(await quitar.evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
    await quitar.click();
    await decirQueSi(pagina, T.enlace.quitar);
    await pagina.getByText(T.enlace.quitada).waitFor();
    assert.deepEqual(mandados(`challenges/${CODIGO_DEL_RETO}/answer`), ["DELETE"]);
  } finally {
    await contexto.close();
  }
});

test("a quien retó le avisa el botón de Trove, y su lista dice quién contestó", async () => {
  const { contexto, pagina, errores, mandados } = await visita("/es/fans", celular(), { retos: misRetosDePrueba() });
  try {
    await pagina.locator(".trove-del-celular .punto-de-reto").waitFor();
    assert.match((await pagina.locator(".trove-del-celular").getAttribute("aria-label"))!, /^Trove.*2/);
    await captura(pagina, "11-aviso-en-la-cabecera");
    await pagina.locator(".trove-del-celular").click();
    await pagina.waitForURL(/\/es\/trove$/);
    const aviso = pagina.locator(".aviso-de-retos");
    await aviso.waitFor();
    await captura(pagina, "12-aviso-en-trove");
    await aviso.getByRole("link").click();
    const lista = pagina.locator("#challenges");
    await lista.getByText("Copper Otter").waitFor();
    await lista.scrollIntoViewIfNeeded();
    await pagina.locator(".punto-de-reto").waitFor({ state: "detached" }); // al verla, el aviso se quita
    assert.equal(await lista.locator(".mi-dicho-nueva").count(), 2, "lo nuevo sigue marcado mientras se lee");
    await captura(pagina, "13-tus-retos");
    await cumple(pagina, "la lista de retos");
    // Cancelar el reto pregunta en la hoja del sitio; como la acción ya se llama "cancelar", el otro botón dice otra cosa.
    await lista.getByRole("button", { name: T.mios.cancelar }).first().click();
    const pregunta = await laPregunta(pagina, T.mios.cancelar);
    assert.equal(await pregunta.locator("button.secondary").innerText(), DICCIONARIOS.es.confirmar.conservar);
    await decirQueSi(pagina);
    await lista.getByText("Copper Otter").waitFor({ state: "detached" });
    assert.deepEqual(mandados(`account/challenges/${CODIGO_DEL_RETO}`), ["DELETE"]);
    assert.deepEqual(errores, []);
  } finally {
    await contexto.close();
  }
});

test("el amigo lee la frase de ese reto, con sesión y sin ella, y nada la cambia", async () => {
  const t = DICCIONARIOS.en.social;
  for (const [i, code] of CODIGOS_POR_FRASE.entries()) {
    for (const dentro of [false, true]) {
      const { contexto, pagina, errores } = await visita(`/en/challenge/${code}`, celular(), { dentro });
      try {
        const frase = pagina.locator(".reto-pagina .reto-nombre");
        assert.equal(await frase.innerText(), t.nombres.retos[i]);
        assert.ok((await pagina.title()).includes(t.nombres.retos[i]), await pagina.title());
        if (!dentro) await captura(pagina, `15-en-frase-${i + 1}`);
        await pagina.reload({ waitUntil: "networkidle" });
        assert.equal(await frase.innerText(), t.nombres.retos[i]);
        assert.deepEqual(errores, []);
      } finally {
        await contexto.close();
      }
    }
    if (CAPTURAS) {
      const imagen = await fetch(`${SITIO}/en${imagenDelReto({ code, topic: "most-powerful", candidate: "merlin" })}`);
      writeFileSync(`${CAPTURAS}/retos-16-en-imagen-${i + 1}.png`, Buffer.from(await imagen.arrayBuffer()));
    }
  }
});

test("la página de un fan se llama voterTrove", async () => {
  const { contexto, pagina } = await visita(`/en${PERFIL}`, celular(), { dentro: false });
  try {
    assert.equal(await pagina.locator(".perfil-nombre").innerText(), "voterTrove");
    await captura(pagina, "17-en-perfil");
  } finally {
    await contexto.close();
  }
});

test("cabe en el celular más angosto en los seis idiomas", async () => {
  const { contexto, pagina } = await visita("/en", celular(320), { retos: misRetosDePrueba() });
  try {
    for (const idioma of CODIGOS) {
      for (const [nombre, ruta] of [["perfil", PERFIL], ["reto", RETO], ["trove", "/trove"]]) {
        await pagina.goto(`${SITIO}/${idioma}${ruta}`, { waitUntil: "networkidle" });
        if (nombre === "trove") await pagina.locator("#challenges").waitFor();
        const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(sobra <= 0, `${idioma} ${nombre} se sale ${sobra} px`);
        for (const b of await pagina.locator(".reto-pagina a, .reto-pagina button, .mis-retos button, .mis-retos a, .perfil a").all()) {
          const caja = await b.boundingBox();
          if (caja) assert.ok(caja.height >= 43.5, `${idioma} ${nombre}: "${await b.innerText()}" mide ${caja.height} px`);
        }
        if (idioma === "de" || idioma === "ja") await captura(pagina, `14-320-${idioma}-${nombre}`, true);
      }
    }
  } finally {
    await contexto.close();
  }
});
