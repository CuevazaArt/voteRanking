import assert from "node:assert/strict";
import { test } from "node:test";
import { DICCIONARIOS, IDIOMAS } from "./index.ts";

// Decisión del 28 de diciembre de 2026: la red se llama XRPL y el lugar donde queda
// escrito el voto es el ledger. "The chain" y "the network" ya no se usan, y en español
// la red de pruebas tiene un solo nombre: la Testnet.

/** Cada texto con su clave; de las funciones, su código, que lleva la frase dentro. */
function textos(o: unknown, clave = ""): [string, string][] {
  if (typeof o === "string") return [[clave, o]];
  if (typeof o === "function") return [[clave, String(o)]];
  if (!o || typeof o !== "object") return [];
  return Object.entries(o).flatMap(([k, v]) => textos(v, clave ? `${clave}.${k}` : k));
}

// Donde la palabra se queda: la guía que enseña qué es una blockchain, el botón de red de la
// app de Xaman, "otra red" cuando la wallet no está en la Testnet, las redes sociales y los dibujos.
const SE_QUEDA = /^(compartir\.|dibujos\.|guia\.|red\.|manual\.cadena\.lista\.0$|wallet\.errores\.no_es_prueba$|foro\.errores\.wrong_network$|apoyo\.panel\.sinForma$)/;
const VIEJOS: Record<string, RegExp> = {
  en: /\bon-chain\b|\boff-chain\b|\bthe chain\b|\bthe network\b|\btest network\b|\bblockchain\b/i,
  es: /\bla cadena\b|\bde red\b|\bla red\b|\bred de (prueba|pruebas|práctica)\b|\bblockchain\b/i,
  pt: /\bblockchain\b|\ba rede\b|\bda rede\b|\bna rede\b|\brede de (teste|testes|treino)\b/i,
  de: /Blockchain|\bChain\b|Netzwerk|Übungsnetz/,
  ja: /チェーン|ネットワーク|レジャー|テストネット/,
  ko: /블록체인|체인에|네트워크|레저/,
};

test("la red se llama XRPL y el voto queda en el ledger, en los seis idiomas", () => {
  for (const { codigo } of IDIOMAS) {
    const mal = textos(DICCIONARIOS[codigo]).filter(([clave, x]) => !SE_QUEDA.test(clave) && VIEJOS[codigo].test(x));
    assert.deepEqual(mal, [], codigo);
  }
});

test("en español los lugares se escriben con punto, y se acortan delante de \"lugar\"", () => {
  const es = DICCIONARIOS.es;
  assert.deepEqual([1, 2, 3, 4, 11, 21].map(es.comun.lugarLargo), ["1.er lugar", "2.º lugar", "3.er lugar", "4.º lugar", "11.er lugar", "21.er lugar"]);
  assert.equal(es.comun.lugar(1), "1.º");
  for (const [clave, x] of textos(es)) assert.doesNotMatch(x, /[\d}]º|no tiene precio/, clave);
});
