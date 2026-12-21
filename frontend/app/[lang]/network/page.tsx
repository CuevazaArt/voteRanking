import BotonCompartir from "@/components/Compartir";
import DemoNotice from "@/components/DemoNotice";
import { Enlace } from "@/components/Idioma";
import NetworkGraph from "@/components/NetworkGraph";
import Rico from "@/components/Rico";
import { fetchNetwork } from "@/lib/api";
import { alternativas, textos } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  return { title: textos(lang).red.titulo, alternates: { languages: alternativas("/network") } };
}

export const revalidate = 60;

export default async function NetworkPage({ params }: { params: Params }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.red;
  const { data, demo } = await fetchNetwork(lang);
  const names = new Map<string, string>([
    ...data.nodes.map((n) => [n.id, n.name] as [string, string]),
    ...data.rankings.map((r) => [r.id, r.title] as [string, string]),
  ]);
  const communities = data.nodes.filter((n) => n.kind === "comunidad");
  // Cada relación es una frase del idioma ("{a} {r:pertenece a} {b}"); una
  // relación que el diccionario no conoce se muestra con su nombre tal cual.
  const frases: Record<string, string> = t.relaciones;
  return (
    <>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
      {/* El mapa no tiene tarjeta propia: viaja con la de la portada. */}
      <BotonCompartir destino="/network" imagen="/image" texto={todos.compartir.textoMapa} sobre={t.titulo} />
      <DemoNotice show={demo} />
      <section className="card" aria-labelledby="grafo-titulo">
        <h2 id="grafo-titulo">{t.mapa.titulo}</h2>
        <p className="summary">{t.mapa.resumen(data.nodes.length, data.rankings.length, data.edges.length)}</p>
        <NetworkGraph network={data} />
      </section>

      <section className="card" aria-labelledby="lista-titulo">
        <h2 id="lista-titulo">{t.lista.titulo}</h2>
        <p className="summary">{t.lista.resumen}</p>
        <h3>{t.lista.porComunidad}</h3>
        <ul>
          {communities.map((c) => (
            <li key={c.id}>
              <strong>{c.name}</strong>
              <ul>
                {data.rankings.filter((r) => r.community === c.slug).map((r) => (
                  <li key={r.id}>
                    <Enlace href={`/r/${encodeURIComponent(r.community)}/${encodeURIComponent(r.slug)}`}>{r.title}</Enlace>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <details className="data-table">
          <summary>{t.lista.todas(data.edges.length)}</summary>
          <ul className="edges">
            {data.edges.map((e, i) => (
              <li key={i}>
                <Rico
                  frase={frases[e.type] ?? "{a} {r} {b}"}
                  con={{
                    a: names.get(e.source) ?? e.source,
                    b: names.get(e.target) ?? e.target,
                    r: (texto) => <em>{texto || e.type}</em>,
                  }}
                />
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}
