// Las formas con que se arman las fiestas: cañones de papel, cohetes que
// suben y se abren, reventones y lluvias. Cada una devuelve ráfagas
// (lib/fiesta/rafagas.ts). Todo es dibujo propio, con los colores de la
// identidad Verbena.
import type { Capa, Rafaga } from "./rafagas.ts";

export const PAPELES = ["#ff5fa8", "#ffb52e", "#2fd6c3", "#b794ff", "#bde84a", "#fff4e4"] as const;
export const [ROSA, CEMPASUCHIL, TURQUESA, JACARANDA, LIMA, PAPEL] = PAPELES;
export const MANDARINA = "#ff8a4c";
const ARRIBA = -Math.PI / 2;

/** Reparte `n` papeles entre las tres formas recortadas. */
function papeles(n: number, base: Omit<Rafaga, "class" | "n" | "tam">, tam: readonly [number, number] = [6, 11]): Rafaga[] {
  const rombos = Math.round(n * 0.24);
  const discos = Math.round(n * 0.12);
  return [
    { ...base, clase: "papel", n: n - rombos - discos, tam },
    { ...base, clase: "rombo", n: rombos, tam: [tam[0] * 1.15, tam[1] * 1.2] },
    { ...base, clase: "disco", n: discos, tam: [tam[0] * 0.75, tam[1] * 0.8] },
  ];
}

export type Canon = { t0: number; x: number; y?: number; n: number; v?: number; ang?: number; abanico?: number; vida?: number; dura?: number; listones?: number; semilla?: number; capa?: Capa; colores?: readonly string[] };

/** Un cañón de papel: sale de abajo, sube alto y cae meciéndose. Con listones, si se piden. */
export function canon(o: Canon): Rafaga[] {
  const { t0, x, n, y = 1.02, v = 3000, ang = ARRIBA, abanico = 1, vida = 3.6, dura = 0.16, listones = 0, semilla = 1, capa, colores = PAPELES } = o;
  const comun = { t0, dura, x, y, ancho: 0.02, ang, abanico, v, vMin: 0.3, g: 740, k: 2.8, vida, vidaMin: 0.75, ondea: 22, colores, semilla, capa };
  const todo = papeles(n, comun);
  if (listones) {
    todo.push({
      ...comun, clase: "liston", n: listones, semilla: semilla + 500, v: v * 1.12, vMin: 0.5, abanico: abanico * 0.85, k: 2.9, g: 640,
      vida: vida * 1.1, tam: [5, 8], cola: 0.34, colores: colores.slice(0, 5),
    });
  }
  return todo;
}

export type Cohete = { t: number; x: number; y: number; r?: number; n?: number; colores?: readonly [string, string, string]; tipo?: "peonia" | "palmera" | "sauce" | "anillo"; semilla?: number; capa?: Capa; sube?: number; papel?: number; fulgor?: number };

const JUEGOS: readonly [string, string, string][] = [
  [ROSA, CEMPASUCHIL, PAPEL], [TURQUESA, LIMA, PAPEL], [CEMPASUCHIL, ROSA, PAPEL],
  [JACARANDA, PAPEL, LIMA], [LIMA, TURQUESA, PAPEL], [MANDARINA, CEMPASUCHIL, ROSA],
];
const TIPOS = ["peonia", "palmera", "peonia", "sauce", "anillo", "peonia"] as const;

/** Un cohete: la chispa que sube desde el suelo y, arriba, la flor de luz que se abre a la hora `t`. */
export function cohete(o: Cohete): Rafaga[] {
  const semilla = o.semilla ?? Math.round(o.t * 97 + o.x * 53);
  const { t, x, y, r = 230, n = 220, capa = "fondo", sube = 0.62, papel = 0 } = o;
  const [c1, c2, c3] = o.colores ?? JUEGOS[semilla % JUEGOS.length];
  const tipo = o.tipo ?? TIPOS[semilla % TIPOS.length];
  const base = { x, y, capa, semilla, escala: "pareja" as const };
  // El radio que alcanza una chispa es v / k: la velocidad sale del radio pedido.
  const flor = (parte: number, radio: number, k: number, extra: Partial<Rafaga>): Rafaga => ({
    ...base, clase: "chispa", n: Math.round(n * parte), t0: t, ang: 0, abanico: Math.PI * 2, esfera: true, v: radio * k, k, g: 90,
    vida: 1.75, vidaMin: 0.6, tam: [2.8, 5], cola: 0.13, colores: [c1], ...extra,
  });
  const luz: Rafaga[] = [
    // La subida: chispas que se quedan flotando por donde pasó el cohete.
    { ...base, clase: "chispa", n: 34, t0: t - sube, dura: sube, x, y: (1 + y) / 2, alto: 1 - y, ancho: 0.004, v: 60, abanico: 1.4, ang: Math.PI / 2, g: 160, k: 2, vida: 0.42, tam: [1.6, 3], cola: 0.05, colores: [CEMPASUCHIL, PAPEL], alfa: 0.8 },
    { ...base, clase: "fulgor", n: 1, t0: t, v: 0, g: 0, k: 1, vida: 0.55, vidaMin: 1, tam: [r * 1.15, r * 1.15], colores: [c1], alfa: o.fulgor ?? 0.42 },
    { ...base, clase: "humo", n: 5, t0: t + 0.08, ang: 0, abanico: Math.PI * 2, v: r * 0.7, g: -14, k: 1.6, vida: 2.2, vidaMin: 0.7, tam: [r * 0.5, r * 0.85], colores: [c1, c2], alfa: 0.2 },
  ];
  if (tipo === "anillo") luz.push(flor(0.55, r, 2.6, { esfera: false, vMin: 0.94 }), flor(0.45, r * 0.5, 2.6, { colores: [c2, c3] }));
  else if (tipo === "palmera") luz.push(flor(0.6, r * 1.15, 2.2, { cola: 0.3, tam: [3.6, 6], vida: 2, g: 240, colores: [c1, c1, c3] }), flor(0.4, r * 0.55, 3, { colores: [c2] }));
  else if (tipo === "sauce") luz.push(flor(1, r * 1.1, 2.4, { cola: 0.42, vida: 2.6, g: 330, tam: [2.4, 4], colores: [c2, CEMPASUCHIL, PAPEL] }));
  else luz.push(flor(0.55, r, 2.6, {}), flor(0.3, r * 0.62, 2.6, { colores: [c2] }), flor(0.15, r * 0.3, 2.6, { colores: [c3], vida: 1 }));
  if (papel) {
    luz.push(...papeles(papel, {
      ...base, t0: t, ang: 0, abanico: Math.PI * 2, v: r * 3.4, vMin: 0.2, g: 520, k: 3, vida: 2.8, ondea: 18, colores: [c1, c2, c3], semilla: semilla + 9,
    }, [4, 7]));
  }
  return luz;
}

