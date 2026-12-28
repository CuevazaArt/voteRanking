import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RUTAS_DEL_PUENTE, rutaDelLector } from "./rutasDelJurado.ts";

test("una ruta del puente es la misma en el lector", () => {
  assert.equal(rutaDelLector(["me"]), "me");
  assert.equal(rutaDelLector(["threads", "7", "posts"]), "threads/7/posts");
  assert.equal(rutaDelLector(["topics", "a b", "rounds", "3", "fingerprint"]), "topics/a%20b/rounds/3/fingerprint");
  assert.equal(rutaDelLector(["account", "votes", "best-tea"]), "account/votes/best-tea");
});

const CODIGO = "abcd2345wxyz";

test("un perfil y un reto se piden solo con un código de verdad", () => {
  assert.equal(rutaDelLector(["profiles", CODIGO]), `profiles/${CODIGO}`);
  assert.equal(rutaDelLector(["challenges", CODIGO, "answer"]), `challenges/${CODIGO}/answer`);
  for (const mal of ["1", "../me", "abcd2345wxy", "abcd2345wxyzz", "ABCD2345WXYZ", "abcd2345wxl0"]) assert.equal(rutaDelLector(["profiles", mal]), null, mal);
});

test("un pago se pide solo con su identificador entero", () => {
  const pago = "ab12".repeat(16);
  assert.equal(rutaDelLector(["account", "payments", pago]), `account/payments/${pago}`);
  for (const mal of ["1", "../me", pago.slice(1), `${pago}0`, "z".repeat(64)]) assert.equal(rutaDelLector(["account", "payments", mal]), null, mal);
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
  for (const ruta of RUTAS_DEL_PUENTE) assert.ok(delLector.has(ruta.replace(/:[ntcx]/g, "X")), ruta);
});

// El 24 de diciembre las direcciones de los temas cambiaron, y el comentario de después de votar
// armaba la suya cortando la de antes: el puente contestaba que no existía.
test("lo que pide cada componente está en la lista del puente", () => {
  const carpetas = ["../components", "."].map((c) => join(import.meta.dirname, c));
  const pedidas: string[] = [];
  for (const carpeta of carpetas) {
    for (const archivo of readdirSync(carpeta).filter((a) => /\.tsx?$/.test(a) && !a.includes(".test."))) {
      const codigo = readFileSync(join(carpeta, archivo), "utf8");
      for (const [, texto] of codigo.matchAll(/forumApi(?:<[^(]*>)?\(\s*["`]([^"`?]+)/g)) {
        if (/^\$\{/.test(texto)) continue; // la arma una variable, que se prueba con su componente
        pedidas.push(`${archivo}: ${texto}`);
        const partes = texto.replace(/\$\{[^}]*code\}/g, CODIGO).replace(/\$\{[^}]*\}/g, "1").split("/");
        assert.notEqual(rutaDelLector(partes), null, `${archivo} pide "${texto}", que no existe`);
      }
    }
  }
  assert.ok(pedidas.length > 40, `solo se encontraron ${pedidas.length}: la prueba dejó de leer el código`);
});
