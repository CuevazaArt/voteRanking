import assert from "node:assert/strict";
import { test } from "node:test";
import { conGuion, frases } from "./frases.ts";
import { DICCIONARIOS } from "./i18n/index.ts";

test("parte entre frases y no dentro de ellas", () => {
  assert.deepEqual(frases("Rank what you love. Together, live.").map((f) => f.frase), ["Rank what you love.", "Together, live."]);
  assert.deepEqual(frases("好きなものを、みんなで、ライブでランキング。").map((f) => f.frase), ["好きなものを、", "みんなで、", "ライブでランキング。"]);
  assert.deepEqual(frases("Sin punto").map((f) => f.frase), ["Sin punto"]);
});

test("una palabra corta con guion va entera en su renglón", () => {
  assert.deepEqual(conGuion("every vote is written on-chain for everyone").filter((p) => p.entera).map((p) => p.trozo), ["on-chain"]);
  assert.deepEqual(conGuion("nada que cuidar"), [{ trozo: "nada que cuidar", entera: false }]);
  // Las larguísimas se quedan como estaban: en un celular tienen que poder partirse.
  assert.equal(conGuion("Blockchain-Lieblingsranking").some((p) => p.entera), false);
  // Un guion suelto entre espacios no une palabras.
  assert.equal(conGuion("uno - dos").some((p) => p.entera), false);
  for (const t of Object.values(DICCIONARIOS)) {
    assert.equal(conGuion(t.portada.inicio.entrada).map((p) => p.trozo).join(""), t.portada.inicio.entrada);
  }
});

for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
  test(`${codigo}: las frases del lema, juntas, dan el lema`, () => {
    assert.equal(frases(t.sitio.lema).map((f) => f.frase + f.espacio).join(""), t.sitio.lema);
  });
}
