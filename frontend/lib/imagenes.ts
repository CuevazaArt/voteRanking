// Las imágenes propias de los postulados (docs/IDENTIDAD.md): dibujos
// originales del proyecto en estilo de papel picado, hechos con
// herramientas/imagenes/dibujar.py y guardados en public/postulados.
// Aquí vive su nombre y su texto alternativo en inglés, el idioma base del
// contenido; cada idioma trae el suyo en `dibujos` de su diccionario. Sin
// texto alternativo, una imagen no se muestra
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

// slug: [nombre como en el catálogo, texto alternativo en inglés]
const DIBUJOS: Record<string, [string, string]> = {
  "planeta-mercurio": ["Mercury (planet)", "Mercury, gray and covered in craters, among the stars."],
  venus: ["Venus", "Venus, golden, wrapped in bands of clouds."],
  tierra: ["Earth", "Earth, blue with green continents and clouds, with the Moon beside it."],
  marte: ["Mars", "Mars, red, with its white ice cap and its two small moons."],
  jupiter: ["Jupiter", "Jupiter, striped in orange and cream, with its great pink spot."],
  saturno: ["Saturn", "Saturn, golden, circled by its rings."],
  urano: ["Uranus", "Uranus, aqua green, with its thin ring standing almost upright."],
  neptuno: ["Neptune", "Neptune, deep blue, with a dark spot and wispy clouds."],
  pluton: ["Pluto (dwarf planet)", "Pluto, sand-colored, with a pale heart-shaped region."],
  pulpo: ["Octopus", "A pink octopus with eight curly arms, among bubbles."],
  "mariposa-monarca": ["Monarch butterfly", "A monarch butterfly with orange wings, dark veins, and a border of white dots."],
  ajolote: ["Axolotl", "A smiling pink axolotl, with feathery gills on each side."],
  "ballena-azul": ["Blue whale", "A blue whale swimming over the waves and blowing its spout."],
  colibri: ["Hummingbird", "A green hummingbird with a pink throat, its beak pointed at a yellow flower."],
  girasol: ["Sunflower", "A sunflower with yellow petals and a brown center full of seeds."],
  dalia: ["Dahlia", "A pink dahlia with many layers of petals."],
  "flor-de-loto": ["Lotus flower", "A pink lotus flower open on its leaf, on the water."],
  sandia: ["Watermelon", "Half a watermelon with its seeds and a slice beside it."],
  fresa: ["Strawberry", "A red strawberry with pale seeds and green leaves."],
  aguacate: ["Avocado", "Half an avocado with its pit."],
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
