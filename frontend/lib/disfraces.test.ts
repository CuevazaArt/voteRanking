import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ATRIBUTO_DE_DISFRAZ, CLAVE_DE_DISFRAZ, disfrazDe, disfrazDelDia, esDisfraz, GUION_DE_DISFRAZ, IDS_DE_DISFRAZ, TEMPORADAS,
} from "./disfraces.ts";
import { COLORES_DE_GUIRNALDA, GUIRNALDAS } from "./guirnaldas.ts";
import { DICCIONARIOS } from "./i18n/index.ts";
import { contraste, VERBENA } from "./verbena.ts";

// Los disfraces de temporada (docs/DISFRACES.md): el calendario, el guion que
// viste a la página antes de pintarla y las guirnaldas.

const css = readFileSync(new URL("../app/disfraces.css", import.meta.url), "utf8");
const base = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

/** Corre el guion como lo haría el navegador un día dado, con lo guardado que se le diga. */
function vestir(mes: number, dia: number, guardado: string | null | Error = null): string | null {
  let puesto: string | null = null;
  const documento = { documentElement: { setAttribute: (nombre: string, valor: string) => { assert.equal(nombre, ATRIBUTO_DE_DISFRAZ); puesto = valor; } } };
  const almacen = {
    getItem: (clave: string) => {
      assert.equal(clave, CLAVE_DE_DISFRAZ);
      if (guardado instanceof Error) throw guardado;
      return guardado;
    },
  };
  class Fecha { getMonth() { return mes - 1; } getDate() { return dia; } }
  new Function("document", "localStorage", "Date", GUION_DE_DISFRAZ)(documento, almacen, Fecha);
  return puesto;
}

/** Todos los días de un año bisiesto. */
const DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].flatMap((cuantos, m) => Array.from({ length: cuantos }, (_, d) => [m + 1, d + 1] as const));

test("cada disfraz tiene su temporada y fuera de ellas va la base", () => {
  assert.deepEqual([...new Set(TEMPORADAS.map((t) => t.id))].sort(), IDS_DE_DISFRAZ.filter((id) => id !== "base").sort());
  assert.equal(disfrazDelDia(12, 22), "winter-lights");
  assert.equal(disfrazDelDia(12, 1), "winter-lights");
  assert.equal(disfrazDelDia(1, 6), "winter-lights", "la temporada cruza el año nuevo");
  assert.equal(disfrazDelDia(1, 7), "base");
  assert.equal(disfrazDelDia(2, 29), "carnival");
  assert.equal(disfrazDelDia(4, 1), "hanami");
  assert.equal(disfrazDelDia(7, 4), "base");
  // Verbena, en las dos fiestas patrias que dijo Juan y nada más (22 dic 2026).
  assert.equal(disfrazDelDia(5, 5), "verbena");
  assert.equal(disfrazDelDia(9, 16), "verbena");
  assert.equal(disfrazDelDia(9, 15), "verbena", "la noche del 15 ya es fiesta");
  for (const [mes, dia] of [[5, 1], [5, 7], [9, 1], [9, 12], [9, 18], [9, 30], [11, 2]]) assert.equal(disfrazDelDia(mes, dia), "base", `${mes}/${dia}`);
  assert.equal(TEMPORADAS.filter((t) => t.id === "verbena").length, 2);
  assert.equal(disfrazDelDia(10, 14), "harvest-moon");
  assert.equal(disfrazDelDia(10, 15), "halloween");
  assert.equal(disfrazDelDia(11, 1), "base");
  assert.equal(disfrazDe(new Date(2026, 11, 22)), "winter-lights");
});

test("ningún día lleva dos disfraces y la base cubre buena parte del año", () => {
  const numero = ([m, d]: readonly [number, number]) => m * 100 + d;
  for (const [mes, dia] of DIAS) {
    const hoy = mes * 100 + dia;
    const tocan = TEMPORADAS.filter(({ desde, hasta }) => {
      const [a, b] = [numero(desde), numero(hasta)];
      return a <= b ? hoy >= a && hoy <= b : hoy >= a || hoy <= b;
    });
    assert.ok(tocan.length <= 1, `${mes}/${dia}: ${tocan.map((t) => t.id).join(" y ")}`);
  }
  const deBase = DIAS.filter(([m, d]) => disfrazDelDia(m, d) === "base").length;
  assert.ok(deBase >= 150, `la base va ${deBase} días`);
});

