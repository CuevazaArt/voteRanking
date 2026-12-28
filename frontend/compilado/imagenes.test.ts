// Las imágenes de vista previa que ven las redes al pegar un enlace
// (docs/COMPARTIR.md). Corren después de `npm run build`: levantan el sitio
// con `next start`, sin lector (usa los datos de ejemplo de lib/demo.ts), y
// piden cada tarjeta. Next las compila sin quejarse aunque Satori no entienda
// un estilo: el error solo sale al dibujarlas, y entonces la red se queda sin
// imagen. Por eso aquí se dibujan de verdad.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CODIGOS } from "../lib/i18n/idiomas.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3189;
const SITIO = `http://127.0.0.1:${PUERTO}`;
// Un puerto que no use ninguna otra prueba de esta carpeta: corren a la vez, y con el de otra este sitio
// no arranca y la prueba acaba pidiéndole las imágenes al de ella, que sí recibe las letras (lib/puertos.test.ts).
const PUERTO_SIN_GOOGLE = 3353;
const SIN_GOOGLE = `http://127.0.0.1:${PUERTO_SIN_GOOGLE}`;

/** Las tarjetas: la de la portada, la de un tema y la de un voto, sola y con cada frase de un reto, en cada idioma. */
const IMAGENES: readonly string[] = CODIGOS.flatMap((idioma) => [
  `/${idioma}/image`,
  `/${idioma}/topic/most-powerful/imagen`,
  `/${idioma}/vote/most-powerful/merlin/image`,
  ...[1, 2, 3].map((ask) => `/${idioma}/vote/most-powerful/merlin/image?ask=${ask}`),
]);

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const servidores: ChildProcess[] = [];
let salida = "";

async function arrancar(puerto: number, extra: Record<string, string> = {}) {
  const servidor = spawn(process.execPath, [NEXT, "start", "-p", String(puerto), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1", ...extra },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidores.push(servidor);
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`http://127.0.0.1:${puerto}/es`, { redirect: "manual" })).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) {
      throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    }
    await new Promise((listo) => setTimeout(listo, 300));
  }
}

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
  await arrancar(PUERTO);
});

after(() => { for (const servidor of servidores) servidor.kill(); });

/** Pide una tarjeta. Si el sitio corta la conexión, dice lo que escribió: ahí está el porqué. */
const pedir = (url: string) => fetch(url).catch((err) => { throw new Error(`el sitio cortó la conexión:\n${salida}`, { cause: err }); });

for (const ruta of IMAGENES) {
  test(`${ruta}: se dibuja como PNG de 1200 × 630`, async () => {
    const res = await pedir(`${SITIO}${ruta}`);
    const cuerpo = new Uint8Array(await res.arrayBuffer());
    assert.equal(res.status, 200, salida);
    assert.match(res.headers.get("content-type") ?? "", /^image\/png/);
    assert.deepEqual([...cuerpo.slice(0, 8)], PNG, `no llegó un PNG:\n${salida}`);
    // El tamaño viene en la cabecera IHDR: ancho y alto en 4 bytes cada uno.
    const datos = new DataView(cuerpo.buffer, cuerpo.byteOffset);
    assert.equal(datos.getUint32(16), 1200);
    assert.equal(datos.getUint32(20), 630);
    // Una tarjeta a medias (el dibujo se cortó) pesa muy poco.
    assert.ok(cuerpo.length > 20_000, `la imagen pesa solo ${cuerpo.length} bytes:\n${salida}`);
  });
}

test("cada frase de un reto dibuja su propia tarjeta, y una que no existe, la de siempre", async () => {
  const de = async (que: string) => Buffer.from(await (await pedir(`${SITIO}/en/vote/most-powerful/merlin/image${que}`)).arrayBuffer()).toString("base64");
  const [sola, otra, ...frases] = await Promise.all(["", "?ask=9", "?ask=1", "?ask=2", "?ask=3"].map(de));
  assert.equal(otra, sola);
  assert.equal(new Set([sola, ...frases]).size, 4);
});

test("una tarjeta de un tema que no existe responde 404", async () => {
  const res = await fetch(`${SITIO}/es/topic/no-existe/imagen`);
  await res.text();
  assert.equal(res.status, 404);
});

test("si Google no entrega las letras, las tarjetas se dibujan con la letra genérica", async () => {
  // Otro sitio, recién arrancado: el de arriba ya tiene las letras en memoria (pruebas.env no deja guardarlas en disco).
  await arrancar(PUERTO_SIN_GOOGLE, { NODE_OPTIONS: `--require ${fileURLToPath(new URL("./sinGoogle.cjs", import.meta.url))}` });
  for (const ruta of ["/en/image", "/es/topic/most-powerful/image", "/ja/vote/most-powerful/merlin/image"]) {
    const res = await pedir(`${SIN_GOOGLE}${ruta}`);
    const cuerpo = new Uint8Array(await res.arrayBuffer());
    assert.equal(res.status, 200, `${ruta}\n${salida}`);
    assert.deepEqual([...cuerpo.slice(0, 8)], PNG, `${ruta} no es un PNG:\n${salida}`);
    if (ruta === "/en/image") assert.equal(res.headers.get("cache-control"), "public, max-age=60", "no se guarda un día así");
    assert.ok(cuerpo.length > 20_000, `${ruta} pesa solo ${cuerpo.length} bytes:\n${salida}`);
  }
});
