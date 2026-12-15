// Pruebas de la vista previa del enlace de un ranking (docs/COMPARTIR.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import { IMAGENES } from "./imagenes.ts";
import { podioDeImagen, type FilaDePodio } from "./vistaPrevia.ts";

const nombre = (f: FilaDePodio) => f.name ?? f.candidate;
const fila = (candidate: string, position: number, votes: number): FilaDePodio => ({ candidate, name: candidate.toUpperCase(), position, votes });

test("con imagen propia registrada en los tres primeros, la tarjeta lleva el podio", () => {
  const podio = podioDeImagen([fila("saturno", 2, 5), fila("tierra", 1, 9), fila("marte", 3, 2), fila("venus", 4, 1)], nombre);
  assert.deepEqual(podio, [
    { candidato: "tierra", nombre: "TIERRA", lugar: 1, votos: 9 },
    { candidato: "saturno", nombre: "SATURNO", lugar: 2, votos: 5 },
    { candidato: "marte", nombre: "MARTE", lugar: 3, votos: 2 },
  ]);
});

test("si alguno de los tres primeros no tiene imagen propia, la tarjeta no lleva nombres", () => {
  assert.ok(!Object.hasOwn(IMAGENES, "gandalf"));
  assert.deepEqual(podioDeImagen([fila("tierra", 1, 9), fila("gandalf", 2, 5), fila("marte", 3, 2)], nombre), []);
  assert.deepEqual(podioDeImagen([fila("gandalf", 1, 9), fila("dumbledore", 2, 5)], nombre), []);
  // Fuera del podio no importa: sus nombres no salen en la imagen.
  assert.equal(podioDeImagen([fila("tierra", 1, 9), fila("saturno", 2, 5), fila("marte", 3, 2), fila("gandalf", 4, 1)], nombre).length, 3);
});

test("sin votos no hay podio, y quien sigue en cero no sube a la tarjeta", () => {
  assert.deepEqual(podioDeImagen([], nombre), []);
  assert.deepEqual(podioDeImagen([fila("tierra", 1, 0), fila("marte", 2, 0)], nombre), []);
  assert.deepEqual(
    podioDeImagen([fila("tierra", 1, 3), fila("marte", 2, 0), fila("venus", 3, 0)], nombre).map((p) => p.candidato),
    ["tierra"],
  );
});

test("con empate, los dos comparten lugar", () => {
  const podio = podioDeImagen([fila("tierra", 1, 4), fila("marte", 2, 4), fila("venus", 3, 1)], nombre);
  assert.deepEqual(podio.map((p) => p.lugar), [1, 1, 3]);
});
