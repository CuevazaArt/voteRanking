import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  countdownNotes, cueNotes, familyNotes, fanfareNotes, farewellNotes, guideNotes, ribbonDropNotes, ribbonFreq, settingValue, signedNotes, SOUND_DEFAULTS, soundOnNotes,
  thanksNotes, type Note,
} from "./sound.ts";
import { FAMILIAS } from "./lenguaje.ts";

const CUES = ["tap", "switch"] as const;
/** Las de un momento chico: el voto que cuenta trae la fanfarria. */
const CHICAS = FAMILIAS.filter((f) => f !== "exito");
const end = (notes: Note[]) => Math.max(...notes.map((n) => n.at + n.length));
const loudest = (notes: Note[]) => Math.max(...notes.map((n) => n.gain));
const marimba = (notes: Note[]) => notes.filter((n) => n.voice === "marimba");
const everything = (): Note[] => [
  ...[1, 2, 3, 5, 10].flatMap((power) => fanfareNotes(power)), ...signedNotes(),
  ...CUES.flatMap((c) => cueNotes(c)), ...FAMILIAS.filter((f) => f !== "error").flatMap((f) => familyNotes(f)), ...countdownNotes(), ...countdownNotes(true), ...farewellNotes(),
  ...[1, 3, 5].flatMap((power) => thanksNotes(power)), ...soundOnNotes(), ...ribbonDropNotes(0, 10), ...ribbonDropNotes(5, 10),
  ...[0, 1, 2].flatMap((paso) => guideNotes(paso)),
];

test("la fanfarria crece con el peso del voto", () => {
  const free = fanfareNotes(1);
  const strong = fanfareNotes(5);
  // El voto gratis: tres terceras de marimba (seis teclas) y una palmada.
  assert.equal(marimba(free).length, 6);
  assert.equal(free.filter((n) => n.voice === "palma").length, 1);
  assert.ok(strong.length > free.length);
  assert.ok(end(strong) > end(free));
  // Un voto fuerte cierra con un acorde de tres teclas que suenan juntas.
  const last = strong.at(-1)!;
  assert.equal(marimba(strong).filter((n) => n.at === last.at).length, 3);
  // Y entre más peso, más alto llega la melodía.
  const top = (notes: Note[]) => Math.max(...marimba(notes).map((n) => n.freq));
  assert.ok(top(fanfareNotes(3)) > top(fanfareNotes(2)));
  assert.ok(top(fanfareNotes(2)) > top(free));
  // Desde el tercer voto hay redoble, y los de más peso redoblan el doble.
  assert.ok(end(fanfareNotes(3)) > end(fanfareNotes(2)) + 0.3);
  assert.ok(end(strong) > end(fanfareNotes(3)));
  // El peso tiene tope: un voto enorme no alarga la fiesta sin fin.
  assert.deepEqual(fanfareNotes(50), fanfareNotes(5));
});

test("la marimba canta en terceras: cada golpe de la subida lleva dos teclas", () => {
  for (const power of [1, 2, 3, 5]) {
    const notes = marimba(fanfareNotes(power));
    const first = notes.filter((n) => n.at === 0);
    assert.equal(first.length, 2);
    const ratio = first[1].freq / first[0].freq;
    assert.ok(ratio > 1.18 && ratio < 1.27, `tercera, no ${ratio}`);
  }
});

test("las notas son audibles y no saturan", () => {
  for (const n of everything()) {
    if (n.voice === "palma" || n.voice === "sonaja") {
      // No son notas: la frecuencia es el color del ruido.
      assert.ok(n.freq >= 1000 && n.freq <= 8000, `ruido en ${n.freq}`);
    } else {
      assert.ok(n.freq >= 200 && n.freq <= 2000, `frecuencia ${n.freq}`);
    }
    assert.ok(n.gain > 0 && n.gain <= 0.25, `volumen ${n.gain}`);
    assert.ok(n.length > 0 && n.at >= 0);
  }
});

