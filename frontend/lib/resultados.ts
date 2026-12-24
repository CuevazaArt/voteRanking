// La página de resultados: une lo que encontró la web en los seis idiomas
// (lib/busqueda.ts) con las fichas del lector, que saben en qué lugar va cada
// quien. Manda el orden de la web; lo que solo vio el lector (por ejemplo, por
// la descripción de un tema) va al final. Lógica pura.
import { nombreEn, type Indice, type Resultado } from "./busqueda.ts";
import type { SearchTopic, SearchResult } from "./types";

/** Las partes de la página, como van en la dirección (?in=candidates). */
export const SECCIONES = ["topics", "candidates", "galaxy"] as const;
export type Seccion = (typeof SECCIONES)[number];
export function parseSeccion(valor: string | string[] | undefined): Seccion | null {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return SECCIONES.find((s) => s === v) ?? null;
}

type ConId<T> = T & { id?: string };
export type Juntos = {
  topics: ConId<SearchTopic>[];
  candidates: ConId<SearchResult["candidates"][number]>[];
  nodes: ConId<SearchResult["nodes"][number]>[];
  aproximado: boolean;
};

export function juntar(indice: Indice, web: Resultado, lector: SearchResult, idioma: string): Juntos {
  const deTema = new Map(lector.topics.map((r) => [`${r.galaxy}/${r.topic}`, r]));
  const deNodo = new Map([...lector.candidates, ...lector.nodes].map((n) => [n.slug, n]));
  const salida: Juntos = { topics: [], candidates: [], nodes: [], aproximado: web.aproximado };
  const nombre = (id: string) => { const e = indice.porId.get(id); return e && nombreEn(e, idioma); };

  for (const { entrada: e } of web.hallazgos) {
    if (e.kind === "topic") {
      const clave = `${e.galaxia}/${e.slug}`;
      const suyo = deTema.get(clave);
      deTema.delete(clave);
      const de = (kind: string) => e.contexto?.map((id) => indice.porId.get(id)).find((c) => c?.kind === kind);
      const [galaxia, dimension, region] = [de("galaxy"), de("dimension"), de("region")];
      salida.topics.push({
        id: e.id,
        ...(suyo ?? {
          galaxy: e.galaxia ?? "", topic: e.slug, title: nombreEn(e, idioma),
          galaxy_name: galaxia && nombreEn(galaxia, idioma),
          dimension: dimension?.slug ?? null, dimension_name: dimension ? nombreEn(dimension, idioma) : null,
          region: region?.slug ?? null, region_name: region ? nombreEn(region, idioma) : null,
        }),
      });
      continue;
    }
    const suyo = deNodo.get(e.slug);
    deNodo.delete(e.slug);
    if (e.kind === "candidate" || (suyo && Array.isArray(suyo.topics))) {
      // Sin la ficha del lector se dice dónde compite, aunque no en qué lugar va.
      const lugares = (e.topics ?? []).flatMap((id) => {
        const r = indice.porId.get(id);
        return r?.galaxia ? [{ galaxy: r.galaxia, topic: r.slug, title: nombre(id)!, position: null, votes: null }] : [];
      });
      salida.candidates.push({
        id: e.id, kind: e.kind, slug: e.slug, name: nombreEn(e, idioma),
        topics: suyo && Array.isArray(suyo.topics) ? suyo.topics : lugares,
      });
    } else {
      salida.nodes.push({ id: e.id, kind: e.kind, slug: e.slug, name: nombreEn(e, idioma), topics: e.topics?.length ?? 0 });
    }
  }
  // Lo que solo encontró el lector. Si la web tuvo que aproximar y el lector sí
  // halló algo tal cual, eso es lo que se buscaba: va primero.
  const soloLector = {
    topics: [...deTema.values()],
    candidates: lector.candidates.filter((c) => deNodo.has(c.slug)),
    nodes: lector.nodes.filter((n) => deNodo.has(n.slug)),
  };
  if (web.aproximado && (soloLector.topics.length || soloLector.candidates.length || soloLector.nodes.length)) {
    return { ...soloLector, aproximado: false };
  }
  salida.topics.push(...soloLector.topics);
  salida.candidates.push(...soloLector.candidates);
  salida.nodes.push(...soloLector.nodes);
  return salida;
}
