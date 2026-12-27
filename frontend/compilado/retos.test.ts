// El perfil público y el enlace de un reto tal como los sirve el sitio compilado
// (docs/RETOS_Y_PERFIL.md), contra un lector de mentira. Lo que cambia con sesión lo revisa
// navegador/retos.test.ts, y qué contesta el lector, indexer/tests/test_perfil_y_retos.py.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { DICCIONARIOS } from "../lib/i18n/index.ts";
import { CODIGO_DEL_PERFIL, CODIGO_DEL_RETO, CODIGOS_POR_FRASE, perfilDePrueba, retoDePrueba } from "../lib/retosDePrueba.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3337;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const escapado = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const PERFIL = `/fan/${CODIGO_DEL_PERFIL}`, RETO = `/challenge/${CODIGO_DEL_RETO}`;

const retoQuePide = (camino: string) => {
  const code = [CODIGO_DEL_RETO, ...CODIGOS_POR_FRASE].find((c) => camino === `/jury-room/challenges/${c}`);
  return code ? retoDePrueba({ code }) : null;
};
const lector = { encendido: true, pedidos: [] as string[] };
let falso: Server;
let sitio: ChildProcess | null = null;
let salida = "";

before(async () => {
  falso = createServer((req, res) => {
    const camino = (req.url ?? "").split("?")[0];
    lector.pedidos.push(camino);
    const da = !lector.encendido ? null
      : camino === `/jury-room/profiles/${CODIGO_DEL_PERFIL}` ? perfilDePrueba() : retoQuePide(camino);
    res.writeHead(da ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(da ?? { error: "not_found", detail: "no" }));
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
      if ((await fetch(`${SITIO}/en/help`)).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
});

after(() => { sitio?.kill(); falso.close(); });

async function pagina(ruta: string): Promise<{ estado: number; html: string; cabeza: string; cache: string }> {
  const res = await fetch(`${SITIO}${ruta}`);
  const html = await res.text();
  return { estado: res.status, html, cabeza: html.slice(0, html.indexOf("</head>")), cache: res.headers.get("cache-control") ?? "" };
}
/** Todo lo que dice un <meta> o el título, dondequiera que Next lo ponga. */
const vistaPrevia = (html: string) => (html.match(/<(meta|title)[^>]*>([^<]*<\/title>)?/g) ?? []).join("\n");

test("la página de un fan se lee en los seis idiomas, sin guardarse ni ofrecerse a los buscadores", async () => {
  for (const [idioma, t] of Object.entries(DICCIONARIOS)) {
    const { estado, html, cache } = await pagina(`/${idioma}${PERFIL}`);
    assert.equal(estado, 200, `${idioma}\n${salida}`);
    assert.ok(html.includes("<h1>Violet Axolotl</h1>"), idioma);
    assert.ok(html.includes(">voterTrove</p>") && vistaPrevia(html).includes("voterTrove"), idioma);
    for (const titulo of [t.social.pagina.jurado.titulo, t.social.pagina.votos.titulo, t.social.pagina.estanteria.titulo, t.social.pagina.sellos.titulo]) {
      assert.ok(html.includes(escapado(titulo)), `${idioma}: ${titulo}`);
    }
    assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
    assert.match(cache, /no-store/, idioma);
    // El apodo se lee dentro; la vista previa del enlace no lo dice.
    assert.ok(!vistaPrevia(html).includes("Axolotl"), idioma);
    // Sin sesión, ninguna forma: todo en sombra.
    assert.equal(html.match(/data-velada="true"/g)?.length, 5, idioma);
  }
});

test("el enlace de un reto dice por quién votó y ofrece el voto preparado de siempre", async () => {
  for (const [idioma, t] of Object.entries(DICCIONARIOS)) {
    const { estado, html, cache } = await pagina(`/${idioma}${RETO}`);
    assert.equal(estado, 200, `${idioma}\n${salida}`);
    assert.ok(html.includes(escapado(t.social.enlace.voto("Violet Axolotl"))), idioma);
    assert.ok(html.includes(`href="/${idioma}/topic/most-powerful?vote=merlin"`), idioma);
    assert.ok(html.includes(`href="/${idioma}/topic/most-powerful"`), idioma);
    assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
    assert.match(cache, /no-store/, idioma);
    const previa = vistaPrevia(html);
    assert.ok(previa.includes(`/${idioma}/vote/most-powerful/merlin/image`) && previa.includes("Merlin"), idioma);
    assert.ok(!previa.includes("Axolotl"), `${idioma}: la vista previa dice quién reta`);
  }
});

test("cada reto lleva su frase, y es la misma en la página, en el título y en la imagen", async () => {
  for (const [idioma, t] of Object.entries(DICCIONARIOS)) {
    const frases = t.social.nombres.retos;
    for (const [i, code] of CODIGOS_POR_FRASE.entries()) {
      const { estado, html } = await pagina(`/${idioma}/challenge/${code}`);
      assert.equal(estado, 200, `${idioma}\n${salida}`);
      const previa = vistaPrevia(html);
      assert.ok(html.includes(`</svg>${escapado(frases[i])}</p>`), `${idioma}: la página no dice "${frases[i]}"`);
      assert.match(previa, /<title>/);
      for (const [j, frase] of frases.entries()) assert.equal(previa.includes(escapado(frase)), j === i, `${idioma}/${code}: ${frase}`);
      assert.ok(previa.includes(`/${idioma}/vote/most-powerful/merlin/image?ask=${i + 1}`), `${idioma}/${code}`);
    }
  }
});

test("lo que no existe, lo cerrado y lo apagado contestan el mismo 404, al instante", async () => {
  for (const ruta of ["/fan/fan2345abcdf", "/challenge/ret2345abcdf", "/fan/no", "/fan/Violet-Axolotl", "/challenge/..%2Fme"]) {
    assert.equal((await pagina(`/en${ruta}`)).estado, 404, ruta);
  }
  assert.ok(!lector.pedidos.some((p) => /Violet|\.\.|\/no$/.test(p)), "un código que no lo es ni se pregunta");
  lector.encendido = false;
  try {
    for (const ruta of [PERFIL, RETO]) {
      const { estado, html } = await pagina(`/en${ruta}`);
      assert.equal(estado, 404, ruta);
      assert.ok(!html.includes("Axolotl"), ruta);
    }
  } finally {
    lector.encendido = true;
  }
  assert.equal((await pagina(`/en${PERFIL}`)).estado, 200);
});
