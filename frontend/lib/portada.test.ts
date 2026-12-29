import assert from "node:assert/strict";
import { test } from "node:test";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";
import {
  BIG_PARTY_GAP_MS, IDLE_AFTER_SECONDS, limitParty, milestoneCrossed, mood, partyLevel, partyReasonText,
  slideDurations, step, trendScore, type Snapshot,
} from "./portada.ts";

const FIESTA = ES.portada.granRanking.fiesta;

const snap = (...rows: [string, number][]): Snapshot => ({
  rows: rows.map(([candidate, votes], i) => ({ candidate, votes, position: i + 1 })),
});

test("reposo tras diez minutos sin votos", () => {
  assert.equal(mood(null, 1000), "reposo");
  assert.equal(mood(1000, 1000 + IDLE_AFTER_SECONDS - 1), "animado");
  assert.equal(mood(1000, 1000 + IDLE_AFTER_SECONDS), "reposo");
});

test("hitos de votos", () => {
  assert.equal(milestoneCrossed(99, 100), 100);
  assert.equal(milestoneCrossed(100, 150), null);
  assert.equal(milestoneCrossed(990, 1003), 1000);
  assert.equal(milestoneCrossed(1999, 2000), 2000);
  assert.equal(milestoneCrossed(2500, 3100), 3000);
  assert.equal(milestoneCrossed(5, 5), null);
});

test("niveles de fiesta", () => {
  const before = snap(["wizards", 5], ["kaiju", 4], ["drivers", 1]);
  // La primera foto no festeja: no sabemos qué cambió.
  assert.equal(partyLevel(null, before).level, 0);
  // Sin votos nuevos, nada.
  assert.equal(partyLevel(before, before).level, 0);
  // Un voto que no mueve lugares: chispa, sobre quien lo recibió.
  const spark = partyLevel(before, snap(["wizards", 5], ["kaiju", 4], ["drivers", 2]));
  assert.deepEqual([spark.level, spark.candidate], [1, "drivers"]);
  // Alguien adelanta un lugar sin tocar el primero: ola.
  const wave = partyLevel(snap(["wizards", 5], ["kaiju", 4], ["drivers", 3]),
    snap(["wizards", 5], ["drivers", 5], ["kaiju", 4]));
  assert.deepEqual([wave.level, wave.candidate], [2, "drivers"]);
  assert.deepEqual(wave.reason, { kind: "climbed", name: "drivers", position: 2 });
  assert.equal(partyReasonText(wave.reason!, FIESTA), "drivers subió al 2.º lugar");
  // Racha: diez votos o más en diez minutos.
  assert.equal(partyLevel(before, snap(["wizards", 6], ["kaiju", 4], ["drivers", 1]), { votesLast10m: 10 }).level, 2);
  // Nuevo primer lugar: fiesta.
  const party = partyLevel(before, { rows: [
    { candidate: "kaiju", name: "Kaiju", votes: 6, position: 1 },
    { candidate: "wizards", votes: 5, position: 2 },
    { candidate: "drivers", votes: 1, position: 3 },
  ] });
  assert.equal(party.level, 3);
  assert.equal(partyReasonText(party.reason!, FIESTA), "Kaiju pasó al primer lugar");
  assert.equal(partyReasonText(party.reason!, EN.portada.granRanking.fiesta), EN.portada.granRanking.fiesta.nuevoLider("Kaiju"));
  // El primer voto de la temporada no es un "cambio de líder".
  assert.equal(partyLevel(snap(["a", 0], ["b", 0]), snap(["b", 1], ["a", 0])).level, 1);
  // Un hito también es fiesta.
  assert.equal(partyLevel(snap(["a", 60], ["b", 39]), snap(["a", 61], ["b", 39])).level, 3);
  // El cierre de temporada es la gran fiesta.
  assert.equal(partyLevel(before, before, { seasonEnded: true }).level, 4);
});

test("una fiesta grande por minuto", () => {
  const big = { level: 3 as const, reason: { kind: "surge" as const } };
  assert.equal(limitParty(big, 10_000, null).level, 3);
  assert.equal(limitParty(big, 10_000, 10_000 - BIG_PARTY_GAP_MS + 1).level, 1);
  assert.equal(limitParty(big, 10_000, 10_000 - BIG_PARTY_GAP_MS).level, 3);
  assert.equal(limitParty({ level: 4, reason: null }, 10_000, 9_999).level, 4);
  assert.equal(limitParty({ level: 1, reason: null }, 10_000, 9_999).level, 1);
});

test("puntaje de tendencia, igual que el lector", () => {
  const now = 1_000_000;
  const hour = 3600;
  // Dos votos de dos fans hace una hora: (2 + 2×2) × 0.5^(1/24).
  const score = trendScore([{ wallet: "a", at: now - hour }, { wallet: "b", at: now - hour }], now);
  assert.ok(Math.abs(score - 6 * 0.5 ** (1 / 24)) < 0.001);
  // El mismo fan dos veces cuenta una vez como fan, por su voto más reciente.
  const same = trendScore([{ wallet: "a", at: now - 48 * hour }, { wallet: "a", at: now }], now);
  assert.ok(Math.abs(same - (0.25 + 1 + 2)) < 0.001);
  // Cambio de líder: ×1.5. Nuevo: +3 que bajan a 0 en 7 días.
  assert.equal(trendScore([{ wallet: "a", at: now }], now, { leaderChanged: true }), 4.5);
  assert.equal(trendScore([], now, { createdAt: now }), 3);
  assert.equal(trendScore([], now, { createdAt: now - 7 * 86400 }), 0);
});

test("tiempo en pantalla del carrusel", () => {
  // Uno domina: se queda el máximo; los demás, lo mínimo más su parte.
  assert.deepEqual(slideDurations([30, 5, 5]), [12000, 9000, 9000]);
  assert.deepEqual(slideDurations([90, 5, 5, 0]), [12000, 6000, 6000, 4000]);
  // Sin puntajes, todas iguales.
  assert.deepEqual(slideDurations([0, 0, 0]), [4000, 4000, 4000]);
  assert.deepEqual(slideDurations([Number.NaN, -1]), [4000, 4000]);
  assert.deepEqual(slideDurations([]), []);
});

test("vuelta del carrusel", () => {
  assert.equal(step(0, -1, 4), 3);
  assert.equal(step(3, 1, 4), 0);
  assert.equal(step(0, 1, 0), 0);
});
