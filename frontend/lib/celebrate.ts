// La fiesta del voto, en dos tiempos (docs/DISENO.md, sección 4):
//   1. Al firmar: un estallido corto. El voto va en camino.
//   2. Al confirmarse en la cadena: la fiesta grande, con la guirnalda
//      del disfraz puesto (docs/DISFRACES.md), cañones de papel, listones, cohetes y la fanfarria.
// También da las gracias por un apoyo al proyecto (docs/APOYO.md), despide a
// los temas que se van y cierra la temporada.
// `power` va de 1 (voto gratis) hacia arriba: más papel, más notas, más rato.
// Qué sale en cada una lo dice lib/fiesta/voto.ts; aquí solo se juntan el
// sonido, la vibración y el dibujo, que se descarga la primera vez que hace
// falta. Con las animaciones en pausa (por el botón de la cabecera o por
// "reducir movimiento" del sistema) no se anima nada: quedan el sonido, si
// está encendido, y el sello fijo que muestra la página.
import { animacionesEnPausa } from "./animaciones";
import type { FinDeFiesta } from "./fiesta/funcion";
import type { Guion } from "./fiesta/voto";
import { fanfare, farewell, signedSound, thanks, thunder } from "./sound";

export { setSoundEnabled, soundEnabled } from "./sound";
export type { FinDeFiesta } from "./fiesta/funcion";

/** Una vibración corta en el celular. Cuenta como movimiento: se omite con las animaciones en pausa. */
export function haptic(pattern: number[]) {
  if (animacionesEnPausa()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Sin vibración: no pasa nada.
  }
}

type Guiones = typeof import("./fiesta/voto");

/** Descarga el dibujo de la fiesta antes de que haga falta (al abrir la hoja del voto). */
export function prepareParty() {
  if (animacionesEnPausa()) return;
  void Promise.all([import("./fiesta/funcion"), import("./fiesta/voto")]).catch(() => undefined);
}

/**
 * Saca una fiesta. La promesa se cumple cuando termina: ahí es donde entrarán
 * el avatar, el premio y el Ranking Ribbon (docs/VOTO_Y_FIESTA.md, sección 8).
 */
async function party(elige: (g: Guiones) => Guion, vibra: number[]): Promise<FinDeFiesta> {
  if (animacionesEnPausa()) return "quieta";
  haptic(vibra);
  try {
    const [{ ponEnEscena }, guiones] = await Promise.all([import("./fiesta/funcion"), import("./fiesta/voto")]);
    const guion = elige(guiones);
    const fin = ponEnEscena(guion);
    if (guion.truenos.length) thunder(guion.truenos);
    return await fin;
  } catch {
    // Sin red para bajar el dibujo: la página ya dice todo por escrito.
    return "quieta";
  }
}

/** Primer tiempo: el voto quedó firmado y va en camino. Corto y ligero. */
export function celebrateSigned(power = 1) {
  signedSound();
  return party((g) => g.guionDeFirma(power), [20]);
}

/**
 * Segundo tiempo: la cadena confirmó el voto. La fiesta grande. `breve`: la
 * versión corta, de cuatro segundos y con la mitad del papel, para quien ya
 * votó varias veces hoy (lib/momento.ts).
 */
export function celebrateConfirmed(power = 1, breve = false) {
  fanfare(power + 1);
  return party(
    (g) => (breve ? g.aligera(g.guionDelVoto(power), 0.5) : g.guionDelVoto(power)),
    power >= 3 ? [30, 50, 30, 50, 90] : [30, 50, 60],
  );
}

/**
 * Las gracias por un apoyo al proyecto (docs/APOYO.md): baja la guirnalda y
 * el papel salta desde las dos orillas, como un aplauso. `power` va
 * de 1 a 5 según el monto: más papel y un poco más de rato, nunca más ruido.
 */
export function celebrateSupport(power = 1) {
  const fuerza = Math.max(1, Math.min(5, Math.floor(power)));
  thanks(fuerza);
  return party((g) => g.guionDelApoyo(fuerza), fuerza >= 3 ? [25, 40, 25, 40, 70] : [25, 40, 50]);
}

/**
 * La fiesta de despedida de un tema que dejó el ranking general
 * (docs/IDENTIDAD.md): la guirnalda baja una última vez y el papel cae
 * despacio, sin estallar, mientras la marimba baja la escala.
 */
export function celebrateFarewell() {
  farewell();
  return party((g) => g.guionDeDespedida(), [40]);
}

/** La temporada cerró mientras la persona miraba la cuenta regresiva. */
export function celebrateSeasonClose() {
  fanfare(6);
  return party((g) => g.guionDelCierre(), [40, 60, 40, 60, 120]);
}

/** Celebra un voto de una sola vez (la prueba de la portada). */
export function celebrate(power = 1) {
  return celebrateConfirmed(power);
}

/** Peso de la celebración según los drops pagados: 1 para el voto gratis. */
export function powerForDrops(drops: number, unitDrops: number): number {
  if (drops <= 1) return 1;
  return 1 + Math.round(Math.sqrt(drops / Math.max(1, unitDrops)));
}
