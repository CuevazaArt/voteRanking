import assert from "node:assert/strict";
import { test } from "node:test";
import { carreraMasCerrada, conVotos, rivalidad } from "./rivalidad.ts";

const tabla = (votos: Record<string, number>) => Object.entries(votos).map(([candidate, votes]) => ({ candidate, votes }));

test("sin votos en la tabla no hay rivalidad que contar", () => {
  const filas = tabla({ merlin: 0, gandalf: 0 });
  assert.equal(rivalidad(filas, "merlin"), null);
  assert.equal(carreraMasCerrada(filas), null);
});

test("un candidato solo, o uno que no está, no tiene rival", () => {
  assert.equal(rivalidad(tabla({ merlin: 4 }), "merlin"), null);
  assert.equal(rivalidad(tabla({ merlin: 4, gandalf: 1 }), "saruman"), null);
  assert.equal(carreraMasCerrada(tabla({ merlin: 4 })), null);
});

test("quien va primero y solo sabe cuánto le lleva al segundo", () => {
  const filas = tabla({ merlin: 9, gandalf: 6, dumbledore: 6 });
  assert.deepEqual(rivalidad(filas, "merlin"), { tipo: "lider", ventaja: 3, rival: "gandalf", varios: true }, "con el segundo lugar empatado no se nombra a uno");
  assert.deepEqual(rivalidad(tabla({ merlin: 2, gandalf: 0 }), "merlin"), { tipo: "lider", ventaja: 2, rival: "gandalf" });
});

test("quien va detrás sabe cuántos votos le faltan para alcanzar al de arriba más cercano", () => {
  const filas = tabla({ merlin: 9, gandalf: 6, dumbledore: 2, saruman: 0 });
  assert.deepEqual(rivalidad(filas, "gandalf"), { tipo: "persigue", faltan: 3, rival: "merlin", lugar: 1 });
  assert.deepEqual(rivalidad(filas, "dumbledore"), { tipo: "persigue", faltan: 4, rival: "gandalf", lugar: 2 });
  assert.deepEqual(rivalidad(filas, "saruman"), { tipo: "persigue", faltan: 2, rival: "dumbledore", lugar: 3 });
});

test("con el de arriba empatado, el lugar que se persigue es el compartido", () => {
  const filas = tabla({ merlin: 5, gandalf: 5, dumbledore: 4, saruman: 1 });
  assert.deepEqual(rivalidad(filas, "dumbledore"), { tipo: "persigue", faltan: 1, rival: "gandalf", lugar: 1 });
  assert.deepEqual(rivalidad(filas, "saruman"), { tipo: "persigue", faltan: 3, rival: "dumbledore", lugar: 3 });
});

test("los empatados con votos lo saben, y los que están en cero persiguen", () => {
  const filas = tabla({ merlin: 5, gandalf: 5, dumbledore: 5, saruman: 0, radagast: 0 });
  assert.deepEqual(rivalidad(filas, "gandalf"), { tipo: "empate", lugar: 1, con: ["merlin", "dumbledore"] });
  assert.deepEqual(rivalidad(filas, "radagast"), { tipo: "persigue", faltan: 5, rival: "dumbledore", lugar: 1 });
  const abajo = tabla({ merlin: 7, gandalf: 2, dumbledore: 2 });
  assert.deepEqual(rivalidad(abajo, "dumbledore"), { tipo: "empate", lugar: 2, con: ["gandalf"] });
});

test("no importa en qué orden lleguen las filas", () => {
  const filas = tabla({ saruman: 0, dumbledore: 2, merlin: 9, gandalf: 6 });
  assert.deepEqual(rivalidad(filas, "dumbledore"), { tipo: "persigue", faltan: 4, rival: "gandalf", lugar: 2 });
  assert.deepEqual(carreraMasCerrada(filas), { tipo: "cerca", faltan: 2, lider: "dumbledore", persigue: "saruman", lugar: 3 });
});

test("la carrera más cerrada es la de menos votos de diferencia, y entre iguales la de más arriba", () => {
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 9, gandalf: 6, dumbledore: 5, saruman: 1 })),
    { tipo: "cerca", faltan: 1, lider: "gandalf", persigue: "dumbledore", lugar: 2 });
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 9, gandalf: 8, dumbledore: 7 })),
    { tipo: "cerca", faltan: 1, lider: "merlin", persigue: "gandalf", lugar: 1 });
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 3, gandalf: 0, dumbledore: 0 })),
    { tipo: "cerca", faltan: 3, lider: "merlin", persigue: "gandalf", lugar: 1, cuantos: 2 }, "los empatados se cuentan, no se nombra a uno");
});

test("un empate con votos es la carrera más cerrada; los que están en cero no cuentan como empate", () => {
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 9, gandalf: 4, dumbledore: 4, saruman: 0, radagast: 0 })),
    { tipo: "empate", lugar: 2, a: "gandalf", b: "dumbledore" });
});

test("el veredicto del voto actualiza la tabla antes de que llegue la nueva", () => {
  const filas = tabla({ merlin: 3, gandalf: 2 });
  assert.deepEqual(rivalidad(conVotos(filas, "gandalf", 3), "gandalf"), { tipo: "empate", lugar: 1, con: ["merlin"] });
  assert.deepEqual(rivalidad(conVotos(filas, "gandalf", 4), "gandalf"), { tipo: "lider", ventaja: 1, rival: "merlin" });
  assert.equal(conVotos(filas, "gandalf", null), filas);
});
