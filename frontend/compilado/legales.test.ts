// Las páginas de soporte, términos y privacidad tal como salen del compilador
// (docs/LEGALES.md). Corren después de `npm run build`. Son las tres
// direcciones de la consola de Xaman: tienen que existir en cada idioma, con
// su dibujo con nombre y, las legales, con el aviso de versión provisional.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { RUTAS_LEGALES, textosLegales } from "../lib/legales/index.ts";

const pagina = (idioma: string, ruta: string) => new URL(`../.next/server/app/${idioma}${ruta}.html`, import.meta.url);
/** Como lo escribe React en el HTML: con &, <, > y comillas escapados. */
const escapado = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

for (const idioma of CODIGOS) {
  const t = textosLegales(idioma);
  for (const [cual, ruta] of Object.entries(RUTAS_LEGALES) as [keyof typeof RUTAS_LEGALES, string][]) {
    const archivo = pagina(idioma, ruta);
    const html = existsSync(archivo) ? readFileSync(archivo, "utf8") : "";
    const textos = t[cual];

    test(`${idioma}${ruta}: existe, en su idioma, con su título`, () => {
      assert.ok(existsSync(archivo), `falta ${idioma}${ruta}.html: corre antes npm run build`);
      assert.match(html, new RegExp(`<html lang="${idioma}"`));
      assert.ok(html.includes(`<h1>${escapado(textos.titulo)}</h1>`), textos.titulo);
      assert.match(html, /<title>[^<]+<\/title>/);
    });

    test(`${idioma}${ruta}: el dibujo es una imagen con nombre`, () => {
      assert.ok(html.includes(`role="img" aria-label="${escapado(textos.dibujo)}"`));
    });

    test(`${idioma}${ruta}: ${cual === "soporte" ? "no lleva" : "lleva"} el aviso de versión provisional`, () => {
      const lleva = html.includes(`id="aviso-legal-titulo"`);
      assert.equal(lleva, cual !== "soporte");
      if (lleva) assert.ok(html.includes(escapado(t.aviso.texto)));
    });

    test(`${idioma}${ruta}: el pie lleva a las tres páginas en el mismo idioma`, () => {
      for (const destino of Object.values(RUTAS_LEGALES)) assert.ok(html.includes(`href="/${idioma}${destino}"`), destino);
    });

    // El sorteo de piezas únicas nace apagado, y lo apagado no se presenta como activo:
    // sin un lector que diga que está encendido, los términos no traen su parte.
    test(`${idioma}${ruta}: no enseña los términos del sorteo, que está apagado`, () => {
      assert.ok(!html.includes('id="lucky-draw"') && !html.includes(escapado(t.terminos.sorteo.titulo)));
    });

    test(`${idioma}${ruta}: no trae ningún correo`, () => {
      assert.doesNotMatch(html, /protonmail|mailto:/i);
    });
  }
}
