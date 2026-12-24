import assert from "node:assert/strict";
import { test } from "node:test";
import {
  conEleccion, DIAS_DE_ELECCION, eleccionDe, leerElecciones, sinEleccion, TOPE_DE_ELECCIONES, vigentes,
  type Eleccion,
} from "./eleccion.ts";

// La elección sin wallet (docs/BIENVENIDA.md): se guarda en el navegador y
// nunca entra al conteo. Aquí se prueba la parte que no toca el navegador.

const una = (cambios: Partial<Eleccion> = {}): Eleccion => ({
  community: "animals", ranking: "most-amazing", season: 1, candidate: "axolotl",
  name: "Axolotl", title: "Most amazing animal", at: 1_000_000, ...cambios,
});

test("lo guardado se lee solo si tiene la forma de una elección", () => {
  assert.deepEqual(leerElecciones(null), []);
  assert.deepEqual(leerElecciones(""), []);
  assert.deepEqual(leerElecciones("no es json"), []);
  assert.deepEqual(leerElecciones('{"community":"x"}'), []);
  const buena = una();
  const guardado = JSON.stringify([
    buena,
    { ...buena, candidate: "" },          // sin candidato
    { ...buena, season: "1" },            // la temporada no es un número
    { ...buena, at: "ayer" },             // sin fecha
    { ...buena, name: "x".repeat(201) },  // un nombre que no cabe
    "texto suelto", null, 7,
  ]);
  assert.deepEqual(leerElecciones(guardado), [buena]);
  // Un ranking sin temporada guarda null.
  assert.deepEqual(leerElecciones(JSON.stringify([una({ season: null })])), [una({ season: null })]);
});

test("una elección nueva reemplaza la del mismo ranking y va primero", () => {
  const otra = una({ community: "space", ranking: "best-planet", candidate: "saturn", name: "Saturn", title: "Best planet" });
  const antes = [una(), otra];
  const despues = conEleccion(antes, una({ candidate: "octopus", name: "Octopus", at: 1_000_500 }));
  assert.deepEqual(despues.map((e) => e.candidate), ["octopus", "saturn"]);
  // La lista de antes no cambia.
  assert.deepEqual(antes.map((e) => e.candidate), ["axolotl", "saturn"]);
});

test("se guardan como mucho las más recientes", () => {
  let todas: Eleccion[] = [];
  for (let i = 0; i < TOPE_DE_ELECCIONES + 5; i++) {
    todas = conEleccion(todas, una({ ranking: `ranking-${i}`, at: 1_000_000 + i }));
  }
  assert.equal(todas.length, TOPE_DE_ELECCIONES);
  assert.equal(todas[0].ranking, `ranking-${TOPE_DE_ELECCIONES + 4}`);
  assert.ok(!todas.some((e) => e.ranking === "ranking-0"));
});

test("la elección de un ranking solo vale en su temporada", () => {
  const todas = [una()];
  assert.equal(eleccionDe(todas, "animals", "most-amazing", 1)?.candidate, "axolotl");
  assert.equal(eleccionDe(todas, "animals", "most-amazing", 2), null);
  assert.equal(eleccionDe(todas, "animals", "another", 1), null);
  assert.equal(eleccionDe(todas, "space", "most-amazing", 1), null);
});

test("al contar el voto o al quitarla, la elección se olvida", () => {
  const otra = una({ ranking: "cutest" });
  assert.deepEqual(sinEleccion([una(), otra], "animals", "most-amazing"), [otra]);
  assert.deepEqual(sinEleccion([otra], "animals", "most-amazing"), [otra]);
});

test("una elección vieja o con fecha del futuro ya no sigue en pie", () => {
  const ahora = 2_000_000_000;
  const dia = 86400;
  const reciente = una({ at: ahora - dia });
  const enElLimite = una({ ranking: "limite", at: ahora - DIAS_DE_ELECCION * dia });
  const vieja = una({ ranking: "vieja", at: ahora - (DIAS_DE_ELECCION + 1) * dia });
  const futura = una({ ranking: "futura", at: ahora + dia });
  assert.deepEqual(vigentes([reciente, enElLimite, vieja, futura], ahora), [reciente, enElLimite]);
});
