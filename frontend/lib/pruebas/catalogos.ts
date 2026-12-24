// Los catálogos fundadores del lector, para las pruebas del sitio. En ellos un
// tema dice su categoría, y la categoría dice su galaxia (docs/CATALOGOS.md).
import { readFileSync } from "node:fs";

export type Nodo = {
  kind: string; slug: string; name: string;
  attrs?: { postulado?: { avisos?: string[]; imagen?: { fuente?: string } } };
};
export type Tema = { slug: string; title: string; category?: string; candidates?: (string | { node: string })[] };
type Catalogo = { nodes: Nodo[]; edges: { type: string; from: string; to: string }[]; topics: Tema[] };

export const CATALOGOS = ["gran-ranking", "opinion-general", "cripto-y-codigo"].map((nombre) => JSON.parse(readFileSync(
  new URL(`../../../indexer/voteranking_indexer/fundacion/${nombre}.json`, import.meta.url), "utf8")) as Catalogo);

/** Todo lo que hay en la red, por su nombre corto. */
export const NODOS = new Map(CATALOGOS.flatMap((c) => c.nodes).map((n) => [n.slug, n]));

const GALAXIA_DE = new Map(CATALOGOS.flatMap((c) => c.edges)
  .filter((e) => e.type === "belongs-to" && NODOS.get(e.to)?.kind === "galaxy").map((e) => [e.from, e.to]));

/** Los temas, con su galaxia. El Gran Ranking no cuelga de una categoría: es del sitio. */
export const TEMAS = CATALOGOS.flatMap((c) => c.topics).map((t) => ({
  ...t, galaxy: t.category ? GALAXIA_DE.get(t.category)! : "voteranking",
  candidates: (t.candidates ?? []).map((x) => (typeof x === "string" ? x : x.node)),
}));
