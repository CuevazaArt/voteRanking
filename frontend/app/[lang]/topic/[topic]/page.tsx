import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import ChartFigure from "@/components/ChartFigure";
import CierreDeTemporada from "@/components/CierreDeTemporada";
import BotonDeReporte from "@/components/BotonDeReporte";
import BotonCompartir from "@/components/Compartir";
import DemoNotice from "@/components/DemoNotice";
import EnlaceAfuera from "@/components/EnlaceAfuera";
import { Fecha, RangoDeTemporada } from "@/components/Fecha";
import { Enlace, EnlaceAlTocar } from "@/components/Idioma";
import PanelDeIA from "@/components/PanelDeIA";
import ParadigmNote from "@/components/ParadigmNote";
import Podium from "@/components/Podium";
import PositionsChart from "@/components/PositionsChart";
import Puerta from "@/components/Puerta";
import RadarChart from "@/components/RadarChart";
import RankingBars from "@/components/RankingBars";
import TablaDeEmpujones from "@/components/TablaDeEmpujones";
import TopicComments from "@/components/TopicComments";
import TopicCycle from "@/components/TopicCycle";
import TopicTalk from "@/components/TopicTalk";
import SeguirTema from "@/components/SeguirTema";
import SenalDelTema from "@/components/SenalDelTema";
import RegionBars from "@/components/RegionBars";
import Rico from "@/components/Rico";
import ViewTabs from "@/components/ViewTabs";
import VoteArena from "@/components/VoteArena";
import {
  fetchConfig, fetchHistory, fetchRadar, fetchRanking, fetchTopicInfo, fetchTrends,
} from "@/lib/api";
import {
  describeTopic, displayName, movement, parseSeason, parseView,
  pretty, radarEnIdioma,
} from "@/lib/explorer";
import { enlaceDeCuenta } from "@/lib/explorador";
import { hayEmpujones } from "@/lib/empujones";
import { familiaDe, hermanosDe, hermanosDelTema, papel, porRegion } from "@/lib/familia";
import { alternativas, conIdioma, idiomaDe, textos, type Textos } from "@/lib/i18n";
import { getChain } from "@/lib/chains";
import { colorEn, colorFor, coloresDeTema } from "@/lib/palette";
import { enlaceDelHistorico } from "@/lib/pasadas";
import { placeInTable, withPlaces } from "@/lib/places";
import { idiomaDeRegion, regionDeIdioma } from "@/lib/regiones";
import { siguientes } from "@/lib/siguiente";
import type { History, Loaded, SeasonInfo, TopicInfo } from "@/lib/types";
import { esAutomatica, idiomaOriginal } from "@/lib/traduccion";
import { rutaDelTema, rutaDelVotoPreparado } from "@/lib/rutas";
import { votoPedido } from "@/lib/votoPreparado";

type Params = Promise<{ lang: string; topic: string }>;
// `vista` y `temporada` son los nombres viejos, en español, de lo mismo: los
// enlaces que ya se compartieron siguen funcionando.
type SearchParams = Promise<Partial<Record<"view" | "season" | "vista" | "temporada" | "vote", string | string[]>>>;

function seasonState(s: SeasonInfo, now: number): "current" | "upcoming" | "closed" {
  if (Date.parse(s.starts_at) > now) return "upcoming";
  if (!s.ends_at || Date.parse(s.ends_at) > now) return "current";
  return "closed";
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang, topic } = await params;
  const { data } = await fetchTopicInfo(topic, lang);
  const pagina = rutaDelTema(topic);
  const base = { title: data?.title ?? pretty(topic), alternates: {
    languages: alternativas(pagina),
    // El voto preparado es la misma página: los buscadores guardan una sola.
    ...((await searchParams).vote !== undefined && { canonical: conIdioma(idiomaDe(lang), pagina) }),
  } };
  if (!data) return base;
  // La vista previa del enlace al pegarlo en redes y mensajeros (docs/COMPARTIR.md).
  const t = textos(lang).compartir.imagen;
  const description = t.descripcion(data.title);
  const image = { url: conIdioma(idiomaDe(lang), `${pagina}/image`), width: 1200, height: 630, alt: t.alt(data.title) };
  return {
    ...base,
    description,
    openGraph: { title: data.title, description, images: [image] },
    twitter: { card: "summary_large_image", title: data.title, description, images: [image.url] },
  };
}

