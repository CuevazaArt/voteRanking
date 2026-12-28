// voteRanking como ícono en el teléfono (docs/EN_EL_CELULAR.md): lo que lee el
// teléfono, de qué forma se pone en cada aparato y cuándo sale la invitación.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHIVOS_DE_ICONO } from "./iconos.ts";
import { EN } from "./i18n/en.ts";
import { DICCIONARIOS, rutaConIdioma } from "./i18n/index.ts";
import {
  abrirAjustes, ajustesAbiertos, ajustesGuardados, cerrarAjustes, CLAVE_DE_LA_INVITACION, esIphone, formaDeInstalar,
  FORMAS_QUE_INVITAN, guardarYSalir, GUION_DE_INSTALAR, ICONOS_DE_LA_APP, leerInvitacion, manifiesto, oirAjustes,
  RATO_DE_LA_PALOMITA, RUTA_DEL_MANIFIESTO, tocaInvitar, trasUnVoto, type Forma,
} from "./instalar.ts";
import { VERBENA } from "./verbena.ts";

const m = manifiesto(EN.sitio.descripcion);

test("el manifiesto trae lo que Chrome, Edge y Samsung piden para poner el ícono", () => {
  // developer.mozilla.org, "Making PWAs installable": nombre, íconos de 192 y 512, start_url y display.
  assert.equal(m.name, "voteRanking");
  assert.equal(m.short_name, "voteRanking");
  assert.ok(m.short_name!.length <= 12, "el nombre cabe bajo el ícono");
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "/");
  assert.equal(m.scope, "/");
  assert.equal(m.id, "/");
  const medidas = (m.icons ?? []).filter((i) => i.purpose === "any").map((i) => i.sizes);
  assert.deepEqual(medidas, ["192x192", "512x512"]);
  assert.equal((m as { prefer_related_applications?: boolean }).prefer_related_applications, undefined);
  // No pide nada que corra por detrás: un service worker sería otra decisión.
  assert.equal((m as { serviceworker?: unknown }).serviceworker, undefined);
});

test("al abrir, la app nace con los colores de la noche y en inglés", () => {
  assert.equal(m.background_color, VERBENA.noche);
  assert.equal(m.theme_color, VERBENA.noche);
  assert.equal(m.lang, "en");
  assert.equal(m.description, DICCIONARIOS.en.sitio.descripcion);
});

test("cada ícono del manifiesto existe, mide lo que dice y hay uno que el teléfono puede recortar", () => {
  for (const icono of ICONOS_DE_LA_APP) {
    const ruta = icono.src.slice(1) as keyof typeof ARCHIVOS_DE_ICONO;
    const lado = ARCHIVOS_DE_ICONO[ruta];
    assert.ok(lado, `${icono.src} no está en ARCHIVOS_DE_ICONO`);
    assert.equal(icono.sizes, `${lado}x${lado}`);
    assert.equal(icono.type, "image/png");
  }
  // Los dos cortes van en entradas aparte, con archivos aparte: el que se recorta lleva más margen.
  const deCadaUno = (cual: string) => ICONOS_DE_LA_APP.filter((i) => i.purpose === cual).map((i) => i.src);
  assert.equal(deCadaUno("maskable").length, 2);
  assert.ok(deCadaUno("maskable").every((src) => src.includes("maskable") && !deCadaUno("any").includes(src)));
});

test("el manifiesto se pide sin idioma, y la app abre en el idioma de cada quien", () => {
  assert.equal(RUTA_DEL_MANIFIESTO, "/manifest.webmanifest");
  assert.equal(rutaConIdioma(RUTA_DEL_MANIFIESTO), null);
  const matcher = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8").match(/matcher:\s*\["([^"]+)"\]/)?.[1] ?? "";
  assert.ok(matcher.includes(`|${RUTA_DEL_MANIFIESTO.slice(1)}`), "falta el manifiesto en el matcher de middleware.ts");
  // "/" sí pasa por el idioma: quien abre desde el ícono llega a /es, /ja…
  assert.equal(rutaConIdioma(m.start_url!, "es"), "/es");
});

test("cada aparato pone el ícono a su manera", () => {
  const base = { desdeElIcono: false, hayAviso: false, iphone: false, celular: true };
  assert.equal(formaDeInstalar({ ...base, hayAviso: true }), "boton", "Android con Chrome: un toque");
  assert.equal(formaDeInstalar({ ...base, hayAviso: true, celular: false }), "boton", "y Chrome en la computadora");
  assert.equal(formaDeInstalar({ ...base, iphone: true }), "iphone");
  assert.equal(formaDeInstalar(base), "menu", "un celular cuyo navegador no avisa");
  assert.equal(formaDeInstalar({ ...base, celular: false }), "otroAparato");
  // Ya abierta desde su ícono no se ofrece nada, diga lo que diga lo demás.
  assert.equal(formaDeInstalar({ desdeElIcono: true, hayAviso: true, iphone: true, celular: true }), "puesta");
});

test("un iPhone y un iPad se reconocen, y una Mac no se confunde con ellos", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
  const chromeEnIphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1";
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
  const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
  assert.ok(esIphone(iphone));
  assert.ok(esIphone(chromeEnIphone), "en iPhone todos los navegadores van por el menú de compartir");
  assert.ok(esIphone(mac, 5), "el iPad se presenta como una Mac con pantalla táctil");
  assert.ok(!esIphone(mac, 0));
  assert.ok(!esIphone(android, 5));
});

