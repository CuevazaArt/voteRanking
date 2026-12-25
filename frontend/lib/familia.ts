// La familia por región de un tema: sus hermanos (uno por región) y el
// tema que los agrupa. Lógica pura: sin React, sin red y sin dependencias.
// Se prueba con `npm test` (familia.test.ts).
//
// Las cinco elecciones que Juan aceptó el 16 de diciembre de 2026
// (docs/REGIONES.md):
//   1. El tema que agrupa suma los votos de sus hermanos; no recibe votos.
//   2. Suma voto por voto: cada voto pesa lo mismo, venga de la región que venga.
//   3. Una región por idioma del sitio; el idioma de la dirección decide cuál
//      va primero.
//   4. Los temas y los votos que ya existían no cambian.
//   5. Una wallet tiene un voto gratis en cada región y todos suman en el que
//      agrupa.

import { PALETTE } from "./palette.ts";
import { pretty } from "./explorer.ts";
import { REGIONES, regionDeIdioma } from "./regiones.ts";
import type { Hermano } from "./siguiente.ts";
import type { RankingRow, RegionVotes, TopicInfo } from "./types.ts";

/** Lo que esta lógica necesita de la ficha de un tema (RankingInfo). */
export type FichaDeFamilia = {
  topic: string;
  title: string;
  region?: string | null;
  region_name?: string | null;
  main?: string | null;
  is_group?: boolean;
  regions?: { topic: string; title: string; region: string | null; region_name?: string | null }[];
};

export type Papel = "agrupa" | "hermano";

/** Qué es este tema en su familia por región, o null si no tiene familia. */
export function papel(info: FichaDeFamilia): Papel | null {
  if (info.is_group) return "agrupa";
  if (info.region && info.main) return "hermano";
  return null;
}

/** Un miembro de la familia tal como se muestra: una ficha para saltar a él. */
export type Miembro = {
  topic: string;
  title: string;
  /** null: es el tema que agrupa ("Todas las regiones"). */
  region: string | null;
  /** El nombre de la región como lo da el lector ("日本語"); null en el que agrupa. */
  nombre: string | null;
  /** Es la página que se está viendo. */
  aqui: boolean;
  /** Es la región de quien lee (por el idioma de la dirección). */
  tuya: boolean;
};

const ordenDeRegion = (region: string | null) => {
  const i = region ? REGIONES.indexOf(region) : -1;
  return i < 0 ? REGIONES.length : i;
};

/** Los hermanos por región, el de tu región primero y los demás en el orden del botón de idioma. */
export function hermanosDe(info: FichaDeFamilia, miRegion: string): Miembro[] {
  if (!papel(info)) return [];
  const todos = [
    ...(info.regions ?? []),
    ...(info.region ? [{ topic: info.topic, title: info.title, region: info.region, region_name: info.region_name }] : []),
  ].filter((h) => h.region);
  return todos
    .map((h) => ({
      topic: h.topic, title: h.title, region: h.region, nombre: h.region_name ?? null,
      aqui: h.topic === info.topic, tuya: h.region === miRegion,
    }))
    .sort((a, b) =>
      Number(b.tuya) - Number(a.tuya)
      || ordenDeRegion(a.region) - ordenDeRegion(b.region)
      || a.topic.localeCompare(b.topic));
}

/**
 * La familia completa para las fichas de la cabecera: primero tu región,
 * después el tema que agrupa ("Todas las regiones") y al final las demás.
 * Si tu región no tiene hermano, el que agrupa va primero.
 */
export function familiaDe(info: FichaDeFamilia, miRegion: string): Miembro[] {
  const rol = papel(info);
  if (!rol) return [];
  const hermanos = hermanosDe(info, miRegion);
  const grupo = rol === "agrupa" ? info.topic : info.main!;
  const agrupa: Miembro = {
    topic: grupo, title: rol === "agrupa" ? info.title : "", region: null, nombre: null,
    aqui: rol === "agrupa", tuya: false,
  };
  const mios = hermanos.filter((h) => h.tuya);
  return [...mios, agrupa, ...hermanos.filter((h) => !h.tuya)];
}

