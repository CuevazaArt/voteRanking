import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { CODIGOS } from "./i18n/idiomas.ts";
import { mapaDelSitio, PAGINAS_PARA_TODOS, permisosDeLectura } from "./mapaDelSitio.ts";

const SITIO = "https://example.test/";

test("cada página y cada tema salen una vez por idioma, con su dirección entera", () => {
  const mapa = mapaDelSitio(SITIO, ["best-fruit"]);
  assert.equal(mapa.length, (PAGINAS_PARA_TODOS.length + 1) * CODIGOS.length);
  assert.equal(new Set(mapa.map((x) => x.url)).size, mapa.length);
  assert.ok(mapa.every((x) => x.url.startsWith("https://example.test/")));
  const tema = mapa.find((x) => x.url === "https://example.test/ko/topic/best-fruit");
  assert.equal(tema?.alternates?.languages?.de, "https://example.test/de/topic/best-fruit");
});

test("las páginas del mapa existen y ninguna pide quedar fuera de los buscadores", async () => {
  const { readFileSync } = await import("node:fs");
  for (const ruta of PAGINAS_PARA_TODOS) {
    const archivo = new URL(`../app/[lang]${ruta === "/" ? "" : ruta}/page.tsx`, import.meta.url);
    assert.ok(existsSync(archivo), ruta);
    // La gran cinta solo lo pide en su versión de muestra.
    if (ruta !== "/grand-ribbon") assert.doesNotMatch(readFileSync(archivo, "utf8"), /index: false/, ruta);
  }
});

test("todo se puede leer menos el puente del foro", () => {
  assert.deepEqual(permisosDeLectura(SITIO), {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: "https://example.test/sitemap.xml",
  });
});
