import assert from "node:assert/strict";
import { test } from "node:test";
import { textos, IDIOMAS } from "../i18n/index.ts";
import { CAMINOS } from "./arte/caminos.ts";
import { aspectoDe, detalleDePieza, esLaUltima, etapasDe, madurezDe, papelDe, PIEZAS_DIBUJADAS, piezaSvg, trazosDePieza } from "./dibujos.ts";
import { duracionDePieza, notasDePieza, notasEnEtapa, PIEZAS_CON_SONIDO } from "./sonidos.ts";
import {
  crecieron, destinoDeLaPieza, etapas, laMasCercana, leerEtapas, muestra, parteDelCamino, PIEZAS, pistaDe, reglaDe, REGLAS, RAMAS, terminada,
  type Pieza,
} from "./index.ts";

const RANKING = { galaxy: "languages", galaxy_name: "Languages", topic: "best", title: "What is the best language?" };
const pieza = (cambios: Partial<Pieza>): Pieza => ({
  piece: "evolve", branch: "root", after: null, steps: 7, waiting: 0, state: "open", stage: 2,
  next: { stage: 3, at: 11, missing: 4 }, reached: [{ stage: 1, at: "2026-12-20T00:00:00Z", topic: null },
    { stage: 2, at: "2026-12-21T00:00:00Z", topic: RANKING }], ...cambios,
});

test("las trece piezas tienen dibujo y texto en cada idioma", () => {
  assert.equal(PIEZAS.length, 13);
  assert.deepEqual([...PIEZAS_DIBUJADAS].sort(), [...PIEZAS].sort());
  for (const { codigo } of IDIOMAS) {
    const t = textos(codigo).misiones;
    for (const id of PIEZAS) for (const campo of ["nombre", "objeto", "como"] as const) assert.ok(t.piezas[id][campo], `${codigo} ${id}`);
    for (const rama of RAMAS) assert.ok(t.ramas[rama]);
    // Lo que se escribe con la palabra "gratis" ya no va (decisión del 21 de diciembre de 2026).
    assert.doesNotMatch(JSON.stringify(t), /\bfree\b|\bgratis\b|\bgrátis\b|kostenlos|無料|무료/i, codigo);
  }
});

test("cada pieza tiene su propio número de etapas, de 4 a 9, y su camino cuadra con las reglas", () => {
  const cuantas = PIEZAS.map((id) => etapasDe(id));
  for (const id of PIEZAS) {
    const camino = CAMINOS[id];
    // El arte y las reglas del lector hablan de las mismas etapas.
    assert.equal(camino.length, reglaDe(id).stages.length, id);
    assert.ok(camino.length >= 4 && camino.length <= 9, `${id}: ${camino.length}`);
    // Toda pieza nace a lápiz y termina en fiesta, y nunca retrocede.
    assert.equal(camino[0], 1, id);
    assert.equal(camino.at(-1), 5, id);
    for (let i = 1; i < camino.length; i += 1) assert.ok(camino[i] > camino[i - 1], `${id}: ${camino}`);
    assert.ok(esLaUltima(id, camino.length) && !esLaUltima(id, camino.length - 1), id);
    assert.equal(aspectoDe(id, camino.length), 5);
    // Solo la última etapa se ve de fiesta: así nadie sabe si la que sigue es el final.
    for (let e = 1; e < camino.length; e += 1) assert.ok(aspectoDe(id, e) < 5, `${id} ${e}`);
    assert.equal(madurezDe(id, 0), 1);
    assert.equal(madurezDe(id, 99), 5);
  }
  // Irregular a propósito: hay piezas cortas y largas, y no dos ramas iguales.
  assert.equal(Math.min(...cuantas), 4);
  assert.equal(Math.max(...cuantas), 9);
  assert.ok(new Set(cuantas).size >= 5, `${cuantas}`);
  assert.ok(new Set(PIEZAS.map((id) => CAMINOS[id].join())).size >= 10, "casi ninguna pieza recorre el mismo camino");
});

