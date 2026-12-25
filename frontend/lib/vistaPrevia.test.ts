// Pruebas de la vista previa del enlace de un tema (docs/COMPARTIR.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import { IMAGENES } from "./imagenes.ts";
import {
  anchoVisual, DIBUJOS_DE_PORTADA, escalones, escriturasDe, MAXIMO_DE_TITULO, podioDeImagen, recortar, sitioALaVista, tamanoDeNombre, tamanoDeTitulo, type FilaDePodio,
} from "./vistaPrevia.ts";

const nombre = (f: FilaDePodio) => f.name ?? f.candidate;
const fila = (candidate: string, position: number, votes: number): FilaDePodio => ({ candidate, name: candidate.toUpperCase(), position, votes });

test("con imagen propia registrada en los tres primeros, la tarjeta lleva el podio", () => {
  const podio = podioDeImagen([fila("saturn", 2, 5), fila("earth", 1, 9), fila("mars", 3, 2), fila("venus", 4, 1)], nombre);
  assert.deepEqual(podio, [
    { candidato: "earth", nombre: "EARTH", lugar: 1, votos: 9 },
    { candidato: "saturn", nombre: "SATURN", lugar: 2, votos: 5 },
    { candidato: "mars", nombre: "MARS", lugar: 3, votos: 2 },
  ]);
});

test("si alguno de los tres primeros no tiene imagen propia, la tarjeta no lleva nombres", () => {
  assert.ok(!Object.hasOwn(IMAGENES, "gandalf"));
  assert.deepEqual(podioDeImagen([fila("earth", 1, 9), fila("gandalf", 2, 5), fila("mars", 3, 2)], nombre), []);
  assert.deepEqual(podioDeImagen([fila("gandalf", 1, 9), fila("dumbledore", 2, 5)], nombre), []);
  // Fuera del podio no importa: sus nombres no salen en la imagen.
  assert.equal(podioDeImagen([fila("earth", 1, 9), fila("saturn", 2, 5), fila("mars", 3, 2), fila("gandalf", 4, 1)], nombre).length, 3);
});

test("sin votos no hay podio, y quien sigue en cero no sube a la tarjeta", () => {
  assert.deepEqual(podioDeImagen([], nombre), []);
  assert.deepEqual(podioDeImagen([fila("earth", 1, 0), fila("mars", 2, 0)], nombre), []);
  assert.deepEqual(
    podioDeImagen([fila("earth", 1, 3), fila("mars", 2, 0), fila("venus", 3, 0)], nombre).map((p) => p.candidato),
    ["earth"],
  );
});

test("con empate, los dos comparten lugar", () => {
  const podio = podioDeImagen([fila("earth", 1, 4), fila("mars", 2, 4), fila("venus", 3, 1)], nombre);
  assert.deepEqual(podio.map((p) => p.lugar), [1, 1, 3]);
});

const COLORES = ["oro", "plata", "bronce"] as const;

test("los escalones se ven como en la marca: segundo, primero, tercero", () => {
  const podio = [{ lugar: 1, n: "a" }, { lugar: 2, n: "b" }, { lugar: 3, n: "c" }];
  const vista = escalones(podio, COLORES);
  assert.deepEqual(vista.map((e) => e.quien?.n), ["b", "a", "c"]);
  assert.deepEqual(vista.map((e) => e.color), ["plata", "oro", "bronce"]);
  assert.deepEqual(vista.map((e) => e.centro), [false, true, false]);
  // El primero es el más alto, y el tercero el más bajo.
  assert.ok(vista[1].alto > vista[0].alto && vista[0].alto > vista[2].alto);
});

test("con empate, quien comparte lugar comparte altura y color", () => {
  const vista = escalones([{ lugar: 1 }, { lugar: 1 }, { lugar: 3 }], COLORES);
  assert.equal(vista[0].alto, vista[1].alto);
  assert.deepEqual(vista.map((e) => e.color), ["oro", "oro", "bronce"]);
});

