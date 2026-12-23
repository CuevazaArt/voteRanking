/**
 * Un texto en trozos, con sus palabras cortas con guion aparte (`entera`): en
 * inglés el renglón terminaba en "on-" y el siguiente empezaba con "chain"
 * (defecto P12). Las largas sí pueden partirse, para que quepan en un celular.
 */
export function conGuion(texto: string): { trozo: string; entera: boolean }[] {
  return texto.split(/([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+)/u)
    .map((trozo, i) => ({ trozo, entera: i % 2 === 1 && trozo.length <= 14 }))
    .filter(({ trozo }) => trozo);
}

/**
 * Las frases de un título, con el espacio que las separa (en japonés no hay).
 * Se parte tras el punto y tras la coma japonesa, que es donde un renglón
 * puede terminar sin cortar una palabra.
 */
export function frases(texto: string): { frase: string; espacio: string }[] {
  return [...texto.matchAll(/([^.。、]+[.。、]*)(\s*)/gu)].map((m) => ({ frase: m[1], espacio: m[2] }));
}