export type Reventon = { t0: number; x?: number; y?: number; n: number; listones?: number; chispas?: number; r?: number; ancla?: boolean; semilla?: number; capa?: Capa; vida?: number; fulgor?: number };

/** Un reventón: papel y listones hacia todos lados, una corona de chispas y el anillo del golpe. */
export function reventon(o: Reventon): Rafaga[] {
  const { t0, x = 0, y = 0, n, listones = 0, chispas = 0, r = 520, ancla, semilla = 5, capa, vida = 3.4 } = o;
  const base = { t0, x, y, ancla, semilla, capa, escala: "pareja" as const };
  const todo = papeles(n, { ...base, dura: 0.12, ang: 0, abanico: Math.PI * 2, v: r * 3.6, vMin: 0.15, g: 640, k: 2.6, vida, vidaMin: 0.7, ondea: 20, colores: PAPELES });
  if (listones) todo.push({ ...base, clase: "liston", n: listones, semilla: semilla + 3, ang: 0, abanico: Math.PI * 2, v: r * 3.4, vMin: 0.4, g: 700, k: 2.6, vida, tam: [4.5, 7.5], cola: 0.3, colores: PAPELES.slice(0, 5) });
  if (chispas) todo.push({ ...base, clase: "chispa", n: chispas, semilla: semilla + 4, ang: 0, abanico: Math.PI * 2, esfera: true, v: r * 3.2, g: 260, k: 3, vida: 1.4, vidaMin: 0.45, tam: [2.2, 4.2], cola: 0.13, colores: [CEMPASUCHIL, PAPEL, ROSA] });
  todo.push(
    { ...base, clase: "anillo", n: 1, v: 0, g: 0, k: 1, vida: 0.7, vidaMin: 1, tam: [r * 1.5, r * 1.5], colores: [PAPEL], alfa: 0.75 },
    { ...base, clase: "fulgor", n: 1, v: 0, g: 0, k: 1, vida: 0.7, vidaMin: 1, tam: [r * 0.95, r * 0.95], colores: [CEMPASUCHIL], alfa: o.fulgor ?? 0.5 },
    { ...base, clase: "humo", n: 9, ang: 0, abanico: Math.PI * 2, v: r, g: -10, k: 1.7, vida: 2.4, vidaMin: 0.7, tam: [r * 0.28, r * 0.5], colores: [ROSA, JACARANDA, TURQUESA], alfa: 0.18 },
  );
  return todo;
}

/** La lluvia final: papel que cae despacio desde arriba y se queda flotando. */
export function lluvia(o: { t0: number; dura: number; n: number; listones?: number; vida?: number; semilla?: number; capa?: Capa; colores?: readonly string[] }): Rafaga[] {
  const { t0, dura, n, vida = 4.6, listones = 0, semilla = 41, capa, colores = PAPELES } = o;
  const comun = { t0, dura, x: 0.5, y: -0.06, ancho: 1.08, alto: 0.08, ang: Math.PI / 2, abanico: 0.8, v: 300, g: 590, k: 3.1, vida, vidaMin: 0.75, ondea: 34, colores, semilla, capa };
  const todo = papeles(n, comun);
  if (listones) todo.push({ ...comun, clase: "liston", n: listones, semilla: semilla + 2, tam: [4.5, 7], cola: 0.4, g: 560, colores: colores.slice(0, 5) });
  return todo;
}

/** Los juegos de colores de los cohetes, para quien los elige a mano. */
export { JUEGOS };
