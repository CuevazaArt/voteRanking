import assert from "node:assert/strict";
import { test } from "node:test";
import { carreraConVotos, carreraMasCerrada, conVotos, rivalidad } from "./rivalidad.ts";

const tabla = (votos: Record<string, number>) => Object.entries(votos).map(([candidate, votes]) => ({ candidate, votes }));

test("sin votos en la tabla no hay rivalidad que contar", () => {
  const filas = tabla({ merlin: 0, faust: 0 });
  assert.equal(rivalidad(filas, "merlin"), null);
  assert.equal(carreraMasCerrada(filas), null);
});

test("un candidato solo, o uno que no está, no tiene rival", () => {
  assert.equal(rivalidad(tabla({ merlin: 4 }), "merlin"), null);
  assert.equal(rivalidad(tabla({ merlin: 4, faust: 1 }), "oberon"), null);
  assert.equal(carreraMasCerrada(tabla({ merlin: 4 })), null);
});

test("quien va primero y solo sabe cuánto le lleva al segundo", () => {
  const filas = tabla({ merlin: 9, faust: 6, circe: 6 });
  assert.deepEqual(rivalidad(filas, "merlin"), { tipo: "lider", ventaja: 3, rival: "faust", varios: true }, "con el segundo lugar empatado no se nombra a uno");
  assert.deepEqual(rivalidad(tabla({ merlin: 2, faust: 0 }), "merlin"), { tipo: "lider", ventaja: 2, rival: "faust" });
});

test("quien va detrás sabe cuántos votos le faltan para alcanzar al de arriba más cercano", () => {
  const filas = tabla({ merlin: 9, faust: 6, circe: 2, oberon: 0 });
  assert.deepEqual(rivalidad(filas, "faust"), { tipo: "persigue", faltan: 3, rival: "merlin", lugar: 1 });
  assert.deepEqual(rivalidad(filas, "circe"), { tipo: "persigue", faltan: 4, rival: "faust", lugar: 2 });
  assert.deepEqual(rivalidad(filas, "oberon"), { tipo: "persigue", faltan: 2, rival: "circe", lugar: 3 });
});

test("con el de arriba empatado, el lugar que se persigue es el compartido", () => {
  const filas = tabla({ merlin: 5, faust: 5, circe: 4, oberon: 1 });
  assert.deepEqual(rivalidad(filas, "circe"), { tipo: "persigue", faltan: 1, rival: "faust", lugar: 1 });
  assert.deepEqual(rivalidad(filas, "oberon"), { tipo: "persigue", faltan: 3, rival: "circe", lugar: 3 });
});

test("los empatados con votos lo saben, y los que están en cero persiguen", () => {
  const filas = tabla({ merlin: 5, faust: 5, circe: 5, oberon: 0, morgana: 0 });
  assert.deepEqual(rivalidad(filas, "faust"), { tipo: "empate", lugar: 1, con: ["merlin", "circe"] });
  assert.deepEqual(rivalidad(filas, "morgana"), { tipo: "persigue", faltan: 5, rival: "circe", lugar: 1 });
  const abajo = tabla({ merlin: 7, faust: 2, circe: 2 });
  assert.deepEqual(rivalidad(abajo, "circe"), { tipo: "empate", lugar: 2, con: ["faust"] });
});

test("no importa en qué orden lleguen las filas", () => {
  const filas = tabla({ oberon: 0, circe: 2, merlin: 9, faust: 6 });
  assert.deepEqual(rivalidad(filas, "circe"), { tipo: "persigue", faltan: 4, rival: "faust", lugar: 2 });
  assert.deepEqual(carreraMasCerrada(filas), { tipo: "cerca", faltan: 2, lider: "circe", persigue: "oberon", lugar: 3 });
});

test("la carrera más cerrada es la de menos votos de diferencia, y entre iguales la de más arriba", () => {
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 9, faust: 6, circe: 5, oberon: 1 })),
    { tipo: "cerca", faltan: 1, lider: "faust", persigue: "circe", lugar: 2 });
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 9, faust: 8, circe: 7 })),
    { tipo: "cerca", faltan: 1, lider: "merlin", persigue: "faust", lugar: 1 });
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 3, faust: 0, circe: 0 })),
    { tipo: "cerca", faltan: 3, lider: "merlin", persigue: "faust", lugar: 1, cuantos: 2 }, "los empatados se cuentan, no se nombra a uno");
});

test("un empate con votos es la carrera más cerrada; los que están en cero no cuentan como empate", () => {
  assert.deepEqual(carreraMasCerrada(tabla({ merlin: 9, faust: 4, circe: 4, oberon: 0, morgana: 0 })),
    { tipo: "empate", lugar: 2, a: "faust", b: "circe" });
});

// Lo que se anuncia arriba de la lista (decisión del 28 de diciembre de 2026): con el que
// persigue en cero no hay carrera. "8 candidates are 1 vote away" era la lista entera sin votos.
test("la carrera que se anuncia es solo entre candidatos con votos", () => {
  assert.equal(carreraConVotos(tabla({ merlin: 1, faust: 0, circe: 0, oberon: 0 })), null, "uno con votos y los demás en cero");
  assert.equal(carreraConVotos(tabla({ merlin: 0, faust: 0 })), null, "nadie con votos");
  assert.deepEqual(carreraConVotos(tabla({ merlin: 9, faust: 6, circe: 0 })),
    { tipo: "cerca", faltan: 3, lider: "merlin", persigue: "faust", lugar: 1 }, "los que están en cero no entran");
  assert.deepEqual(carreraConVotos(tabla({ oberon: 0, circe: 2, merlin: 9, faust: 6 })),
    { tipo: "cerca", faltan: 3, lider: "merlin", persigue: "faust", lugar: 1 }, "no la que hay contra el que está en cero");
  assert.deepEqual(carreraConVotos(tabla({ merlin: 9, faust: 4, circe: 4, oberon: 0 })),
    { tipo: "empate", lugar: 2, a: "faust", b: "circe" }, "un empate con votos sigue siendo la más cerrada");
  // Entre candidatos con votos, dos empatados siempre son la carrera más cerrada: nunca hay "varios que persiguen".
  for (const votos of [{ a: 5, b: 3, c: 3 }, { a: 2, b: 1, c: 1, d: 1 }]) {
    assert.equal(carreraConVotos(tabla(votos))?.tipo, "empate");
  }
});

test("el veredicto del voto actualiza la tabla antes de que llegue la nueva", () => {
  const filas = tabla({ merlin: 3, faust: 2 });
  assert.deepEqual(rivalidad(conVotos(filas, "faust", 3), "faust"), { tipo: "empate", lugar: 1, con: ["merlin"] });
  assert.deepEqual(rivalidad(conVotos(filas, "faust", 4), "faust"), { tipo: "lider", ventaja: 1, rival: "merlin" });
  assert.equal(conVotos(filas, "faust", null), filas);
});
