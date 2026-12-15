import assert from "node:assert/strict";
import { test } from "node:test";
import { cabecerasDelPuente, cuerpoAnunciadoDemasiadoGrande, MAX_CUERPO } from "./puente.ts";

const cabeceras = (valores: Record<string, string>) => ({ get: (n: string) => valores[n.toLowerCase()] ?? null });

test("el puente se identifica con su llave y dice desde dónde se escribe", () => {
  assert.deepEqual(cabecerasDelPuente(" secreta ", cabeceras({ "x-real-ip": "203.0.113.7" })), {
    "X-VR-Puente": "secreta", "X-VR-Visitante": "203.0.113.7",
  });
});

test("sin llave el puente no inventa una, y sin dirección no manda visitante", () => {
  assert.deepEqual(cabecerasDelPuente(undefined, cabeceras({})), {});
  assert.deepEqual(cabecerasDelPuente("  ", cabeceras({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" })), {
    "X-VR-Visitante": "198.51.100.1",
  });
});

test("un cuerpo anunciado demasiado grande se rechaza antes de leerlo", () => {
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({ "content-length": String(MAX_CUERPO + 1) })), true);
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({ "content-length": "120" })), false);
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({})), false);
});
