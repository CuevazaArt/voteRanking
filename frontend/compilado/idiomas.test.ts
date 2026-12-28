// A dónde manda el sitio compilado cada dirección que llega sin idioma
// (docs/IDIOMAS.md). Corre después de `npm run build`: levanta el sitio con
// `next start` y mira solo la redirección de middleware.ts, sin seguirla.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3361;
const SITIO = `http://127.0.0.1:${PUERTO}`;

let servidor: ChildProcess | null = null;
let salida = "";

before(async () => {
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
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

after(() => { servidor?.kill(); });

const ESPANOL = "es-MX,es;q=0.9,en;q=0.8";

/** Pide una dirección sin seguir la redirección, con lo que diga el navegador y lo elegido con el botón. */
const pedir = (ruta: string, navegador: string, elegido?: string) =>
  fetch(`${SITIO}${ruta}`, {
    redirect: "manual",
    headers: { "accept-language": navegador, ...(elegido ? { cookie: `vr-idioma=${elegido}` } : {}) },
  });

/** A dónde manda, sin el dominio. */
function destino(res: Response): string {
  assert.equal(res.status, 307, salida);
  const url = new URL(res.headers.get("location")!, SITIO);
  return url.pathname + url.search;
}

test("sin idioma en la dirección, el sitio abre en el del navegador", async () => {
  for (const [navegador, ruta, va] of [
    [ESPANOL, "/", "/es"],
    ["pt-BR,pt;q=0.9,en;q=0.8", "/", "/pt"],
    ["ja", "/jury-room", "/ja/jury-room"],
    ["en;q=0.4,de;q=0.9", "/topic/best-dessert?vote=flan", "/de/topic/best-dessert?vote=flan"],
    // El QR de un voto sigue la misma regla.
    [ESPANOL, "/A", "/es?qr=a"],
    ["ko-KR,ko;q=0.9", "/B", "/ko?qr=b"],
    // Ninguno de los seis, o nada dicho (los buscadores): inglés.
    ["fr-FR,fr;q=0.9", "/", "/en"],
    ["*", "/jury-room", "/en/jury-room"],
    ["https://otro.example", "/", "/en"],
  ]) assert.equal(destino(await pedir(ruta, navegador)), va, `${ruta} con ${navegador}`);
});

test("lo elegido con el botón manda sobre el navegador", async () => {
  assert.equal(destino(await pedir("/", ESPANOL, "en")), "/en");
  assert.equal(destino(await pedir("/jury-room", ESPANOL, "ja")), "/ja/jury-room");
  assert.equal(destino(await pedir("/A", ESPANOL, "de")), "/de?qr=a");
});

test("una dirección que ya trae idioma se queda como está", async () => {
  const res = await pedir("/ja", ESPANOL, "de");
  assert.equal(res.status, 200, salida);
  assert.match(await res.text(), /<html[^>]* lang="ja"/);
});

test("la redirección no se guarda para otra persona y no deja nada en el navegador", async () => {
  for (const ruta of ["/", "/A"]) {
    const res = await pedir(ruta, ESPANOL);
    assert.match(res.headers.get("cache-control") ?? "", /no-store/, ruta);
    assert.match(res.headers.get("vary") ?? "", /accept-language/i, ruta);
    assert.match(res.headers.get("vary") ?? "", /cookie/i, ruta);
    assert.equal(res.headers.get("set-cookie"), null, ruta);
  }
});
