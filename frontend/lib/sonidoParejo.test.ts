// Que el sonido no falle unas veces sí y otras no (docs/SONIDO_Y_ANIMACION.md):
// al volver de Xaman, con el audio dormido, y un solo sonido por toque.
// El audio que se queda pasmado, en sonidoPasmado.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ponerAudio, respira } from "./pruebas/audio.ts";

const p = ponerAudio();
const s = await import("./sound.ts");
const { contextos, notas } = p;
const BOTON = ["button"];
const CASILLA = ['input[type="checkbox"]'];
/** Las notas que pidió `haz`. */
const pide = (haz: () => void) => { const antes = notas.length; haz(); return notas.length - antes; };
const TECLA = 3; // cada tecla de marimba: la nota, su armónico y el golpe
const suena = { tap: TECLA, switch: 2 * TECLA, chico: 4 * TECLA };

test("todo lo que se toca contesta, una sola vez, sin que nadie se lo pida", async () => {
  s.wakeOnTouch();
  s.answerTouches();
  // El primer toque despierta el audio y además se oye.
  p.toca(BOTON);
  assert.equal(contextos.length, 1);
  p.pasan(300);
  assert.equal(pide(() => contextos[0].permite()), suena.tap);
  const toque = (que: string[], alTocar?: () => void) => { p.pasan(1000); return pide(() => p.toca(que, alTocar)); };

  assert.equal(toque(BOTON), suena.tap);
  assert.equal(toque(["a[href]"]), suena.tap);
  assert.equal(toque(CASILLA), suena.switch);
  assert.equal(toque([]), 0, "tocar donde no hay nada no suena");
  assert.equal(toque(["button", '[aria-disabled="true"]']), 0, "un botón impedido no contesta");
  assert.equal(toque(["button", "[data-sin-sonido]"]), 0);
  // El componente que ya pedía su toque no lo repite.
  assert.equal(toque(BOTON, () => s.cue("tap")), suena.tap);
  // Si dice otra cosa, suena esa, y la del toque se corta.
  const antes = notas.length;
  assert.equal(toque(BOTON, () => s.say("chico")), suena.tap + suena.chico);
  const delToque = salidaDe(antes);
  assert.equal(delToque.gain.cambios.at(-1)?.a, 0, "la tecla del toque se calla");
  assert.notEqual(salidaDe(notas.length - 1).gain.cambios.at(-1)?.a, 0, "lo que dice, no");
  // Y si ya había sonado algo, como la pieza que cae al soltarla, el clic que manda el navegador no suma otra.
  p.pasan(1000);
  s.ribbonDrop(3, 10);
  assert.equal(pide(() => p.toca(BOTON)), 0);
});
/** Por dónde sale una nota: la toma del toque o, si es de la fiesta, la salida de la fiesta. */
function salidaDe(i: number) {
  let n = notas[i].sale!;
  while (n.va?.va?.va?.va) n = n.va; // toma -> toques -> volumen -> bocina, sin compresor; fiesta -> compresor -> volumen -> bocina
  return n;
}

test("la primera nota se pide con ventaja: pedida para «ahora» llega tarde y pierde su golpe", () => {
  p.pasan(1000);
  const antes = notas.length;
  p.toca(BOTON);
  const ventaja = notas[antes].cuando - contextos[0].currentTime;
  assert.ok(ventaja >= 0.02 && ventaja <= 0.05, `${ventaja} s: ni tarde ni que se note la espera`);
});

test("arrastrar no es tocar, el teclado sí, y lo que toca la propia página no", () => {
  p.pasan(1000);
  assert.equal(pide(() => p.toca(BOTON, undefined, { clientX: 60, clientY: 5 })), 0);
  p.pasan(1000);
  assert.equal(pide(() => p.manda("click", BOTON, { detail: 0, clientX: 300, clientY: 200 })), suena.tap);
  p.pasan(1000);
  assert.equal(pide(() => p.manda("click", BOTON, { isTrusted: false })), 0);
});

