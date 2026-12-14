import Link from "next/link";
import DemoNotice from "@/components/DemoNotice";
import NetworkGraph from "@/components/NetworkGraph";
import { fetchNetwork } from "@/lib/api";
import { plural } from "@/lib/explorer";

export const metadata = { title: "La red" };
export const revalidate = 60;

const EDGE_WORDS: Record<string, string> = {
  "pertenece-a": "pertenece a",
  "subcategoria-de": "es subcategoría de",
  "subdimension-de": "es subdimensión de",
  "relacionado-con": "está relacionado con",
  "compite-en": "compite en",
  "se-ancla-en": "se ancla en",
  mide: "mide",
  "dimension-de": "es dimensión de",
};

export default async function NetworkPage() {
  const { data, demo } = await fetchNetwork();
  const names = new Map<string, string>([
    ...data.nodes.map((n) => [n.id, n.name] as [string, string]),
    ...data.rankings.map((r) => [r.id, r.title] as [string, string]),
  ]);
  const communities = data.nodes.filter((n) => n.kind === "comunidad");
  return (
    <>
      <h1>La red</h1>
      <p className="lead">
        voteRanking no es un árbol fijo: es una red de comunidades, categorías, dimensiones y candidatos.
        Un candidato puede estar en varias ramas a la vez. Este dibujo es una forma de verla.
      </p>
      <DemoNotice show={demo} />
      <section className="card" aria-labelledby="grafo-titulo">
        <h2 id="grafo-titulo">El mapa</h2>
        <p className="summary">
          {plural(data.nodes.length, "nodo", "nodos")}, {plural(data.rankings.length, "ranking", "rankings")} y{" "}
          {plural(data.edges.length, "relación", "relaciones")}. Los rombos son rankings: tócalos para abrirlos.
          Arrastra para mover y pellizca o usa la rueda para acercar.
        </p>
        <NetworkGraph network={data} />
      </section>

      <section className="card" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">La red en lista</h2>
        <p className="summary">Lo mismo que el mapa, para leer con calma o con lector de pantalla.</p>
        <h3>Rankings por comunidad</h3>
        <ul>
          {communities.map((c) => (
            <li key={c.id}>
              <strong>{c.name}</strong>
              <ul>
                {data.rankings.filter((r) => r.community === c.slug).map((r) => (
                  <li key={r.id}>
                    <Link href={`/r/${encodeURIComponent(r.community)}/${encodeURIComponent(r.slug)}`}>{r.title}</Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <details className="data-table">
          <summary>Todas las relaciones ({data.edges.length})</summary>
          <ul className="edges">
            {data.edges.map((e, i) => (
              <li key={i}>
                {names.get(e.source) ?? e.source} <em>{EDGE_WORDS[e.type] ?? e.type}</em> {names.get(e.target) ?? e.target}
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}
