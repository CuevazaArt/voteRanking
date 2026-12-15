import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ajusteDeMotion, ATRIBUTO_DE_ANIMACIONES, CLAVE_DE_ANIMACIONES, eleccionPara, enPausa, GUION_DE_ANIMACIONES,
  leerEleccion, type Eleccion,
} from "./animaciones.ts";

const RAIZ = new URL("..", import.meta.url).pathname;
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

test("sin elección manda el sistema; con elección manda la persona", () => {
  assert.equal(enPausa(null, false), false);
  assert.equal(enPausa(null, true), true);
  // El botón gana en los dos sentidos: pausa aunque el sistema no lo pida…
  assert.equal(enPausa("pausadas", false), true);
  assert.equal(enPausa("pausadas", true), true);
  // …y reanuda, solo en este sitio, aunque el sistema pida reducir movimiento.
  assert.equal(enPausa("activas", true), false);
  assert.equal(enPausa("activas", false), false);
});

test("solo se guarda una elección que contradice al sistema", () => {
  assert.equal(eleccionPara(true, false), "pausadas");
  assert.equal(eleccionPara(false, true), "activas");
  // Pedir lo mismo que el sistema es volver a seguirlo: no se guarda nada.
  assert.equal(eleccionPara(false, false), null);
  assert.equal(eleccionPara(true, true), null);
});

test("tocar el botón siempre deja lo que la persona pidió", () => {
  for (const sistema of [false, true]) {
    for (const pausar of [false, true]) {
      assert.equal(enPausa(eleccionPara(pausar, sistema), sistema), pausar, `sistema ${sistema}, pausar ${pausar}`);
    }
  }
});

test("una elección guardada rara cuenta como sin elección", () => {
  assert.equal(leerEleccion("pausadas"), "pausadas");
  assert.equal(leerEleccion("activas"), "activas");
  for (const raro of [null, undefined, "", "on", "off", "PAUSADAS", "true", 1, {}]) assert.equal(leerEleccion(raro), null);
});

test("Motion sigue al sistema mientras no se sabe y después obedece", () => {
  assert.equal(ajusteDeMotion(null), "user");
  assert.equal(ajusteDeMotion(true), "always");
  assert.equal(ajusteDeMotion(false), "never");
});

test("el guion que corre antes de pintar usa la misma clave y el mismo atributo", () => {
  assert.ok(GUION_DE_ANIMACIONES.includes(`"${CLAVE_DE_ANIMACIONES}"`));
  assert.ok(GUION_DE_ANIMACIONES.includes(`"${ATRIBUTO_DE_ANIMACIONES}"`));
  // Es texto fijo y corto, y nunca rompe la página si no hay almacenamiento.
  assert.ok(GUION_DE_ANIMACIONES.length < 300);
  assert.match(GUION_DE_ANIMACIONES, /^try\{.*\}catch\(e\)\{\}$/);
  assert.doesNotMatch(GUION_DE_ANIMACIONES, /<|\$\{/);
});

test("el guion pone en <html> justo lo que estaba guardado, y nada si no vale", () => {
  const correr = (guardado: string | null, falla = false) => {
    const atributos = new Map<string, string>();
    const localStorage = {
      getItem: (clave: string) => {
        if (falla) throw new Error("sin almacenamiento");
        return clave === CLAVE_DE_ANIMACIONES ? guardado : null;
      },
    };
    const document = { documentElement: { setAttribute: (k: string, v: string) => atributos.set(k, v) } };
    new Function("localStorage", "document", GUION_DE_ANIMACIONES)(localStorage, document);
    return atributos.get(ATRIBUTO_DE_ANIMACIONES) ?? null;
  };
  for (const eleccion of ["pausadas", "activas"] satisfies Eleccion[]) assert.equal(correr(eleccion), eleccion);
  for (const raro of [null, "", "on", "pausadas\"><script>"]) assert.equal(correr(raro), null);
  assert.equal(correr("pausadas", true), null);
});

test("la plantilla corre el guion antes de pintar y muestra los dos botones", () => {
  const plantilla = leer("app/[lang]/layout.tsx");
  assert.match(plantilla, /<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: GUION_DE_ANIMACIONES \}\} \/>/);
  assert.match(plantilla, /suppressHydrationWarning/);
  assert.match(plantilla, /<Ambiente \/>/);
});

/** Todos los .ts y .tsx de una carpeta, con subcarpetas, sin las pruebas. */
function archivos(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${carpeta}/${e.name}`;
    if (e.isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [ruta] : [];
  });
}

test("nadie pregunta por su cuenta si hay que reducir movimiento: todos pasan por lib/animaciones.ts", () => {
  for (const ruta of [...archivos("app"), ...archivos("components"), ...archivos("lib")]) {
    if (ruta === "lib/animaciones.ts") continue;
    assert.doesNotMatch(leer(ruta), /prefers-reduced-motion/, `${ruta} mira el sistema sin contar el botón de pausa`);
  }
  // Motion recibe su ajuste del mismo lugar.
  assert.match(leer("components/MotionRoot.tsx"), /reducedMotion=\{ajusteDeMotion\(/);
});

test("el CSS pausa igual por el botón que por el sistema", () => {
  const css = leer("app/globals.css");
  // Cada regla de "reducir movimiento" deja pasar a quien reanudó aquí…
  const bloques = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{\n([\s\S]*?)\n\}\n/g)].map((m) => m[1]);
  assert.ok(bloques.length >= 2);
  for (const bloque of bloques) {
    const selectores = [...bloque.matchAll(/^\s*([^{}\n][^{}]*?)\s*\{/gm)].flatMap((m) => m[1].split(",").map((x) => x.trim()));
    assert.ok(selectores.length > 0);
    for (const selector of selectores) {
      assert.ok(selector.startsWith('html:not([data-animaciones="activas"])'), `falta la excepción en: ${selector}`);
      // …y tiene su gemela para quien pausó con el botón.
      const gemela = selector.replace('html:not([data-animaciones="activas"])', 'html[data-animaciones="pausadas"]');
      assert.ok(css.includes(gemela), `falta la regla del botón: ${gemela}`);
    }
  }
  // Lo que apaga las animaciones es lo mismo por los dos caminos.
  const cuerpo = (inicio: string) => {
    const desde = css.indexOf(inicio);
    assert.ok(desde >= 0, inicio);
    return css.slice(css.indexOf("{", desde) + 1, css.indexOf("}", desde)).replace(/\s+/g, " ").trim();
  };
  const delSistema = cuerpo('html:not([data-animaciones="activas"]) *::after');
  const delBoton = cuerpo('html[data-animaciones="pausadas"] *::after');
  assert.equal(delBoton, delSistema);
  for (const regla of ["animation-duration", "animation-iteration-count", "transition-duration"]) {
    assert.match(delBoton, new RegExp(`${regla}: [^;]+ !important`));
  }
});
