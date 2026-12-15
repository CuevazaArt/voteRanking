"use client";
import { emblema, HOJA, recortes } from "@/lib/emblema";
import { imagenDe } from "@/lib/imagenes";
import { colorFor } from "@/lib/palette";
import { useTextos } from "./Idioma";

type Props = {
  /** El slug del postulado. */
  slug: string;
  /** Lado en pixeles. */
  size?: number;
  /**
   * true cuando el nombre ya está escrito al lado: la imagen solo acompaña y
   * los lectores de pantalla no la repiten. false: se lee su texto alternativo.
   */
  decorativa?: boolean;
};

// La imagen de un postulado (docs/IDENTIDAD.md): su dibujo propio si ya lo
// tiene y, si no, un emblema de papel picado que sale de su slug.
export default function PostuladoImagen({ slug, size = 56, decorativa = true }: Props) {
  const t = useTextos();
  const propia = imagenDe(slug);
  if (propia) {
    return (
      <img
        className="pimg" src={propia.archivo} alt={decorativa ? "" : (t.dibujos as Record<string, string>)[slug] ?? propia.alt}
        width={size} height={size} loading="lazy" decoding="async"
      />
    );
  }
  return (
    <svg className="pimg" viewBox="0 0 240 240" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill={colorFor(slug)} fillRule="evenodd" d={HOJA + recortes(emblema(slug))} />
    </svg>
  );
}
