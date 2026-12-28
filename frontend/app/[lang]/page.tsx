import type { CSSProperties } from "react";
import Frases, { SinPartir } from "@/components/Frases";
import AlFrente from "@/components/AlFrente";
import Banderines from "@/components/Banderines";
import Bienvenida from "@/components/Bienvenida";
import CelebrationDemo from "@/components/CelebrationDemo";
import CierreDeTemporada from "@/components/CierreDeTemporada";
import DemoNotice from "@/components/DemoNotice";
import GrandRanking from "@/components/GrandRanking";
import { Enlace } from "@/components/Idioma";
import ParadigmNote from "@/components/ParadigmNote";
import PorGustos from "@/components/PorGustos";
import SearchBox from "@/components/SearchBox";
import Teatro from "@/components/Teatro";
import TeatroSinDatos from "@/components/TeatroSinDatos";
import TimelineChart from "@/components/TimelineChart";
import TrendCarousel from "@/components/TrendCarousel";
import { fetchConfig, fetchEveryone, fetchHome, fetchTopics, fetchTimeline, fetchTrends } from "@/lib/api";
import { nombresDeLosVotos, pretty } from "@/lib/explorer";
import { candidatosDe, frentePrimero, TEMAS_AL_FRENTE } from "@/lib/frente";
import { textos } from "@/lib/i18n";
import { colorFor } from "@/lib/palette";
import { deTendencias } from "@/lib/siguiente";
import { disputaParaEscenario } from "@/lib/teatro/escenarioDePortada";
import type { TopicSummary } from "@/lib/types";
import { rutaDelTema } from "@/lib/rutas";

export const revalidate = 15;

