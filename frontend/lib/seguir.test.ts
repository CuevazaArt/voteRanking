import assert from "node:assert/strict";
import { test } from "node:test";
import { faseDe, renglones, type Novedades } from "./seguir.ts";

const SATURNO = { candidate: "saturn", name: "Saturn" };

test("la tarjeta pregunta, dice que ya cuenta o que la semana está llena", () => {
  const con = { favorite: SATURNO, followed: false, counted: 1, limit: 3 };
  assert.equal(faseDe(con), "preguntar");
  assert.equal(faseDe({ ...con, followed: true }), "cuenta");
  assert.equal(faseDe({ ...con, counted: 3 }), "llena");
  // Este tema puede ser uno de los tres.
  assert.equal(faseDe({ ...con, counted: 3, followed: true }), "cuenta");
  assert.equal(faseDe({ ...con, favorite: null }), "nada");
});

test("lo que cambió se dice en orden y sin inventar noticias", () => {
  const n: Novedades = { since: "2027-01-05T00:00:00Z", place: { was: 1, is: 2 }, gained: { candidate: "jupiter", name: "Jupiter", votes: 4 }, messages: 2 };
  assert.deepEqual(renglones(n), [
    { tipo: "bajo", de: 1, a: 2 }, { tipo: "recibio", candidate: "jupiter", name: "Jupiter", votos: 4 }, { tipo: "mensajes", n: 2 },
  ]);
  assert.deepEqual(renglones({ ...n, place: { was: 3, is: 1 } })[0], { tipo: "subio", de: 3, a: 1 });
  assert.deepEqual(renglones({ ...n, place: { was: 2, is: 2 } })[0], { tipo: "igual", a: 2 });
  assert.deepEqual(renglones({ since: n.since, place: { was: 2, is: 2 }, gained: null, messages: 0 }), []);
  assert.deepEqual(renglones({ since: n.since, place: null, gained: null, messages: 1 }), [{ tipo: "mensajes", n: 1 }]);
  assert.deepEqual(renglones(null), []);
});
