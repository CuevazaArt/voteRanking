import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { laPuertaDe } from "./puertas.ts";

const { document } = new JSDOM(`
  <section id="charts"><details><summary>Charts</summary><h2 id="historia">Historia</h2><p id="temporada-ñ">x</p></details></section>
  <p id="comments">Comentarios</p>`).window;
const puerta = document.querySelector<HTMLElement>("#charts");

test("una puerta reconoce su dirección y la de todo lo que guarda", () => {
  assert.equal(laPuertaDe("#charts", puerta)?.id, "charts");
  assert.equal(laPuertaDe("#historia", puerta)?.id, "historia");
  assert.equal(laPuertaDe("#temporada-%C3%B1", puerta)?.id, "temporada-ñ");
});

test("lo que vive en otra parte, no existe o viene mal escrito no la abre", () => {
  for (const ancla of ["", "#", "#comments", "#no-existe", "#%E0%A4%A"]) assert.equal(laPuertaDe(ancla, puerta), null, ancla);
  assert.equal(laPuertaDe("#charts", null), null);
});
