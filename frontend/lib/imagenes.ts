// Las imágenes propias de los postulados (docs/IDENTIDAD.md): dibujos
// originales del proyecto en estilo de papel picado, hechos con
// herramientas/imagenes/dibujar.py y guardados en public/postulados.
// Aquí vive su texto alternativo: sin él, una imagen no se muestra
// (docs/POSTULADO_TIPO.md). Mientras el lector no entregue la imagen de cada
// postulado, la web la busca aquí por su slug; los demás llevan un emblema
// de papel picado propio (lib/emblema.ts).

export interface ImagenPropia {
  /** Ruta pública del archivo. */
  archivo: string;
  /** El nombre del postulado, como está en su catálogo. */
  nombre: string;
  /** Lo que se ve en la imagen, para quien no la ve. */
  alt: string;
}

// slug: [nombre, texto alternativo]
const DIBUJOS: Record<string, [string, string]> = {
  "planeta-mercurio": ["Mercurio (planeta)", "Mercurio, gris y lleno de cráteres, entre estrellas."],
  venus: ["Venus", "Venus, dorado, envuelto en bandas de nubes."],
  tierra: ["La Tierra", "La Tierra, azul con continentes verdes y nubes, y la Luna a un lado."],
  marte: ["Marte", "Marte, rojo, con su casquete blanco y sus dos lunas pequeñas."],
  jupiter: ["Júpiter", "Júpiter, de franjas naranjas y crema, con su gran mancha rosa."],
  saturno: ["Saturno", "Saturno, dorado, rodeado de sus anillos."],
  urano: ["Urano", "Urano, verde agua, con su anillo delgado casi de pie."],
  neptuno: ["Neptuno", "Neptuno, azul intenso, con una mancha oscura y nubes finas."],
  pluton: ["Plutón (planeta enano)", "Plutón, color arena, con una región clara en forma de corazón."],
  pulpo: ["Pulpo", "Un pulpo rosa de ocho brazos rizados, entre burbujas."],
  "mariposa-monarca": ["Mariposa monarca", "Una mariposa monarca de alas naranjas con venas oscuras y orilla de lunares blancos."],
  ajolote: ["Ajolote", "Un ajolote rosa que sonríe, con sus branquias como plumas a los lados."],
  "ballena-azul": ["Ballena azul", "Una ballena azul que nada sobre las olas y lanza su chorro."],
  colibri: ["Colibrí", "Un colibrí verde de garganta rosa, con el pico hacia una flor amarilla."],
  girasol: ["Girasol", "Un girasol de pétalos amarillos y centro café lleno de semillas."],
  dalia: ["Dalia", "Una dalia rosa de muchas capas de pétalos."],
  "flor-de-loto": ["Flor de loto", "Una flor de loto rosa abierta sobre su hoja, en el agua."],
  sandia: ["Sandía", "Media sandía con sus semillas y una rebanada al lado."],
  fresa: ["Fresa", "Una fresa roja con semillas claras y hojas verdes."],
  aguacate: ["Aguacate", "Medio aguacate con su hueso."],
};

/** Las imágenes propias, por slug del postulado. */
export const IMAGENES: Readonly<Record<string, ImagenPropia>> = Object.fromEntries(
  Object.entries(DIBUJOS).map(([slug, [nombre, alt]]): [string, ImagenPropia] =>
    [slug, { archivo: `/postulados/${slug}.svg`, nombre, alt }]),
);

/** La imagen propia de un postulado, o null si todavía no tiene. */
export function imagenDe(slug: string): ImagenPropia | null {
  return Object.hasOwn(IMAGENES, slug) ? IMAGENES[slug] : null;
}
