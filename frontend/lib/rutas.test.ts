// Every page address and public folder is in English, and every Spanish address
// that already existed still leads to its new place with a permanent redirect,
// in all six languages (rule of the project, 17 Dec 2026). Since 24 Dec 2026 the
// addresses also use the words of docs/GLOSARIO.md, and a topic's address no
// longer carries its galaxy.
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { createRequire } from "node:module";
import { CODIGOS } from "./i18n/idiomas.ts";
import { COMENTARIOS, GRAN_CINTA, MISIONES, rutaDeComentario, rutaDeLaSala, rutaDelHilo, rutaDelTema, rutaDelVoto, SALA, TROFEOS, TROVE } from "./rutas.ts";

// El mismo lector de patrones con el que Next.js atiende las redirecciones.
const { match, compile } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as {
  match(patron: string): (ruta: string) => false | { params: Record<string, string | string[]> };
  compile(patron: string, opciones?: { validate?: boolean }): (params: Record<string, string | string[]>) => string;
};
type Regla = { source: string; destination: string; permanent: boolean };

/** Sigue las redirecciones de una dirección, como el navegador: a dónde llega y en cuántos pasos. */
async function seguir(ruta: string): Promise<{ llega: string; pasos: number }> {
  const { rutasMudadas } = (await import("../next.config.mjs")) as { rutasMudadas: Regla[] };
  let pasos = 0;
  for (; pasos < 5; pasos++) {
    const regla = rutasMudadas.map((r) => [r, match(r.source)(ruta)] as const).find(([, m]) => m);
    if (!regla || !regla[1]) break;
    ruta = compile(regla[0].destination, { validate: false })(regla[1].params);
  }
  return { llega: ruta, pasos };
}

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
    // Una carpeta sola no es una página: /guide existía como carpeta y daba 404.
    assert.ok(["page.tsx", "route.tsx"].some((archivo) => existsSync(join(PAGINAS, carpeta, archivo))), `${nueva} has a page`);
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

test("each old tema address leads to a tema in a founding catalog", async () => {
  const { RANKINGS_MUDADOS, rutasMudadas } = await import("../next.config.mjs");
  const { TEMAS } = await import("./pruebas/catalogos.ts");
  // Only the founding catalogs: the sample catalog is not loaded in production
  // (VR_SEED_EXAMPLE=0), so a redirect into it would end on a missing page.
  const existen = new Set(TEMAS.map((t) => `${t.galaxy}/${t.slug}`));
  const nombres = new Set(TEMAS.map((t) => t.slug));
  for (const [vieja, nueva] of RANKINGS_MUDADOS as [string, string][]) {
    assert.ok(existen.has(nueva), nueva);
    assert.ok(!existen.has(vieja), vieja);
    const tema = nueva.split("/")[1];
    assert.ok(nombres.has(tema), tema);
    assert.deepEqual(await seguir(`/r/${vieja}`), { llega: `/topic/${tema}`, pasos: 1 });
    assert.deepEqual(await seguir(`/ja/r/${vieja}/image`), { llega: `/ja/topic/${tema}/image`, pasos: 1 });
  }
});

test("las direcciones de hoy", () => {
  assert.equal(rutaDelTema("most-fascinating-planet"), "/topic/most-fascinating-planet");
  assert.equal(rutaDelVoto("most-fascinating-planet", "saturn"), "/vote/most-fascinating-planet/saturn");
  assert.equal(rutaDeComentario("ñ/x", 3), "/topic/%C3%B1%2Fx/comment/3");
  assert.equal(rutaDelHilo(7), "/jury-room/thread/7");
  assert.equal(rutaDelHilo(7, 12), "/jury-room/thread/7#m12");
  assert.equal(rutaDeLaSala("best-fruit"), "/jury-room?topic=best-fruit");
  assert.deepEqual([TROVE, MISIONES, TROFEOS, COMENTARIOS], ["/trove", "/trove/missions", "/trove/trophies", "/trove/comments"]);
  for (const ruta of [TROVE, MISIONES, TROFEOS, COMENTARIOS]) assert.ok(existsSync(join(PAGINAS, ruta, "page.tsx")), ruta);
});

