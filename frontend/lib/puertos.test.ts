// Las pruebas de una misma carpeta corren a la vez, y cada una levanta su
// propio sitio: con el mismo puerto, una acaba probando el sitio de otra.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

for (const carpeta of ["compilado", "navegador", "navegador-cuenta"]) {
  test(`${carpeta}: cada prueba usa sus propios puertos`, () => {
    const lugar = new URL(`../${carpeta}/`, import.meta.url);
    const dueños = new Map<string, string>();
    for (const archivo of readdirSync(lugar).filter((a) => a.endsWith(".test.ts"))) {
      for (const [, puerto] of readFileSync(new URL(archivo, lugar), "utf8").matchAll(/^const [A-Z_]+ = (3\d{3});/gm)) {
        assert.equal(dueños.get(puerto), undefined, `${archivo} y ${dueños.get(puerto)} usan el puerto ${puerto}`);
        dueños.set(puerto, archivo);
      }
    }
    assert.ok(dueños.size > 0);
  });
}

test("los puertos con nombre largo también se revisan", () => {
  // El 28 de diciembre de 2026 dos pruebas de `compilado` usaban el 3351: una lo llamaba PUERTO y la otra
  // PUERTO_SIN_GOOGLE, y la revisión de arriba solo veía los nombres sin guion bajo.
  const imagenes = readFileSync(new URL("../compilado/imagenes.test.ts", import.meta.url), "utf8");
  assert.equal([...imagenes.matchAll(/^const [A-Z_]+ = (3\d{3});/gm)].length, 2, "imagenes.test.ts levanta dos sitios, cada uno con su puerto");
});

test("los sitios de prueba no comparten páginas guardadas en disco", async () => {
  // Uno leía la página que otro escribía y la servía cortada: así falló P12 el 24 de diciembre de 2026.
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { scripts: Record<string, string> };
  for (const nombre of ["test:compilado", "test:navegador", "test:cuenta"]) assert.match(scripts[nombre], /--env-file=pruebas\.env /, nombre);
  assert.match(readFileSync(new URL("../pruebas.env", import.meta.url), "utf8"), /^VR_PAGINAS_EN_MEMORIA=1$/m);
  const { paginasEnDisco } = await import("../next.config.mjs") as { paginasEnDisco: (entorno: Record<string, string | undefined>) => boolean };
  assert.equal(paginasEnDisco({ VR_PAGINAS_EN_MEMORIA: "1" }), false);
  assert.equal(paginasEnDisco({}), true, "el sitio publicado no cambia");
});
