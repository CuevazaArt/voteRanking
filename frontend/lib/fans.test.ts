import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { enlaceDeFans, leerConsulta, MEDIDAS, partesDeLaBarra, podioDeFans, REGLAS_DE_FANS, subio, type FilaDeFan } from "./fans.ts";

const fila = (place: number, partes: Partial<FilaDeFan> = {}): FilaDeFan => ({
  address: `r${place}`, nickname: "Violet Axolotl", points: 1, place, tied: false, visionary: 0, steady: 0, juror: 0, ...partes,
});
const lugares = (...n: number[]) => podioDeFans(n.map((p) => fila(p))).length;

test("la dirección dice qué se ve, y lo desconocido cae en la entrada", () => {
  assert.deepEqual(leerConsulta({}), { por: "overall", periodo: "season" });
  assert.deepEqual(leerConsulta({ by: "money", period: "ayer" }), { por: "overall", periodo: "season" });
  assert.deepEqual(leerConsulta({ by: ["juror", "steady"] }), { por: "overall", periodo: "season" });
  for (const por of MEDIDAS) for (const periodo of ["season", "all"] as const) {
    const url = new URL(enlaceDeFans({ por, periodo }), "https://x.test");
    assert.deepEqual(leerConsulta(Object.fromEntries(url.searchParams)), { por, periodo });
  }
  assert.equal(enlaceDeFans({ por: "overall", periodo: "season" }), "/fans");
});

test("el podio nunca parte un empate", () => {
  assert.equal(lugares(1, 2, 3, 4), 3);
  assert.equal(lugares(1, 1, 3, 4), 3);
  assert.equal(lugares(1, 2, 3, 3), 2);
  assert.equal(lugares(1, 2, 2, 2), 1);
  assert.equal(lugares(1, 1, 1, 1), 0);
  assert.equal(lugares(1, 1), 2);
  assert.equal(lugares(), 0);
});

test("la barra reparte los puntos de cada medida", () => {
  const f = fila(1, { visionary: 2, steady: 1, juror: 0 });
  assert.deepEqual(partesDeLaBarra(f, "overall", 4), [{ parte: "visionary", ancho: 50 }, { parte: "steady", ancho: 25 }]);
  assert.deepEqual(partesDeLaBarra(f, "steady", 1), [{ parte: "steady", ancho: 100 }]);
  assert.deepEqual(partesDeLaBarra(f, "juror", 0), []);
});

test("solo se dice cuánto subió, nunca que bajó", () => {
  assert.equal(subio("7", 4), 3);
  assert.equal(subio("4", 7), 0);
  assert.equal(subio(null, 1), 0);
  assert.equal(subio("x", 1), 0);
  assert.equal(subio("3", null), 0);
});

test("los números de respaldo son los del lector", () => {
  const raiz = join(import.meta.dirname, "../../indexer/voteranking_indexer");
  const py = readFileSync(join(raiz, "fans.py"), "utf8");
  const misiones = JSON.parse(readFileSync(join(raiz, "misiones.json"), "utf8"));
  assert.match(py, new RegExp(`followers: int = ${REGLAS_DE_FANS.followers}\\n`));
  assert.match(py, new RegExp(`juror_per_day: int = ${REGLAS_DE_FANS.juror_per_day}\\n`));
  assert.equal(REGLAS_DE_FANS.post_wait_hours, misiones.post_wait_hours);
  assert.equal(REGLAS_DE_FANS.post_supporters, misiones.post_supporters);
});
