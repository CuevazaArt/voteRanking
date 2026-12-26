import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { esArteDelVoto, renglonesDelArte } from "./arteDelVoto.ts";
import { evento } from "./medicion.ts";
import {
  BLOQUES_DEL_QR, conForma, destinoDelQr, formaDelQr, LADO_DEL_QR, llegadaPorQr, MARCA_DE_FORMA, qrDelVoto,
  RENGLONES_DEL_QR, sinMarcaDelQr,
} from "./qrDelVoto.ts";

// Las piezas y los QR de verdad, los mismos que usa el servidor (indexer/voteranking_indexer/arte_del_voto_qr.json).
const PRUEBA: {
  letters: { url: string; rows: string[]; pieces: Record<string, string> };
  bits: { url: string; side: number; data: string; pieces: Record<string, string> };
} = JSON.parse(readFileSync(new URL("../../indexer/voteranking_indexer/arte_del_voto_qr.json", import.meta.url), "utf8"));
const SELLO = "voteRanking.app  season 1  2026-12-26";
/** Como lo arma el servidor: la pieza, un renglón vacío, los banderines si caben y el sello. */
const enLetras = (pieza: string) => `${pieza}\n\n${SELLO}`;
const dondeEsta = (texto: string) => {
  const renglones = texto.split("\n");
  const line = renglones.findIndex((r) => [...r].some((ch) => BLOQUES_DEL_QR.includes(ch)));
  const col = Math.min(...renglones.slice(line, line + RENGLONES_DEL_QR).map((r) => [...r].findIndex((ch) => BLOQUES_DEL_QR.includes(ch))));
  return { form: "letters", line, col, side: 21 };
};
const pinta = (m: boolean[][]) => m.map((r) => r.map((c) => (c ? "#" : ".")).join("")).join("\n");

test("el QR en bits se arma con sus 56 bytes, renglón por renglón", () => {
  const qr = qrDelVoto({ form: "bits", side: 21, data: PRUEBA.bits.data }, "da igual");
  assert.ok(qr && qr.forma === "bits");
  assert.equal(qr.cuadritos.length, LADO_DEL_QR);
  assert.ok(qr.cuadritos.every((r) => r.length === LADO_DEL_QR));
  // La primera esquina de todo QR: un marco oscuro de 7 con su centro de 3.
  assert.equal(pinta(qr.cuadritos.slice(0, 7).map((r) => r.slice(0, 7))),
    ["#######", "#.....#", "#.###.#", "#.###.#", "#.###.#", "#.....#", "#######"].join("\n"));
  // El primer bit de cada byte es el cuadrito de más a la izquierda.
  assert.equal(PRUEBA.bits.data.slice(0, 2), "FE");
});

test("el QR en letras de cada pieza se encuentra y da los mismos cuadritos que sus renglones", () => {
  const claves = Object.keys(PRUEBA.letters.pieces);
  assert.ok(claves.length > 300);
  let primero = "";
  for (const clave of claves) {
    const texto = enLetras(PRUEBA.letters.pieces[clave]);
    assert.ok(esArteDelVoto(texto, true), clave);
    assert.equal(esArteDelVoto(texto), false, clave); // sin avisar que trae bloques, no se pinta
    const qr = qrDelVoto(dondeEsta(texto), texto);
    assert.ok(qr && qr.forma === "letters", clave);
    primero ||= pinta(qr.cuadritos);
    assert.equal(pinta(qr.cuadritos), primero, clave);
    // Arriba y abajo del QR hay un renglón vacío, y a su izquierda, dos letras de aire.
    const renglones = renglonesDelArte(texto);
    assert.equal(renglones[qr.renglon - 1].texto, "", clave);
    assert.equal(renglones[qr.renglon + RENGLONES_DEL_QR].texto, "", clave);
    assert.ok(qr.columna >= 2 && renglones.slice(qr.renglon, qr.renglon + RENGLONES_DEL_QR).every((r) => r.texto.slice(qr.columna - 2, qr.columna) === "  "), clave);
    assert.equal(renglones.at(-1)!.tipo, "sello", clave);
  }
  // Cada letra son dos cuadritos: la mitad de arriba y la de abajo.
  const filas = primero.split("\n");
  PRUEBA.letters.rows.forEach((r, j) => [...r.padEnd(LADO_DEL_QR)].forEach((ch, x) => {
    assert.equal(filas[2 * j][x] === "#", ch === "\u2580" || ch === "\u2588");
    if (2 * j + 1 < LADO_DEL_QR) assert.equal(filas[2 * j + 1][x] === "#", ch === "\u2584" || ch === "\u2588");
  }));
});

