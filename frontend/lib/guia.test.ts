import assert from "node:assert/strict";
import { test } from "node:test";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";
import { partes } from "./i18n/rico.ts";

// La guía de wallet nombra botones del sitio en negritas: si un botón cambia
// de nombre, la guía tiene que cambiar con él, o quien la siga no lo encuentra.
const negritas = (frase: string) =>
  partes(frase).flatMap((p) => ("clave" in p && p.clave === "b" && p.texto ? [p.texto] : []));

for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo];
  const g = t.guia;

  test(`${codigo}: la guía nombra los botones del voto como se ven en la página`, () => {
    // Un fan nuevo vota y conecta con una sola firma (docs/CUENTA.md, sección 2).
    const [abrir, votar, firmar] = g.voto.lista.map(negritas);
    assert.deepEqual(abrir, [t.voto.mesa.votar]);
    assert.deepEqual(votar, [t.voto.hoja.unaFirma.votar]);
    assert.deepEqual(firmar, [t.voto.hoja.firma.abrir]);
  });

  test(`${codigo}: la guía cita los avisos de firmado y confirmado tal como salen`, () => {
    const [firmado, confirmado] = negritas(g.voto.lista.at(-1)!);
    assert.ok(t.voto.hoja.firmado.linea.startsWith(firmado), firmado);
    assert.ok(t.voto.hoja.recorrido.espera.escribiendo.startsWith(firmado), firmado);
    assert.equal(confirmado, t.voto.hoja.titulo.confirmado);
  });

  test(`${codigo}: la guía enseña las palabras antes de usarlas y lleva al grifo`, () => {
    assert.equal(g.palabras.lista.length, 8);
    for (const p of g.palabras.lista) assert.ok(p.palabra.length > 0 && p.explicacion.length > 20, p.palabra);
    assert.ok(g.pasos.lista.at(-1)!.includes("{grifo:"));
    assert.equal(g.cuidado.lista.length, 3);
  });
}
