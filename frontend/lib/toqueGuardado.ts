// El primer toque en un teléfono lento (docs/ABRIR_AL_TOQUE.md, "El primer toque").
//
// La página se ve antes de que termine de cargar su programa. Un toque en ese
// rato no hacía nada. Decidido el 27 de diciembre de 2026: se guarda y
// se responde al terminar de cargar. Vale para "Connect wallet" y "Vote".
//
//  - El botón lleva `data-toque` y va dentro de algo con `data-toques`.
//  - GUION_DEL_PRIMER_TOQUE corre en <head>, antes que nada, y apunta el toque.
//  - components/useToqueGuardado.ts avisa que esa parte ya responde sola y repite
//    el toque guardado, una vez.
//
// Se guarda un solo toque, el último: tocar tres veces es pedirlo una. Y un toque
// que el botón ya respondió borra el guardado, para que nunca salgan dos firmas.

export type Toque = { boton: HTMLElement; cuando: number };
type Zona = HTMLElement & { vrListo?: boolean };
type Ventana = { vrToque?: Toque | null };

/** Después de esto la persona ya está en otra cosa: abrirle una hoja la sorprendería. */
export const VIDA_DEL_TOQUE_MS = 30_000;

/** Texto fijo, escrito de corrido como los otros guiones de <head> (lib/animaciones.ts). */
export const GUION_DEL_PRIMER_TOQUE =
  'try{document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-toque]");if(!b)return;var z=b.closest("[data-toques]");window.vrToque=z&&!z.vrListo?{boton:b,cuando:Date.now()}:null},true)}catch(e){}';

/** Desde aquí los botones de esta parte responden solos. */
export function yaResponde(zona: HTMLElement | null) {
  if (zona) (zona as Zona).vrListo = true;
}

/**
 * El botón ya respondió por su cuenta: lo guardado sobra. Hay un instante, justo al terminar de cargar, en que
 * el mismo toque se guarda y además se responde; repetirlo después volvía a abrir la hoja que la persona ya cerró.
 */
export function olvidarToque() {
  (window as unknown as Ventana).vrToque = null;
}

/** Repite el toque que se guardó en esta parte. `vale`: todavía tiene sentido. Dice si lo repitió. */
export function responderToque(zona: HTMLElement | null, vale = true, ahora = Date.now()): boolean {
  const ventana = window as unknown as Ventana;
  const toque = ventana.vrToque;
  if (!toque || !zona?.contains(toque.boton)) return false;
  ventana.vrToque = null;
  if (!vale || ahora - toque.cuando > VIDA_DEL_TOQUE_MS) return false;
  // Con una hoja ya abierta (un voto a medio firmar que se retomó) no se abre otra encima.
  if (document.querySelector("dialog[open]")) return false;
  toque.boton.click();
  return true;
}
