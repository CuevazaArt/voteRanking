// Lo que de verdad sale del compilador. Estas pruebas corren después de
// `npm run build` (en la CI, el paso "Revisar la página compilada") y leen una
// página ya compilada. Existen porque el compilador llegó a entregar roto el
// guion que pausa las animaciones antes de pintar, sin que fallara ninguna
// prueba del código fuente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ATRIBUTO_DE_ANIMACIONES, CLAVE_DE_ANIMACIONES, GUION_DE_ANIMACIONES } from "../lib/animaciones.ts";
import { CODIGOS } from "../lib/i18n/idiomas.ts";
import { textos } from "../lib/i18n/index.ts";
import { SOUND_DEFAULTS } from "../lib/sound.ts";

const pagina = (idioma: string) => new URL(`../.next/server/app/${idioma}.html`, import.meta.url);

test("hay una portada compilada por idioma", () => {
  for (const idioma of CODIGOS) assert.ok(existsSync(pagina(idioma)), `falta ${idioma}.html: corre antes npm run build`);
});

for (const idioma of CODIGOS) {
  const html = existsSync(pagina(idioma)) ? readFileSync(pagina(idioma), "utf8") : "";
  const t = textos(idioma).cabecera;

  test(`${idioma}: el guion de la pausa llega entero y antes del contenido`, () => {
    const guion = `<script>${GUION_DE_ANIMACIONES}</script>`;
    assert.ok(html.includes(guion), "el guion no llegó tal cual");
    assert.ok(html.indexOf(guion) < html.indexOf("<body"), "el guion va en <head>");
    // Y hace lo que debe: pone en <html> la elección guardada.
    const puesto = new Map<string, string>();
    const localStorage = { getItem: (clave: string) => (clave === CLAVE_DE_ANIMACIONES ? "pausadas" : null) };
    const document = { documentElement: { setAttribute: (k: string, v: string) => puesto.set(k, v) } };
    const [, codigo] = html.match(/<script>(try\{var v=localStorage[^<]*)<\/script>/) ?? [];
    new Function("localStorage", "document", codigo)(localStorage, document);
    assert.equal(puesto.get(ATRIBUTO_DE_ANIMACIONES), "pausadas");
  });

  test(`${idioma}: la página llega con el sonido como empieza el sitio y los dos botones con nombre`, () => {
    assert.match(html, /<div class="ambiente" role="group" aria-label="[^"]+">/);
    // Sonido: ya desde el servidor dice lo de partida, sin parpadear al cargar.
    assert.ok(html.includes(`class="ambiente-boton sound-toggle" aria-pressed="${SOUND_DEFAULTS.sound}"`));
    assert.ok(html.includes(`>${t.sonido}</span>`));
    // Animaciones: en marcha, y el botón ofrece pausarlas.
    assert.ok(html.includes(`class="ambiente-boton motion-toggle" aria-label="${t.pausarAnimaciones}"`));
    assert.ok(html.includes(`>${t.animaciones}</span>`));
    // El letrero de estado existe y empieza vacío.
    assert.ok(html.includes('<span class="ambiente-aviso" role="status"></span>'));
  });
}

// La tarjeta al pegar el enlace de la portada en redes (docs/COMPARTIR.md).
for (const idioma of CODIGOS) {
  test(`${idioma}: la portada anuncia su tarjeta grande para redes, en su idioma`, () => {
    const html = existsSync(pagina(idioma)) ? readFileSync(pagina(idioma), "utf8") : "";
    assert.match(html, new RegExp(`<meta property="og:image" content="[^"]*/${idioma}/image"`));
    assert.ok(html.includes('<meta property="og:image:width" content="1200"'));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image"'));
    assert.match(html, new RegExp(`<meta name="twitter:image" content="[^"]*/${idioma}/image"`));
  });
}

// El ícono del sitio (lib/iconos.ts): la pestaña y la pantalla de inicio del
// teléfono lo piden por estas etiquetas de <head>.
for (const idioma of CODIGOS) {
  test(`${idioma}: la portada anuncia el ícono del sitio`, () => {
    const html = existsSync(pagina(idioma)) ? readFileSync(pagina(idioma), "utf8") : "";
    const cabeza = html.slice(0, html.indexOf("<body"));
    assert.match(cabeza, /<link rel="icon" href="\/favicon\.ico"/);
    assert.match(cabeza, /<link rel="icon" href="\/icons\/icon-192\.png" type="image\/png" sizes="192x192"/);
    assert.match(cabeza, /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png" sizes="180x180"/);
  });
}
