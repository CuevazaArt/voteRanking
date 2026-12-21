// Las ráfagas: de qué está hecha una fiesta. Una ráfaga es un puñado de piezas
// que nacen juntas (papel, listones, chispas, humo, un anillo…) y vuelan con
// una fórmula cerrada: la misma hora da siempre el mismo lugar, sin acumular
// nada de un cuadro al siguiente. Por eso la tarjeta gráfica puede con miles
// (lib/fiesta/motor.ts) y las pruebas pueden contarlas sin dibujar.
//
// Medidas: `x` y `y` van de 0 a 1 sobre el escenario; velocidades y tamaños,
// en unidades de un escenario de 1600 por 900. Lógica pura, sin navegador.

import { AJUSTES_DE_FIESTA } from "./ajustes.ts";

export type Clase = "papel" | "rombo" | "disco" | "pieza" | "liston" | "chispa" | "humo" | "anillo" | "fulgor";
/** El orden en que el dibujo las numera (motor.ts usa el mismo). */
export const CLASES: readonly Clase[] = ["papel", "rombo", "disco", "pieza", "liston", "chispa", "humo", "anillo", "fulgor"];
/** Lo que se cuenta como pieza de la fiesta. El humo, el anillo y el fulgor son luz, no piezas. */
export const ES_PIEZA: ReadonlySet<Clase> = new Set(["papel", "rombo", "disco", "pieza", "liston", "chispa"]);

export type Capa = "fondo" | "frente";

export type Rafaga = {
  clase: Clase;
  n: number;
  /** Segundo en que empieza a brotar y cuánto tarda en brotar toda (0: de golpe). */
  t0: number;
  dura?: number;
  /** De dónde sale. `ancho` y `alto` la reparten en una franja (fracción del escenario). */
  x: number;
  y: number;
  ancho?: number;
  alto?: number;
  /** Hacia dónde, en radianes (-π/2 es hacia arriba), y qué tan abierto. */
  ang?: number;
  abanico?: number;
  /** Velocidad de salida y la parte mínima que lleva la más lenta. */
  v: number;
  vMin?: number;
  /** Reparte las velocidades como una esfera vista de frente: el cohete redondo. */
  esfera?: boolean;
  /** Gravedad y freno del aire. La caída se estabiliza en g / k unidades por segundo. */
  g?: number;
  k?: number;
  /** Segundos que vive cada pieza; la más breve vive `vidaMin` partes. */
  vida: number;
  vidaMin?: number;
  tam: readonly [number, number];
  colores: readonly string[];
  semilla?: number;
  capa?: Capa;
  /** Chispas y listones: segundos de rastro que llevan detrás. */
  cola?: number;
  /** Vaivén de lado a lado al caer, en unidades. */
  ondea?: number;
  /** Las velocidades se estiran con el escenario (cañones) o son parejas (cohetes). */
  escala?: "campo" | "pareja";
  /** Sale de un punto que se decide al dibujar (la piñata), más `x` y `y`. */
  ancla?: boolean;
  /** Opacidad máxima. */
  alfa?: number;
  /** Piezas del catálogo: de qué celdas se escoge, con su peso. Las que voltean, giran como moneda. */
  celdas?: readonly { celda: number; peso: number; voltea?: boolean }[];
};

export const TAU = Math.PI * 2;

