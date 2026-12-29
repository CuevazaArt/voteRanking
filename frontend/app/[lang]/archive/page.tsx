import type { CSSProperties } from "react";
import DemoNotice from "@/components/DemoNotice";
import { Fecha, RangoDeTemporada } from "@/components/Fecha";
import { Enlace } from "@/components/Idioma";
import PostuladoImagen from "@/components/PostuladoImagen";
import Rico from "@/components/Rico";
import { fetchHome, fetchPastVotes } from "@/lib/api";
import { displayName, pretty } from "@/lib/explorer";
import { alternativas, conIdioma, idiomaDe, textos, type Textos } from "@/lib/i18n";
import { colorEn, colorFor, coloresDeTema } from "@/lib/palette";
import {
  consultaDelLector, enlaceDelHistorico, ganadores, hayPasado, leerConsulta, paginaDelResultado, parteDelPrimero,
  RUTA_DEL_HISTORICO,
} from "@/lib/pasadas";
import { hayEmpujones } from "@/lib/empujones";
import { placeInTable, withPlaces } from "@/lib/places";
import { idiomaDeRegion } from "@/lib/regiones";
import { idiomaOriginal } from "@/lib/traduccion";
import type { ArchivedTopic, PastResult, PastVotes } from "@/lib/types";
import { rutaDelTema } from "@/lib/rutas";

// Todas las votaciones que ya terminaron (docs/HISTORICO.md): el orden final
// de cada tema en cada temporada, tal como se guardó al cerrar, y los
// temas archivados. Todo son enlaces y un formulario normal: funciona sin
// JavaScript.

type Params = Promise<{ lang: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }) {
  const { lang } = await params;
  const t = textos(lang).historico;
  return { title: t.titulo, description: t.descripcion, alternates: { languages: alternativas(RUTA_DEL_HISTORICO) } };
}

export default async function PastVotesPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang } = await params;
  const todos = textos(lang);
  const t = todos.historico;
  const consulta = leerConsulta(await searchParams);
  const { data, demo } = await fetchPastVotes(consultaDelLector(consulta), lang);
  const cabeza = (
    <header>
      <h1>{t.titulo}</h1>
      <p className="lead">{t.entrada}</p>
    </header>
  );

  if (!data || !hayPasado(data)) {
    return (
      <>
        {cabeza}
        <DemoNotice show={demo} />
        <TodaviaNada curso={data ? data.running : await temporadaDeLaPortada(lang)} t={t} />
        {data && <Archivados lista={data.archived} todos={todos} />}
      </>
    );
  }

  const { season, galaxy, topic, page } = consulta;
  const unoSolo = Boolean(galaxy && topic);
  const paginas = Math.ceil(data.total / Math.max(1, data.limit));
  const titulo = unoSolo ? data.results[0]?.title ?? pretty(topic!) : "";
  return (
    <>
      {cabeza}
      <DemoNotice show={demo} />
      {unoSolo ? (
        <p className="talk-about">
          <Rico frase={t.vida} con={{ topic: <Enlace href={rutaDelTema(topic!)}>{titulo}</Enlace> }} />{" "}
          <Enlace href={RUTA_DEL_HISTORICO}>{t.verTodo}</Enlace>
        </p>
      ) : (
        <div className="past-filters">
          <nav aria-label={t.temporadas}>
            <ul className="chips">
              {data.periods.map((p) => (
                <li key={p.period}>
                  <Enlace className="chip" href={enlaceDelHistorico({ season: p.period, galaxy })}
                          aria-current={p.period === data.period ? "page" : undefined}>{t.temporada(p.number)}</Enlace>
                </li>
              ))}
            </ul>
          </nav>
          {data.galaxies.length > 1 && (
            <form action={conIdioma(idiomaDe(lang), RUTA_DEL_HISTORICO)} className="past-topic">
              {data.period && <input type="hidden" name="season" value={data.period} />}
              <label htmlFor="tema-pasado">{t.tema}</label>
              <select id="tema-pasado" name="galaxy" defaultValue={galaxy ?? ""}>
                <option value="">{t.todosLosTemas}</option>
                {data.galaxies.map((c) => (
                  <option key={c.galaxy} value={c.galaxy}>{c.galaxy_name ?? pretty(c.galaxy)}</option>
                ))}
              </select>
              <button type="submit" className="secondary">{t.filtrar}</button>
            </form>
          )}
        </div>
      )}

      <p role="status" className="summary">{data.results.length ? t.cuantos(data.total) : t.nada}</p>
      {data.results.length > 0 && (
        <ol className="past-list">
          {data.results.map((r) => (
            <li key={`${r.galaxy}/${r.topic}/${r.season}`}><Resultado r={r} todos={todos} conHermanas={!unoSolo} /></li>
          ))}
        </ol>
      )}
      {paginas > 1 && (
        <nav aria-label={t.paginas} className="past-pages">
          {page > 1 && <Enlace className="button-link" href={enlaceDelHistorico({ season, galaxy, topic, page: page - 1 })}>{t.anteriores}</Enlace>}
          <span>{todos.comun.numero(page)} / {todos.comun.numero(paginas)}</span>
          {page < paginas && <Enlace className="button-link" href={enlaceDelHistorico({ season, galaxy, topic, page: page + 1 })}>{t.siguientes}</Enlace>}
        </nav>
      )}
      <p className="note">{t.notaHuella}</p>
      {data.running && <p className="note">{t.enCurso(data.running.number, data.running.topics, data.running.votes, data.running.grand_votes)}</p>}
      {!unoSolo && <Archivados lista={data.archived} todos={todos} />}
    </>
  );
}

