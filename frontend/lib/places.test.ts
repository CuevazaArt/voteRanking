import assert from "node:assert/strict";
import { test } from "node:test";
import { conSuLugar, medal, placeInTable, placeShown, withPlaces } from "./places.ts";

const rows = (...votes: number[]) => votes.map((v, i) => ({ position: i + 1, votes: v }));

test("todos en 0 votos van empatados en el primer lugar", () => {
  const placed = withPlaces(rows(0, 0, 0));
  assert.deepEqual(placed.map((r) => r.rank), [1, 1, 1]);
  assert.deepEqual(placed.map((r) => r.tied), [true, true, true]);
});

test("con los mismos votos, el mismo lugar, y el siguiente salta", () => {
  const placed = withPlaces(rows(5, 3, 3, 1, 0, 0));
  assert.deepEqual(placed.map((r) => r.rank), [1, 2, 2, 4, 5, 5]);
  assert.deepEqual(placed.map((r) => r.tied), [false, true, true, false, true, true]);
});

test("respeta lo que manda el lector", () => {
  const placed = withPlaces([{ position: 1, votes: 2, rank: 1, tied: false }]);
  assert.equal(placed[0].rank, 1);
  assert.equal(placed[0].tied, false);
});

test("con votos de práctica se recalcula", () => {
  const placed = withPlaces([{ position: 1, votes: 1, rank: 1, tied: true }, { position: 2, votes: 0, rank: 1, tied: true }],
                            { recompute: true });
  assert.deepEqual(placed.map((r) => [r.rank, r.tied]), [[1, false], [2, false]]);
});

test("sin votos no hay medalla", () => {
  assert.equal(medal(1, 0), null);
  assert.equal(medal(1, 4), "🥇");
  assert.equal(medal(3, 1), "🥉");
  assert.equal(medal(4, 9), null);
});

test("el lugar que se muestra es el compartido; si no llega, el orden único", () => {
  assert.equal(placeShown({ rank: 1, position: 2 }), 1);
  assert.equal(placeShown({ position: 2 }), 2);
  assert.equal(placeShown({ rank: null, position: 3 }), 3);
  assert.equal(placeShown({}), null);
});

test("sin votos no hay lugares: ni en las tablas ni en las gráficas", () => {
  assert.equal(placeInTable({ rank: 2, votes: 3 }), 2);
  assert.equal(placeInTable({ rank: 2, votes: 0 }), null);
  assert.equal(placeInTable({ position: 1, votes: null }), null, "la búsqueda trae votos nulos si el tema no tiene temporada");
  assert.equal(conSuLugar({ rank: 1, votes: 4 }, "Merlin"), "🥇 Merlin");
  assert.equal(conSuLugar({ rank: 4, votes: 1 }, "Faust"), "#4 Faust");
  assert.equal(conSuLugar({ rank: 5, votes: 0 }, "Circe"), "Circe");
});
