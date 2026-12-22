// El tacto del Ranking Ribbon (docs/CINTA.md, punto 3 de la revisión de la
// alpha: "Diseño con haptico y jugo"). Cada gesto tiene su vibración, corta y
// distinta, para que el dedo sepa qué pasó sin mirar.
//
// Solo vibra donde el navegador lo ofrece (Android). Safari en iPhone no tiene
// vibración desde la web: ahí el tacto es movimiento y sonido. Vibrar cuenta
// como movimiento: con las animaciones en pausa no vibra.
//
// PROVISIONAL: el proyecto de háptica de todo el sitio espera la evaluación de
// Juan (15 dic 2026: "dejemos pendiente el haptico para despues pero documenta
// su proyecto"). Estos patrones son solo los de la cinta y se cambian aquí.
import { animacionesEnPausa } from "./animaciones.ts";

/** Milisegundos: vibra, calla, vibra… Como los pide `navigator.vibrate`. */
export const TACTO = {
  /** La pieza se despega del listón. */
  levantar: [12],
  /** La pieza pasa sobre otro lugar mientras la llevan: apenas un roce. */
  paso: [5],
  /** Cae en su lugar: el golpe y su asiento. */
  soltar: [18, 28, 8],
  /** Cae en el primer lugar: tres golpes que crecen. */
  cima: [20, 36, 26, 36, 44],
  /** Topó con la orilla de la cinta: no hay más allá. */
  tope: [34],
  /** Regresó a donde estaba: dos toques iguales, "nada cambió". */
  regresar: [8, 44, 8],
} as const;

export type Toque = keyof typeof TACTO;

/** Lo que dura un patrón completo, con sus silencios. */
export const duracion = (toque: Toque): number => TACTO[toque].reduce((suma: number, ms) => suma + ms, 0);

/** Hace vibrar el gesto, donde se puede y si las animaciones no están en pausa. */
export function tocar(toque: Toque) {
  if (animacionesEnPausa()) return;
  try {
    navigator.vibrate?.([...TACTO[toque]]);
  } catch {
    // Sin vibración: no pasa nada.
  }
}
