// La prueba de lectura (docs/MISIONES.md): el fan busca su voto en el explorador
// público y trae su número de ledger. Quien decide si es ese es el lector; aquí
// solo se ordena lo que escribió. Lógica pura, con prueba, y el aviso de que un
// voto quedó leído, para que la lista de Trove se vuelva a pedir.

/** Cuántas de sus últimas cifras bastan. El lector exige las mismas (LEDGER_DIGITS en missions.py). */
export const CIFRAS = 4;

/** Lo que contesta el lector al traerle un número (POST account/ledger-reads). */
export type Lectura =
  | { match: false }
  | {
      match: true; read_at: string;
      /** Ya lo había leído: no suma otra vez. */
      again: boolean;
      /** La pieza cambió de forma con esta lectura. */
      grew: boolean;
      stage: number;
      /** Pasos que entran en los próximos días, por el tope diario. */
      waiting: number;
    };

/** Solo las cifras de lo que escribió: el número se puede pegar con comas, y un teclado japonés las manda anchas. */
export const cifras = (texto: string): string => texto.normalize("NFKC").replace(/[^0-9]/g, "");

/** ¿Alcanza para comprobarlo? */
export const alcanza = (texto: string): boolean => cifras(texto).length >= CIFRAS;

const AVISO = "vr-voto-leido";
/** Un voto quedó leído: quien enseñe la lista, que la vuelva a pedir. */
export function avisarLectura() {
  window.dispatchEvent(new Event(AVISO));
}
export function alLeerUnVoto(hacer: () => void): () => void {
  window.addEventListener(AVISO, hacer);
  return () => window.removeEventListener(AVISO, hacer);
}
