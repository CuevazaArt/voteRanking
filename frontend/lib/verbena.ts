// La identidad "Verbena" (docs/IDENTIDAD.md): noche de feria con papel picado.
// Los mismos colores viven en app/globals.css; la prueba de este archivo
// revisa que los dos coincidan y que el texto se lea (contraste AA).

/** Los colores de la identidad. */
export const VERBENA = {
  /** La noche: fondo de la página, de las tarjetas y de lo que va encima. */
  noche: "#1a1430",
  noche2: "#251d45",
  noche3: "#30265a",
  linea: "#40337a",
  /** El papel: texto principal y texto secundario. */
  papel: "#fff4e4",
  tenue: "#c4b9dd",
  /** Los colores de la fiesta. */
  cempasuchil: "#ffb52e",
  cempasuchilSombra: "#a86a00",
  rosa: "#ff5fa8",
  turquesa: "#2fd6c3",
  jacaranda: "#b794ff",
  lima: "#bde84a",
} as const;

export type ColorVerbena = keyof typeof VERBENA;

/** El papel picado de la fiesta y de los banderines, en el orden en que cuelga. */
export const PAPELES: readonly string[] = [
  VERBENA.rosa, VERBENA.cempasuchil, VERBENA.turquesa, VERBENA.jacaranda, VERBENA.lima, VERBENA.papel,
];

/** Los colores con los que las gráficas escriben y trazan sus guías. */
export const GRAFICA = {
  texto: VERBENA.papel,
  textoTenue: VERBENA.tenue,
  guia: VERBENA.linea,
  /** Guías que no deben competir con los datos: jacaranda casi transparente. */
  guiaSuave: "#b794ff33",
  franja: ["#b794ff0a", "#b794ff17"],
} as const;

function canal(valor: number): number {
  const c = valor / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa de un color "#rrggbb" (WCAG 2). */
export function luminancia(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}

/** Contraste entre dos colores, de 1 (iguales) a 21 (negro sobre blanco). */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}
