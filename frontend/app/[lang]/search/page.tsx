import DemoNotice from "@/components/DemoNotice";
import { Enlace } from "@/components/Idioma";
import Rico from "@/components/Rico";
import SearchBox from "@/components/SearchBox";
import { fetchSearch } from "@/lib/api";
import { buscador } from "@/lib/buscador";
import { buscar } from "@/lib/busqueda";
import { parseQuery, pretty } from "@/lib/explorer";
import { alternativas, textos } from "@/lib/i18n";
import { placeInTable } from "@/lib/places";
import { enLaRed } from "@/lib/nombres";
import { juntar, parseSeccion, type Seccion } from "@/lib/resultados";
import { primeroTuRegion, regionDeIdioma } from "@/lib/regiones";
import { rutaDelTema } from "@/lib/rutas";

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<{ q?: string | string[]; in?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).buscar;
  return { title: t.titulo, description: t.entrada, alternates: { languages: alternativas("/search") } };
}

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
  const total = todo.topics.length + todo.candidates.length + todo.nodes.length;
  // Lo que se ve: un poco de cada cosa, o una sola cosa entera.
  const tope = seccion ? 200 : 12;
  const ver = <T,>(cual: Seccion, lista: T[]) => (!seccion || seccion === cual ? lista.slice(0, tope) : []);
  const resto = (cual: Seccion, lista: unknown[]) => !seccion && lista.length > tope && (
    <p><Enlace href={`/search?q=${encodeURIComponent(q)}&in=${cual}`} className="chip">{t.verTodos(lista.length)}</Enlace></p>
  );
  // Todo sigue en la lista: los temas de tu región van primero, luego los
  // que son para todos y al final los de las demás regiones (docs/REGIONES.md).
  const deTodos = primeroTuRegion(todo.topics, regionDeIdioma(lang), (r) => r.region);
  const topics = ver("topics", deTodos);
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
              topics: (texto) => <Enlace href="/#topics">{texto}</Enlace>,
              red: (texto) => <Enlace href="/galaxy">{texto}</Enlace>,
            }}
          />
        </p>
      )}

      {topics.length > 0 && (
        <section aria-labelledby="res-rankings" className="results">
          <h2 id="res-rankings">{t.topics}</h2>
          <ul>
            {topics.map((r) => (
              <li key={`${r.galaxy}/${r.topic}`}>
                <Enlace href={rutaDelTema(r.topic)}>{r.title}</Enlace>
                <small>
                  {punto}{r.galaxy_name ?? pretty(r.galaxy)}{r.dimension_name ? `${punto}${t.dimension(r.dimension_name)}` : ""}
                  {r.region && r.region_name && (
                    `${punto}${t.region(r.region_name)}`
                  )}
                  {r.is_group && `${punto}${t.todasLasRegiones}`}
                </small>
              </li>
            ))}
          </ul>
          {resto("topics", deTodos)}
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
                {c.topics.length ? (
                  <ul className="places">
                    {c.topics.map((p) => {
                      const lugar = placeInTable(p); // sin votos no hay lugares (docs/PORTADA.md)
                      return (
                        <li key={`${p.galaxy}/${p.topic}`}>
                          <Rico
                            frase={lugar ? t.conLugar(lugar) : t.sinLugar}
                            con={{ topic: <Enlace href={rutaDelTema(p.topic)}>{p.title}</Enlace> }}
                          />
                          {p.votes !== null && <small>{punto}{p.votes > 0 ? t.votosHoy(p.votes) : todos.comun.sinVotos}</small>}
                        </li>
                      );
                    })}
                  </ul>
                ) : <small>{punto}{t.sinTema}</small>}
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
                {n.id ? <Enlace href={enLaRed(n.id)}>{n.name}</Enlace> : <strong>{n.name}</strong>} <small>{punto.trimStart()}{nombreDeClase(n.kind, n.kind_name)}{punto}{todos.comun.topics(n.topics)}</small>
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
