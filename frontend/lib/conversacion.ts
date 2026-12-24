// Conversaciones que se pueden seguir (docs/FORO_Y_CICLO.md, sección 8): las
// ramas de respuestas de un hilo, su orden y qué hay de nuevo desde la última
// visita. Lógica pura, sin React ni red. Se prueba en conversacion.test.ts.
//
// Una rama es un mensaje y todo lo que se le contestó, también las respuestas
// a esas respuestas. Se dibuja con un solo nivel de sangría: con más, en un
// celular no queda ancho para leer. A quién contesta cada una se dice en
// palabras.

import type { Post, ThreadSummary } from "./forum.ts";

export type Rama<T extends Post = Post> = { raiz: T; respuestas: T[] };

/** Junta los mensajes en ramas, en el orden en que llegaron. Con un lector
 * anterior a la migración 0020 nadie contesta a nadie: cada mensaje es su rama. */
export function armarRamas<T extends Post>(posts: readonly T[]): Rama<T>[] {
  const enOrden = [...posts].sort((a, b) => a.id - b.id);
  const ramas = new Map<number, Rama<T>>();
  for (const p of enOrden) {
    const rama = p.branch == null ? undefined : ramas.get(p.branch);
    // Si el mensaje que abrió la rama no llegó, la respuesta no se pierde: va suelta.
    if (rama) rama.respuestas.push(p);
    else ramas.set(p.id, { raiz: p, respuestas: [] });
  }
  return [...ramas.values()];
}

/** Lo que el lector sabe guardar: sin `reply_to` en los mensajes, no hay respuestas que ofrecer. */
export const admiteRespuestas = (posts: readonly Post[]) => posts.some((p) => p.reply_to !== undefined);

/** ¿Se le puede contestar? Lo mismo que revisa el lector. */
export const contestable = (p: Pick<Post, "hidden" | "deleted" | "pending" | "removed">) =>
  !p.hidden && !p.deleted && !p.pending && !p.removed;

export const ORDENES_DE_RAMAS = ["viejas", "nuevas", "respondidas", "apoyadas"] as const;
export type OrdenDeRamas = (typeof ORDENES_DE_RAMAS)[number];

const ultimo = (r: Rama) => r.respuestas.at(-1)?.id ?? r.raiz.id;

/** Lo que más apoyo juntó en la rama: una respuesta muy apoyada también la sube. */
const apoyo = (r: Rama) => Math.max(r.raiz.support ?? 0, ...r.respuestas.map((p) => p.support ?? 0));

/** El orden de las ramas. Dentro de cada una, las respuestas van siempre como llegaron. */
export function ordenarRamas<T extends Post>(ramas: readonly Rama<T>[], orden: OrdenDeRamas): Rama<T>[] {
  const lista = [...ramas];
  // "nuevas" mira el último mensaje de la rama: una vieja que revive sube.
  if (orden === "nuevas") return lista.sort((a, b) => ultimo(b) - ultimo(a));
  if (orden === "respondidas") {
    return lista.sort((a, b) => b.respuestas.length - a.respuestas.length || a.raiz.id - b.raiz.id);
  }
  if (orden === "apoyadas") return lista.sort((a, b) => apoyo(b) - apoyo(a) || a.raiz.id - b.raiz.id);
  return lista.sort((a, b) => a.raiz.id - b.raiz.id);
}

/** Cuántas respuestas se ven de entrada en una rama larga. */
export const RESPUESTAS_A_LA_VISTA = 3;

/** Las respuestas que se ven. Una sola escondida no vale un botón, y nunca se
 * esconde una que la persona vino a buscar (`forzadas`). */
export function aLaVista<T extends Post>(respuestas: readonly T[], todas: boolean, forzadas: ReadonlySet<number>): T[] {
  const cabe = respuestas.length <= RESPUESTAS_A_LA_VISTA + 1;
  if (todas || cabe || respuestas.slice(RESPUESTAS_A_LA_VISTA).some((p) => forzadas.has(p.id))) return [...respuestas];
  return respuestas.slice(0, RESPUESTAS_A_LA_VISTA);
}

// ---- Lo nuevo desde la última visita ----
// Se guarda solo en este navegador: ningún servidor sabe qué leyó cada quien.

export type Visita = {
  /** El último mensaje que había. */
  hasta: number;
  /** Cuántos mensajes contaba el hilo, para la lista del foro. */
  cuenta: number;
  /** Cuándo (milisegundos), para olvidar lo más viejo. */
  at: number;
};
export type Visitas = Record<string, Visita>;

export const CLAVE_DE_VISITAS = "vr-foro-visto";
const MAX_VISITAS = 200;

