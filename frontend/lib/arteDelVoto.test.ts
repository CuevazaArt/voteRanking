import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { ANCHO_DEL_ARTE, esArteDelVoto, renglonesDelArte } from "./arteDelVoto.ts";

// Las piezas de verdad, las mismas que manda el servidor (indexer/voteranking_indexer/arte_del_voto.json).
const PIEZAS: Record<string, string> = JSON.parse(
  readFileSync(new URL("../../indexer/voteranking_indexer/arte_del_voto.json", import.meta.url), "utf8"),
).pieces;
const SELLO = "voteRanking.app  season 1  2026-12-25";
const completa = (pieza: string) => `${pieza}\n${"\\/".repeat(19)}\n${SELLO}`;

test("todas las piezas del catálogo se dejan pintar, con su sello y sus banderines", () => {
  const claves = Object.keys(PIEZAS);
  assert.ok(claves.length > 300);
  for (const clave of claves) {
    const texto = completa(PIEZAS[clave]);
    assert.ok(esArteDelVoto(texto), clave);
    const renglones = renglonesDelArte(texto);
    assert.equal(renglones.map((r) => r.texto).join("\n"), texto, clave);
    assert.equal(renglones[0].tipo, "frase", clave);
    assert.match(renglones[0].texto, /I voted for /, clave);
    assert.equal(renglones.at(-1)!.tipo, "sello", clave);
    assert.equal(renglones.at(-2)!.tipo, "banderines", clave);
    assert.ok(renglones.some((r) => r.tipo === "dibujo"), clave);
    assert.ok(renglones.every((r) => r.texto.length <= ANCHO_DEL_ARTE), clave);
  }
});

test("el nombre en letras grandes dentro de su marco es dibujo, no frase", () => {
  const renglones = renglonesDelArte(PIEZAS["best-programming-language/go"]);
  const marco = renglones.filter((r) => /^[|+]/.test(r.texto));
  assert.ok(marco.length >= 10);
  assert.ok(marco.every((r) => r.tipo === "dibujo"));
  // El lema, debajo del marco, sí se lee como frase.
  assert.equal(renglones.at(-1)!.tipo, "frase");
});

test("lo que no es puro texto de una pieza no se pinta", () => {
  for (const malo of [undefined, null, 7, "", "día", "<b>x</b>\u0000", "a\tb", "x".repeat(60), "x\n".repeat(600), "braille \u2801"]) {
    assert.equal(esArteDelVoto(malo), false, String(malo).slice(0, 20));
  }
  assert.ok(esArteDelVoto("I voted for X\n\\/\\/\\/"));
  // Las marcas de una página no son más que letras: se pintan como texto, nunca como marcado.
  assert.ok(esArteDelVoto("<script>alert(1)</script>"));
});