test("con menos de tres en el podio no sobran escalones; sin nadie, el podio va vacío", () => {
  assert.equal(escalones([{ lugar: 1 }], COLORES).length, 1);
  assert.deepEqual(escalones([{ lugar: 1 }, { lugar: 2 }], COLORES).map((e) => e.lugar), [2, 1]);
  const vacio = escalones([], COLORES);
  assert.deepEqual(vacio.map((e) => [e.lugar, e.quien]), [[2, undefined], [1, undefined], [3, undefined]]);
});

test("el japonés y el coreano miden casi el doble que una letra latina", () => {
  assert.equal(anchoVisual("abc"), 3);
  assert.ok(Math.abs(anchoVisual("惑星") - 3.6) < 1e-9);
  assert.ok(Math.abs(anchoVisual("행성") - 3.6) < 1e-9);
  // Un emoji compuesto es una sola letra.
  assert.equal(anchoVisual("👩‍👩‍👧"), 1);
});

test("recortar no parte letras compuestas y deja los textos cortos como están", () => {
  assert.equal(recortar("  Earth  ", 20), "Earth");
  assert.equal(recortar("Monarch butterfly of the north", 12), "Monarch…");
  assert.ok(anchoVisual(recortar("Monarch butterfly of the north", 12)) <= 12);
  const japones = recortar("一番美しい太陽系の惑星はどれ", 10);
  assert.ok(japones.endsWith("…") && anchoVisual(japones) <= 10);
  assert.equal(recortar("ab👩‍👩‍👧cdef", 4), "ab👩‍👩‍👧…");
});

test("el título se achica cuando es largo, y más cuando comparte espacio con el podio", () => {
  assert.ok(tamanoDeTitulo("Best planet?", true) > tamanoDeTitulo("Which planet of the solar system is the most beautiful?", true));
  assert.ok(tamanoDeTitulo("Best planet?", false) > tamanoDeTitulo("Best planet?", true));
  // Un título japonés corto en letras ya ocupa como uno largo.
  assert.ok(tamanoDeTitulo("太陽系でいちばん美しい惑星はどれ？", true) < tamanoDeTitulo("Best planet ever?", true));
  // Aun el más largo cabe: recortado a MAXIMO_DE_TITULO, con la letra más chica.
  assert.equal(tamanoDeTitulo(recortar("x".repeat(500), MAXIMO_DE_TITULO), true), 36);
});

test("se distinguen las escrituras que piden su propia letra", () => {
  assert.deepEqual(escriturasDe("Best planet"), { japones: false, coreano: false });
  assert.deepEqual(escriturasDe("いちばんの惑星"), { japones: true, coreano: false });
  assert.deepEqual(escriturasDe("최고의 행성"), { japones: false, coreano: true });
});

test("los dibujos de la portada son dibujos propios registrados", () => {
  const archivos = new Set(Object.values(IMAGENES).map((i) => i.archivo));
  for (const archivo of DIBUJOS_DE_PORTADA) assert.ok(archivos.has(archivo), archivo);
});

test("la dirección del sitio sale al pie solo si es la pública", () => {
  assert.equal(sitioALaVista("https://voteranking.vercel.app"), "voteranking.vercel.app");
  assert.equal(sitioALaVista("https://www.voteranking.example/en"), "voteranking.example");
  for (const mala of ["", "http://localhost:3000", "https://localhost", "voteranking.app", undefined]) {
    if (mala === undefined && process.env.NEXT_PUBLIC_SITE_URL) continue;
    assert.equal(sitioALaVista(mala), "", String(mala));
  }
});

test("el nombre del voto se achica con lo que mide y con el dibujo al lado", () => {
  assert.ok(tamanoDeNombre("Baklava", true) > tamanoDeNombre("Forgetting the destination tag", true));
  assert.ok(tamanoDeNombre("Pan de muerto", false) > tamanoDeNombre("Pan de muerto", true));
  assert.ok(tamanoDeNombre("バクラヴァケーキ", true) < tamanoDeNombre("Baklava", true));
});
