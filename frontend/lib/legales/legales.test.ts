import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { diferencias, textosFijos } from "../i18n/comparar.ts";
import { CODIGOS, IDIOMAS } from "../i18n/idiomas.ts";
import { partes } from "../i18n/rico.ts";
import { EN } from "./en.ts";
import { ES } from "./es.ts";
import { ANCLA_DE_CONTENIDO, LEGALES, MARCAS_LEGALES, RUTAS_LEGALES, textosLegales } from "./index.ts";

// Soporte, términos y privacidad (docs/LEGALES.md). Las traducciones son
// borradores y los textos legales esperan a un abogado: estas pruebas no
// juzgan si suenan bien, solo que no falte, sobre ni se rompa nada.

const CON_TEXTO: readonly string[] = MARCAS_LEGALES.conTexto;
const SIN_TEXTO: readonly string[] = MARCAS_LEGALES.sinTexto;

test("hay textos legales para cada idioma del botón", () => {
  assert.deepEqual(Object.keys(LEGALES).sort(), IDIOMAS.map((i) => i.codigo).sort());
  // Un idioma desconocido cae en el de partida: el inglés.
  assert.equal(textosLegales("xx"), LEGALES.en);
  assert.equal(textosLegales(undefined), LEGALES.en);
});

test("las tres direcciones son las que van en la consola de Xaman", () => {
  assert.deepEqual(RUTAS_LEGALES, { soporte: "/help", terminos: "/terms", privacidad: "/privacy" });
});

