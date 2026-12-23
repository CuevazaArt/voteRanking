"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAsistente } from "@/components/AsistenteDePropuestas";
import { useFanArt } from "@/components/Fotos";
import { ElegirFavorito } from "@/components/Favorito";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import ThreadCard, { EmblemaDelJurado } from "@/components/ThreadCard";
import {
  CLAVE_DE_VISITAS, leerVisitas, nuevosEnHilo, ordenarHilos, ORDENES_DE_HILOS, sumarHilos, temasDe,
  type OrdenDeHilos, type TemaDelForo, type Visitas,
} from "@/lib/conversacion";
import { pretty } from "@/lib/explorer";
import { checkLength, LIMITS, type Candidato, type ThreadKind, type ThreadSummary } from "@/lib/forum";
import { medir } from "@/components/Medicion";

// Los comentarios de cada ranking se leen en su página, no aquí (docs/COMENTARIOS.md).
const FILTERS: (Exclude<ThreadKind, "comments"> | "")[] = ["", "discussion", "nomination", "ranking_proposal"];
const POR_PAGINA = 24;

/** El ranking del que se quiere conversar, cuando se llega al foro desde su página. */
export type Sobre = { community: string; ranking: string; title: string; candidates?: Candidato[] };

// La portada del foro: los hilos como tarjetas, con filtros, orden y un
// formulario para abrir uno. Con `sobre`, solo los hilos de ese ranking, y el
// hilo nuevo queda ligado a él.
export default function ForumHome({ sobre }: { sobre?: Sobre }) {
  const { member, available } = useForum();
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.foro;
  const p = todos.permanencia.conversacion;
  const decir = useDecir();
  const idioma = useIdioma();
  const [kind, setKind] = useState<ThreadKind | "">("");
  const [orden, setOrden] = useState<OrdenDeHilos>("active");
  const [tema, setTema] = useState("");
  const [temas, setTemas] = useState<TemaDelForo[]>([]);
  const [threads, setThreads] = useState<ThreadSummary[] | null>(null);
  const [hayMas, setHayMas] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [escribiendo, setEscribiendo] = useState(false);
  const [visitas, setVisitas] = useState<Visitas>({});
  const [failure, setFailure] = useState("");
  const [now, setNow] = useState(0);
  // La lista que se pidió al último: una respuesta lenta de otro filtro no la pisa.
  const pedido = useRef(0);

  const pedir = useCallback((offset: number) => {
    const query = new URLSearchParams({ sort: orden, limit: String(POR_PAGINA), lang: idioma });
    if (offset) query.set("offset", String(offset));
    if (kind) query.set("kind", kind);
    if (sobre) {
      query.set("community", sobre.community);
      query.set("ranking", sobre.ranking);
    } else if (tema) query.set("community", tema);
    return forumApi<ThreadSummary[]>(`threads?${query}`);
  }, [kind, orden, tema, idioma, sobre?.community, sobre?.ranking]);

  const load = useCallback(async () => {
    const mio = ++pedido.current;
    setFailure("");
    try {
      const llegan = await pedir(0);
      if (mio !== pedido.current) return;
      setThreads(llegan);
      setTemas((antes) => temasDe(llegan, antes, pretty, todos.localidad));
      setHayMas(llegan.length === POR_PAGINA);
      setNow(Date.now());
    } catch (err) {
      if (mio !== pedido.current) return;
      setThreads([]);
      setHayMas(false);
      if ((err as ForumProblem).code !== "no_server") setFailure(decir(err));
    }
  }, [pedir, decir, todos.localidad]);

  useEffect(() => { void load(); }, [load, member]);
  useEffect(() => {
    try { setVisitas(leerVisitas(localStorage.getItem(CLAVE_DE_VISITAS))); } catch { /* sin almacenamiento, sin marcas */ }
  }, []);

  async function mas() {
    if (!threads) return;
    const mio = pedido.current;
    setCargandoMas(true);
    try {
      const llegan = await pedir(threads.length);
      if (mio !== pedido.current) return;
      const juntos = sumarHilos(threads, llegan);
      setThreads(juntos);
      setTemas((antes) => temasDe(llegan, antes, pretty, todos.localidad));
      // Un lector anterior no sabe de páginas y repite la primera: ahí se acaba.
      setHayMas(llegan.length === POR_PAGINA && juntos.length > threads.length);
    } catch (err) {
      setFailure(decir(err));
    } finally {
      setCargandoMas(false);
    }
  }

  // El lector ya filtra por tema y ordena; uno anterior no, y aquí se completa.
  const visibles = threads && ordenarHilos(threads.filter((h) => !tema || h.ranking?.community === tema), orden);
  const filtrado = Boolean(kind || tema);

  return (
    <>
      <header className="forum-head jury-head">
        <EmblemaDelJurado size={112} />
        <div>
          <h1>{t.titulo}</h1>
          <p className="lead">{t.entrada}</p>
        </div>
        <ForumDoor />
        <p className="note">
          <Rico frase={t.moderacion} con={{ enlace: (texto) => <Enlace href="/forum/moderation">{texto}</Enlace> }} />
        </p>
      </header>

      {sobre && (
        <p className="talk-about">
          <Rico frase={p.sobre} con={{
            ranking: <Enlace href={`/r/${encodeURIComponent(sobre.community)}/${encodeURIComponent(sobre.ranking)}`}>{sobre.title}</Enlace>,
          }} />{" "}
          <Enlace href="/forum">{p.todo}</Enlace>
        </p>
      )}

      {available && (
        <>
          <nav aria-label={t.filtros.etiqueta} className="forum-kinds">
            <ul className="chips">
              {FILTERS.map((f) => (
                <li key={f}>
                  <button type="button" className={f ? `chip chip-${f}` : "chip"} aria-pressed={kind === f} onClick={() => setKind(f)}>
                    {f === "" ? t.filtros.todo : t.filtros[f]}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="forum-tools" role="group" aria-label={t.lista.herramientas}>
            <label>
              <span>{t.lista.orden}</span>
              <select value={orden} onChange={(e) => setOrden(e.target.value as OrdenDeHilos)}>
                {ORDENES_DE_HILOS.filter((o) => o !== "support" || threads?.some((h) => h.support !== undefined)).map((o) => <option key={o} value={o}>{t.lista.ordenes[o]}</option>)}
              </select>
            </label>
            {!sobre && temas.length > 1 && (
              <label>
                <span>{t.lista.tema}</span>
                <select value={tema} onChange={(e) => setTema(e.target.value)}>
                  <option value="">{t.lista.todos}</option>
                  {temas.map((x) => <option key={x.slug} value={x.slug}>{x.nombre}</option>)}
                </select>
              </label>
            )}
            {member && (
              <button type="button" aria-expanded={escribiendo} aria-controls="abrir-hilo" onClick={() => setEscribiendo(!escribiendo)}>
                {escribiendo ? t.lista.cerrar : t.lista.abrir}
              </button>
            )}
          </div>
          {/* Se esconde sin borrarse: lo que alguien ya escribió sigue ahí al volver a abrirlo. */}
          {member && <div id="abrir-hilo" hidden={!escribiendo}><NewThread onCreated={load} sobre={sobre} /></div>}

          {failure && <p className="sheet-error" role="alert">{failure}</p>}
          {visibles === null ? (
            <p className="note" aria-live="polite">{t.cargandoHilos}</p>
          ) : visibles.length === 0 ? (
            !failure && <p className="note">{filtrado ? t.lista.nadaAqui : <>{t.vacio} {member ? t.vacioDentro : t.vacioFuera}</>}</p>
          ) : (
            <ol className="thread-cards">
              {visibles.map((h) => <ThreadCard key={h.id} hilo={h} now={now} zona={zona} nuevos={nuevosEnHilo(h, visitas)} />)}
            </ol>
          )}
          {hayMas && (
            <p className="comments-more">
              <button type="button" className="secondary" onClick={() => void mas()} disabled={cargandoMas}>
                {cargandoMas ? t.lista.cargando : t.lista.mas}
              </button>
            </p>
          )}
        </>
      )}
    </>
  );
}

function NewThread({ onCreated, sobre }: { onCreated: () => void; sobre?: Sobre }) {
  const ligado = useTextos().permanencia.conversacion.ligado;
  const { revisando } = useTextos().asistente;
  const todos = useTextos().foro;
  const t = todos.nuevo;
  const idioma = useIdioma();
  const decir = useDecir();
  const [kind, setKind] = useState<"discussion" | "ranking_proposal">("discussion");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<number | null>(null);
  const [favorito, setFavorito] = useState("");
  const arte = useFanArt(() => setProblem(""));

  async function publicar(texto: { title: string; text: string }): Promise<number> {
    // Una conversación abierta desde un ranking queda ligada a él; una propuesta de ranking nuevo, no.
    const liga = sobre && kind === "discussion" ? { community: sobre.community, ranking: sobre.ranking, ...(favorito && { backs: favorito }) } : {};
    const thread = await forumApi<{ id: number; posts: { id: number }[] }>("threads", {
      method: "POST", body: { kind, title: texto.title, body: texto.text, lang: idioma, ...liga },
    });
    setTitle("");
    setBody("");
    medir("forum_post");
    setProblem((await arte.subir(thread.posts[0].id)).problema ?? "");
    onCreated();
    return thread.id;
  }
  const asistente = useAsistente({ kind: "ranking", escrito: { title, text: body }, publicar, campo: "hilo-titulo" });
  const conAsistente = asistente.encendido && kind === "ranking_proposal";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setCreated(null);
    const check = checkLength(title, LIMITS.title, todos.campos.titulo, todos.largo)
      || checkLength(body, LIMITS.body, todos.campos.mensaje, todos.largo) || arte.falta();
    setProblem(check);
    if (check) return;
    if (conAsistente) return asistente.enviar();
    setBusy(true);
    try {
      setCreated(await publicar({ title, text: body }));
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="nuevo-hilo">
      <h2 id="nuevo-hilo">{t.titulo}</h2>
      <form onSubmit={submit} className="forum-form" noValidate>
        <fieldset>
          <legend>{t.que}</legend>
          <label className="check"><input type="radio" name="kind" checked={kind === "discussion"}
                 onChange={() => setKind("discussion")} /> {t.conversacion}</label>
          <label className="check"><input type="radio" name="kind" checked={kind === "ranking_proposal"}
                 onChange={() => setKind("ranking_proposal")} /> {t.propuesta}</label>
        </fieldset>
        <label htmlFor="hilo-titulo">{t.campoTitulo}</label>
        <input id="hilo-titulo" value={title} maxLength={LIMITS.title[1]} onChange={(e) => setTitle(e.target.value)}
               placeholder={kind === "ranking_proposal" ? t.ejemplo : ""} />
        <label htmlFor="hilo-mensaje">{t.campoMensaje}</label>
        <textarea id="hilo-mensaje" rows={5} value={body} maxLength={LIMITS.body[1]} onChange={(e) => setBody(e.target.value)} />
        {kind === "ranking_proposal" && (
          <p className="note">{t.nota}</p>
        )}
        {sobre && kind === "discussion" && (
          <ElegirFavorito id="hilo-favorito" candidatos={sobre.candidates ?? []} valor={favorito} onCambio={setFavorito} />
        )}
        {sobre && kind === "discussion" && <p className="note">{ligado}</p>}
        {arte.campo}
        {problem && <p className="sheet-error" role="alert">{problem}</p>}
        {created && (
          <p role="status">
            <Rico frase={t.publicado} con={{ ver: (texto) => <Enlace href={`/forum/thread/${created}`}>{texto}</Enlace> }} />
          </p>
        )}
        <button type="submit" disabled={busy || asistente.ocupado}>{asistente.ocupado ? revisando : busy ? t.publicando : t.publicar}</button>
        {conAsistente && asistente.panel}
      </form>
    </section>
  );
}
