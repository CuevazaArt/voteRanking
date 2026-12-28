// El QR dentro de cada voto (docs/QR_DEL_VOTO.md). El voto que lo lleva trae un
// QR hacia la web en bits, en una nota aparte. Hubo una segunda forma, en
// letras dentro del arte: Juan la descartó el 28 de diciembre de 2026 y ya no
// se escribe, pero un voto quedó así en la red y se sigue leyendo. Aquí va lo
// que no depende de React: leer el QR que manda el lector, sus cuadritos para
// pintarlo, la dirección corta a la que lleva cada forma y cómo se anota en la
// medición. Se prueba en qrDelVoto.test.ts.

/** Las formas en que puede venir escrito el QR: hoy solo se escribe `bits`; `letters` solo se lee. */
export const FORMAS_DEL_QR = ["letters", "bits"] as const;
export type FormaDelQr = (typeof FORMAS_DEL_QR)[number];

/** El lado del QR, en cuadritos, y sus renglones cuando va en letras (dos cuadritos por letra). */
export const LADO_DEL_QR = 21;
export const RENGLONES_DEL_QR = 11;
/** Los signos con que se dibuja en letras: la mitad de arriba, la de abajo y la letra llena. */
const ARRIBA = "\u2580";
const ABAJO = "\u2584";
const LLENO = "\u2588";
export const BLOQUES_DEL_QR = ARRIBA + ABAJO + LLENO;

/** El QR de un voto, listo para pintarse: sus cuadritos (true es oscuro) y, en letras, dónde está en el texto. */
export type QrDelVoto =
  | { forma: "letters"; renglon: number; columna: number; cuadritos: boolean[][] }
  | { forma: "bits"; cuadritos: boolean[][] };

export function formaDelQr(valor: unknown): FormaDelQr | null {
  return typeof valor === "string" && (FORMAS_DEL_QR as readonly string[]).includes(valor) ? (valor as FormaDelQr) : null;
}

const entero = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Las tres esquinas de un QR: un marco oscuro de 7 con su centro de 3. Sin ellas no es un QR y no se pinta. */
function tieneEsquinas(m: boolean[][]): boolean {
  const esquina = (r0: number, c0: number) => {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) {
        const orilla = i === 0 || i === 6 || j === 0 || j === 6;
        const centro = i >= 2 && i <= 4 && j >= 2 && j <= 4;
        if (m[r0 + i][c0 + j] !== (orilla || centro)) return false;
      }
    }
    return true;
  };
  return esquina(0, 0) && esquina(0, LADO_DEL_QR - 7) && esquina(LADO_DEL_QR - 7, 0);
}

/**
 * El QR que el lector dice que trae un voto, revisado, o null. El lector solo
 * lo manda cuando es el nuestro (qr_del_voto.py); aquí se revisa que se pueda
 * pintar: que sus medidas sean las de un QR y que en letras esté donde dice.
 */
export function qrDelVoto(dato: unknown, texto: string): QrDelVoto | null {
  if (typeof dato !== "object" || dato === null) return null;
  const d = dato as Record<string, unknown>;
  if (d.side !== LADO_DEL_QR) return null;
  const cuadritos = Array.from({ length: LADO_DEL_QR }, () => new Array<boolean>(LADO_DEL_QR).fill(false));
  if (d.form === "bits") {
    const hex = typeof d.data === "string" ? d.data : "";
    if (!/^[0-9A-Fa-f]{112}$/.test(hex)) return null;
    for (let i = 0; i < LADO_DEL_QR * LADO_DEL_QR; i++) {
      const byte = parseInt(hex.slice(2 * (i >> 3), 2 * (i >> 3) + 2), 16);
      cuadritos[Math.floor(i / LADO_DEL_QR)][i % LADO_DEL_QR] = ((byte >> (7 - (i & 7))) & 1) === 1;
    }
    return tieneEsquinas(cuadritos) ? { forma: "bits", cuadritos } : null;
  }
  if (d.form !== "letters") return null;
  const renglones = texto.split("\n");
  if (!entero(d.line, 0, renglones.length - RENGLONES_DEL_QR) || !entero(d.col, 0, 60)) return null;
  for (let j = 0; j < RENGLONES_DEL_QR; j++) {
    const trozo = renglones[d.line + j].slice(d.col, d.col + LADO_DEL_QR);
    for (let x = 0; x < trozo.length; x++) {
      const ch = trozo[x];
      if (ch !== " " && !BLOQUES_DEL_QR.includes(ch)) return null;
      if (ch === ARRIBA || ch === LLENO) cuadritos[2 * j][x] = true;
      if ((ch === ABAJO || ch === LLENO) && 2 * j + 1 < LADO_DEL_QR) cuadritos[2 * j + 1][x] = true;
    }
  }
  return tieneEsquinas(cuadritos) ? { forma: "letters", renglon: d.line, columna: d.col, cuadritos } : null;
}

// ---- La dirección corta de cada forma ----

/** La marca de cada forma en la dirección que lleva su QR: voteranking.app/A y /B. La `/A` no se
 * quita aunque las letras ya no se escriban: está en un QR que quedó en la red. */
export const MARCA_DE_FORMA: Record<FormaDelQr, "a" | "b"> = { letters: "a", bits: "b" };

/**
 * A dónde mandar a quien llega por el QR de un voto: `/A` o `/B` van a la
 * portada, en su idioma, con la marca de la forma (`?qr=a`). Las demás
 * direcciones, null. El QR escribe la dirección en mayúsculas.
 */
export function destinoDelQr(ruta: string, idioma: string): string | null {
  const m = /^\/([AaBb])\/?$/.exec(ruta);
  return m ? `/${idioma}?qr=${m[1].toLowerCase()}` : null;
}

/** La página que se cuenta cuando alguien llegó por un QR: ("?qr=a") -> "/A". Lo demás, null. */
export function llegadaPorQr(busqueda: string): "/A" | "/B" | null {
  const marca = new URLSearchParams(busqueda).get("qr");
  return marca === "a" ? "/A" : marca === "b" ? "/B" : null;
}

/** La misma búsqueda sin la marca del QR, para limpiar la dirección: ("?qr=a&x=1") -> "?x=1". */
export function sinMarcaDelQr(busqueda: string): string {
  const q = new URLSearchParams(busqueda);
  q.delete("qr");
  const resto = q.toString();
  return resto ? `?${resto}` : "";
}

/** El detalle de un evento de voto con la forma del QR que llevaba: ("free", "bits") -> "free-bits". */
export function conForma(detalle: string, forma: FormaDelQr | null | undefined): string {
  return forma ? `${detalle}-${forma}` : detalle;
}
