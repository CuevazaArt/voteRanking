import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { formatoDeMonto, formaParaCadena } from "./apoyo.ts";
import { ES } from "./i18n/es.ts";
import { escribirNumero } from "./numeros.ts";
import { formatXrp } from "./vote.ts";

const E = "\u00a0";

test("en español los miles van con espacio y los decimales con coma", () => {
  const casos: [number, string][] = [
    [0, "0"], [7, "7"], [999, "999"], [1000, `1${E}000`], [12345.5, `12${E}345,5`], [1234567, `1${E}234${E}567`], [-1500, `-1${E}500`],
  ];
  for (const localidad of ["es-MX", "es", "es-ES"]) {
    for (const [n, dice] of casos) assert.equal(escribirNumero(n, localidad), dice);
  }
  assert.equal(escribirNumero(0.125, "es-MX", { style: "percent", maximumFractionDigits: 1 }), `12,5${E}%`);
});

test("los demás idiomas siguen como estaban", () => {
  assert.equal(escribirNumero(12345.5, "en-US"), "12,345.5");
  assert.equal(escribirNumero(12345.5, "pt-BR"), "12.345,5");
  assert.equal(escribirNumero(12345.5, "de-DE"), "12.345,5");
  assert.equal(escribirNumero(12345, "ja-JP"), "12,345");
  assert.equal(escribirNumero(12345, "ko-KR"), "12,345");
});

test("los textos y los montos del sitio usan ese formato", () => {
  assert.equal(ES.comun.numero(12345), `12${E}345`);
  assert.equal(formatXrp(1500, ES.localidad), "0,0015 XRP");
  assert.equal(formatXrp(1_234_500_000, ES.localidad), `1${E}234,5 XRP`);
  assert.equal(formatoDeMonto(2_500_000, formaParaCadena("xrpl-testnet")!, ES.localidad), "2,5 XRP");
});

test("ningún texto en español escribe un número a la inglesa, y nadie le da formato por su cuenta", () => {
  const de = (carpeta: string): string[] => readdirSync(new URL(carpeta, import.meta.url), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.")).map((f) => `${carpeta}/${f}`);
  const leer = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "");
  for (const f of [...de("./i18n"), ...de("./legales")].filter((f) => f.endsWith("/es.ts"))) {
    assert.deepEqual(leer(f).match(/(?<![\w.])\d+\.\d+(?![\w.-])|\d,\d{3}\b(?!\d)(?= )|toLocaleString/g) ?? [], [], f);
  }
  for (const f of [...de("."), ...de("../components"), ...de("../app")]) {
    if (/numeros\.ts$|i18n\/|legales\//.test(f)) continue;
    assert.doesNotMatch(leer(f), /\.toLocaleString\(|Intl\.NumberFormat/, `${f}: usa escribirNumero`);
  }
});
