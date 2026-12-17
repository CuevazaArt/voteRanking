// Pruebas de los indicativos del pie (docs/INDICATIVOS.md).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";
import { marcas, rellenar } from "./i18n/rico.ts";
import { avisoDeIndicativos, EMBLEMA_XRP, indicativos, LOGO_XRPL_EVM, NOMBRES } from "./indicativos.ts";
import { contraste, VERBENA } from "./verbena.ts";

const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const css = leer("../app/globals.css");
const estilos = css.slice(css.indexOf("/* Indicativos:"), css.indexOf("/* Animaciones:"));

/** Los textos de los indicativos en español, el diccionario de origen. */
const ES = DICCIONARIOS.es.indicativos;

/** Todos los textos fijos de los indicativos de un idioma, en una lista. */
function fijos(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  return Object.values(valor as Record<string, unknown>).flatMap((v) => fijos(v));
}

/** Lo que se lee en un indicativo: la frase con el nombre puesto. */
const leido = (i: { frase: string; nombre: string }) => rellenar(i.frase, { nombre: i.nombre });

test("hay tres indicativos, sin repetir, y cada uno enlaza al sitio de su proyecto", () => {
  for (const conectado of [false, true]) {
    const lista = indicativos(conectado, ES);
    assert.deepEqual(lista.map((i) => i.id), ["xrpl", "xaman", "xrpl-evm"]);
    assert.equal(new Set(lista.map((i) => i.href)).size, lista.length);
    for (const i of lista) {
      assert.match(i.href, /^https:\/\/[a-z.]+$/, i.href);
      assert.ok(i.nombre.trim().length > 0);
      assert.ok(i.etiqueta.trim().length > 0, `${i.id} sin estado escrito`);
    }
  }
});

test("XRP Ledger se anuncia en red de prueba, nunca como red principal", () => {
  for (const conectado of [false, true]) {
    const [xrpl] = indicativos(conectado, ES);
    assert.equal(xrpl.estado, "activo");
    assert.equal(leido(xrpl), "Funciona sobre XRP Ledger");
    assert.match(xrpl.etiqueta, /prueba/);
    assert.match(xrpl.etiqueta, /Testnet/);
  }
  for (const texto of fijos(ES)) assert.doesNotMatch(texto, /mainnet|red principal|dinero real/i, texto);
});

test("sin clave de Xaman la web vota en modo práctica: Xaman sale como Próximamente", () => {
  const sinClave = indicativos(false, ES)[1];
  assert.equal(sinClave.estado, "proximamente");
  assert.equal(sinClave.etiqueta, "Próximamente");
  assert.equal(leido(sinClave), "Firma con Xaman");

  const conClave = indicativos(true, ES)[1];
  assert.equal(conClave.estado, "activo");
  assert.equal(leido(conClave), "Los votos se firman con Xaman");
  assert.match(conClave.etiqueta, /Testnet/);
});

test("la sidechain EVM siempre sale como Próximamente", () => {
  for (const conectado of [false, true]) {
    const evm = indicativos(conectado, ES)[2];
    assert.equal(evm.estado, "proximamente");
    assert.equal(leido(evm), "XRPL EVM Sidechain");
  }
});

test("son indicativos, no patrocinios", () => {
  assert.match(ES.aviso, /No hay patrocinio, alianza ni afiliación/);
  const sinAviso = fijos(ES).filter((t) => t !== ES.aviso);
  for (const texto of sinAviso) {
    assert.doesNotMatch(texto, /patrocin|alianza|afilia|socio|oficial|respaldad|aprobad|partner/i, texto);
  }
});

// Las mismas reglas, en cada idioma del botón (docs/IDIOMAS.md).
for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo].indicativos;

  test(`${codigo}: cada indicativo dice su nombre y su estado, sin decir de más`, () => {
    for (const conectado of [false, true]) {
      const lista = indicativos(conectado, t);
      for (const i of lista) {
        // El nombre del proyecto va tal cual, una sola vez, donde el idioma lo pone.
        assert.deepEqual(marcas(i.frase), ["nombre"], `${i.id}: ${i.frase}`);
        assert.ok(leido(i).includes(i.nombre));
        assert.ok(Object.values(NOMBRES).includes(i.nombre as (typeof NOMBRES)[keyof typeof NOMBRES]));
        // El estado va escrito: lo que viene después lo dice con su etiqueta.
        assert.equal(i.etiqueta, i.estado === "proximamente" ? t.estados.proximamente : t.estados.prueba, i.id);
      }
      // XRP Ledger siempre dice que es la red de prueba.
      assert.match(lista[0].etiqueta, /Testnet/);
      assert.equal(lista[1].estado, conectado ? "activo" : "proximamente");
      assert.equal(lista[2].estado, "proximamente");
    }
    assert.notEqual(t.estados.prueba, t.estados.proximamente);
    assert.notEqual(t.xamanActivo, t.xamanPendiente);
    for (const texto of fijos(t)) {
      assert.equal(texto, texto.trim(), `sobran espacios: "${texto}"`);
      assert.doesNotMatch(texto, /mainnet/i, texto);
    }
  });

  test(`${codigo}: el aviso dice de quién son los nombres y que el emblema es propio`, () => {
    const aviso = avisoDeIndicativos(indicativos(false, t), t);
    assert.ok(aviso.startsWith(t.aviso) && aviso.endsWith(t.emblemaXrp.nota));
    for (const texto of [t.aviso, t.emblemaXrp.alt, t.emblemaXrp.nota]) assert.match(texto, /voteRanking/, texto);
    for (const texto of [t.emblemaXrp.alt, t.emblemaXrp.nota]) assert.match(texto, /XRP/, texto);
  });
}

