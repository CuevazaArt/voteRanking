import { test } from "node:test";
import assert from "node:assert/strict";
import { alCentro, aLaVista, enElLugar, hallarEn, largoDe, montones, tramos } from "./mapaDeCinta.ts";

/** n piezas con lugar propio, y al final `sin` sin votos. */
const fila = (n: number, sin = 0) => [
  ...Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, lugar: i + 1 as number | null })),
  ...Array.from({ length: sin }, (_, i) => ({ id: `z${i + 1}`, lugar: null })),
];
const resumen = (n: number, sin = 0) => tramos(fila(n, sin)).map((t) => [t.tipo, t.desde, t.hasta, t.cuantas]);

test("de lejos: el podio y tramos que crecen, nunca más de unos cuantos", () => {
  assert.deepEqual(resumen(368), [["podio", 1, 3, 3], ["lugares", 4, 10, 7], ["lugares", 11, 100, 90], ["lugares", 101, 368, 268]]);
  assert.deepEqual(resumen(1000), [["podio", 1, 3, 3], ["lugares", 4, 10, 7], ["lugares", 11, 100, 90], ["lugares", 101, 1000, 900]]);
  assert.deepEqual(resumen(1001).at(-1), ["lugares", 1001, 1001, 1]);
  assert.deepEqual(resumen(30, 5).at(-1), ["sinVotos", null, null, 5]);
  assert.ok(tramos(fila(100_000)).length <= 6);
  assert.deepEqual(resumen(0), []);
  assert.deepEqual(resumen(2), [["podio", 1, 2, 2]]);
});

test("los empatados van en un montón, y un montón no se parte entre dos tramos", () => {
  const piezas = [1, 2, 2, 4, 5, 6, 7, 8, 8, 8, 8, 8, 13, 14].map((lugar, i) => ({ id: `p${i}`, lugar }));
  assert.deepEqual(montones(piezas).map((m) => m.piezas.length), [1, 2, 1, 1, 1, 1, 5, 1, 1]);
  const t = tramos(piezas);
  assert.deepEqual(t.map((x) => [x.desde, x.hasta, x.cuantas]), [[1, 3, 3], [4, 12, 9], [13, 14, 2]]);
  assert.equal(t.reduce((n, x) => n + x.cuantas, 0), piezas.length, "nadie se pierde ni sale dos veces");
  // Sin ningún voto: un solo montón, no trescientas piezas iguales.
  assert.deepEqual(montones(fila(0, 300)).map((m) => m.piezas.length), [300]);
});

test("quienes esperan van en su propio tramo, cada uno solo, antes de los que no tienen votos", () => {
  const piezas = [{ id: "a", lugar: 1 }, { id: "b", lugar: null, espera: true }, { id: "c", lugar: null, espera: true }, { id: "d", lugar: null }, { id: "e", lugar: null }];
  const mapa = tramos(piezas);
  assert.deepEqual(mapa.map((t) => [t.id, t.tipo, t.montones.length, t.cuantas]), [["1", "podio", 1, 1], ["espera", "espera", 2, 2], ["sinVotos", "sinVotos", 1, 2]]);
  assert.deepEqual(hallarEn(mapa, "c"), { tramo: 1, monton: 1 });
  assert.deepEqual(enElLugar(mapa, 5), { tramo: 0, monton: 0 });
});

test("hallar una pieza y un lugar", () => {
  const mapa = tramos(fila(1000, 4));
  assert.deepEqual(hallarEn(mapa, "p1"), { tramo: 0, monton: 0 });
  assert.deepEqual(hallarEn(mapa, "p101"), { tramo: 3, monton: 0 });
  assert.deepEqual(hallarEn(mapa, "z4"), { tramo: 4, monton: 0 });
  assert.equal(hallarEn(mapa, "nadie"), null);
  assert.deepEqual(enElLugar(mapa, 100), { tramo: 2, monton: 89 });
  assert.deepEqual(enElLugar(mapa, 9999), { tramo: 3, monton: 899 });
  const empate = tramos([1, 2, 2, 2, 5].map((lugar, i) => ({ id: `p${i}`, lugar })));
  assert.deepEqual(enElLugar(empate, 4), { tramo: 0, monton: 1 }, "en el 4 está el montón del 2");
  assert.equal(enElLugar([], 1), null);
});

test("de cerca solo se dibuja lo que está a la vista, con 7 o con 100,000", () => {
  for (const n of [7, 90, 900, 100_000]) {
    for (const ancho of [320, 1100, 1900]) {
      for (const x of [0, largoDe(n) / 2, largoDe(n) - ancho]) {
        const { de, a } = aLaVista(Math.max(0, x), ancho, n);
        assert.ok(de >= 0 && a <= n && a > de);
        assert.ok(a - de <= Math.ceil(ancho / 150) + 9, `${n}: dibuja ${a - de}`);
      }
      // Una pieza centrada está entre las dibujadas.
      for (const i of [0, Math.floor(n / 2), n - 1]) {
        const { de, a } = aLaVista(alCentro(i, ancho, n), ancho, n);
        assert.ok(i >= de && i < a, `${i} de ${n} en ${ancho}`);
      }
    }
  }
  assert.deepEqual(aLaVista(0, 1000, 0), { de: 0, a: 0 });
});
