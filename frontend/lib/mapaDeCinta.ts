// La cinta como mapa (docs/CINTA_DE_TODOS.md), para cuando son muchos: Juan
// preguntó el 23 de diciembre de 2026 "que pasa cuando haya cientos incluso
// miles de miembros discretos en la cinta?" y aprobó esta forma.
//
//  - De lejos: el podio y tramos ("del 11 al 100"), que caben en una pantalla.
//  - De cerca: un tramo se abre en piezas, y solo se dibuja lo que está a la vista.
//  - Quienes comparten lugar van en un solo montón.
//
// Lógica pura, sin React. Se prueba en mapaDeCinta.test.ts.

/** Con más piezas que esto, la cinta se vuelve mapa. Con menos se ven todas en fila, como siempre. */
export const CABEN = 24;

/**
 * Lo que el mapa necesita de una pieza. `lugar`: null si todavía no tiene uno,
 * por no tener votos o (`espera`) porque su ranking todavía tiene muy pocos.
 */
export type EnElMapa = { id: string; lugar: number | null; espera?: boolean };

/** Las que comparten lugar, juntas. Con una sola, es la pieza y ya. */
export type Monton<P extends EnElMapa> = { lugar: number | null; piezas: P[] };

/** Junta a las que comparten lugar. `piezas` llega en orden; las que no tienen votos quedan en un montón al final. Las que esperan no empatan con nadie: cada una va sola. */
export function montones<P extends EnElMapa>(piezas: readonly P[]): Monton<P>[] {
  const lista: Monton<P>[] = [];
  for (const p of piezas) {
    const ultimo = lista.at(-1);
    if (ultimo && ultimo.lugar === p.lugar && !p.espera && !ultimo.piezas[0].espera) ultimo.piezas.push(p);
    else lista.push({ lugar: p.lugar, piezas: [p] });
  }
  return lista;
}

export type Tramo<P extends EnElMapa> = {
  id: string;
  /** "podio", un tramo de lugares, quienes esperan más votos en su ranking, o quienes todavía no tienen. */
  tipo: "podio" | "lugares" | "espera" | "sinVotos";
  /** Del lugar tal al lugar tal. En "espera" y "sinVotos", nulos. */
  desde: number | null; hasta: number | null;
  montones: Monton<P>[];
  /** Cuántas piezas hay, contando las de cada montón. */
  cuantas: number;
};

/** Dónde empieza el tramo de un lugar: 1, 4, 11, 101, 1001… */
function inicio(lugar: number): number {
  if (lugar <= 3) return 1;
  if (lugar <= 10) return 4;
  return 10 ** Math.floor(Math.log10(lugar - 1) + 1e-9) + 1;
}

/**
 * El mapa de lejos: el podio, del 4 al 10, del 11 al 100, del 101 al 1,000… y
 * al final quienes esperan y quienes no tienen votos. Con mil o con cien mil piezas son siempre
 * unas cuantas paradas. Un montón nunca se parte entre dos tramos.
 */
export function tramos<P extends EnElMapa>(piezas: readonly P[]): Tramo<P>[] {
  const lista: Tramo<P>[] = [];
  for (const m of montones(piezas)) {
    const desde = m.lugar === null ? null : inicio(m.lugar);
    const tipo = desde === null ? (m.piezas[0].espera ? "espera" : "sinVotos") : desde === 1 ? "podio" : "lugares";
    const id = desde === null ? tipo : String(desde);
    let t = lista.at(-1);
    if (!t || t.id !== id) {
      t = { id, tipo, desde: m.lugar, hasta: m.lugar, montones: [], cuantas: 0 };
      lista.push(t);
    }
    t.montones.push(m);
    t.cuantas += m.piezas.length;
    // Hasta dónde llega de verdad: un montón de cinco en el lugar 8 llega al 12.
    if (m.lugar !== null) t.hasta = m.lugar + m.piezas.length - 1;
  }
  return lista;
}

/** Dónde está una pieza: en qué tramo y en qué montón de ese tramo. */
export function hallarEn<P extends EnElMapa>(mapa: readonly Tramo<P>[], id: string): { tramo: number; monton: number } | null {
  for (let i = 0; i < mapa.length; i++) {
    const m = mapa[i].montones.findIndex((x) => x.piezas.some((p) => p.id === id));
    if (m >= 0) return { tramo: i, monton: m };
  }
  return null;
}

/** El montón que ocupa un lugar, o el más cercano por delante: en el 7 puede estar uno que empieza en el 5. */
export function enElLugar<P extends EnElMapa>(mapa: readonly Tramo<P>[], lugar: number): { tramo: number; monton: number } | null {
  let mejor: { tramo: number; monton: number } | null = null;
  mapa.forEach((t, i) => t.montones.forEach((m, k) => {
    if (m.lugar !== null && (m.lugar <= lugar || !mejor)) mejor = { tramo: i, monton: k };
  }));
  return mejor;
}

// ---- De cerca: solo lo que está a la vista ----

/** De una pieza a la siguiente, en pixeles: la pieza y su hueco. */
export const PASO_DEL_MAPA = 150;
export const PIEZA_DEL_MAPA = 134;
export const MARGEN_DEL_MAPA = 24;
/** Piezas de más que se dibujan a cada lado, para que al correrla no se vea el hueco. */
const DE_MAS = 3;

export const largoDe = (n: number) => MARGEN_DEL_MAPA * 2 + Math.max(0, n * PASO_DEL_MAPA - (PASO_DEL_MAPA - PIEZA_DEL_MAPA));

/** De cuál a cuál se dibuja con la cinta corrida `x` pixeles en una ventana de `ancho`: siempre unas cuantas. */
export function aLaVista(x: number, ancho: number, n: number): { de: number; a: number } {
  const de = Math.floor((x - MARGEN_DEL_MAPA) / PASO_DEL_MAPA) - DE_MAS;
  const a = Math.ceil((x + ancho - MARGEN_DEL_MAPA) / PASO_DEL_MAPA) + DE_MAS;
  const de2 = Math.min(Math.max(0, de), Math.max(0, n - 1));
  return { de: n ? de2 : 0, a: Math.min(n, Math.max(de2 + 1, a)) };
}

/** Cuánto correr la cinta para que la pieza `i` quede al centro. */
export const alCentro = (i: number, ancho: number, n: number) =>
  Math.min(Math.max(0, MARGEN_DEL_MAPA + i * PASO_DEL_MAPA + PIEZA_DEL_MAPA / 2 - ancho / 2), Math.max(0, largoDe(n) - ancho));
