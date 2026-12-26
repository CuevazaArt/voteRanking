// El arte que lleva escrito cada voto (docs/ARTE_DEL_VOTO.md): una segunda nota
// del mismo pago, de puro texto. Aquí va lo que no depende de React: decidir si
// un texto es arte de verdad y repartir sus renglones para pintarlos. Se prueba
// en arteDelVoto.test.ts.

/** El ancho con que se arma cada pieza: lo que cabe en la pantalla de la wallet al firmar. */
export const ANCHO_DEL_ARTE = 38;
/** Todas las notas de un pago juntas no pasan de aquí; una pieza, menos. */
const BYTES_DE_SOBRA = 1024;

export type RenglonDeArte = {
  /** Qué es el renglón, para darle su color. */
  tipo: "frase" | "banderines" | "dibujo" | "sello";
  texto: string;
};

/**
 * Solo ASCII imprimible y saltos de renglón, de un tamaño que quepa en un pago. Lo demás no se pinta.
 * `conBloques`: el arte con el QR en letras (docs/QR_DEL_VOTO.md) trae además medios bloques.
 */
export function esArteDelVoto(texto: unknown, conBloques = false): texto is string {
  if (typeof texto !== "string" || texto.length === 0 || texto.length > BYTES_DE_SOBRA) return false;
  if (!(conBloques ? /^[\x20-\x7e\n\u2580\u2584\u2588]+$/ : /^[\x20-\x7e\n]+$/).test(texto)) return false;
  return texto.split("\n").every((r) => r.length <= ANCHO_DEL_ARTE + 2);
}

const BANDERINES = /^\s*(\\\/)+\\?\s*$/;
const SELLO = /^\s*voteRanking\.app\b/;
/** Una frase se lee: trae minúsculas y espacios entre palabras. El dibujo va en mayúsculas y signos. */
const FRASE = /[a-z]{2,}/;

/** Los renglones de una pieza, cada uno con lo que es. Lo que está dentro del marco es dibujo. */
export function renglonesDelArte(texto: string): RenglonDeArte[] {
  return texto.split("\n").map((r) => {
    if (SELLO.test(r)) return { tipo: "sello", texto: r };
    if (BANDERINES.test(r)) return { tipo: "banderines", texto: r };
    const enMarco = /^[|+]/.test(r) && /[|+]$/.test(r);
    if (!enMarco && FRASE.test(r)) return { tipo: "frase", texto: r };
    return { tipo: "dibujo", texto: r };
  });
}
