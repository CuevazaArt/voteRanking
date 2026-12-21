import assert from "node:assert/strict";
import { test } from "node:test";
import { FORUM_CODES, LOG_ACTIONS, REPORT_REASONS } from "../forum.ts";
import { IMAGENES } from "../imagenes.ts";
import { REJECTIONS } from "../vote.ts";
import { diferencias, textosDeFunciones, textosFijos } from "./comparar.ts";
import { ES } from "./es.ts";
import { DICCIONARIOS, IDIOMAS, MARCAS_AJENAS, textos } from "./index.ts";

// Cada idioma debe decir lo mismo que el español (es.ts, el diccionario de
// origen), con sus propias palabras: mismas claves, mismas {marcas} y mismas
// funciones. Las traducciones son borradores; estas pruebas no juzgan si
// suenan bien, solo que no falte ni se rompa nada.

const todosLosTextos = (codigo: string) => {
  const t = textos(codigo);
  return [...textosFijos(t), ...textosDeFunciones(t)];
};

test("hay un diccionario por cada idioma del botón, con su localidad", () => {
  assert.deepEqual(Object.keys(DICCIONARIOS).sort(), IDIOMAS.map((i) => i.codigo).sort());
  for (const { codigo, localidad } of IDIOMAS) assert.equal(DICCIONARIOS[codigo].localidad, localidad);
  // Un idioma desconocido cae en el de partida: el inglés.
  assert.equal(textos("xx"), DICCIONARIOS.en);
  assert.equal(textos(undefined), DICCIONARIOS.en);
});

for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo];

  test(`${codigo}: tiene la misma forma que el español`, () => {
    assert.deepEqual(diferencias(ES, t), []);
  });

  test(`${codigo}: ningún texto está roto ni usa marcas de otros`, () => {
    const todos = todosLosTextos(codigo);
    assert.ok(todos.length > 900);
    for (const texto of todos) {
      assert.doesNotMatch(texto, /undefined|NaN|\[object|[Ll]orem/, texto);
      for (const marca of MARCAS_AJENAS) {
        assert.doesNotMatch(texto, new RegExp(`(^|[^\\p{L}])${marca}([^\\p{L}]|$)`, "iu"), `"${marca}" en: ${texto}`);
      }
    }
  });

  test(`${codigo}: el título cabe en un celular y la descripción en un resultado de búsqueda`, () => {
    const p = t.portada;
    // El lema en español mide 41; navegador/compartir.test.ts cuenta sus renglones en un celular de 320 px.
    assert.ok(p.inicio.titulo.length <= 42, p.inicio.titulo);
    assert.ok(p.inicio.entrada.length <= 200, p.inicio.entrada);
    // El japonés y el coreano dicen lo mismo con menos caracteres.
    const minimo = codigo === "ja" || codigo === "ko" ? 35 : 70;
    assert.ok(t.sitio.descripcion.length >= minimo && t.sitio.descripcion.length <= 160, t.sitio.descripcion);
    for (const titulo of [p.tendencias.titulo, p.rankings.titulo, p.pulso.titulo, p.fiesta.titulo]) {
      assert.ok(titulo.length <= 32, titulo);
    }
  });

  test(`${codigo}: la navegación y los botones del carrusel no repiten nombres`, () => {
    const nav = Object.values(t.cabecera.navegacion);
    assert.equal(new Set(nav).size, nav.length);
    const c = t.portada.tendencias.carrusel;
    assert.equal(new Set([c.anterior, c.siguiente, c.pausarCarrusel, c.reanudarCarrusel, c.elegir]).size, 5);
    assert.notEqual(t.portada.fiesta.celebrar, t.portada.fiesta.celebrarFuerte);
  });

  test(`${codigo}: los botones de sonido y animaciones caben en la cabecera y se distinguen`, () => {
    const c = t.cabecera;
    // Las dos palabras que se ven junto a los dibujos son cortas.
    for (const palabra of [c.sonido, c.animaciones]) assert.ok(palabra.length <= 12, palabra);
    assert.notEqual(c.sonido, c.animaciones);
    // El nombre que oye un lector de pantalla contiene la palabra que se ve (WCAG 2.5.3).
    for (const accion of [c.pausarAnimaciones, c.reanudarAnimaciones]) {
      assert.ok(accion.toLowerCase().includes(c.animaciones.toLowerCase()), accion);
    }
    // Cada estado y cada acción se dicen distinto, y los letreros son cortos.
    const frases = [
      c.encenderSonido, c.apagarSonido, c.sonidoEncendido, c.sonidoApagado,
      c.pausarAnimaciones, c.reanudarAnimaciones, c.animacionesEnPausa, c.animacionesEnMarcha, c.ambiente,
    ];
    assert.equal(new Set(frases).size, frases.length);
    for (const letrero of [c.sonidoEncendido, c.sonidoApagado, c.animacionesEnPausa, c.animacionesEnMarcha]) {
      assert.ok(letrero.length <= 28, letrero);
    }
  });

  test(`${codigo}: hay frase para cada código que llega del lector y del foro`, () => {
    for (const motivo of REJECTIONS) assert.ok(t.voto.rechazos[motivo], motivo);
    for (const motivo of REPORT_REASONS) assert.ok(t.foro.motivos[motivo], motivo);
    const acciones: Record<string, string> = t.moderacion.registro.acciones;
    for (const accion of LOG_ACTIONS) assert.match(acciones[accion] ?? "", /\{que\}/, accion);
    // El servidor del foro contesta en inglés, el idioma base: cada idioma trae su propia frase.
    for (const code of FORUM_CODES) assert.ok(Object.hasOwn(t.foro.errores, code) && t.foro.errores[code], code);
  });

  test(`${codigo}: cada dibujo propio tiene su descripción`, () => {
    const dibujos: Record<string, string> = t.dibujos;
    for (const slug of Object.keys(IMAGENES)) assert.ok(dibujos[slug], slug);
    // Y su nombre en /identidad, en el idioma de la página.
    const nombres: Record<string, string> = t.identidad.nombres;
    for (const slug of Object.keys(IMAGENES)) assert.ok(nombres[slug], slug);
  });
}