test("las piezas de la forma en bits son texto llano, como el arte de siempre", () => {
  for (const [clave, pieza] of Object.entries(PRUEBA.bits.pieces)) {
    assert.ok(esArteDelVoto(`${pieza}\n${SELLO}`), clave);
  }
});

test("lo que no es un QR no se pinta", () => {
  const texto = enLetras(PRUEBA.letters.pieces["most-amazing-animal/octopus"]);
  const bien = dondeEsta(texto);
  for (const malo of [
    undefined, null, "qr", {}, { form: "bits", side: 21 }, { form: "bits", side: 21, data: "FE" }, { form: "bits", side: 25, data: PRUEBA.bits.data },
    { form: "bits", side: 21, data: "0".repeat(112) }, { form: "bits", side: 21, data: `${PRUEBA.bits.data.slice(0, 110)}ZZ` },
    { form: "otra", side: 21, data: PRUEBA.bits.data }, { ...bien, side: 20 }, { ...bien, line: -1 }, { ...bien, line: 999 }, { ...bien, line: 1.5 },
    { ...bien, col: 0 }, { ...bien, col: bien.col - 3 }, { ...bien, line: bien.line + 1 }, { ...bien, col: "17" },
  ]) {
    assert.equal(qrDelVoto(malo, texto), null, JSON.stringify(malo));
  }
});

test("cada forma tiene su dirección corta, y de ahí se va a la portada con su marca", () => {
  assert.equal(PRUEBA.letters.url, "HTTPS://VOTERANKING.APP/A");
  assert.equal(PRUEBA.bits.url, "HTTPS://VOTERANKING.APP/B");
  assert.deepEqual(MARCA_DE_FORMA, { letters: "a", bits: "b" });
  assert.equal(destinoDelQr("/A", "en"), "/en?qr=a");
  assert.equal(destinoDelQr("/B", "ja"), "/ja?qr=b");
  assert.equal(destinoDelQr("/a", "es"), "/es?qr=a");
  assert.equal(destinoDelQr("/B/", "en"), "/en?qr=b");
  for (const otra of ["/", "/en", "/AB", "/C", "/A/x", "/en/A", "/api/A", "A", ""]) assert.equal(destinoDelQr(otra, "en"), null, otra);
});

test("la llegada por un QR se cuenta como una vista de su dirección corta", () => {
  assert.equal(llegadaPorQr("?qr=a"), "/A");
  assert.equal(llegadaPorQr("?x=1&qr=b"), "/B");
  for (const nada of ["", "?", "?qr=", "?qr=c", "?qr=A", "?qr=ab", "?q=a"]) assert.equal(llegadaPorQr(nada), null, nada);
  assert.equal(sinMarcaDelQr("?qr=a"), "");
  assert.equal(sinMarcaDelQr("?qr=b&x=1"), "?x=1");
  assert.equal(sinMarcaDelQr(""), "");
  // Es un evento de los de siempre: una vista de página, con esa ruta.
  assert.deepEqual(evento("page_view", "/A"), { name: "page_view", path: "/A", detail: "" });
});

test("los pasos del voto se miden con la forma del QR en su detalle", () => {
  assert.equal(formaDelQr("letters"), "letters");
  assert.equal(formaDelQr("bits"), "bits");
  for (const otra of [undefined, null, "", "LETTERS", "qr", 1]) assert.equal(formaDelQr(otra), null);
  assert.equal(conForma("free", "bits"), "free-bits");
  assert.equal(conForma("cancelled", "letters"), "cancelled-letters");
  assert.equal(conForma("paid", null), "paid");
  // Todos caben en lo que el lector acepta como detalle.
  for (const d of ["free", "move", "paid", "cancelled", "rejected", "late", "error"]) {
    for (const f of ["letters", "bits"] as const) {
      assert.deepEqual(evento("vote_failed", "/en", conForma(d, f)), { name: "vote_failed", path: "/en", detail: `${d}-${f}` });
    }
  }
  assert.deepEqual(evento("vote_open", "/en", "qr-letters"), { name: "vote_open", path: "/en", detail: "qr-letters" });
});
