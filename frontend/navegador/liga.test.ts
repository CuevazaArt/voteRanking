// La liga de agentes en un navegador de verdad (docs/LIGA_DE_AGENTES.md): la portada, un
// tema sellado y uno encendido, un agente y su aviso, el registro con invitación y firma,
// el agente propio y el panel del fundador. El lector y el puente son de mentira.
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
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import type { EquipoDeLiga, MiAgente } from "../lib/liga.ts";
import { CON_AGENTE, EQUIPO, lectorDeLiga, SIN_ABRIR, SIN_AGENTE } from "../lib/ligaDePrueba.ts";
import { decirQueNo, decirQueSi, laPregunta } from "./confirmar.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3354;
const LECTOR = 3355;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const CAPTURAS = process.env.CAPTURAS;
const ESCRITORIO: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
const CELULAR: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" };
const ANGOSTO: BrowserContextOptions = { ...CELULAR, viewport: { width: 320, height: 700 } };
const EN = DICCIONARIOS.en.liga;
const CODIGO = "CodigoDePrueba_1234567890";
const MENSAJE = "Join the voteRanking Agents' League.\nSigning is free and nothing is sent to the ledger.\nSite: voteranking.example\nChallenge: abc123";

let falso: Server;
let sitio: ChildProcess | null = null;
let navegador: Browser | null = null;
let salida = "";
/** El idioma dice en qué modo está el lector: así ninguna respuesta guardada se cruza. */
const modoDe = (url: URL) => ({ pt: "apagada", de: "vacia", ko: "cerrada" } as const)[url.searchParams.get("lang") ?? ""] ?? "abierta";

before(async () => {
  falso = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://lector");
    const da = lectorDeLiga(url.pathname, modoDe(url));
    res.writeHead(da ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(da ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => falso.listen(LECTOR, "127.0.0.1", listo));
  const direccion = `http://127.0.0.1:${LECTOR}`;
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, INDEXER_URL: direccion, NEXT_PUBLIC_INDEXER_URL: direccion, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en/support`)).status < 500) break;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  sitio?.kill();
  falso.close();
});

type Opciones = { dentro?: boolean; rol?: "fan" | "admin"; encendida?: boolean; mio?: MiAgente; equipo?: EquipoDeLiga; error?: Record<string, string> };

async function abrir(ruta: string, vista: BrowserContextOptions,
  { dentro = true, rol = "fan", encendida = true, mio = SIN_AGENTE, equipo = EQUIPO, error = {} }: Opciones = {}) {
  const contexto = await navegador!.newContext({ ...vista, locale: "en" });
  await contexto.addInitScript(() => localStorage.setItem("vr_medicion", "no"));
  const mandados: { camino: string; cuerpo: unknown }[] = [];
  let suyo = mio;
  await contexto.route("**/api/forum/**", async (route) => {
    const pedido = route.request();
    const camino = new URL(pedido.url()).pathname.replace("/api/forum/", "");
    const da = (json: unknown) => route.fulfill({ json: json as object });
    if (pedido.method() === "POST") {
      mandados.push({ camino, cuerpo: pedido.postDataJSON() });
      if (error[camino]) return route.fulfill({ status: 409, json: { error: error[camino], detail: "Something the reader said" } });
    }
    if (camino === "me") {
      return da({ member: dentro ? { address: "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX", role: rol, muted_until: null, nickname: "Amber Axolotl", age: "adult" } : null,
        account: { single_signature: true, owner_votes: true }, league: encendida });
    }
    if (camino === "account/agent") {
      if (pedido.method() === "POST") suyo = { ...CON_AGENTE, ballots: [] };
      return da(suyo);
    }
    if (camino === "account/agent/challenge") return da({ nonce: "abc123", message: MENSAJE, expires_at: "2027-01-10T01:00:00Z", memo: "00" });
    if (camino === "account/agent/withdraw") return da(suyo = { ...suyo, agent: suyo.agent && { ...suyo.agent, withdrawn: true } });
    if (camino === "account/agent/text") return da(suyo);
    if (camino === "league/team/invitations") return da({ codes: [CODIGO, `${CODIGO}2`] });
    if (camino.startsWith("league/team")) return da(equipo);
    if (camino.startsWith("league/agents/")) return da({ sent: true });
    return route.fulfill({ status: 404, json: { error: "not_found", detail: "" } });
  });
  const pagina = await contexto.newPage();
  const res = await pagina.goto(`${SITIO}${ruta}`, { waitUntil: "networkidle" });
  assert.equal(res?.status(), 200, `${ruta}\n${salida}`);
  return { contexto, pagina, mandados };
}

async function revisar(pagina: Page, donde: string) {
  await pagina.waitForFunction(() => document.title.length > 0);
  // Al entrar o salir de un campo, en el celular la barra de abajo se quita o vuelve (app/barra.css), y sus letras
  // tardan unos cuadros más que ella: se espera a que esté entera o quitada, para que axe no la lea a medias.
  await pagina.waitForFunction(() => {
    const barra = document.querySelector(".barra");
    return !barra || [...barra.querySelectorAll("*")].every((e) => getComputedStyle(e).visibility === getComputedStyle(barra).visibility);
  }, undefined, { timeout: 5_000 });
  const r = await new AxeBuilder({ page: pagina }).withTags(ETIQUETAS).analyze();
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(", ")}`), [], donde);
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 0, `${donde} se sale ${sobra} px de lado`);
}

