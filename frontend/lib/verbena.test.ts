import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PALETTE, colorFor } from "./palette.ts";
import { contraste, GRAFICA, luminancia, PAPELES, VERBENA } from "./verbena.ts";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const raiz = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root")));
const variable = (nombre: string) => raiz.match(new RegExp(`--${nombre}:\\s*(#[0-9a-f]{6})\\b`, "i"))?.[1].toLowerCase();

test("los colores de la identidad son los mismos en el código y en la hoja de estilos", () => {
  const pares: [string, string][] = [
    ["bg", VERBENA.noche], ["bg-2", VERBENA.noche2], ["bg-3", VERBENA.noche3], ["line", VERBENA.linea],
    ["text", VERBENA.papel], ["muted", VERBENA.tenue], ["tinta", VERBENA.noche],
    ["cempasuchil", VERBENA.cempasuchil], ["cempasuchil-sombra", VERBENA.cempasuchilSombra],
    ["rosa", VERBENA.rosa], ["turquesa", VERBENA.turquesa], ["jacaranda", VERBENA.jacaranda], ["lima", VERBENA.lima],
  ];
  for (const [nombre, color] of pares) assert.equal(variable(nombre), color, `--${nombre}`);
});

test("el contraste se calcula como en WCAG", () => {
  assert.equal(luminancia("#000000"), 0);
  assert.ok(Math.abs(luminancia("#ffffff") - 1) < 1e-9);
  assert.ok(Math.abs(contraste("#000000", "#ffffff") - 21) < 1e-9);
  assert.equal(contraste(VERBENA.rosa, VERBENA.noche), contraste(VERBENA.noche, VERBENA.rosa));
});

test("el texto se lee sobre la noche: contraste AA o mejor", () => {
  const fondos = [VERBENA.noche, VERBENA.noche2, VERBENA.noche3];
  for (const fondo of fondos) {
    // Texto principal y secundario: 4.5 como mínimo.
    assert.ok(contraste(VERBENA.papel, fondo) >= 7, `papel sobre ${fondo}`);
    assert.ok(contraste(VERBENA.tenue, fondo) >= 4.5, `texto tenue sobre ${fondo}`);
    // Los colores de la fiesta también se usan en texto, enlaces y lugares.
    for (const color of [VERBENA.cempasuchil, VERBENA.rosa, VERBENA.turquesa, VERBENA.jacaranda, VERBENA.lima]) {
      assert.ok(contraste(color, fondo) >= 4.5, `${color} sobre ${fondo}`);
    }
  }
});

test("el botón principal se lee: tinta de noche sobre cempasúchil", () => {
  assert.ok(contraste(VERBENA.noche, VERBENA.cempasuchil) >= 7);
  // La sombra dura del botón se distingue del botón y del fondo.
  assert.ok(contraste(VERBENA.cempasuchilSombra, VERBENA.cempasuchil) >= 2);
  assert.ok(contraste(VERBENA.cempasuchilSombra, VERBENA.noche) >= 3);
});

test("los bordes de los controles se distinguen del fondo de las tarjetas", () => {
  assert.ok(contraste(VERBENA.linea, VERBENA.noche) >= 1.4);
  assert.ok(contraste(GRAFICA.texto, VERBENA.noche) >= 7);
  assert.ok(contraste(GRAFICA.textoTenue, VERBENA.noche) >= 4.5);
});

test("el papel picado usa los colores de la identidad", () => {
  const fiesta: string[] = Object.values(VERBENA);
  assert.ok(PAPELES.length >= 5);
  assert.equal(new Set(PAPELES).size, PAPELES.length);
  for (const papel of PAPELES) {
    assert.ok(fiesta.includes(papel), papel);
    assert.ok(contraste(papel, VERBENA.noche) >= 4.5, `${papel} se ve en la noche`);
  }
});

test("los colores de las gráficas se distinguen del fondo y entre sí", () => {
  assert.equal(new Set(PALETTE).size, PALETTE.length);
  for (const color of PALETTE) {
    assert.match(color, /^#[0-9a-f]{6}$/);
    for (const fondo of [VERBENA.noche, VERBENA.noche2, VERBENA.noche3]) {
      assert.ok(contraste(color, fondo) >= 4.5, `${color} sobre ${fondo}`);
    }
  }
  // El mismo postulado, el mismo color, siempre.
  assert.equal(colorFor("ajolote"), colorFor("ajolote"));
  assert.ok(PALETTE.includes(colorFor("ajolote")));
});
