import assert from "node:assert/strict";
import { test } from "node:test";
import type { Respuesta } from "./forum.ts";
import { anotarVistas, direccionDeRespuesta, leerVistas, porVer } from "./respuestas.ts";

const r = (id: number, con: Partial<Respuesta> = {}): Respuesta => ({
  id, thread_id: 7, kind: "discussion", title: "x", lang: "en", created_at: "2027-01-01T00:00:00Z", author: "rA", excerpt: "x", to: "post", ranking: null, ...con,
});
const RANKING = { community: "flavors", slug: "best fruit", title: "x" };

test("solo queda por ver lo que no se dio por visto ni se leyó en su hilo", () => {
  const todas = [r(12), r(9), r(8, { thread_id: 3 }), r(5)];
  assert.deepEqual(porVer(todas, 0, {}).map((x) => x.id), [12, 9, 8, 5]);
  assert.deepEqual(porVer(todas, 8, {}).map((x) => x.id), [12, 9]);
  assert.deepEqual(porVer(todas, 0, { 7: { hasta: 9, cuenta: 3, at: 1 } }).map((x) => x.id), [12, 8]);
  // Haber abierto la sección para moderar no es haber leído el comentario en su ranking.
  assert.equal(porVer([r(4, { kind: "comments", ranking: RANKING })], 0, { 7: { hasta: 9, cuenta: 3, at: 1 } }).length, 1);
});

test("cada wallet lleva su cuenta, y no retrocede", () => {
  const una = anotarVistas({}, "rA", 10);
  assert.deepEqual(anotarVistas(una, "rA", 4), { rA: 10 });
  assert.deepEqual(anotarVistas(una, "rB", 3), { rB: 3, rA: 10 });
  let muchas = {};
  for (let i = 1; i < 9; i += 1) muchas = anotarVistas(muchas, `r${i}x`, i);
  assert.equal(Object.keys(muchas).length, 5);
});

test("lo guardado que no se entiende se ignora", () => {
  for (const malo of [null, "", "{", "[]", "3", '{"rA":"x"}', '{"rA":-1}']) assert.deepEqual(leerVistas(malo), {});
  assert.deepEqual(leerVistas('{"rA":7}'), { rA: 7 });
});

test("el enlace lleva a la respuesta, en su hilo o en su ranking", () => {
  assert.equal(direccionDeRespuesta(r(12)), "/forum/thread/7#m12");
  assert.equal(direccionDeRespuesta(r(12, { kind: "comments", ranking: RANKING })), "/r/flavors/best%20fruit#comment-12");
});
