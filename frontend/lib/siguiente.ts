// "Sigue votando": a dónde invitar a un fan cuando su voto queda confirmado.
// Primero lo más cercano a lo que acaba de votar (el ranking del tema que
// eligió en la portada, el mismo ranking en otras regiones, las otras
// dimensiones del mismo ranking) y después lo que más se mueve en el sitio.
// Lógica pura, con prueba.

export type Motivo = "tema" | "dimension" | "region" | "tendencia";

export type Sugerencia = {
  community: string;
  ranking: string;
  title: string;
  motivo: Motivo;
  /** Solo en tendencia: votos de los últimos días. */
  recientes?: number;
};

type Lugar = { community: string; ranking: string };
/** Un hermano: otra dimensión del ranking o, con `motivo: "region"`, el mismo ranking en otra región. */
type Hermano = { ranking: string; title: string; motivo?: "dimension" | "region" };
type Tendencia = Lugar & { title: string; recent_votes: number };

const clave = (l: Lugar) => `${l.community}/${l.ranking}`;

/** Une listas de sugerencias sin repetir ranking ni proponer el que se está viendo. */
export function unir(aqui: Lugar | null, limite: number, ...listas: (Sugerencia | null | undefined)[][]): Sugerencia[] {
  const vistos = new Set(aqui ? [clave(aqui)] : []);
  const out: Sugerencia[] = [];
  for (const s of listas.flat()) {
    if (!s || !s.title || vistos.has(clave(s))) continue;
    vistos.add(clave(s));
    out.push(s);
    if (out.length >= limite) break;
  }
  return out;
}

/**
 * Las sugerencias de una página de ranking: sus hermanos (el general, las
 * otras dimensiones y el mismo ranking en otras regiones, donde la wallet
 * tiene otro voto gratis) y, para completar, las tendencias del sitio.
 */
export function siguientes(
  aqui: Lugar, hermanos: Hermano[], tendencias: Tendencia[], limite = 3,
): Sugerencia[] {
  return unir(
    aqui, limite,
    // Con muchos hermanos se deja lugar a una tendencia: salir del tema también invita.
    hermanos.slice(0, Math.max(1, limite - 1)).map((h) => ({
      community: aqui.community, ranking: h.ranking, title: h.title, motivo: h.motivo ?? ("dimension" as const),
    })),
    deTendencias(tendencias),
  );
}

/** Las tendencias como sugerencias, en el orden que da el lector. */
export function deTendencias(tendencias: Tendencia[]): Sugerencia[] {
  return tendencias.map((t) => ({
    community: t.community, ranking: t.ranking, title: t.title, motivo: "tendencia" as const,
    recientes: t.recent_votes,
  }));
}

/** La dirección del foro ya filtrado por un ranking, sin idioma delante. */
export const foroDe = (community: string, ranking: string) =>
  `/forum?community=${encodeURIComponent(community)}&ranking=${encodeURIComponent(ranking)}`;

/** Los comentarios de un ranking, con su favorito ya elegido para defenderlo (components/RankingComments.tsx). */
export const rutaParaDefender = (community: string, ranking: string, candidate: string) =>
  `/r/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}?defend=${encodeURIComponent(candidate)}#comments`;

/** La dirección de una sugerencia, sin idioma delante. */
export const destino = (s: Lugar) => `/r/${encodeURIComponent(s.community)}/${encodeURIComponent(s.ranking)}`;
