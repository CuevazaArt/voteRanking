// Los comentarios de cada quien en Trove (docs/ACCESO_RAPIDO.md). El lector no
// entrega una lista de lo que escribió una persona: dice qué conversaciones hay
// y, dentro de cada una, cuáles mensajes son de quien pregunta (`mine`). Aquí se
// leen por tandas, de la más reciente a la más vieja, y se junta lo suyo. Lógica
// pura, sin React. Se prueba en misComentarios.test.ts.

import type { PaginaDeComentarios } from "./comentarios.ts";
import { displayName } from "./explorer.ts";
import type { Candidato, Post, Thread, ThreadKind, ThreadSummary } from "./forum.ts";

/** Cuántas conversaciones se leen a la vez: abrir la pestaña no pide más que esto y la lista. */
export const TANDA = 6;
/** Cuántas tandas se leen solas mientras no aparece nada suyo. Después se pregunta. */
export const TANDAS_SOLAS = 2;
/** Los topes del lector (forum.py). */
export const HILOS_POR_PAGINA = 100;
export const COMENTARIOS_POR_PAGINA = 50;

export type MiComentario = Pick<Post, "id" | "body" | "lang" | "created_at" | "support" | "pending" | "folded" | "removed" | "hidden"> & {
  thread_id: number;
  kind: ThreadKind;
  topic: { slug: string } | null;
  /** El tema donde lo dijo o, en un hilo, su título. */
  titulo: string;
  /** El idioma del título, si lo escribió una persona. Los de los temas ya llegan en el de la página. */
  tituloLang?: string;
  /** A quién defiende, ya con su nombre. */
  defiende?: string;
};

/** Una conversación por leer. `antes`: desde qué comentario seguir. `otraVez`: ya falló una vez. */
type PorLeer = { id: number; topic: string | null; antes?: number; otraVez?: boolean };
type Leida = { mios: MiComentario[]; sigue?: PorLeer };

export type Busqueda = {
  mios: MiComentario[];
  porLeer: PorLeer[];
  /** Cuántas conversaciones de la lista ya se pidieron, y si puede haber más. */
  pedidas: number;
  hayMas: boolean;
};
export const BUSQUEDA_NUEVA: Busqueda = { mios: [], porLeer: [], pedidas: 0, hayMas: true };

/** ¿Queda algo por leer? */
export const quedan = (b: Busqueda) => b.porLeer.length > 0 || b.hayMas;

/** Las que empezó esta persona van primero; las demás, en el orden en que llegan: las más activas. */
export function enOrden(hilos: readonly ThreadSummary[], yo: string): PorLeer[] {
  return [...hilos.filter((h) => h.author === yo), ...hilos.filter((h) => h.author !== yo)]
    .map((h) => ({ id: h.id, topic: h.kind === "comments" ? h.topic?.slug ?? null : null }));
}

const suyo = (p: Post, de: Pick<MiComentario, "thread_id" | "kind" | "topic" | "titulo" | "tituloLang">, candidatos: readonly Candidato[] = []): MiComentario => {
  const c = p.backs && candidatos.find((x) => x.candidate === p.backs);
  return {
    ...de, id: p.id, body: p.body, lang: p.lang, created_at: p.created_at, support: p.support, pending: p.pending, folded: p.folded,
    removed: p.removed, hidden: p.hidden, defiende: c ? displayName(c) : undefined,
  };
};
const mio = (p: Post) => p.mine && !p.deleted;

/** Lo suyo en una página de comentarios de un tema, y desde dónde seguir si hay más viejos. */
export function deUnTema(pagina: PaginaDeComentarios, leida: PorLeer): Leida {
  const thread_id = pagina.thread_id ?? leida.id;
  const de = { thread_id, kind: "comments" as const, topic: { slug: pagina.topic.slug }, titulo: pagina.topic.title };
  const ramas = pagina.comments.filter((c) => !c.branch).map((c) => c.id);
  return {
    mios: pagina.comments.filter(mio).map((c) => suyo(c, de, pagina.candidates)),
    sigue: pagina.more && ramas.length ? { id: leida.id, topic: leida.topic, antes: Math.min(...ramas) } : undefined,
  };
}

/** Lo suyo en un hilo, que siempre llega entero. */
export function deUnHilo(hilo: Thread): Leida {
  const de = { thread_id: hilo.id, kind: hilo.kind, topic: hilo.topic && { slug: hilo.topic.slug }, titulo: hilo.title, tituloLang: hilo.lang };
  return { mios: hilo.posts.filter(mio).map((p) => suyo(p, de, hilo.candidates)) };
}

/**
 * Lee la siguiente tanda de conversaciones y devuelve la búsqueda como queda. Una
 * conversación que no contesta se vuelve a intentar una vez, al final. Si no
 * contesta ninguna, lanza el error: no se dice "no hay nada" sin haber leído.
 */
export async function leerTanda(
  antes: Busqueda, { yo, idioma, pedir }: { yo: string; idioma: string; pedir<T>(ruta: string): Promise<T> },
): Promise<Busqueda> {
  let { pedidas, hayMas } = antes;
  let porLeer = [...antes.porLeer];
  if (hayMas && porLeer.length < TANDA) {
    const hilos = await pedir<ThreadSummary[]>(`threads?comments=true&limit=${HILOS_POR_PAGINA}&offset=${pedidas}&lang=${idioma}`);
    porLeer = [...porLeer, ...enOrden(hilos, yo)];
    pedidas += hilos.length;
    hayMas = hilos.length === HILOS_POR_PAGINA;
  }
  const tanda = porLeer.splice(0, TANDA);
  const leidas = await Promise.allSettled(tanda.map(async (x): Promise<Leida> => (x.topic
    ? deUnTema(await pedir(`topics/${encodeURIComponent(x.topic)}/comments?limit=${COMENTARIOS_POR_PAGINA}&lang=${idioma}${x.antes ? `&before=${x.antes}` : ""}`), x)
    : deUnHilo(await pedir(`threads/${x.id}?lang=${idioma}`)))));
  const fallo = leidas.find((l) => l.status === "rejected");
  if (fallo && leidas.every((l) => l.status === "rejected")) throw fallo.reason;

  const mios = new Map(antes.mios.map((m) => [m.id, m]));
  leidas.forEach((l, i) => {
    if (l.status === "rejected") {
      if (!tanda[i].otraVez) porLeer.push({ ...tanda[i], otraVez: true });
      return;
    }
    for (const m of l.value.mios) mios.set(m.id, m);
    if (l.value.sigue) porLeer.push(l.value.sigue);
  });
  return { mios: [...mios.values()].sort((a, b) => b.id - a.id), porLeer, pedidas, hayMas };
}

/** Lee desde el principio hasta hallar algo suyo, sin pasar de `TANDAS_SOLAS`. */
export async function buscarMios(con: Parameters<typeof leerTanda>[1]): Promise<Busqueda> {
  let b = BUSQUEDA_NUEVA;
  for (let i = 0; i < TANDAS_SOLAS && !b.mios.length && quedan(b); i++) b = await leerTanda(b, con);
  return b;
}