test("cada etapa se ve distinta de la anterior, y la primera es solo lápiz", () => {
  for (const id of PIEZAS) {
    const total = etapasDe(id);
    const detalle = Array.from({ length: total }, (_, i) => detalleDePieza(id, i + 1));
    // Empieza primitiva: unas cuantas formas. Y termina con mucho más que eso.
    assert.ok(detalle[0] <= 6, `${id} empieza con ${detalle[0]} formas`);
    assert.ok(detalle[total - 1] >= detalle[0] * 3, `${id}: ${detalle}`);
    // Ninguna etapa repite el dibujo de otra: cada cambio se nota.
    const dibujos = Array.from({ length: total }, (_, i) => JSON.stringify(trazosDePieza(id, i + 1)));
    assert.equal(new Set(dibujos).size, total, `${id} repite un dibujo`);
    assert.ok(trazosDePieza(id, 1).every((t) => !t.fill && t.stroke));
    for (let e = 1; e <= total; e += 1) {
      const trazos = trazosDePieza(id, e);
      const aspecto = aspectoDe(id, e);
      if (aspecto === 1) assert.ok(trazos.every((t) => !t.fill && t.stroke), `${id} ${e} a lápiz`);
      // El papel no lleva color: solo los papeles de recorte, la tinta y la sombra.
      if (aspecto === 2) {
        for (const t of trazos) {
          const color = t.fill ?? t.stroke;
          assert.match(color!, /^#(fff4e4|e8cfa6|b98d5e|c9bfe6|7d70a8|2c2352|07041a|4b3d7c)$/, `${id} en papel: ${color}`);
        }
      }
      // Solo se mueve cuando ya tiene vida.
      assert.equal(trazos.some((t) => t.anima), aspecto >= 4, `${id} ${e}`);
    }
    for (let e = 0; e <= total; e += 1) {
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

test("cada pieza tiene su tonada, que crece con cada etapa", () => {
  assert.deepEqual([...PIEZAS_CON_SONIDO].sort(), [...PIEZAS].sort());
  const firmas = new Set<string>();
  for (const id of PIEZAS) {
    const total = etapasDe(id);
    let antes = 0;
    for (let e = 1; e <= total; e += 1) {
      const notas = notasDePieza(id, e);
      assert.ok(notas.length > antes, `${id} ${e}`);
      antes = notas.length;
      assert.equal(notas.filter((n) => n.voice === "marimba" && n.gain > 0.12).length, notasEnEtapa(id, e), `${id} ${e}`);
      // Suave y corta: nunca tapa la fanfarria del voto.
      assert.ok(notas.every((n) => n.gain <= 0.16 && n.at >= 0 && Number.isFinite(n.freq)), `${id} ${e}`);
      assert.ok(duracionDePieza(id, e) < 2.2, `${id} ${e}: ${duracionDePieza(id, e)}`);
    }
    assert.equal(notasDePieza(id, 1).length, 1);
    // Completa suena entera: las nueve notas.
    assert.equal(notasEnEtapa(id, total), 9);
    firmas.add(notasDePieza(id, total).map((n) => Math.round(n.freq)).join(","));
  }
  assert.equal(firmas.size, PIEZAS.length, "dos piezas suenan igual");
  assert.deepEqual(notasDePieza("no-existe", 3), []);
});

test("la página no dice en qué se convierte una pieza ni cuántas etapas tiene", () => {
  for (const { codigo } of IDIOMAS) {
    const t = textos(codigo).misiones as unknown as Record<string, unknown>;
    // Ya no hay nombres de etapas, ni tira con el camino, ni cuenta de pasos que faltan.
    assert.equal(t.etapas, undefined, codigo);
    const pieza = t.pieza as Record<string, unknown>;
    assert.equal(pieza.etapa, undefined, codigo);
    assert.equal(pieza.falta, undefined, codigo);
    assert.equal((t.compartir as Record<string, unknown>).camino, undefined, codigo);
    const m = textos(codigo).misiones;
    for (const pista of ["lejos", "medio", "cerca"] as const) assert.doesNotMatch(m.pieza.pista[pista], /\d/, `${codigo} ${pista}`);
    // "4.ª forma" dice cuántas lleva, nunca de cuántas.
    assert.doesNotMatch(m.pieza.forma(4).replace("4", ""), /\d/, codigo);
    assert.ok(m.secreto && m.reglas.dibujos, codigo);
  }
});

test("la pista dice qué tan cerca está el cambio, sin números", () => {
  // Del paso 6 al 11: con 7 apenas empieza, con 8 va a medias, con 10 ya casi.
  assert.equal(pistaDe(pieza({ steps: 6, next: { stage: 3, at: 11, missing: 5 } })), null);
  assert.equal(pistaDe(pieza({ steps: 7 })), "lejos");
  assert.equal(pistaDe(pieza({ steps: 8, next: { stage: 3, at: 11, missing: 3 } })), "medio");
  assert.equal(pistaDe(pieza({ steps: 10, next: { stage: 3, at: 11, missing: 1 } })), "cerca");
  assert.equal(pistaDe(pieza({ state: "locked" })), null);
  assert.equal(pistaDe(pieza({ stage: 9, steps: 41, next: null })), null);
  assert.ok(terminada(pieza({ stage: 9, next: null })) && !terminada(pieza({ stage: 5 })) && !terminada(pieza({ stage: 0 })));
  // La misma etapa es el final para una pieza y no para otra.
  assert.ok(terminada(pieza({ piece: "open", stage: 4 })) && !terminada(pieza({ piece: "climb", stage: 4 })));
});

test("la barra va de la etapa que tiene a la que sigue", () => {
  assert.equal(parteDelCamino(pieza({})), (7 - 6) / (11 - 6));
  assert.equal(parteDelCamino(pieza({ stage: 0, steps: 0, next: { stage: 1, at: 1, missing: 1 } })), 0);
  assert.equal(parteDelCamino(pieza({ stage: 9, steps: 41, next: null })), 1);
  assert.equal(parteDelCamino(pieza({ stage: 5, steps: 21, next: null })), 0);
  assert.equal(parteDelCamino(pieza({ stage: 0, steps: 6, next: null, state: "locked" })), 0);
});

test("invita a la pieza abierta a la que menos le falta", () => {
  const cerca = pieza({ piece: "climb", next: { stage: 2, at: 8, missing: 1 } });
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
  assert.deepEqual(leerEtapas('{"evolve":10,"otra":1,"climb":2,"fill":8}'), { climb: 2, fill: 8 });
});

test("el enlace lleva al tema que la hizo crecer, y con el voto oculto a ninguno", () => {
  assert.equal(destinoDeLaPieza(pieza({}), false), "/topic/best?piece=evolve");
  assert.equal(destinoDeLaPieza(pieza({}), true), "/my-votes/missions?piece=evolve");
  assert.equal(destinoDeLaPieza(pieza({ stage: 1 }), false), "/my-votes/missions?piece=evolve");
});

test("la muestra enseña todas las piezas en boceto, que es lo único que no es secreto", () => {
  assert.equal(muestra().length, REGLAS.pieces.length);
  assert.ok(muestra().every((p) => p.stage === 1 && p.next === null));
});
