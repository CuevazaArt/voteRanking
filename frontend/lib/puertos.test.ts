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
      for (const [, puerto] of readFileSync(new URL(archivo, lugar), "utf8").matchAll(/^const [A-Z]+ = (3\d{3});/gm)) {
        assert.equal(dueños.get(puerto), undefined, `${archivo} y ${dueños.get(puerto)} usan el puerto ${puerto}`);
        dueños.set(puerto, archivo);
      }
    }
    assert.ok(dueños.size > 0);
  });
}
