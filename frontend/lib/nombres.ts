// La lista ligera de nombres con la que trabaja el buscador (docs/BUSQUEDA.md):
// cada ranking y cada nodo de la red con su nombre en los seis idiomas.
//
// Sale de la red que ya entrega el lector (/network), pedida una vez por
// idioma. Es lógica pura: la red la trae lib/buscador.ts (servidor) y al
// navegador le llega por /api/names, comprimida como aquí se dice.
import type { Entrada } from "./busqueda.ts";
import { CODIGOS, type Idioma } from "./i18n/idiomas.ts";
import type { Network } from "./types";

/** Lo que pone a un nodo dentro de otro: un jaguar en Mamíferos, y Mamíferos en Fauna. */
const DENTRO_DE = new Set(["pertenece-a"]);

/**
 * Con las relaciones de la red ([clase, de, a]), una función que dice qué hay
 * dentro de un nodo, también en sus divisiones. No lo incluye a él.
 */
export function loDeDentro(lazos: Iterable<readonly [string, string, string]>): (raiz: string) => string[] {
  const hijos = new Map<string, string[]>();
  for (const [clase, de, a] of lazos) {
    if (!DENTRO_DE.has(clase)) continue;
    const suyos = hijos.get(a);
    if (suyos) suyos.push(de);
    else hijos.set(a, [de]);
  }
  return (raiz) => {
    const vistos = new Set([raiz]);
    // Un Set se recorre también por lo que se le suma en el camino.
    for (const id of vistos) for (const h of hijos.get(id) ?? []) vistos.add(h);
    vistos.delete(raiz);
    return [...vistos];
  };
}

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
  // Las relaciones de un ranking archivado siguen en la red, pero ya no cuentan.
  const vigente = new Set(base.rankings.map((k) => k.id));
  for (const e of base.edges) {
    if ([e.source, e.target].some((id) => id.startsWith("ranking:") && !vigente.has(id))) continue;
    if (e.type === "compite-en") sumar(rankings, e.source, e.target);
    else if (e.type === "mide" || e.type === "de-region" || e.type === "se-ancla-en") {
      sumar(contexto, e.source, e.target);
      sumar(rankings, e.target, e.source);
    }
  }
  // De una categoría o una clase no suele colgar ningún ranking: se suman
  // aquellos donde compite lo que hay dentro (defecto M2, "Flores · 0 rankings").
  // Una comunidad ya tiene los suyos.
  const candidatos = new Set(base.nodes.filter((n) => n.kind === "candidato").map((n) => n.id));
  const dentroDe = loDeDentro(base.edges.map((e) => [e.type, e.source, e.target] as const));
  for (const n of base.nodes) {
    if (n.kind === "comunidad" || n.kind === "candidato") continue;
    for (const id of dentroDe(n.id)) {
      if (candidatos.has(id)) for (const r of rankings.get(id) ?? []) sumar(rankings, n.id, r);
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

/** Las categorías y las galaxias de la lista, con su nombre en un idioma y por orden alfabético. */
export function gruposDe(entradas: Entrada[], idioma: Idioma) {
  const i = CODIGOS.indexOf(idioma);
  const de = (kind: string) => entradas.filter((e) => e.kind === kind)
    .map((e) => ({ slug: e.slug, nombre: e.nombres[i] || e.nombres[0] }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, idioma));
  return { categorias: de("categoria"), galaxias: de("comunidad") };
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
