// La lista ligera de nombres con la que trabaja el buscador (docs/BUSQUEDA.md):
// cada ranking y cada nodo de la red con su nombre en los seis idiomas.
//
// Sale de la red que ya entrega el lector (/network), pedida una vez por
// idioma. Es lógica pura: la red la trae lib/buscador.ts (servidor) y al
// navegador le llega por /api/names, comprimida como aquí se dice.
import type { Entrada } from "./busqueda.ts";
import type { Network } from "./types";

/** Junta la misma red en cada idioma (en el orden de CODIGOS; la primera es la base). */
export function entradasDeRedes(redes: Network[]): Entrada[] {
  const [base, ...otras] = redes;
  const nombres = otras.map((r) => new Map<string, string>([
    ...r.nodes.map((n) => [n.id, n.name] as const),
    ...r.rankings.map((k) => [k.id, k.title] as const),
  ]));
  const enTodos = (id: string, original: string) => [
    original,
    ...nombres.map((m) => { const n = m.get(id); return n && n !== original ? n : ""; }),
  ];
  const idDeSlug = new Map(base.nodes.map((n) => [n.slug, n.id]));
  const contexto = new Map<string, Set<string>>();
  const rankings = new Map<string, Set<string>>();
  const sumar = (mapa: Map<string, Set<string>>, a: string, b: string | undefined) => {
    if (!b) return;
    const s = mapa.get(a) ?? new Set();
    s.add(b);
    mapa.set(a, s);
  };
  for (const k of base.rankings) {
    const comunidad = idDeSlug.get(k.community);
    sumar(contexto, k.id, comunidad);
    if (comunidad) sumar(rankings, comunidad, k.id);
  }
  for (const e of base.edges) {
    if (e.type === "compite-en") sumar(rankings, e.source, e.target);
    else if (e.type === "mide" || e.type === "de-region" || e.type === "se-ancla-en") {
      sumar(contexto, e.source, e.target);
      sumar(rankings, e.target, e.source);
    }
  }
  return [
    ...base.rankings.map((k): Entrada => ({
      id: k.id, kind: "ranking", slug: k.slug, comunidad: k.community,
      nombres: enTodos(k.id, k.title), contexto: [...(contexto.get(k.id) ?? [])],
    })),
    ...base.nodes.map((n): Entrada => ({
      id: n.id, kind: n.kind, slug: n.slug,
      nombres: enTodos(n.id, n.name), rankings: [...(rankings.get(n.id) ?? [])],
    })),
  ];
}

/** Una entrada en el camino al navegador: [id, clase, slug, nombres, comunidad, enlaces]. */
export type Apretada = [string, string, string, string[], string, string[]];
export type ListaDeNombres = { v: 1; items: Apretada[] };

export const apretar = (entradas: Entrada[]): ListaDeNombres => ({
  v: 1,
  items: entradas.map((e) => [e.id, e.kind, e.slug, e.nombres, e.comunidad ?? "", e.contexto ?? e.rankings ?? []]),
});

export function abrir(lista: ListaDeNombres): Entrada[] {
  if (lista?.v !== 1 || !Array.isArray(lista.items)) return [];
  return lista.items.map(([id, kind, slug, nombres, comunidad, enlaces]) => (kind === "ranking"
    ? { id, kind, slug, nombres, comunidad, contexto: enlaces }
    : { id, kind, slug, nombres, rankings: enlaces }));
}

/**
 * A dónde lleva elegir algo en las sugerencias: un ranking, a su página; un
 * candidato que compite en uno solo, a ese ranking; lo demás, a su lugar en la
 * red, desde donde se ve todo lo que lo rodea.
 */
export function destinoDe(e: Entrada, porId: Map<string, Entrada>): string {
  const pagina = (r: Entrada) => `/r/${encodeURIComponent(r.comunidad ?? "")}/${encodeURIComponent(r.slug)}`;
  if (e.kind === "ranking") return pagina(e);
  const unico = e.kind === "candidato" && e.rankings?.length === 1 ? porId.get(e.rankings[0]) : undefined;
  return unico ? pagina(unico) : enLaRed(e.id);
}

/** La dirección de algo dentro del mapa de la red. */
export const enLaRed = (id: string) => `/galaxy?at=${id}`;
