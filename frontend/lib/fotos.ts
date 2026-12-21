// Las imágenes de los fans (docs/IMAGENES.md): foto de avatar y fan art. Lo que
// no depende de React; se prueba en fotos.test.ts.
//
// Quien decide es el servidor (indexer/voteranking_indexer/images.py). Aquí solo
// se avisa antes de mandar, para no gastar los datos de nadie en un archivo que
// no va a pasar.

/** Lo que el servidor ofrece en /me. null o ausente: las imágenes están apagadas. */
export type OfertaDeImagenes = {
  kinds: ("avatar" | "fan_art")[];
  types: string[];
  max_bytes: number;
  per_day: number;
  min_age_days: number;
  min_side: number;
  /** Todas esperan revisión, no solo las primeras. */
  all_reviewed: boolean;
  reviewer: "moderator" | "admin";
  /** Por qué esta persona no puede subir ahora; null, puede. */
  blocked?: string | null;
};

/** Lo que se sabe de una imagen. `url` solo si ya está a la vista de todos. */
export type ImagenDeFan = {
  id: number;
  status: "waiting" | "published" | "rejected" | "removed";
  url?: string;
  width?: number;
  height?: number;
  alt?: string;
  reason?: string;
};

/** La foto de la propia persona: la publicada y lo último que mandó, si no es esa. */
export type MiFoto = { url: string | null; latest: ImagenDeFan | null };

/** Una imagen en la bandeja de revisión. */
export type EnBandeja = ImagenDeFan & {
  kind: "avatar" | "fan_art";
  width: number; height: number; alt: string;
  created_at: string; author: string | null; nickname: string | null;
  post_id: number | null; thread_id: number | null; excerpt: string;
};
export type Bandeja = {
  on: string[]; counts: { waiting: number; published: number; sealed: number }; images: EnBandeja[];
};

/** Por qué no se publica una imagen, en el orden en que se ofrece. Igual que REASONS del servidor. */
export const MOTIVOS_DE_IMAGEN = [
  "other_people", "sexual", "logo", "copy", "personal_data", "hate", "child_abuse", "other",
] as const;
export type MotivoDeImagen = (typeof MOTIVOS_DE_IMAGEN)[number];

export const LARGO_DE_DESCRIPCION = [3, 200] as const;

/** El problema de un archivo antes de mandarlo, con los códigos del servidor; "" si va bien. */
export function revisarArchivo(
  archivo: { size: number; type: string } | null, oferta: Pick<OfertaDeImagenes, "types" | "max_bytes">,
): "" | "image_missing" | "image_bad" | "image_too_big" {
  if (!archivo) return "image_missing";
  if (!oferta.types.includes(archivo.type)) return "image_bad";
  return archivo.size > oferta.max_bytes ? "image_too_big" : "";
}

export const ofrece = (oferta: OfertaDeImagenes | null | undefined, tipo: "avatar" | "fan_art") =>
  Boolean(oferta?.kinds.includes(tipo));

/** La dirección de una imagen en espera: pasa por el puente, con la sesión de quien mira. */
export const enEspera = (id: number) => `/api/forum/images/${id}/file`;
