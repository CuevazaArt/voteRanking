// La imagen de vista previa del enlace de un ranking (docs/COMPARTIR.md): lo
// que se ve al pegar el enlace en una red o un mensajero. Lógica pura, con
// prueba (vistaPrevia.test.ts).
//
// Compartir una imagen es publicarla. Por eso el podio solo lleva nombres
// cuando los tres primeros tienen imagen propia registrada (lib/imagenes.ts),
// que es la señal de que su catálogo no tiene avisos de marca ni de personaje
// protegido. Si alguno no la tiene, la tarjeta lleva solo el título del
// ranking, sin nombres.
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
