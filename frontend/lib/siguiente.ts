// "Sigue votando": a dónde invitar a un fan cuando su voto queda confirmado.
// Primero lo más cercano a lo que acaba de votar (el tema del tema que
// eligió en la portada, el mismo tema en otras regiones, las otras
// dimensiones del mismo tema) y después lo que más se mueve en el sitio.
// Lógica pura, con prueba.

export type Motivo = "tema" | "dimension" | "region" | "tendencia";

export type Sugerencia = {
  galaxy: string;
  topic: string;
  title: string;
  motivo: Motivo;
  /** Solo en tendencia: votos de los últimos días. */
  recientes?: number;
};

type Lugar = { galaxy: string; topic: string };
/** Un hermano: otra dimensión del tema o, con `motivo: "region"`, el mismo tema en otra región. */
type Hermano = { topic: string; title: string; motivo?: "dimension" | "region" };
type Tendencia = Lugar & { title: string; recent_votes: number };

const clave = (l: Lugar) => `${l.galaxy}/${l.topic}`;

/** Une listas de sugerencias sin repetir tema ni proponer el que se está viendo. */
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
 * Las sugerencias de una página de tema: sus hermanos (el general, las
 * otras dimensiones y el mismo tema en otras regiones, donde la wallet
 * tiene otro voto gratis) y, para completar, las tendencias del sitio.
 */
export function siguientes(
  aqui: Lugar, hermanos: Hermano[], tendencias: Tendencia[], limite = 3,
): Sugerencia[] {
  return unir(
    aqui, limite,
    // Con muchos hermanos se deja lugar a una tendencia: salir del tema también invita.
    hermanos.slice(0, Math.max(1, limite - 1)).map((h) => ({
      galaxy: aqui.galaxy, topic: h.topic, title: h.title, motivo: h.motivo ?? ("dimension" as const),
    })),
    deTendencias(tendencias),
  );
}

/** Las tendencias como sugerencias, en el orden que da el lector. */
export function deTendencias(tendencias: Tendencia[]): Sugerencia[] {
  return tendencias.map((t) => ({
    galaxy: t.galaxy, topic: t.topic, title: t.title, motivo: "tendencia" as const,
    recientes: t.recent_votes,
  }));
}

/** La dirección del foro ya filtrado por un tema, sin idioma delante. */
export const foroDe = (galaxy: string, topic: string) =>
  `/forum?galaxy=${encodeURIComponent(galaxy)}&topic=${encodeURIComponent(topic)}`;

/** Los comentarios de un tema, con su favorito ya elegido para defenderlo (components/RankingComments.tsx). */
export const rutaParaDefender = (galaxy: string, topic: string, candidate: string) =>
  `/r/${encodeURIComponent(galaxy)}/${encodeURIComponent(topic)}?defend=${encodeURIComponent(candidate)}#comments`;

/** La dirección de una sugerencia, sin idioma delante. */
export const destino = (s: Lugar) => `/r/${encodeURIComponent(s.galaxy)}/${encodeURIComponent(s.topic)}`;
