import DemoNotice from "@/components/DemoNotice";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import SearchBox from "@/components/SearchBox";
import { fetchSearch } from "@/lib/api";
import { buscador } from "@/lib/buscador";
import { buscar } from "@/lib/busqueda";
import { parseQuery, pretty } from "@/lib/explorer";
import { alternativas, textos } from "@/lib/i18n";
import { placeShown } from "@/lib/places";
import { enLaRed } from "@/lib/nombres";
import { juntar, parseSeccion, type Seccion } from "@/lib/resultados";
import { primeroTuRegion, regionDeIdioma } from "@/lib/regiones";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ q?: string | string[]; in?: string | string[] }>;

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
  const pedido = await searchParams;
  const q = parseQuery(pedido.q);
  const seccion = parseSeccion(pedido.in);
  if (!q) {
    return (
      <>
        <h1>{t.titulo}</h1>
        <p>{t.entrada}</p>
        <SearchBox big />
      </>
    );
  }
  // Primero busca la web, en los seis idiomas y con errores de dedo
  // (lib/busqueda.ts); el lector pone el lugar y los votos de cada quien.
  const { indice } = await buscador();
  const encontrado = buscar(indice, q, lang, 300);
  const { data, demo } = await fetchSearch(q, lang, encontrado.hallazgos.slice(0, 60).map((h) => h.entrada.id));
  const todo = juntar(indice, encontrado, data, lang);
  const total = todo.rankings.length + todo.candidates.length + todo.nodes.length;
  // Lo que se ve: un poco de cada cosa, o una sola cosa entera.
  const tope = seccion ? 200 : 12;
  const ver = <T,>(cual: Seccion, lista: T[]) => (!seccion || seccion === cual ? lista.slice(0, tope) : []);
  const resto = (cual: Seccion, lista: unknown[]) => !seccion && lista.length > tope && (
    <p><Enlace href={`/search?q=${encodeURIComponent(q)}&in=${cual}`} className="chip">{t.verTodos(lista.length)}</Enlace></p>
  );
  // Todo sigue en la lista: los rankings de tu región van primero, luego los
  // que son para todos y al final los de las demás regiones (docs/REGIONES.md).
  const deTodos = primeroTuRegion(todo.rankings, regionDeIdioma(lang), (r) => r.region);
  const rankings = ver("rankings", deTodos);
  const candidatos = ver("candidates", todo.candidates);
  const nodos = ver("galaxy", todo.nodes);
  return (
    <>
      <h1>{t.titulo}</h1>
      <SearchBox defaultValue={q} big />
      <DemoNotice show={demo} />
      <p role="status" className="summary">
        {!total ? t.nada(q) : todo.aproximado ? t.parecidos(q) : t.resultados(total, q)}
      </p>
      {seccion && <p><Enlace href={`/search?q=${encodeURIComponent(q)}`}>← {t.volverATodo}</Enlace></p>}
      {!total && (
        <p>
          <Rico
            frase={t.prueba}
            con={{
              rankings: (texto) => <Enlace href="/#rankings">{texto}</Enlace>,
              red: (texto) => <Enlace href="/galaxy">{texto}</Enlace>,
            }}
          />
        </p>
      )}

      {rankings.length > 0 && (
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
          {resto("rankings", deTodos)}
        </section>
      )}

      {candidatos.length > 0 && (
        <section aria-labelledby="res-candidatos" className="results">
          <h2 id="res-candidatos">{t.candidatos}</h2>
          <ul>
            {candidatos.map((c) => (
              <li key={c.slug}>
                <strong>{c.name}</strong>
                {c.id && <>{punto}<Enlace href={enLaRed(c.id)}>{t.verEnElMapa}<span className="sr-only">: {c.name}</span></Enlace></>}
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
          {resto("candidates", todo.candidates)}
        </section>
      )}

      {nodos.length > 0 && (
        <section aria-labelledby="res-red" className="results">
          <h2 id="res-red">{t.enLaRed}</h2>
          <ul>
            {nodos.map((n) => (
              <li key={n.slug}>
                {n.id ? <Enlace href={enLaRed(n.id)}>{n.name}</Enlace> : <strong>{n.name}</strong>} <small>{punto.trimStart()}{nombreDeClase(n.kind, n.kind_name)}{punto}{todos.comun.rankings(n.rankings)}</small>
              </li>
            ))}
          </ul>
          {resto("galaxy", todo.nodes)}
          <p><Enlace href="/galaxy">{t.verEnLaRed}</Enlace></p>
        </section>
      )}
    </>
  );
}
