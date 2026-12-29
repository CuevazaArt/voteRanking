import assert from "node:assert/strict";
import { test } from "node:test";
import { FORUM_CODES, LOG_ACTIONS, REPORT_REASONS } from "../forum.ts";
import { CATEGORIAS, IMAGENES } from "../imagenes.ts";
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
    for (const titulo of [p.tendencias.titulo, p.topics.titulo, p.pulso.titulo, p.fiesta.titulo]) {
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
    for (const slug of [...Object.keys(IMAGENES), ...Object.keys(CATEGORIAS)]) assert.ok(dibujos[slug], slug);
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
    ["3.º", "3º", "3.", "3位", "3위"]);
});

test("español: la entrada dice que se explora sin wallet", () => {
  assert.match(ES.portada.inicio.entrada, /no necesitas wallet/);
});

test("español: los botones dicen lo que hacen", () => {
  assert.match(ES.portada.fiesta.celebrar, /^Celebrar /);
  assert.match(ES.portada.fiesta.celebrarFuerte, /^Celebrar /);
});

test("español: la cuenta del cierre se lee de corrido y cuida el singular", () => {
  const c = ES.cierre;
  assert.equal(c.faltan(1, ES.tiempo.dias(69)), "La temporada 1 cierra en 69 días");
  assert.equal(c.faltan(1, c.y(ES.tiempo.dias(1), ES.tiempo.horas(1))), "La temporada 1 cierra en 1 día y 1 hora");
  assert.equal(c.porVotar(12), "12 temas todavía esperan tu voto.");
  assert.equal(c.porVotar(1), "1 tema todavía espera tu voto.");
});

