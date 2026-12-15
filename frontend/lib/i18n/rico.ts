// Frases con piezas dentro (un nombre en negritas, un enlace): cada idioma
// las ordena a su manera, así que la frase entera vive en el diccionario con
// marcas, y la pantalla pone la pieza en cada marca. Lógica pura, con prueba.
//
//   "Va primero {lider} en {ranking}"      -> la pieza llega ya hecha
//   "Lee la {guia:guía de wallet} primero" -> la pieza envuelve ese texto

export type Parte = { texto: string } | { clave: string; texto?: string };

const MARCA = /\{([a-zA-Z0-9_]+)(?::([^{}]*))?\}/g;

/** Parte una frase en sus textos y sus marcas, en orden. */
export function partes(frase: string): Parte[] {
  const out: Parte[] = [];
  let desde = 0;
  for (const m of frase.matchAll(MARCA)) {
    if (m.index > desde) out.push({ texto: frase.slice(desde, m.index) });
    out.push(m[2] === undefined ? { clave: m[1] } : { clave: m[1], texto: m[2] });
    desde = m.index + m[0].length;
  }
  if (desde < frase.length) out.push({ texto: frase.slice(desde) });
  return out;
}

/** Las marcas de una frase, ordenadas: sirve para comprobar que cada idioma trae las mismas. */
export function marcas(frase: string): string[] {
  return partes(frase).flatMap((p) => ("clave" in p ? [p.clave] : [])).sort();
}

/** La frase con cada marca cambiada por un texto (para títulos y avisos sin formato). */
export function rellenar(frase: string, con: Record<string, string | number>): string {
  return partes(frase)
    .map((p) => ("clave" in p ? String((Object.hasOwn(con, p.clave) ? con[p.clave] : undefined) ?? p.texto ?? "") : p.texto))
    .join("");
}
