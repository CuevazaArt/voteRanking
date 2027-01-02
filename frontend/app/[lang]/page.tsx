import type { CSSProperties } from "react";
import Frases, { SinPartir } from "@/components/Frases";
import AlFrente from "@/components/AlFrente";
import Banderines from "@/components/Banderines";
import Bienvenida from "@/components/Bienvenida";
import CelebrationDemo from "@/components/CelebrationDemo";
import CierreDeTemporada from "@/components/CierreDeTemporada";
import DemoNotice from "@/components/DemoNotice";
import Despedidas from "@/components/Despedidas";
import { Enlace } from "@/components/Idioma";
import MasWallets from "@/components/MasWallets";
import ParadigmNote from "@/components/ParadigmNote";
import PorGustos from "@/components/PorGustos";
import PortadaAlDia from "@/components/PortadaAlDia";
import Puerta from "@/components/Puerta";
import PuertaDelGranRanking from "@/components/PuertaDelGranRanking";
import Rico from "@/components/Rico";
import SearchBox from "@/components/SearchBox";
import Teatro from "@/components/Teatro";
import TeatroSinDatos from "@/components/TeatroSinDatos";
import TimelineChart from "@/components/TimelineChart";
import TrendCarousel from "@/components/TrendCarousel";
import { fetchConfig, fetchEveryone, fetchHome, fetchTopics, fetchTimeline, fetchTrends } from "@/lib/api";
import { displayName, nombresDeLosVotos, pretty } from "@/lib/explorer";
import { candidatosDe, frentePrimero, TEMAS_AL_FRENTE } from "@/lib/frente";
import { textos, type Textos } from "@/lib/i18n";
import { colorFor } from "@/lib/palette";
import { deTendencias } from "@/lib/siguiente";
import { disputaParaEscenario } from "@/lib/teatro/escenarioDePortada";
import type { Home as HomeData, TopicSummary } from "@/lib/types";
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

/** Las categorías del Gran Ranking con su tema y quién va primero: lo que hay antes de que llegue la mesa, y lo que leen los buscadores. */
function CategoriasDelGranRanking({ home, t }: { home: HomeData; t: Textos["portada"]["granRanking"] }) {
  return (
    <ul className="categorias">
      {home.rows.map((r) => (
        <li key={r.candidate}>
          <strong>{displayName(r)}</strong>
          {r.category && (
            <span>
              <Rico frase={r.category.leader ? t.lider : t.sinVotos} con={{
                lider: r.category.leader ? displayName(r.category.leader) : "",
                topic: <Enlace href={rutaDelTema(r.category.topic)}>{r.category.title}</Enlace>,
              }} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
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
        {/* En un celular la bienvenida queda lejos: quien llega por primera vez baja a ella desde aquí. */}
        <p className="hero-nuevo"><span className="bienvenida-etiqueta">{PORTADA.bienvenida.etiqueta}</span> <a href="#bienvenida-titulo">{PORTADA.bienvenida.comoFunciona}</a></p>
        {disputa ? <Teatro disputa={disputa} grande /> : <TeatroSinDatos />}
        {/* Pegada al teatro: es donde se mira primero, y el último día manda. */}
        {current?.season && <CierreDeTemporada endsAt={current.season_ends_at} season={current.season} conFecha className="season-banner" />}
        <p className="lead"><SinPartir texto={PORTADA.inicio.entrada} /></p>
        <SearchBox big />
      </section>

      <AlFrente temas={alFrente} t={t} />

      {/* Después de lo que se vota: con qué wallets, si hay más que Xaman (docs/OTHER_WALLETS.md). */}
      <MasWallets donde="portada" />

      {/* Lo demás espera detrás de una puerta con su nombre (docs/PUERTAS.md). */}
      <Puerta id={alFrente.length ? "more-topics" : "topics"} abierta={!alFrente.length}
              titulo={alFrente.length ? PORTADA.topics.mas : PORTADA.topics.titulo}
              nota={alFrente.length && !topics.demo ? PORTADA.frente.resto(resto.length) : undefined}>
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
      </Puerta>

      {/* De aquí para abajo, si el lector no contesta, lo que se ve es de muestra. */}
      <DemoNotice show={demo} />

      {/* Por qué votar, cómo se entra y qué es esto (docs/BIENVENIDA.md). */}
      <Bienvenida t={t} destino="#topics" />

      <Despedidas departed={general.departed ?? []} />

      <div className="puertas">
        <Puerta id="tendencias" titulo={PORTADA.tendencias.titulo}>
          <p className="summary">{PORTADA.tendencias.resumen}</p>
          <TrendCarousel trends={trends.data.topics} />
        </Puerta>

        {general.topic && (
          <PuertaDelGranRanking
            titulo={PORTADA.granRanking.tituloDeRespaldo} nota={general.title}
            lista={<CategoriasDelGranRanking home={general} t={PORTADA.granRanking} />}
            home={general}
            projectAccount={config.data.project_account}
            costUnit={config.data.cost_unit_drops}
            priceScale={config.data.paradigm?.candidate_price_scale}
            cooldownSeconds={config.data.move_cooldown_seconds ?? 7 * 86400}
            maxPaid={config.data.paradigm?.max_paid_votes ?? 10}
            siguientes={trends.demo && !home.demo ? [] : deTendencias(trends.data.topics)}
          />
        )}

        <Puerta id="pulse" titulo={PORTADA.pulso.titulo}>
          <p className="summary">{PORTADA.pulso.resumen}</p>
          <TimelineChart votes={timeline.data} {...delPulso} />
        </Puerta>

        <Puerta id="party" titulo={PORTADA.fiesta.titulo}>
          <p>{PORTADA.fiesta.texto}</p>
          <CelebrationDemo />
          <ParadigmNote paradigm={paradigm} />
        </Puerta>
      </div>
      <PortadaAlDia />
    </>
  );
}