test("español: los votos se cuentan en singular y en plural", () => {
  const p = ES.portada;
  assert.equal(p.topics.votos(1), "1 voto esta temporada");
  assert.equal(p.topics.votos(0, 12), "0 votos esta temporada, 12 en total");
  assert.equal(p.granRanking.total(1, 1), "1 voto en la temporada 1");
  assert.equal(p.granRanking.total(5, null), "5 votos");
  assert.equal(p.tendencias.conVotos(3, 1), "3 votos esta semana, de 1 fan");
  assert.equal(p.tendencias.conVotos(1, 2), "1 voto esta semana, de 2 fans");
  assert.equal(p.tendencias.sinVotos(0), "Sin votos esta semana; 0 votos en la temporada");
  assert.equal(p.tendencias.subio("Ajolote", 3, 1), "Ajolote subió del 3.º al 1.º");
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

// Decisión del 24 de diciembre de 2026: se queda Trove. Es un nombre propio: no se traduce.
test("Trove se llama igual en los seis idiomas, y sus botones dicen lo que se ve", () => {
  for (const { codigo } of IDIOMAS) {
    const { trove, permanencia } = DICCIONARIOS[codigo];
    assert.equal(trove.nombre, "Trove", codigo);
    assert.ok(trove.abrir.startsWith(trove.nombre), `${codigo}: ${trove.abrir}`);
    assert.ok(permanencia.siguiente.misVotos.includes(trove.nombre), `${codigo}: ${permanencia.siguiente.misVotos}`);
    // Las cuatro pestañas caben de dos en dos en un celular de 320 px.
    for (const pestana of Object.values(trove.pestanas)) assert.ok(pestana.length <= 12, `${codigo}: ${pestana}`);
    assert.equal(new Set(Object.values(trove.pestanas)).size, 4, codigo);
  }
});

// La base guarda el nombre de cada clase de nodo en español; el buscador lo
// dice con el diccionario. Cada clase que puede salir de la base necesita su
// palabra en cada idioma.
test("cada clase de nodo tiene nombre en cada idioma", () => {
  const clases = ["galaxy", "category", "class", "type", "candidate", "dimension", "region"];
  for (const { codigo } of IDIOMAS) {
    const tipos: Record<string, string> = textos(codigo).red.tipos;
    for (const clase of clases) {
      assert.ok(tipos[clase]?.trim(), `${codigo}: falta red.tipos.${clase}`);
    }
  }
});

// Punto 21 de la revisión de la alpha (docs/BIENVENIDA.md): el voto de cada
// wallet ya no se llama "gratis" en ningún idioma, y los votos extra son el
// Empujón. Las palabras que hablan del precio de otra cosa (Xaman, el XRP de
// prueba) no pasan por aquí. La única excepción es la frase que el español usa desde
// el 28 de diciembre de 2026: "Votar es gratis", en lugar de "Tu voto no tiene precio".
test("el voto no se llama gratis ni pagado en ningún idioma", () => {
  const GRATIS: Record<string, RegExp> = {
    en: /\bfree\b|paid vote/i, es: /gratis|votos? pagados?/i, pt: /grátis|gratuito|votos? pagos?/i,
    de: /gratis|kostenlos|bezahl-?stimme/i, ja: /無料|有料票/, ko: /무료|유료 표/,
  };
  const EMPUJON: Record<string, RegExp> = { en: /boost/i, es: /empuj/i, pt: /empurr/i, de: /sch[uü]b/i, ja: /ひと押し/, ko: /밀어주기/ };
  for (const { codigo } of IDIOMAS) {
    const t = DICCIONARIOS[codigo];
    const { mesa, hoja, rechazos } = t.voto;
    const delVoto = [
      t.cierre.teEspera, t.cierre.porVotar(1), t.cierre.porVotar(2),
      mesa.sinWallet, mesa.sinVotar, mesa.gratisCon(true, "x"), mesa.gratisCon(false, "x"), mesa.tuVotoGratis,
      mesa.pagados(2, 10, "x"), mesa.pagados(0, 10, "x"), mesa.reglas("x", 10, ["a", "b"]), mesa.freno,
      hoja.hecho.movido("a", "b"), hoja.hecho.pagado("a"), hoja.hecho.gratis("a", "x"),
      hoja.opciones.gratis("a"), hoja.opciones.mover, ...Object.values(hoja.estado).filter((x) => typeof x === "string"),
      hoja.estado.mover(true, "x"), hoja.estado.mover(false, "x"), hoja.estado.empujones(2, 10), hoja.estado.defender("a"),
      ...Object.values(t.permanencia.misVotos.faltan).filter((x) => typeof x === "string"),
      hoja.opciones.pagado("x"), hoja.opciones.pagadoNota(2, 10, "a"), hoja.opciones.pagadoTope(10),
      rechazos.same_candidate, rechazos.cooldown, rechazos.paid_cap,
      t.topic.empujones.titulo, t.topic.empujones.nota, mesa.empujonesTuyos(2), hoja.hecho.empujones(3), hoja.titulo.empujon,
      t.topic.grafica.columnas.pagados, t.paradigma.tope(10), t.paradigma.freno, t.voto.gratis,
    ];
    for (const texto of delVoto) assert.doesNotMatch(texto.replace("Votar es gratis", ""), GRATIS[codigo], `${codigo}: ${texto}`);
    // Los votos extra llevan el nombre decidido.
    for (const texto of [hoja.opciones.pagado("x"), hoja.hecho.pagado("a"), t.topic.empujones.titulo, rechazos.paid_cap,
      mesa.empujonesTuyos(1), mesa.empujonesTuyos(2), hoja.hecho.empujones(1), hoja.titulo.empujon, hoja.hecho.selloEmpujon,
      hoja.estado.extra, hoja.estado.sinUsar, hoja.estado.empujones(1, 10)]) {
      assert.match(texto, EMPUJON[codigo], `${codigo}: ${texto}`);
    }
  }
});

// El orden oficial sale solo de los votos gratis (27 de diciembre de 2026): se
// dice donde se compra un Empujón, antes de firmar, y junto a su tabla.
test("cada idioma dice que un Empujón no cambia el ranking", () => {
  const NO_CAMBIA: Record<string, RegExp> = {
    en: /(don't|doesn't) change the ranking/, es: /no cambian? el ranking/, pt: /não mudam? o ranking/,
    de: /änder(t|n) das Ranking nicht/, ja: /順位は変わりません/, ko: /순위는 바뀌지 않/,
  };
  for (const { codigo } of IDIOMAS) {
    const t = DICCIONARIOS[codigo];
    const { mesa, hoja } = t.voto;
    for (const texto of [hoja.estado.extra, hoja.estado.sinUsar, hoja.hecho.pagado("a"), mesa.reglas("x", 10, ["a", "b"]), t.topic.empujones.nota]) {
      assert.match(texto, NO_CAMBIA[codigo], `${codigo}: ${texto}`);
    }
    assert.match(JSON.stringify(t.guia), NO_CAMBIA[codigo], codigo);
    assert.match(hoja.hecho.empujones(2), /\{nombre\}.*\{empujones\}/, codigo);
  }
});

// Lo visto el 24 de diciembre de 2026: la hoja ofrecía un Empujón sin
// decir antes que el voto ya estaba con otro candidato.
test("el estado del voto dice con quién está y cuándo se puede mover", () => {
  for (const { codigo } of IDIOMAS) {
    const { estado } = DICCIONARIOS[codigo].voto.hoja;
    assert.match(estado.usado, /\{nombre\}/, codigo);
    assert.ok(estado.mover(false, "5 días").includes("5 días"), codigo);
    assert.notEqual(estado.mover(true, "x"), estado.mover(false, "x"), codigo);
    assert.match(estado.defender("Merlin"), /\{enlace:[^}]*Merlin[^}]*\}/, codigo);
    const { vistas, jurado } = DICCIONARIOS[codigo].permanencia.misVotos;
    // Los dos botones caben lado a lado en un celular, con su número.
    for (const boton of [vistas.votados, vistas.porVotar]) assert.ok(boton.length <= 16, `${codigo}: ${boton}`);
    assert.equal(jurado.consejos.length, 3, codigo);
  }
});