/** El tema principal y sus dimensiones, para saltar entre hermanos. */
function Family({ info, lang, t }: { info: TopicInfo; lang: string; t: Textos["topic"] }) {
  const esDimension = info.dimension !== null;
  if (!esDimension && !info.dimensions.length) return null;
  const items = [
    { topic: (esDimension && info.main) || info.topic, label: t.main, first: true },
    ...info.dimensions
      .filter((d) => d.topic !== info.topic)
      .map((d) => ({ topic: d.topic, label: d.dimension_name ?? pretty(d.topic), first: false })),
  ];
  if (esDimension) items.push({ topic: info.topic, label: info.dimension_name ?? pretty(info.topic), first: false });
  items.sort((a, b) => Number(b.first) - Number(a.first) || a.label.localeCompare(b.label, lang));
  return (
    <nav aria-label={t.familia.etiqueta} className="family">
      <span>{t.familia.titulo}</span>
      <ul className="chips">
        {items.map((i) => (
          <li key={i.topic}>
            <Enlace href={rutaDelTema(i.topic)} className="chip"
                    aria-current={i.topic === info.topic ? "page" : undefined}>{i.label}</Enlace>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * La familia por región (docs/REGIONES.md): la región de quien lee va
 * primero, luego el tema que las agrupa y después las demás regiones.
 */
function Regiones({ info, lang, t, punto }: { info: TopicInfo; lang: string; t: Textos["topic"]; punto: string }) {
  const familia = familiaDe(info, regionDeIdioma(lang));
  if (!familia.length) return null;
  return (
    <nav aria-label={t.regiones.etiqueta} className="family">
      <span>{t.regiones.titulo}</span>
      <ul className="chips">
        {familia.map((m) => (
          <li key={m.topic}>
            <Enlace href={rutaDelTema(m.topic)} className="chip"
                    aria-current={m.aqui ? "page" : undefined}>
              {m.region
                ? <span lang={idiomaDeRegion(m.region) ?? undefined}>{m.nombre ?? pretty(m.topic)}</span>
                : t.regiones.todas}
              {m.tuya && <small className="chip-note">{punto}{t.regiones.tuya}</small>}
            </Enlace>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Las gráficas y las sugerencias acompañan: si su lectura falla, la página sale sin ellas y se puede votar igual. */
const sinCaer = <T,>(lectura: Promise<Loaded<T>>, vacio: T): Promise<Loaded<T>> => lectura.catch(() => ({ data: vacio, demo: false }));
const SIN_HISTORIA: History = { season: null, changes: [] };

export default async function TopicPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang, topic } = await params;
  const todos = textos(lang);
  const t = todos.topic;
  const query = await searchParams;
  const preparado = votoPedido(query.vote);
  const view = parseView(query.view ?? query.vista);
  const asked = view === "today" ? parseSeason(query.season ?? query.temporada) : undefined;
  // Todo se pide a la vez. Solo una temporada pedida en la dirección espera a la
  // ficha, que dice si existe; sin número, el lector da la que corre o la última.
  const deHoy = asked ? null : [fetchRanking(topic, view, undefined, lang), sinCaer(fetchHistory(topic, undefined, lang), SIN_HISTORIA)] as const;
  const demas = [sinCaer(fetchRadar(topic, view, lang), null), fetchConfig(), sinCaer(fetchTrends(7, 6, lang), { days: 7, topics: [] })] as const;
  const infoLoaded = await fetchTopicInfo(topic, lang);
  const info = infoLoaded.data;
  if (!info) notFound();
  const galaxy = info.galaxy;

  const now = Date.now();
  const started = info.seasons.filter((s) => Date.parse(s.starts_at) <= now);
  const current = started.find((s) => seasonState(s, now) === "current") ?? started[started.length - 1];
  const season = (asked && started.find((s) => s.number === asked)) || current;
  const seasonNumber = season && season.number !== current?.number ? season.number : undefined;

  // Temas hermanos por región: el que agrupa no recibe votos ni tiene
  // temporadas, suma voto por voto las de sus hermanos.
  const rol = papel(info);
  const agrupa = rol === "agrupa";
  const punto = todos.comun.punto;
  const regiones = hermanosDe(info, regionDeIdioma(lang));

  const [rows, history, radarDelLector, config, trends] = await Promise.all([
    ...(deHoy ?? [fetchRanking(topic, view, seasonNumber, lang), sinCaer(fetchHistory(topic, season?.number, lang), SIN_HISTORIA)] as const),
    ...demas,
  ]);
  // "Sigue votando": al confirmarse un voto, la hoja invita a los rankings
  // hermanos (el principal y las otras dimensiones) y a lo que está en tendencia.
  // En una familia por región van primero las otras regiones: ahí la wallet
  // tiene otro voto gratis.
  const hermanos = hermanosDelTema(info, lang, { punto, principal: t.main });
  // Si solo las tendencias son de ejemplo, no se proponen: llevarían a temas que no existen.
  const invitaciones = siguientes(
    { galaxy, topic }, hermanos, trends.demo && !infoLoaded.demo ? [] : trends.data.topics,
  );
  // El lector nombra "Main" al eje del tema principal: aquí va en el idioma de la página.
  const radar = { ...radarDelLector, data: radarDelLector.data && radarEnIdioma(radarDelLector.data, t.main) };
  const demo = infoLoaded.demo || rows.demo;
  const base = rutaDelTema(topic);
  const total = rows.data.reduce((sum, r) => sum + r.votes, 0);
  const moved = movement(history.data);
  const until = Math.floor(Math.min(now, season?.ends_at ? Date.parse(season.ends_at) : now) / 1000);
  const unit = info.cost_unit ?? config.data.cost_unit_drops;
  // Se vota sobre la tabla de la temporada que corre, no sobre el histórico ni una temporada pasada.
  // Un tema archivado tampoco recibe votos, aunque su temporada siga en el
  // calendario: el lector los rechaza, y un voto pagado se perdería.
  const archivado = info.status === "archived";
  const open = !archivado && Boolean(current && seasonState(current, now) === "current");
  const votable = !archivado && current && view === "today" && seasonNumber === undefined;
  // El panel de IA habla de la temporada que corre, así que va solo en la vista de hoy (docs/PANEL_DE_IA.md).
  const [primero] = total > 0 ? withPlaces(rows.data) : [];
  const conPanel = Boolean(info.ai_panel) && current && view === "today" && seasonNumber === undefined;
  const pasadas = enlaceDelHistorico({ galaxy, topic });
  const col = t.grafica.columnas;
  // En el que agrupa, cada barra se parte por región.
  const series = agrupa ? porRegion(rows.data, regiones) : [];
  const resumen = describeTopic(rows.data, view, t.resumen)
    + (series.length && total > 0
      ? ` ${t.regiones.grafica.resumen(series.map((g) => t.regiones.grafica.parte(g.nombre, g.total)))}`
      : "");

  // Dónde comprobar el conteo: la cuenta que recibe los votos, en el explorador público.
  const cuenta = demo ? null : enlaceDeCuenta(getChain(config.data.chains?.[0]).id, config.data.project_account);

  // Un color por candidato para todo el tema: los cercanos no se repiten.
  const colores = coloresDeTema(withPlaces(rows.data).map((r) => r.candidate));

  // Donde se vota, primero la mesa y luego el podio: votar es a lo que se viene (docs/PUERTAS.md).
  const podio = rows.data.length > 0 && total > 0 && (
    <Podium places={withPlaces(rows.data).slice(0, 3).map((r) => ({
        candidate: r.candidate,
        name: displayName(r),
        position: r.position,
        rank: r.rank,
        tied: r.tied,
        votes: r.votes,
        color: colorEn(colores, r.candidate),
        climbed: view === "today" ? moved.get(r.candidate) ?? 0 : 0,
      }))} />
  );

  return (
    <>
      <nav aria-label={t.migas.etiqueta} className="breadcrumb">
        <ol>
          <li><EnlaceAlTocar href="/">{t.migas.inicio}</EnlaceAlTocar></li>
          <li><Enlace href={`/search?q=${encodeURIComponent(info.galaxy_name ?? galaxy)}`}>{info.galaxy_name ?? pretty(galaxy)}</Enlace></li>
          <li aria-current="page">
            {/* "Main" solo dice algo si el tema tiene familia; el que va solo sale con su pregunta. */}
            {info.dimension_name ?? (agrupa ? t.regiones.todas : rol === "hermano" ? info.region_name : null)
              ?? (info.dimensions.length ? t.main : info.title)}
          </li>
        </ol>
      </nav>

      <header className="ranking-head" style={{ "--accent": colorFor(galaxy) } as CSSProperties}>
        {/* Sin traducción, el texto sigue en su idioma original: el atributo lang lo dice al lector de pantalla. */}
        <h1 lang={idiomaOriginal(info, "title")}>{info.title}</h1>
        {info.description && (
          <p className="lead" lang={idiomaOriginal(info, "description")}>{info.description}</p>
        )}
        <ul className="facts">
          <li>{(t.estado as Record<string, string>)[info.status] ?? info.status}</li>
          {/* Donde se vota, la mesa ya dice cuándo cierra: no se repite aquí. */}
          {season && !(votable && open && !agrupa) && <li><RangoDeTemporada inicio={season.starts_at} fin={season.ends_at} numero={season.number} /></li>}
          {season?.ends_at && seasonState(season, now) === "current" && !(votable && open && !agrupa) && (
            <li><CierreDeTemporada endsAt={season.ends_at} season={season.number} className="cierre-dato" principal={!votable || agrupa} /></li>
          )}
          <li>{view === "alltime" ? t.datos.votosEnTotal(total) : t.datos.votosEnTemporada(total)}</li>
          {agrupa && <li>{t.regiones.suma(regiones.length)}</li>}
          {esAutomatica(info) && <li className="traducible-auto">{todos.foro.hilo.traduccion.automatica}</li>}
        </ul>
        {rol === "hermano" && info.main && (
          <p className="note region-note">
            <Rico frase={t.regiones.hermano(info.region_name ?? pretty(info.region ?? ""))}
                  con={{ todas: (texto) => <Enlace href={rutaDelTema(info.main!)}>{texto}</Enlace> }} />
          </p>
        )}
        <Regiones info={info} lang={lang} t={t} punto={punto} />
        <Family info={info} lang={lang} t={t} />
        <BotonCompartir destino={base} texto={todos.compartir.textoTema(info.title)} sobre={info.title} />
        {!demo && <BotonDeReporte que={{ kind: "topic", galaxy, topic }} sobre={todos.reporte.esteTema} conNota />}
      </header>

      <DemoNotice show={demo} />
      {/* Sin votación abierta, la ronda de postular es lo que hay que hacer aquí. */}
      {!agrupa && !(votable && open) && <TopicCycle galaxy={galaxy} topic={topic} />}

      {!votable && !agrupa && podio}
      {agrupa ? (
        <section className="card region-vote" aria-labelledby="vota-en-tu-region">
          <h2 id="vota-en-tu-region">{t.regiones.votar.titulo}</h2>
          <p className="summary">{t.regiones.votar.entrada}</p>
          <ul className="region-list">
            {regiones.map((h, i) => (
              <li key={h.topic}>
                <Enlace href={preparado ? rutaDelVotoPreparado(h.topic, preparado) : rutaDelTema(h.topic)} className="button-link">
                  {t.regiones.votar.ir(h.nombre ?? pretty(h.topic))}
                </Enlace>
                <span className="region-meta">
                  {h.tuya && <strong>{t.regiones.tuya}{punto}</strong>}
                  {t.regiones.votar.votos(series[i]?.total ?? 0)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : archivado ? (
        <p className="note">
          <Rico frase={todos.historico.yaNoSeVota} con={{ pasadas: (texto) => <Enlace href={pasadas}>{texto}</Enlace> }} />
        </p>
      ) : votable ? (
        <>
        {open && <SeguirTema topic={topic} />}
        <VoteArena
          galaxy={galaxy} topic={topic} title={info.title} rows={rows.data}
          season={open && current ? current.number : null} seasonEndsAt={current?.ends_at}
          projectAccount={config.data.project_account} costUnit={unit}
          priceScale={info.price_scale !== undefined ? info.price_scale : config.data.paradigm?.candidate_price_scale}
          cooldownSeconds={info.move_cooldown_seconds ?? config.data.move_cooldown_seconds ?? 7 * 86400}
          maxPaid={info.max_paid_votes ?? config.data.paradigm?.max_paid_votes ?? 10}
          siguientes={invitaciones}
          colores={colores}
          conCinta
          preparado={preparado}
          reportable={!demo}
          podio={podio}
        />
        </>
      ) : current && (
        <p className="note">
          <Rico frase={t.irAVotar(current.number)} con={{ ir: (texto) => <Enlace href={base}>{texto}</Enlace> }} />
        </p>
      )}

      {agrupa && podio}

      {conPanel && (
        <PanelDeIA
          galaxy={galaxy} topic={topic} modelos={info.ai_panel!} seVota={open}
          lider={primero && !primero.tied ? displayName(primero) : null}
        />
      )}

      {/* Lo que explica el resultado, en una puerta. Abierta de entrada si a eso se vino: otra vista, otra temporada o un tema que no se vota. */}
      <Puerta id="charts" titulo={t.puerta.titulo} nota={t.puerta.nota} abierta={!votable || agrupa}>
        <ViewTabs base={base} view={view} />

        {view === "today" && started.length > 1 && (
          <nav aria-label={t.temporadasNav.etiqueta} className="seasons-nav">
            <span>{t.temporadasNav.titulo}</span>
            <ul className="chips">
              {started.map((s) => (
                <li key={s.number}>
                  <Enlace className="chip" href={`${s.number === current?.number ? base : `${base}?season=${s.number}`}#charts`}
                          aria-current={s.number === season?.number ? "page" : undefined}>{s.number}</Enlace>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className={hayEmpujones(rows.data) ? "ranking-y-empujones" : undefined}>
        <ChartFigure
          id="posiciones-hoy"
          title={view === "alltime" ? t.grafica.tituloHistorico : t.grafica.tituloHoy}
          summary={resumen}
          table={agrupa ? {
            caption: t.regiones.grafica.tabla,
            headers: [col.candidato, col.lugar, t.regiones.grafica.total, ...series.map((g) => g.nombre), col.fans],
            rows: rows.data.map((r, i) => [displayName(r), placeInTable(r) ?? "—", r.votes, ...series.map((g) => g.votos[i] ?? 0), r.fans]),
          } : {
            caption: view === "alltime" ? t.grafica.posicionesHistorico : t.grafica.posicionesDeTemporada(season?.number ?? 0),
            headers: view === "alltime"
              ? [col.candidato, col.lugar, col.votos, col.fans, col.temporadasConVotos]
              : [col.candidato, col.lugar, col.votos],
            rows: rows.data.map((r) => view === "alltime"
              ? [displayName(r), placeInTable(r) ?? "—", r.votes, r.fans, r.seasons ?? 0]
              : [displayName(r), placeInTable(r) ?? "—", r.votes]),
          }}
        >
          {series.length ? <RegionBars rows={rows.data} regiones={series} /> : <RankingBars rows={rows.data} colores={colores} />}
        </ChartFigure>
        <TablaDeEmpujones rows={rows.data} todos={todos} />
        </div>

        {cuenta && (
          <p className="note check-count">
            <EnlaceAfuera href={cuenta}>{todos.cadena.contar}</EnlaceAfuera>
            <span>{todos.cadena.contarNota}</span>
          </p>
        )}

        {view === "today" && history.data.changes.length > 0 && (
          <ChartFigure
            id="historia"
            title={t.historia.titulo}
            summary={t.historia.resumen(history.data.season ?? 0)}
            table={{
              caption: t.historia.tabla(history.data.season ?? 0),
              headers: [col.candidato, col.fecha, col.lugar, col.votos],
              rows: history.data.changes.map((c) => {
                const row = rows.data.find((r) => r.candidate === c.candidate);
                return [row ? displayName(row) : pretty(c.candidate), <Fecha iso={new Date(c.at * 1000).toISOString()} hora estilo="corto" />, c.position, c.votes];
              }),
            }}
          >
            <PositionsChart history={history.data} rows={rows.data} until={until} colores={colores} />
          </ChartFigure>
        )}
        {view === "alltime" && (
          <p className="note">
            <Rico frase={t.historia.enHoy} con={{ hoy: (texto) => <Enlace href={base}>{texto}</Enlace> }} />
          </p>
        )}

        {radar.data && radar.data.axes.length >= 2 && (
          <ChartFigure
            id="dimensiones"
            title={t.dimensiones.titulo}
            summary={t.dimensiones.resumen(radar.data.axes.map((a) => a.label))}
            table={{
              caption: t.dimensiones.tabla,
              headers: [col.candidato, ...radar.data.axes.map((a) => a.label)],
              rows: radar.data.candidates.map((c) => [displayName(c), ...c.values.map((v) => `${v}%`)]),
            }}
          >
            <RadarChart radar={radar.data} colores={colores} />
          </ChartFigure>
        )}

        {info.seasons.length > 0 && <section className="card" aria-labelledby="temporadas-titulo">
          <h2 id="temporadas-titulo">{t.temporadas.titulo}</h2>
          <p className="summary">{t.temporadas.resumen}</p>
          <div className="table-scroll" tabIndex={0} role="region" aria-label={t.temporadas.tabla}>
            <table>
              <caption className="sr-only">{t.temporadas.tabla}</caption>
              <thead><tr><th scope="col">{t.temporadas.columnas.temporada}</th><th scope="col">{t.temporadas.columnas.fechas}</th><th scope="col">{t.temporadas.columnas.estado}</th><th scope="col">{t.temporadas.columnas.huella}</th></tr></thead>
              <tbody>
                {info.seasons.map((s) => (
                  <tr key={s.number}>
                    <th scope="row">{s.number}</th>
                    <td><RangoDeTemporada inicio={s.starts_at} fin={s.ends_at} /></td>
                    <td>{t.estadoDeTemporada[seasonState(s, now)]}</td>
                    <td>{s.snapshot_hash ? <code title={s.snapshot_hash}>{s.snapshot_hash.slice(0, 12)}…</code> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p><Enlace href={pasadas}>{todos.historico.deEsteTema}</Enlace></p>
        </section>}
        <ParadigmNote paradigm={config.data.paradigm} />
      </Puerta>

      {!demo && !agrupa && !archivado && <SenalDelTema topic={topic} titulo={info.title} />}

      {!agrupa && votable && open && <TopicCycle galaxy={galaxy} topic={topic} />}

      <TopicComments galaxy={galaxy} topic={topic} titulo={info.title} />
      <TopicTalk galaxy={galaxy} topic={topic} />
    </>
  );
}
