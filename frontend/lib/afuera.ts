// Los enlaces que salen del sitio (docs/ACCESIBILIDAD.md, "Links that leave the
// site"). Decisión del 28 de diciembre de 2026: todo enlace a otro sitio abre
// en otra pestaña, para que la persona no pierda su lugar en el voto; se lo
// avisa a quien usa lector de pantalla y no le dice al otro sitio de dónde
// viene. Los enlaces internos no cambian, y el viaje a Xaman y su vuelta no son
// enlaces de estos: quedan como están (docs/FIRMA_EN_XAMAN.md).
//
// Aquí va la lógica pura, con prueba (afuera.test.ts). El enlace se dibuja en
// un solo lugar: components/EnlaceAfuera.tsx.

/** Lo que lleva siempre: la otra página no recibe esta pestaña ni sabe de dónde viene la persona. */
export const REL_DE_AFUERA = "noopener noreferrer";

/**
 * El `rel` de un enlace a otro sitio: lo de siempre y, detrás, lo que el enlace
 * ya traía ("ugc nofollow" en uno que escribió la gente), sin repetir nada.
 */
export function relDeAfuera(mas?: string): string {
  const valores = `${REL_DE_AFUERA} ${mas ?? ""}`.toLowerCase().split(/\s+/).filter(Boolean);
  return [...new Set(valores)].join(" ");
}

/** true si la dirección lleva a otro sitio: empieza con http://, https:// o //. */
export function saleDelSitio(href: string): boolean {
  return /^(https?:)?\/\//i.test(href.trim());
}
