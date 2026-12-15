// Las animaciones se pueden pausar en todo el sitio con un botón de la
// cabecera (docs/SONIDO_Y_ANIMACION.md). El sitio arranca siguiendo al
// sistema: si la persona pidió "reducir movimiento", empieza en pausa. Lo que
// elija con el botón manda después, solo en este sitio y en este navegador.
//
// La elección vive en dos lugares que dicen lo mismo:
//  - en el navegador ("vr-animaciones"), para recordarla en la próxima visita;
//  - en <html data-animaciones="…">, para que el CSS la obedezca desde el
//    primer cuadro, antes de que cargue el resto del código.

/** Lo que eligió la persona con el botón. Sin elección (null), manda el sistema. */
export type Eleccion = "pausadas" | "activas" | null;

export const CLAVE_DE_ANIMACIONES = "vr-animaciones";
export const ATRIBUTO_DE_ANIMACIONES = "data-animaciones";
const AVISO = "vr-animaciones-cambio";
const SISTEMA = "(prefers-reduced-motion: reduce)";

/** Lee una elección guardada; cualquier otra cosa cuenta como "sin elección". */
export function leerEleccion(valor: unknown): Eleccion {
  return valor === "pausadas" || valor === "activas" ? valor : null;
}

/** ¿Las animaciones están en pausa? La elección manda; sin ella, el sistema. */
export function enPausa(eleccion: Eleccion, sistemaReduce: boolean): boolean {
  return eleccion === null ? sistemaReduce : eleccion === "pausadas";
}

/**
 * Lo que se guarda cuando la persona pide pausar (true) o reanudar (false).
 * Si pide lo mismo que su sistema, no se guarda nada: el sitio vuelve a
 * seguir al sistema, también si mañana cambia ese ajuste.
 */
export function eleccionPara(pausar: boolean, sistemaReduce: boolean): Eleccion {
  if (pausar === sistemaReduce) return null;
  return pausar ? "pausadas" : "activas";
}

/** Lo que Motion debe hacer: seguir al sistema mientras no se sabe, y después obedecer. */
export function ajusteDeMotion(pausa: boolean | null): "user" | "always" | "never" {
  if (pausa === null) return "user";
  return pausa ? "always" : "never";
}

/**
 * El código mínimo que corre antes de pintar la página: pasa la elección
 * guardada a <html>, para que una página en pausa no se mueva ni un instante.
 * Es texto fijo: no lleva nada que escriba la gente. Va escrito de corrido, con
 * la clave y el atributo a mano (una prueba vigila que sean los de arriba):
 * armado por piezas, el compilador de Next lo entregaba roto.
 */
export const GUION_DE_ANIMACIONES =
  'try{var v=localStorage.getItem("vr-animaciones");if(v==="pausadas"||v==="activas")document.documentElement.setAttribute("data-animaciones",v)}catch(e){}';

// ---- Lo que sigue solo corre en el navegador ----

function sistemaReduce(): boolean {
  return window.matchMedia?.(SISTEMA).matches ?? false;
}

function eleccionGuardada(): Eleccion {
  try {
    return leerEleccion(localStorage.getItem(CLAVE_DE_ANIMACIONES));
  } catch {
    // Sin almacenamiento (modo privado estricto): queda lo que diga la página.
    return leerEleccion(document.documentElement.getAttribute(ATRIBUTO_DE_ANIMACIONES));
  }
}

function marcar(eleccion: Eleccion) {
  const raiz = document.documentElement;
  if (eleccion) raiz.setAttribute(ATRIBUTO_DE_ANIMACIONES, eleccion);
  else raiz.removeAttribute(ATRIBUTO_DE_ANIMACIONES);
}

/** Verdadero si ahora mismo las animaciones están en pausa, por el botón o por el sistema. */
export function animacionesEnPausa(): boolean {
  if (typeof window === "undefined") return false;
  return enPausa(eleccionGuardada(), sistemaReduce());
}

/** Pausa o reanuda las animaciones de todo el sitio y lo recuerda en este navegador. */
export function pausarAnimaciones(pausar: boolean) {
  const eleccion = eleccionPara(pausar, sistemaReduce());
  marcar(eleccion);
  try {
    if (eleccion) localStorage.setItem(CLAVE_DE_ANIMACIONES, eleccion);
    else localStorage.removeItem(CLAVE_DE_ANIMACIONES);
  } catch {
    // Sin almacenamiento: la elección dura lo que dure la página.
  }
  window.dispatchEvent(new Event(AVISO));
}

/**
 * Avisa cuando cambia la pausa: por el botón, desde otra pestaña o porque la
 * persona cambió el ajuste de su sistema. Devuelve cómo dejar de escuchar.
 */
export function alCambiarAnimaciones(escucha: () => void): () => void {
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE_DE_ANIMACIONES) return;
    marcar(leerEleccion(e.newValue));
    escucha();
  };
  const consulta = window.matchMedia?.(SISTEMA);
  window.addEventListener(AVISO, escucha);
  window.addEventListener("storage", otraPestana);
  consulta?.addEventListener("change", escucha);
  return () => {
    window.removeEventListener(AVISO, escucha);
    window.removeEventListener("storage", otraPestana);
    consulta?.removeEventListener("change", escucha);
  };
}
