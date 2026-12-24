import assert from "node:assert/strict";
import { test } from "node:test";
import { conBorrador, DIAS_DEL_BORRADOR, leerBorradores, respuestaPendiente, type Borradores } from "./borradores.ts";

const AHORA = Date.parse("2027-01-10T12:00:00Z");
const DIA = 86_400_000;

test("un borrador se guarda, se lee igual y se olvida al vaciarlo", () => {
  let todos = conBorrador({}, "hilo:7", { texto: "Saturn has rings", favorito: "saturn" }, AHORA);
  todos = conBorrador(todos, "abrir", { texto: "", titulo: "Best dragon?", tipo: "ranking_proposal" }, AHORA + 1);
  assert.deepEqual(leerBorradores(JSON.stringify(todos), AHORA + 2), todos);
  todos = conBorrador(todos, "hilo:7", { texto: "  ", favorito: "saturn" }, AHORA + 3);
  assert.deepEqual(Object.keys(todos), ["abrir"]);
  assert.deepEqual(conBorrador(todos, "abrir", null, AHORA), {});
});

test("lo viejo y lo raro no vuelven", () => {
  const viejo = { "hilo:1": { texto: "x", at: AHORA - (DIAS_DEL_BORRADOR + 1) * DIA }, "hilo:2": { texto: "y", at: AHORA - DIA } };
  assert.deepEqual(Object.keys(leerBorradores(JSON.stringify(viejo), AHORA)), ["hilo:2"]);
  for (const raro of [null, "", "x", "[]", "null", '{"a":null}', '{"a":{"texto":3,"at":1}}', '{"a":{"texto":"x"}}']) {
    assert.deepEqual(leerBorradores(raro, 0), {}, String(raro));
  }
  // Un tipo que no existe se queda en el de siempre, y nada más viaja.
  const [b] = Object.values(leerBorradores(JSON.stringify({ a: { texto: "x", at: AHORA, tipo: "comments", otra: 1 } }), AHORA));
  assert.deepEqual(b, { texto: "x", at: AHORA });
});

test("no crece sin fin: se quedan los más recientes", () => {
  let todos: Borradores = {};
  for (let i = 0; i < 30; i++) todos = conBorrador(todos, `hilo:${i}`, { texto: "x" }, AHORA + i);
  assert.equal(Object.keys(todos).length, 12);
  assert.ok(todos["hilo:29"] && !todos["hilo:10"]);
});

test("recuerda a qué mensaje se le contestaba, sin confundir hilos", () => {
  const todos = {
    "hilo:7": { texto: "a", at: 9 }, "hilo:7:m12": { texto: "b", at: 1 }, "hilo:7:m15": { texto: "c", at: 2 }, "hilo:71:m3": { texto: "d", at: 5 },
  };
  assert.equal(respuestaPendiente(todos, "hilo:7"), 15);
  assert.equal(respuestaPendiente(todos, "hilo:8"), null);
});
