import assert from "node:assert/strict";
import { test } from "node:test";
import { conEmpujones, hayEmpujones } from "./empujones.ts";

const fila = (candidate: string, votes: number, paid_votes?: number) => ({ candidate, votes, paid_votes });

test("la tabla solo trae a quien tiene Empujones, en el orden del ranking y no por cuántos tiene", () => {
  const filas = [fila("merlin", 5, 1), fila("gandalf", 4, 0), fila("circe", 1, 30), fila("baba-yaga", 0)];
  assert.deepEqual(conEmpujones(filas).map((r) => r.candidate), ["merlin", "circe"]);
  assert.equal(hayEmpujones(filas), true);
});

test("sin Empujones, o con un lector que no los manda, no hay tabla", () => {
  assert.equal(hayEmpujones([fila("merlin", 5, 0), fila("gandalf", 4)]), false);
  assert.equal(hayEmpujones([]), false);
});
