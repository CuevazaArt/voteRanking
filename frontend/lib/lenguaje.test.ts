// El lenguaje sonoro (docs/SONIDO_Y_ANIMACION.md): cada cosa que vive un fan suena a
// su familia, y lo que se oye, lo que vibra y lo que se lee dicen lo mismo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ESTADOS, type Estado } from "./fases.ts";
import { ForumProblem } from "./forumApi.ts";
import { DE } from "./i18n/de.ts";
import { EN } from "./i18n/en.ts";
import { ES } from "./i18n/es.ts";
import { JA } from "./i18n/ja.ts";
import { KO } from "./i18n/ko.ts";
import { PT } from "./i18n/pt.ts";
import { anotarFrase, DEL_ESTADO, dicha, familiaDe, familiaDelCodigo, familiaDeLaFrase, type Familia } from "./lenguaje.ts";
import { ponerAudio } from "./pruebas/audio.ts";
import { familiasEn } from "./pruebas/oido.ts";
import { textoDelProblema } from "./problemas.ts";
import { WalletProblem } from "./wallets/types.ts";

const p = ponerAudio();
const vibro: string[] = [];
Object.defineProperty(navigator, "vibrate", { value: (patron: number[]) => vibro.push(patron.join(" ")), configurable: true });
Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
const { say, setSoundEnabled, setUiSoundEnabled, wakeOnTouch } = await import("./sound.ts");
const { sentir } = await import("./tactoDelVoto.ts");
wakeOnTouch();
p.toca([]);
p.contextos[0].permite();
/** Lo que se oye al hacer algo. */
const oye = (haz: () => void) => {
  p.pasan(3000);
  const antes = p.notas.length;
  haz();
  return familiasEn(p.notas.slice(antes));
};

test("cada estado del voto suena a su familia, y a nada más", () => {
  const SUENA: Record<Estado, Familia | null> = {
    cargando: null, conectando: null, abierto: null,
    te_toca: "toca", conectado: "chico", escribiendo: "camino", en_fila: "sigue", tarda: "sigue",
    exito: "exito", cancelado: "vuelta", no_entro: "fallo", no_conto: "fallo", falla: "error",
  };
  for (const [estado, familia] of Object.entries(SUENA) as [Estado, Familia | null][]) {
    assert.deepEqual(oye(() => sentir(estado)), familia ? [familia] : [], estado);
  }
});

test("el éxito del voto solo suena cuando el ledger ya lo contó", () => {
  const conExito = (Object.keys(DEL_ESTADO) as Estado[]).filter((e) => DEL_ESTADO[e] === "exito");
  assert.deepEqual(conExito, ["exito"]);
  // Ningún problema suena a éxito ni a que algo se guardó, traiga el código que traiga.
  for (const t of [ES.foro.errores, ES.wallet.errores]) {
    for (const codigo of Object.keys(t)) assert.ok(["toca", "vuelta", "fallo", "error"].includes(familiaDelCodigo(codigo)), codigo);
  }
});

test("lo que vibra y lo que suena salen juntos y dicen lo mismo", () => {
  // Con la misma vibración, la misma familia: nadie siente un aviso y oye otro.
  const porPatron = new Map<string, Set<Familia | null>>();
  for (const [estado, { vibra }] of Object.entries(ESTADOS) as [Estado, { vibra: readonly number[] }][]) {
    if (vibra.length) porPatron.set(vibra.join(" "), (porPatron.get(vibra.join(" ")) ?? new Set()).add(DEL_ESTADO[estado]));
    // Y no hay vibración sin sonido. "Conectando" contesta al toque, que ya sonó.
    if (vibra.length && estado !== "conectando") assert.ok(DEL_ESTADO[estado], `${estado} vibra y no suena`);
  }
  for (const [patron, familias] of porPatron) {
    const mal = [...familias].filter((f) => f === "fallo" || f === "error").length;
    assert.ok(mal === 0 || mal === familias.size, `${patron}: ${[...familias].join(", ")}`);
  }
  vibro.length = 0;
  assert.deepEqual(oye(() => sentir("te_toca")), ["toca"]);
  assert.deepEqual(vibro, [ESTADOS.te_toca.vibra.join(" ")]);
});

test("una falla suena a su causa: fallo si todo funcionaba, error si algo se cayó", () => {
  assert.deepEqual(oye(() => { sentir("conectando"); sentir("falla", true, "fallo"); }), ["fallo"]);
  assert.deepEqual(oye(() => { sentir("conectando"); sentir("falla", true, "error"); }), ["error"]);
  // La causa solo cambia una falla.
  assert.deepEqual(oye(() => sentir("cancelado", true, "error")), ["vuelta"]);
});

test("en la hoja, la firma y el voto contado los suena la fiesta: aquí no se repiten", () => {
  assert.deepEqual(oye(() => { sentir("escribiendo", true); sentir("exito", true); }), []);
  assert.deepEqual(oye(() => sentir("no_conto", true)), ["fallo"]);
});