/** Con un lector anterior a esta página, la portada ya dice cuándo cierra la temporada que corre. */
async function temporadaDeLaPortada(lang: string): Promise<PastVotes["running"]> {
  const { data, demo } = await fetchHome(lang);
  if (demo || !data.season || !data.season_starts_at || !data.season_ends_at) return null;
  return { number: data.season, starts_at: data.season_starts_at, ends_at: data.season_ends_at, topics: 0, votes: 0 };
}

function TodaviaNada({ curso, t }: { curso: PastVotes["running"]; t: Textos["historico"] }) {
  return (
    <section className="card past-empty" aria-labelledby="todavia-nada">
      {/* Un podio que espera: tres lugares sin nadie encima. */}
      <svg viewBox="0 0 240 132" width={240} height={132} aria-hidden="true" focusable="false">
        <g fill="none" strokeWidth={5} strokeDasharray="11 8" strokeLinecap="round">
          <path stroke="var(--turquesa)" d="M12 124V72H80V124" />
          <path stroke="var(--cempasuchil)" d="M86 124V38H154V124" />
          <path stroke="var(--rosa)" d="M160 124V90H228V124" />
        </g>
      </svg>
      <div>
        <h2 id="todavia-nada">{t.vacio.titulo}</h2>
        {curso && <p className="past-when"><Rico frase={t.vacio.cierra(curso.number)} con={{ fecha: <Fecha iso={curso.ends_at} /> }} /></p>}
        <p>{t.vacio.guarda}</p>
        <p><Rico frase={t.vacio.votar} con={{ topics: (texto) => <Enlace href="/#topics">{texto}</Enlace> }} /></p>
        {curso && curso.topics > 0 && <p className="note">{t.enCurso(curso.number, curso.topics, curso.votes, curso.grand_votes)}</p>}
      </div>
    </section>
  );
}