test("el guion que viste a la página dice lo mismo que el calendario, día por día", () => {
  for (const [mes, dia] of DIAS) assert.equal(vestir(mes, dia), disfrazDelDia(mes, dia), `${mes}/${dia}`);
  assert.ok(GUION_DE_DISFRAZ.includes(`"${CLAVE_DE_DISFRAZ}"`) && GUION_DE_DISFRAZ.includes(`"${ATRIBUTO_DE_DISFRAZ}"`));
  for (const id of IDS_DE_DISFRAZ) assert.ok(GUION_DE_DISFRAZ.includes(`"${id}"`), id);
});

test("lo que alguien se probó manda sobre la fecha, y lo que no es un disfraz no cuenta", () => {
  assert.equal(vestir(7, 4, "halloween"), "halloween");
  assert.equal(vestir(12, 22, "base"), "base", "también se puede probar la base en temporada");
  assert.equal(vestir(12, 22, "<script>"), "winter-lights");
  assert.equal(vestir(12, 22, ""), "winter-lights");
  // Un navegador que no deja guardar nada: la página se viste igual, con la fecha.
  assert.equal(vestir(9, 16, new Error("sin permiso")), "verbena");
  assert.ok(esDisfraz("verbena") && !esDisfraz("Verbena") && !esDisfraz(null) && !esDisfraz("toString"));
});

test("cada disfraz tiene nombre y fechas en los seis idiomas", () => {
  for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
    assert.deepEqual(Object.keys(t.disfraces.nombres).sort(), [...IDS_DE_DISFRAZ].sort(), codigo);
    assert.deepEqual(Object.keys(t.disfraces.fechas).sort(), [...IDS_DE_DISFRAZ].sort(), codigo);
    assert.equal(new Set(Object.values(t.disfraces.nombres)).size, IDS_DE_DISFRAZ.length, `${codigo}: dos disfraces se llaman igual`);
  }
});

test("la hoja de estilos conoce cada disfraz y la base define lo que ellos cambian", () => {
  for (const id of IDS_DE_DISFRAZ) assert.ok(css.includes(`[data-disfraz="${id}"]`), id);
  for (const variable of ["--cielo-brillo", "--cielo-alto", "--liston"]) {
    assert.match(base, new RegExp(`${variable}:`), `${variable} nace en la base`);
    assert.ok(base.includes(`var(${variable})`), `${variable} se usa en la base`);
  }
  // Un disfraz cambia adornos, nunca el color de un texto ni el de un fondo de lectura.
  for (const prohibida of ["--text", "--muted", "--bg", "--link", "--gold", "--tinta"]) {
    assert.doesNotMatch(css, new RegExp(`${prohibida}\\s*:`), `un disfraz no cambia ${prohibida}`);
  }
});

test("cada guirnalda está completa y se ve sobre la noche", () => {
  const conocidos: string[] = [...COLORES_DE_GUIRNALDA, VERBENA.tenue, VERBENA.cempasuchilSombra];
  assert.deepEqual(Object.keys(GUIRNALDAS).sort(), [...IDS_DE_DISFRAZ].sort());
  for (const [id, guirnalda] of Object.entries(GUIRNALDAS)) {
    assert.ok(guirnalda.colgantes.length >= 2, `${id}: al menos dos colgantes para alternar`);
    for (const colgante of guirnalda.colgantes) {
      assert.ok(colgante.length >= 1);
      for (const capa of colgante) {
        assert.match(capa.d, /^M[-\d.\sA-Za-z]+$/, `${id}: camino raro`);
        assert.doesNotMatch(capa.d, /NaN|undefined/);
        assert.ok(conocidos.includes(capa.color), `${id}: ${capa.color} no es de la paleta`);
        // Todo lo que cabe en la caja de 56 × 60: ningún número se sale por mucho.
        for (const n of capa.d.match(/-?\d+(\.\d+)?/g) ?? []) assert.ok(Math.abs(Number(n)) <= 60, `${id}: ${n} se sale de la caja`);
      }
    }
  }
  for (const color of COLORES_DE_GUIRNALDA) assert.ok(contraste(color, VERBENA.noche) >= 4.5, `${color} sobre la noche`);
});

test("la base no cuelga papel picado: ese es el disfraz de Verbena", () => {
  const dibujo = (id: keyof typeof GUIRNALDAS) => JSON.stringify(GUIRNALDAS[id].colgantes);
  assert.notEqual(dibujo("base"), dibujo("verbena"));
  // Las ondas de la orilla del papel picado no están en la base.
  assert.ok(dibujo("verbena").includes("a7 7 0 0 1-14 0"));
  assert.ok(!dibujo("base").includes("a7 7 0 0 1-14 0"));
  // El marco de papel picado de los dibujos solo se ve con Verbena puesta.
  assert.match(css, /html:not\(\[data-disfraz="verbena"\]\) \.pimg\s*\{[^}]*clip-path: circle/);
});
