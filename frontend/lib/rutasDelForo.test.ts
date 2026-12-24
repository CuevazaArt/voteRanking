import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RUTAS_DEL_PUENTE, rutaDelLector } from "./rutasDelForo.ts";

test("las rutas del puente se traducen a las del lector", () => {
  assert.equal(rutaDelLector(["me"]), "yo");
  assert.equal(rutaDelLector(["sign-in", "challenge"]), "entrar/reto");
  assert.equal(rutaDelLector(["threads", "7", "posts"]), "hilos/7/mensajes");
  assert.equal(rutaDelLector(["rankings", "wizards", "most-powerful", "comments"]), "rankings/wizards/most-powerful/comentarios");
  assert.equal(rutaDelLector(["rankings", "a b", "c", "rounds", "3", "fingerprint"]), "rankings/a%20b/c/rondas/3/huella");
  assert.equal(rutaDelLector(["contact", "inbox", "12"]), "contacto/bandeja/12");
});

test("lo que no está en la tabla no llega al lector", () => {
  assert.equal(rutaDelLector(["hilos"]), null);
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

test("cada ruta del lector existe en el lector", () => {
  // El lector ya atiende en /jury-room; estas direcciones de antes las traduce antes.py,
  // y su propia prueba (test_antes.py) revisa que cada una lleve a una que existe.
  const antes = readFileSync(join(import.meta.dirname, "../../indexer/voteranking_indexer/antes.py"), "utf8");
  const delLector = new Set([...antes.matchAll(/"([a-z*~/-]+)": "/g)].map((m) => m[1].replace(/[*~]/g, "X")));
  for (const publica of RUTAS_DEL_PUENTE) {
    const partes = publica.split("/").map((p) => (p === ":n" ? "1" : p.startsWith(":") ? "x" : p));
    const lector = rutaDelLector(partes);
    assert.ok(lector, publica);
    const molde = lector.split("/").map((p, i) => (partes[i] !== publica.split("/")[i] ? "X" : p)).join("/");
    assert.ok(delLector.has(molde), `${publica} -> ${molde}`);
  }
});
