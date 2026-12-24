/**
 * Las frases de un título, con el espacio que las separa (en japonés no hay).
 * Se parte tras el punto y tras la coma japonesa, que es donde un renglón
 * puede terminar sin cortar una palabra.
 */
export function frases(texto: string): { frase: string; espacio: string }[] {
  return [...texto.matchAll(/([^.。、]+[.。、]*)(\s*)/gu)].map((m) => ({ frase: m[1], espacio: m[2] }));
}
