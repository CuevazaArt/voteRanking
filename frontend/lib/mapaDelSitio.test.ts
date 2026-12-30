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

/** ¿Puede un robot leer esta dirección? Como lo entienden los buscadores: gana la regla más larga. */
const puedeLeer = (direccion: string, prohibidas: string[]) => !prohibidas.some((regla) =>
  new RegExp(`^${regla.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}`).test(direccion));

test("se puede leer todo menos el puente del foro y las vistas repetidas del mapa, la búsqueda y el histórico", () => {
  const { rules, sitemap } = permisosDeLectura(SITIO);
  assert.equal(sitemap, "https://example.test/sitemap.xml");
  const [todos, tarjetas] = rules as { userAgent: string | string[]; allow: string; disallow: string | string[] }[];
  assert.equal(todos!.userAgent, "*");
  assert.equal(todos!.allow, "/");
  const no = todos!.disallow as string[];
  for (const d of ["/api/names", "/en/galaxy?at=node:12", "/ja/galaxy?at=random", "/en/search?q=Nature", "/de/archive?page=2"]) assert.ok(!puedeLeer(d, no), d);
  // Todo lo que el mapa del sitio ofrece se puede leer, y también los votos preparados.
  for (const { url } of mapaDelSitio(SITIO, ["best-fruit"])) assert.ok(puedeLeer(new URL(url).pathname, no), url);
  for (const d of ["/en/vote/best-fruit/banana", "/en/topic/best-fruit?vote=banana", "/en/galaxy", "/en/search"]) assert.ok(puedeLeer(d, no), d);
  // Quien arma la tarjeta de un enlace compartido puede abrir la vista que alguien compartió.
  assert.ok(tarjetas!.userAgent.includes("Twitterbot"));
  assert.ok(puedeLeer("/en/galaxy?at=node:12", [tarjetas!.disallow].flat()));
});
