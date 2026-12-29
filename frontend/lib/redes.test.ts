// Pruebas de los botones para compartir en redes (docs/COMPARTIR.md).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { REL_DE_AFUERA } from "./afuera.ts";
import { DICCIONARIOS, IDIOMAS } from "./i18n/index.ts";
import { marcas, rellenar } from "./i18n/rico.ts";
import { LOGOS } from "./logosDeRedes.ts";
import {
  botonesDeRedes, conCampana, GRIS_DE_ESPERA, MARCA_DE_CAMPANA, recortar, REDES, redesProximas, TOPE_DE_BLUESKY,
} from "./redes.ts";
import { contraste, VERBENA } from "./verbena.ts";

const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const css = leer("../app/globals.css");
const estilos = css.slice(css.indexOf("/* ---- Compartir en redes"), css.indexOf("/* ---- Guía de wallet"));

const TEXTO = "¿Cuál es el mejor planeta? Vota & comparte «ya» 🎉 #1";
const URL_DE_PRUEBA = "https://voteranking.example/es/topic/general";

/** A dónde debe llevar cada botón: el sitio de la propia red y nada más. */
const DESTINOS: Record<string, string> = {
  whatsapp: "https://wa.me/",
  x: "https://x.com/intent/tweet",
  telegram: "https://t.me/share/url",
  facebook: "https://www.facebook.com/sharer/sharer.php",
  reddit: "https://www.reddit.com/submit",
  threads: "https://www.threads.com/intent/post",
  bluesky: "https://bsky.app/intent/compose",
};

test("las redes no se repiten y cada una dice si está activa o viene después", () => {
  assert.equal(new Set(REDES.map((r) => r.id)).size, REDES.length);
  assert.equal(new Set(REDES.map((r) => r.nombre)).size, REDES.length);
  for (const r of REDES) {
    assert.match(r.id, /^[a-z]+$/, r.id);
    assert.ok(r.nombre.trim().length > 0);
    assert.ok(r.estado === "activa" || r.estado === "proximamente");
  }
  // Primero las activas: nadie tiene que saltar botones grises para llegar a uno que sirve.
  const estados = REDES.map((r) => r.estado);
  assert.ok(estados.lastIndexOf("activa") < estados.indexOf("proximamente"));
});

