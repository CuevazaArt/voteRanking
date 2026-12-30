import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { criatura, numeroDe, trazos } from "./avatar.ts";
import { DICCIONARIOS } from "./i18n/index.ts";
import { rutaLimpia } from "./medicion.ts";
import { PAGINAS_PARA_TODOS } from "./mapaDelSitio.ts";
import { CODIGOS_POR_FRASE } from "./retosDePrueba.ts";
import { rutaDelPerfil, rutaDelReto } from "./rutas.ts";
import {
  anotarVistos, conPendiente, DE_LOS_VOTOS, DIAS_DE_UN_RETO, diasQueQuedan, esCodigo, fraseDeLaImagen, fraseDelReto, imagenDelReto, leerPendientes, leerVistos,
  PARTES, sinPendiente, sinVer,
  type MiReto, type Pendiente,
} from "./social.ts";

const CODIGO = "abcd2345wxyz";
const python = (archivo: string) => readFileSync(join(import.meta.dirname, "../../indexer/voteranking_indexer", archivo), "utf8");

test("la web y el lector hablan de lo mismo: partes, código y días", () => {
  const perfil = python("profiles.py");
  assert.match(perfil, new RegExp(`PARTS = \\(${PARTES.map((p) => `"${p}"`).join(", ")}\\)`));
  assert.match(perfil, new RegExp(`FROM_VOTES = \\(${DE_LOS_VOTOS.map((p) => `"${p}"`).join(", ")}\\)`));
  const letras = perfil.match(/LETTERS = "([^"]+)"/)![1];
  assert.ok(esCodigo(letras.slice(0, 12)) && esCodigo(letras.slice(12, 24)) && esCodigo(letras.slice(-12)));
  for (const c of "01iloILO-_ ñ") assert.ok(!letras.includes(c) && !esCodigo("abcd2345wxy" + c), c);
  assert.match(perfil, /CODE_SIZE = 12/);
  assert.match(python("challenges.py"), new RegExp(`days: int = ${DIAS_DE_UN_RETO}\\b`));
});

test("la criatura sale igual con la dirección que con su número", () => {
  const una = "rSinCuenta";
  assert.equal(numeroDe(una), 605595514); // el mismo que prueba test_perfil_y_retos.py
  assert.deepEqual(criatura(numeroDe(una)), criatura(una));
  assert.deepEqual(trazos(numeroDe(una)), trazos(una));
  assert.notDeepEqual(trazos(0), trazos(null));
});

test("la dirección no lleva apodo, wallet ni los nombres que se leen", () => {
  assert.equal(rutaDelPerfil(CODIGO), `/fan/${CODIGO}`);
  assert.equal(rutaDelReto(CODIGO), `/challenge/${CODIGO}`);
});

test("la medición no guarda a quién visitó nadie", () => {
  assert.equal(rutaLimpia(`/es/fan/${CODIGO}`), "/es/fan/:code");
  assert.equal(rutaLimpia(`/en/challenge/${CODIGO}?a=1#b`), "/en/challenge/:code");
  assert.equal(rutaLimpia("/en/fans"), "/en/fans");
});

test("ni el perfil ni los retos se ofrecen a los buscadores", () => {
  assert.ok(!PAGINAS_PARA_TODOS.some((p) => /fan|challenge/.test(p)));
});

test("los nombres elegidos: voterTrove en todos los idiomas y tres frases distintas por idioma", () => {
  for (const [idioma, { social }] of Object.entries(DICCIONARIOS)) {
    assert.equal(social.nombres.perfil, "voterTrove", idioma);
    assert.equal(social.nombres.retos.length, 3, idioma);
    assert.equal(new Set(social.nombres.retos).size, 3, idioma);
  }
  assert.deepEqual(DICCIONARIOS.en.social.nombres.retos, ["Who's with me?", "You in?", "Same pick?"]);
});

