import assert from "node:assert/strict";
import { test } from "node:test";
import { textos, IDIOMAS } from "../i18n/index.ts";
import { ETAPAS, PIEZAS_DIBUJADAS, piezaSvg, trazosDePieza } from "./dibujos.ts";
import {
  crecieron, destinoDeLaPieza, etapas, laMasCercana, leerEtapas, muestra, parteDelCamino, PIEZAS, REGLAS, RAMAS, type Pieza,
} from "./index.ts";

const RANKING = { community: "languages", community_name: "Languages", ranking: "best", title: "What is the best language?" };
const pieza = (cambios: Partial<Pieza>): Pieza => ({
  piece: "evolve", branch: "root", after: null, steps: 4, waiting: 0, state: "open", stage: 2,
  next: { stage: 3, at: 8, missing: 4 }, reached: [{ stage: 1, at: "2026-12-20T00:00:00Z", ranking: null },
    { stage: 2, at: "2026-12-21T00:00:00Z", ranking: RANKING }], ...cambios,
});

test("las trece piezas tienen dibujo y texto en cada idioma", () => {
  assert.equal(PIEZAS.length, 13);
  assert.deepEqual([...PIEZAS_DIBUJADAS].sort(), [...PIEZAS].sort());
  for (const { codigo } of IDIOMAS) {
    const t = textos(codigo).misiones;
    assert.equal(t.etapas.length, ETAPAS);
    for (const id of PIEZAS) for (const campo of ["nombre", "objeto", "como"] as const) assert.ok(t.piezas[id][campo], `${codigo} ${id}`);
    for (const rama of RAMAS) assert.ok(t.ramas[rama]);
    // Lo que se escribe con la palabra "gratis" ya no va (decisión del 21 de diciembre de 2026).
    assert.doesNotMatch(JSON.stringify(t), /\bfree\b|\bgratis\b|\bgrátis\b|kostenlos|無料|무료/i, codigo);
  }
});

test("cada etapa agrega: el dibujo nunca pierde trazos y la 1 es solo contorno", () => {
  for (const id of PIEZAS) {
    const cuantos = Array.from({ length: ETAPAS }, (_, i) => trazosDePieza(id, i + 1).length);
    // Una capa puede reemplazar a otra (la grieta por la costura), pero nunca quedan menos.
    for (let i = 1; i < cuantos.length; i += 1) assert.ok(cuantos[i] >= cuantos[i - 1], `${id}: ${cuantos}`);
    assert.ok(trazosDePieza(id, 1).every((t) => !t.fill && t.stroke));
    assert.ok(trazosDePieza(id, 3).every((t) => !t.anima), id);
    assert.ok(trazosDePieza(id, 5).some((t) => t.anima), id);
    assert.doesNotMatch(piezaSvg(id, 5), /undefined|NaN/);
  }
});

test("la barra va de la etapa que tiene a la que sigue", () => {
  assert.equal(parteDelCamino(pieza({})), (4 - 3) / (8 - 3));
  assert.equal(parteDelCamino(pieza({ stage: 0, steps: 0, next: { stage: 1, at: 1, missing: 1 } })), 0);
  assert.equal(parteDelCamino(pieza({ stage: 5, steps: 30, next: null })), 1);
  assert.equal(parteDelCamino(pieza({ stage: 0, steps: 6, next: null, state: "locked" })), 0);
});

test("invita a la pieza abierta a la que menos le falta", () => {
  const cerca = pieza({ piece: "climb", next: { stage: 2, at: 3, missing: 1 } });
  const cerrada = pieza({ piece: "open", state: "locked", next: null });
  // A la que solo le falta esperar a mañana no hay nada que pedirle.
  const esperando = pieza({ piece: "fill", next: { stage: 2, at: 2, missing: 0 } });
  assert.equal(laMasCercana([pieza({}), cerrada, esperando, cerca])?.piece, "climb");
  assert.equal(laMasCercana([cerrada]), null);
});

test("lo que creció se compara con la visita anterior", () => {
  const hoy = [pieza({}), pieza({ piece: "climb", stage: 1 }), pieza({ piece: "open", stage: 0 })];
  assert.deepEqual(crecieron({ evolve: 1, climb: 1 }, hoy).map((p) => p.piece), ["evolve"]);
  assert.deepEqual(crecieron({}, hoy).map((p) => p.piece), ["evolve", "climb"]);
  assert.deepEqual(crecieron(null, hoy), []);
  assert.deepEqual(leerEtapas(JSON.stringify(etapas(hoy))), { evolve: 2, climb: 1 });
  assert.equal(leerEtapas("no es json"), null);
  assert.deepEqual(leerEtapas('{"evolve":9,"otra":1,"climb":2}'), { climb: 2 });
});

test("el enlace lleva al ranking que la hizo crecer, y con el voto oculto a ninguno", () => {
  assert.equal(destinoDeLaPieza(pieza({}), false), "/r/languages/best?piece=evolve");
  assert.equal(destinoDeLaPieza(pieza({}), true), "/missions?piece=evolve");
  assert.equal(destinoDeLaPieza(pieza({ stage: 1 }), false), "/missions?piece=evolve");
});

test("la muestra enseña todas las piezas en la etapa pedida", () => {
  assert.equal(muestra(3).length, REGLAS.pieces.length);
  assert.ok(muestra(3).every((p) => p.stage === 3));
});
