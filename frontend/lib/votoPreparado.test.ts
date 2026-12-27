import assert from "node:assert/strict";
import { test } from "node:test";
import { rutaDelVotoPreparado } from "./rutas.ts";
import { candidatoPedido, sinVotoPedido, votoPedido } from "./votoPreparado.ts";

const FILAS = [
  { candidate: "saturn", name: "Saturno" },
  { candidate: "the-big-dipper", name: "The Big Dipper" },
  { candidate: "axolotl", name: "ウーパールーパー" },
];

test("la dirección pide un candidato, y solo uno", () => {
  assert.equal(votoPedido("saturn"), "saturn");
  assert.equal(votoPedido(["saturn", "mars"]), "saturn");
  assert.equal(votoPedido("  "), null);
  assert.equal(votoPedido(undefined), null);
  assert.equal(votoPedido("x".repeat(121)), null);
});

test("se reconoce por su nombre corto y por el que se lee en la página", () => {
  assert.equal(candidatoPedido("saturn", FILAS), "saturn");
  assert.equal(candidatoPedido("SATURN", FILAS), "saturn");
  assert.equal(candidatoPedido("saturno", FILAS), "saturn");
  assert.equal(candidatoPedido("The Big Dipper", FILAS), "the-big-dipper");
  assert.equal(candidatoPedido("ウーパールーパー", FILAS), "axolotl");
});

test("quien no compite no se cambia por uno parecido", () => {
  for (const x of ["satur", "saturn-v", "<script>", "ウーパー", "!!!"]) assert.equal(candidatoPedido(x, FILAS), null, x);
  assert.equal(candidatoPedido("saturn", []), null);
});

test("al cerrar la hoja se quita solo el voto preparado", () => {
  assert.equal(sinVotoPedido("?vote=saturn"), "");
  assert.equal(sinVotoPedido("?season=3&vote=saturn"), "?season=3");
  assert.equal(sinVotoPedido("?season=3"), "?season=3");
  assert.equal(sinVotoPedido(""), "");
});

test("la dirección del voto preparado es la del tema", () => {
  assert.equal(rutaDelVotoPreparado("most-fascinating-planet", "saturn"), "/topic/most-fascinating-planet?vote=saturn");
  assert.equal(rutaDelVotoPreparado("a", "b&c=d"), "/topic/a?vote=b%26c%3Dd");
});
