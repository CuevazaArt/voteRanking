// El dibujo y la vibración de cada estado del voto (docs/FASES_DEL_VOTO.md, sección 5).
import { after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ponerPagina } from "./pruebas/pagina.ts";
import { ESTADOS, type Estado } from "./fases.ts";

const p = ponerPagina(async () => null);
const vibro: string[] = [];
Object.defineProperty(p.window.navigator, "vibrate", { value: (patron: number[]) => vibro.push(patron.join(" ")) });
let reduce = false;
let vista = "visible";
p.window.matchMedia = (() => ({ matches: reduce, addEventListener() {}, removeEventListener() {} })) as never;
Object.defineProperty(p.window.document, "visibilityState", { get: () => vista });
const mirar = (como: "visible" | "hidden") => { vista = como; p.window.document.dispatchEvent(new p.window.Event("visibilitychange")); };

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { default: EscenaDelVoto } = await import("../components/EscenaDelVoto.tsx");
const { ProveedorDeTextos } = await import("../components/Idioma.tsx");
const { EN } = await import("./i18n/en.ts");
const { sentir } = await import("./tactoDelVoto.ts");
const { act, createElement: h } = React;

const NOMBRES = Object.keys(ESTADOS) as Estado[];
const CSS = readFileSync(new URL("../app/estados.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const caja = p.window.document.getElementById("raiz")!;
const raiz = createRoot(caja);
const pintar = (estado: Estado | null, mas: object = {}) => act(async () => {
  raiz.render(h(ProveedorDeTextos, { idioma: "en", t: EN, children: estado && h(EscenaDelVoto, { estado, ...mas }) }));
});
after(() => act(async () => { raiz.unmount(); }));
afterEach(() => { vibro.length = 0; reduce = false; vista = "visible"; });

test("cada estado tiene su pose, y el dibujo no habla", async () => {
  for (const nombre of NOMBRES) {
    const { n, desde } = ESTADOS[nombre];
    assert.ok(CSS.includes(`.escena-voto[data-e="${n}"]`), `${nombre} no tiene pose`);
    assert.ok(desde >= 0 && desde <= 13 && desde !== n);
    await pintar(nombre);
    const svg = caja.querySelector(".escena-voto")!;
    assert.equal(svg.getAttribute("data-e"), String(n));
    assert.equal(svg.getAttribute("aria-hidden"), "true");
  }
  assert.deepEqual(NOMBRES.map((e) => ESTADOS[e].n).sort((a, b) => a - b), Array.from({ length: 13 }, (_, i) => i + 1));
});

test("al cambiar de estado es el mismo dibujo, para que la papeleta viaje", async () => {
  await pintar("te_toca");
  const antes = caja.querySelector(".escena-voto");
  await pintar("escribiendo");
  assert.equal(caja.querySelector(".escena-voto"), antes);
});

test("la hoja de estilos y el dibujo nombran las mismas piezas", async () => {
  await pintar("cargando");
  const pintadas = new Set([...caja.querySelectorAll(".escena-voto *")].flatMap((e) => [...e.classList]));
  const conRegla = new Set([...CSS.matchAll(/\.(ev-[\w-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...conRegla].filter((c) => !pintadas.has(c)), [], "reglas de piezas que no existen");
  assert.equal([...caja.querySelectorAll("text")].map((e) => e.textContent).join("|"), "This page|Xaman|The ledger");
  await pintar("cargando", { chica: true });
  assert.equal(caja.querySelectorAll("text").length, 0, "la pequeña va sin letreros");
});

test("solo se mueven transform y opacity, y cada movimiento existe", () => {
  const cuadros = [...CSS.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)/g)];
  assert.ok(cuadros.length > 15);
  for (const [, nombre, dentro] of cuadros) {
    for (const [, que] of dentro.matchAll(/([\w-]+):/g)) assert.match(que, /^(transform|opacity)$/, nombre);
  }
  const hay = new Set(cuadros.map((c) => c[1]));
  for (const [, usa] of CSS.matchAll(/animation: ([\w-]+)/g)) assert.ok(hay.has(usa), usa);
  for (const [, que] of CSS.matchAll(/transition: ([^;]+);/g)) {
    for (const parte of que.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^(transform|opacity) /);
  }
});

test("cada vibración es corta, y empieza y termina vibrando", () => {
  for (const nombre of NOMBRES) {
    const patron: readonly number[] = ESTADOS[nombre].vibra;
    if (!patron.length) continue;
    assert.equal(patron.length % 2, 1, nombre);
    assert.ok(patron.every((ms) => Number.isInteger(ms) && ms > 0 && ms <= 80), nombre);
    assert.ok(patron.reduce((a, b) => a + b) <= 200, nombre);
  }
});

test("vibra una sola vez al entrar a un estado, lo diga quien lo diga", () => {
  sentir("te_toca");
  sentir("te_toca");
  assert.deepEqual(vibro, ["20 60 20"]);
  sentir("abierto"); // no vibra, a propósito
  sentir("te_toca");
  assert.deepEqual(vibro, ["20 60 20", "20 60 20"]);
});

test("en la hoja, lo que ya vibra con la fiesta no se repite; en la barra sí se siente", () => {
  sentir("escribiendo", true);
  sentir("exito", true);
  assert.deepEqual(vibro, []);
  sentir("escribiendo", true);
  sentir("exito");
  assert.deepEqual(vibro, ["30 50 60"]);
});

test("con las animaciones en pausa no vibra", () => {
  reduce = true;
  sentir("falla");
  assert.deepEqual(vibro, []);
});

test("mientras la persona está en Xaman no vibra: al volver siente el último estado, una vez", () => {
  mirar("hidden");
  sentir("te_toca");
  sentir("cancelado");
  assert.deepEqual(vibro, []);
  mirar("visible");
  mirar("visible");
  assert.deepEqual(vibro, ["8 44 8"]);
  mirar("hidden");
  sentir("escribiendo", true); // la fiesta de la firma tampoco se sintió
  mirar("visible");
  assert.deepEqual(vibro, ["8 44 8", "20"]);
  mirar("hidden");
  sentir("te_toca");
  sentir("abierto");
  mirar("visible");
  assert.deepEqual(vibro, ["8 44 8", "20"], "lo que ya pasó no se siente después");
});