test("toda la música está en sol mayor: ninguna tecla choca con otra", () => {
  // Sol, la, si, do, re, mi y fa sostenido, como semitonos desde do.
  const escala = new Set([7, 9, 11, 0, 2, 4, 6]);
  for (const n of marimba(everything())) {
    const semitonos = 12 * Math.log2(n.freq / 261.63);
    const cercano = Math.round(semitonos);
    assert.ok(Math.abs(semitonos - cercano) < 0.02, `afinación de ${n.freq}`);
    assert.ok(escala.has(((cercano % 12) + 12) % 12), `${n.freq} no está en sol mayor`);
  }
});

test("solo el error trae una nota de fuera, y suena junto a su vecina: por eso choca", () => {
  const notas = marimba(familyNotes("error")).filter((n) => n.at === 0 && n.freq > 500);
  assert.equal(notas.length, 2);
  assert.ok(Math.abs(12 * Math.log2(notas[1].freq / notas[0].freq) - 1) < 0.02, "a un semitono");
});

test("cada familia se reconoce: el dibujo de su melodía es suyo", () => {
  const arriba = (f: (typeof FAMILIAS)[number]) => {
    const por = new Map<number, number>();
    for (const n of marimba(familyNotes(f))) por.set(n.at, Math.max(por.get(n.at) ?? 0, n.freq));
    return [...por].sort(([a], [b]) => a - b).map(([, freq]) => freq);
  };
  const pasos = (f: (typeof FAMILIAS)[number]) => arriba(f).slice(1).map((x, i) => Math.sign(Math.round(12 * Math.log2(x / arriba(f)[i]))));
  // Te toca pregunta y el fallo contesta al revés: dos golpes iguales, y uno que sube o que baja.
  assert.deepEqual(pasos("toca"), [0, 1]);
  assert.deepEqual(pasos("fallo"), [0, -1]);
  assert.deepEqual(pasos("vuelta"), [-1]);
  assert.deepEqual(pasos("camino"), [1]);
  assert.deepEqual(pasos("sigue"), [0]);
  assert.deepEqual(pasos("chico"), [1, 1, 1]);
  assert.equal(new Set(FAMILIAS.map((f) => JSON.stringify(familyNotes(f)))).size, FAMILIAS.length);
  // Lo que termina bien cierra en sol, la nota de casa; el fallo no llega.
  const esSol = (freq: number) => Math.abs(((12 * Math.log2(freq / 392)) % 12 + 12.5) % 12 - 0.5) < 0.05;
  assert.ok(esSol(arriba("chico").at(-1)!) && esSol(arriba("vuelta").at(-1)!));
  assert.ok(!esSol(arriba("fallo").at(-1)!) && !esSol(arriba("camino").at(-1)!));
});

test("cada familia se oye en la bocina de un celular, que casi no da los graves", () => {
  // Cada golpe lleva al menos una nota de 490 hercios o más.
  for (const f of FAMILIAS) {
    for (const at of new Set(marimba(familyNotes(f)).map((n) => n.at))) {
      if (f === "camino" || f === "exito") continue; // la fanfarria sube: la reconoce lo que sigue
      assert.ok(marimba(familyNotes(f)).some((n) => n.at === at && n.freq > 490), `${f} en ${at}`);
    }
  }
});

test("los sonidos de la interfaz son más suaves que la fanfarria", () => {
  assert.ok(loudest(CUES.flatMap((c) => cueNotes(c))) < loudest(fanfareNotes(1)));
  for (const c of CUES) assert.ok(end(cueNotes(c)) < 0.5, `${c} es corto`);
  for (const f of CHICAS) {
    assert.ok(loudest(familyNotes(f)) < loudest(fanfareNotes(1)), `${f} es suave`);
    assert.ok(end(familyNotes(f)) < 0.8, `${f} es corto`);
  }
});

