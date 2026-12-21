import assert from "node:assert/strict";
import { test } from "node:test";
import {
  avisoCruzado, convieneAjustar, desfase, esperaTrasElCierre, etapa, hastaElCambio, medidas, momentoDeCierre, votosQueEsperan,
} from "./cierre.ts";

const H = 3_600;
const D = 24 * H;

test("sin fecha, o con una que no se entiende, no hay cuenta", () => {
  assert.equal(momentoDeCierre(null), null);
  assert.equal(momentoDeCierre(undefined), null);
  assert.equal(momentoDeCierre("pronto"), null);
  assert.equal(momentoDeCierre("2027-03-01T00:00:00+00:00"), Date.UTC(2027, 2, 1) / 1000);
  assert.equal(momentoDeCierre("2027-02-28T18:00:00-06:00"), Date.UTC(2027, 2, 1) / 1000, "el mismo instante en otra zona");
});

test("las etapas cambian justo en su frontera", () => {
  assert.deepEqual([7 * D + 1, 7 * D, D + 1, D, 61, 60, 1, 0, -5].map(etapa),
    ["lejos", "semana", "semana", "dia", "dia", "final", "final", "cerrada", "cerrada"]);
});

test("se dice lo que falta sin redondear hacia arriba ni nombrar ceros", () => {
  assert.deepEqual(medidas(69 * D + 2 * H), [[69, "dias"]]);
  assert.deepEqual(medidas(6 * D + 23 * H + 59), [[6, "dias"], [23, "horas"]]);
  assert.deepEqual(medidas(7 * D), [[7, "dias"]]);
  assert.deepEqual(medidas(D + 59), [[1, "dias"]]);
  assert.deepEqual(medidas(5 * H + 12 * 60 + 9), [[5, "horas"], [12, "minutos"]]);
  assert.deepEqual(medidas(61), [[1, "minutos"], [1, "segundos"]]);
  assert.deepEqual(medidas(9), [[9, "segundos"]]);
  assert.deepEqual(medidas(0), []);
});

test("la cuenta se despierta justo cuando su frase cambia, y nunca se queda atrás", () => {
  for (const quieta of [false, true]) {
    for (let total = 8 * D + 5; total > 0;) {
      const ms = hastaElCambio(total, 0, quieta);
      assert.ok(ms > 0 && ms <= 600_000);
      const despues = total - Math.max(1, Math.floor(ms / 1000));
      if (!quieta && ms < 600_000 && total > 1) assert.notDeepEqual(medidas(despues), medidas(total), `en ${total}`);
      total = despues;
      assert.ok(total >= 0, "no se pasa del cero");
    }
  }
  assert.equal(hastaElCambio(0, 0), Infinity);
  assert.equal(hastaElCambio(30, 400), 620, "cuenta desde la fracción de segundo en que va");
  assert.equal(hastaElCambio(30, 0, true), 10_020, "en pausa, de diez en diez");
});

test("al lector de pantalla se le habla solo al cruzar un aviso", () => {
  assert.equal(avisoCruzado(null, 50), null, "quien llega tarde no oye los que pasaron");
  assert.equal(avisoCruzado(D + 1, D), D);
  assert.equal(avisoCruzado(D, D - 1), null);
  assert.equal(avisoCruzado(3_700, 500), 600, "si la pestaña durmió, solo el último");
  assert.equal(avisoCruzado(1, 0), 0);
  assert.equal(avisoCruzado(0, 0), null);
});

test("el reloj del equipo se corrige con el del sitio", () => {
  assert.equal(desfase(100_000, 40_000, 40_400), 59_800);
  assert.equal(desfase(40_900, 40_000, 40_400), 0, "menos de dos segundos es el error de medir");
  assert.equal(desfase(NaN, 0, 0), 0);
  assert.equal(convieneAjustar(30 * D), false);
  assert.equal(convieneAjustar(D), true);
});

test("tras el cierre no todos piden la página a la vez", () => {
  assert.equal(esperaTrasElCierre(0), 4_000);
  assert.equal(esperaTrasElCierre(1), 14_000);
});

test("solo esperan los rankings abiertos donde se vota y no se usó el voto gratis", () => {
  const abiertos = [
    { community: "a", ranking: "1", season: 1 }, { community: "a", ranking: "2", season: 1 },
    { community: "a", ranking: "3", season: null }, { community: "a", ranking: "g", season: 1, is_group: true },
    { community: "b", ranking: "1", season: 1 },
  ];
  assert.equal(votosQueEsperan(abiertos, []), 3);
  assert.equal(votosQueEsperan(abiertos, [{ community: "a", ranking: "1", gratis: {} }, { community: "b", ranking: "1", gratis: null }]), 2);
});
