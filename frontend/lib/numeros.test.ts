import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { formatoDeMonto, formaParaCadena, leerMonto } from "./apoyo.ts";
import { DE } from "./i18n/de.ts";
import { ES } from "./i18n/es.ts";
import { PT } from "./i18n/pt.ts";
import { escribirMonto, escribirNumero } from "./numeros.ts";
import { formatXrp } from "./vote.ts";

test("en español los números van como en la XRPL: punto en los decimales y coma en los miles", () => {
  const casos: [number, string][] = [
    [0, "0"], [7, "7"], [999, "999"], [1000, "1,000"], [12345.5, "12,345.5"], [1234567, "1,234,567"], [-1500, "-1,500"],
  ];
  for (const localidad of ["es-MX", "es", "es-ES"]) {
    for (const [n, dice] of casos) assert.equal(escribirNumero(n, localidad), dice);
  }
  assert.equal(escribirNumero(0.125, "es", { style: "percent", maximumFractionDigits: 1 }), "12.5%");
  assert.equal(ES.comun.numero(12345), "12,345");
});

test("los demás números de los otros idiomas siguen como estaban", () => {
  assert.equal(escribirNumero(12345.5, "en-US"), "12,345.5");
  assert.equal(escribirNumero(12345.5, "pt-BR"), "12.345,5");
  assert.equal(escribirNumero(12345.5, "de-DE"), "12.345,5");
  assert.equal(escribirNumero(12345, "ja-JP"), "12,345");
  assert.equal(escribirNumero(12345, "ko-KR"), "12,345");
  assert.equal(PT.comun.numero(12345), "12.345");
  assert.equal(DE.comun.numero(12345), "12.345");
});

test("un monto en XRP se lee igual en los seis idiomas, y se puede escribir con coma o con punto", () => {
  const forma = formaParaCadena("xrpl-testnet")!;
  assert.equal(escribirMonto(12345.5, 6), "12,345.5");
  assert.equal(formatXrp(1), "0.000001 XRP");
  assert.equal(formatXrp(1500), "0.0015 XRP");
  assert.equal(formatXrp(1_234_500_000), "1,234.5 XRP");
  assert.equal(formatoDeMonto(2_500_000, forma), "2.5 XRP");
  for (const escrito of ["2.5", "2,5"]) assert.deepEqual(leerMonto(escrito, forma), { ok: true, unidades: 2_500_000 });
});

test("ningún texto escribe un número o un monto de otra manera, y nadie le da formato por su cuenta", () => {
  const de = (carpeta: string): string[] => readdirSync(new URL(carpeta, import.meta.url), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.")).map((f) => `${carpeta}/${f}`);
  const leer = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "");
  const textos = [...de("./i18n"), ...de("./legales")];
  // Un monto en XRP con coma decimal, o con punto, o espacio, en los miles.
  for (const f of textos) {
    assert.deepEqual(leer(f).match(/(?<![\d.,])(?:0,\d+|\d+,\d{1,2}|\d{1,3}(?:\.|\s|\\u00a0)\d{3})(?=\s(?:Test-)?XRP)/g) ?? [], [], f);
  }
  for (const f of textos.filter((f) => f.endsWith("/es.ts"))) {
    assert.deepEqual(leer(f).match(/(?<=[ "(:])(?:0,\d+|\d+,\d{1,2}|\d{1,3}\.\d{3}|\d{1,3}\\u00a0\d{3})(?=[ .,;)}"])|toLocaleString/g) ?? [], [], f);
  }
  for (const f of [...de("."), ...de("../components"), ...de("../app")]) {
    if (/numeros\.ts$|i18n\/|legales\//.test(f)) continue;
    assert.doesNotMatch(leer(f), /\.toLocaleString\(|Intl\.NumberFormat/, `${f}: usa escribirNumero`);
  }
});