test("cada paso de la guía suena suave, corto y más alto que el anterior", () => {
  const pasos = [0, 1, 2].map((paso) => guideNotes(paso));
  for (const notas of pasos) {
    assert.ok(loudest(notas) < loudest(fanfareNotes(1)));
    assert.ok(end(notas) < 0.8);
    const salto = notas[1].freq / notas[0].freq;
    assert.ok(salto > 1.18 && salto < 1.34, `una tercera o una cuarta, no ${salto}`);
  }
  assert.ok(pasos[1][0].freq > pasos[0][0].freq && pasos[2][0].freq > pasos[1][0].freq);
  // Un paso que no existe no se sale del teclado.
  assert.deepEqual(guideNotes(9), pasos[2]);
  assert.deepEqual(guideNotes(-1), pasos[0]);
});

test("la firma suena antes y más corta que la fanfarria: la fiesta grande es al confirmarse", () => {
  const signed = signedNotes();
  assert.ok(end(signed) < end(fanfareNotes(1)));
  assert.ok(loudest(signed) < loudest(fanfareNotes(1)));
  // Sube: deja la frase abierta para que la fanfarria la cierre.
  assert.ok(signed[1].freq > signed[0].freq);
});

test("la cuenta atrás: un golpe por paso y el último se distingue", () => {
  const paso = countdownNotes();
  const ultimo = countdownNotes(true);
  assert.equal(paso.length, 1);
  assert.ok(marimba(ultimo)[0].freq > paso[0].freq);
  assert.ok(ultimo.some((n) => n.voice === "palma"));
  // Suena muchas veces seguidas: no debe cansar.
  assert.ok(loudest(paso) < loudest(fanfareNotes(1)));
});

test("la despedida baja, se va frenando y descansa en un acorde", () => {
  const notes = farewellNotes();
  const teclas = marimba(notes);
  const tiempos = [...new Set(teclas.map((n) => n.at))].sort((a, b) => a - b);
  const melodia = tiempos.slice(0, 8).map((at) => Math.max(...teclas.filter((n) => n.at === at).map((n) => n.freq)));
  for (let i = 1; i < melodia.length; i++) assert.ok(melodia[i] < melodia[i - 1], "la melodía baja");
  const pasos = tiempos.slice(1, 8).map((at, i) => at - tiempos[i]);
  for (let i = 1; i < pasos.length; i++) assert.ok(pasos[i] > pasos[i - 1], "cada paso es más lento");
  // El acorde final dura más que cualquier nota de la bajada y es más largo que la fanfarria del voto gratis.
  assert.ok(Math.max(...teclas.map((n) => n.length)) > 1);
  assert.ok(end(notes) > end(fanfareNotes(1)));
  // Es una despedida, no una alarma: más suave que la fanfarria más fuerte.
  assert.ok(loudest(notes) < loudest(fanfareNotes(5)));
});

test("las gracias por un apoyo: sube, descansa en un acorde y aplaude más con un apoyo más grande", () => {
  const chico = thanksNotes(1);
  const grande = thanksNotes(5);
  const teclas = marimba(chico);
  // Cuatro teclas que suben una por una y un acorde de cuatro que suenan juntas.
  const subida = teclas.slice(0, 4);
  for (let i = 1; i < subida.length; i++) {
    assert.ok(subida[i].freq > subida[i - 1].freq && subida[i].at > subida[i - 1].at);
  }
  const acorde = teclas.slice(4);
  assert.equal(acorde.length, 4);
  assert.equal(new Set(acorde.map((n) => n.at)).size, 1);
  assert.ok(acorde[0].at > subida[3].at);
  assert.ok(acorde.every((n) => n.length > 1));
  // El aplauso va después del acorde y crece con el apoyo; la melodía no cambia.
  const palmas = (notes: Note[]) => notes.filter((n) => n.voice === "palma");
  assert.ok(palmas(chico).every((n) => n.at > acorde[0].at));
  assert.ok(palmas(grande).length > palmas(chico).length);
  assert.deepEqual(marimba(grande), teclas);
  // La fuerza tiene tope y nunca es más fuerte que la fanfarria de un voto.
  assert.deepEqual(thanksNotes(50), grande);
  assert.deepEqual(thanksNotes(0), chico);
  assert.ok(loudest(grande) <= loudest(fanfareNotes(5)));
  // Dar las gracias no dura más que la despedida.
  assert.ok(end(grande) < end(farewellNotes()));
});

