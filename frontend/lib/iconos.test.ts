import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHIVOS_DE_ICONO, ICONOS } from "./iconos.ts";
import { rutaConIdioma } from "./i18n/idiomas.ts";

const PUBLIC = new URL("../public/", import.meta.url);

/** Ancho y alto de un PNG, leídos de su cabecera (IHDR). */
function medidaPng(datos: Buffer): [number, number] {
  assert.equal(datos.subarray(1, 4).toString("ascii"), "PNG");
  return [datos.readUInt32BE(16), datos.readUInt32BE(20)];
}

/** Los tamaños que guarda un .ico (0 en la cabecera quiere decir 256). */
function medidasIco(datos: Buffer): number[] {
  assert.equal(datos.readUInt16LE(2), 1, "no es un .ico");
  const cuantas = datos.readUInt16LE(4);
  return Array.from({ length: cuantas }, (_, i) => datos[6 + 16 * i] || 256).sort((a, b) => a - b);
}

test("cada archivo del ícono existe y mide lo que dice", () => {
  for (const [ruta, lado] of Object.entries(ARCHIVOS_DE_ICONO)) {
    const datos = readFileSync(new URL(ruta, PUBLIC));
    if (ruta.endsWith(".ico")) {
      assert.deepEqual(medidasIco(datos), [16, 32, lado], ruta);
    } else {
      assert.deepEqual(medidaPng(datos), [lado, lado], ruta);
    }
  }
});

test("la cabecera de cada página apunta a archivos que existen", () => {
  const urls = [...ICONOS.icon, ...ICONOS.apple].map((i) => i.url.slice(1));
  for (const url of urls) assert.ok(url in ARCHIVOS_DE_ICONO, `${url} no está en ARCHIVOS_DE_ICONO`);
  // El teléfono pide el de la pantalla de inicio a 180 px.
  assert.equal(ICONOS.apple[0].sizes, "180x180");
});

test("el ícono se pide sin idioma: no se redirige a una página", () => {
  for (const ruta of Object.keys(ARCHIVOS_DE_ICONO)) assert.equal(rutaConIdioma(`/${ruta}`), null, ruta);
});
