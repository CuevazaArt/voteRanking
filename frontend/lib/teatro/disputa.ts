// La disputa que cuenta el teatro de la portada, armada con datos reales.
//
// Se hace en dos pasos para no pedir de más al lector:
//  1. `preferida` elige, entre los rankings en tendencia (que la portada ya
//     pide), el que parece más reñido. No pide nada nuevo.
//  2. Para ese único ranking se piden su tabla y su historia de posiciones, y
//     `armaDisputa` arma la serie de votos día por día y decide si merece la
//     fiesta completa o un estado tranquilo (`estadoDe`).
//
// Todo lo que decide si hay fiesta está en CRITERIO_DE_FIESTA, en un solo
// lugar. Los valores son provisionales: le toca a Juan ajustarlos.
// Lógica pura, sin React, con prueba (disputa.test.ts).
import type { History, RankingRow, Trend } from "../types.ts";

/**
 * Cuándo una disputa merece la fiesta completa. Si no la merece, el teatro
 * se queda en calma: muestra cómo va, quieto, sin función.
 *
 * Hay fiesta cuando hubo movimiento de verdad en el periodo y además los dos
 * de arriba están muy cerca, o cambiaron de lugar y siguen cerca:
 *
 *   votos del periodo >= votosMinimos
 *   y ( margen <= max(margenMinimoEnVotos, margenMaximo x votos del líder)
 *       o (cambios de líder >= 1 y margen <= margenConCambios x votos del líder) )
 */
export const CRITERIO_DE_FIESTA = {
  /** Días que cuenta la función: un golpe por día. */
  dias: 7,
  /** Cuántos candidatos salen en la presentación (los dos de arriba pelean). */
  enEscena: 5,
  /** Votos que deben moverse en el periodo, entre todos los de la escena. */
  votosMinimos: 12,
  /** Margen que siempre cuenta como reñido, en votos. */
  margenMinimoEnVotos: 3,
  /** Margen reñido como parte de los votos del líder (0.05 = 5 %). */
  margenMaximo: 0.05,
  /** Si el primer lugar cambió de manos en el periodo, basta con este margen (12 %). */
  margenConCambios: 0.12,
} as const;

/**
 * Cómo se presenta la función. Provisional, le toca a Juan:
 *  - unaVezPorVisita: false = sale en cada carga de la portada; true = una
 *    sola vez por pestaña (después queda el reposo, y "Ver otra vez").
 *  - tema: las luces de temporada ("invierno": posadas; "primavera": jacarandas).
 *  - calidadDeOmision: con qué calidad sale si la persona no ha elegido otra.
 */
export const AJUSTES_DEL_TEATRO = {
  unaVezPorVisita: false,
  tema: "invierno" as "invierno" | "primavera",
  calidadDeOmision: "completa" as Calidad,
};

export type { Calidad } from "../fiesta/calidad.ts";
import type { Calidad } from "../fiesta/calidad.ts";

export type Criterio = {
  dias: number;
  enEscena: number;
  votosMinimos: number;
  margenMinimoEnVotos: number;
  margenMaximo: number;
  margenConCambios: number;
};

/** Un candidato en el escenario. `serie`: sus votos al empezar el periodo y al cierre de cada día (el último es ahora). */
export type CandidatoEnEscena = {
  id: string; nombre: string; color: string; serie: number[];
  /** El dibujo del medallón, por nombre (los de casa: tamal, elote, cafe, te). Sin él, el rombo con su inicial. */
  emblema?: string;
};

/** Lo que recibe el dibujo del teatro (lib/teatro/escenario.ts). `cierre`: el último día, AAAA-MM-DD en UTC. */
export type Contienda = { comunidad: string; ranking: string; cierre: string; candidatos: CandidatoEnEscena[] };

export type Resumen = {
  lider: CandidatoEnEscena;
  retador: CandidatoEnEscena;
  margen: number;
  cambios: number;
  votosDelPeriodo: number;
};

export type Estado = "fiesta" | "calma";

/** Una pieza de la cinta del teatro. */
export type EnLaCinta = { id: string; nombre: string; color: string; votos: number };

