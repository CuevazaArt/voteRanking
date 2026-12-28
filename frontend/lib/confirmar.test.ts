// La pregunta antes de borrar (docs/ACCESIBILIDAD.md, "One confirmation sheet").
// Decisión del 28 de diciembre de 2026: un solo estilo para confirmar en todo el
// sitio, y todo lo que borra pregunta antes. Estas pruebas leen el código fuente
// (no lo ejecutan) para que el aviso del navegador no vuelva, y prueban la
// pregunta abierta, que no necesita navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { confirmar, oirPregunta, preguntaAbierta } from "./confirmar.ts";
import { DICCIONARIOS } from "./i18n/index.ts";

const RAIZ = new URL("..", import.meta.url).pathname;
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

/** Todos los .ts y .tsx de una carpeta, con subcarpetas. */
function archivos(carpeta: string): string[] {
  return readdirSync(join(RAIZ, carpeta), { withFileTypes: true }).flatMap((e) => {
    const ruta = `${carpeta}/${e.name}`;
    if (e.isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(e.name) ? [ruta] : [];
  });
}

const PANTALLAS = [...archivos("components"), ...archivos("app")];

test("ninguna pantalla vuelve a preguntar con el aviso del navegador", () => {
  assert.ok(PANTALLAS.length > 150, "no se encontraron los componentes");
  // `window.confirm(` y sus parientes: el sitio pregunta con su propia hoja (lib/confirmar.ts).
  const AVISO = /\b(?:window|globalThis|self)\s*\.\s*confirm\s*\(/;
  for (const ruta of PANTALLAS) {
    const renglones = leer(ruta).split("\n");
    renglones.forEach((renglon, i) => {
      assert.doesNotMatch(renglon, AVISO, `${ruta}:${i + 1} usa el aviso del navegador; pregunta con confirmar() de lib/confirmar.ts`);
    });
  }
});

test("la hoja que pregunta es una sola y va en la plantilla", () => {
  const plantilla = leer("app/[lang]/layout.tsx");
  assert.equal(plantilla.match(/<HojaDeConfirmar\b/g)?.length, 1, "la plantilla debe llevar la hoja una vez");
  for (const ruta of PANTALLAS) {
    if (ruta === "app/[lang]/layout.tsx") continue;
    assert.doesNotMatch(leer(ruta), /<HojaDeConfirmar\b/, `${ruta} pone otra hoja de confirmar`);
  }
  const hoja = leer("components/HojaDeConfirmar.tsx");
  // Es un diálogo de aviso, con nombre y descripción, y el foco llega al botón que no hace nada.
  assert.match(hoja, /"alertdialog"/);
  assert.match(hoja, /aria-labelledby=/);
  assert.match(hoja, /aria-describedby=/);
  assert.match(hoja, /quedarse\.current\?\.focus\(\)/);
});

test("cada pantalla que borra con DELETE pregunta antes", () => {
  // Quien manda un DELETE desde una pantalla lo hace después de confirmar(). La cinta es la excepción:
  // el DELETE sale de lib/usarCinta.ts, y quien pregunta es su botón "Empezar de nuevo" (components/Cinta.tsx).
  for (const ruta of PANTALLAS) {
    const fuente = leer(ruta);
    if (/^app\/api\//.test(ruta) || !/method(?::\s*|\s*===\s*)"DELETE"|cambiar\("DELETE"\)/.test(fuente)) continue;
    assert.match(fuente, /\bconfirmar\(/, `${ruta} borra sin preguntar: usa confirmar() de lib/confirmar.ts`);
  }
  assert.match(leer("components/Cinta.tsx"), /\bconfirmar\(/);
});

test("la pregunta se contesta una sola vez, y solo el sí la cumple", async () => {
  let avisos = 0;
  const dejar = oirPregunta(() => { avisos += 1; });
  assert.equal(preguntaAbierta(), null);

  const primera = confirmar({ accion: "Borrar foto", texto: "¿Borrar tu foto?" });
  const abierta = preguntaAbierta();
  assert.ok(abierta);
  assert.deepEqual([abierta.accion, abierta.texto, abierta.titulo, abierta.quedarse], ["Borrar foto", "¿Borrar tu foto?", undefined, undefined]);
  abierta.responder(true);
  assert.equal(await primera, true);
  assert.equal(preguntaAbierta(), null);
  // Contestar otra vez la misma ya no hace nada.
  abierta.responder(false);
  assert.equal(avisos, 2);

  const segunda = confirmar({ accion: "Borrar foto", texto: "¿Borrar tu foto?" });
  preguntaAbierta()!.responder(false);
  assert.equal(await segunda, false);
  dejar();
});

test("si llega otra pregunta con una abierta, la primera queda en no", async () => {
  const primera = confirmar({ accion: "Borrar foto", texto: "uno" });
  const segunda = confirmar({ accion: "Borrar imagen", texto: "dos", quedarse: "Dejarlo como está" });
  assert.equal(await primera, false);
  assert.equal(preguntaAbierta()?.texto, "dos");
  preguntaAbierta()!.responder(true);
  assert.equal(await segunda, true);
  assert.equal(preguntaAbierta(), null);
});

test("en cada idioma, los dos botones de la hoja se distinguen y cada pregunta nueva pregunta", () => {
  const PREGUNTA = /[?？]/;
  for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
    const c = t.confirmar;
    assert.notEqual(c.cancelar, c.conservar, codigo);
    const preguntas = [
      c.respuesta, c.cinta, c.borrador.texto, c.apodo, c.gustos, c.idioma, c.practica, c.mensaje.texto,
      c.imagen.rechazarTexto, c.imagen.retirarTexto, c.duelo, c.invitacion.texto, c.sancion.texto, c.listaNegra.texto,
      c.moderador, c.apodoDelEquipo,
    ];
    for (const frase of preguntas) {
      assert.match(frase, PREGUNTA, `${codigo}: ${frase}`);
      assert.ok(frase.length <= 140, `${codigo}: es larga para una pregunta: ${frase}`);
    }
    // El botón que sí lo hace dice qué hace: no se llama como el que no hace nada.
    const acciones = [
      c.borrador.accion, c.mensaje.accion, c.imagen.rechazar, c.imagen.retirar, c.invitacion.accion, c.expulsar,
      c.sancion.accion, c.listaNegra.accion,
    ];
    for (const accion of acciones) {
      assert.ok(accion !== c.cancelar && accion !== c.conservar, `${codigo}: ${accion}`);
      assert.ok(accion.length <= 40, `${codigo}: el letrero es largo para un botón: ${accion}`);
    }
  }
});
