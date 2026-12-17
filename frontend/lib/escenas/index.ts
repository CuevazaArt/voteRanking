// Las animaciones elaboradas de la Verbena (banco de contenido, 17 dic 2026),
// con sus tipos. El dibujo vive en ./verbena.ts y es puro: el mismo segundo da
// siempre el mismo cuadro, así que se puede probar, detener en su final y
// mostrar quieto a quien pide reducir movimiento.
//
// Las importaciones llevan ".ts" para que las pruebas (node --test) carguen
// este archivo tal cual.
import Verbena from "./verbena.ts";

export const IDS_DE_ESCENAS = ["telon", "voto", "voto-pagado", "relevo", "podio", "nuevo", "carrera"] as const;
export type IdDeEscena = (typeof IDS_DE_ESCENAS)[number];

/** Lo que se lee dentro del lienzo, en el idioma de la página. */
export interface TextosDelLienzo {
  nuevoPrimero: string;
  entraPodio: string;
  votoListo: string;
  votoPagado: string;
  votos: string;
  lema: string;
  nuevoCandidato: string;
  llega: string;
  carrera: string;
  carreraSub: string;
  vota: string;
}

export interface CandidatoDeEscena {
  id: string;
  nombre: string;
  nombreEs?: string;
  color: string;
}

export interface OpcionesDeEscena {
  /** "en" o "es" para los textos de fábrica; `textos` manda sobre ellos. */
  idioma?: string;
  textos?: TextosDelLienzo;
  /** El nombre de cada candidato por su id, en el idioma de la página. */
  nombres?: Record<string, string>;
  /** El dibujo de cada candidato por su id; sin dibujo, sale su inicial. */
  imagenes?: Record<string, CanvasImageSource>;
  candidatos?: CandidatoDeEscena[];
}

export interface Escena {
  id: IdDeEscena;
  /** Cuánto dura, en segundos. */
  dura: number;
  /** El segundo que se muestra quieto: el final que cuenta lo que pasó. */
  quieto: number;
  dibuja(ctx: CanvasRenderingContext2D, t: number, ancho: number, alto: number, opciones?: OpcionesDeEscena): void;
}

export const ESCENAS = Verbena.LISTA as readonly Escena[];
export const CANDIDATOS_DE_MUESTRA: readonly CandidatoDeEscena[] = Verbena.ARBOLES;
/** Los textos de fábrica del lienzo (inglés y español). */
export const TEXTOS_DE_FABRICA: Record<"en" | "es", TextosDelLienzo> = Verbena.TEXTOS;

export function escenaPorId(id: string): Escena | undefined {
  return ESCENAS.find((e) => e.id === id);
}

/**
 * Las letras con que el lienzo escribe. El sitio sirve sus letras con un
 * nombre propio (next/font), así que se le pasan las familias de verdad.
 */
export function usarLetras(titulos?: string, texto?: string) {
  Verbena.usarLetras(titulos, texto);
}

/**
 * El segundo de la escena que toca a los milisegundos desde que empezó: corre
 * hasta su final y ahí se queda. Nunca pasa de `dura` ni baja de 0.
 */
export function segundoDe(escena: Pick<Escena, "dura">, ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(ms / 1000, escena.dura);
}

/** ¿Terminó la escena a esos milisegundos? */
export function terminada(escena: Pick<Escena, "dura">, ms: number): boolean {
  return ms / 1000 >= escena.dura;
}

/** Las familias de letras para el lienzo, a partir del valor de una variable CSS de next/font. */
export function familias(valor: string | null | undefined, reserva: string): string {
  const limpio = (valor ?? "").trim();
  return limpio ? `${limpio}, ${reserva}` : reserva;
}