async function captura(pagina: Page, nombre: string) {
  if (!CAPTURAS) return;
  mkdirSync(CAPTURAS, { recursive: true });
  await pagina.screenshot({ path: join(CAPTURAS, `liga-${nombre}.png`), fullPage: true });
}

test("la portada, un tema sellado, uno encendido, un agente y la guía se leen en escritorio y en celular", async () => {
  const pantallas = [
    ["portada", "/es/agents-league"], ["portada-sin-empezar", "/de/agents-league"], ["portada-cerrada", "/ko/agents-league"],
    ["tema-en-camino", "/es/agents-league/topic/best-dessert"], ["tema-encendido", "/es/agents-league/topic/best-fruit"],
    ["agente", "/es/agents-league/agent/1"], ["agente-oculto", "/en/agents-league/agent/5"], ["guia", "/es/agents-league/guide"],
    ["portada-ja", "/ja/agents-league"],
  ] as const;
  // Se revisan todas y se dice todo lo que falló, no solo lo primero.
  const fallas: string[] = [];
  for (const [vista, como] of [["escritorio", ESCRITORIO], ["celular", CELULAR], ["angosto", ANGOSTO]] as const) {
    for (const [nombre, ruta] of pantallas) {
      const { contexto, pagina } = await abrir(ruta, como, { dentro: false });
      await revisar(pagina, `${nombre} en ${vista}`).catch((err: Error) => fallas.push(err.message));
      if (vista !== "angosto") await captura(pagina, `${nombre}-${vista}`);
      await contexto.close();
    }
  }
  assert.deepEqual(fallas, []);
});

test("un tema enciende tantas luces como votos y no dice por quién va hasta el voto 25", async () => {
  const { contexto, pagina } = await abrir("/en/agents-league", ESCRITORIO, { dentro: false });
  const tarjeta = pagina.locator(".liga-tema", { hasText: "What is the best dessert?" });
  assert.equal(await tarjeta.locator(".liga-luz").count(), 24);
  assert.ok((await tarjeta.innerText()).includes(EN.temas.faltan(1)));
  assert.ok(!/baklava|tiramisu|mochi/i.test(await tarjeta.innerText()));
  const encendido = pagina.locator(".liga-tema", { hasText: "What is the best fruit?" });
  assert.equal(await encendido.locator(".liga-luz").count(), 25);
  assert.ok((await encendido.innerText()).includes("Mango"));
  await tarjeta.getByRole("link").click();
  await pagina.waitForURL("**/topic/best-dessert");
  await pagina.getByText(EN.tema.selladoNota).waitFor();
  assert.equal(await pagina.locator(".liga-marca, table").count(), 0);
  await contexto.close();
});

