import assert from "node:assert/strict";
import { test } from "node:test";
import { cabecerasDelPuente, cuerpoAnunciadoDemasiadoGrande, entregaImagen, MAX_CUERPO, MAX_IMAGEN, recibeImagen } from "./puente.ts";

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

test("el puente dice en qué dominio está la persona, para que la firma lo nombre", () => {
  assert.equal(cabecerasDelPuente("k", cabeceras({ host: "VoteRanking.app" }))["X-VR-Sitio"], "voteranking.app");
  // Detrás de Vercel manda el dominio que pidió el navegador.
  assert.equal(cabecerasDelPuente("k", cabeceras({ host: "interno", "x-forwarded-host": "voteranking.vercel.app" }))["X-VR-Sitio"],
    "voteranking.vercel.app");
});

test("un cuerpo anunciado demasiado grande se rechaza antes de leerlo", () => {
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({ "content-length": String(MAX_CUERPO + 1) })), true);
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({ "content-length": "120" })), false);
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({})), false);
});

test("solo las rutas de imágenes aceptan un archivo grande", () => {
  assert.equal(recibeImagen("account/photo"), true);
  assert.equal(recibeImagen("posts/12/image"), true);
  for (const ruta of ["posts/12", "threads", "posts/x/image", "account/photos"]) assert.equal(recibeImagen(ruta), false, ruta);
  assert.equal(entregaImagen("images/7/file"), true);
  assert.equal(entregaImagen("images/7"), false);
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({ "content-length": String(MAX_CUERPO + 1) }), MAX_IMAGEN), false);
  assert.equal(cuerpoAnunciadoDemasiadoGrande(cabeceras({ "content-length": String(MAX_IMAGEN + 1) }), MAX_IMAGEN), true);
});
