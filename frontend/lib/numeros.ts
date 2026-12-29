// Cómo escribe el sitio los números, uno solo para textos, montos y dibujos.
//
// En español los miles van con un espacio y los decimales con coma: "1 000" y
// "12 345,5". Es la forma que no señala a ningún país. Decisión del 29 de diciembre
// de 2026. Los demás idiomas siguen la suya.

/** Un espacio que no se parte: el número nunca queda cortado entre dos renglones. */
const MILES = "\u00a0";
const guardados = new Map<string, Intl.NumberFormat>();

function delEspanol(opciones: Intl.NumberFormatOptions): Intl.NumberFormat {
  const clave = JSON.stringify(opciones);
  let formato = guardados.get(clave);
  if (!formato) {
    // Sin "always", en español cuatro cifras van juntas ("1000") y cinco no.
    formato = new Intl.NumberFormat("es-ES", { ...opciones, useGrouping: "always" } as Intl.NumberFormatOptions);
    guardados.set(clave, formato);
  }
  return formato;
}

export function escribirNumero(n: number, localidad: string, opciones: Intl.NumberFormatOptions = {}): string {
  // Lo que no es un número pasa tal cual, como con toLocaleString: las frases también se prueban con palabras.
  if (typeof n !== "number" || !/^es\b/.test(localidad)) return n.toLocaleString(localidad, opciones);
  return delEspanol(opciones).formatToParts(n).map((p) => (p.type === "group" ? MILES : p.value)).join("");
}