export type Disputa = {
  community: string;
  ranking: string;
  estado: Estado;
  contienda: Contienda;
  /** Lo que se escribe debajo del escenario, ya contado. */
  lider: { id: string; nombre: string };
  retador: { id: string; nombre: string };
  margen: number;
  cambios: number;
  votosDelPeriodo: number;
  dias: number;
  /** La tabla entera de hoy, del primero al último: la cinta del teatro acomoda a todos (docs/CINTA.md). */
  tabla: EnLaCinta[];
  /** true: los votos son inventados, para mostrar cómo se cuenta una disputa reñida (ver `disputaDeEjemplo`). */
  ejemplo?: boolean;
};

const DIA = 86400;
const ultimo = (lista: number[]) => lista[lista.length - 1];

/** Qué tan cerca van los dos de arriba: 1 empatados, 0 si el segundo no tiene votos. */
function cercania(lider: number, segundo: number): number {
  if (lider <= 0) return 0;
  return Math.max(0, 1 - (lider - segundo) / lider);
}

/**
 * El ranking en tendencia que parece más reñido, con lo que ya trae la
 * tendencia: votos recientes x (1 + cambió el líder) x cercanía del podio.
 * null si ninguno tiene dos candidatos con votos.
 */
export function preferida(trends: Trend[]): Trend | null {
  let mejor: { t: Trend; puntaje: number } | null = null;
  for (const t of trends) {
    const [a, b] = [...t.podium].sort((x, y) => y.votes - x.votes);
    if (!a || !b || a.votes <= 0 || b.votes <= 0) continue;
    const puntaje = (1 + t.recent_votes) * (1 + (t.leader_changed ? 1 : 0)) * cercania(a.votes, b.votes);
    if (!mejor || puntaje > mejor.puntaje) mejor = { t, puntaje };
  }
  return mejor?.t ?? null;
}

/**
 * Los momentos en que se cuentan los votos, en segundos Unix: el inicio del
 * periodo, el cierre de cada día (medianoche UTC) y ahora. `dias + 1` puntos.
 */
export function cortes(ahora: number, dias: number): number[] {
  const hoy = Math.floor(ahora / DIA) * DIA;
  const puntos: number[] = [];
  for (let k = 0; k < dias; k++) puntos.push(hoy - (dias - 1 - k) * DIA);
  puntos.push(ahora);
  return puntos;
}

/** El día del último corte, AAAA-MM-DD en UTC: con él el teatro nombra los días de la semana. */
export const cierreDe = (ahora: number) => new Date(ahora * 1000).toISOString().slice(0, 10);

/**
 * Los votos de cada candidato en cada corte, desde la historia de posiciones
 * (una fila cada vez que un candidato cambió de votos). Quien no tiene fila
 * antes de un corte lleva 0. Si se pasa `ahoraVotos`, el último punto usa los
 * votos de la tabla, que es lo más fresco.
 */
export function serieDiaria(
  history: History, candidatos: string[], ahora: number, dias: number, ahoraVotos?: Map<string, number>,
): Map<string, number[]> {
  const puntos = cortes(ahora, dias);
  const cambios = [...history.changes].sort((a, b) => a.at - b.at);
  const series = new Map<string, number[]>();
  for (const id of candidatos) {
    const suyos = cambios.filter((c) => c.candidate === id);
    const serie = puntos.map((corte) => {
      let votos = 0;
      for (const c of suyos) {
        if (c.at > corte) break;
        votos = c.votes;
      }
      return votos;
    });
    const fresco = ahoraVotos?.get(id);
    if (fresco !== undefined) serie[serie.length - 1] = fresco;
    series.set(id, serie);
  }
  return series;
}

/** Quién va arriba, por cuánto, cuántas veces cambió el primer lugar y cuánto se votó. Igual que `resumen` del escenario. */
export function resumenDe(c: Contienda): Resumen {
  const orden = c.candidatos.slice().sort((a, b) => ultimo(b.serie) - ultimo(a.serie));
  const lider = orden[0];
  const retador = orden[1];
  let cambios = 0;
  let antes = 0;
  for (let i = 0; i < lider.serie.length; i++) {
    const signo = Math.sign(lider.serie[i] - retador.serie[i]);
    if (signo !== 0 && antes !== 0 && signo !== antes) cambios++;
    if (signo !== 0) antes = signo;
  }
  const votosDelPeriodo = c.candidatos.reduce((suma, x) => suma + ultimo(x.serie) - x.serie[0], 0);
  return { lider, retador, margen: ultimo(lider.serie) - ultimo(retador.serie), cambios, votosDelPeriodo };
}