test("la frase de un reto sale de su código, y las tres salen parejo", () => {
  assert.deepEqual(CODIGOS_POR_FRASE.map(fraseDelReto), [0, 1, 2]);
  assert.equal(fraseDelReto(CODIGO), fraseDelReto(CODIGO));
  // La probabilidad exacta de cada frase, con las letras y el largo que usa el lector.
  const perfil = python("profiles.py");
  const letras = [...perfil.match(/LETTERS = "([^"]+)"/)![1]];
  let reparto = [1, 0, 0];
  for (let i = 0; i < Number(perfil.match(/CODE_SIZE = (\d+)/)![1]); i++) {
    const despues = [0, 0, 0];
    for (const [resto, p] of reparto.entries()) for (const c of letras) despues[(resto + fraseDelReto(c)) % 3] += p / letras.length;
    reparto = despues;
  }
  for (const p of reparto) assert.ok(Math.abs(p - 1 / 3) < 1e-6, String(reparto));
});

test("la imagen del reto pide su frase sin decir el código", () => {
  for (const [i, code] of CODIGOS_POR_FRASE.entries()) {
    const ruta = imagenDelReto({ code, topic: "most-powerful", candidate: "merlin" });
    assert.equal(ruta, `/vote/most-powerful/merlin/image?ask=${i + 1}`);
    assert.equal(fraseDeLaImagen(new URL(ruta, "http://x").searchParams.get("ask")), i);
  }
  for (const mal of [null, "", "0", "4", "1.0", " 1", "You in?"]) assert.equal(fraseDeLaImagen(mal), null, String(mal));
});

test("el texto que se manda termina con la frase del reto", () => {
  for (const [idioma, { social: t }] of Object.entries(DICCIONARIOS)) {
    for (const frase of t.nombres.retos) {
      const texto = t.crear.texto("Merlin", "Wizards", frase);
      assert.ok(texto.endsWith(frase) && texto.includes("Merlin") && texto.includes("Wizards"), `${idioma}: ${texto}`);
    }
  }
});

test("los nombres viven en un solo lugar", () => {
  for (const [idioma, t] of Object.entries(DICCIONARIOS)) {
    const { nombres, ...resto } = t.social;
    const textos = JSON.stringify(resto, (_, v) => (typeof v === "function" ? String(v) : v));
    for (const nombre of nombres.retos) assert.ok(!textos.includes(nombre), `${idioma}: "${nombre}" también está en otra frase`);
    // El nombre del perfil sí se dice en otras frases ("See my voterTrove"), pero se escribe una sola
    // vez por idioma: las frases lo toman de esa constante, y cambiarlo sigue siendo cambiar una línea.
    const fuente = (archivo: string) => readFileSync(join(import.meta.dirname, "i18n", archivo), "utf8");
    assert.equal(fuente(`social/${idioma}.ts`).split(nombres.perfil).length - 1, 1, `${idioma}: el nombre del perfil se escribe una sola vez`);
    assert.ok(!fuente(`${idioma}.ts`).includes(nombres.perfil), `${idioma}: el diccionario toma el nombre de social/${idioma}.ts`);
  }
});

test("antes de enseñar un voto se dice por quién, en cada idioma", () => {
  for (const [idioma, { social: t }] of Object.entries(DICCIONARIOS)) {
    for (const frase of [t.crear.que(30), t.crear.oculto, t.responder.que("Ana"), t.responder.oculto("Ana")]) assert.match(frase, /\{nombre\}/, idioma);
    // Con los votos ocultos el aviso es otro, y el botón también.
    assert.notEqual(t.crear.que(30), t.crear.oculto);
    assert.notEqual(t.crear.si, t.crear.siOculto);
    assert.notEqual(t.responder.enviar, t.responder.enviarOculto);
    assert.match(t.crear.que(30), /30/, idioma);
  }
});