/** Lee las visitas guardadas; cualquier cosa rara cuenta como ninguna. */
export function leerVisitas(texto: string | null | undefined): Visitas {
  if (!texto) return {};
  try {
    const dato: unknown = JSON.parse(texto);
    if (!dato || typeof dato !== "object" || Array.isArray(dato)) return {};
    return Object.fromEntries(Object.entries(dato as Record<string, Partial<Visita> | null>).filter(
      ([id, v]) => /^\d+$/.test(id) && [v?.hasta, v?.cuenta, v?.at].every((n) => typeof n === "number"),
    )) as Visitas;
  } catch {
    return {};
  }
}

/** Las visitas con la de ahora anotada, sin pasar del tope. */
export function anotarVisita(visitas: Visitas, id: number, posts: readonly Post[], cuenta: number, at: number): Visitas {
  const hasta = Math.max(0, visitas[id]?.hasta ?? 0, ...posts.map((p) => p.id));
  const todas: [string, Visita][] = Object.entries({ ...visitas, [id]: { hasta, cuenta, at } });
  return Object.fromEntries(todas.sort(([, a], [, b]) => b.at - a.at).slice(0, MAX_VISITAS));
}

/** Los mensajes que no estaban en la visita anterior, sin los propios ni los
 * que no se leen. En la primera visita nada es nuevo: todo lo sería. */
export function nuevosDesde(posts: readonly Post[], antes: number | null): number[] {
  if (antes === null) return [];
  return posts.filter((p) => p.id > antes && !p.mine && contestable(p)).map((p) => p.id).sort((a, b) => a - b);
}

/** En la lista: cuántos mensajes llegaron a un hilo que ya se había visitado. */
export const nuevosEnHilo = (h: Pick<ThreadSummary, "id" | "post_count">, visitas: Visitas): number =>
  Math.max(0, h.post_count - (visitas[h.id]?.cuenta ?? h.post_count));

// ---- La lista del foro ----

export const ORDENES_DE_HILOS = ["active", "new", "replies", "support"] as const;
export type OrdenDeHilos = (typeof ORDENES_DE_HILOS)[number];

/** El mismo orden que da el lector, para juntar páginas y para un lector
 * anterior que no sabe ordenar. */
export function ordenarHilos(hilos: readonly ThreadSummary[], orden: OrdenDeHilos): ThreadSummary[] {
  const t = (iso: string) => Date.parse(iso) || 0;
  const activo = (a: ThreadSummary, b: ThreadSummary) => t(b.last_post_at) - t(a.last_post_at) || b.id - a.id;
  return [...hilos].sort((a, b) =>
    orden === "new" ? t(b.created_at) - t(a.created_at) || b.id - a.id
      : orden === "support" ? (b.support ?? 0) - (a.support ?? 0) || activo(a, b)
      : orden === "replies" ? b.post_count - a.post_count || activo(a, b)
      : activo(a, b));
}

/** A dónde lleva la tarjeta de un hilo. Los comentarios de un ranking se leen
 * en su página, y el enlace baja hasta el que enseña la tarjeta. */
export function direccionDelHilo(h: Pick<ThreadSummary, "id" | "kind" | "ranking" | "comment">): string {
  if (h.kind !== "comments" || !h.ranking) return `/forum/thread/${h.id}`;
  const { community, slug } = h.ranking;
  return `/r/${encodeURIComponent(community)}/${encodeURIComponent(slug)}#${h.comment ? `comment-${h.comment}` : "comments"}`;
}

/** Suma una página a la lista, sin repetir hilos. */
export function sumarHilos(actuales: readonly ThreadSummary[], llegan: readonly ThreadSummary[]): ThreadSummary[] {
  const porId = new Map([...actuales, ...llegan].map((h) => [h.id, h]));
  return [...porId.values()];
}

export type TemaDelForo = { slug: string; nombre: string };

/** Los temas (comunidades) de los hilos, por nombre, para el filtro. `nombrar`
 * los escribe cuando el lector no manda su nombre. */
export function temasDe(
  hilos: readonly ThreadSummary[], conocidos: readonly TemaDelForo[], nombrar: (slug: string) => string, localidad: string,
): TemaDelForo[] {
  const temas = new Map(conocidos.map((x) => [x.slug, x.nombre]));
  for (const { ranking } of hilos) {
    if (ranking) temas.set(ranking.community, ranking.community_name ?? temas.get(ranking.community) ?? nombrar(ranking.community));
  }
  return [...temas].map(([slug, nombre]) => ({ slug, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, localidad));
}