test("los demás idiomas no se quedaron con frases en español", () => {
  const delEspanol = new Set(textosFijos(ES).filter((texto) => texto.length > 25));
  for (const { codigo } of IDIOMAS) {
    if (codigo === "es") continue;
    for (const texto of textosFijos(DICCIONARIOS[codigo])) assert.ok(!delEspanol.has(texto), `${codigo}: ${texto}`);
  }
});

test("cada idioma cuenta los votos y los lugares a su manera", () => {
  const { en, es, ja, ko, pt, de } = DICCIONARIOS;
  assert.deepEqual([en.comun.votos(1), en.comun.votos(2), en.comun.votos(1200)], ["1 vote", "2 votes", "1,200 votes"]);
  assert.deepEqual([es.comun.votos(1), es.comun.votos(2)], ["1 voto", "2 votos"]);
  assert.deepEqual([pt.comun.votos(1), pt.comun.votos(2)], ["1 voto", "2 votos"]);
  assert.deepEqual([de.comun.votos(1), de.comun.votos(2), de.comun.votos(1200)], ["1 Stimme", "2 Stimmen", "1.200 Stimmen"]);
  assert.deepEqual([ja.comun.votos(1), ja.comun.votos(2)], ["1票", "2票"]);
  assert.deepEqual([ko.comun.votos(1), ko.comun.votos(2)], ["1표", "2표"]);
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(en.comun.lugar),
    ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th"]);
  assert.deepEqual([es.comun.lugar(3), pt.comun.lugar(3), de.comun.lugar(3), ja.comun.lugar(3), ko.comun.lugar(3)],
    ["3º", "3º", "3.", "3位", "3위"]);
});

test("español: la entrada dice que se explora sin wallet", () => {
  assert.match(ES.portada.inicio.entrada, /no necesitas wallet/);
});

test("español: los botones dicen lo que hacen", () => {
  assert.match(ES.portada.fiesta.celebrar, /^Celebrar /);
  assert.match(ES.portada.fiesta.celebrarFuerte, /^Celebrar /);
});

