import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMAS_DE_APOYO, formatoDeMonto, leerMonto } from "../apoyo.ts";
import { textosDeFunciones, textosFijos } from "./comparar.ts";
import { ES } from "./es.ts";
import { DICCIONARIOS, IDIOMAS } from "./index.ts";

// Los textos del botón Apoyar (docs/APOYO.md) en cada idioma. Que no falte
// ninguno y que todos tengan la misma forma ya lo revisa diccionarios.test.ts;
// aquí va lo propio del apoyo: se dice apoyo y no donación, no se promete
// nada a cambio y el apoyo de práctica nunca dice que algo se envió.

// Palabras que el apoyo no usa mientras no lo vea un abogado (docs/APOYO.md).
const PALABRAS_QUE_NO: Record<string, RegExp> = {
  es: /donaci|donativ|\bdona[rs]?\b|inversi|invert|deducible|recompensa|premio/i,
  en: /donat|\bdonor|invest|deductible|reward|prize/i,
  pt: /doaç|\bdoa[rs]?\b|\bdoe\b|investi|dedutível|recompensa|prêmio/i,
  de: /spende|investi|absetzbar|belohnung|\bpreis/i,
  ja: /寄付|寄附|投資|控除|報酬|賞金/,
  ko: /기부|투자|공제|보상|상금/,
};

const forma = FORMAS_DE_APOYO[0];

for (const { codigo } of IDIOMAS) {
  const todos = DICCIONARIOS[codigo];
  const t = todos.apoyo;
  const monto = formatoDeMonto(5_000_000, forma, todos.localidad);
  const textos = [
    ...textosFijos(t), ...textosDeFunciones(t),
    todos.identidad.sonidos.nombres.gracias, todos.identidad.sonidos.gracias,
  ];

  test(`${codigo}: ningún texto del apoyo está vacío ni le sobran espacios`, () => {
    assert.ok(textos.length > 50);
    for (const texto of textos) {
      assert.ok(texto.trim().length > 0);
      assert.equal(texto, texto.trim(), `sobran espacios: "${texto}"`);
    }
  });

  test(`${codigo}: se dice apoyo, no donación ni inversión, y no se promete nada a cambio`, () => {
    assert.ok(PALABRAS_QUE_NO[codigo], `faltan las palabras que no se usan en ${codigo}`);
    for (const texto of textos) assert.doesNotMatch(texto, PALABRAS_QUE_NO[codigo], texto);
  });

  test(`${codigo}: cada frase con monto dice el monto que recibe`, () => {
    assert.equal(monto.endsWith(" XRP"), true);
    for (const frase of [
      t.panel.apoyar(monto), t.problemas.minimo(monto), t.problemas.maximo(monto),
      t.gracias.enviado(monto), t.gracias.dePractica(monto), t.panel.limites(monto, "1 XRP"),
    ]) assert.ok(frase.includes(monto), frase);
    assert.ok(t.panel.limites("0.1 XRP", monto).includes(monto));
    assert.ok(t.panel.campo("XRP").includes("XRP"));
  });

  test(`${codigo}: el apoyo de práctica no dice lo mismo que el apoyo enviado`, () => {
    assert.notEqual(t.gracias.enviado(monto), t.gracias.dePractica(monto));
    assert.notEqual(t.panel.dePractica, t.panel.deTestnet);
    assert.notEqual(t.firma.conPractica, t.firma.preparando);
  });

  test(`${codigo}: el ejemplo del aviso de formato es un monto que el campo acepta`, () => {
    const ejemplo = /\d+[.,]\d+/.exec(t.problemas.formato)?.[0] ?? "";
    assert.notEqual(ejemplo, "", t.problemas.formato);
    assert.deepEqual(leerMonto(ejemplo, forma), { ok: true, unidades: 2_500_000 });
    // El ejemplo se escribe como los montos de ese idioma: "2.5" o "2,5".
    assert.equal(`${ejemplo} XRP`, formatoDeMonto(2_500_000, forma, todos.localidad));
  });

  test(`${codigo}: los botones son cortos y la página cabe en un resultado de búsqueda`, () => {
    assert.ok(t.boton.length <= 14, `cabe en la cabecera de un celular: ${t.boton}`);
    for (const boton of [t.panel.conectar, t.panel.conectarPractica, t.firma.abrir, t.gracias.otraVez, t.gracias.volver]) {
      assert.ok(boton.length <= 32, boton);
    }
    assert.ok(t.pagina.titulo.length <= 40, t.pagina.titulo);
    // El japonés y el coreano dicen lo mismo con menos caracteres.
    const minimo = codigo === "ja" || codigo === "ko" ? 35 : 70;
    assert.ok(t.pagina.descripcion.length >= minimo && t.pagina.descripcion.length <= 160, t.pagina.descripcion);
  });

  test(`${codigo}: lo que hay que saber son cuatro puntos distintos`, () => {
    assert.equal(t.saber.puntos.length, 4);
    assert.equal(new Set(t.saber.puntos.map((p) => p.titulo)).size, 4);
    assert.equal(new Set(t.saber.puntos.map((p) => p.texto)).size, 4);
  });
}

// El español es el diccionario de origen: aquí se revisa lo que dice.
const A = ES.apoyo;

test("la página dice lo esencial: voluntario, sin ventajas, público, sin vuelta atrás y de prueba", () => {
  assert.match(A.pagina.entrada, /voluntario/);
  assert.match(A.pagina.entrada, /no compra votos ni ventajas/);
  const puntos = A.saber.puntos.map((p) => `${p.titulo}. ${p.texto}`).join(" ");
  assert.match(puntos, /no da votos, lugares ni ventajas/);
  assert.match(puntos, /público/);
  assert.match(puntos, /no se puede deshacer/);
  assert.match(puntos, /no vale dinero/);
});

test("el apoyo de práctica nunca dice que algo se envió", () => {
  assert.match(A.panel.dePractica, /no se envía nada/);
  assert.match(A.gracias.dePractica("5 XRP"), /no se envió nada/);
  assert.match(A.gracias.enviado("5 XRP"), /5 XRP/);
});

test("los mensajes del monto dicen qué hacer", () => {
  assert.equal(A.panel.apoyar("5 XRP"), "Apoyar con 5 XRP");
  assert.equal(A.problemas.minimo("0.1 XRP"), "El apoyo más chico es de 0.1 XRP.");
  assert.equal(A.problemas.maximo("1,000 XRP"), "El apoyo más grande es de 1,000 XRP.");
  assert.equal(A.panel.limites("0.1 XRP", "1,000 XRP"), "Entre 0.1 XRP y 1,000 XRP.");
});
