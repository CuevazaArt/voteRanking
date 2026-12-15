import assert from "node:assert/strict";
import { test } from "node:test";
import { MARCAS_AJENAS } from "./textos.ts";
import { APOYO, textosDeApoyo } from "./textos-apoyo.ts";

const conMonto = [
  APOYO.panel.campo("XRP"), APOYO.panel.limites("0.1 XRP", "1,000 XRP"), APOYO.panel.apoyar("5 XRP"),
  APOYO.problemas.minimo("0.1 XRP"), APOYO.problemas.maximo("1,000 XRP"),
  APOYO.gracias.enviado("5 XRP"), APOYO.gracias.dePractica("5 XRP"),
];

test("ningún texto del apoyo está vacío ni dice que es provisional", () => {
  const textos = [...textosDeApoyo(), ...conMonto];
  assert.ok(textos.length > 40);
  for (const texto of textos) {
    assert.ok(texto.trim().length > 0);
    assert.equal(texto, texto.trim(), `sobran espacios: "${texto}"`);
    assert.doesNotMatch(texto, /provisional|por definir|lorem|undefined/i, texto);
  }
});

test("los textos del apoyo no usan marcas registradas de otros", () => {
  for (const texto of [...textosDeApoyo(), ...conMonto]) {
    for (const marca of MARCAS_AJENAS) {
      assert.doesNotMatch(texto, new RegExp(`(^|[^\\p{L}])${marca}([^\\p{L}]|$)`, "iu"), `"${marca}" en: ${texto}`);
    }
  }
});

test("se dice apoyo, no donación ni inversión, y no se promete nada a cambio", () => {
  for (const texto of [...textosDeApoyo(), ...conMonto]) {
    assert.doesNotMatch(texto, /donaci|donativ|\bdona[rs]?\b|inversi|invert|deducible|recompensa|premio/i, texto);
  }
});

test("la página dice lo esencial: voluntario, sin ventajas, público, sin vuelta atrás y de prueba", () => {
  assert.match(APOYO.pagina.entrada, /voluntario/);
  assert.match(APOYO.pagina.entrada, /no compra votos ni ventajas/);
  const puntos = APOYO.saber.puntos.map((p) => `${p.titulo}. ${p.texto}`).join(" ");
  assert.match(puntos, /no da votos, lugares ni ventajas/);
  assert.match(puntos, /público/);
  assert.match(puntos, /no se puede deshacer/);
  assert.match(puntos, /no vale dinero/);
  assert.equal(new Set(APOYO.saber.puntos.map((p) => p.titulo)).size, APOYO.saber.puntos.length);
});

test("el apoyo de práctica nunca dice que algo se envió", () => {
  assert.match(APOYO.panel.dePractica, /no se envía nada/);
  assert.match(APOYO.gracias.dePractica("5 XRP"), /no se envió nada/);
  assert.match(APOYO.gracias.enviado("5 XRP"), /5 XRP/);
  assert.notEqual(APOYO.gracias.enviado("5 XRP"), APOYO.gracias.dePractica("5 XRP"));
});

test("los botones son cortos y dicen lo que hacen", () => {
  assert.ok(APOYO.boton.length <= 10, "cabe en la cabecera de un celular");
  assert.equal(APOYO.panel.apoyar("5 XRP"), "Apoyar con 5 XRP");
  for (const boton of [APOYO.panel.conectar, APOYO.panel.conectarPractica, APOYO.firma.abrir, APOYO.gracias.otraVez, APOYO.gracias.volver]) {
    assert.ok(boton.length <= 32, boton);
  }
  assert.ok(APOYO.pagina.titulo.length <= 40);
  assert.ok(APOYO.pagina.descripcion.length >= 70 && APOYO.pagina.descripcion.length <= 160);
});

test("los mensajes de error dicen qué hacer", () => {
  assert.match(APOYO.problemas.formato, /2\.5/);
  assert.equal(APOYO.problemas.minimo("0.1 XRP"), "El apoyo más chico es de 0.1 XRP.");
  assert.equal(APOYO.problemas.maximo("1,000 XRP"), "El apoyo más grande es de 1,000 XRP.");
  assert.equal(APOYO.panel.limites("0.1 XRP", "1,000 XRP"), "Entre 0.1 XRP y 1,000 XRP.");
});