/** El color de una región en las gráficas: siempre el mismo, por su lugar en el botón de idioma. */
export function colorDeRegion(region: string): string {
  return PALETTE[ordenDeRegion(region) % PALETTE.length];
}

/** Una región dentro de la gráfica del tema que agrupa. */
export type RegionEnGrafica = {
  region: string;
  topic: string;
  nombre: string;
  /** Votos que esta región le da a cada fila, en el orden de `rows`. */
  votos: number[];
  total: number;
};

/**
 * Los votos del tema que agrupa, separados por región, para la gráfica
 * apilada y su tabla. Sale una región por cada hermano, tenga votos o no, en
 * el orden de `hermanos` (tu región primero).
 */
export function porRegion(rows: readonly RankingRow[], hermanos: readonly Miembro[]): RegionEnGrafica[] {
  return hermanos.filter((h) => h.region).map((h) => {
    const votos = rows.map((r) => (r.regions ?? []).find((x) => x.region === h.region)?.votes ?? 0);
    return {
      region: h.region!, topic: h.topic, nombre: h.nombre ?? h.region!,
      votos, total: votos.reduce((a, b) => a + b, 0),
    };
  });
}

/** Una tabla de un hermano, para sumarla en el tema que agrupa. */
export type TablaDeHermano = { region: string; topic: string; rows: readonly RankingRow[] };

/**
 * Suma las tablas de los hermanos como lo hace el lector: voto por voto. Un
 * candidato que está en varias regiones sale una sola vez con la suma, y un
 * empate lo decide quién aparece antes (la región que va primero y, dentro
 * de ella, su lugar). Los fans se suman tal cual: aquí no se sabe si una
 * misma wallet votó en dos regiones (el lector sí las cuenta una sola vez).
 */
export function sumarHermanos(tablas: readonly TablaDeHermano[]): RankingRow[] {
  const suma = new Map<string, { row: RankingRow; orden: number; regions: RegionVotes[] }>();
  let orden = 0;
  for (const t of tablas) {
    for (const r of t.rows) {
      let s = suma.get(r.candidate);
      if (!s) {
        s = {
          row: { position: 0, candidate: r.candidate, name: r.name, votes: 0, free_votes: 0, paid_votes: 0, fans: 0, first_vote: null },
          orden: orden++, regions: [],
        };
        suma.set(r.candidate, s);
      }
      s.row.votes += r.votes;
      s.row.free_votes = (s.row.free_votes ?? 0) + (r.free_votes ?? 0);
      s.row.paid_votes = (s.row.paid_votes ?? 0) + (r.paid_votes ?? 0);
      s.row.fans += r.fans;
      if (r.first_vote !== null) s.row.first_vote = Math.min(s.row.first_vote ?? Infinity, r.first_vote);
      s.regions.push({ region: t.region, topic: t.topic, votes: r.votes });
    }
  }
  return [...suma.values()]
    .sort((a, b) => b.row.votes - a.row.votes || a.orden - b.orden)
    .map(({ row, regions }, i) => ({ ...row, position: i + 1, regions }));
}

/**
 * Los temas hermanos a los que se invita después de votar: primero las demás
 * regiones, donde la wallet tiene otro voto, luego el tema principal y las otras
 * dimensiones (lib/siguiente.ts). `punto` separa y `principal` nombra al general.
 */
export function hermanosDelTema(
  info: Pick<TopicInfo, "galaxy" | "galaxy_name" | "dimension" | "main" | "dimensions"> & FichaDeFamilia,
  idioma: string, { punto, principal }: { punto: string; principal: string },
): Hermano[] {
  return [
    ...hermanosDe(info, regionDeIdioma(idioma)).filter((h) => !h.aqui).map((h) => ({
      topic: h.topic, title: h.nombre ? `${h.title}${punto}${h.nombre}` : h.title, motivo: "region" as const,
    })),
    ...(info.dimension && info.main
      ? [{ topic: info.main, title: `${info.galaxy_name ?? pretty(info.galaxy)}${punto}${principal}` }]
      : []),
    ...info.dimensions.filter((d) => d.topic !== info.topic).map((d) => ({ topic: d.topic, title: d.title })),
  ];
}
