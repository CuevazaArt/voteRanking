// Qué enseña cada mitad de la barra (docs/ACCESO_RAPIDO.md): cómo está tu voto
// con lo último que tocaste, qué comentario del Jury Room te toca y a qué tema
// sigue ir. Son las reglas de la muestra aprobada el 24 de diciembre de
// 2026. Lógica pura, sin React. Se prueba en barra.test.ts.
import type { Comentario } from "./comentarios.ts";
import type { Respuesta } from "./forum.ts";
import type { Ultimo } from "./ultimo.ts";
import type { WalletStatus } from "./vote.ts";
import type { Defensa } from "./voces.ts";
import type { VotoEnCurso } from "./votoEnCurso.ts";

// ---- La mitad del voto ----

/**
 * - nuevo: todavía no toca nada; se le invita a elegir un tema.
 * - neutro: lo cargado, sin decir si ya votó (sin wallet, o mientras se averigua).
 * - libre: aún no vota ahí. Es el llamado principal.
 * - aqui: su voto está con lo cargado. otro: está con otro candidato de ese tema.
 * - camino, contado, problema: un voto ya firmado, con la hoja cerrada.
 */
export type EstadoDelVoto = "nuevo" | "neutro" | "libre" | "aqui" | "otro" | "camino" | "contado" | "problema";

/** El candidato que la barra tiene cargado: el que tocó; si solo abrió el tema, donde está su voto o su elección. */
export function candidatoCargado(ultimo: Ultimo | null, status: WalletStatus | null, eleccion: string | null = null): string | null {
  if (!ultimo) return null;
  return ultimo.candidate ?? status?.free_vote?.candidate ?? eleccion;
}

export function estadoDeLaMitad({ ultimo, candidato, status, enCurso }: {
  ultimo: Ultimo | null;
  candidato: string | null;
  /** Cómo va su voto en ese tema. null: sin wallet, sin sesión, o todavía no se sabe. */
  status: WalletStatus | null;
  /** El voto firmado que se está siguiendo, solo si ninguna hoja lo está contando. */
  enCurso: Pick<VotoEnCurso, "final"> | null;
}): EstadoDelVoto {
  if (enCurso) return !enCurso.final ? "camino" : enCurso.final === "exito" ? "contado" : "problema";
  if (!ultimo) return "nuevo";
  if (!status || status.hidden) return "neutro";
  // Solo el voto gratis es "tu voto": un Empujón es un apoyo, y con él el voto sigue sin usar.
  if (!status.free_vote) return "libre";
  return !candidato || status.free_vote.candidate === candidato ? "aqui" : "otro";
}

// ---- La mitad del Jury Room ----

export type Voz =
  | { que: "respuesta"; respuesta: Respuesta; cuantas: number }
  | { que: "tuyo" | "ultimo"; comentario: Comentario }
  | { que: "defensa"; defensa: Defensa }
  | { que: "nadie" };

/** Lo que cualquiera puede ver: ni oculto, ni retirado, ni en espera. */
const publico = (c: Comentario) => !c.hidden && !c.deleted && !c.pending && !c.removed && !c.folded && Boolean(c.body?.trim());

/** Qué comentario sale, en el orden elegido: te contestaron, el tuyo, la mejor defensa, lo último. */
export function vozQueToca({ respuestas = [], comentarios = [], defensas = [], candidato = null }: {
  /** Las que le faltan por ver, de la más nueva a la más vieja. */
  respuestas?: readonly Respuesta[];
  comentarios?: readonly Comentario[];
  defensas?: readonly Defensa[];
  candidato?: string | null;
}): Voz {
  if (respuestas.length) return { que: "respuesta", respuesta: respuestas[0], cuantas: respuestas.length };
  const a_la_vista = comentarios.filter(publico).sort((a, b) => b.id - a.id);
  const tuyo = a_la_vista.find((c) => c.mine);
  if (tuyo) return { que: "tuyo", comentario: tuyo };
  // La del candidato cargado antes que la más apoyada de todo el tema.
  const [defensa] = [...defensas].sort((a, b) =>
    Number(b.candidate === candidato) - Number(a.candidate === candidato) || b.support - a.support || b.id - a.id);
  if (defensa) return { que: "defensa", defensa };
  return a_la_vista.length ? { que: "ultimo", comentario: a_la_vista[0] } : { que: "nadie" };
}

// ---- El siguiente tema ----

export type Destino = { galaxy: string; topic: string; title: string };
type Abierto = { galaxy: string; topic: string; title?: string; season?: number | null; is_group?: boolean };

/**
 * A qué tema sigue ir después de votar: el más cercano donde todavía no vota y,
 * si ya votó en todos los cercanos, el que más se mueve. null: ya votó en todos.
 * `abiertos` null: el lector no contestó, y solo se cuenta con los cercanos.
 */
export function siguientePorVotar({ aqui, cercanos, abiertos, votados }: {
  aqui: string; cercanos: readonly Destino[]; abiertos: readonly Abierto[] | null; votados: Iterable<string>;
}): Destino | null {
  const ya = new Set([aqui, ...votados]);
  const seVota = abiertos?.filter((t) => t.season != null && !t.is_group) ?? null;
  const cerca = cercanos.find((c) => !ya.has(c.topic) && (!seVota || seVota.some((t) => t.topic === c.topic)));
  if (cerca) return { galaxy: cerca.galaxy, topic: cerca.topic, title: cerca.title };
  const otro = seVota?.find((t) => !ya.has(t.topic) && t.title);
  return otro ? { galaxy: otro.galaxy, topic: otro.topic, title: otro.title! } : null;
}
