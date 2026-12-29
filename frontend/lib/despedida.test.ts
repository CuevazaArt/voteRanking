import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anotar, cadaCuanto, claveDe, golpe, leerVistas, loQueFalta, porDespedir, recientes, RECUERDO_SEGUNDOS,
  ULTIMOS_SEGUNDOS, urgencia,
} from "./despedida.ts";
import { ES } from "./i18n/es.ts";

const AHORA = 1_800_000_000;
const HORA = 3_600;
const DIA = 86_400;
const T = ES.portada.despedida;
const dice = (segundos: number) => {
  const f = loQueFalta(AHORA + segundos, AHORA);
  return T.cuentaAtras(f.dias, f.horas, f.minutos, f.segundos);
};

test("lo que falta se parte en días, horas, minutos y segundos", () => {
  assert.deepEqual(loQueFalta(AHORA + 2 * DIA + 5 * HORA + 7 * 60 + 9, AHORA),
    { total: 2 * DIA + 5 * HORA + 7 * 60 + 9, dias: 2, horas: 5, minutos: 7, segundos: 9 });
  // Las 72 horas de la despedida son tres días justos.
  assert.deepEqual(loQueFalta(AHORA + 72 * HORA, AHORA), { total: 72 * HORA, dias: 3, horas: 0, minutos: 0, segundos: 0 });
  // Pasada la hora no hay tiempos negativos.
  assert.deepEqual(loQueFalta(AHORA - 500, AHORA), { total: 0, dias: 0, horas: 0, minutos: 0, segundos: 0 });
  assert.equal(loQueFalta(AHORA + 59.9, AHORA).total, 59);
});

test("la cuenta atrás se dice con las dos medidas más grandes y cuida el singular", () => {
  assert.equal(dice(72 * HORA), "Se despide en 3 días");
  assert.equal(dice(2 * DIA + 5 * HORA + 7 * 60), "Se despide en 2 días y 5 horas");
  assert.equal(dice(DIA + HORA + 59), "Se despide en 1 día y 1 hora");
  assert.equal(dice(DIA + 30 * 60), "Se despide en 1 día");
  assert.equal(dice(3 * HORA + 12 * 60 + 40), "Se despide en 3 horas y 12 minutos");
  assert.equal(dice(60 + 1), "Se despide en 1 minuto y 1 segundo");
  assert.equal(dice(45), "Se despide en 45 segundos");
  assert.equal(dice(1), "Se despide en 1 segundo");
  assert.equal(dice(0), "Se despide ahora");
  assert.equal(dice(-30), "Se despide ahora");
});

test("la cuenta cambia de color en el último día y en la última hora", () => {
  assert.equal(urgencia(72 * HORA), "lejos");
  assert.equal(urgencia(DIA + 1), "lejos");
  assert.equal(urgencia(DIA), "cerca");
  assert.equal(urgencia(HORA + 1), "cerca");
  assert.equal(urgencia(HORA), "ya");
  assert.equal(urgencia(0), "ya");
});

test("la cuenta se refresca despacio y solo al final cada segundo", () => {
  assert.equal(cadaCuanto(72 * HORA), 30_000);
  assert.equal(cadaCuanto(HORA), 10_000);
  assert.equal(cadaCuanto(120), 1_000);
  assert.equal(cadaCuanto(1), 1_000);
  // Nunca se salta el momento en que debe empezar a contar cada segundo.
  assert.ok(cadaCuanto(HORA + 1) / 1000 < HORA + 1 - 120);
  assert.ok(cadaCuanto(121) / 1000 <= 121 - ULTIMOS_SEGUNDOS);
});

test("solo suenan los últimos segundos, y el cero suena distinto", () => {
  assert.equal(golpe(ULTIMOS_SEGUNDOS + 1), null);
  assert.equal(golpe(HORA), null);
  for (let s = ULTIMOS_SEGUNDOS; s >= 1; s--) assert.equal(golpe(s), "paso");
  assert.equal(golpe(0), "ultimo");
});

const salidas = [
  { candidate: "frutas", left_at: AHORA - 2 * HORA, votes: 12 },
  { candidate: "flores", left_at: AHORA - 10 * 60, votes: 3 },
  { candidate: "colores", left_at: AHORA - RECUERDO_SEGUNDOS - 1, votes: 8 },
  { candidate: "futuro", left_at: AHORA + 60, votes: 0 },
];

test("se recuerda a quien salió hace menos de un día, la más reciente primero", () => {
  assert.deepEqual(recientes(salidas, AHORA).map((s) => s.candidate), ["flores", "frutas"]);
  assert.deepEqual(recientes([], AHORA), []);
  // No cambia la lista que recibe.
  assert.equal(salidas[0].candidate, "frutas");
});

test("la fiesta de despedida es una sola vez por navegador", () => {
  assert.deepEqual(porDespedir(salidas, [], AHORA).map((s) => s.candidate), ["flores", "frutas"]);
  const vistas = anotar([], porDespedir(salidas, [], AHORA));
  assert.deepEqual(porDespedir(salidas, vistas, AHORA), []);
  // Si el tema vuelve y sale otra vez, es otra despedida.
  const otraVez = [{ candidate: "flores", left_at: AHORA - 5 }];
  assert.equal(porDespedir(otraVez, vistas, AHORA).length, 1);
  assert.notEqual(claveDe(otraVez[0]), claveDe(salidas[1]));
});

test("la lista de despedidas vistas no se repite ni crece sin fin", () => {
  const una = { candidate: "frutas", left_at: 1 };
  assert.deepEqual(anotar(anotar([], [una]), [una]), [claveDe(una)]);
  const muchas = Array.from({ length: 100 }, (_, i) => ({ candidate: `tema-${i}`, left_at: i }));
  const guardadas = anotar([], muchas, 60);
  assert.equal(guardadas.length, 60);
  assert.equal(guardadas.at(-1), "tema-99:99");
});

test("lo guardado en el navegador se lee con cuidado", () => {
  assert.deepEqual(leerVistas(null), []);
  assert.deepEqual(leerVistas(""), []);
  assert.deepEqual(leerVistas("no es json"), []);
  assert.deepEqual(leerVistas('{"a":1}'), []);
  assert.deepEqual(leerVistas('["frutas:1", 7, null, "flores:2"]'), ["frutas:1", "flores:2"]);
});

test("los textos de la despedida cuidan el singular y a quien no tuvo lugar", () => {
  assert.equal(T.adios("Frutas"), "Hasta pronto, Frutas");
  assert.equal(T.cierre(3, 12), "Se fue en el 3.er lugar, con 12 votos.");
  assert.equal(T.cierre(1, 1), "Se fue en el 1.er lugar, con 1 voto.");
  assert.equal(T.cierre(null, 0), "Se fue con 0 votos.");
  assert.equal(T.aviso(["Frutas"]), "Frutas se despidió del Gran Ranking.");
  assert.equal(T.aviso(["Frutas", "Flores"]), "Frutas y Flores se despidieron del Gran Ranking.");
  assert.equal(T.aviso(["Frutas", "Flores", "Colores"]), "Frutas, Flores y Colores se despidieron del Gran Ranking.");
});