// Quien lanza un reto puede mover su voto después: el reto dice cuál era entonces, no cuál es hoy.
test("el reto dice que ese era el voto al lanzarlo, en cada idioma y también en su imagen y su vista previa", () => {
  const ALLANZAR: Record<string, RegExp> = {
    en: /when (they|I) made this challenge/, es: /al lanzar este reto/, ja: /このチャレンジを作ったとき/, ko: /이 챌린지를 만들 때/,
    pt: /ao lançar este desafio/, de: /bei(m Erstellen)? dieser Herausforderung/,
  };
  const GUARDA: Record<string, RegExp> = {
    en: /keeps this vote, even if you move yours/, es: /conserva este voto, aunque después muevas el tuyo/, ja: /票を移しても、リンクにはこの票が残ります/,
    ko: /표를 옮겨도 링크에는 이 표가 그대로 남아요/, pt: /guarda este voto, mesmo que você mude o seu/, de: /behält diese Stimme, auch wenn du deine später verschiebst/,
  };
  for (const [idioma, { social: t }] of Object.entries(DICCIONARIOS)) {
    for (const dicho of [t.enlace.voto("Ana"), t.enlace.descripcion("Merlin", "Wizards"), t.enlace.enImagen]) assert.match(dicho, ALLANZAR[idioma], idioma);
    assert.ok(t.enlace.descripcion("Merlin", "Wizards").includes("Merlin") && t.enlace.descripcion("Merlin", "Wizards").includes("Wizards"), idioma);
    // Quien reta lo sabe antes de crear el enlace, con los votos a la vista o escondidos.
    for (const aviso of [t.crear.que(30), t.crear.oculto]) assert.match(aviso, GUARDA[idioma], idioma);
  }
});

test("los días que quedan cuentan el de hoy", () => {
  const ahora = Date.parse("2026-12-27T12:00:00Z");
  assert.equal(diasQueQuedan("2027-01-26T12:00:00Z", ahora), 30);
  assert.equal(diasQueQuedan("2026-12-27T13:00:00Z", ahora), 1);
  assert.equal(diasQueQuedan("2026-12-26T13:00:00Z", ahora), 0);
});

const pendiente = (n: number): Pendiente => ({ code: `abcd2345wxy${"23456789abcd"[n]}`, topic: `t${n}`, apodo: "Ana", hasta: "2027-01-10T00:00:00Z" });

test("el reto que se abrió se recuerda hasta que vence o se contesta", () => {
  const ahora = Date.parse("2027-01-01T00:00:00Z");
  let lista = conPendiente(conPendiente([], pendiente(0)), pendiente(1));
  assert.deepEqual(lista.map((p) => p.topic), ["t1", "t0"]);
  assert.equal(conPendiente(lista, pendiente(0)).length, 2);
  assert.deepEqual(leerPendientes(JSON.stringify(lista), ahora), lista);
  assert.deepEqual(leerPendientes(JSON.stringify(lista), Date.parse("2027-02-01")), []);
  lista = sinPendiente(lista, pendiente(1).code);
  assert.deepEqual(lista.map((p) => p.topic), ["t0"]);
  for (let i = 0; i < 12; i++) lista = conPendiente(lista, pendiente(i));
  assert.equal(lista.length, 10);
});

test("lo guardado que no se entiende se ignora", () => {
  for (const mal of [null, "", "no", "{}", "[null, 3, {}]", '[{"code":"x","topic":"t","apodo":"a","hasta":"2099-01-01"}]']) {
    assert.deepEqual(leerPendientes(mal, 0), [], String(mal));
  }
  for (const mal of [null, "", "no", "[]", '{"r":"x","s":-1}']) assert.deepEqual(leerVistos(mal), {}, String(mal));
});

test("lo nuevo es lo que llegó después de lo último que vio", () => {
  const respuesta = (at: string) => ({ nickname: "Leo", avatar: 1, candidate: "mars", name: "Mars", together: false, at });
  const retos = [
    { answers: [respuesta("2027-01-02T00:00:00Z"), respuesta("2027-01-01T00:00:00Z")] }, { answers: [] }, { answers: [respuesta("2027-01-03T00:00:00Z")] },
  ] as unknown as MiReto[];
  assert.equal(sinVer(retos, 0), 3);
  assert.equal(sinVer(retos, Date.parse("2027-01-01T00:00:00Z")), 2);
  const vistos = anotarVistos({}, "rA", 5);
  assert.deepEqual(anotarVistos(vistos, "rA", 3), { rA: 5 }); // nunca retrocede
  assert.equal(Object.keys(["a", "b", "c", "d", "e", "f"].reduce((v, w) => anotarVistos(v, w, 1), {})).length, 5);
});