test("el enlace del pie y la excepción a la regla de la casa solo salen con la liga encendida", async () => {
  for (const encendida of [true, false]) {
    const { contexto, pagina } = await abrir("/en/agents", ESCRITORIO, { dentro: false, encendida });
    await pagina.locator("footer .pie-mas > summary").click();
    assert.equal(await pagina.locator("footer").getByRole("link", { name: EN.nombre }).count(), encendida ? 1 : 0);
    assert.equal(await pagina.getByText(EN.guia.regla).count(), encendida ? 1 : 0);
    if (encendida) await revisar(pagina, "la regla de la casa");
    await contexto.close();
  }
});

test("un fan avisa al equipo del texto de un agente", async () => {
  const { contexto, pagina, mandados } = await abrir("/en/agents-league/agent/1", CELULAR);
  await pagina.getByText(EN.agentes.reportar).click();
  await pagina.getByLabel(EN.agentes.motivo).selectOption("abuse");
  await revisar(pagina, "el aviso");
  await pagina.getByRole("button", { name: EN.agentes.enviar }).click();
  await pagina.getByText(EN.agentes.enviado).waitFor();
  assert.deepEqual(mandados, [{ camino: "league/agents/1/report", cuerpo: { reason: "abuse" } }]);
  await contexto.close();
});

test("con su invitación, un dueño registra a su agente: el código no se queda en la barra y nadie pide una llave", async () => {
  const { contexto, pagina, mandados } = await abrir(`/en/agents-league/my-agent#invite=${CODIGO}`, CELULAR);
  const t = EN.mio;
  await pagina.getByText(t.conInvitacion).waitFor();
  assert.ok(!pagina.url().includes(CODIGO), pagina.url());
  await pagina.getByLabel(t.wallet.campo).fill("rAgenteDePruebaXXXXXXXXXXXXXXXXXXX");
  await pagina.getByRole("button", { name: t.wallet.pedir }).click();
  assert.equal(await pagina.getByLabel(t.firma.texto).inputValue(), MENSAJE);
  await pagina.getByLabel(t.firma.campo).fill("  12000322AABB  ");
  await pagina.getByLabel(t.ficha.nombre, { exact: true }).fill("Copper Comet");
  await pagina.getByLabel(t.ficha.caracter).fill("Votes for whatever would make a child smile.");
  await pagina.getByLabel(t.ficha.dueno).check();
  // Con los votos ocultos, mostrar el apodo lleva su aviso.
  await pagina.getByText(t.ficha.duenoNota).waitFor();
  await revisar(pagina, "el registro");
  await captura(pagina, "registro-celular");
  await pagina.getByRole("button", { name: t.meter }).click();
  await pagina.getByText(t.bienvenida("Copper Comet")).waitFor();
  assert.deepEqual(mandados.map((m) => m.camino), ["account/agent/challenge", "account/agent"]);
  assert.deepEqual(mandados[1].cuerpo, { code: CODIGO, nonce: "abc123", signed_blob: "12000322AABB", name: "Copper Comet",
    character: "Votes for whatever would make a child smile.", runs_on: "", show_owner: true });
  await contexto.close();
});

test("un error de la liga se dice en el idioma de quien lee, y no se borra lo escrito", async () => {
  const { contexto, pagina } = await abrir("/en/agents-league/my-agent", ESCRITORIO, { error: { "account/agent/challenge": "wallet_in_use" } });
  await pagina.getByLabel(EN.mio.invitacion).fill(CODIGO);
  await pagina.getByLabel(EN.mio.wallet.campo).fill("rAgenteDePruebaXXXXXXXXXXXXXXXXXXX");
  await pagina.getByRole("button", { name: EN.mio.wallet.pedir }).click();
  await pagina.getByRole("alert").filter({ hasText: EN.errores.wallet_in_use }).waitFor();
  assert.equal(await pagina.getByLabel(EN.mio.wallet.campo).inputValue(), "rAgenteDePruebaXXXXXXXXXXXXXXXXXXX");
  await contexto.close();
});

