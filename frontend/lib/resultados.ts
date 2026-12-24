// La página de resultados: une lo que encontró la web en los seis idiomas
// (lib/busqueda.ts) con las fichas del lector, que saben en qué lugar va cada
// quien. Manda el orden de la web; lo que solo vio el lector (por ejemplo, por
// la descripción de un ranking) va al final. Lógica pura.
import { nombreEn, type Indice, type Resultado } from "./busqueda.ts";
import type { SearchRanking, SearchResult } from "./types";

/** Las partes de la página, como van en la dirección (?in=candidates). */
export const SECCIONES = ["rankings", "candidates", "galaxy"] as const;
export type Seccion = (typeof SECCIONES)[number];
export function parseSeccion(valor: string | string[] | undefined): Seccion | null {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return SECCIONES.find((s) => s === v) ?? null;
}

type ConId<T> = T & { id?: string };
export type Juntos = {
  rankings: ConId<SearchRanking>[];
  candidates: ConId<SearchResult["candidates"][number]>[];
  nodes: ConId<SearchResult["nodes"][number]>[];
  aproximado: boolean;
};

export function juntar(indice: Indice, web: Resultado, lector: SearchResult, idioma: string): Juntos {
  const deRanking = new Map(lector.rankings.map((r) => [`${r.community}/${r.ranking}`, r]));
  const deNodo = new Map([...lector.candidates, ...lector.nodes].map((n) => [n.slug, n]));
  const salida: Juntos = { rankings: [], candidates: [], nodes: [], aproximado: web.aproximado };
  const nombre = (id: string) => { const e = indice.porId.get(id); return e && nombreEn(e, idioma); };

  for (const { entrada: e } of web.hallazgos) {
    if (e.kind === "ranking") {
      const clave = `${e.comunidad}/${e.slug}`;
      const suyo = deRanking.get(clave);
      deRanking.delete(clave);
      const de = (kind: string) => e.contexto?.map((id) => indice.porId.get(id)).find((c) => c?.kind === kind);
      const [comunidad, dimension, region] = [de("comunidad"), de("dimension"), de("region")];
      salida.rankings.push({
        id: e.id,
        ...(suyo ?? {
          community: e.comunidad ?? "", ranking: e.slug, title: nombreEn(e, idioma),
          community_name: comunidad && nombreEn(comunidad, idioma),
          dimension: dimension?.slug ?? null, dimension_name: dimension ? nombreEn(dimension, idioma) : null,
          region: region?.slug ?? null, region_name: region ? nombreEn(region, idioma) : null,
        }),
      });
      continue;
    }
    const suyo = deNodo.get(e.slug);
    deNodo.delete(e.slug);
    if (e.kind === "candidato" || (suyo && Array.isArray(suyo.rankings))) {
      // Sin la ficha del lector se dice dónde compite, aunque no en qué lugar va.
      const lugares = (e.rankings ?? []).flatMap((id) => {
        const r = indice.porId.get(id);
        return r?.comunidad ? [{ community: r.comunidad, ranking: r.slug, title: nombre(id)!, position: null, votes: null }] : [];
      });
      salida.candidates.push({
        id: e.id, kind: e.kind, slug: e.slug, name: nombreEn(e, idioma),
        rankings: suyo && Array.isArray(suyo.rankings) ? suyo.rankings : lugares,
      });
    } else {
      salida.nodes.push({ id: e.id, kind: e.kind, slug: e.slug, name: nombreEn(e, idioma), rankings: e.rankings?.length ?? 0 });
    }
  }
  // Lo que solo encontró el lector. Si la web tuvo que aproximar y el lector sí
  // halló algo tal cual, eso es lo que se buscaba: va primero.
  const soloLector = {
    rankings: [...deRanking.values()],
    candidates: lector.candidates.filter((c) => deNodo.has(c.slug)),
    nodes: lector.nodes.filter((n) => deNodo.has(n.slug)),
  };
  if (web.aproximado && (soloLector.rankings.length || soloLector.candidates.length || soloLector.nodes.length)) {
    return { ...soloLector, aproximado: false };
  }
  salida.rankings.push(...soloLector.rankings);
  salida.candidates.push(...soloLector.candidates);
  salida.nodes.push(...soloLector.nodes);
  return salida;
}