test("las direcciones que tuvo Trove llevan a su pestaña en un solo paso", async () => {
  for (const [vieja, nueva] of [
    ["/my-votes", TROVE], ["/my-votes/missions", MISIONES], ["/my-votes/trophies", TROFEOS], ["/mis-votos", TROVE], ["/missions", MISIONES],
  ]) for (const idioma of ["", "/es", "/ko"]) {
    assert.deepEqual(await seguir(`${idioma}${vieja}`), { llega: `${idioma}${nueva}`, pasos: 1 });
  }
});

test("la guía de la wallet se alcanza desde /guia y desde /guide, sin dar vueltas", async () => {
  for (const vieja of ["/guia", "/guide", "/guia/wallet"]) for (const idioma of ["", "/es", "/ja"]) {
    assert.deepEqual(await seguir(`${idioma}${vieja}`), { llega: `${idioma}/guide/wallet`, pasos: 1 });
  }
  for (const idioma of ["", "/en", "/de"]) {
    assert.deepEqual(await seguir(`${idioma}/guide/wallet`), { llega: `${idioma}/guide/wallet`, pasos: 0 });
  }
});

test("una dirección con la galaxia lleva al mismo tema sin ella", async () => {
  for (const [vieja, nueva] of [
    ["/r/science/most-fascinating-planet", "/topic/most-fascinating-planet"],
    ["/en/r/science/most-fascinating-planet", "/en/topic/most-fascinating-planet"],
    ["/es/r/science/most-fascinating-planet/comment/12", "/es/topic/most-fascinating-planet/comment/12"],
    ["/es/r/science/most-fascinating-planet/comment/12/image", "/es/topic/most-fascinating-planet/comment/12/image"],
    ["/es/r/science/most-fascinating-planet/comentario/12", "/es/topic/most-fascinating-planet/comment/12"],
    ["/de/r/lenguajes/mejor-lenguaje/comentario/3/imagen", "/de/topic/best-programming-language/comment/3/image"],
    ["/r/languages/best", "/topic/best-programming-language"],
    ["/en/vote/science/most-fascinating-planet/saturn", "/en/vote/most-fascinating-planet/saturn"],
    ["/en/vote/science/most-fascinating-planet/saturn/image", "/en/vote/most-fascinating-planet/saturn/image"],
    ["/voto/science/most-fascinating-planet/saturn/imagen", "/vote/most-fascinating-planet/saturn/image"],
    ["/ko/forum/thread/7", "/ko/jury-room/thread/7"],
    ["/foro/hilo/7", "/jury-room/thread/7"],
    ["/pt/forum", "/pt/jury-room"],
    ["/ribbon", "/grand-ribbon"],
  ]) {
    const { llega, pasos } = await seguir(vieja);
    assert.equal(llega, nueva, vieja);
    assert.ok(pasos <= 2, `${vieja}: ${pasos} pasos`);
  }
});

test("una dirección de hoy no redirige", async () => {
  const deHoy = [
    rutaDelTema("best-fruit"), `${rutaDelTema("best-fruit")}/image`, rutaDeComentario("best-fruit", 3), `${rutaDeComentario("best-fruit", 3)}/image`,
    rutaDelVoto("best-fruit", "mango"), `${rutaDelVoto("best-fruit", "mango")}/image`,
    SALA, rutaDelHilo(7), `${rutaDelHilo(7)}/image`, `${SALA}/moderation`, GRAN_CINTA, "/galaxy", "/archive", TROVE, MISIONES, TROFEOS, COMENTARIOS,
  ];
  for (const ruta of deHoy) for (const idioma of ["", "/en", "/ja"]) {
    assert.deepEqual(await seguir(`${idioma}${ruta}`), { llega: `${idioma}${ruta}`, pasos: 0 });
  }
});