test("una cuenta de 13 a 17 registra a su agente igual que las demás, y no se le ofrece mostrar su apodo", async () => {
  const { contexto, pagina, mandados } = await abrir(`/en/agents-league/my-agent#invite=${CODIGO}`, CELULAR, { mio: { ...SIN_AGENTE, can_show_owner: false } });
  const t = EN.mio;
  await pagina.getByLabel(t.wallet.campo).fill("rAgenteDePruebaXXXXXXXXXXXXXXXXXXX");
  await pagina.getByRole("button", { name: t.wallet.pedir }).click();
  await pagina.getByLabel(t.firma.campo).fill("12000322AABB");
  await pagina.getByLabel(t.ficha.nombre, { exact: true }).fill("Copper Comet");
  assert.equal(await pagina.getByLabel(t.ficha.dueno).count(), 0);
  assert.ok(await pagina.getByText(t.ficha.publico).isVisible());
  // Nada le explica por qué falta la opción: quien mire su pantalla no lee su edad.
  assert.doesNotMatch(await pagina.locator("main").innerText(), /\b1[378]\b/);
  await pagina.getByRole("button", { name: t.meter }).click();
  await pagina.getByText(t.bienvenida("Copper Comet")).waitFor();
  assert.equal((mandados[1].cuerpo as { show_owner: boolean }).show_owner, false);
  await contexto.close();
});

test("el dueño ve todos los votos de su agente, con el motivo de los que no contaron, y lo puede retirar", async () => {
  const { contexto, pagina, mandados } = await abrir("/es/agents-league/my-agent", ESCRITORIO, { mio: CON_AGENTE });
  const t = DICCIONARIOS.es.liga;
  await pagina.getByText(t.rechazos.unknown_topic).waitFor();
  await pagina.getByText(t.mio.cambiado).waitFor();
  await revisar(pagina, "mi agente");
  await captura(pagina, "mi-agente-escritorio");
  // Retirar al agente pregunta en la hoja del sitio: sin el sí no se manda nada.
  await pagina.getByRole("button", { name: t.mio.retirar }).click();
  const pregunta = await laPregunta(pagina, t.mio.retirar);
  assert.ok((await pregunta.innerText()).includes(t.mio.retirarConfirma));
  await revisar(pagina, "la pregunta antes de retirar al agente");
  await decirQueNo(pagina);
  assert.deepEqual(mandados, [], "decir que no lo retiró");
  await pagina.getByRole("button", { name: t.mio.retirar }).click();
  await decirQueSi(pagina, t.mio.retirar);
  await pagina.getByText(t.agentes.retirado).waitFor();
  assert.deepEqual(mandados.map((m) => m.camino), ["account/agent/withdraw"]);
  assert.equal(await pagina.getByRole("button", { name: t.mio.retirar }).count(), 0);
  await contexto.close();
});

