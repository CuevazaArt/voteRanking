// Las voces junto a cada candidato (docs/MOMENTO_DEL_FAN.md, punto 20 de la
// revisión de la alpha): quiénes hablan por él en los comentarios del tema.
//
// Sale de los comentarios, nunca de los votos: quien escribe elige a quién
// defiende y lo publica con su apodo (docs/FORO_Y_CICLO.md, sección 10). Así
// no se rompe el voto oculto: nadie aparece junto a un candidato por haber
// votado, solo por haberlo dicho. Lógica pura.
import type { Comentario } from "./comentarios.ts";
import type { Escritura } from "./escritura.ts";

export type Voces = {
  /** Las últimas personas distintas que hablaron por el candidato, de la más reciente a la más vieja. */
  caras: string[];
  /** Cuántas personas distintas, contando las que no caben. */
  personas: number;
  /** El comentario más reciente: su texto se cita. */
  ultimo: Pick<Comentario, "id" | "body" | "author" | "lang">;
};

/** El mensaje más apoyado que defiende a un candidato (best_defenses en el lector). */
export type Defensa = {
  candidate: string;
  id: number;
  thread_id: number;
  kind: string;
  lang: string;
  author: string;
  excerpt: string;
  /** Cuántas personas distintas la apoyan. */
  support: number;
  written?: Escritura | null;
};

export const CARAS_A_LA_VISTA = 3;

/** Lo que cualquiera puede ver: ni oculto, ni retirado, ni en espera. */
const publico = (c: Comentario) => !c.hidden && !c.deleted && !c.pending && !c.removed && !c.folded && Boolean(c.body?.trim());

/** Las voces de cada candidato, a partir de los comentarios que se tienen (del más nuevo al más viejo). */
export function vocesPorCandidato(comentarios: readonly Comentario[]): Record<string, Voces> {
  const todas: Record<string, Voces> = {};
  const vistas: Record<string, Set<string>> = {};
  for (const c of [...comentarios].sort((a, b) => b.id - a.id)) {
    if (!c.backs || !publico(c)) continue;
    const voz = (todas[c.backs] ??= { caras: [], personas: 0, ultimo: { id: c.id, body: c.body, author: c.author, lang: c.lang } });
    const quienes = (vistas[c.backs] ??= new Set());
    if (quienes.has(c.author)) continue;
    quienes.add(c.author);
    voz.personas += 1;
    if (voz.caras.length < CARAS_A_LA_VISTA) voz.caras.push(c.author);
  }
  return todas;
}
