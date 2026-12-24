// Un tema enseña los votos de ahora desde la primera visita (lib/alDia.ts).
// El sitio compilado lee de un lector de mentira cuyo conteo cambia entre visita
// y visita, con más tiempo en medio del que Next guarda cada lectura.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3192;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const TEMA = "/en/topic/most-powerful";

const ficha = {
  galaxy: "legends", galaxy_name: "Legends", topic: "most-powerful", title: "Who counts right now?", description: "",
  status: "consolidated", category: "legends", dimension: null, dimension_name: null, main: null, dimensions: [],
  region: null, region_name: null, is_group: false, regions: [],
  move_cooldown_seconds: 604_800, cost_unit: 1000, max_paid_votes: 10,
  seasons: [{
    number: 1, starts_at: new Date(Date.now() - 864e5).toISOString(), ends_at: new Date(Date.now() + 864e6).toISOString(),
    snapshot_hash: null, total_votes: null,
  }],
};
const lector = { votos: 0, caido: false, lecturas: 0, deMas: 0 };

let falso: Server;
let sitio: ChildProcess | null = null;
let salida = "";

before(async () => {
  falso = createServer((req, res) => {
    const camino = (req.url ?? "").split("?")[0];
    const datos = lector.caido ? null
      : camino === "/topics/most-powerful/info" ? ficha
      : camino === "/topics/most-powerful" ? [
        { candidate: "merlin", name: "Merlin", votes: lector.votos, position: 1 },
        { candidate: "circe", name: "Circe", votes: 0, position: 2 },
      ] : null;
    if (camino === "/topics/most-powerful") {
      lector.lecturas += 1;
      if (req.url?.includes("vuelta=")) lector.deMas += 1;
    }
    res.writeHead(datos ? 200 : 503, { "Content-Type": "application/json" });
    res.end(JSON.stringify(datos ?? { detail: "no" }));
  });
  await new Promise<void>((listo) => falso.listen(0, "127.0.0.1", listo));
  sitio = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: `http://127.0.0.1:${(falso.address() as AddressInfo).port}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  sitio.stdout?.on("data", (d) => { salida += String(d); });
  sitio.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en/terms`)).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (sitio.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
});

after(() => { sitio?.kill(); falso.close(); });

const pausa = (ms: number) => new Promise((listo) => setTimeout(listo, ms));
/** Los votos de la temporada que dice la cabecera del tema. */
async function votosEnPagina(): Promise<string> {
  const res = await fetch(`${SITIO}${TEMA}`);
  const html = await res.text();
  assert.equal(res.status, 200, salida);
  assert.ok(html.includes("Who counts right now?"), "la página no leyó del lector de mentira");
  return /(\d+)(?:<!-- -->)? votes? this season/.exec(html)?.[1] ?? "sin conteo";
}

test("tras un rato sin visitas, la primera ya trae los votos nuevos", async () => {
  assert.equal(await votosEnPagina(), "0");
  lector.votos = 1;
  assert.equal(await votosEnPagina(), "0", "en los primeros segundos se usa lo guardado, sin leer la base");
  assert.equal(lector.lecturas, 1);
  await pausa(18_000);
  const juntas = await Promise.all(Array.from({ length: 6 }, votosEnPagina));
  assert.deepEqual(juntas, Array(6).fill("1"), "nadie ve el conteo de antes");
  // Next refresca lo guardado como siempre; esperar el conteo nuevo suma una lectura, no seis.
  assert.ok(lector.deMas >= 1 && lector.deMas <= 2, `seis visitas juntas sumaron ${lector.deMas} lecturas`);

  // Con el lector caído se queda lo último que se supo, y no los datos de ejemplo.
  lector.caido = true;
  await pausa(18_000);
  assert.equal(await votosEnPagina(), "1");
});