test("la invitación sale una sola vez, a quien ya votó, en el celular y sin estorbar", () => {
  assert.equal(leerInvitacion("toca"), "toca");
  assert.equal(leerInvitacion("vista"), "vista");
  assert.equal(leerInvitacion("otra cosa"), null);
  assert.equal(leerInvitacion(null), null);
  // Un voto que cuenta la deja pendiente; si ya se le invitó, no vuelve.
  assert.equal(trasUnVoto(null), "toca");
  assert.equal(trasUnVoto("toca"), "toca");
  assert.equal(trasUnVoto("vista"), "vista");

  const lista = { invitacion: "toca", forma: "boton", celular: true, ocupada: false } as const;
  assert.ok(tocaInvitar(lista));
  assert.ok(!tocaInvitar({ ...lista, invitacion: null }), "todavía no vota");
  assert.ok(!tocaInvitar({ ...lista, invitacion: "vista" }), "ya se le invitó");
  assert.ok(!tocaInvitar({ ...lista, celular: false }), "en la computadora no");
  assert.ok(!tocaInvitar({ ...lista, ocupada: true }), "con una hoja, una firma o un paso de la guía, espera");
  assert.ok(!tocaInvitar({ ...lista, forma: "puesta" }), "ya la abrió desde el ícono");
});

test("solo se invita donde un toque basta: en iPhone los pasos esperan en Ajustes", () => {
  assert.deepEqual(FORMAS_QUE_INVITAN, ["boton"]);
  for (const forma of ["iphone", "menu", "otroAparato", "puesta"] satisfies Forma[]) {
    assert.ok(!tocaInvitar({ invitacion: "toca", forma, celular: true, ocupada: false }), forma);
  }
});

test("el guion guarda el aviso del navegador y apunta cuando el ícono ya quedó puesto", () => {
  const oyentes = new Map<string, (e: unknown) => void>();
  const avisados: string[] = [];
  const guardado = new Map<string, string>();
  const window: Record<string, unknown> = {};
  class Event { type: string; constructor(type: string) { this.type = type; } }
  new Function("window", "addEventListener", "dispatchEvent", "localStorage", "Event", GUION_DE_INSTALAR)(
    window,
    (nombre: string, f: (e: unknown) => void) => oyentes.set(nombre, f),
    (e: Event) => avisados.push(e.type),
    { setItem: (k: string, v: string) => guardado.set(k, v) },
    Event,
  );
  assert.deepEqual([...oyentes.keys()].sort(), ["appinstalled", "beforeinstallprompt"]);

  // El navegador avisa: se guarda, y no enseña su propia tira.
  let detenido = false;
  const aviso = { preventDefault: () => { detenido = true; } };
  oyentes.get("beforeinstallprompt")!(aviso);
  assert.ok(detenido);
  assert.equal(window.vrInstalar, aviso);
  assert.deepEqual(avisados, [CLAVE_DE_LA_INVITACION]);

  // El ícono quedó puesto: ya no hay aviso que usar ni invitación que hacer.
  oyentes.get("appinstalled")!({});
  assert.equal(window.vrInstalar, null);
  assert.equal(guardado.get(CLAVE_DE_LA_INVITACION), "vista");
  assert.equal(avisados.length, 2);
});

test("el guion no lleva nada que escriba la gente y usa la misma clave que el resto", () => {
  assert.doesNotMatch(GUION_DE_INSTALAR, /[<>`]/);
  assert.ok(GUION_DE_INSTALAR.includes(`"${CLAVE_DE_LA_INVITACION}"`));
});

test("cada idioma dice lo mismo del ícono, con los dos pasos de iPhone", () => {
  for (const [codigo, t] of Object.entries(DICCIONARIOS)) {
    const a = t.ajustes;
    assert.ok(a.abrir && a.titulo, codigo);
    // El nombre del botón es corto: va también en la invitación, junto a "Ahora no".
    assert.ok(a.icono.boton.length <= 22, `${codigo}: ${a.icono.boton}`);
    assert.ok(a.invitacion.titulo.length <= 60, `${codigo}: ${a.invitacion.titulo}`);
    assert.notEqual(a.icono.iphone.compartir, a.icono.iphone.agregar);
    for (const texto of [a.icono.titulo, a.icono.puesta, a.invitacion.titulo]) assert.ok(texto.includes("voteRanking"), `${codigo}: ${texto}`);
    // «Guardar y salir» cabe en un botón de celular, y lo que se dice al salir no repite el botón.
    assert.ok(a.guardar.boton.length <= 26, `${codigo}: ${a.guardar.boton}`);
    assert.ok(a.guardar.nota && a.guardar.dicho, codigo);
    assert.notEqual(a.guardar.dicho, a.guardar.boton);
  }
  // El botón lleva las palabras con que se pidió.
  assert.equal(DICCIONARIOS.es.ajustes.guardar.boton, "Guardar y salir");
});

test("«Guardar y salir» cierra la hoja y deja dicho, un momento, que quedó guardado", () => {
  const vistos: string[] = [];
  const dejar = oirAjustes(() => vistos.push(`${ajustesAbiertos() ? "abierta" : "cerrada"}${ajustesGuardados() ? ", guardado" : ""}`));
  try {
    abrirAjustes();
    assert.equal(ajustesAbiertos(), true);
    assert.equal(ajustesGuardados(), false);
    guardarYSalir();
    assert.equal(ajustesAbiertos(), false);
    assert.equal(ajustesGuardados(), true);
    // Cerrar con la ✕ no dice nada, y abrir otra vez quita lo dicho.
    abrirAjustes();
    assert.equal(ajustesGuardados(), false);
    cerrarAjustes();
    assert.equal(ajustesGuardados(), false);
    assert.deepEqual(vistos, ["abierta", "cerrada, guardado", "cerrada", "abierta", "cerrada"]);
    assert.ok(RATO_DE_LA_PALOMITA >= 2000 && RATO_DE_LA_PALOMITA <= 4000, "la palomita dura lo justo para verse");
  } finally {
    dejar();
  }
});
