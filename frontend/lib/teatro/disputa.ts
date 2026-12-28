// La disputa que cuenta el teatro de la portada, armada con datos reales.
//
// El tema lo elige lib/frente.ts. Con su tabla y su historia de posiciones,
// `armaDisputa` arma la serie de votos día por día y decide qué escena le toca
// (`escenaDe`): el duelo de los dos de arriba o el desfile de todos.
//
// Siempre hay función, también con 0 votos, y nunca con votos inventados: lo
// que se ve y lo que se lee sale de la tabla de hoy (decisión del 26 de
// diciembre de 2026: va un tema real).
// Lógica pura, sin React, con prueba (disputa.test.ts).
import { cimaDe } from "../frente.ts";
import type { History, RankingRow } from "../types.ts";

/**
 * Cuándo se cuenta como duelo. Hace falta que los dos de arriba tengan votos,
 * que no haya más de dos empatados en el primer lugar, que se haya votado en
 * el periodo y que vayan muy cerca, o que hayan cambiado de lugar y sigan cerca:
 *
 *   votos del periodo >= votosMinimos
 *   y ( margen <= max(margenMinimoEnVotos, margenMaximo x votos del líder)
 *       o (cambios de líder >= 1 y margen <= margenConCambios x votos del líder) )
 *
 * Si no, sale el desfile: pasan todos y la corona se posa en quien va arriba,
 * en todos los empatados o en nadie, si nadie ha votado. Los valores son
 * provisionales.
 */
export const CRITERIO_DE_DUELO = {
  /** Días que cuenta la función: un golpe por día. */
  dias: 7,
  /** Cuántos candidatos salen en el marcador del duelo (los dos de arriba pelean). */
  enEscena: 5,
  /** Cuántos caben en el desfile. */
  enDesfile: 24,
  /** Votos que deben moverse en el periodo, entre todos los de la escena. */
  votosMinimos: 2,
  /** Margen que siempre cuenta como reñido, en votos. */
  margenMinimoEnVotos: 3,
  /** Margen reñido como parte de los votos del líder (0.05 = 5 %). */
  margenMaximo: 0.05,
  /** Si el primer lugar cambió de manos en el periodo, basta con este margen (12 %). */
  margenConCambios: 0.12,
} as const;

/**
 * Cómo se presenta la función. Provisional, queda por decidir:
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
  enDesfile: number;
  votosMinimos: number;
  margenMinimoEnVotos: number;
  margenMaximo: number;
  margenConCambios: number;
};

/** Un candidato en el escenario. `serie`: sus votos al empezar el periodo y al cierre de cada día (el último es ahora). */
export type CandidatoEnEscena = {
  id: string; nombre: string; color: string; serie: number[];
  /** El dibujo del medallón, por nombre (los de casa: tamal y elote, en la muestra). Sin él, el suyo de siempre (lib/teatro/emblemas.ts). */
  emblema?: string;
};

/** Lo que recibe el dibujo del teatro (lib/teatro/escenario.ts). `cierre`: el último día, AAAA-MM-DD en UTC. */
export type Contienda = { galaxia: string; topic: string; cierre: string; candidatos: CandidatoEnEscena[] };

export type Resumen = {
  lider: CandidatoEnEscena;
  retador: CandidatoEnEscena;
  margen: number;
  cambios: number;
  votosDelPeriodo: number;
};

/** "duelo": los dos de arriba se empujan. "desfile": pasan todos y la corona busca dueño. */
export type Escena = "duelo" | "desfile";

/** Una pieza de la cinta del teatro. */
export type EnLaCinta = { id: string; nombre: string; color: string; votos: number };

