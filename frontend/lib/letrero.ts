// El letrero del sonido en el teatro (docs/SONIDO_Y_ANIMACION.md): el sonido
// empieza encendido y, en las dos primeras visitas, un letrero dice cómo oírlo y
// deja bajarlo o apagarlo ahí mismo. Después ya no sale: quien quiera cambiarlo
// tiene el altavoz de la cabecera y Ajustes.
import { soundEnabled, soundTouched } from "./sound.ts";

/** En cuántas visitas sale. */
export const VISITAS = 2;
const CLAVE = "vr-letrero-sonido";
/** Una visita es lo que dura la pestaña: volver a la portada no gasta otra. */
const DE_ESTA_VISITA = "vr-letrero-visto";

/** ¿Le toca ver el letrero? No a quien ya eligió cómo lo quiere, ni a quien ya lo vio. */
export function tocaLetrero(): boolean {
  if (!soundEnabled() || soundTouched()) return false;
  try {
    return !sessionStorage.getItem(DE_ESTA_VISITA) && Number(localStorage.getItem(CLAVE) ?? 0) < VISITAS;
  } catch {
    return false; // sin dónde apuntarlo saldría siempre
  }
}

/** La persona lo tuvo a la vista: esta visita ya cuenta. */
export function vioElLetrero() {
  try {
    if (sessionStorage.getItem(DE_ESTA_VISITA)) return;
    sessionStorage.setItem(DE_ESTA_VISITA, "1");
    localStorage.setItem(CLAVE, String(Number(localStorage.getItem(CLAVE) ?? 0) + 1));
  } catch {
    // Sin almacenamiento no sale (tocaLetrero).
  }
}