/** ¿Merece fiesta? Ver CRITERIO_DE_FIESTA. */
export function estadoDe(r: Resumen, criterio: Criterio = CRITERIO_DE_FIESTA): Estado {
  if (r.votosDelPeriodo < criterio.votosMinimos) return "calma";
  const votosDelLider = ultimo(r.lider.serie);
  if (r.margen <= Math.max(criterio.margenMinimoEnVotos, criterio.margenMaximo * votosDelLider)) return "fiesta";
  if (r.cambios >= 1 && r.margen <= criterio.margenConCambios * votosDelLider) return "fiesta";
  return "calma";
}

/**
 * Colores para la escena: el de cada candidato, y si los dos de arriba
 * coinciden, el segundo toma el siguiente de la paleta para que se distingan.
 */
function colorea(ids: string[], colorDe: (id: string) => string, paleta: readonly string[]): Map<string, string> {
  const colores = new Map(ids.map((id) => [id, colorDe(id)]));
  if (ids.length >= 2 && colores.get(ids[0]) === colores.get(ids[1])) {
    const i = paleta.indexOf(colores.get(ids[0]) ?? "");
    colores.set(ids[1], paleta[(i + 1) % paleta.length]);
  }
  return colores;
}

/**
 * La disputa completa de un ranking. null si no hay dos candidatos con votos
 * (sin pelea no hay nada que contar).
 */
export function armaDisputa(
  datos: { trend: Trend; filas: RankingRow[]; history: History },
  ahora: number,
  colorDe: (id: string) => string,
  paleta: readonly string[],
  criterio: Criterio = CRITERIO_DE_FIESTA,
): Disputa | null {
  const { trend, filas, history } = datos;
  const conVotos = filas.filter((f) => f.votes > 0).sort((a, b) => b.votes - a.votes);
  if (conVotos.length < 2) return null;
  const escena = conVotos.slice(0, Math.max(2, criterio.enEscena));
  const ids = escena.map((f) => f.candidate);
  const series = serieDiaria(history, ids, ahora, criterio.dias, new Map(escena.map((f) => [f.candidate, f.votes])));
  const colores = colorea(ids, colorDe, paleta);
  const contienda: Contienda = {
    comunidad: trend.community_name ?? trend.community,
    ranking: trend.title,
    cierre: cierreDe(ahora),
    candidatos: escena.map((f) => ({
      id: f.candidate,
      nombre: f.name ?? f.candidate,
      color: colores.get(f.candidate) ?? paleta[0],
      serie: series.get(f.candidate) ?? [],
    })),
  };
  const r = resumenDe(contienda);
  return {
    community: trend.community,
    ranking: trend.ranking,
    estado: estadoDe(r, criterio),
    contienda,
    lider: { id: r.lider.id, nombre: r.lider.nombre },
    retador: { id: r.retador.id, nombre: r.retador.nombre },
    margen: r.margen,
    cambios: r.cambios,
    votosDelPeriodo: r.votosDelPeriodo,
    dias: criterio.dias,
    // Con todos, también quien no tiene votos. Los empates quedan como los da el lector.
    tabla: [...filas].sort((a, b) => b.votes - a.votes).map((f) => ({
      id: f.candidate, nombre: f.name ?? f.candidate, color: colores.get(f.candidate) ?? colorDe(f.candidate), votos: f.votes,
    })),
  };
}

/**
 * Una disputa ya armada a partir de una contienda inventada, para la página de
 * prueba (/theater). Se decide fiesta o calma con el mismo criterio que la portada.
 */
export function disputaDeMuestra(contienda: Contienda, criterio: Criterio = CRITERIO_DE_FIESTA): Disputa {
  const r = resumenDe(contienda);
  return {
    community: contienda.comunidad,
    ranking: contienda.ranking,
    estado: estadoDe(r, criterio),
    contienda,
    lider: { id: r.lider.id, nombre: r.lider.nombre },
    retador: { id: r.retador.id, nombre: r.retador.nombre },
    margen: r.margen,
    cambios: r.cambios,
    votosDelPeriodo: r.votosDelPeriodo,
    dias: criterio.dias,
    tabla: contienda.candidatos.map((c) => ({ id: c.id, nombre: c.nombre, color: c.color, votos: ultimo(c.serie) })).sort((a, b) => b.votos - a.votos),
  };
}

