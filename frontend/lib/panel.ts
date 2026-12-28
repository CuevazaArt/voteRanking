import { conIdioma } from "./traduccion.ts";

// El panel de IA de un tema (docs/PANEL_DE_IA.md): el favorito que dio cada
// modelo, una sola vez por temporada. No son votos y nunca se suman.

export type PickDeIA = {
  /** El modelo exacto que contestó, y su nombre para leer. */
  model: string;
  model_name: string;
  /** Quién hizo el modelo, que con los modelos abiertos no es quien lo sirve. Puede faltar. */
  maker?: string;
  asked_at: string;
  /** picked: dio un favorito. declined: no quiso contestar. failed: no hubo respuesta que sirviera. */
  state: "picked" | "declined" | "failed";
  candidate: string | null;
  name: string | null;
  /** Los candidatos en el orden en que los vio. */
  shown: string[];
};

export type PanelDeIA = {
  topic: string;
  season: number;
  /** Cuántas veces se ha preguntado en la temporada; más de una, porque el equipo lo pidió. */
  times: number;
  /** La pregunta y las instrucciones tal como se mandaron, en inglés. */
  question: string;
  instructions: string;
  /** Candidatos que entraron después y los modelos no vieron. */
  newer: number;
  candidates: { candidate: string; name: string | null }[];
  /** Quién sirve los modelos: Anthropic, o Nebius Token Factory con los abiertos. Puede faltar. */
  served_by?: string;
  picks: PickDeIA[];
};

/** Más de esto y se dice que no se pudo leer, con el botón para volver a intentar. */
const PACIENCIA = 8_000;

/**
 * Los favoritos de un tema, pedidos solo al tocar el botón: la página nunca los
 * espera. null: el lector no contestó o ya no hay panel.
 */
export async function pedirPanel(topic: string, lang?: string, base = process.env.NEXT_PUBLIC_INDEXER_URL ?? "http://localhost:8000"): Promise<PanelDeIA | null> {
  if (!base) return null;
  try {
    const camino = conIdioma(`/topics/${encodeURIComponent(topic)}/ai-panel`, lang);
    const res = await fetch(`${base}${camino}`, { signal: AbortSignal.timeout?.(PACIENCIA) });
    if (!res.ok) return null;
    const { panel } = (await res.json()) as { panel?: PanelDeIA | null };
    return panel?.picks?.length ? panel : null;
  } catch {
    return null;
  }
}

/** Cuántos modelos dieron un favorito y cuántos eligieron el de la persona. null si no hay con qué comparar. */
export function coincidencias(picks: Pick<PickDeIA, "state" | "candidate">[], tuyo: string | null | undefined): { n: number; de: number } | null {
  const con = picks.filter((p) => p.state === "picked" && p.candidate);
  if (!tuyo || !con.length) return null;
  return { n: con.filter((p) => p.candidate === tuyo).length, de: con.length };
}

/** Si ya se puede abrir: la persona votó aquí, o el tema ya no recibe votos y no hay en qué influir. */
export function sePuedeVer(seVota: boolean, voto: { free_vote: unknown; paid_votes: number } | null): boolean {
  return !seVota || Boolean(voto && (voto.free_vote || voto.paid_votes > 0));
}
