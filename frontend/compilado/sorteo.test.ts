// El Lucky Draw tal como lo sirve el sitio compilado (docs/SORTEO.md), contra un lector
// de mentira. Apagado, sus páginas no existen; encendido, enseñan los sorteos, los
// resultados con su pieza, la lista para repetir la cuenta y el acta con su imagen.
// Lo de cada fan (boletos, firmar) va con sesión: lo revisa navegador/sorteo.test.ts.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { EN } from "../lib/i18n/en.ts";
import { ES } from "../lib/i18n/es.ts";
import { walletCorta } from "../lib/sorteo.ts";
import { respuestaDelLector, sorteosDePrueba, type SorteosDePrueba } from "../lib/sorteoDePrueba.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3323;
const SITIO = `http://127.0.0.1:${PUERTO}`;
/** Como lo escribe React en el HTML. */
const escapado = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

const lector = { encendido: false, pedidos: [] as string[] };
let datos: SorteosDePrueba;
let falso: Server;
let sitio: ChildProcess | null = null;
let salida = "";

before(async () => {
  datos = await sorteosDePrueba();
  falso = createServer((req, res) => {
    const camino = (req.url ?? "").split("?")[0];
    lector.pedidos.push(req.url ?? "");
    const da = respuestaDelLector(datos, camino, lector.encendido);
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

// El lector guarda cada lectura por su dirección, con el idioma: lo apagado se mira en
// portugués y lo encendido en inglés y español, para no leer una respuesta guardada.
test("con el sorteo apagado, sus páginas no existen", async () => {
  lector.encendido = false;
  for (const ruta of ["/pt/lucky-draw", "/pt/lucky-draw/weekly-2027-01-04"]) {
    const { estado, html } = await pagina(ruta);
    assert.equal(estado, 404, `${ruta}\n${salida}`);
    assert.ok(!html.includes("Weekly Treasure"), ruta);
  }
  assert.ok(lector.pedidos.some((p) => p.startsWith("/draws?")), "la página le preguntó al lector si el sorteo está encendido");
});

test("encendido: la página enseña los sorteos abiertos, los resultados con su pieza y el acta", async () => {
  lector.encendido = true;
  const { estado, html } = await pagina("/en/lucky-draw");
  assert.equal(estado, 200, salida);
  const t = EN.sorteo;
  assert.ok(html.includes(`<h1>${escapado(t.titulo)}</h1>`));
  // Salen wallets de fans: los buscadores no la guardan.
  assert.match(html, /<meta name="robots" content="noindex"/);
  for (const nombre of [t.nombres.weekly, t.nombres.topic("What's the best dessert?"), t.nombres.crown(1)]) {
    assert.ok(html.includes(escapado(nombre)), nombre);
  }
  for (const titulo of [t.mio.titulo, t.abiertos.titulo, t.espera.titulo, t.resultados.titulo, t.reglas.titulo, t.actas.titulo]) {
    assert.ok(html.includes(escapado(titulo)), titulo);
  }
  // Sin sesión, nadie puede entrar todavía: se invita a conectar la wallet.
  assert.ok(html.includes(escapado(t.mio.sinWallet)));
  assert.ok(!html.includes(`>${escapado(t.abiertos.entrar)}</button>`));
  // El resultado: quién ganó (a la vista, la wallet corta) y su pieza, con su dibujo.
  const { winner, treasure } = datos.hecho;
  assert.ok(html.includes(`title="${winner!.wallet}"`) && html.includes(escapado(walletCorta(winner!.wallet))));
  assert.ok(html.includes(treasure!.name) && html.includes('class="treasure-arte"') && html.includes("<svg"));
  assert.ok(html.includes(escapado(t.resultados.sinSorteo.not_enough_people(5))));
  // El acta, con su nota: los datos y la corona hecha con letras.
  for (const renglon of ["voteRanking  *  SEASON 1 RECORD", "~ * ~  SEASON 1 IS CLOSED  ~ * ~", "|________________________|"]) {
    assert.ok(html.includes(escapado(renglon)), renglon);
  }
  // Las reglas dicen lo que eligió Juan: solo valen las entradas del sitio, y el premio no vale dinero.
  assert.ok(html.includes(escapado(t.reglas.sitio)) && html.includes(escapado(t.reglas.premio)));
  assert.ok(html.includes('href="/en/terms#lucky-draw"'));
});

test("encendido: un sorteo enseña su lista, sus huellas y quién quedó fuera, para repetir la cuenta", async () => {
  lector.encendido = true;
  const hecho = datos.hecho;
  const { estado, html } = await pagina(`/en/lucky-draw/${hecho.id}`);
  assert.equal(estado, 200, salida);
  const t = EN.sorteo;
  assert.ok(html.includes(escapado(hecho.list_text!.split("\n")[0])), "la primera línea de la lista");
  for (const huella of [hecho.list_hash!, hecho.ledger_hash!, hecho.seal_commit, hecho.seal_key!, hecho.treasure!.hash]) {
    assert.ok(html.includes(huella), huella);
  }
  for (const boleto of hecho.list) assert.ok(html.includes(boleto), boleto);
  assert.equal(html.split('<th scope="row"').length - 1, hecho.entrants.length, "un renglón por entrada");
  // El pago mandado directo a la red sale en la lista, marcado: no participa, pero no se esconde.
  assert.ok(html.includes(escapado(t.abiertos.porQue.not_from_site)));
  assert.ok(html.includes(escapado(t.comprobar.titulo)) && html.includes(`>${escapado(t.comprobar.boton)}</button>`));
  assert.ok(html.includes(hecho.treasure!.name));
});

test("encendido: en español sale en español, y un sorteo que no existe es un 404", async () => {
  lector.encendido = true;
  const { estado, html } = await pagina("/es/lucky-draw");
  assert.equal(estado, 200, salida);
  assert.match(html, /<html lang="es"/);
  assert.ok(html.includes(escapado(ES.sorteo.abiertos.titulo)) && html.includes(escapado(ES.sorteo.reglas.sitio)));
  assert.ok(html.includes('href="/es/terms#lucky-draw"'));
  for (const ruta of ["/en/lucky-draw/weekly-1999-01-04", "/en/lucky-draw/No-Es-Un-Sorteo"]) {
    assert.equal((await pagina(ruta)).estado, 404, ruta);
  }
});
