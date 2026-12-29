// Pruebas del botón Apoyar (docs/APOYO.md). Corren con `npm test`
// (node --test), sin dependencias.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  aUnidades, CABE_EN_LA_NOTA, FORMAS_DE_APOYO, formaParaCadena, formasActivas, formatoDeMonto,
  fuerzaDelApoyo, leerMonto, MEMO_TYPE_APOYO, MEMO_TYPE_GRACIAS, memoDeApoyo, problemaAlEscribir, transaccionDeApoyo, type FormaDeApoyo,
} from "./apoyo.ts";
import { CHAINS } from "./chains.ts";
import { GRACIAS } from "./gracias.ts";
import { MEMO_TYPE, buildVoteMemo } from "./memo.ts";

const xrp = FORMAS_DE_APOYO[0];
const deHex = (hex: string) => Buffer.from(hex, "hex").toString("utf8");
const PROYECTO = "rHqXKmkZiU94NQNVsJ27ti4oSSwfVA9rBU";

test("hoy solo se apoya con XRP en una red de prueba que la web conoce", () => {
  const activas = formasActivas();
  assert.equal(activas.length, 1);
  assert.equal(activas[0].moneda, "XRP");
  assert.equal(activas[0].cadena, "xrpl-testnet");
  for (const forma of FORMAS_DE_APOYO) {
    const cadena = CHAINS[forma.cadena];
    assert.ok(cadena, `${forma.cadena} no está en lib/chains.ts`);
    // Solo redes de prueba: todas las de lib/chains.ts lo son.
    assert.ok(cadena.xamanNetwork === "TESTNET" || cadena.xamanNetwork === "DEVNET");
    assert.equal(cadena.unit, "drops");
    assert.equal(forma.unidadesPorMoneda, 1_000_000);
  }
});

test("cada forma tiene montos con sentido", () => {
  for (const forma of FORMAS_DE_APOYO) {
    assert.ok(forma.montos.length >= 2 && forma.montos.length <= 4);
    assert.deepEqual([...forma.montos].sort((a, b) => a - b), forma.montos, "de menor a mayor");
    assert.ok(forma.montos.includes(forma.sugerido));
    assert.ok(forma.minimo > 0 && forma.minimo <= forma.montos[0]);
    assert.ok(forma.maximo >= forma.montos.at(-1)!);
    assert.equal(new Set(FORMAS_DE_APOYO.map((f) => f.id)).size, FORMAS_DE_APOYO.length);
  }
});

test("una forma apagada o de otra cadena no se ofrece", () => {
  const apagada: FormaDeApoyo = { ...xrp, id: "otra", cadena: "xrpl-devnet", activa: false };
  assert.equal(formaParaCadena("xrpl-testnet")?.id, "xrp-testnet");
  assert.equal(formaParaCadena("xrpl-devnet"), undefined);
  assert.equal(formaParaCadena("ethereum"), undefined);
  assert.equal(formaParaCadena("xrpl-devnet", [xrp, apagada]), undefined);
  assert.equal(formaParaCadena("xrpl-devnet", [xrp, { ...apagada, activa: true }])?.id, "otra");
  assert.deepEqual(formasActivas([xrp, apagada]).map((f) => f.id), ["xrp-testnet"]);
});

test("el monto se lee con punto o con coma y sale en drops exactos", () => {
  assert.deepEqual(leerMonto("5", xrp), { ok: true, unidades: 5_000_000 });
  assert.deepEqual(leerMonto(" 2.5 ", xrp), { ok: true, unidades: 2_500_000 });
  assert.deepEqual(leerMonto("2,5", xrp), { ok: true, unidades: 2_500_000 });
  assert.deepEqual(leerMonto(".5", xrp), { ok: true, unidades: 500_000 });
  assert.deepEqual(leerMonto("3.", xrp), { ok: true, unidades: 3_000_000 });
  assert.deepEqual(leerMonto("0.1", xrp), { ok: true, unidades: 100_000 });
  assert.deepEqual(leerMonto("0.123456", xrp), { ok: true, unidades: 123_456 });
  assert.deepEqual(leerMonto("1000", xrp), { ok: true, unidades: 1_000_000_000 });
  // Los decimales que suelen fallar con números flotantes.
  assert.deepEqual(leerMonto("0.3", xrp), { ok: true, unidades: 300_000 });
  assert.deepEqual(leerMonto("1.1", xrp), { ok: true, unidades: 1_100_000 });
  assert.deepEqual(leerMonto("19.99", xrp), { ok: true, unidades: 19_990_000 });
});

test("un monto mal escrito no llega a la wallet", () => {
  const problema = (texto: string) => {
    const leido = leerMonto(texto, xrp);
    return leido.ok ? null : leido.problema;
  };
  assert.equal(problema(""), "vacio");
  assert.equal(problema("   "), "vacio");
  for (const texto of ["abc", "-5", "+5", "1e3", "1,000.5", "1.2.3", "5 XRP", "0x10", "0.1234567", ".", ",", "∞", "NaN"]) {
    assert.equal(problema(texto), "formato", texto);
  }
  assert.equal(problema("0"), "minimo");
  assert.equal(problema("0.09"), "minimo");
  assert.equal(problema("1000.000001"), "maximo");
  assert.equal(problema("999999999999"), "maximo");
  // Demasiados dígitos: ni siquiera se intenta convertir.
  assert.equal(problema("1".repeat(30)), "formato");
});

