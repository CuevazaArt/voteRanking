import assert from "node:assert/strict";
import { test } from "node:test";
import { ejemplo, esDeEjemplo, LectorCaido, sinEjemplos } from "./lectorCaido.ts";

test("en el servidor del sitio publicado no se enseña el catálogo de ejemplo", () => {
  assert.equal(sinEjemplos({ VERCEL: "1" }, false), true);
});

test("en local y en las pruebas el catálogo de ejemplo sigue saliendo", () => {
  assert.equal(sinEjemplos({}, false), false);
  assert.equal(sinEjemplos({ VERCEL: "0" }, false), false);
});

test("mientras Vercel compila no se falla: una caída corta no tumba la publicación", () => {
  assert.equal(sinEjemplos({ VERCEL: "1", NEXT_PHASE: "phase-production-build" }, false), false);
});

test("en el navegador nunca se falla: ahí cada pantalla ya trata el respaldo como una falla", () => {
  assert.equal(sinEjemplos({ VERCEL: "1" }, true), false);
});

test("solo el respaldo marcado es de ejemplo; uno vacío sigue sirviendo", () => {
  const magos = ejemplo(() => ["Merlin"]);
  assert.deepEqual(magos(), ["Merlin"]);
  assert.equal(esDeEjemplo(magos), true);
  assert.equal(esDeEjemplo(() => null), false);
  assert.equal(esDeEjemplo(undefined), false);
});

test("el error dice qué lectura falló", () => {
  const e = new LectorCaido("/topics");
  assert.equal(e.name, "LectorCaido");
  assert.match(e.message, /\/topics/);
});
