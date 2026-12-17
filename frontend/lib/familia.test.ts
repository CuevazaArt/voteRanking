import assert from "node:assert/strict";
import { test } from "node:test";
import { colorDeRegion, familiaDe, hermanosDe, papel, porRegion, sumarHermanos, type FichaDeFamilia } from "./familia.ts";
import { REGIONES } from "./regiones.ts";
import type { RankingRow } from "./types.ts";

const hermano = (idioma: string, nombre: string) => ({
  ranking: `mejor-fruta-${idioma}`, title: `¿Cuál es la mejor fruta? (${nombre})`,
  region: `region-${idioma}`, region_name: nombre,
});
const EN = hermano("en", "English");
const ES = hermano("es", "Español");
const JA = hermano("ja", "日本語");

/** La ficha del ranking que agrupa, como la manda el lector. */
const GRUPO: FichaDeFamilia = {
  ranking: "mejor-fruta", title: "¿Cuál es la mejor fruta?", region: null, group: null, is_group: true,
  regions: [EN, ES, JA],
};
/** La ficha del hermano en español: el lector manda a los otros hermanos y el nombre del que agrupa. */
const HERMANO_ES: FichaDeFamilia = { ...ES, group: "mejor-fruta", is_group: false, regions: [EN, JA] };
const SUELTO: FichaDeFamilia = { ranking: "most-powerful", title: "¿Qué mago es el más poderoso?" };

const fila = (candidate: string, votes: number, extra: Partial<RankingRow> = {}): RankingRow => ({
  position: 0, candidate, name: candidate, votes, fans: votes, first_vote: votes ? 100 : null, ...extra,
});

test("un ranking sabe si agrupa, si es hermano o si no tiene familia por región", () => {
  assert.equal(papel(GRUPO), "agrupa");
  assert.equal(papel(HERMANO_ES), "hermano");
  assert.equal(papel(SUELTO), null);
  // Un lector anterior a la migración 0011 no manda nada de regiones.
  assert.equal(papel({ ranking: "x", title: "X", regions: [] }), null);
  assert.deepEqual(familiaDe(SUELTO, "region-es"), []);
  assert.deepEqual(hermanosDe(SUELTO, "region-es"), []);
});

test("las fichas: primero tu región, luego todas las regiones y después las demás", () => {
  const paraJa = familiaDe(GRUPO, "region-ja");
  assert.deepEqual(paraJa.map((m) => m.ranking), ["mejor-fruta-ja", "mejor-fruta", "mejor-fruta-en", "mejor-fruta-es"]);
  assert.deepEqual(paraJa.map((m) => m.tuya), [true, false, false, false]);
  assert.deepEqual(paraJa.map((m) => m.aqui), [false, true, false, false]);
  assert.equal(paraJa[1].region, null, "el que agrupa no tiene región");
  assert.equal(paraJa[0].nombre, "日本語");
});

test("desde un hermano se ve la misma familia, con él marcado", () => {
  const paraEs = familiaDe(HERMANO_ES, "region-es");
  assert.deepEqual(paraEs.map((m) => m.ranking), ["mejor-fruta-es", "mejor-fruta", "mejor-fruta-en", "mejor-fruta-ja"]);
  assert.deepEqual(paraEs.map((m) => m.aqui), [true, false, false, false]);
  // Quien lee en japonés y abre el hermano en español: su región sigue primero.
  const paraJa = familiaDe(HERMANO_ES, "region-ja");
  assert.deepEqual(paraJa.map((m) => m.ranking), ["mejor-fruta-ja", "mejor-fruta", "mejor-fruta-en", "mejor-fruta-es"]);
  assert.deepEqual(paraJa.map((m) => m.aqui), [false, false, false, true]);
});

test("si tu región no tiene hermano, el que agrupa va primero y nadie se pierde", () => {
  const paraDe = familiaDe(GRUPO, "region-de");
  assert.deepEqual(paraDe.map((m) => m.ranking), ["mejor-fruta", "mejor-fruta-en", "mejor-fruta-es", "mejor-fruta-ja"]);
  assert.ok(paraDe.every((m) => !m.tuya));
  assert.deepEqual(hermanosDe(GRUPO, "region-de").map((m) => m.region), ["region-en", "region-es", "region-ja"]);
});