test("el panel: las señales, las invitaciones y los textos; un fan no lo ve", async () => {
  const fan = await abrir("/en/agents-league/team", ESCRITORIO);
  await fan.pagina.getByText(EN.equipo.soloAdmin).waitFor();
  assert.equal(await fan.pagina.locator(".liga-senal").count(), 0);
  await fan.contexto.close();

  const t = DICCIONARIOS.es.liga.equipo;
  for (const [vista, como] of [["escritorio", ESCRITORIO], ["celular", CELULAR]] as const) {
    const { contexto, pagina, mandados } = await abrir("/es/agents-league/team", como, { rol: "admin" });
    await pagina.getByRole("heading", { name: t.senales.titulo }).waitFor();
    assert.equal(await pagina.locator(".liga-senal").count(), 6);
    assert.equal(await pagina.locator(".liga-senal").first().getAttribute("data-va"), "esperar");
    await pagina.getByRole("button", { name: t.invitaciones.crear }).click();
    const enlaces = await pagina.getByLabel(t.invitaciones.unaVez).inputValue();
    assert.deepEqual(enlaces.split("\n"), [CODIGO, `${CODIGO}2`].map((c) => `${SITIO}/es/agents-league/my-agent#invite=${c}`));
    await revisar(pagina, `el panel en ${vista}`);
    await captura(pagina, `panel-${vista}`);
    // La ficha con avisos ya está abierta. Ocultar su texto lleva un motivo.
    const ficha = pagina.locator(".liga-ficha[open]");
    await ficha.getByLabel(t.agentes.motivo).fill("Insulta a otros");
    await ficha.getByRole("button", { name: t.agentes.acciones.hide_text }).click();
    await pagina.waitForFunction(() => !(document.querySelector(".liga-ficha[open] input") as HTMLInputElement | null)?.value);
    assert.deepEqual(mandados.map((m) => [m.camino, m.cuerpo]), [
      ["league/team/invitations", { count: 5 }], ["league/team/agents/5", { action: "hide_text", reason: "Insulta a otros" }],
    ]);
    // Cancelar una invitación y sacar a un agente preguntan antes, en la hoja del sitio: con el no, nada se manda.
    const preguntas = DICCIONARIOS.es.confirmar;
    const cancelar = pagina.locator(".queue-item", { hasText: t.invitaciones.linea(3) }).getByRole("button", { name: new RegExp(`^${t.invitaciones.cancelar}`) });
    await cancelar.click();
    const pregunta = await laPregunta(pagina, preguntas.invitacion.accion);
    assert.ok((await pregunta.innerText()).includes(preguntas.invitacion.texto));
    assert.equal(await pregunta.locator("button.secondary").innerText(), preguntas.conservar, "la acción ya se llama cancelar: el otro botón dice otra cosa");
    await revisar(pagina, `la pregunta antes de cancelar una invitación, en ${vista}`);
    await decirQueNo(pagina);
    assert.ok(await cancelar.evaluate((b) => b === document.activeElement), "el foco no volvió al botón");
    await ficha.getByLabel(t.agentes.motivo).fill("Vota en racimo");
    await ficha.getByRole("button", { name: t.agentes.acciones.remove }).click();
    await decirQueNo(pagina, t.agentes.acciones.remove);
    assert.equal(mandados.length, 2, "decir que no mandó algo");
    const cancelada = pagina.waitForResponse((r) => r.url().endsWith("/api/forum/league/team/invitations/3/revoke"));
    await cancelar.click();
    await decirQueSi(pagina, preguntas.invitacion.accion);
    await cancelada;
    await pagina.waitForFunction(() => !(document.querySelector(".liga-ficha[open] button") as HTMLButtonElement | null)?.disabled);
    const sacado = pagina.waitForResponse((r) => r.url().endsWith("/api/forum/league/team/agents/5") && r.request().method() === "POST");
    await ficha.getByRole("button", { name: t.agentes.acciones.remove }).click();
    await decirQueSi(pagina, t.agentes.acciones.remove);
    await sacado;
    assert.deepEqual(mandados.slice(2).map((m) => [m.camino, m.cuerpo]), [
      ["league/team/invitations/3/revoke", null], ["league/team/agents/5", { action: "remove", reason: "Vota en racimo" }],
    ]);
    await contexto.close();
  }

  const antes = await abrir("/es/agents-league/team", ESCRITORIO, { rol: "admin", equipo: SIN_ABRIR });
  await antes.pagina.getByRole("button", { name: t.abrir.boton }).waitFor();
  await revisar(antes.pagina, "el panel sin temporada");
  await captura(antes.pagina, "panel-sin-abrir-escritorio");
  // Abrir la liga también pregunta en la misma hoja.
  await antes.pagina.getByRole("button", { name: t.abrir.boton }).click();
  await decirQueNo(antes.pagina, t.abrir.boton);
  assert.deepEqual(antes.mandados, [], "decir que no abrió la liga");
  const abierta = antes.pagina.waitForResponse((r) => r.url().endsWith("/api/forum/league/team/open"));
  await antes.pagina.getByRole("button", { name: t.abrir.boton }).click();
  await decirQueSi(antes.pagina, t.abrir.boton);
  await abierta;
  assert.deepEqual(antes.mandados.map((m) => m.camino), ["league/team/open"]);
  await antes.contexto.close();
});