/** Los temas por galaxia, cada principal con sus dimensiones al lado. */
function byGalaxy(topics: TopicSummary[]) {
  const groups = new Map<string, { name: string; mains: TopicSummary[]; dims: TopicSummary[] }>();
  for (const r of topics) {
    const g = groups.get(r.galaxy) ?? { name: r.galaxy_name ?? pretty(r.galaxy), mains: [], dims: [] };
    (r.dimension && r.main ? g.dims : g.mains).push(r);
    groups.set(r.galaxy, g);
  }
  return [...groups.entries()];
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = textos(lang);
  const PORTADA = t.portada;
  const [home, trends, topics, config, timeline, todos] = await Promise.all([
    fetchHome(lang), fetchTrends(7, 6, lang), fetchTopics(lang), fetchConfig(), fetchTimeline(lang), fetchEveryone(lang),
  ]);
  const demo = home.demo || trends.demo || topics.demo;
  // El Gran Ranking tiene su lugar arriba; no se repite en la lista de abajo.
  const general = home.data;
  const listed = topics.data.filter((r) => !(r.galaxy === general.galaxy && r.topic === general.topic));
  const paradigm = config.data.paradigm;
  const current = trends.data.topics.find((t) => t.season && t.season_ends_at);
  const disputa = await disputaParaEscenario(topics, todos, lang);
  // Los del frente van arriba; los demás, en la lista de más abajo. Si el lector no contesta, se nombran sin decir nada de sus votos.
  const { frente, resto } = frentePrimero(listed, (r) => r.topic);
  // El pulso llama a los temas y a los candidatos como el resto de la página, no por su nombre corto.
  const delPulso = nombresDeLosVotos(
    timeline.data, [...topics.data, general], [...(todos?.topics.flatMap((r) => r.candidates) ?? []), ...general.rows],
  );
  const alFrente = topics.demo
    ? TEMAS_AL_FRENTE.map((topic) => ({ topic, candidatos: null }))
    : frente.map((r) => ({ topic: r.topic, title: r.title, titleLang: r.lang_of?.title, candidatos: candidatosDe(todos, r.topic) }));
  return (
    <>
      <section className="hero hero-portada" aria-labelledby="titulo">
        <Banderines />
        <h1 id="titulo"><Frases texto={PORTADA.inicio.titulo} /></h1>
        {disputa ? <Teatro disputa={disputa} grande /> : <TeatroSinDatos />}
        {/* Pegada al teatro: es donde se mira primero, y el último día manda. */}
        {current?.season && <CierreDeTemporada endsAt={current.season_ends_at} season={current.season} conFecha className="season-banner" />}
        <p className="lead"><SinPartir texto={PORTADA.inicio.entrada} /></p>
        <SearchBox big />
      </section>

      <AlFrente temas={alFrente} cuantosMas={topics.demo ? 0 : resto.length} t={t} />

      {/* De aquí para abajo, si el lector no contesta, lo que se ve es de muestra. */}
      <DemoNotice show={demo} />

      {/* Por qué votar, cómo se entra y qué es esto, antes de la mesa de votación (docs/BIENVENIDA.md). */}
      <Bienvenida t={t} destino={general.topic ? "#votar-titulo" : "#topics"} />

      {general.topic && (
        <GrandRanking
          home={general}
          projectAccount={config.data.project_account}
          costUnit={config.data.cost_unit_drops}
          priceScale={config.data.paradigm?.candidate_price_scale}
          cooldownSeconds={config.data.move_cooldown_seconds ?? 7 * 86400}
          maxPaid={config.data.paradigm?.max_paid_votes ?? 10}
          siguientes={trends.demo && !home.demo ? [] : deTendencias(trends.data.topics)}
        />
      )}

      <section id="tendencias" aria-labelledby="tendencias-titulo">
        <h2 id="tendencias-titulo">{PORTADA.tendencias.titulo}</h2>
        <p className="summary">{PORTADA.tendencias.resumen}</p>
        <TrendCarousel trends={trends.data.topics} />
      </section>

      <section id={alFrente.length ? "more-topics" : "topics"} aria-labelledby="temas-titulo">
        <h2 id="temas-titulo">{alFrente.length ? PORTADA.topics.mas : PORTADA.topics.titulo}</h2>
        <PorGustos partes={byGalaxy(resto).map(([slug, group]) => ({ tema: slug, nodo: (
          <section className="galaxy" aria-labelledby={`galaxia-${slug}`}
                   style={{ "--accent": colorFor(slug) } as CSSProperties}>
            <h3 id={`galaxia-${slug}`}>{group.name}</h3>
            <ul className="tiles">
              {group.mains.map((r) => (
                <li key={r.topic} className="tile">
                  <Enlace href={rutaDelTema(r.topic)} className="tile-link">
                    <span className="tile-title">{r.title ?? pretty(r.topic)}</span>
                    <span className="tile-meta">{PORTADA.topics.votos(r.votes, r.alltime_votes)}</span>
                  </Enlace>
                  {group.dims.some((d) => d.main === r.topic) && (
                    <ul className="chips" aria-label={PORTADA.topics.dimensiones(r.title ?? pretty(r.topic))}>
                      {group.dims.filter((d) => d.main === r.topic).map((d) => (
                        <li key={d.topic}>
                          <Enlace href={rutaDelTema(d.topic)} className="chip">
                            {d.dimension_name ?? pretty(d.topic)}
                          </Enlace>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              {group.dims.filter((d) => !group.mains.some((g) => g.topic === d.main)).map((d) => (
                <li key={d.topic} className="tile">
                  <Enlace href={rutaDelTema(d.topic)} className="tile-link">
                    <span className="tile-title">{d.title ?? pretty(d.topic)}</span>
                    <span className="tile-meta">{PORTADA.topics.votos(d.votes)}</span>
                  </Enlace>
                </li>
              ))}
            </ul>
          </section>
        ) }))} />
        <p><Enlace href="/galaxy" className="button-link">{PORTADA.topics.red}</Enlace> <Enlace href="/grand-ribbon" className="button-link">{t.todos.enlace}</Enlace></p>
      </section>

      <section className="card" aria-labelledby="pulso-titulo">
        <h2 id="pulso-titulo">{PORTADA.pulso.titulo}</h2>
        <p className="summary">{PORTADA.pulso.resumen}</p>
        <TimelineChart votes={timeline.data} {...delPulso} />
      </section>

      <section className="card" aria-labelledby="fiesta-titulo">
        <h2 id="fiesta-titulo">{PORTADA.fiesta.titulo}</h2>
        <p>{PORTADA.fiesta.texto}</p>
        <CelebrationDemo />
        <ParadigmNote paradigm={paradigm} />
      </section>
    </>
  );
}
