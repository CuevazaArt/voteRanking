import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import {
  anotar, apuntarAsunto, borrarNotas, detalles, ESTADO_DE_ESPERA, ESTADOS, esperaDe, FASES, notasDelVoto, otroVoto, QUIETUD, vigilarLector,
} from "./fases.ts";
import { EN } from "./i18n/en.ts";
import { avisarHoja, olvidarRecorrido, seguirVoto, sumarAlVoto, terminarVoto, verVoto } from "./votoEnCurso.ts";

beforeEach(() => { olvidarRecorrido(); avisarHoja("mesa", false); });

test("son doce fases y trece estados, numerados como en el documento", () => {
  assert.equal(FASES.length, 12);
  assert.deepEqual(Object.values(ESTADOS).map((e) => e.n), Array.from({ length: 13 }, (_, i) => i + 1));
});

test("mientras se espera, lo que se dice sale de lo que se sabe", () => {
  assert.equal(esperaDe({}, true), "escribiendo");
  assert.equal(esperaDe({ red: "tesSUCCESS" }, true), "escribiendo");
  assert.equal(esperaDe({ red: "terQUEUED", tarda: true }, true), "en_fila", "la fila explica la tardanza");
  assert.equal(esperaDe({ tarda: true }, true), "tarda");
  assert.equal(esperaDe({ red: "terQUEUED", atrasado: true }, true), "atrasado", "si el contador no avanza, no es la red");
  assert.equal(esperaDe({ tarda: true }, false), "sin_internet");
  // Un código raro de la red no es el final: ese lo da el lector.
  assert.equal(esperaDe({ red: "telINSUF_FEE_P" }, true), "escribiendo");
  // A la wallet no le alcanza: es el motivo, aunque además tarde o el contador vaya atrasado.
  for (const red of ["terNO_ACCOUNT", "terINSUF_FEE_B", "tecUNFUNDED_PAYMENT"]) assert.equal(esperaDe({ red, tarda: true, atrasado: true }, true), "sin_fondos", red);
  assert.equal(esperaDe({ red: "tecUNFUNDED_PAYMENT" }, false), "sin_internet");
  assert.equal(esperaDe({ red: "tecNO_DST_INSUF_XRP" }, true), "escribiendo", "a la que le falta es a la cuenta del proyecto");
  for (const [que, estado] of Object.entries(ESTADO_DE_ESPERA)) {
    assert.ok(ESTADOS[estado]);
    assert.ok(EN.voto.hoja.recorrido.espera[que as keyof typeof ESTADO_DE_ESPERA]);
  }
});

test("el lector atrasado se nota solo tras un rato y varias preguntas sin avanzar", () => {
  let t = 0;
  const mira = vigilarLector(() => t);
  assert.equal(mira(100), false);
  for (let i = 0; i < 40; i++) { t += 2_000; assert.equal(mira(101 + i), false, "avanza"); }
  // Un celular dormido: mucho rato y una sola pregunta.
  t += 600_000;
  assert.equal(mira(140), false);
  let avisos = 0;
  for (let i = 0; i < QUIETUD.veces; i++) { t += 2_000; if (mira(null)) avisos++; }
  assert.ok(avisos > 0, "sin respuesta también cuenta");
  assert.equal(mira(200), false, "al avanzar se quita");
});

test("los detalles dicen las fases con su hora, y no llevan la wallet", () => {
  otroVoto({ topic: "best-fruit", candidate: "mango" });
  anotar("elegir", "sheet open");
  anotar("firmar", "signed");
  anotar("firmar", "signed"); // repetida: no se apunta dos veces
  apuntarAsunto({ txid: "ABC", limite: 120, leido: 90, secuencia: 7, comision: 12 });
  const texto = detalles();
  assert.match(texto, /Topic: best-fruit\nCandidate: mango\nPayment: ABC\nAccount sequence it was signed with: 7\nNetwork fee: 12 drops\nLast ledger it can enter: 120\nLedgers read up to: 90/);
  assert.match(texto, /\d{4}-\d\d-\d\d \d\d:\d\d:\d\d UTC {2}8 sign: signed/);
  assert.equal(notasDelVoto().length, 2);
});

test("otro voto empieza limpio, y al salir no queda nada", () => {
  anotar("aprobar", "wallet window open");
  anotar("firmar", "signed");
  apuntarAsunto({ txid: "ABC" });
  otroVoto({ candidate: "kiwi" });
  assert.deepEqual(notasDelVoto().map((n) => n.fase), ["aprobar"]);
  assert.doesNotMatch(detalles(), /ABC/);
  const id = seguirVoto({ topic: "best-fruit", candidate: "x", nombre: "Kiwi", href: "/topic/y" });
  olvidarRecorrido();
  sumarAlVoto(id, { tarda: true });
  terminarVoto(id, "exito", false);
  assert.equal(verVoto().voto, null, "lo que llega tarde no revive el voto de quien salió");
  assert.doesNotMatch(detalles(), /kiwi/);
});

test("la tira solo se queda si la hoja no lo dijo", () => {
  terminarVoto(seguirVoto({ topic: "best-fruit", candidate: "x", nombre: "Kiwi", href: "/" }), "exito", true);
  assert.equal(verVoto().voto, null);
  terminarVoto(seguirVoto({ topic: "best-fruit", candidate: "x", nombre: "Kiwi", href: "/" }), "no_entro", false);
  assert.equal(verVoto().voto?.final, "no_entro");
});

test("un voto anterior no pinta sobre el que se sigue ahora", () => {
  const viejo = seguirVoto({ topic: "best-fruit", candidate: "x", nombre: "Kiwi", href: "/" });
  seguirVoto({ topic: "best-fruit", candidate: "x", nombre: "Mango", href: "/" });
  sumarAlVoto(viejo, { atrasado: true });
  terminarVoto(viejo, "no_entro", false);
  assert.deepEqual(verVoto().voto, { ...verVoto().voto, nombre: "Mango", camino: {} });
  assert.equal(verVoto().voto?.final, undefined);
});