test("el sitio empieza con la música y los sonidos encendidos, por ahora", () => {
  // Pedido el 24 de diciembre de 2026. Si vuelve el silencio, cambian SOUND_DEFAULTS y estas dos líneas.
  assert.equal(SOUND_DEFAULTS.sound, true);
  assert.equal(SOUND_DEFAULTS.ui, true);
});

test("lo que la persona eligió manda sobre lo de partida", () => {
  for (const partida of [true, false]) {
    // Sin nada guardado, o con algo que no se entiende, vale lo de partida.
    for (const raro of [null, "", "true", "1", "ON", "encendido"]) assert.equal(settingValue(raro, partida), partida);
    assert.equal(settingValue("on", partida), true);
    assert.equal(settingValue("off", partida), false);
  }
});

test("ningún sonido de la fiesta suena sin mirar el ajuste", () => {
  const fuente = readFileSync(new URL("./sound.ts", import.meta.url), "utf8");
  // Solo dos funciones tocan sin preguntar: la prueba de la página de identidad
  // (cada sonido nace de un toque) y el saludo al encender, que nace del botón.
  const directas = [...fuente.matchAll(/^export function (\w+)\([^)]*\) \{\n((?:  .*\n)+?)\}/gm)]
    .filter(([, , cuerpo]) => /\b(play|sound)\(/.test(cuerpo) && !/soundEnabled\(\)/.test(cuerpo))
    .map(([, nombre]) => nombre);
  assert.deepEqual(directas.sort(), ["audition", "switchSound"]);
  assert.match(fuente, /export function switchSound\(on: boolean\) \{\n  setSoundEnabled\(on\);\n  if \(on\) sound\(/);
  // La fiesta pasa por `party`, que primero pregunta si el sonido está encendido.
  assert.match(fuente, /function party\(.*\) \{\n  if \(soundEnabled\(\)\) \{\n.*\n    return sound\(/);
  for (const nombre of ["signedSound", "fanfare", "farewell", "thanks"]) {
    assert.match(fuente, new RegExp(`export function ${nombre}\\([^)]*\\) \\{\\n  party\\(`), nombre);
  }
});

test("el saludo al encender es corto, sube y es más suave que la fanfarria", () => {
  const saludo = soundOnNotes();
  const teclas = marimba(saludo);
  assert.ok(end(saludo) < 0.7);
  assert.ok(loudest(saludo) < loudest(fanfareNotes(1)));
  for (let i = 1; i < teclas.length; i++) {
    assert.ok(teclas[i].freq > teclas[i - 1].freq && teclas[i].at > teclas[i - 1].at, "sube tecla por tecla");
  }
  assert.ok(saludo.some((n) => n.voice === "sonaja"));
});

test("la cinta: entre más arriba cae la pieza, más aguda suena", () => {
  for (const total of [2, 5, 10, 14, 18]) {
    const notas = Array.from({ length: total }, (_, i) => ribbonFreq(i, total));
    for (let i = 1; i < total; i++) assert.ok(notas[i] < notas[i - 1], `${total} piezas, lugar ${i + 1}`);
  }
  assert.ok(ribbonFreq(0, 1) > 0);
  // El primer lugar se premia con un acorde; los demás, un golpe corto.
  assert.ok(ribbonDropNotes(0, 10).length > ribbonDropNotes(1, 10).length);
  assert.ok(end(ribbonDropNotes(3, 10)) < 0.6);
  assert.ok(loudest(ribbonDropNotes(0, 10)) <= loudest(fanfareNotes(1)), "acompaña, no compite con la fanfarria");
});