test("solo lleva logotipo quien tiene kit de marca que lo permite", () => {
  for (const conectado of [false, true]) {
    const conLogo = indicativos(conectado, ES).filter((i) => i.logo).map((i) => i.id);
    assert.deepEqual(conLogo, ["xrpl-evm"]);
  }
});

test("XRP Ledger lleva un emblema propio y provisional, no el símbolo de XRP", () => {
  for (const conectado of [false, true]) {
    const [xrpl, xaman, evm] = indicativos(conectado, ES);
    assert.deepEqual(xrpl.emblema, { ...EMBLEMA_XRP, alt: ES.emblemaXrp.alt });
    assert.equal(xrpl.logo, undefined);
    assert.equal(xaman.emblema, undefined);
    assert.equal(evm.emblema, undefined);
  }
  assert.equal(EMBLEMA_XRP.letras, "XRP");
  assert.equal(EMBLEMA_XRP.provisional, true);
  // Quien no ve el dibujo oye de quién es, y la franja lo dice a todos.
  assert.match(ES.emblemaXrp.alt, /de voteRanking/);
  assert.match(ES.emblemaXrp.nota, /dibujo propio de voteRanking, no el símbolo de XRP/);
  // El emblema se dibuja con la hoja de la identidad y unas letras: ningún
  // archivo de imagen hace de símbolo de XRP.
  // (La carpeta redes/ guarda los logotipos de los botones de compartir: COMPARTIR.md.)
  const archivos = readdirSync(new URL("../public/brands/", import.meta.url), { withFileTypes: true })
    .filter((e) => e.isFile()).map((e) => e.name);
  assert.deepEqual(archivos, ["xrpl-evm-simbolo.svg"]);
  assert.ok(!readdirSync(new URL("../public/brands/social/", import.meta.url)).some((a) => /xrp/i.test(a)));
  const componente = leer("../components/Indicativos.tsx");
  assert.match(componente, /d=\{HOJA \+ ROMBOS\}/);
  assert.match(componente, /role="img" aria-label=\{emblema\.alt\}/);
});

test("el emblema propio se lee: tinta de noche sobre papel turquesa", () => {
  assert.match(leer("../components/Indicativos.tsx"), /fill=\{VERBENA\.turquesa\}[\s\S]*fill=\{VERBENA\.noche\}/);
  assert.ok(contraste(VERBENA.noche, VERBENA.turquesa) >= 7);
  assert.ok(contraste(VERBENA.turquesa, VERBENA.noche2) >= 3);
});

test("el símbolo de XRPL EVM es el archivo oficial, sin tocar", () => {
  const archivo = readFileSync(new URL(`../public${LOGO_XRPL_EVM.archivo}`, import.meta.url));
  assert.equal(createHash("sha256").update(archivo).digest("hex"), LOGO_XRPL_EVM.sha256);

  const svg = archivo.toString("utf8");
  assert.match(svg, new RegExp(`viewBox="0 0 ${LOGO_XRPL_EVM.ancho} ${LOGO_XRPL_EVM.alto}"`));
  // La guía de marca solo admite blanco o negro: este es el blanco, para la noche.
  const colores = new Set([...svg.matchAll(/fill="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...colores].sort(), ["none", "white"]);
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|\son[a-z]+=/i);
});

test("los estilos no recolorean ni atenúan el logotipo", () => {
  assert.ok(estilos.includes(".indicativo-logo"), "faltan los estilos de los indicativos");
  assert.doesNotMatch(estilos, /\bfilter\s*:|\bopacity\s*:|mix-blend-mode|\bmask/);
  const logo = estilos.match(/\.indicativo-logo\s*\{([^}]*)\}/)?.[1] ?? "";
  // Proporción intacta y sin recortes.
  assert.match(logo, /width:\s*auto/);
  assert.doesNotMatch(logo, /object-fit|clip|overflow|margin/);
});

test("los indicativos se leen y se tocan con comodidad", () => {
  // El estado usa el texto tenue: AA sobre la noche y sobre el fondo de la pastilla.
  assert.match(estilos, /\.indicativo-estado\s*\{[^}]*color:\s*var\(--muted\)/);
  assert.ok(contraste(VERBENA.tenue, VERBENA.noche) >= 4.5);
  assert.ok(contraste(VERBENA.tenue, VERBENA.noche2) >= 4.5);
  // El símbolo blanco sobre la noche.
  assert.ok(contraste("#ffffff", VERBENA.noche) >= 7);
  // Zona de toque de 44 px o más.
  const alto = Number(estilos.match(/\.indicativo\s*\{[^}]*min-height:\s*(\d+)px/)?.[1]);
  assert.ok(alto >= 44, `min-height ${alto}`);
  // El movimiento solo usa transform.
  const pulso = estilos.slice(estilos.indexOf("@keyframes pulso-indicativo"));
  const propiedades = [...pulso.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
  assert.ok(propiedades.length > 0);
  for (const propiedad of propiedades) assert.equal(propiedad, "transform");
});