export type Disputa = {
  galaxy: string;
  topic: string;
  escena: Escena;
  contienda: Contienda;
  /** Quienes van en primer lugar: uno, varios empatados, o nadie si nadie ha votado. */
  cima: { id: string; nombre: string }[];
  /** Los votos de quien va arriba y los de todo el tema. */
  votosDeLaCima: number;
  votos: number;
  /** Los dos primeros de la tabla. Con empate, o sin votos, el orden entre ellos no dice nada: ver `cima`. */
  lider: { id: string; nombre: string };
  retador: { id: string; nombre: string };
  margen: number;
  cambios: number;
  votosDelPeriodo: number;
  dias: number;
  /** La tabla entera de hoy, del primero al último: la cinta del teatro acomoda a todos (docs/CINTA.md). */
  tabla: EnLaCinta[];
};

const DIA = 86400;
const ultimo = (lista: number[]) => lista[lista.length - 1];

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

/**
 * Cuántas veces se rebasaron dos candidatos desde `desde`, voto por voto. La
 * serie por días no basta para decirlo: con pocos votos, dos pueden rebasarse
 * y volver a su lugar el mismo día. Un empate no cuenta como cambio.
 */
export function vecesQueSeRebasaron(history: History, a: string, b: string, desde: number): number {
  const van = new Map([[a, 0], [b, 0]]);
  let cambios = 0;
  let antes = 0;
  const suyos = history.changes.filter((c) => van.has(c.candidate)).sort((x, y) => x.at - y.at);
  for (const [i, c] of suyos.entries()) {
    van.set(c.candidate, c.votes);
    if (suyos[i + 1]?.at === c.at) continue; // los del mismo instante cuentan juntos
    const signo = Math.sign(van.get(a)! - van.get(b)!);
    if (signo !== 0 && antes !== 0 && signo !== antes && c.at >= desde) cambios++;
    if (signo !== 0) antes = signo;
  }
  return cambios;
}

