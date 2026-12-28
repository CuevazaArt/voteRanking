import { test } from "node:test";
import assert from "node:assert/strict";
import {
  avanzarGuia, conSiguiente, cortarGuia, despertarGuia, empezarGuia, guiaDe, PASOS, ponerSiguiente, trasElPaso, verGuia, type Guia,
} from "./guiaDelVoto.ts";

const voto = { galaxy: "space", topic: "planet", title: "Planet", candidate: "saturn", name: "Saturn" };
const fruta = { galaxy: "food", topic: "best-fruit", title: "Best fruit" };
const paso = (g: Guia | null) => g?.paso ?? null;

test("el orden que eligió Juan: comentar, compartir, siguiente tema", () => {
  assert.deepEqual(PASOS, ["comentar", "compartir", "siguiente"]);
  let g: Guia | null = conSiguiente(guiaDe(voto), "planet", fruta);
  assert.equal(paso(g), "comentar");
  g = trasElPaso(g, "comentar");
  assert.equal(paso(g), "compartir");
  g = trasElPaso(g, "compartir");
  assert.equal(paso(g), "siguiente");
  assert.equal(trasElPaso(g, "siguiente"), null);
});

test("cada paso se puede hacer antes de que toque, y no se vuelve a pedir", () => {
  let g = trasElPaso(guiaDe(voto), "compartir"); // compartió primero
  assert.equal(paso(g), "comentar");
  g = trasElPaso(g, "comentar");
  assert.equal(paso(g), "siguiente");
  assert.equal(trasElPaso(g, "comentar"), g); // otra vez no cambia nada
});

test("si ya votó en todos, la guía termina en compartir", () => {
  const g = conSiguiente(guiaDe(voto), "planet", null);
  assert.equal(paso(trasElPaso(g, "comentar")), "compartir");
  assert.equal(trasElPaso(trasElPaso(g, "comentar"), "compartir"), null);
  // Y si se sabe cuando ya solo faltaba eso, se apaga.
  assert.equal(conSiguiente(trasElPaso(trasElPaso(guiaDe(voto), "comentar"), "compartir"), "planet", null), null);
});

test("donde no hay Jury Room empieza en compartir", () => {
  assert.equal(paso(guiaDe(voto, { sinComentar: true })), "compartir");
});

test("el siguiente de otro voto no toca a esta guía", () => {
  const g = guiaDe(voto);
  assert.equal(conSiguiente(g, "otro", fruta), g);
  assert.equal(conSiguiente(null, "planet", fruta), null);
  assert.equal(trasElPaso(null, "comentar"), null);
});

test("en la página: espera a que acabe la fiesta, y hacer algo la despierta", () => {
  empezarGuia(voto, { quieta: true });
  assert.equal(verGuia()?.quieta, true);
  despertarGuia("otro");
  assert.equal(verGuia()?.quieta, true);
  despertarGuia("planet");
  assert.equal(verGuia()?.quieta, false);
  empezarGuia(voto, { quieta: true });
  avanzarGuia("comentar");
  assert.deepEqual([verGuia()?.paso, verGuia()?.quieta], ["compartir", false]);
  ponerSiguiente("planet", fruta);
  avanzarGuia("compartir");
  assert.deepEqual(verGuia()?.siguiente, fruta);
  cortarGuia();
  assert.equal(verGuia(), null);
});