test("español: el aviso de temporada cuida el singular y el último día", () => {
  const aviso = ES.portada.temporada;
  assert.equal(aviso(1, "28 feb 2027", 77), "Temporada 1 en marcha, hasta el 28 feb 2027. Quedan 77 días para votar.");
  assert.match(aviso(1, "28 feb 2027", 1), /Queda 1 día para votar\.$/);
  assert.doesNotMatch(aviso(1, "28 feb 2027", 1), /Quedan 1/);
  assert.equal(aviso(2, "31 may 2027", 0), "La temporada 2 cierra hoy. Es el último día para votar.");
  assert.match(aviso(3, "31 ago 2027", 1200), /Quedan 1,200 días/);
});

test("español: los votos se cuentan en singular y en plural", () => {
  const p = ES.portada;
  assert.equal(p.rankings.votos(1), "1 voto esta temporada");
  assert.equal(p.rankings.votos(0, 12), "0 votos esta temporada, 12 en total");
  assert.equal(p.granRanking.total(1, 1), "1 voto en la temporada 1");
  assert.equal(p.granRanking.total(5, null), "5 votos");
  assert.equal(p.tendencias.conVotos(3, 1), "3 votos esta semana, de 1 fan");
  assert.equal(p.tendencias.conVotos(1, 2), "1 voto esta semana, de 2 fans");
  assert.equal(p.tendencias.sinVotos(0), "Sin votos esta semana; 0 votos en la temporada");
  assert.equal(p.tendencias.subio("Ajolote", 3, 1), "Ajolote subió del 3º al 1º");
});

test("el comparador avisa de lo que falta, lo que sobra y lo que no cuadra", () => {
  const origen = {
    saludo: "Hola {nombre}",
    cuenta: (n: number) => `${n} votos`,
    lista: ["a", "b"],
    dentro: { boton: "Votar" },
  };
  assert.deepEqual(diferencias(origen, origen), []);
  assert.deepEqual(diferencias(origen, { ...origen, saludo: "Hello" }), ["saludo: las marcas no coinciden (nombre / ninguna)"]);
  assert.deepEqual(diferencias(origen, { ...origen, saludo: " " }), ["saludo: está vacío"]);
  assert.deepEqual(diferencias(origen, { ...origen, cuenta: (n: number, m: number) => `${n}${m}` }),
    ["cuenta: recibe 2 datos y debería recibir 1"]);
  assert.deepEqual(diferencias(origen, { ...origen, lista: ["a"] }), ["lista: tiene 1 elementos y debería tener 2"]);
  assert.deepEqual(diferencias(origen, { ...origen, dentro: {} }), ["dentro.boton: falta"]);
  assert.deepEqual(diferencias(origen, { ...origen, dentro: { boton: "Vote", otro: "x" } }), ["dentro.otro: sobra"]);
  assert.deepEqual(diferencias(origen, { ...origen, dentro: "Vote" }), ["dentro: debería ser object"]);
  assert.match(diferencias(origen, { ...origen, cuenta: (n: number) => (n === 1 ? "" : `${n} votes`) }).join("\n"), /cuenta con 1: está vacío/);
});

// WCAG 2.5.3: el nombre que oye el lector de pantalla en el botón de votar
// (votarPor) contiene la palabra que se ve en el botón (votar).
test("el botón de votar se nombra con la palabra que se ve", () => {
  for (const { codigo } of IDIOMAS) {
    const mesa = DICCIONARIOS[codigo].voto.mesa;
    const oido = mesa.votarPor("Merlín").toLocaleLowerCase(codigo);
    assert.ok(oido.includes(mesa.votar.toLocaleLowerCase(codigo)), `${codigo}: "${mesa.votarPor("Merlín")}" no contiene "${mesa.votar}"`);
  }
});

// La base guarda el nombre de cada clase de nodo en español; el buscador lo
// dice con el diccionario. Cada clase que puede salir de la base necesita su
// palabra en cada idioma.
test("cada clase de nodo tiene nombre en cada idioma", () => {
  const clases = ["comunidad", "categoria", "clase", "tipo", "candidato", "dimension", "region"];
  for (const { codigo } of IDIOMAS) {
    const tipos: Record<string, string> = textos(codigo).red.tipos;
    for (const clase of clases) {
      assert.ok(tipos[clase]?.trim(), `${codigo}: falta red.tipos.${clase}`);
    }
  }
});
