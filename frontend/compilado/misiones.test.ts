// Las tarjetas de las misiones (docs/MISIONES.md), dibujadas de verdad. Corren
// después de `npm run build`: levantan el sitio con `next start` y un lector de
// mentira que contesta la sesión y la estantería de una persona. Se revisa que
// salgan como PNG en cada idioma, que solo las reciba su dueño y que un voto
// oculto no diga en qué ranking se votó.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { muestra } from "../lib/misiones/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3196;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const RANKING = { community: "languages", community_name: "Languages", ranking: "best-programming-language", title: "What is the best programming language?" };

const yo = { address: "rFanDePruebaXXXXXXXXXXXXXXXXXXXXXX", role: "fan", muted_until: null, nickname: "Violet Axolotl", votes_hidden: false };
const lector = { oculto: false, sinRanking: false, pedidos: [] as string[] };

function estanteria() {
  const pieces = muestra(4).map((p) => ({
    ...p, stage: p.piece === "open" ? 0 : 4,
    reached: p.piece === "open" ? [] : [{ stage: 4, at: "2026-12-20T00:00:00Z", ranking: lector.sinRanking ? null : RANKING }],
  }));
  return {
    pieces, party: null, season_ends_at: "2027-06-01T00:00:00Z", stamps: [], banned: false,
    seasons: [{ season: 1, closed: "2027-03-01", ends_at: "2027-03-01T00:00:00Z", rankings: 12, votes: 15, shelf: { evolve: 5, arrive: 3 } }],
  };
}

let falso: Server;
let servidor: ChildProcess | null = null;
let salida = "";

before(async () => {
  falso = createServer((req, res) => {
    lector.pedidos.push(req.url ?? "");
    const dentro = req.headers.authorization === "Bearer llave";
    const camino = (req.url ?? "").split("?")[0];
    res.setHeader("Content-Type", "application/json");
    if (camino === "/foro/yo") return res.end(JSON.stringify({ member: dentro ? { ...yo, votes_hidden: lector.oculto } : null }));
    if (camino === "/foro/cuenta/misiones" && dentro) return res.end(JSON.stringify(estanteria()));
    res.statusCode = 401;
    res.end(JSON.stringify({ error: "login_required", detail: "" }));
  });
  await new Promise<void>((listo) => falso.listen(0, "127.0.0.1", listo));
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, INDEXER_URL: `http://127.0.0.1:${(falso.address() as AddressInfo).port}`, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/en`, { redirect: "manual" })).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    await new Promise((listo) => setTimeout(listo, 300));
  }
});

after(() => { servidor?.kill(); falso.close(); });

const pedir = (tarjeta: string, consulta = "lang=en", llave: string | null = "llave") =>
  fetch(`${SITIO}/api/forum/missions/${tarjeta}/image?${consulta}`, { headers: llave ? { Cookie: `vr_forum=${llave}` } : {} });

async function png(res: Response): Promise<Buffer> {
  const cuerpo = Buffer.from(await res.arrayBuffer());
  assert.equal(res.status, 200, salida);
  assert.match(res.headers.get("content-type") ?? "", /^image\/png/);
  // Es de una sola persona: nadie en el camino debe guardarla.
  assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  assert.deepEqual([cuerpo.readUInt32BE(16), cuerpo.readUInt32BE(20)], [1200, 630]);
  assert.ok(cuerpo.length > 20_000, `la imagen pesa solo ${cuerpo.length} bytes:\n${salida}`);
  return cuerpo;
}

for (const idioma of CODIGOS) {
  test(`${idioma}: la pieza y la estantería se dibujan`, async () => {
    await png(await pedir("evolve", `lang=${idioma}`));
    await png(await pedir("shelf", `season=2027-03-01&lang=${idioma}`));
  });
}

test("solo su dueño la recibe, y solo de lo que ya tiene", async () => {
  assert.equal((await pedir("evolve", "lang=en", null)).status, 401);
  assert.equal((await pedir("evolve", "lang=en", "robada")).status, 401);
  assert.equal((await pedir("open")).status, 404);          // sin empezar
  assert.equal((await pedir("unicorn")).status, 404);
  assert.equal((await pedir("shelf", "season=2020-01-01")).status, 404);
});

test("con el voto oculto la tarjeta no nombra el ranking", async () => {
  const abierta = await png(await pedir("climb"));
  lector.oculto = true;
  const oculta = await png(await pedir("climb"));
  Object.assign(lector, { oculto: false, sinRanking: true });
  const sinRanking = await png(await pedir("climb"));
  lector.sinRanking = false;
  assert.ok(!oculta.equals(abierta));
  assert.ok(oculta.equals(sinRanking));
});