/** Azar con semilla: el mismo número da siempre la misma fiesta. */
export function azar(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Los valores que una ráfaga toma cuando no los dice. */
export const DE_OMISION = { dura: 0, ancho: 0, alto: 0, ang: -Math.PI / 2, abanico: 1.6, vMin: 0.45, g: 1400, k: 1.8, vidaMin: 0.7, cola: 0.12, ondea: 0, alfa: 1 } as const;

/**
 * Vueltas de cada papel, en radianes por segundo de punta a punta. Más rápido
 * se vería más vivo, pero miles de papeles volteando a la vez parpadean: a esta
 * velocidad ninguno enseña su cara más de dos veces por segundo.
 */
const GIRO = 7;

/** Un tramo del espectáculo ya armado: sus piezas están seguidas en `datos`. */
export type Tramo = {
  clase: Clase; capa: Capa; desde: number; n: number;
  t0: number; t1: number;
  g: number; k: number; cola: number; ondea: number; alfa: number; campo: boolean; ancla: boolean;
};

/** Números por pieza en `datos`: x, y, nace, vida · vx, vy, tamaño, giro · giro por segundo, fase, celda, forma · r, g, b, azar. */
export const POR_PIEZA = 16;

export type Espectaculo = { datos: Float32Array; tramos: Tramo[]; dura: number };

function color(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Arma el espectáculo: sortea cada pieza y la deja escrita. Dentro de un tramo
 * el orden es al azar, así que dibujar solo el principio adelgaza la fiesta
 * parejo, sin dejar huecos.
 */
export function arma(rafagas: readonly Rafaga[], semilla = 1): Espectaculo {
  const cuantas = rafagas.map((r) => Math.max(1, Math.round(r.n * (ES_PIEZA.has(r.clase) ? AJUSTES_DE_FIESTA.intensidad : 1))));
  const datos = new Float32Array(cuantas.reduce((s, n) => s + n, 0) * POR_PIEZA);
  const tramos: Tramo[] = [];
  let desde = 0;
  let dura = 0;
  rafagas.forEach((r, i) => {
    const o = { ...DE_OMISION, ...r };
    const n = cuantas[i];
    const rnd = azar((o.semilla ?? 0) * 7919 + semilla * 104729 + i * 31);
    const colores = r.colores.map(color);
    const total = r.celdas?.reduce((s, c) => s + c.peso, 0) ?? 0;
    let muere = o.t0;
    for (let j = 0; j < n; j++) {
      const p = (desde + j) * POR_PIEZA;
      const nace = o.t0 + rnd() * o.dura;
      const vida = o.vida * (o.vidaMin + rnd() * (1 - o.vidaMin));
      const angulo = o.ang + (rnd() - 0.5) * o.abanico;
      // Una esfera de chispas vista de frente: más densa en la orilla que un reparto plano.
      const parte = o.esfera ? Math.sqrt(1 - (rnd() * 0.96) ** 2) * (0.9 + rnd() * 0.1) : o.vMin + rnd() * (1 - o.vMin);
      const c = colores[Math.floor(rnd() * colores.length)] ?? [1, 1, 1];
      let celda = -1;
      let forma = 0.45 + rnd() * 0.75; // el alto de un papel contra su ancho
      if (r.celdas && total > 0) {
        let x = rnd() * total;
        const elegida = r.celdas.find((e) => (x -= e.peso) <= 0) ?? r.celdas[r.celdas.length - 1];
        celda = elegida.celda;
        forma = elegida.voltea ? -1 : 1;
      }
      datos.set([
        o.x + (rnd() - 0.5) * o.ancho, o.y + (rnd() - 0.5) * o.alto, nace, vida,
        Math.cos(angulo) * o.v * parte, Math.sin(angulo) * o.v * parte, o.tam[0] + rnd() * (o.tam[1] - o.tam[0]), rnd() * TAU,
        (rnd() - 0.5) * GIRO, rnd() * TAU, celda, forma,
        c[0], c[1], c[2], rnd(),
      ], p);
      muere = Math.max(muere, nace + vida);
    }
    tramos.push({
      clase: r.clase, capa: r.capa ?? "frente", desde, n, t0: o.t0, t1: muere,
      g: o.g, k: o.k, cola: o.cola, ondea: o.ondea, alfa: o.alfa, campo: o.escala !== "pareja", ancla: Boolean(r.ancla),
    });
    desde += n;
    dura = Math.max(dura, muere);
  });
  return { datos, tramos, dura };
}

/** Cuánto se ha movido una pieza a los `tau` segundos de nacer, en unidades. La misma cuenta la hace el dibujo en la tarjeta gráfica. */
export function vuelo(vx: number, vy: number, g: number, k: number, tau: number): [number, number] {
  const f = (1 - Math.exp(-k * tau)) / k;
  return [vx * f, vy * f + (g / k) * (tau - f)];
}

/** Cuántas piezas trae una fiesta en total (sin contar luz ni humo). */
export function piezasEnTotal(rafagas: readonly Rafaga[]): number {
  return rafagas.reduce((s, r) => s + (ES_PIEZA.has(r.clase) ? Math.round(r.n) : 0), 0);
}

/** Cuántas piezas vuelan a la hora `t`. */
export function piezasEnVuelo(e: Espectaculo, t: number): number {
  let cuantas = 0;
  for (const tramo of e.tramos) {
    if (!ES_PIEZA.has(tramo.clase) || t < tramo.t0 || t > tramo.t1) continue;
    for (let j = 0; j < tramo.n; j++) {
      const p = (tramo.desde + j) * POR_PIEZA;
      const tau = t - e.datos[p + 2];
      if (tau >= 0 && tau <= e.datos[p + 3]) cuantas++;
    }
  }
  return cuantas;
}

/** El momento más lleno de la fiesta: cuántas piezas vuelan a la vez. */
export function maximoEnVuelo(e: Espectaculo, paso = 0.1): number {
  let maximo = 0;
  for (let t = 0; t <= e.dura; t += paso) maximo = Math.max(maximo, piezasEnVuelo(e, t));
  return maximo;
}

/** Desde este radio un fulgor cuenta como destello grande. */
export const DESTELLO_GRANDE = 240;

/**
 * Separa los destellos grandes: si dos caen demasiado juntos, se queda el
 * mayor y el otro se encoge. Así ninguna fiesta pasa de los que permite
 * AJUSTES_DE_FIESTA, aunque alguien le agregue cohetes.
 */
export function espaciaDestellos(rafagas: readonly Rafaga[]): Rafaga[] {
  const entre = 1.02 / AJUSTES_DE_FIESTA.destellosPorSegundo;
  const horas: number[] = [];
  const chicos = new Set<Rafaga>();
  rafagas.filter((r) => r.clase === "fulgor" && r.tam[1] >= DESTELLO_GRANDE).sort((a, b) => b.tam[1] - a.tam[1]).forEach((r) => {
    if (horas.some((h) => Math.abs(h - r.t0) < entre)) chicos.add(r);
    else horas.push(r.t0);
  });
  const tope = DESTELLO_GRANDE - 40;
  return rafagas.map((r) => (chicos.has(r) ? { ...r, tam: [Math.min(r.tam[0], tope), tope] as const } : r));
}

/** El mayor número de fulgores que se encienden dentro de un mismo segundo. */
export function destellosEnUnSegundo(rafagas: readonly Rafaga[], desdeRadio = 0): number {
  const horas = rafagas.filter((r) => r.clase === "fulgor" && r.tam[1] >= desdeRadio).map((r) => r.t0).sort((a, b) => a - b);
  let maximo = 0;
  horas.forEach((h, i) => {
    let j = i;
    while (j < horas.length && horas[j] < h + 1) j++;
    maximo = Math.max(maximo, j - i);
  });
  return maximo;
}
