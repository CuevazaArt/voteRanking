import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RUTAS_DEL_PUENTE, rutaDelLector } from "./rutasDelJurado.ts";

test("una ruta del puente es la misma en el lector", () => {
  assert.equal(rutaDelLector(["me"]), "me");
  assert.equal(rutaDelLector(["threads", "7", "posts"]), "threads/7/posts");
  assert.equal(rutaDelLector(["topics", "a b", "rounds", "3", "fingerprint"]), "topics/a%20b/rounds/3/fingerprint");
  assert.equal(rutaDelLector(["account", "votes", "best-tea"]), "account/votes/best-tea");
});

test("lo que no está en la lista no llega al lector", () => {
  assert.equal(rutaDelLector(["hilos"]), null);
  assert.equal(rutaDelLector(["rankings", "wizards", "most-powerful", "comments"]), null);
  assert.equal(rutaDelLector(["threads", "seven"]), null);
  assert.equal(rutaDelLector(["posts"]), null);
  assert.equal(rutaDelLector([]), null);
});

test("las rutas del puente están en inglés", () => {
  for (const ruta of RUTAS_DEL_PUENTE) assert.match(ruta, /^[a-z:-]+(\/[a-z:-]+)*$/, ruta);
  for (const palabra of ["hilos", "mensajes", "entrar", "salir", "yo", "contacto", "postulaciones", "rondas"]) {
    assert.ok(!RUTAS_DEL_PUENTE.some((r) => r.split("/").includes(palabra)), palabra);
  }
});

test("cada ruta del puente existe en el lector", () => {
  const api = readFileSync(join(import.meta.dirname, "../../indexer/voteranking_indexer/api.py"), "utf8");
  const delLector = new Set([...api.matchAll(/@app\.\w+\("\/jury-room\/([^"]+)"/g)].map((m) => m[1].replace(/\{[^}]+\}/g, "X")));
  for (const ruta of RUTAS_DEL_PUENTE) assert.ok(delLector.has(ruta.replace(/:[nt]/g, "X")), ruta);
});