test("la gráfica por región: una serie por hermano, con ceros donde no hay votos", () => {
  const rows: RankingRow[] = [
    fila("mango", 3, { regions: [
      { region: "region-es", ranking: "mejor-fruta-es", votes: 1 },
      { region: "region-ja", ranking: "mejor-fruta-ja", votes: 2 },
    ] }),
    fila("strawberry", 1, { regions: [{ region: "region-es", ranking: "mejor-fruta-es", votes: 1 }] }),
    fila("kiwi", 0, { regions: [{ region: "region-ja", ranking: "mejor-fruta-ja", votes: 0 }] }),
  ];
  const series = porRegion(rows, hermanosDe(GRUPO, "region-ja"));
  assert.deepEqual(series.map((s) => s.region), ["region-ja", "region-en", "region-es"]);
  assert.deepEqual(series.map((s) => s.votos), [[2, 0, 0], [0, 0, 0], [1, 1, 0]]);
  assert.deepEqual(series.map((s) => s.total), [2, 0, 2]);
  assert.deepEqual(series.map((s) => s.nombre), ["日本語", "English", "Español"]);
  // Voto por voto: las regiones suman exactamente los votos de cada fila.
  rows.forEach((r, i) => assert.equal(series.reduce((a, s) => a + s.votos[i], 0), r.votes));
  // Sin el desglose (un lector viejo), todo queda en cero y no truena.
  assert.deepEqual(porRegion([fila("mango", 3)], hermanosDe(GRUPO, "region-ja")).map((s) => s.total), [0, 0, 0]);
});

test("sumar hermanos: voto por voto, un candidato repetido sale una vez", () => {
  const suma = sumarHermanos([
    { region: "region-es", ranking: "mejor-fruta-es", rows: [fila("mango", 1), fila("strawberry", 1, { first_vote: 50 })] },
    { region: "region-ja", ranking: "mejor-fruta-ja", rows: [fila("mango", 2, { first_vote: 20 }), fila("kiwi", 0)] },
  ]);
  assert.deepEqual(suma.map((r) => [r.candidate, r.votes, r.position]), [["mango", 3, 1], ["strawberry", 1, 2], ["kiwi", 0, 3]]);
  assert.equal(suma[0].first_vote, 20, "el primer voto es el más antiguo de sus regiones");
  assert.deepEqual(suma[0].regions, [
    { region: "region-es", ranking: "mejor-fruta-es", votes: 1 },
    { region: "region-ja", ranking: "mejor-fruta-ja", votes: 2 },
  ]);
  assert.equal(suma[2].first_vote, null);
  // No pesa igual cada región: una región con muchos votos manda más.
  const desigual = sumarHermanos([
    { region: "region-es", ranking: "a", rows: [fila("mango", 1), fila("strawberry", 0)] },
    { region: "region-ja", ranking: "b", rows: [fila("strawberry", 5), fila("mango", 0)] },
  ]);
  assert.deepEqual(desigual.map((r) => [r.candidate, r.votes]), [["strawberry", 5], ["mango", 1]]);
});

test("sumar hermanos: un empate lo decide quién aparece primero", () => {
  const suma = sumarHermanos([
    { region: "region-es", ranking: "a", rows: [fila("mango", 0), fila("strawberry", 0)] },
    { region: "region-ja", ranking: "b", rows: [fila("kiwi", 0), fila("mango", 0)] },
  ]);
  assert.deepEqual(suma.map((r) => r.candidate), ["mango", "strawberry", "kiwi"]);
  assert.deepEqual(sumarHermanos([]), []);
});

test("cada región tiene su color, siempre el mismo y distinto de las demás", () => {
  const colores = REGIONES.map(colorDeRegion);
  assert.equal(new Set(colores).size, REGIONES.length);
  assert.equal(colorDeRegion("region-ja"), colorDeRegion("region-ja"));
  assert.match(colorDeRegion("region-desconocida"), /^#[0-9a-f]{6}$/);
});