/** Qué escena le toca. Ver CRITERIO_DE_DUELO. */
export function escenaDe(r: Resumen, enLaCima: number, criterio: Criterio = CRITERIO_DE_DUELO): Escena {
  const votosDelLider = ultimo(r.lider.serie);
  if (ultimo(r.retador.serie) <= 0 || enLaCima > 2 || r.votosDelPeriodo < criterio.votosMinimos) return "desfile";
  if (r.margen <= Math.max(criterio.margenMinimoEnVotos, criterio.margenMaximo * votosDelLider)) return "duelo";
  if (r.cambios >= 1 && r.margen <= criterio.margenConCambios * votosDelLider) return "duelo";
  return "desfile";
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

/** Lo que hace falta de un tema para contarlo. */
export type TemaDelTeatro = { galaxy: string; galaxy_name?: string; topic: string; title: string };
type Fila = Pick<RankingRow, "candidate" | "name" | "votes">;

/** Lo que se cuenta, con la escena que le toca y quién va arriba. */
function cuenta(tema: TemaDelTeatro, contienda: Contienda, tabla: EnLaCinta[], criterio: Criterio, rebasaron?: (lider: string, retador: string) => number): Disputa {
  const r = resumenDe(contienda);
  if (rebasaron) r.cambios = rebasaron(r.lider.id, r.retador.id);
  const cima = cimaDe(tabla.map((p) => ({ candidate: p.id, name: p.nombre, votes: p.votos })));
  return {
    galaxy: tema.galaxy,
    topic: tema.topic,
    escena: escenaDe(r, cima.quienes.length, criterio),
    contienda,
    cima: cima.quienes,
    votosDeLaCima: cima.votos,
    votos: tabla.reduce((suma, p) => suma + p.votos, 0),
    lider: { id: r.lider.id, nombre: r.lider.nombre },
    retador: { id: r.retador.id, nombre: r.retador.nombre },
    margen: r.margen,
    cambios: r.cambios,
    votosDelPeriodo: r.votosDelPeriodo,
    dias: criterio.dias,
    tabla,
  };
}

/**
 * La disputa de un tema, tenga los votos que tenga. null si no hay dos
 * candidatos: con uno no hay nada que disputar. `history`, solo si hace falta:
 * sin ella no se sabe cómo iban cada día, y sale el desfile.
 */
export function armaDisputa(
  datos: { tema: TemaDelTeatro; filas: Fila[]; history: History | null },
  ahora: number,
  colorDe: (id: string) => string,
  paleta: readonly string[],
  criterio: Criterio = CRITERIO_DE_DUELO,
): Disputa | null {
  const { tema, history } = datos;
  const filas = [...datos.filas].sort((a, b) => b.votes - a.votes);
  if (filas.length < 2) return null;
  const colores = colorea(filas.map((f) => f.candidate), colorDe, paleta);
  const con = (escena: Fila[], series: Map<string, number[]> | null): Contienda => ({
    galaxia: tema.galaxy_name ?? tema.galaxy,
    topic: tema.title,
    cierre: cierreDe(ahora),
    candidatos: escena.map((f) => ({
      id: f.candidate,
      nombre: f.name ?? f.candidate,
      color: colores.get(f.candidate) ?? paleta[0],
      // Sin historia, el teatro solo sabe los votos de hoy.
      serie: series?.get(f.candidate) ?? Array<number>(criterio.dias + 1).fill(f.votes),
    })),
  });
  // La cinta lleva a todos, también a quien no tiene votos. Los empates quedan como los da el lector.
  const tabla = filas.map((f) => ({
    id: f.candidate, nombre: f.name ?? f.candidate, color: colores.get(f.candidate) ?? colorDe(f.candidate), votos: f.votes,
  }));
  const conVotos = filas.filter((f) => f.votes > 0).slice(0, Math.max(2, criterio.enEscena));
  if (history && conVotos.length >= 2) {
    const series = serieDiaria(history, conVotos.map((f) => f.candidate), ahora, criterio.dias, new Map(conVotos.map((f) => [f.candidate, f.votes])));
    const duelo = cuenta(tema, con(conVotos, series), tabla, criterio,
      (a, b) => vecesQueSeRebasaron(history, a, b, cortes(ahora, criterio.dias)[0]));
    if (duelo.escena === "duelo") return duelo;
  }
  return { ...cuenta(tema, con(filas.slice(0, criterio.enDesfile), null), tabla, criterio), escena: "desfile" };
}

/**
 * Una disputa ya armada a partir de una contienda inventada, para la página de
 * prueba (/theater). Le toca su escena con el mismo criterio que a la portada.
 */
export function disputaDeMuestra(contienda: Contienda, criterio: Criterio = CRITERIO_DE_DUELO): Disputa {
  const tabla = contienda.candidatos.map((c) => ({ id: c.id, nombre: c.nombre, color: c.color, votos: ultimo(c.serie) })).sort((a, b) => b.votos - a.votos);
  return cuenta({ galaxy: contienda.galaxia, topic: contienda.topic, title: contienda.topic }, contienda, tabla, criterio);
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

/** Las vistas de la página de prueba (/theater?view=calm), con la misma contienda inventada. */
export const VISTAS_DE_PRUEBA = ["close", "calm", "none", "one", "tie"] as const;
export type VistaDePrueba = (typeof VISTAS_DE_PRUEBA)[number];

/**
 * La contienda de muestra en otro momento: "calm", con el líder muy adelante;
 * "none", sin votos; "one", con uno solo; "tie", con los dos de arriba empatados a uno.
 */
export function contiendaEn(vista: VistaDePrueba, contienda: Contienda): Contienda {
  if (vista === "close") return contienda;
  const orden = contienda.candidatos.slice().sort((a, b) => ultimo(b.serie) - ultimo(a.serie));
  const lugar = (c: CandidatoEnEscena) => orden.indexOf(c);
  const uno = (desde: number, c: CandidatoEnEscena) => c.serie.map((_, i) => (i >= desde ? 1 : 0));
  return {
    ...contienda,
    candidatos: contienda.candidatos.map((c) => ({
      ...c,
      serie: vista === "calm" ? (lugar(c) === 0 ? c.serie.map((v, i) => Math.round(v * (1.25 + i * 0.04))) : c.serie)
        : vista === "one" && lugar(c) === 0 ? uno(5, c)
        : vista === "tie" && lugar(c) < 2 ? uno(3 + 3 * lugar(c), c)
        : c.serie.map(() => 0),
    })),
  };
}