function Resultado({ r, todos, conHermanas }: { r: PastResult; todos: Textos; conHermanas: boolean }) {
  const t = todos.historico;
  const col = todos.topic.grafica.columnas;
  const filas = withPlaces(r.rows);
  const colores = coloresDeTema(filas.map((f) => f.candidate));
  const primeros = ganadores(filas);
  const conEmpujones = hayEmpujones(filas);
  const id = `res-${r.galaxy}-${r.topic}-${r.season}`;
  return (
    <article className="past-card" aria-labelledby={id} style={{ "--accent": colorFor(r.galaxy) } as CSSProperties}>
      <p className="eyebrow">
        {r.galaxy_name ?? pretty(r.galaxy)}
        {r.region_name && <>{todos.comun.punto}<span lang={idiomaDeRegion(r.region ?? "") ?? undefined}>{r.region_name}</span></>}
        {todos.comun.punto}{t.temporada(r.season)}
      </p>
      <h2 id={id} lang={idiomaOriginal(r, "title")}>
        <Enlace href={paginaDelResultado(r)}>{r.title}</Enlace>
      </h2>
      <p className="tile-meta">
        <RangoDeTemporada inicio={r.starts_at} fin={r.ends_at} />{todos.comun.punto}{todos.comun.votos(r.total_votes)}{todos.comun.punto}{t.fans(r.fans)}
      </p>
      {primeros.length ? (
        <div className="past-winner">
          <span className="past-faces">
            {primeros.slice(0, 3).map((g) => <PostuladoImagen key={g.candidate} slug={g.candidate} size={primeros.length > 1 ? 64 : 88} />)}
          </span>
          <p>
            <span className="past-first">{primeros.length > 1 ? t.empate : t.primero}</span>
            <strong>{primeros.map(displayName).join(", ")}</strong>
            <span>{todos.comun.votos(primeros[0].votes)}</span>
          </p>
        </div>
      ) : <p className="past-none">{t.sinVotos}</p>}
      {filas.length > 0 && (
        <details className="data-table past-order">
          <summary>{t.orden(filas.length)}</summary>
          <div className="table-scroll" tabIndex={0} role="region" aria-label={t.tabla(r.title, r.season)}>
            <table>
              <caption className="sr-only">{t.tabla(r.title, r.season)}</caption>
              <thead><tr>{[col.lugar, col.candidato, col.votos, ...(conEmpujones ? [col.pagados] : [])].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.candidate}>
                    <td>{placeInTable(f) ?? "—"}</td>
                    <th scope="row">
                      {displayName(f)}
                      <span className="past-bar" aria-hidden="true">
                        <span style={{ width: `${parteDelPrimero(f.votes, filas)}%`, background: colorEn(colores, f.candidate) }} />
                      </span>
                    </th>
                    <td>{f.votes}</td>{conEmpujones && <td>{f.paid_votes}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {conEmpujones && <p className="note">{todos.topic.empujones.nota}</p>}
          <p className="note past-hash">{t.huella}: <code>{r.hash}</code></p>
        </details>
      )}
      {r.saved && <p className="note">{t.guardado}</p>}
      <p className="past-links">
        {/* Un resultado guardado ya no tiene su historia voto por voto. */}
        {!r.saved && (
          <Enlace href={`${paginaDelResultado(r)}#historia-titulo`}>
            {t.verComoTermino}<span className="sr-only">: {r.title}</span>
          </Enlace>
        )}
        {conHermanas && (
          <Enlace href={enlaceDelHistorico({ galaxy: r.galaxy, topic: r.topic })}>
            {t.susTemporadas}<span className="sr-only">: {r.title}</span>
          </Enlace>
        )}
      </p>
    </article>
  );
}

function Archivados({ lista, todos }: { lista: ArchivedTopic[]; todos: Textos }) {
  const t = todos.historico.archivados;
  return (
    <section aria-labelledby="archivados" className="past-archived">
      <h2 id="archivados">{t.titulo}</h2>
      <p className="summary">{lista.length ? t.entrada : t.ninguno}</p>
      {lista.length > 0 && (
        <ul className="tiles">
          {lista.map((a) => (
            <li key={`${a.galaxy}/${a.topic}`} className="tile">
              <Enlace className="tile-link" href={rutaDelTema(a.topic)}>
                <span className="tile-title" lang={idiomaOriginal(a, "title")}>{a.title}</span>
                <span className="tile-meta">{a.galaxy_name ?? pretty(a.galaxy)}{a.region_name && `${todos.comun.punto}${a.region_name}`}</span>
                <span className="tile-meta"><Rico frase={t.desde} con={{ fecha: <Fecha iso={a.archived_at} hora={false} /> }} /></span>
                <span className="tile-meta">
                  {a.leader ? <><Rico frase={t.lider} con={{ nombre: <strong>{a.leader.name ?? pretty(a.leader.candidate)}</strong> }} />{todos.comun.punto}{todos.comun.votos(a.votes)}</> : t.sinVotos}
                </span>
              </Enlace>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
