import DemoNotice from "@/components/DemoNotice";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import SearchBox from "@/components/SearchBox";
import { fetchSearch } from "@/lib/api";
import { parseQuery, pretty } from "@/lib/explorer";
import { alternativas, textos } from "@/lib/i18n";
import { placeShown } from "@/lib/places";
import { primeroTuRegion, regionDeIdioma } from "@/lib/regiones";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ q?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  return { title: textos(lang).buscar.titulo, alternates: { languages: alternativas("/search") } };
}

const href = (community: string, ranking: string) =>
  `/r/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}`;

export default async function SearchPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.buscar;
  // La clase de un nodo se dice en el idioma de la página; la base la guarda en español.
  const clases: Record<string, string> = todos.red.tipos;
  const nombreDeClase = (kind: string, guardado?: string) => clases[kind] ?? guardado ?? pretty(kind);
  const punto = todos.comun.punto;
  const q = parseQuery((await searchParams).q);
  if (!q) {
    return (
      <>
        <h1>{t.titulo}</h1>
        <p>{t.entrada}</p>
        <SearchBox big />
      </>
    );
  }
  const { data, demo } = await fetchSearch(q, lang);
  const total = data.rankings.length + data.candidates.length + data.nodes.length;
  // Todo sigue en la lista: los rankings de tu región van primero, luego los
  // que son para todos y al final los de las demás regiones (docs/REGIONES.md).
  const rankings = primeroTuRegion(data.rankings, regionDeIdioma(lang), (r) => r.region);
  return (
    <>
      <h1>{t.titulo}</h1>
      <SearchBox defaultValue={q} big />
      <DemoNotice show={demo} />
      <p role="status" className="summary">
        {total ? t.resultados(total, q) : t.nada(q)}
      </p>
      {!total && (
        <p>
          <Rico
            frase={t.prueba}
            con={{
              rankings: (texto) => <Enlace href="/#rankings">{texto}</Enlace>,
              red: (texto) => <Enlace href="/network">{texto}</Enlace>,
            }}
          />
        </p>
      )}

      {data.rankings.length > 0 && (
        <section aria-labelledby="res-rankings" className="results">
          <h2 id="res-rankings">{t.rankings}</h2>
          <ul>
            {rankings.map((r) => (
              <li key={`${r.community}/${r.ranking}`}>
                <Enlace href={href(r.community, r.ranking)}>{r.title}</Enlace>
                <small>
                  {punto}{r.community_name ?? pretty(r.community)}{r.dimension_name ? `${punto}${t.dimension(r.dimension_name)}` : ""}
                  {r.region && r.region_name && (
                    `${punto}${t.region(r.region_name)}`
                  )}
                  {r.is_group && `${punto}${t.todasLasRegiones}`}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.candidates.length > 0 && (
        <section aria-labelledby="res-candidatos" className="results">
          <h2 id="res-candidatos">{t.candidatos}</h2>
          <ul>
            {data.candidates.map((c) => (
              <li key={c.slug}>
                <strong>{c.name}</strong>
                {c.rankings.length ? (
                  <ul className="places">
                    {c.rankings.map((p) => (
                      <li key={`${p.community}/${p.ranking}`}>
                        <Rico
                          frase={placeShown(p) ? t.conLugar(placeShown(p)!) : t.sinLugar}
                          con={{ ranking: <Enlace href={href(p.community, p.ranking)}>{p.title}</Enlace> }}
                        />
                        {p.votes !== null && <small>{punto}{t.votosHoy(p.votes)}</small>}
                      </li>
                    ))}
                  </ul>
                ) : <small>{punto}{t.sinRanking}</small>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.nodes.length > 0 && (
        <section aria-labelledby="res-red" className="results">
          <h2 id="res-red">{t.enLaRed}</h2>
          <ul>
            {data.nodes.map((n) => (
              <li key={n.slug}>
                <strong>{n.name}</strong> <small>{punto.trimStart()}{nombreDeClase(n.kind, n.kind_name)}{punto}{todos.comun.rankings(n.rankings)}</small>
              </li>
            ))}
          </ul>
          <p><Enlace href="/network">{t.verEnLaRed}</Enlace></p>
        </section>
      )}
    </>
  );
}