for (const { codigo } of IDIOMAS) {
  const t = LEGALES[codigo];
  const todos = textosFijos(t);

  test(`${codigo}: tiene la misma forma que el español`, () => {
    assert.deepEqual(diferencias(ES, t), []);
  });

  test(`${codigo}: solo usa marcas que las páginas saben poner`, () => {
    for (const texto of todos) {
      for (const p of partes(texto)) {
        if (!("clave" in p)) continue;
        if (p.texto === undefined) assert.ok(SIN_TEXTO.includes(p.clave), `{${p.clave}} sin texto en: ${texto}`);
        else assert.ok(CON_TEXTO.includes(p.clave) && p.texto.trim(), `{${p.clave}:…} en: ${texto}`);
      }
      // Ninguna llave suelta: una marca mal cerrada se vería tal cual en la página.
      const sinMarcas = partes(texto).map((p) => ("clave" in p ? "" : p.texto)).join("");
      assert.doesNotMatch(sinMarcas, /[{}]/, texto);
    }
  });

  test(`${codigo}: ningún texto está vacío, roto o con datos que no van`, () => {
    assert.ok(todos.length > 100);
    for (const texto of todos) {
      if (texto === t.aviso.traduccion && codigo === "es") continue;
      assert.ok(texto.trim(), "texto vacío");
      assert.doesNotMatch(texto, /undefined|NaN|\[object|[Ll]orem/, texto);
      // Ningún correo: el del proyecto no va en el repositorio público.
      assert.doesNotMatch(texto, /@|protonmail|gmail/i, texto);
      // Los pendientes se dicen con palabras, no con [corchetes] de borrador.
      assert.doesNotMatch(texto, /\[|\]/, texto);
      // Ni rutas del repositorio.
      assert.doesNotMatch(texto, /docs\/|\.md\b/, texto);
    }
  });

  test(`${codigo}: títulos y descripciones caben donde van`, () => {
    const minimo = codigo === "ja" || codigo === "ko" ? 35 : 70;
    for (const pagina of [t.soporte, t.terminos, t.privacidad]) {
      assert.ok(pagina.titulo.length <= 40, pagina.titulo);
      assert.ok(pagina.descripcion.length >= minimo && pagina.descripcion.length <= 200, pagina.descripcion);
      assert.ok(pagina.dibujo.length >= 20, pagina.dibujo);
    }
    for (const enlace of Object.values(t.enlaces)) assert.ok(enlace.length <= 24, enlace);
    assert.equal(new Set(Object.values(t.enlaces)).size, 3);
  });

  test(`${codigo}: los apartados de cada página no repiten título`, () => {
    for (const lista of [t.soporte.secciones, t.terminos.secciones, t.terminos.contenido.secciones, t.terminos.sorteo.secciones, t.privacidad.secciones]) {
      const titulos = lista.map((s) => s.titulo);
      assert.equal(new Set(titulos).size, titulos.length);
      for (const s of lista) assert.ok(s.parrafos.length + s.puntos.length > 0, s.titulo);
    }
  });

  test(`${codigo}: el aviso de versión provisional dice que es borrador`, () => {
    assert.ok(t.aviso.titulo.trim() && t.aviso.texto.length > 60 && t.aviso.fecha.includes("2027"));
    // En español no hace falta decir que es traducción; en los demás sí.
    if (codigo === "es") assert.equal(t.aviso.traduccion, "");
    else assert.ok(t.aviso.traduccion.length > 20, t.aviso.traduccion);
  });
}

// El aviso de privacidad dice hechos: si un idioma cambia un número o se le cae
// un proveedor, ese idioma estaría diciendo otra cosa.
const PROVEEDORES = ["XRP Ledger", "Vercel", "Render", "Neon", "GitHub", "Xaman", "Anthropic"];
for (const codigo of CODIGOS) {
  test(`${codigo}: el aviso de privacidad da los mismos plazos, edades y proveedores en cada apartado`, () => {
    const t = LEGALES[codigo].privacidad;
    assert.ok(t.fecha.includes("2026"));
    t.secciones.forEach((s, i) => {
      const cifras = (texto: string) => [...texto.matchAll(/\d+/g)].map((m) => m[0]).filter((n) => Number(n) >= 13).sort();
      const [suyo, espanol] = [s, ES.privacidad.secciones[i]].map((x) => textosFijos(x).join(" "));
      assert.deepEqual([...new Set(cifras(suyo))], [...new Set(cifras(espanol))], s.titulo);
      for (const p of PROVEEDORES) assert.equal(suyo.includes(p), espanol.includes(p), `${p} en: ${s.titulo}`);
    });
  });
}

// Lo que pidió el dueño del proyecto al abrir más wallets (2 de enero de 2027): que los términos digan que
// son de otros, y que todo puede cambiar. Sin lista de wallets: así sigue siendo cierto con una más o una menos.
for (const codigo of CODIGOS) {
  test(`${codigo}: los términos dicen que las wallets son de terceros, sin nombrar cuáles están abiertas`, () => {
    const secciones = LEGALES[codigo].terminos.secciones;
    const i = ES.terminos.secciones.findIndex((s) => s.titulo === "3 bis. Wallets de terceros");
    const wallets = textosFijos(secciones[i]).join(" ");
    assert.match(wallets, /Xaman/);
    assert.match(wallets, /Testnet/);
    for (const texto of textosFijos(LEGALES[codigo])) assert.doesNotMatch(texto, /Xyra|Joey|Crossmark|MetaMask|GHOSTSIG|Otsu/, texto);
    const siempre = { es: "en cualquier momento", en: "at any time", ja: "いつでも", ko: "언제든지", pt: "a qualquer momento", de: "jederzeit" }[codigo];
    const cambios = secciones.find((s) => s.titulo.startsWith("9."))!;
    for (const texto of [wallets, textosFijos(cambios).join(" ")]) assert.ok(texto.includes(siempre), texto);
  });
}

test("el aviso de la medición lleva al apartado de las visitas", () => {
  const n = readFileSync(new URL("../../components/Medicion.tsx", import.meta.url), "utf8").match(/\/privacy#privacy-(\d+)/)?.[1];
  assert.match(EN.privacidad.secciones[Number(n) - 1].titulo, /Visits/);
});

test("los demás idiomas no se quedaron con frases en español", () => {
  const delEspanol = new Set(textosFijos(ES).filter((texto) => texto.length > 25));
  for (const { codigo } of IDIOMAS) {
    if (codigo === "es") continue;
    for (const texto of textosFijos(LEGALES[codigo])) assert.ok(!delEspanol.has(texto), `${codigo}: ${texto}`);
  }
});

// Términos y privacidad copian los borradores de docs/legal/. Si un borrador
// gana o cambia un apartado, esta prueba avisa para cambiar también la página.
const apartadosDe = (archivo: string) =>
  readFileSync(new URL(`../../../docs/legal/${archivo}`, import.meta.url), "utf8")
    .split("\n")
    .flatMap((linea) => (/^## /.test(linea) ? [linea.slice(3).trim()] : []));

test("términos y privacidad tienen todos los apartados de los borradores", () => {
  const titulos = (lista: { titulo: string }[]) => lista.map((s) => s.titulo);
  for (const titulo of apartadosDe("terminos-de-uso.md")) assert.ok(titulos(ES.terminos.secciones).includes(titulo), titulo);
  for (const titulo of apartadosDe("contenido-y-retiro.md")) {
    assert.ok(titulos(ES.terminos.contenido.secciones).includes(titulo), titulo);
  }
  for (const titulo of apartadosDe("privacidad.md")) assert.ok(titulos(ES.privacidad.secciones).includes(titulo), titulo);
  // La tercera parte de los términos: el sorteo de piezas únicas, con los mismos apartados y en su orden.
  assert.deepEqual(titulos(ES.terminos.sorteo.secciones), apartadosDe("sorteo.md"));
});

// El sorteo (docs/SORTEO.md). Lo que pidió el dueño del proyecto para sus términos: cómo
// funciona, que el premio no tiene valor económico y que, salvo lo que pide la red, no cuesta.
test("los términos del sorteo dicen que el premio no vale dinero y que entrar no cuesta", () => {
  const sorteo = textosFijos(ES.terminos.sorteo).join(" ");
  for (const frase of [
    "No tiene valor económico", "voteRanking no cobra nada", "0.000001 XRP", "más la comisión de la propia red",
    "No se puede transferir, vender ni canjear", "Solo vale la entrada que nace de una solicitud del sitio",
    "No se borra ni se sanciona", "Los Empujones no dan boletos", "Por quién votaste no se publica",
  ]) {
    assert.ok(sorteo.includes(frase), frase);
  }
});

// Las reglas llevan números: si un idioma cambia uno, ese idioma estaría prometiendo otra cosa.
for (const codigo of CODIGOS) {
  test(`${codigo}: los términos del sorteo dan los mismos números en cada apartado`, () => {
    // Sin repetidos y sin el 0 ni el 1 sueltos: "un boleto" en español es "チケット1枚" en japonés.
    const cifras = (bloque: object) =>
      [...new Set([...textosFijos(bloque).join(" ").matchAll(/\d+/g)].map((m) => m[0]))].filter((n) => n.length > 1 || Number(n) > 1).sort();
    LEGALES[codigo].terminos.sorteo.secciones.forEach((s, i) => {
      assert.match(s.titulo, new RegExp(`^S${i + 1}\\. `), s.titulo);
      assert.deepEqual(cifras(s), cifras(ES.terminos.sorteo.secciones[i]), s.titulo);
    });
  });
}

test("el enlace a los términos del sorteo cae en la página de términos", async () => {
  const { ANCLA_DEL_SORTEO, TERMINOS_DEL_SORTEO } = await import("../sorteo.ts");
  assert.equal(TERMINOS_DEL_SORTEO, `${RUTAS_LEGALES.terminos}#${ANCLA_DEL_SORTEO}`);
  assert.notEqual(ANCLA_DEL_SORTEO, ANCLA_DE_CONTENIDO);
});

test("las páginas legales dicen lo esencial de los borradores", () => {
  const terminos = textosFijos(ES.terminos).join(" ");
  for (const frase of ["solo en la Testnet de XRPL", "No son reembolsables", "nunca", "públicas e irreversibles", "tal cual"]) {
    assert.ok(terminos.includes(frase), frase);
  }
  const privacidad = textosFijos(ES.privacidad).join(" ");
  for (const frase of ["públicos y permanentes", "No vendemos datos personales", "fuera de la cadena"]) {
    assert.ok(privacidad.includes(frase), frase);
  }
});

// Las direcciones van en inglés (lo que se ve en el mundo, en inglés) y las
// viejas en español redirigen a las nuevas para siempre, en cada idioma.
test("el ancla de la política de contenido también va en inglés", () => {
  assert.equal(ANCLA_DE_CONTENIDO, "content-policy");
});

test("las direcciones viejas en español redirigen a las nuevas", async () => {
  const { rutasMudadas } = await import("../../next.config.mjs");
  const idiomas = new RegExp(`^/:lang\\((.+)\\)/`).exec(rutasMudadas[1].source)?.[1].split("|") ?? [];
  assert.deepEqual([...idiomas].sort(), [...CODIGOS].sort());
  for (const [vieja, nueva] of [["soporte", "/help"], ["support", "/help"], ["terminos", "/terms"], ["privacidad", "/privacy"]]) {
    assert.ok(Object.values(RUTAS_LEGALES).includes(nueva as never), nueva);
    const sinIdioma = rutasMudadas.find((r: { source: string }) => r.source === `/${vieja}`);
    const conIdioma = rutasMudadas.find((r: { source: string }) => r.source.endsWith(`/${vieja}`) && r.source.startsWith("/:lang"));
    assert.deepEqual(sinIdioma, { source: `/${vieja}`, destination: nueva, permanent: true });
    assert.equal(conIdioma?.destination, `/:lang${nueva}`);
    assert.equal(conIdioma?.permanent, true);
  }
});

// En el encabezado está el botón para apoyar al proyecto; la página de ayuda
// no puede llamarse igual (en inglés los dos decían "Support").
test("la página de ayuda no se llama como el botón de apoyar, en ningún idioma", async () => {
  const { textos } = await import("../i18n/index.ts");
  for (const codigo of CODIGOS) {
    const t = textos(codigo).apoyo;
    const ayuda = textosLegales(codigo);
    for (const nombre of [ayuda.enlaces.soporte, ayuda.soporte.titulo]) {
      assert.notEqual(nombre.toLowerCase(), t.boton.toLowerCase(), `${codigo}: ${nombre}`);
      assert.notEqual(nombre.toLowerCase(), t.enlaceDelPie.toLowerCase(), `${codigo}: ${nombre}`);
    }
  }
});
