import assert from "node:assert/strict";
import { test } from "node:test";
import {
  alBorrarBorradores, borrarBorradores, CLAVE_DE_BORRADORES, conBorrador, DIAS_DEL_BORRADOR, leerBorradores, respuestaPendiente, type Borradores,
} from "./borradores.ts";

const AHORA = Date.parse("2027-01-10T12:00:00Z");
const DIA = 86_400_000;

test("un borrador se guarda, se lee igual y se olvida al vaciarlo", () => {
  let todos = conBorrador({}, "hilo:7", { texto: "Saturn has rings", favorito: "saturn", idioma: "en" }, AHORA);
  todos = conBorrador(todos, "abrir", { texto: "", titulo: "Best dragon?", tipo: "topic_proposal" }, AHORA + 1);
  assert.deepEqual(leerBorradores(JSON.stringify(todos), AHORA + 2), todos);
  todos = conBorrador(todos, "hilo:7", { texto: "  ", favorito: "saturn" }, AHORA + 3);
  assert.deepEqual(Object.keys(todos), ["abrir"]);
  assert.deepEqual(conBorrador(todos, "abrir", null, AHORA), {});
});

test("lo viejo y lo raro no vuelven", () => {
  const viejo = { "hilo:1": { texto: "x", at: AHORA - (DIAS_DEL_BORRADOR + 1) * DIA }, "hilo:2": { texto: "y", at: AHORA - DIA } };
  assert.deepEqual(Object.keys(leerBorradores(JSON.stringify(viejo), AHORA)), ["hilo:2"]);
  for (const raro of [null, "", "x", "[]", "null", '{"a":null}', '{"a":{"texto":3,"at":1}}', '{"a":{"texto":"x"}}']) {
    assert.deepEqual(leerBorradores(raro, 0), {}, String(raro));
  }
  // Un tipo que no existe se queda en el de siempre, y nada más viaja.
  const [b] = Object.values(leerBorradores(JSON.stringify({ a: { texto: "x", at: AHORA, tipo: "comments", idioma: "xx", otra: 1 } }), AHORA));
  assert.deepEqual(b, { texto: "x", at: AHORA });
});

test("no crece sin fin: se quedan los más recientes", () => {
  let todos: Borradores = {};
  for (let i = 0; i < 30; i++) todos = conBorrador(todos, `hilo:${i}`, { texto: "x" }, AHORA + i);
  assert.equal(Object.keys(todos).length, 12);
  assert.ok(todos["hilo:29"] && !todos["hilo:10"]);
});

test("recuerda a qué mensaje se le contestaba, sin confundir hilos", () => {
  const todos = {
    "hilo:7": { texto: "a", at: 9 }, "hilo:7:m12": { texto: "b", at: 1 }, "hilo:7:m15": { texto: "c", at: 2 }, "hilo:71:m3": { texto: "d", at: 5 },
  };
  assert.equal(respuestaPendiente(todos, "hilo:7"), 15);
  assert.equal(respuestaPendiente(todos, "hilo:8"), null);
});

/** Una ventana de mentira: eventos de verdad y un almacenamiento en memoria. */
function ventana(guardado: Record<string, string>, falla = false) {
  const localStorage = { removeItem(clave: string) { if (falla) throw new Error("sin almacenamiento"); delete guardado[clave]; } };
  return Object.assign(new EventTarget(), { localStorage }) as unknown as Window;
}
const desdeOtraPestana = (key: string | null, newValue: string | null) => Object.assign(new Event("storage"), { key, newValue });

test("al cerrar sesión se borra lo escrito y nada más, y los formularios abiertos se enteran", () => {
  const guardado: Record<string, string> = { [CLAVE_DE_BORRADORES]: '{"abrir":{"texto":"x","at":1}}', "vr-sonido": "1" };
  const v = ventana(guardado);
  let avisos = 0;
  const dejar = alBorrarBorradores(() => { avisos += 1; }, v);
  borrarBorradores(v);
  assert.deepEqual(guardado, { "vr-sonido": "1" });
  assert.equal(avisos, 1);
  dejar();
  borrarBorradores(v);
  assert.equal(avisos, 1);
});

test("si no se puede tocar el almacenamiento, lo que está a la vista se borra igual", () => {
  const v = ventana({}, true);
  let avisos = 0;
  alBorrarBorradores(() => { avisos += 1; }, v);
  borrarBorradores(v);
  assert.equal(avisos, 1);
});

test("otra pestaña que sale también vacía esta; una que solo escribe, no", () => {
  const v = ventana({});
  let avisos = 0;
  const dejar = alBorrarBorradores(() => { avisos += 1; }, v);
  v.dispatchEvent(desdeOtraPestana(CLAVE_DE_BORRADORES, '{"abrir":{"texto":"x","at":1}}'));
  v.dispatchEvent(desdeOtraPestana("vr-sonido", null));
  assert.equal(avisos, 0);
  v.dispatchEvent(desdeOtraPestana(CLAVE_DE_BORRADORES, null));
  v.dispatchEvent(desdeOtraPestana(null, null));
  assert.equal(avisos, 2);
  dejar();
  v.dispatchEvent(desdeOtraPestana(null, null));
  assert.equal(avisos, 2);
});

test("cómo se escribió vuelve con el borrador, y una marca que no existe se ignora", () => {
  const con = (escritura: unknown) => JSON.stringify({ "hilo:7": { texto: "Saturn", at: AHORA, escritura } });
  assert.equal(leerBorradores(con("own_words"), AHORA)["hilo:7"].escritura, "own_words");
  assert.equal("escritura" in leerBorradores(con("humano"), AHORA)["hilo:7"], false);
});