// La bienvenida de la portada y la elección sin wallet (docs/BIENVENIDA.md).
test("la bienvenida tiene sus tres pasos y cuatro razones, y la elección dice que todavía no cuenta", () => {
  for (const { codigo } of IDIOMAS) {
    const t = DICCIONARIOS[codigo];
    const b = t.portada.bienvenida;
    assert.equal(b.pasos.lista.length, 3, codigo);
    assert.equal(b.razones.lista.length, 4, codigo);
    // El titular y los títulos cortos caben en un celular.
    assert.ok(b.titulo.length <= 60, `${codigo}: ${b.titulo}`);
    for (const { titulo } of [...b.pasos.lista, ...b.razones.lista]) assert.ok(titulo.length <= 26, `${codigo}: ${titulo}`);
    for (const boton of [b.elegir, b.wallet, b.hacerContar, t.voto.mesa.hacerContar]) assert.ok(boton.length <= 30, `${codigo}: ${boton}`);
    // Abrir y plegar se dicen distinto.
    assert.notEqual(b.ocultar, b.mostrar);
    // La elección sin wallet no se confunde con el voto que sí cuenta.
    assert.notEqual(t.voto.mesa.tuEleccion, t.voto.mesa.tuVotoGratis);
    assert.match(b.enEspera("x"), /\{nombre\}/);
    assert.match(t.voto.mesa.eleccionEnEspera, /\{nombre\}/);
    assert.ok(t.voto.hoja.conectar.elegido("Merlin").includes("Merlin"), codigo);
    // El dibujo de la guía nombra al candidato del ejemplo.
    assert.ok(t.guia.diagrama.yoVoto("Merlin").includes("Merlin"), codigo);
  }
  assert.match(DICCIONARIOS.en.voto.hoja.conectar.sinContar, /^Not counted yet\./);
  assert.match(DICCIONARIOS.es.voto.hoja.conectar.sinContar, /^Todavía no cuenta\./);
});
