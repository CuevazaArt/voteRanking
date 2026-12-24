// La vibración de cada estado del voto (docs/FASES_DEL_VOTO.md, sección 5). Los
// patrones viven en lib/fases.ts, junto al estado: son los de la muestra que
// Juan aprobó el 24 de diciembre de 2026.
//
// Solo vibra donde el navegador lo ofrece (Android). Safari en iPhone no deja:
// ahí quedan el dibujo y el texto. Vibrar cuenta como movimiento: con las
// animaciones en pausa no vibra.
import { animacionesEnPausa } from "./animaciones.ts";
import { ESTADOS, type Estado } from "./fases.ts";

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
 * volver. `conFiesta`: si se ve, ya vibra la fiesta (lib/celebrate.ts).
 */
export function sentir(estado: Estado, conFiesta = false): void {
  if (estado === ultimo) return;
  ultimo = estado;
  soltarPendiente();
  const patron: readonly number[] = ESTADOS[estado].vibra;
  if (!patron.length) return;
  if (document.visibilityState !== "hidden") {
    if (!(conFiesta && (estado === "escribiendo" || estado === "exito"))) vibrar(patron);
    return;
  }
  const alVer = () => {
    if (document.visibilityState === "hidden") return;
    soltarPendiente();
    vibrar(patron);
  };
  document.addEventListener("visibilitychange", alVer);
  soltarPendiente = () => { document.removeEventListener("visibilitychange", alVer); soltarPendiente = () => {}; };
}