test("lo que pasa mientras la persona está en Xaman espera a que vuelva, y suena solo lo último", () => {
  assert.deepEqual(oye(() => { p.esconde(); sentir("te_toca"); sentir("escribiendo"); sentir("exito"); }), []);
  assert.deepEqual(oye(() => p.regresa()), ["exito"]);
  assert.deepEqual(oye(() => { p.esconde(); p.regresa(); }), []);
  // Si lo dicen dos a la vez, el dibujo y quien conecta, es una sola noticia.
  assert.deepEqual(oye(() => { p.esconde(); sentir("cancelado"); say("vuelta"); p.regresa(); }), ["vuelta"]);
  assert.deepEqual(oye(() => { p.esconde(); say("error"); sentir("conectado"); p.regresa(); }).at(-1), "chico");
});

test("la misma noticia dos veces suena una; otra distinta corta la que iba", () => {
  assert.deepEqual(oye(() => { say("error"); p.pasan(200); say("error"); }), ["error"]);
  const antes = p.notas.length;
  assert.deepEqual(oye(() => { say("chico"); p.pasan(100); say("toca"); }), ["chico", "toca"]);
  const primera = p.notas[antes].sale!.va!.va!;
  assert.equal(primera.gain.cambios.at(-1)?.a, 0);
  // Pasado un rato, repetirla sí es otra.
  assert.deepEqual(oye(() => { say("fallo"); p.pasan(1000); say("fallo"); }), ["fallo", "fallo"]);
});

test("quien apagó el sonido no oye nada; quien apagó solo el de los toques sí oye en qué terminó", () => {
  setSoundEnabled(false);
  assert.deepEqual(oye(() => { for (const f of ["toca", "chico", "exito", "fallo", "error"] as const) { say(f); p.pasan(1000); } }), []);
  assert.deepEqual(oye(() => { p.esconde(); say("exito"); p.regresa(); }), []);
  setSoundEnabled(true);
  setUiSoundEnabled(false);
  assert.deepEqual(oye(() => say("fallo")), ["fallo"]);
  setUiSoundEnabled(true);
});

/** Los códigos de cada lista que no son un fallo. Un código nuevo entra aquí o suena a fallo: se decide al escribirlo. */
const NO_SON_FALLO = {
  wallet: {
    cancelada: "vuelta", sigue_abierta: "toca",
    conectar: "error", sin_clave: "error", no_es_prueba: "error", no_lista: "error", sin_solicitud: "error", sin_cuenta: "error",
    sin_firma: "error", tarda_conectar: "error", tarda: "error", sin_revisar: "error",
  },
  foro: {
    age_required: "toca",
    error: "error", offline: "error", no_server: "error", bad_server: "error", busy: "error", chain_unavailable: "error", no_chain: "error",
    xaman_unavailable: "error", receipt_unavailable: "error", bad_receipt: "error", single_off: "error", translation_failed: "error",
    images_down: "error", images_busy: "error",
  },
} as const;

test("cada código de error tiene su familia, y ninguna lista trae uno que ya no existe", () => {
  for (const [de, textos] of [["wallet", ES.wallet.errores], ["foro", ES.foro.errores]] as const) {
    const aparte: Record<string, Familia> = NO_SON_FALLO[de];
    for (const codigo of Object.keys(aparte)) assert.ok(Object.hasOwn(textos, codigo), `${codigo} no tiene frase`);
    for (const codigo of Object.keys(textos)) assert.equal(familiaDelCodigo(codigo), aparte[codigo] ?? "fallo", codigo);
  }
});

test("lo que dice que algo no contesta o no está listo no suena a fallo de la persona", () => {
  // Por si llega un código nuevo: la frase en inglés delata que se cayó algo nuestro.
  const caido = /(isn't|not) (answering|responding|ready)|couldn't (reach|check)|no connection|went wrong/i;
  for (const [codigo, frase] of [...Object.entries(EN.foro.errores), ...Object.entries(EN.wallet.errores)]) {
    if (caido.test(frase)) assert.equal(familiaDelCodigo(codigo), "error", `${codigo}: ${frase}`);
  }
});

test("la familia viaja con la frase, en los seis idiomas", () => {
  for (const t of [ES, EN, DE, PT, JA, KO]) {
    const textos = { foro: t.foro.errores as Record<string, string>, wallet: t.wallet.errores as Record<string, string> };
    for (const err of [new ForumProblem("no_server"), new ForumProblem("nickname_taken"), new WalletProblem("tarda_firma"), new WalletProblem("conectar")]) {
      const frase = anotarFrase(textoDelProblema(err, textos, "?"), err);
      assert.notEqual(frase, "?");
      assert.equal(familiaDeLaFrase(frase), familiaDe(err));
    }
  }
  assert.equal(familiaDeLaFrase("nunca la dijo nadie"), null);
  assert.equal(dicha("No firmaste", "vuelta"), "No firmaste");
  assert.equal(familiaDeLaFrase("No firmaste"), "vuelta");
});

test("lo que se rompe sin código es un error: nadie lo esperaba", () => {
  for (const err of [new TypeError("x is not a function"), new Error("?"), null, undefined, "texto", { code: "ACTION_REJECTED" }]) assert.equal(familiaDe(err), "error");
  assert.equal(familiaDe(Object.assign(new Error("?"), { name: "Cancelada" })), "vuelta");
});