test("el aviso sale mientras se escribe, sin regañar a medio número", () => {
  // Defecto P11: con 5000 no salía nada hasta pulsar el botón, que paga.
  assert.equal(problemaAlEscribir("5000", xrp), "maximo");
  assert.equal(problemaAlEscribir("1000.000001", xrp), "maximo");
  assert.equal(problemaAlEscribir("0.05", xrp), "minimo");
  assert.equal(problemaAlEscribir("0.0", xrp), "minimo");
  for (const texto of ["abc", "5 XRP", "-", "1.2.", "1,000.5"]) assert.equal(problemaAlEscribir(texto, xrp), "formato", texto);
  // Lo que todavía puede acabar bien espera: "0" va camino de "0.5".
  for (const texto of ["", "  ", "0", "0.", "0,", "."]) assert.equal(problemaAlEscribir(texto, xrp), null, texto);
  for (const texto of ["0.1", "2,5", "3.", "1000"]) assert.equal(problemaAlEscribir(texto, xrp), null, texto);
});

test("el monto se escribe como lo lee la gente", () => {
  assert.equal(formatoDeMonto(5_000_000, xrp), "5 XRP");
  assert.equal(formatoDeMonto(2_500_000, xrp), "2,5 XRP");
  assert.equal(formatoDeMonto(100_000, xrp), "0,1 XRP");
  assert.equal(formatoDeMonto(1_000_000_000, xrp), "1\u00a0000 XRP");
  assert.equal(formatoDeMonto(1, xrp), "0,000001 XRP");
  assert.equal(aUnidades(0.1, xrp), 100_000);
  assert.equal(aUnidades(20, xrp), 20_000_000);
});

test("la nota de un apoyo no es una nota de voto", () => {
  assert.equal(MEMO_TYPE_APOYO, "voteRanking/apoyo/v0");
  assert.equal(MEMO_TYPE_GRACIAS, "voteRanking/apoyo/v1");
  for (const { Memo } of [memoDeApoyo(), memoDeApoyo("")]) {
    assert.notEqual(deHex(Memo.MemoType), MEMO_TYPE);
    assert.notEqual(Memo.MemoType, buildVoteMemo("most-powerful", "merlin").Memo.MemoType);
    assert.notEqual(Memo.MemoType, buildVoteMemo("most-powerful", "merlin", true).Memo.MemoType);
    assert.match(Memo.MemoType, /^[0-9A-F]+$/);
    assert.match(Memo.MemoData, /^[0-9A-F]+$/);
  }
});

test("la nota lleva el dibujo de gracias, el mismo que arma el servidor", () => {
  const { Memo } = memoDeApoyo();
  assert.equal(deHex(Memo.MemoType), MEMO_TYPE_GRACIAS);
  assert.equal(deHex(Memo.MemoData), GRACIAS);
  const delServidor = readFileSync(new URL("../../indexer/voteranking_indexer/gracias.txt", import.meta.url), "utf8");
  assert.equal(GRACIAS, delServidor.trimEnd(), "corre herramientas/arte/gracias.py");
  // Lo que la red mide: la envoltura (2), cada campo con su marca, su largo y sus bytes.
  const pesa = 2 + (1 + 1 + Memo.MemoType.length / 2) + (1 + 2 + Memo.MemoData.length / 2);
  assert.ok(pesa <= 1024 && pesa >= 1000, String(pesa));
  assert.equal(CABE_EN_LA_NOTA, 1024 - (pesa - GRACIAS.length));
  // Se lee entero en un celular, y solo dice gracias: nada de quien apoya.
  assert.ok(GRACIAS.split("\n").every((renglon) => renglon.length <= 38));
  assert.doesNotMatch(GRACIAS, /\d|donat/i);
});

test("si el dibujo no se puede poner, el apoyo sale con la nota vacía", () => {
  for (const malo of ["", "  \n ", "¡gracias!", "a\tb", "x".repeat(CABE_EN_LA_NOTA + 1)]) {
    const { Memo } = memoDeApoyo(malo);
    assert.equal(deHex(Memo.MemoType), MEMO_TYPE_APOYO);
    assert.deepEqual(JSON.parse(deHex(Memo.MemoData)), {});
  }
  assert.equal(deHex(memoDeApoyo("x".repeat(CABE_EN_LA_NOTA)).Memo.MemoType), MEMO_TYPE_GRACIAS);
});

test("la transacción es un pago en drops a la cuenta del proyecto, con una sola nota", () => {
  const tx = transaccionDeApoyo(PROYECTO, 5_000_000);
  assert.deepEqual(tx, {
    TransactionType: "Payment",
    Destination: PROYECTO,
    Amount: "5000000",
    Memos: [memoDeApoyo()],
  });
  // La cuenta que paga no va: la pone la wallet de quien firma.
  assert.ok(!("Account" in tx));
});

test("sin cuenta o con un monto raro no se arma ninguna transacción", () => {
  assert.throws(() => transaccionDeApoyo("", 1_000_000), /project account/);
  for (const monto of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 60]) {
    assert.throws(() => transaccionDeApoyo(PROYECTO, monto), /positive whole number/, String(monto));
  }
});

test("la fiesta de gracias crece con el monto y tiene tope", () => {
  const fuerza = (monto: number) => fuerzaDelApoyo(aUnidades(monto, xrp), xrp);
  assert.equal(fuerza(0.1), 1);
  assert.equal(fuerza(1), 1);
  assert.equal(fuerza(5), 2);
  assert.equal(fuerza(20), 2);
  assert.equal(fuerza(25), 3);
  assert.equal(fuerza(125), 4);
  assert.equal(fuerza(1000), 5);
  let antes = 0;
  for (const monto of [0.1, 1, 2, 5, 20, 50, 200, 1000]) {
    assert.ok(fuerza(monto) >= antes);
    antes = fuerza(monto);
  }
});
