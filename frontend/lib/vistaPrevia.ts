// La imagen de vista previa del enlace de un tema (docs/COMPARTIR.md): lo
// que se ve al pegar el enlace en una red o un mensajero. Lógica pura, con
// prueba (vistaPrevia.test.ts).
//
// Compartir una imagen es publicarla. Por eso el podio solo lleva nombres
// cuando los tres primeros tienen imagen propia registrada (lib/imagenes.ts),
// que es la señal de que su catálogo no tiene avisos de marca ni de personaje
// protegido. Si alguno no la tiene, la tarjeta lleva solo el título del
// tema, sin nombres.
import { imagenDe } from "./imagenes.ts";
import { withPlaces } from "./places.ts";

export type FilaDePodio = { candidate: string; name?: string; position: number; votes: number; rank?: number; tied?: boolean };

export type LugarDePodio = { candidato: string; nombre: string; lugar: number; votos: number };

/**
 * Los tres primeros para la imagen, o una lista vacía si todavía no hay votos
 * o si alguno de los tres no tiene imagen propia registrada.
 */
export function podioDeImagen(rows: FilaDePodio[], nombreDe: (fila: FilaDePodio) => string): LugarDePodio[] {
  const primeros = withPlaces([...rows].sort((a, b) => a.position - b.position)).slice(0, 3);
  if (primeros.length === 0 || primeros[0].votes <= 0) return [];
  if (!primeros.every((r) => imagenDe(r.candidate) !== null)) return [];
  return primeros
    .filter((r) => r.votes > 0)
    .map((r) => ({ candidato: r.candidate, nombre: nombreDe(r), lugar: r.rank, votos: r.votes }));
}

/**
 * La dirección del sitio escrita al pie de las tarjetas ("voteranking.vercel.app"):
 * cuando la imagen viaja sola (Instagram, TikTok), es la única forma de volver.
 * Sale de NEXT_PUBLIC_SITE_URL, así que cambia sola con el dominio. Vacía si
 * falta o si es la de una computadora local.
 */
export function sitioALaVista(url: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  try {
    const { protocol, hostname } = new URL(url ?? "");
    if (protocol !== "https:" || !hostname.includes(".")) return "";
    return hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Un minuto, también en la red de entrega (`s-maxage`): la imagen que ya dibujó quien comparte le llega
 * al momento a WhatsApp o a X, que no esperan mucho y si tarda enseñan el enlace sin imagen.
 */
export const GUARDAR_LA_TARJETA = "public, max-age=60, s-maxage=60";

// ---------------------------------------------------------------------------
// Cómo se acomoda la tarjeta. También lógica pura, para que la prueba vea lo
// mismo que dibuja la ruta (components/TarjetaDePodio.tsx).

const JAPONES = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff66-\uff9f]/u;
const COREANO = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u;
/** Letras que ocupan casi un cuadro entero: chino, japonés, coreano y signos de ancho completo. */
const ANCHAS = /[\u1100-\u11ff\u2e80-\u303f\u3040-\u30ff\u3130-\u318f\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uff00-\uff60]/u;

/** Qué escrituras lleva un texto, para pedir solo las letras que hacen falta. */
export function escriturasDe(texto: string): { japones: boolean; coreano: boolean } {
  return { japones: JAPONES.test(texto), coreano: COREANO.test(texto) };
}

const segmentos = (texto: string): string[] =>
  [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(texto)].map((s) => s.segment);

/**
 * El ancho de un texto medido en letras latinas: una letra japonesa o
 * coreana ocupa casi el doble. Sirve para elegir tamaños y recortar sin
 * dibujar.
 */
export function anchoVisual(texto: string): number {
  return segmentos(texto).reduce((suma, letra) => suma + (ANCHAS.test(letra) ? 1.8 : 1), 0);
}

/** Recorta un texto a un ancho visual, sin partir ninguna letra compuesta, y le pone "…". */
export function recortar(texto: string, maximo: number): string {
  const limpio = texto.trim().replace(/\s+/g, " ");
  if (anchoVisual(limpio) <= maximo) return limpio;
  let ancho = 0;
  let salida = "";
  for (const letra of segmentos(limpio)) {
    const w = ANCHAS.test(letra) ? 1.8 : 1;
    if (ancho + w > maximo - 1) break;
    ancho += w;
    salida += letra;
  }
  // Mejor cortar entre palabras, si el último espacio no queda muy atrás.
  const espacio = salida.lastIndexOf(" ");
  if (espacio >= salida.length * 0.6) salida = salida.slice(0, espacio);
  return `${salida.trimEnd()}…`;
}

/**
 * El tamaño de letra del título, en pixeles, según cuánto mide y cuánto
 * espacio le deja el podio (con podio, el título va en la columna izquierda).
 */
export function tamanoDeTitulo(titulo: string, conPodio: boolean): number {
  const ancho = anchoVisual(titulo);
  const escalas: Array<[number, number]> = conPodio
    ? [[22, 64], [36, 54], [56, 44], [Infinity, 36]]
    : [[22, 88], [36, 74], [56, 60], [Infinity, 48]];
  return escalas.find(([hasta]) => ancho <= hasta)![1];
}

/** El tamaño del nombre en la tarjeta "Voté por X": con el dibujo al lado cabe en tres renglones. */
export function tamanoDeNombre(nombre: string, conDibujo: boolean): number {
  const ancho = anchoVisual(nombre);
  const escalas: Array<[number, number]> = conDibujo
    ? [[9, 128], [13, 92], [24, 76], [Infinity, 60]]
    : [[14, 132], [24, 92], [Infinity, 76]];
  return escalas.find(([hasta]) => ancho <= hasta)![1];
}

/** El título de la tarjeta: entero si cabe en cuatro renglones; si no, recortado. */
export const MAXIMO_DE_TITULO = 110;
/** Con la frase de un reto arriba queda un renglón menos. */
export const MAXIMO_DE_TITULO_CON_FRASE = 72;

export type Escalon = { lugar: number; alto: number; color: string; centro: boolean };

const ALTOS = { 1: 214, 2: 160, 3: 126 } as const;

/**
 * Los tres escalones en el orden en que se ven: segundo a la izquierda,
 * primero al centro, tercero a la derecha, como en la marca y en el podio de
 * la web. Con empate, quien comparte lugar comparte altura. `colores` va en
 * orden de lugar: oro, plata y bronce de la fiesta.
 */
export function escalones<T extends { lugar: number }>(
  podio: T[], colores: readonly [string, string, string],
): Array<Escalon & { quien?: T }> {
  const lugares: Array<{ lugar: number; quien?: T }> = podio.length
    ? podio.map((quien) => ({ lugar: quien.lugar, quien }))
    : [{ lugar: 1 }, { lugar: 2 }, { lugar: 3 }];
  const con = lugares.map(({ lugar, quien }, i) => {
    const l = Math.min(Math.max(lugar, 1), 3) as 1 | 2 | 3;
    return { lugar, alto: ALTOS[l], color: colores[l - 1], centro: i === 0, quien };
  });
  // Orden de la vista: [segundo, primero, tercero], saltando los que no hay.
  return [con[1], con[0], con[2]].filter((e): e is NonNullable<typeof e> => e !== undefined);
}

/**
 * Los tres dibujos propios que adornan el podio de la tarjeta de la portada,
 * en orden de lugar. Son dibujos del proyecto (lib/imagenes.ts), no
 * candidatos ganando nada.
 */
export const DIBUJOS_DE_PORTADA = ["/candidates/earth.svg", "/candidates/axolotl.svg", "/candidates/sunflower.svg"] as const;