test("cada red activa es un enlace https a su propia página de compartir", () => {
  const activas = REDES.filter((r) => r.estado === "activa");
  assert.deepEqual(activas.map((r) => r.id).sort(), Object.keys(DESTINOS).sort());
  const botones = botonesDeRedes(TEXTO, URL_DE_PRUEBA);
  assert.deepEqual(botones.map((b) => b.id), activas.map((r) => r.id));
  for (const b of botones) {
    const destino = new URL(b.href);
    assert.equal(`${destino.origin}${destino.pathname}`, DESTINOS[b.id], b.id);
    // La dirección del tema viaja entera, con su marca de campaña, y nada queda sin codificar.
    const valores = [...destino.searchParams.values()].join(" ");
    assert.ok(valores.includes(`${URL_DE_PRUEBA}?${MARCA_DE_CAMPANA}=${b.id}`), b.href);
    assert.doesNotMatch(b.href.slice(b.href.indexOf("?") + 1), /[ «»¿#]/, b.href);
  }
});

test("el texto llega tal cual a las redes que lo aceptan", () => {
  for (const b of botonesDeRedes(TEXTO, URL_DE_PRUEBA)) {
    const valores = [...new URL(b.href).searchParams.values()].join(" ");
    // Facebook no acepta texto: lo toma de la vista previa de la página.
    if (b.id === "facebook") assert.ok(!valores.includes("planeta"), b.href);
    else assert.ok(valores.includes(TEXTO), b.href);
  }
});

test("solo van activas las redes con enlace; lo documentado dice dónde se leyó", () => {
  for (const r of REDES) {
    if (r.estado === "activa") {
      assert.equal(typeof r.enlace, "function", r.id);
      assert.equal(typeof r.documentado, "boolean", r.id);
      if (r.documentado) assert.match(r.fuente ?? "", /^https:\/\//, `${r.id} sin fuente`);
      assert.equal(r.motivo, undefined);
    } else {
      // Una red que viene después no lleva enlace ni color: va en gris y dice por qué espera.
      assert.equal(r.enlace, undefined, r.id);
      assert.equal(r.color, undefined, r.id);
      assert.ok(r.motivo === "imagen" || r.motivo === "condiciones", r.id);
    }
  }
  assert.deepEqual(redesProximas().map((r) => r.id), ["instagram", "tiktok", "line"]);
});

test("el nombre se lee sobre el color de cada red, y el gris de las próximas sobre la noche", () => {
  for (const b of botonesDeRedes(TEXTO, URL_DE_PRUEBA)) {
    assert.match(b.color, /^#[0-9a-f]{6}$/, b.id);
    assert.ok(contraste(b.tinta, b.color) >= 4.5, `${b.id}: ${contraste(b.tinta, b.color).toFixed(2)}`);
  }
  for (const fondo of [VERBENA.noche, VERBENA.noche2, VERBENA.noche3]) {
    assert.ok(contraste(GRIS_DE_ESPERA, fondo) >= 4.5, fondo);
  }
  assert.ok(estilos.includes(`color: ${GRIS_DE_ESPERA};`), "el gris de globals.css no coincide con el de redes.ts");
});

test("la marca de campaña se suma sin perder lo que la dirección ya traía", () => {
  assert.equal(conCampana("https://a.example/es/topic/y", "whatsapp"), "https://a.example/es/topic/y?via=whatsapp");
  assert.equal(conCampana("https://a.example/r?vista=alltime", "x"), "https://a.example/r?vista=alltime&via=x");
  assert.equal(conCampana("https://a.example/r?via=x&vista=alltime#podio", "reddit"), "https://a.example/r?vista=alltime&via=reddit#podio");
  assert.equal(conCampana("/es/topic/y", "enlace"), "/es/topic/y?via=enlace");
  // La marca dice el botón, no la persona: solo letras.
  for (const r of REDES) assert.match(new URL(conCampana(URL_DE_PRUEBA, r.id)).searchParams.get("via") ?? "", /^[a-z]+$/);
});

test("Bluesky recibe la dirección entera aunque el texto sea largo", () => {
  const largo = "voto ".repeat(120);
  const bluesky = REDES.find((r) => r.id === "bluesky");
  const texto = new URL(bluesky?.enlace?.(largo, URL_DE_PRUEBA) ?? "").searchParams.get("text") ?? "";
  assert.ok(Array.from(texto).length <= TOPE_DE_BLUESKY, String(Array.from(texto).length));
  assert.ok(texto.endsWith(URL_DE_PRUEBA));
  assert.equal(recortar("hola", 10), "hola");
  assert.equal(recortar("hola mundo", 6), "hola…");
  assert.equal(Array.from(recortar("🎉🎉🎉🎉", 3)).length, 3);
});

test("la web no carga nada de ninguna red: ni programas ni imágenes", () => {
  const componente = leer("../components/Compartir.tsx");
  assert.doesNotMatch(componente, /<script|<iframe|<img|next\/script/);
  // Los enlaces salen sin avisar de dónde viene la persona: van por el enlace a otro sitio,
  // que pone el rel y la otra pestaña (lib/afuera.test.ts), y ninguno queda escrito a mano.
  assert.match(componente, /<EnlaceAfuera\s+sinFlecha className="red" data-red=\{b\.id\} href=\{b\.href\}/);
  assert.doesNotMatch(componente, /<a\s[^>]*className="red"/);
  assert.equal(REL_DE_AFUERA, "noopener noreferrer");
  for (const dominio of Object.values(DESTINOS).map((d) => new URL(d).hostname)) {
    assert.ok(!componente.includes(`//${dominio}`), `${dominio} en el componente`);
    assert.ok(!estilos.includes(`//${dominio}`), `${dominio} en los estilos`);
  }
});

test("cada red tiene su logotipo, copiado sin tocar de su archivo", () => {
  const carpeta = new URL("../public/brands/social/", import.meta.url);
  const archivos = readdirSync(carpeta).filter((a) => a.endsWith(".svg")).sort();
  assert.deepEqual(archivos, REDES.map((r) => `${r.id}.svg`).sort());
  assert.deepEqual(Object.keys(LOGOS).sort(), REDES.map((r) => r.id).sort());
  for (const r of REDES) {
    const crudo = readFileSync(new URL(`${r.id}.svg`, carpeta));
    assert.equal(createHash("sha256").update(crudo).digest("hex"), LOGOS[r.id].sha256, `${r.id}: el archivo cambió`);
    const trazos = [...crudo.toString("utf8").matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(trazos, [LOGOS[r.id].trazo], `${r.id}: el trazo no es el del archivo`);
  }
  // Se dibujan en la página, del color del texto: activas y próximas.
  const componente = leer("../components/Compartir.tsx");
  assert.match(componente, /fill="currentColor" d=\{logo\.trazo\}/);
  assert.equal((componente.match(/<LogoDeRed id=/g) ?? []).length, 2);
  // El uso en gris va contra varias guías: la documentación lo dice y lo deja al abogado.
  const doc = leer("../../docs/COMPARTIR.md");
  assert.match(doc, /Simple Icons 16\.41\.0/);
  assert.match(doc, /lawyer/);
  for (const r of REDES) assert.ok(doc.includes(`${r.id}.svg`), `${r.id}.svg en la documentación`);
});

test("las próximas van en gris y con el estado escrito, no solo en el color", () => {
  assert.match(estilos, /\.red\[data-estado="proximamente"\]\s*\{[^}]*dashed/);
  assert.doesNotMatch(estilos, /filter:\s*grayscale|opacity:\s*0?\.[0-9]/);
  const componente = leer("../components/Compartir.tsx");
  assert.match(componente, /red-estado">\{t\.proximamente\}/);
});

for (const { codigo } of IDIOMAS) {
  const t = DICCIONARIOS[codigo].compartir;

  test(`${codigo}: los textos de compartir no nombran redes ni prometen de más`, () => {
    const fijos = [t.boton, t.titulo, t.cerrar, t.menu, t.copiar, t.copiado, t.sinCopiar, t.lista, t.en,
      t.nuevaPestana, t.proximamente, t.proximasNota, t.aviso, t.imagen.podio, t.imagen.invitacion, t.imagen.sinVotos];
    for (const texto of fijos) {
      assert.ok(texto.trim().length > 0);
      // Los nombres de las redes son nombres propios: llegan de redes.ts, no del diccionario.
      for (const r of REDES) assert.ok(!texto.includes(r.nombre) || r.nombre === "X", `"${r.nombre}" en: ${texto}`);
      assert.doesNotMatch(texto, /oficial|official|公式|공식|offiziell/i, texto);
    }
    assert.deepEqual(marcas(t.en), ["red"]);
    assert.ok(rellenar(t.en, { red: "Telegram" }).includes("Telegram"));
    // Que una red en gris acepte enlaces no depende del sitio: no se anuncia como "próximamente",
    // que es la palabra de los indicativos del pie.
    assert.notEqual(t.proximamente, DICCIONARIOS[codigo].indicativos.estados.proximamente);
  });

  test(`${codigo}: el texto que viaja con el enlace lleva el título y el nombre`, () => {
    assert.ok(t.textoTema("¿Cuál es el mejor planeta?").includes("¿Cuál es el mejor planeta?"));
    const candidato = t.textoCandidato("Saturno", "¿Cuál es el mejor planeta?");
    assert.ok(candidato.includes("Saturno") && candidato.includes("¿Cuál es el mejor planeta?"));
    assert.ok(t.candidato("Saturno").includes("Saturno"));
    assert.ok(t.imagen.alt("Planetas").includes("Planetas"));
    assert.ok(t.imagen.descripcion("¿Planetas?").startsWith("¿Planetas?"));
  });
}