/**
 * La misma disputa con muchos más candidatos inventados detrás, para probar la
 * cinta del teatro como mapa (/theater?pieces=1000). Hay empates y los últimos
 * no tienen votos. En el duelo y en el marcador salen los de siempre.
 */
export function conMuchos(d: Disputa, n: number, dibujos: readonly string[], nombre: (i: number) => string, color: (id: string) => string): Disputa {
  const ya = new Set(d.tabla.map((p) => p.id));
  const libres = dibujos.filter((x) => !ya.has(x));
  const menor = Math.min(...d.tabla.map((p) => p.votos));
  const resto = Array.from({ length: Math.max(0, n - d.tabla.length) }, (_, i): EnLaCinta => {
    const id = libres[i] ?? `sample-${i + 1}`;
    const votos = i >= (n - d.tabla.length) * 0.93 ? 0 : Math.floor((menor * 0.98) / (1 + i / 9));
    return { id, nombre: nombre(d.tabla.length + i + 1), color: color(id), votos };
  });
  return { ...d, tabla: [...d.tabla, ...resto] };
}

/** La misma contienda, pero con el líder muy adelante y sin cambios: una semana tranquila. */
export function contiendaTranquila(contienda: Contienda): Contienda {
  const orden = contienda.candidatos.slice().sort((a, b) => ultimo(b.serie) - ultimo(a.serie));
  const lider = orden[0];
  return {
    ...contienda,
    candidatos: contienda.candidatos.map((c) =>
      c.id === lider.id ? { ...c, serie: c.serie.map((v, i) => Math.round(v * (1.25 + i * 0.04))) } : c,
    ),
  };
}

/**
 * La disputa de ejemplo de la portada, mientras no haya una de verdad que
 * merezca fiesta: dos rivales de siempre que se pelean el primer lugar por
 * muy pocos votos, y un tercero que viene un poco más atrás. Los candidatos
 * son los del ranking fundador "What is the programmer's official drink?"
 * (indexer/voteranking_indexer/fundacion/cripto-y-codigo.json), pero los votos son inventados y la
 * portada lo dice. Café y té cambian de lugar casi cada día y cierran con
 * 4 votos de diferencia; el chocolate caliente queda a unos 130 votos.
 */
export const EJEMPLO_DE_PORTADA = {
  community: "dev-craft",
  ranking: "programmers-drink",
  titulo: "What is the programmer's official drink?",
  candidatos: [
    { id: "coffee", nombre: "Coffee", color: "#ff8a4c", emblema: "cafe", serie: [1210, 1262, 1318, 1371, 1420, 1476, 1529, 1583] },
    { id: "tea", nombre: "Tea", color: "#2fd6c3", emblema: "te", serie: [1224, 1270, 1309, 1380, 1414, 1481, 1522, 1579] },
    { id: "hot-chocolate", nombre: "Hot chocolate", color: "#ff5fa8", serie: [1120, 1165, 1212, 1258, 1305, 1352, 1400, 1448] },
    { id: "mate", nombre: "Mate", color: "#bde84a", serie: [640, 668, 699, 731, 760, 792, 821, 850] },
    { id: "water", nombre: "Water", color: "#b794ff", serie: [410, 431, 455, 478, 500, 524, 547, 569] },
  ] as CandidatoEnEscena[],
} as const;

/**
 * La disputa de ejemplo ya armada. `titulo` y `nombres` (por id) son los del
 * idioma de la página, si llegaron del lector; si no, quedan los de arriba en
 * inglés. `cierre`: el último día de la serie (hoy), para nombrar los días.
 */
export function disputaDeEjemplo(
  opciones: { cierre: string; titulo?: string; nombres?: Map<string, string> },
  criterio: Criterio = CRITERIO_DE_FIESTA,
): Disputa {
  const e = EJEMPLO_DE_PORTADA;
  const contienda: Contienda = {
    comunidad: e.community,
    ranking: opciones.titulo ?? e.titulo,
    cierre: opciones.cierre,
    candidatos: e.candidatos.map((c) => ({ ...c, serie: [...c.serie], nombre: opciones.nombres?.get(c.id) ?? c.nombre })),
  };
  return { ...disputaDeMuestra(contienda, criterio), community: e.community, ranking: e.ranking, ejemplo: true };
}
