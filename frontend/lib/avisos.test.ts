// Los avisos que contestan a un toque suenan a lo que dicen (lib/avisos.ts), estén en la parte
// de la página que estén. Los que salen solos no suenan.
import { ponerPagina, respiro } from "./pruebas/pagina.ts";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const p = ponerPagina(async () => null);
Object.assign(globalThis, { MutationObserver: p.window.MutationObserver });
const { ponerOido } = await import("./pruebas/oido.ts");
const { answerAlerts } = await import("./avisos.ts");
const { anotarFrase, dicha } = await import("./lenguaje.ts");
const { ForumProblem } = await import("./forumApi.ts");
const { setSoundEnabled } = await import("./sound.ts");
const oido = ponerOido(p.window);
answerAlerts();

const doc = p.window.document;
const raiz = doc.getElementById("raiz")!;
/** Pone algo en la página, como lo hace React, y dice qué se oyó. */
const sale = async (html: string) => {
  const caja = doc.createElement("div");
  caja.innerHTML = html;
  raiz.append(caja);
  await respiro(5);
  return oido.oyo();
};
const toca = (que: string) => doc.querySelector<HTMLElement>(que)!.click();
const aviso = (texto: string, mas = "") => `<p role="alert" ${mas}>${texto}</p>`;
beforeEach(async () => {
  raiz.innerHTML = '<button type="button">Post</button><a href="#otra">Otra</a><p id="texto">nada</p>';
  await respiro(710); // la misma noticia, muy seguida, es una sola
  oido.oyo();
});

test("lo que no se logró suena a fallo; lo que se cayó, a error; lo que dejaste, a vuelta", async () => {
  toca("button");
  assert.deepEqual(await sale(aviso(anotarFrase("That name is taken.", new ForumProblem("nickname_taken")))), ["fallo"]);
  toca("button");
  assert.deepEqual(await sale(aviso(anotarFrase("No answer.", new ForumProblem("no_server")))), ["error"]);
  toca("button");
  assert.deepEqual(await sale(aviso(dicha("You didn't sign.", "vuelta"))), ["vuelta"]);
  // Lo que revisa la propia página no trae código: todo funcionaba.
  toca("button");
  assert.deepEqual(await sale(aviso("Too short.")), ["fallo"]);
  toca("button");
  assert.deepEqual(await sale(aviso("We couldn't read the ledger.", 'data-suena="error"')), ["error"]);
});

test("solo suena lo que contesta: ni lo que sale solo, ni lo de otra página, ni dos por un toque", async () => {
  assert.deepEqual(await sale(aviso("Sale solo")), []);
  toca("#texto");
  assert.deepEqual(await sale(aviso("Nadie pidió nada")), []);
  toca("button");
  toca("a");
  assert.deepEqual(await sale(aviso("Lo que no cargó allá")), []);
  toca("button");
  assert.deepEqual(await sale(aviso("Uno") + aviso("Dos")), ["fallo"]);
  assert.deepEqual(await sale(aviso("Tres")), []);
  // Uno vacío todavía no dice nada, y al llenarse sí.
  toca("button");
  assert.deepEqual(await sale(aviso("", 'id="vacio"')), []);
  await respiro(710);
  doc.getElementById("vacio")!.textContent = "Ahora sí";
  await respiro(5);
  assert.deepEqual(oido.oyo(), ["fallo"]);
});

test("los del recorrido del voto ya los dice su dibujo, y quien apagó el sonido no oye ninguno", async () => {
  toca("button");
  assert.deepEqual(await sale('<div role="alert"><div class="recorrido"><p>No llegó a tiempo</p></div></div>'), []);
  setSoundEnabled(false);
  toca("button");
  assert.deepEqual(await sale(aviso("Callado")), []);
  setSoundEnabled(true);
});

test("todo aviso de la página que algo se cayó lo dice, y nadie más marca los suyos", () => {
  // Los que dicen un texto fijo del diccionario y no el de un problema con código.
  const carpeta = new URL("../components/", import.meta.url);
  for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith(".tsx"))) {
    for (const [linea] of readFileSync(new URL(archivo, carpeta), "utf8").matchAll(/<\w+[^<]*role="alert"[^<]*\{(?:t|todos)[\w.]*\}/g)) {
      const seCayo = /\.(sinLector|falla)\}/.test(linea);
      assert.equal(linea.includes('data-suena="error"'), seCayo, `${archivo}: ${linea}`);
    }
  }
});
