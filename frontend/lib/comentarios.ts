// Comentarios en cada ranking (docs/COMENTARIOS.md): tipos y cuentas pequeñas
// que no dependen de React. Se prueban en comentarios.test.ts.
//
// Un comentario es un mensaje del hilo de comentarios del ranking en el foro:
// hereda la sesión con la wallet, los reportes, ocultar sin borrar, retirar
// lo propio y el botón Traducir.

import type { Candidato, Post } from "./forum.ts";

export type Comentario = Post;

/** Una página de comentarios, del más nuevo al más viejo. */
export type PaginaDeComentarios = {
  ranking: { community: string; slug: string; title: string };
  /** El hilo del foro donde viven; null mientras nadie ha comentado. */
  thread_id: number | null;
  /** El equipo ocultó la sección entera. */
  hidden: boolean;
  /** El equipo cerró la sección: se lee, pero no se comenta. */
  locked: boolean;
  /** false cuando el ranking ya se despidió. */
  open: boolean;
  /** Los comentarios visibles para todos (sin ocultos ni retirados). */
  count: number;
  comments: Comentario[];
  /** Hay comentarios más viejos que pedir. */
  more: boolean;
  /** La conversación que se trajo aparte, por llegar con su enlace. */
  included?: number;
  max_length: number;
  /** El lector sabe guardar a quién contesta cada comentario (migración 0020). */
  replies?: boolean;
  /** De quiénes se puede ser favorito aquí (migración 0022). */
  candidates?: Candidato[];
};

/** Un comentario público, para su página de compartir y su imagen. */
export type ComentarioCompartido = {
  id: number;
  body: string;
  lang?: string;
  created_at: string;
  author: string;
  author_role: Post["author_role"];
  ranking: { community: string; slug: string; title: string };
};

const parte = (s: string) => encodeURIComponent(s);

/** La página propia de un comentario, sin idioma delante: "/r/planets/general/comentario/12". */
export function rutaDeComentario(community: string, ranking: string, id: number): string {
  return `/r/${parte(community)}/${parte(ranking)}/comment/${id}`;
}

/** Una wallet abreviada, como se muestra en el foro: "rAbCdE…wXyZ". */
export function abreviar(direccion: string): string {
  return direccion.length > 12 ? `${direccion.slice(0, 6)}…${direccion.slice(-4)}` : direccion;
}

/**
 * Un trozo del comentario para una vista previa: en una sola línea y cortado
 * en un espacio, con "…" si no cupo entero.
 */
export function extracto(texto: string, maximo: number): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  const letras = Array.from(limpio);
  if (letras.length <= maximo) return limpio;
  const corte = letras.slice(0, Math.max(1, maximo - 1)).join("");
  const espacio = corte.lastIndexOf(" ");
  const base = espacio > maximo * 0.6 ? corte.slice(0, espacio) : corte;
  return `${base.replace(/[\s,.;:!?¡¿-]+$/u, "")}…`;
}

/** Cuántas letras le quedan al comentario. Cuenta como el servidor: sin espacios al borde. */
export function quedan(texto: string, maximo: number): number {
  return maximo - Array.from(texto.trim()).length;
}

/**
 * Junta lo que ya se ve con lo que llega, sin repetir y del más nuevo al más
 * viejo. Lo que llega gana: trae el estado más reciente de cada comentario.
 */
export function juntar(actuales: Comentario[], llegan: Comentario[]): Comentario[] {
  const porId = new Map<number, Comentario>();
  for (const c of actuales) porId.set(c.id, c);
  for (const c of llegan) porId.set(c.id, c);
  return [...porId.values()].sort((a, b) => b.id - a.id);
}

/** El tamaño de letra de la imagen para compartir: más chica cuanto más largo el comentario. */
export function letraDeImagen(texto: string): number {
  const n = Array.from(texto).length;
  if (n <= 60) return 64;
  if (n <= 120) return 52;
  if (n <= 200) return 44;
  return 36;
}
