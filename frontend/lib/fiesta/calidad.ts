// La calidad de la fiesta que eligió la persona en el teatro de la portada
// ("Completa", "Ligera" o "Quieta"). Vale para todas las fiestas del sitio y
// se recuerda en su navegador.
export type Calidad = "completa" | "ligera" | "quieta";

export const CLAVE_DE_CALIDAD = "vr-teatro-fiesta";
export const CALIDADES: readonly Calidad[] = ["completa", "ligera", "quieta"];

/** Lee una calidad guardada; cualquier otra cosa cuenta como "sin elección". */
export const leerCalidad = (valor: unknown): Calidad | null =>
  CALIDADES.includes(valor as Calidad) ? (valor as Calidad) : null;

/** La calidad elegida en este navegador, o null si no ha elegido. */
export function calidadGuardada(): Calidad | null {
  try {
    return leerCalidad(localStorage.getItem(CLAVE_DE_CALIDAD));
  } catch {
    return null;
  }
}
