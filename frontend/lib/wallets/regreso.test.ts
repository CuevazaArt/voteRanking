import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { regreso } from "./regreso.ts";

const poner = (tactil: boolean, href = "https://voteranking.example/es/r/flavors/best-fruit?access_token=x&state=y#tabla") => {
  const { origin, pathname } = new URL(href);
  Object.assign(globalThis, { window: { location: { origin, pathname }, matchMedia: (q: string) => ({ matches: q === "(pointer: coarse)" && tactil }) } });
};
afterEach(() => { delete (globalThis as { window?: unknown }).window; });

test("en el celular Xaman vuelve a la página del tema, sin nada de la consulta", () => {
  poner(true);
  const pagina = "https://voteranking.example/es/r/flavors/best-fruit";
  // Iguales las dos: así Xaman no abre la página dos veces.
  assert.deepEqual(regreso(), { app: pagina, web: pagina });
});

test("en la computadora se firma con otro aparato: no hay adónde volver", () => {
  poner(false);
  assert.equal(regreso(), undefined);
  delete (globalThis as { window?: unknown }).window;
  assert.equal(regreso(), undefined, "tampoco en el servidor");
});
