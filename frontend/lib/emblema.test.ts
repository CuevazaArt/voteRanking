import { test } from "node:test";
import assert from "node:assert/strict";
import { CENTROS, emblema, FORMAS, HOJA, recortes } from "./emblema.ts";

const SLUGS = [
  "hidrogeno", "oro", "orion", "via-lactea", "jaguar", "jacaranda", "mole", "mango", "azul", "espiral",
  "pi", "dragon", "silencio", "primavera", "viernes", "domingo", "a", "", "ñandú", "un-slug-muy-largo-con-muchas-palabras",
];
/** Todos los números de un camino SVG, sin las banderas de los arcos. */
const numeros = (camino: string) => (camino.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

test("el mismo postulado lleva siempre el mismo emblema", () => {
  for (const slug of SLUGS) {
    assert.deepEqual(emblema(slug), emblema(slug));
    assert.equal(recortes(emblema(slug)), recortes(emblema(slug)));
  }
});

test("cada emblema es una roseta bien formada", () => {
  for (const slug of SLUGS) {
    const e = emblema(slug);
    assert.ok(Number.isInteger(e.petalos) && e.petalos >= 6 && e.petalos <= 10, `pétalos de ${slug}`);
    assert.ok(FORMAS.includes(e.forma));
    assert.ok(CENTROS.includes(e.centro));
    assert.ok(e.anillo === e.petalos || e.anillo === e.petalos * 2);
    assert.ok(e.giro >= 0 && e.giro < 360 / e.petalos);
  }
});

test("los recortes caben dentro de la hoja", () => {
  for (const slug of SLUGS) {
    const camino = recortes(emblema(slug));
    assert.match(camino, /^M/);
    assert.doesNotMatch(camino, /NaN|undefined|Infinity/);
    for (const valor of numeros(camino)) assert.ok(valor >= 0 && valor <= 240, `${valor} en ${slug}`);
    // Cada recorte es una figura cerrada: tantas "M" como "Z".
    assert.equal((camino.match(/M/g) ?? []).length, (camino.match(/Z/g) ?? []).length);
  }
});

test("la hoja es la misma de las imágenes propias y cabe en su caja", () => {
  assert.match(HOJA, /^M10 18/);
  assert.match(HOJA, /Z$/);
  for (const valor of numeros(HOJA)) assert.ok(valor >= 0 && valor <= 240);
  // Cinco ondas abajo, como el papel picado.
  assert.equal((HOJA.match(/A22 22/g) ?? []).length, 5);
});

test("hay variedad: postulados distintos no se ven todos iguales", () => {
  const distintos = new Set(SLUGS.map((slug) => recortes(emblema(slug))));
  assert.ok(distintos.size >= 10, `solo ${distintos.size} emblemas distintos`);
  assert.ok(new Set(SLUGS.map((slug) => emblema(slug).forma)).size === FORMAS.length);
  assert.ok(new Set(SLUGS.map((slug) => emblema(slug).centro)).size === CENTROS.length);
});
