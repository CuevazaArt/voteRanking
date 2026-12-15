import assert from "node:assert/strict";
import { test } from "node:test";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";
import { textoDelProblema } from "./problemas.ts";

const es = { foro: ES.foro.errores, wallet: ES.wallet.errores };
const en = { foro: EN.foro.errores, wallet: EN.wallet.errores };
const delForo = (code: string, message = "") => Object.assign(new Error(message), { origen: "foro", code });
const deLaWallet = (code: string, red = "") => Object.assign(new Error(code), { origen: "wallet", code, red });

test("un aviso del foro se dice en el idioma de la página", () => {
  const cerrado = delForo("locked", "Este hilo está cerrado a respuestas");
  // En español manda lo que dijo el servidor, que trae más detalle.
  assert.equal(textoDelProblema(cerrado, es, "respaldo"), "Este hilo está cerrado a respuestas");
  // En otro idioma, la frase de su diccionario.
  assert.equal(textoDelProblema(cerrado, en, "respaldo"), EN.foro.errores.locked);
  assert.equal(textoDelProblema(delForo("offline"), es, "respaldo"), ES.foro.errores.offline);
});

test("un aviso que el diccionario no conoce se dice como llegó, o con el respaldo", () => {
  assert.equal(textoDelProblema(delForo("algo_nuevo", "Detalle del servidor"), en, "respaldo"), "Detalle del servidor");
  assert.equal(textoDelProblema(delForo("algo_nuevo"), en, "respaldo"), "respaldo");
  // Un código con nombre de trampa no saca nada raro del diccionario.
  assert.equal(textoDelProblema(delForo("constructor"), en, "respaldo"), "respaldo");
  assert.equal(textoDelProblema(delForo("__proto__"), en, "respaldo"), "respaldo");
});

test("un aviso de la wallet nombra la red", () => {
  assert.equal(textoDelProblema(deLaWallet("no_es_prueba", "XRPL Mainnet"), es, "respaldo"), "XRPL Mainnet no es una red de prueba");
  assert.match(textoDelProblema(deLaWallet("no_es_prueba", "XRPL Mainnet"), en, "respaldo"), /XRPL Mainnet/);
  assert.equal(textoDelProblema(deLaWallet("otro"), es, "respaldo"), "respaldo");
});

test("cualquier otro error se dice como venga", () => {
  assert.equal(textoDelProblema(new Error("Se cayó la red"), es, "respaldo"), "Se cayó la red");
  assert.equal(textoDelProblema(new Error(""), es, "respaldo"), "respaldo");
  assert.equal(textoDelProblema("texto suelto", es, "respaldo"), "respaldo");
  assert.equal(textoDelProblema(null, es, "respaldo"), "respaldo");
});