test("el voto que se confirma mientras la persona está en Xaman se oye al volver", () => {
  p.pasan(1000);
  p.esconde();
  // Las dos llegan con la página oculta. Al volver suena la última: la fiesta grande, no las dos encimadas.
  assert.equal(pide(() => { s.signedSound(); p.pasan(4000); s.fanfare(1); }), 0);
  p.pasan(45_000);
  assert.ok(pide(() => p.regresa()) > 6 * TECLA - 1);
  p.pasan(1000);
  assert.equal(pide(() => { p.esconde(); p.regresa(); }), 0, "una sola vez");
});

test("si al volver el audio está dormido, se despierta solo y la fanfarria espera", async () => {
  p.pasan(1000);
  p.esconde();
  contextos[0].duerme();
  s.fanfare(1);
  p.regresa(); // aquí se pide despertar, sin que nadie toque nada
  assert.equal(pide(() => p.pasan(900)), 0);
  assert.ok(pide(() => contextos[0].permite()) > 0, "tardó 900 ms y la fiesta sigue: suena");
  // Un toque, en cambio, ya no contesta a nada si llega tan tarde.
  contextos[0].duerme();
  p.toca(BOTON);
  p.pasan(900);
  assert.equal(pide(() => contextos[0].permite()), 0);
});

test("mientras el audio despierta no se amontona nada: de cada clase, lo último", async () => {
  p.pasan(1000);
  contextos[0].duerme();
  s.cue("switch"); s.cue("tap"); s.cue("switch");
  p.pasan(100);
  assert.equal(pide(() => contextos[0].permite()), suena.switch);
});

test("apagar calla lo que iba sonando y olvida lo que esperaba", async () => {
  p.pasan(1000);
  p.toca(BOTON);
  const deLosToques = salidaDe(notas.length - 1).va!;
  p.pasan(1000);
  s.fanfare(5);
  const deLaFiesta = salidaDe(notas.length - 1);
  assert.notEqual(deLaFiesta, deLosToques);
  s.setSoundEnabled(false);
  for (const salida of [deLosToques, deLaFiesta]) assert.equal(salida.gain.cambios.at(-1)?.a, 0);
  assert.equal(pide(() => { p.toca(BOTON); s.fanfare(1); s.say("error"); s.cue("switch"); s.ribbonDrop(0, 5); }), 0);
  p.esconde();
  s.setSoundEnabled(true);
  s.fanfare(1);
  s.setSoundEnabled(false);
  assert.equal(pide(() => p.regresa()), 0, "tampoco lo que esperaba a que volviera");
  // Encenderlo contesta en el momento, y lo que sigue ya se oye.
  p.pasan(1000);
  assert.ok(pide(() => s.switchSound(true)) > 0);
  p.pasan(1000);
  assert.equal(pide(() => p.toca(BOTON)), suena.tap);
  // El ajuste de los toques apaga los toques y nada más: en qué terminó algo se sigue diciendo.
  s.setUiSoundEnabled(false);
  p.pasan(1000);
  assert.equal(pide(() => { p.toca(BOTON); s.cue("switch"); }), 0);
  assert.equal(pide(() => s.say("chico")), suena.chico);
  assert.ok(pide(() => s.fanfare(1)) > 0);
  s.setUiSoundEnabled(true);
});

test("la música baja mientras suena la fanfarria, y vuelve", () => {
  p.pasan(1000);
  const musica = s.musicOutput(contextos[0] as never) as unknown as { gain: { cambios: { a: number; cuando: number }[] } };
  const antes = musica.gain.cambios.length;
  s.fanfare(1);
  const [baja, vuelve] = musica.gain.cambios.slice(antes);
  assert.ok(baja.a < 0.5);
  assert.equal(vuelve.a, 1);
  assert.ok(vuelve.cuando > baja.cuando + 0.5);
  p.pasan(1000);
  const quieta = musica.gain.cambios.length;
  p.toca(BOTON);
  assert.equal(musica.gain.cambios.length, quieta, "un toque no la mueve");
});

test("los truenos van con el dibujo: si el audio tardó, los que ya se vieron no suenan", () => {
  p.pasan(1000);
  contextos[0].duerme();
  s.thunder([0.2, 3]);
  p.pasan(1500);
  const antes = notas.length;
  contextos[0].permite();
  assert.ok(notas.length > antes);
  const aLas = contextos[0].currentTime;
  assert.ok(notas.slice(antes).every((n) => n.cuando >= aLas + 1.4), "el segundo, a su hora");
});
