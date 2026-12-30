// La vibración y el sonido de cada estado del voto (docs/FASES_DEL_VOTO.md,
// sección 5). Los patrones viven en lib/fases.ts, junto al estado: son los de la
// muestra aprobada el 24 de diciembre de 2026. Qué sonido le toca lo dice
// lib/lenguaje.ts. Salen juntos y de aquí, para que digan siempre lo mismo.
//
// Solo vibra donde el navegador lo ofrece (Android). Safari en iPhone no deja:
// ahí quedan el dibujo y el texto. Vibrar cuenta como movimiento: con las
// animaciones en pausa no vibra.
import { animacionesEnPausa } from "./animaciones.ts";
import { ESTADOS, type Estado } from "./fases.ts";
import { DEL_ESTADO, type Familia } from "./lenguaje.ts";
import { say } from "./sound.ts";

/** Lo último que se sintió en esta página. La hoja, la barra y el botón de conectar
 * pueden decir el mismo estado, juntos o uno tras otro: vibra una sola vez. */
let ultimo: Estado | null = null;
let soltarPendiente = () => {};

function vibrar(patron: readonly number[]) {
  if (animacionesEnPausa()) return;
  try {
    navigator.vibrate?.([...patron]);
  } catch {
    // Sin vibración: no pasa nada.
  }
}

/**
 * Se entró a un estado. Mientras la persona está en Xaman la página no puede
 * vibrar: entonces el toque la espera, y es el del estado que encuentra al
 * volver. `conFiesta`: la fiesta (lib/celebrate.ts) ya suena al firmar y al
 * contar y, si se ve, también vibra. `causa`: de qué familia es una falla.
 */
export function sentir(estado: Estado, conFiesta = false, causa: Familia | null = null): void {
  if (estado === ultimo) return;
  ultimo = estado;
  soltarPendiente();
  const patron: readonly number[] = ESTADOS[estado].vibra;
  const deLaFiesta = conFiesta && (estado === "escribiendo" || estado === "exito");
  const familia = deLaFiesta ? null : (estado === "falla" && causa) || DEL_ESTADO[estado];
  if (!patron.length && !familia) return;
  if (document.visibilityState !== "hidden") {
    if (!deLaFiesta) vibrar(patron);
    if (familia) say(familia);
    return;
  }
  const alVer = () => {
    if (document.visibilityState === "hidden") return;
    soltarPendiente();
    vibrar(patron);
    if (familia) say(familia);
  };
  document.addEventListener("visibilitychange", alVer);
  soltarPendiente = () => { document.removeEventListener("visibilitychange", alVer); soltarPendiente = () => {}; };
}
