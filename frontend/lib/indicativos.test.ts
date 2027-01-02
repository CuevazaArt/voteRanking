// Pruebas de los indicativos del pie (docs/INDICATIVOS.md).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";
import { marcas, rellenar } from "./i18n/rico.ts";
import { indicativos, LOGO_XRPL, LOGO_XRPL_EVM, LUGARES_DE_XRPL, NOMBRES } from "./indicativos.ts";
import { contraste, VERBENA } from "./verbena.ts";
import { LOGO_XAMAN } from "./wallets/logos.ts";
import { logoDe, LOGOS } from "./wallets/otras/logos.ts";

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

test("XRP Ledger se anuncia en la Testnet, nunca como red principal", () => {
  for (const conectado of [false, true]) {
    const [xrpl] = indicativos(conectado, ES);
    assert.equal(xrpl.estado, "activo");
    assert.equal(leido(xrpl), "Funciona sobre XRP Ledger");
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

  test(`${codigo}: el aviso dice de quién son los nombres y ya no habla de un emblema propio`, () => {
    assert.match(t.aviso, /voteRanking/);
    for (const texto of fijos(t)) assert.doesNotMatch(texto, /emblem|エンブレム|엠블럼/i, texto);
  });
}

test("solo lleva logotipo quien lo publica y deja usarlo", () => {
  for (const conectado of [false, true]) {
    const conLogo = indicativos(conectado, ES).filter((i) => i.logo).map((i) => i.id);
    assert.deepEqual(conLogo, ["xrpl", "xaman", "xrpl-evm"]);
  }
});

test("los logos de las wallets son los que ellas publican, y no hay ninguno de más", () => {
  const LOGOS_FIJOS = [LOGO_XAMAN, ...Object.values(LOGOS)];
  for (const logo of LOGOS_FIJOS) {
    const archivo = readFileSync(new URL(`../public${logo.archivo}`, import.meta.url));
    assert.equal(createHash("sha256").update(archivo).digest("hex"), logo.sha256, logo.archivo);
    assert.ok(archivo.length < 32_000, `${logo.archivo} pesa ${archivo.length} bytes`);
  }
  const carpeta = readdirSync(new URL("../public/brands/wallets/", import.meta.url)).map((f) => `/brands/wallets/${f}`).sort();
  assert.deepEqual(carpeta, LOGOS_FIJOS.map((l) => l.archivo).sort());
  // Las que piden permiso escrito no tienen archivo nuestro (docs/INDICATIVOS.md, "Wallets").
  for (const id of ["joey", "metamask", "ghostsig", "otsu"]) assert.equal(logoDe(id), undefined, id);
  assert.deepEqual(Object.keys(LOGOS).sort(), ["crossmark", "xyra"]);
  assert.match(css, /\.wallet-logo \{ flex: none; \}/);
  for (const hoja of ["../app/globals.css", "../components/anuncioDeWallets.css", "../components/ventanaDeWallets.css"]) {
    for (const [, reglas] of leer(hoja).matchAll(/\.wallet-logo[^{,]*\{([^}]*)\}/g)) {
      assert.doesNotMatch(reglas, /filter|opacity|mask|clip|object-fit|transform|border-radius|width|height/, hoja);
    }
  }
});

test("el ícono de Xyra es su archivo y respira lo que pide su guía en cada lugar", () => {
  const svg = leer(`../public${LOGOS.xyra.archivo}`);
  assert.match(svg, /viewBox="0 0 300 300"/);
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|\son[a-z]+=/i);
  // El archivo trae aire propio: sus dos órbitas ocupan 235 x 190 de 300. La guía pide alrededor la mitad de su alto.
  const DIBUJO = { alto: 190 / 300, lado: 32 / 300, arriba: 55 / 300 };
  const ventana = leer("../components/ventanaDeWallets.css"), anuncio = leer("../components/anuncioDeWallets.css");
  const px = (hoja: string, regla: RegExp) => { const v = hoja.match(regla)?.[1]; assert.ok(v, String(regla)); return parseFloat(v); };
  const tam = (pieza: string, regla: RegExp) => px(leer(`../components/${pieza}.tsx`), regla);
  /** `junto`: lo que lo separa del nombre. `borde`: del borde o de lo que tiene a la izquierda. */
  const lugares = {
    "la lista": { tam: tam("VentanaDeWallets", /LogoDeWallet de=\{f\.logo\} tam=\{(\d+)\}/), junto: px(ventana, /\.wallets-una \{[^}]*column-gap: (\d+)px/), borde: px(ventana, /\.wallets-una \{[^}]*padding: \d+px (\d+)px/) },
    "el título al conectar": { tam: tam("VentanaDeWallets", /LogoDeWallet de=\{otra!\.logo\} tam=\{(\d+)\}/), junto: px(ventana, /\.wallets-sheet h2 \.wallet-logo \{ margin-right: (\d+)px/), borde: 18 },
    "la hoja del voto": { tam: tam("VoteSheet", /LogoDeWallet de=\{propia[^}]*\} tam=\{(\d+)\}/), junto: px(css, /\.quien-firma \{[^}]*gap: (\d+)px/), borde: 18 },
    "la cuenta": { tam: tam("Cuenta", /LogoDeWallet de=\{otra[^}]*\} tam=\{(\d+)\}/), junto: px(css, /\.account-state \{[^}]*gap: (\d+)px/), borde: px(css, /\.account-state \{[^}]*gap: (\d+)px/) },
    "el anuncio": { tam: tam("AnuncioDeWallets", /LogoDeWallet de=\{de\} tam=\{(\d+)\}/), junto: px(anuncio, /\.anuncio-wallet \{[^}]*gap: (\d+)px/), borde: px(anuncio, /\.anuncio-wallet \{[^}]*padding: \d+px \d+px \d+px (\d+)px/) },
    "el pie": { tam: tam("AnuncioDeWallets", /LogoDeWallet de=\{LOGO\[f\.id\]\} tam=\{(\d+)\}/), junto: px(estilos, /\.indicativo\s*\{[^}]*gap: (\d+)px/), borde: px(estilos, /\.indicativo\s*\{[^}]*padding: \d+px \d+px \d+px (\d+)px/) },
  };
  for (const [lugar, l] of Object.entries(lugares)) {
    const pide = (l.tam * DIBUJO.alto) / 2, trae = l.tam * DIBUJO.lado;
    for (const [lado, aire] of Object.entries({ junto: l.junto, borde: l.borde })) {
      assert.ok(aire + trae >= pide, `${lugar} (${lado}): ${(aire + trae).toFixed(1)} px, y pide ${pide.toFixed(1)}`);
    }
  }
  // Arriba y abajo, donde la caja es más justa: la pastilla del pie, la del anuncio, y la línea de la cuenta.
  const sobra = (alto: number, t: number) => (alto - t * DIBUJO.alto) / 2;
  assert.ok(sobra(px(estilos, /\.indicativo\s*\{[^}]*min-height: (\d+)px/) - 2, lugares["el pie"].tam) >= (lugares["el pie"].tam * DIBUJO.alto) / 2);
  assert.ok(sobra(px(anuncio, /\.anuncio-wallet \{[^}]*min-height: (\d+)px/) - 2, lugares["el anuncio"].tam) >= (lugares["el anuncio"].tam * DIBUJO.alto) / 2);
  const cuenta = lugares["la cuenta"].tam;
  for (const separa of [px(css, /\.account-head \.account-state \{[^}]*margin-top: (\d+)px/), px(css, /\.account-head \.account-salir \{ margin-top: (\d+)px/)]) {
    assert.ok(separa + cuenta * DIBUJO.arriba >= (cuenta * DIBUJO.alto) / 2, `la cuenta: ${separa}`);
  }
});

test("el símbolo de XRP Ledger es el archivo oficial, sin tocar", () => {
  const archivo = readFileSync(new URL(`../public${LOGO_XRPL.archivo}`, import.meta.url));
  assert.equal(createHash("sha256").update(archivo).digest("hex"), LOGO_XRPL.sha256);

  const svg = archivo.toString("utf8");
  assert.match(svg, new RegExp(`viewBox="0 0 ${LOGO_XRPL.ancho} ${LOGO_XRPL.alto}"`));
  // La guía lo da en blanco o en negro: este es el blanco, para la noche.
  const colores = new Set([...svg.matchAll(/fill="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...colores].sort(), ["none", "white"]);
  assert.doesNotMatch(svg, /<script|<image|<foreignObject|href=|\son[a-z]+=/i);
  // En la carpeta de las marcas no hay más archivos que los dos oficiales.
  // (La carpeta social/ guarda los logotipos de los botones de compartir: COMPARTIR.md.)
  const archivos = readdirSync(new URL("../public/brands/", import.meta.url), { withFileTypes: true })
    .filter((e) => e.isFile()).map((e) => e.name).sort();
  assert.deepEqual(archivos, ["xrpl-evm-simbolo.svg", "xrpl-symbol-white.svg"]);
});

test("el símbolo de XRP Ledger mide y respira lo que pide su guía en cada lugar", () => {
  const margen = (lugar: string) => {
    const valor = css.match(new RegExp(`\\.simbolo-xrpl\\[data-lugar="${lugar}"\\]\\s*\\{\\s*margin:\\s*([^;}]+)`))?.[1];
    assert.ok(valor, `falta el margen de ${lugar}`);
    const [arriba, derecha = arriba] = valor.trim().split(/\s+/).map((v) => parseFloat(v));
    return { arriba, derecha };
  };
  // En el pie y en la guía, el gap de su caja también lo separa del texto.
  assert.match(estilos, /\.indicativo\s*\{[^}]*gap:\s*10px/);
  assert.match(leer("../app/bienvenida.css"), /\.guide \.palabras dt \{[^}]*gap:\s*10px/);
  // En el enlace del voto el símbolo va en el relleno de la izquierda.
  const [, relleno] = css.match(/a\.con-simbolo\s*\{[^}]*padding:\s*10px 0\.85em 10px (\d+)px/) ?? [];
  const ancho = Math.round((LUGARES_DE_XRPL.voto.alto * LOGO_XRPL.ancho) / LOGO_XRPL.alto);
  const [, arriba] = css.match(/\.con-simbolo \.simbolo-xrpl\s*\{[^}]*top:\s*(\d+)px/) ?? [];
  const aire = { pie: margen("pie").derecha + 10, guia: margen("guia").derecha + 10, voto: Number(relleno) - ancho };
  for (const [lugar, { alto }] of Object.entries(LUGARES_DE_XRPL)) {
    assert.ok(alto >= 20, `${lugar}: ${alto} px de alto, y la guía pide 20`);
    assert.ok(aire[lugar as keyof typeof aire] >= alto / 4, `${lugar}: el texto queda demasiado cerca`);
  }
  // Y arriba y abajo, en la pastilla del pie y en el enlace.
  assert.ok(margen("pie").arriba >= LUGARES_DE_XRPL.pie.alto / 4);
  assert.ok(Number(arriba) >= LUGARES_DE_XRPL.voto.alto / 4);
  // Ni filtros ni recortes ni otra proporción.
  const reglas = [...css.matchAll(/\.simbolo-xrpl[^{,]*\{([^}]*)\}/g)].map((m) => m[1]).join(";");
  assert.doesNotMatch(reglas, /filter|opacity|mask|clip|object-fit|transform|width|height/);
});

test("el símbolo de XRP Ledger va en tres lugares y no junto a un pago", () => {
  const donde = readdirSync(new URL("../components/", import.meta.url)).filter((f) => f.endsWith(".tsx"))
    .filter((f) => /<SimboloDeXrpl/.test(leer(`../components/${f}`))).sort();
  assert.deepEqual(donde, ["Diagramas.tsx", "Indicativos.tsx", "VotoEnLaCadena.tsx"]);
  // El nombre va escrito al lado: a quien usa lector de pantalla no se le repite.
  assert.match(leer("../components/SimboloDeXrpl.tsx"), /alt=""/);
  // En una lista de votos no se repite en cada renglón.
  assert.match(leer("../components/VotoEnLaCadena.tsx"), /!sinAviso && <SimboloDeXrpl lugar="voto"/);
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
