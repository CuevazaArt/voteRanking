import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deCerca, deLejos, faltanParaLaCima, hallar, lugarAbierto, lugarBajo, marcaDe, mismoOrden, mover, nuevas, ordenar, PASO, recorrido,
} from "./cinta.ts";
import { leerCintas } from "./cintaGuardada.ts";

const ABC = ["a", "b", "c", "d"];

test("sin cinta guardada, el orden es el de la comunidad", () => {
  assert.deepEqual(ordenar(null, ABC), ABC);
  assert.deepEqual(ordenar([], ABC), ABC);
  assert.deepEqual(nuevas(null, ABC), []);
});

test("lo guardado manda; quien salió no aparece y quien llegó va al final", () => {
  assert.deepEqual(ordenar(["d", "x", "a"], ABC), ["d", "a", "b", "c"]);
  assert.deepEqual(nuevas(["d", "x", "a"], ABC), ["b", "c"]);
  assert.deepEqual(ordenar(["d", "d", "a"], ABC), ["d", "a", "b", "c"], "sin repetir");
});

test("mover lleva la pieza a los dos lados y nunca pierde ni repite", () => {
  assert.deepEqual(mover(ABC, "c", 0), ["c", "a", "b", "d"]);
  assert.deepEqual(mover(ABC, "a", 2), ["b", "c", "a", "d"]);
  assert.deepEqual(mover(ABC, "b", 1), ABC);
  assert.deepEqual(mover(ABC, "a", 99), ["b", "c", "d", "a"]);
  assert.deepEqual(mover(ABC, "d", -5), ["d", "a", "b", "c"]);
  assert.deepEqual(mover(ABC, "zzz", 0), ABC);
  for (const p of ABC) for (let i = 0; i < 4; i++) {
    const r = mover(ABC, p, i);
    assert.equal(r.indexOf(p), i);
    assert.deepEqual([...r].sort(), ABC);
  }
  assert.deepEqual(ABC, ["a", "b", "c", "d"], "no toca el original");
});

test("las vecinas se abren igual que como quedarán al soltar", () => {
  for (let desde = 0; desde < 4; desde++) for (let hacia = 0; hacia < 4; hacia++) {
    const final = mover(ABC, ABC[desde], hacia);
    ABC.forEach((p, i) => assert.equal(lugarAbierto(i, desde, hacia), final.indexOf(p), `${desde}->${hacia} ${p}`));
  }
});

test("el lugar bajo la pieza cambia a medio camino y no se sale de la cinta", () => {
  assert.equal(lugarBajo(0, 4), 0);
  assert.equal(lugarBajo(PASO * 0.49, 4), 0);
  assert.equal(lugarBajo(PASO * 0.51, 4), 1);
  assert.equal(lugarBajo(-500, 4), 0);
  assert.equal(lugarBajo(9999, 4), 3);
  assert.equal(lugarBajo(50, 0), 0);
});

test("el buscador de la cinta perdona acentos, letras a medias y errores de dedo", () => {
  const piezas = [{ slug: "tea", nombre: "Té" }, { slug: "coffee", nombre: "Café" }, { slug: "hot-chocolate", nombre: "Chocolate caliente" }];
  assert.equal(hallar(piezas, "cafe", "es"), "coffee");
  assert.equal(hallar(piezas, "choco", "es"), "hot-chocolate");
  assert.equal(hallar(piezas, "chocolte", "es"), "hot-chocolate");
  assert.equal(hallar(piezas, "coffee", "es"), "coffee", "también por su nombre en inglés, que va en el slug");
  assert.equal(hallar(piezas, "zzzzzz", "es"), null);
  assert.equal(hallar(piezas, "  ", "es"), null);
});

test("de cerca caben la pieza y sus dos vecinas; de lejos, la cinta entera", () => {
  for (const ancho of [300, 420, 900]) {
    const cerca = deCerca(4, ancho);
    const centro = cerca.x + 4.5 * PASO * cerca.escala;
    assert.ok(Math.abs(centro - ancho / 2) < 0.01);
    assert.ok(3 * PASO * cerca.escala <= ancho + 0.01);
    for (const total of [2, 10, 18]) {
      const lejos = deLejos(total, ancho);
      assert.ok(lejos.x >= -0.01 && lejos.x + total * PASO * lejos.escala <= ancho + 0.01, `${total} en ${ancho}`);
      assert.ok(lejos.escala < cerca.escala, "siempre se nota que se alejó");
    }
  }
});

test("la cámara visita hasta tres favoritos, del mejor al último, y se aleja", () => {
  assert.deepEqual(recorrido([7, 2, 2, 5, 0], 10, 400).map((e) => e.en), [0, 2, 5, null]);
  assert.deepEqual(recorrido([3], 10, 400).map((e) => e.en), [3, null]);
  assert.deepEqual(recorrido([-1, 40], 10, 400).map((e) => e.en), [null]);
});

test("cuántos votos faltan para la cima", () => {
  const filas = [{ candidate: "a", votes: 5 }, { candidate: "b", votes: 4 }, { candidate: "c", votes: 5 }];
  assert.equal(faltanParaLaCima(filas, "b"), 1);
  assert.equal(faltanParaLaCima(filas, "c"), 0);
  assert.equal(faltanParaLaCima(filas, "x"), null);
});

test("dos órdenes son el mismo solo si coinciden pieza por pieza", () => {
  assert.ok(mismoOrden(ABC, [...ABC]));
  assert.ok(!mismoOrden(ABC, ["a", "b", "d", "c"]));
  assert.ok(!mismoOrden(ABC, ["a", "b", "c"]));
});

test("lo guardado en el navegador se lee con cuidado", () => {
  assert.deepEqual(leerCintas(null), {});
  assert.deepEqual(leerCintas("no es json"), {});
  assert.deepEqual(leerCintas("[1]"), {});
  assert.deepEqual(leerCintas('{"a/b":["x","y"],"c/d":[1],"e/f":[],"g/h":"x"}'), { "a/b": ["x", "y"] });
});

test("la marca de tu lugar no se corta en las orillas y su flecha sigue señalando a la pieza", () => {
  for (const [total, ancho] of [[10, 340], [3, 340], [40, 900]]) {
    const lejos = deLejos(total, ancho);
    for (const i of [0, Math.floor(total / 2), total - 1]) {
      const { x, punta } = marcaDe(i, total, lejos, 30);
      assert.ok(x >= 29.9 && x <= ancho - 29.9, `${i} de ${total} en ${ancho}: ${x}`);
      assert.ok(Math.abs(punta) <= 18);
    }
  }
  const lejos = deLejos(10, 340);
  assert.equal(marcaDe(5, 10, lejos, 30).punta, 0, "en medio, centrada");
  assert.ok(marcaDe(0, 10, lejos, 30).punta < 0);
});
