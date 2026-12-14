import Link from "next/link";
import DemoNotice from "@/components/DemoNotice";
import SearchBox from "@/components/SearchBox";
import { fetchSearch } from "@/lib/api";
import { parseQuery, plural, pretty } from "@/lib/explorer";

export const metadata = { title: "Buscar" };

type SearchParams = Promise<{ q?: string | string[] }>;

const href = (community: string, ranking: string) =>
  `/r/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}`;

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const q = parseQuery((await searchParams).q);
  if (!q) {
    return (
      <>
        <h1>Buscar</h1>
        <p>Encuentra un ranking, un candidato, una comunidad o una dimensión. No importan los acentos.</p>
        <SearchBox big />
      </>
    );
  }
  const { data, demo } = await fetchSearch(q);
  const total = data.rankings.length + data.candidates.length + data.nodes.length;
  return (
    <>
      <h1>Buscar</h1>
      <SearchBox defaultValue={q} big />
      <DemoNotice show={demo} />
      <p role="status" className="summary">
        {total ? `${plural(total, "resultado", "resultados")} para «${q}».` : `Nada coincide con «${q}».`}
      </p>
      {!total && (
        <p>Prueba con otra palabra, o explora <Link href="/#rankings">todos los rankings</Link> y{" "}
          <Link href="/red">la red</Link>.</p>
      )}

      {data.rankings.length > 0 && (
        <section aria-labelledby="res-rankings" className="results">
          <h2 id="res-rankings">Rankings</h2>
          <ul>
            {data.rankings.map((r) => (
              <li key={`${r.community}/${r.ranking}`}>
                <Link href={href(r.community, r.ranking)}>{r.title}</Link>
                <small> · {r.community_name ?? pretty(r.community)}{r.dimension_name ? ` · dimensión ${r.dimension_name}` : ""}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.candidates.length > 0 && (
        <section aria-labelledby="res-candidatos" className="results">
          <h2 id="res-candidatos">Candidatos</h2>
          <ul>
            {data.candidates.map((c) => (
              <li key={c.slug}>
                <strong>{c.name}</strong>
                {c.rankings.length ? (
                  <ul className="places">
                    {c.rankings.map((p) => (
                      <li key={`${p.community}/${p.ranking}`}>
                        {p.position ? `${p.position}º en ` : "En "}
                        <Link href={href(p.community, p.ranking)}>{p.title}</Link>
                        {p.votes !== null && <small> · {plural(p.votes, "voto", "votos")} hoy</small>}
                      </li>
                    ))}
                  </ul>
                ) : <small> · todavía no compite en ningún ranking</small>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.nodes.length > 0 && (
        <section aria-labelledby="res-red" className="results">
          <h2 id="res-red">En la red</h2>
          <ul>
            {data.nodes.map((n) => (
              <li key={n.slug}>
                <strong>{n.name}</strong> <small>· {n.kind_name ?? pretty(n.kind)} · {plural(n.rankings, "ranking", "rankings")}</small>
              </li>
            ))}
          </ul>
          <p><Link href="/red">Verla en la red</Link></p>
        </section>
      )}
    </>
  );
}
