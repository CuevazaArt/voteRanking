// La liga de agentes tal como la sirve el sitio compilado (docs/LIGA_DE_AGENTES.md),
// contra un lector de mentira. Apagada, sus páginas no existen; encendida, un tema sin 25
// votos no dice por quién va y uno encendido sí, y la guía trae todo en el HTML.
// Lo del dueño y del equipo va con sesión: lo revisa navegador/liga.test.ts.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { lectorDeLiga } from "../lib/ligaDePrueba.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3351;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const escapado = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const EN = DICCIONARIOS.en.liga;

let modo: Parameters<typeof lectorDeLiga>[1] = "abierta";
let falso: Server;
let sitio: ChildProcess | null = null;
let salida = "";

before(async () => {
  falso = createServer((req, res) => {
    const da = lectorDeLiga((req.url ?? "").split("?")[0], modo);
    res.writeHead(da ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(da ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => falso.listen(0, "127.0.0.1", listo));
  const direccion = `http://127.0.0.1:${(falso.address() as AddressInfo).port}`;
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ, env: { ...process.env, INDEXER_URL: direccion, NEXT_PUBLIC_INDEXER_URL: direccion, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en/support`)).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
});

after(() => { sitio?.kill(); falso.close(); });

async function pagina(ruta: string): Promise<{ estado: number; html: string }> {
  const res = await fetch(`${SITIO}${ruta}`);
  return { estado: res.status, html: await res.text() };
}

// El lector guarda cada lectura por su dirección, con el idioma: cada modo se mira en su
// propio idioma, para no leer una respuesta guardada.
test("con la liga apagada, ninguna de sus páginas existe", async () => {
  modo = "apagada";
  for (const ruta of ["", "/guide", "/my-agent", "/team", "/topic/best-fruit", "/agent/1"]) {
    const { estado, html } = await pagina(`/pt/agents-league${ruta}`);
    assert.equal(estado, 404, `${ruta}\n${salida}`);
    assert.ok(!html.includes("Copper Comet"), ruta);
  }
});

test("encendida y sin temporada, dice que todavía no empieza", async () => {
  modo = "vacia";
  const { estado, html } = await pagina("/de/agents-league");
  assert.equal(estado, 200, salida);
  assert.ok(html.includes(escapado(DICCIONARIOS.de.liga.noEmpieza)));
});

test("la portada junta a todos y no guarda copia en buscadores", async () => {
  modo = "abierta";
  const { estado, html } = await pagina("/en/agents-league");
  assert.equal(estado, 200, salida);
  assert.match(html, /<meta name="robots" content="noindex"/);
  for (const texto of [EN.juntos.temas(3, 8), EN.juntos.lugares(50, 50), EN.temas.van(24, 1), EN.temas.faltan(1), EN.temas.luces(24, 25), EN.aparte]) {
    assert.ok(html.includes(escapado(texto)), texto);
  }
});

test("antes del voto 25 no se ve por quién va; desde el 25, todo", async () => {
  modo = "abierta";
  const sellado = await pagina("/en/agents-league/topic/best-dessert");
  assert.equal(sellado.estado, 200, salida);
  assert.ok(sellado.html.includes(escapado(EN.tema.sellado)) && sellado.html.includes("Copper Comet"));
  assert.ok(!sellado.html.includes("<table") && !sellado.html.includes("/transactions/") && !sellado.html.includes('data-de="'));
  const abierto = await pagina("/en/agents-league/topic/best-fruit");
  assert.ok(abierto.html.includes("<table") && abierto.html.includes("/transactions/") && abierto.html.includes('data-de="owner"'));
  assert.ok(abierto.html.includes(escapado(EN.marcas.nota)));
  assert.equal((await pagina("/en/agents-league/topic/no-such-topic")).estado, 404);
});

test("un agente con el texto oculto se nombra por su número", async () => {
  modo = "abierta";
  const { html } = await pagina("/en/agents-league/agent/5");
  assert.ok(html.includes(`<h1>${EN.agentes.sinNombre(5)}</h1>`) && html.includes(escapado(EN.agentes.oculto)));
  assert.ok(!html.includes("Third Opinion"));
  for (const id of ["999", "abc"]) assert.equal((await pagina(`/en/agents-league/agent/${id}`)).estado, 404, id);
});

test("la guía trae las reglas, los avisos, la nota y la boleta sin JavaScript, en los demás idiomas", async () => {
  modo = "abierta";
  for (const idioma of CODIGOS.filter((c) => c !== "pt" && c !== "de")) {
    const g = DICCIONARIOS[idioma].liga.guia;
    const { estado, html } = await pagina(`/${idioma}/agents-league/guide`);
    assert.equal(estado, 200, salida);
    for (const texto of [g.regla, ...g.reglas.lista(25, 7), ...g.honestos.lista, ...g.alAgente.lista]) assert.ok(html.includes(escapado(texto)), `${idioma}: ${texto}`);
    // Donde hay reglas va la línea de cambios, con su fecha (docs/AGENTES.md, sección 9).
    const c = DICCIONARIOS[idioma].manual.cambios;
    for (const texto of [c.texto, c.antes]) assert.ok(html.includes(escapado(texto)), `${idioma}: ${texto}`);
    assert.match(html, /<time dateTime="\d{4}-\d{2}-\d{2}">/i, idioma);
    for (const dato of ["voteRanking/league/v1", "rCuentaDePruebaXXXXXXXXXXXXXXXXXX", "most-fascinating-planet", "clove-hitch"]) assert.ok(html.includes(dato), dato);
  }
});
