import assert from "node:assert/strict";
import { test } from "node:test";
import { textos, IDIOMAS } from "../i18n/index.ts";
import { detalleDePieza, ETAPAS, papelDe, PIEZAS_DIBUJADAS, piezaSvg, trazosDePieza } from "./dibujos.ts";
import { duracionDePieza, notasDePieza, notasEnEtapa, PIEZAS_CON_SONIDO } from "./sonidos.ts";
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

test("cada etapa agrega: el dibujo nunca pierde detalle y la 1 es solo lápiz", () => {
  for (const id of PIEZAS) {
    const detalle = Array.from({ length: ETAPAS }, (_, i) => detalleDePieza(id, i + 1));
    // Una capa puede reemplazar a otra (el gatito por el león), pero cada etapa trae más que la anterior.
    for (let i = 1; i < detalle.length; i += 1) assert.ok(detalle[i] > detalle[i - 1], `${id}: ${detalle}`);
    // Empieza primitiva: unas cuantas formas. Y termina con mucho más que eso.
    assert.ok(detalle[0] <= 6, `${id} empieza con ${detalle[0]} formas`);
    assert.ok(detalle[4] >= detalle[0] * 3, `${id}: ${detalle}`);
    assert.ok(trazosDePieza(id, 1).every((t) => !t.fill && t.stroke));
    // El papel no lleva color: solo los papeles de recorte, la tinta y la sombra.
    for (const t of trazosDePieza(id, 2)) {
      const color = t.fill ?? t.stroke;
      assert.match(color!, /^#(fff4e4|e8cfa6|b98d5e|c9bfe6|7d70a8|2c2352|07041a|4b3d7c)$/, `${id} en papel: ${color}`);
    }
    assert.ok(trazosDePieza(id, 3).every((t) => !t.anima), id);
    assert.ok(trazosDePieza(id, 4).some((t) => t.anima), id);
    assert.ok(trazosDePieza(id, 5).filter((t) => t.anima).length >= trazosDePieza(id, 4).filter((t) => t.anima).length, id);
    for (let e = 0; e <= ETAPAS; e += 1) {
      const svg = piezaSvg(id, e);
      assert.doesNotMatch(svg, /undefined|NaN/, `${id} ${e}`);
      // Nada se sale mucho de su caja de 64 × 64.
      for (const d of svg.match(/ d="[^"]*"/g) ?? []) {
        for (const n of d.match(/-?\d+(\.\d+)?/g) ?? []) assert.ok(Math.abs(Number(n)) < 90, `${id} ${e}: ${n}`);
      }
    }
  }
  assert.equal(papelDe("#fff4e4"), "#fff4e4");
});

test("cada pieza tiene su tonada, que crece con la etapa", () => {
  assert.deepEqual([...PIEZAS_CON_SONIDO].sort(), [...PIEZAS].sort());
  const firmas = new Set<string>();
  for (const id of PIEZAS) {
    let antes = 0;
    for (let e = 1; e <= ETAPAS; e += 1) {
      const notas = notasDePieza(id, e);
      assert.ok(notas.length > antes, `${id} ${e}`);
      antes = notas.length;
      assert.equal(notas.filter((n) => n.voice === "marimba" && n.gain > 0.12).length, notasEnEtapa(e), `${id} ${e}`);
      // Suave y corta: nunca tapa la fanfarria del voto.
      assert.ok(notas.every((n) => n.gain <= 0.16 && n.at >= 0 && Number.isFinite(n.freq)), `${id} ${e}`);
      assert.ok(duracionDePieza(id, e) < 2.2, `${id} ${e}: ${duracionDePieza(id, e)}`);
    }
    assert.equal(notasDePieza(id, 1).length, 1);
    firmas.add(notasDePieza(id, 5).map((n) => Math.round(n.freq)).join(","));
  }
  assert.equal(firmas.size, PIEZAS.length, "dos piezas suenan igual");
  assert.deepEqual(notasDePieza("no-existe", 3), []);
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
