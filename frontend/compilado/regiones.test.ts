// Los rankings hermanos por región, vistos en el sitio ya compilado
// (docs/REGIONES.md). Estas pruebas corren después de `npm run build`:
// levantan el sitio con `next start`, sin lector, y piden las páginas de la
// familia de ejemplo (lib/demo.ts). Así se revisa lo que de verdad llega al
// navegador: las fichas con tu región primero, el ranking que agrupa con la
// suma de sus hermanos y la búsqueda ordenada por región.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { textos } from "../lib/i18n/index.ts";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const NEXT = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const PUERTO = 3187;
const SITIO = `http://127.0.0.1:${PUERTO}`;
const HERMANOS = ["en", "es", "ja", "ko", "pt", "de"].map((idioma) => `best-dessert-${idioma}`);

let servidor: ChildProcess | null = null;
let salida = "";

const pedir = async (ruta: string) => {
  const res = await fetch(`${SITIO}${ruta}`, { redirect: "manual" });
  return { estado: res.status, html: await res.text() };
};

/** Los rankings a los que lleva un bloque de la página, en el orden en que salen. */
const destinos = (html: string, bloque: RegExp) => {
  const [trozo = ""] = html.match(bloque) ?? [];
  return [...trozo.matchAll(/href="\/[a-z]{2}\/r\/desserts\/([^"?#]+)"/g)].map((m) => m[1]);
};
const fichas = (etiqueta: string) => new RegExp(`<nav aria-label="${etiqueta}"[\\s\\S]*?</nav>`);

before(async () => {
  assert.ok(existsSync(NEXT), "falta next: corre antes npm ci y npm run build");
  servidor = spawn(process.execPath, [NEXT, "start", "-p", String(PUERTO), "-H", "127.0.0.1"], {
    cwd: RAIZ,
    // Sin lector: el sitio usa los datos de ejemplo, donde vive la familia.
    env: { ...process.env, NEXT_PUBLIC_INDEXER_URL: "http://127.0.0.1:9", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  servidor.stdout?.on("data", (d) => { salida += String(d); });
  servidor.stderr?.on("data", (d) => { salida += String(d); });
  const limite = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(`${SITIO}/es/search`, { redirect: "manual" })).status < 500) return;
    } catch { /* todavía no escucha */ }
    if (servidor.exitCode !== null || Date.now() > limite) {
      throw new Error(`el sitio compilado no arrancó:\n${salida}`);
    }
    await new Promise((listo) => setTimeout(listo, 300));
  }
});

after(() => { servidor?.kill(); });

test("el ranking que agrupa: suma a sus hermanos, no se vota ahí y tu región va primero", async () => {
  const t = textos("es").ranking;
  const { estado, html } = await pedir("/es/r/desserts/best-dessert");
  assert.equal(estado, 200, salida);
  // Las fichas: Español (tu región), todas las regiones y después las demás.
  assert.deepEqual(
    destinos(html, fichas(t.regiones.etiqueta)),
    ["best-dessert-es", "best-dessert", ...HERMANOS.filter((h) => h !== "best-dessert-es")],
  );
  assert.ok(html.includes(t.regiones.todas));
  assert.ok(html.includes(t.regiones.tuya));
  // No se vota aquí: invita a votar en cada región, la tuya primero.
  assert.ok(html.includes(`>${t.regiones.votar.titulo}</h2>`));
  assert.ok(html.includes(t.regiones.votar.entrada));
  assert.deepEqual(
    destinos(html, /<ul class="region-list">[\s\S]*?<\/ul>/),
    ["best-dessert-es", ...HERMANOS.filter((h) => h !== "best-dessert-es")],
  );
  // Voto por voto: 21 + 27 + 24 + 16 + 19 + 14 votos de ejemplo en sus seis regiones.
  assert.ok(html.includes(t.datos.votosEnTemporada(121)), "la suma de los hermanos");
  assert.ok(html.includes(t.regiones.suma(6)));
  // La tabla de la gráfica trae una columna por región.
  assert.ok(html.includes(t.regiones.grafica.tabla));
  for (const region of ["Español", "English", "日本語", "한국어", "Português", "Deutsch"]) {
    assert.ok(html.includes(`<th scope="col">${region}</th>`), region);
  }
  // El que agrupa no tiene temporadas propias.
  assert.ok(!html.includes(`>${t.temporadas.titulo}</h2>`));
});

test("el idioma de la dirección decide qué región va primero", async () => {
  const t = textos("ja").ranking;
  const { estado, html } = await pedir("/ja/r/desserts/best-dessert");
  assert.equal(estado, 200, salida);
  assert.deepEqual(
    destinos(html, fichas(t.regiones.etiqueta)),
    ["best-dessert-ja", "best-dessert", ...HERMANOS.filter((h) => h !== "best-dessert-ja")],
  );
  assert.ok(html.includes(`>${t.regiones.votar.titulo}</h2>`));
});

test("un hermano: se vota en él y enlaza al ranking que agrupa", async () => {
  const t = textos("es").ranking;
  const { estado, html } = await pedir("/es/r/desserts/best-dessert-es");
  assert.equal(estado, 200, salida);
  assert.deepEqual(
    destinos(html, fichas(t.regiones.etiqueta)),
    ["best-dessert-es", "best-dessert", ...HERMANOS.filter((h) => h !== "best-dessert-es")],
  );
  // La nota de la cabecera lleva al que agrupa, y aquí sí hay temporadas.
  assert.deepEqual(destinos(html, /<p class="note region-note">[\s\S]*?<\/p>/), ["best-dessert"]);
  assert.ok(!html.includes(`>${t.regiones.votar.titulo}</h2>`));
  assert.ok(html.includes(`>${t.temporadas.titulo}</h2>`));
  assert.ok(html.includes(t.datos.votosEnTemporada(27)));
});

test("la búsqueda pone primero los rankings de tu región y no esconde ninguno", async () => {
  const { estado, html } = await pedir("/pt/search?q=dessert");
  assert.equal(estado, 200, salida);
  assert.deepEqual(
    destinos(html, /<section aria-labelledby="res-rankings"[\s\S]*?<\/section>/),
    ["best-dessert-pt", "best-dessert", ...HERMANOS.filter((h) => h !== "best-dessert-pt")],
  );
  assert.ok(html.includes(textos("pt").buscar.todasLasRegiones));
});

test("un ranking sin familia por región se ve como antes", async () => {
  const t = textos("es").ranking;
  const { estado, html } = await pedir("/es/r/wizards/most-powerful");
  assert.equal(estado, 200, salida);
  assert.ok(!html.includes(`<nav aria-label="${t.regiones.etiqueta}"`));
  assert.ok(!html.includes(`>${t.regiones.votar.titulo}</h2>`));
  assert.ok(html.includes(`<nav aria-label="${t.familia.etiqueta}"`), "sus dimensiones siguen ahí");
});
