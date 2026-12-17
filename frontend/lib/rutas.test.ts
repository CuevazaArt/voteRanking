// Every page address and public folder is in English, and every Spanish address
// that already existed still leads to its new place with a permanent redirect,
// in all six languages (rule of the project, 17 Dec 2026).
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { CODIGOS } from "./i18n/idiomas.ts";

const FRONT = join(import.meta.dirname, "..");
const PAGINAS = join(FRONT, "app", "[lang]");

function carpetas(dir: string, base = ""): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (!statSync(p).isDirectory()) return [];
    const r = `${base}/${n}`;
    return [r, ...carpetas(p, r)];
  });
}

const ESPANOL = /^(soporte|terminos|privacidad|animaciones|apoyar|buscar|contacto|bandeja|foro|hilo|moderacion|traducciones|guia|identidad|imagen|mis-votos|red|teatro|voto|comentario|resto|postulados|marcas|redes|iconos|escenas)$/;

test("no page or public folder keeps a Spanish name", () => {
  for (const ruta of carpetas(PAGINAS)) {
    for (const pedazo of ruta.split("/").filter(Boolean)) {
      assert.doesNotMatch(pedazo.replace(/^\[\.*|\]$/g, ""), ESPANOL, ruta);
    }
  }
  for (const ruta of carpetas(join(FRONT, "public"))) {
    for (const pedazo of ruta.split("/").filter(Boolean)) assert.doesNotMatch(pedazo, ESPANOL, `public${ruta}`);
  }
});

test("each old address redirects for good to a page that exists, with and without language", async () => {
  const { PAGINAS_MUDADAS, CARPETAS_MUDADAS, rutasMudadas } = await import("../next.config.mjs");
  const reglas = new Map(rutasMudadas.map((r: { source: string; destination: string; permanent: boolean }) => [r.source, r]));
  const idiomas = `(${CODIGOS.join("|")})`;
  for (const [vieja, nueva] of PAGINAS_MUDADAS as [string, string][]) {
    const carpeta = nueva.replace(/:(\w+)/g, "[$1]");
    assert.ok(existsSync(join(PAGINAS, carpeta)), `${nueva} has a page`);
    const sola = reglas.get(`/${vieja}`);
    const conIdioma = reglas.get(`/:lang${idiomas}/${vieja}`);
    assert.ok(sola?.permanent && sola.destination === `/${nueva}`, `/${vieja}`);
    assert.ok(conIdioma?.permanent && conIdioma.destination === `/:lang/${nueva}`, `/:lang/${vieja}`);
  }
  for (const [vieja, nueva] of CARPETAS_MUDADAS as [string, string][]) {
    assert.ok(existsSync(join(FRONT, "public", nueva)), `public/${nueva}`);
    const regla = reglas.get(vieja.includes(".") ? `/${vieja}` : `/${vieja}/:file*`);
    assert.ok(regla?.permanent, vieja);
  }
});

test("each old ranking address leads to a ranking in a founding catalog", async () => {
  const { RANKINGS_MUDADOS, rutasMudadas } = await import("../next.config.mjs");
  const { readFileSync } = await import("node:fs");
  // Only the founding catalogs: the sample catalog is not loaded in production
  // (VR_SEED_EXAMPLE=0), so a redirect into it would end on a missing page.
  const catalogos = ["../data/catalogos/cripto-y-codigo.json", "../data/catalogos/opinion-general.json"];
  const existen = new Set(catalogos.flatMap((c) => JSON.parse(readFileSync(join(FRONT, c), "utf8")).rankings
    .map((r: { community: string; slug: string }) => `${r.community}/${r.slug}`)));
  // The general ranking is created by the lector itself (paradigma.py), with or without a seed.
  const paradigma = readFileSync(join(FRONT, "../indexer/voteranking_indexer/paradigma.py"), "utf8");
  const general = (nombre: string) => paradigma.match(new RegExp(`^${nombre} = "([^"]+)"`, "m"))?.[1];
  existen.add(`${general("GENERAL_COMMUNITY")}/${general("GENERAL_RANKING")}`);
  const fuentes = new Set(rutasMudadas.map((r: { source: string }) => r.source));
  for (const [vieja, nueva] of RANKINGS_MUDADOS as [string, string][]) {
    assert.ok(existen.has(nueva), nueva);
    assert.ok(!existen.has(vieja), vieja);
    assert.ok(fuentes.has(`/r/${vieja}/:rest*`) && fuentes.has(`/:lang(${CODIGOS.join("|")})/r/${vieja}/:rest*`), vieja);
  }
});
