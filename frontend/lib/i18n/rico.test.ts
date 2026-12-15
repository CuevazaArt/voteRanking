import assert from "node:assert/strict";
import { test } from "node:test";
import { marcas, partes, rellenar } from "./rico.ts";

test("una frase se parte en textos y marcas", () => {
  assert.deepEqual(partes("Hola {nombre}, mira la {guia:guía de wallet}."), [
    { texto: "Hola " },
    { clave: "nombre" },
    { texto: ", mira la " },
    { clave: "guia", texto: "guía de wallet" },
    { texto: "." },
  ]);
  assert.deepEqual(partes("Sin marcas"), [{ texto: "Sin marcas" }]);
  assert.deepEqual(partes(""), []);
});

test("las marcas de una frase, en orden y con las repetidas", () => {
  assert.deepEqual(marcas("{b:Uno} y {a} y {b:Dos}"), ["a", "b", "b"]);
  assert.deepEqual(marcas("nada"), []);
});

test("una frase se rellena con textos", () => {
  assert.equal(rellenar("{a} sube al {lugar}", { a: "Mango", lugar: "1º" }), "Mango sube al 1º");
  assert.equal(rellenar("Mira la {guia:guía}", {}), "Mira la guía");
});
