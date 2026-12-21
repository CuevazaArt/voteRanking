import assert from "node:assert/strict";
import { test } from "node:test";
import { frases } from "./frases.ts";
import { DICCIONARIOS } from "./i18n/index.ts";

test("parte entre frases y no dentro de ellas", () => {
  assert.deepEqual(frases("Rank what you love. Together, live.").map((f) => f.frase), ["Rank what you love.", "Together, live."]);
  assert.deepEqual(frases("好きなものを、みんなで、ライブでランキング。").map((f) => f.frase), ["好きなものを、", "みんなで、", "ライブでランキング。"]);
  assert.deepEqual(frases("Sin punto").map((f) => f.frase), ["Sin punto"]);
});

for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
  test(`${codigo}: las frases del lema, juntas, dan el lema`, () => {
    assert.equal(frases(t.sitio.lema).map((f) => f.frase + f.espacio).join(""), t.sitio.lema);
  });
}
