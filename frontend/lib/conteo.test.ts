import { test } from "node:test";
import assert from "node:assert/strict";
import { textoDelConteo } from "./conteo.ts";

const numero = (n: number) => String(n);
const unidad = (n: number) => (n === 1 ? " voto" : " votos");

test("la unidad sigue al número que se ve, no al valor final", () => {
  assert.equal(textoDelConteo(0, numero, unidad), "0 votos");
  assert.equal(textoDelConteo(1, numero, unidad), "1 voto");
  assert.equal(textoDelConteo(2, numero, unidad), "2 votos");
});

test("sin unidad queda solo el número", () => {
  assert.equal(textoDelConteo(7, numero), "7");
});
