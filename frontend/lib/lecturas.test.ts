import assert from "node:assert/strict";
import { test } from "node:test";
import { anotarAbierto, minutos, yaAbierto } from "./lecturas.ts";
import { IDIOMAS, textos } from "./i18n/index.ts";
import { marcas } from "./i18n/rico.ts";

test("la espera se dice en minutos, y nunca en cero", () => {
  assert.deepEqual([3600, 3541, 61, 60, 59, 1].map(minutos), [60, 60, 2, 1, 1, 1]);
});

test("recuerda qué votos abrió en el explorador, sin crecer sin fin y sin caerse", () => {
  const guardado = new Map<string, string>();
  const en = { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } };
  assert.equal(yaAbierto("A", en), false);
  anotarAbierto("A", en);
  anotarAbierto("A", en);
  assert.equal(yaAbierto("A", en), true);
  assert.equal(yaAbierto("B", en), false);
  for (let n = 0; n < 30; n++) anotarAbierto(`T${n}`, en);
  assert.equal(yaAbierto("T29", en), true);
  assert.equal(yaAbierto("A", en), false);
  guardado.set("vr_ledger_abiertos", "roto");
  assert.equal(yaAbierto("A", en), false);
  // Sin almacén (una ventana privada que lo niega) no pasa nada.
  assert.equal(yaAbierto("A", null), false);
  anotarAbierto("A", null);
});

test("en cada idioma, la hoja dice cómo se llama el dato y cuánto descansa la pregunta", () => {
  for (const { codigo } of IDIOMAS) {
    const t = textos(codigo).misiones.lectura;
    // El nombre lo pone el explorador (lib/explorador.ts), y en inglés va también cuando no le sale así.
    assert.deepEqual([t.guia.donde, t.guia.enIngles, t.guia.dibujo, t.guia.ojo].map(marcas), [["nombre"], ["ingles"], ["nombre"], ["parecido"]], codigo);
    // La guía enseña el lugar, nunca un número que alguien pueda tomar por el suyo.
    assert.doesNotMatch(JSON.stringify(t.guia), /\d/, codigo);
    assert.match(t.no(60), /60/, codigo);
    assert.match(t.descansa(42), /42/, codigo);
  }
});
