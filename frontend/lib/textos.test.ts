import assert from "node:assert/strict";
import { test } from "node:test";
import { avisoDeTemporada, MARCAS_AJENAS, NAVEGACION, PORTADA, SITIO, textosFijos } from "./textos.ts";

test("ningún texto fijo está vacío ni dice que es provisional", () => {
  const textos = textosFijos();
  assert.ok(textos.length > 25);
  for (const texto of textos) {
    assert.ok(texto.trim().length > 0);
    assert.equal(texto, texto.trim(), `sobran espacios: "${texto}"`);
    assert.doesNotMatch(texto, /provisional|por definir|lorem/i, texto);
  }
});

test("los textos propios no usan marcas registradas de otros", () => {
  const todos = [
    ...textosFijos(),
    avisoDeTemporada(1, "28 feb 2027", 77),
    PORTADA.tendencias.carrusel.notaEnMarcha(11),
    PORTADA.granRanking.total(3, 1),
  ];
  for (const texto of todos) {
    for (const marca of MARCAS_AJENAS) {
      assert.doesNotMatch(texto, new RegExp(`(^|[^\\p{L}])${marca}([^\\p{L}]|$)`, "iu"), `"${marca}" en: ${texto}`);
    }
  }
});

test("el título cabe en un celular y la descripción en un resultado de búsqueda", () => {
  assert.ok(PORTADA.inicio.titulo.length <= 40);
  assert.ok(PORTADA.inicio.entrada.length <= 200);
  assert.ok(SITIO.descripcion.length >= 70 && SITIO.descripcion.length <= 160);
  for (const titulo of [PORTADA.tendencias.titulo, PORTADA.rankings.titulo, PORTADA.pulso.titulo, PORTADA.fiesta.titulo]) {
    assert.ok(titulo.length <= 32, titulo);
  }
});

test("la entrada dice que se explora sin wallet", () => {
  assert.match(PORTADA.inicio.entrada, /no necesitas wallet/);
});

test("los botones dicen lo que hacen y no se repiten", () => {
  const { celebrar, celebrarFuerte } = PORTADA.fiesta;
  assert.match(celebrar, /^Celebrar /);
  assert.match(celebrarFuerte, /^Celebrar /);
  assert.notEqual(celebrar, celebrarFuerte);
  const c = PORTADA.tendencias.carrusel;
  assert.equal(new Set([c.anterior, c.siguiente, c.pausarCarrusel, c.reanudarCarrusel, c.elegir]).size, 5);
});

test("la navegación no repite enlaces ni nombres", () => {
  assert.equal(new Set(NAVEGACION.map((n) => n.href)).size, NAVEGACION.length);
  assert.equal(new Set(NAVEGACION.map((n) => n.texto)).size, NAVEGACION.length);
  for (const n of NAVEGACION) assert.match(n.href, /^\//);
});

test("el aviso de temporada cuida el singular y el último día", () => {
  assert.equal(avisoDeTemporada(1, "28 feb 2027", 77), "Temporada 1 en marcha, hasta el 28 feb 2027. Quedan 77 días para votar.");
  assert.match(avisoDeTemporada(1, "28 feb 2027", 1), /Queda 1 día para votar\.$/);
  assert.doesNotMatch(avisoDeTemporada(1, "28 feb 2027", 1), /Quedan 1/);
  assert.equal(avisoDeTemporada(2, "31 may 2027", 0), "La temporada 2 cierra hoy. Es el último día para votar.");
  assert.match(avisoDeTemporada(3, "31 ago 2027", 1200), /Quedan 1,200 días/);
});

test("los votos se cuentan en singular y en plural", () => {
  assert.equal(PORTADA.rankings.votos(1), "1 voto esta temporada");
  assert.equal(PORTADA.rankings.votos(0, 12), "0 votos esta temporada, 12 en total");
  assert.equal(PORTADA.granRanking.total(1, 1), "1 voto en la temporada 1");
  assert.equal(PORTADA.granRanking.total(5, null), "5 votos");
  assert.equal(PORTADA.tendencias.conVotos(3, 1), "3 votos esta semana, de 1 fan");
  assert.equal(PORTADA.tendencias.conVotos(1, 2), "1 voto esta semana, de 2 fans");
  assert.equal(PORTADA.tendencias.sinVotos(0), "Sin votos esta semana; 0 votos en la temporada");
  assert.equal(PORTADA.tendencias.subio("Ajolote", 3, 1), "Ajolote subió del 3º al 1º");
});
