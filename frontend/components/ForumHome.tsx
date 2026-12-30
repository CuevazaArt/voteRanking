"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAsistente } from "@/components/AsistenteDePropuestas";
import { favoritoVigente, hayBorrador, idiomaDelBorrador, PieDePublicar, Reglas, useBorrador, useEntrada } from "@/components/Borrador";
import { useFanArt } from "@/components/Fotos";
import { ElegirFavorito } from "@/components/Favorito";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import Puerta from "@/components/Puerta";
import Rico from "@/components/Rico";
import TarjetaDeDuelo, { useDuelo } from "@/components/Duelo";
import ThreadCard, { EmblemaDelJurado } from "@/components/ThreadCard";
import {
  CLAVE_DE_VISITAS, leerVisitas, nuevosEnHilo, ordenarHilos, ORDENES_DE_HILOS, sumarHilos, temasDe,
  type OrdenDeHilos, type TemaDelForo, type Visitas,
} from "@/lib/conversacion";
import { pretty } from "@/lib/explorer";
import { checkLength, LIMITS, type Candidato, type ThreadKind, type ThreadSummary } from "@/lib/forum";
import { medir } from "@/components/Medicion";
import { rutaDelHilo, rutaDelTema } from "@/lib/rutas";
import { say } from "@/lib/sound";

// Los comentarios de cada tema salen con una sola tarjeta, que lleva a su página (docs/COMENTARIOS.md).
const FILTERS: (ThreadKind | "")[] = ["", "discussion", "comments", "proposal", "topic_proposal"];
const POR_PAGINA = 24;

/** El tema del que se quiere conversar, cuando se llega al foro desde su página. */
export type Sobre = { galaxy: string; topic: string; title: string; candidates?: Candidato[] };

// La portada del foro: los hilos como tarjetas, con filtros, orden y un
// formulario para abrir uno. Con `sobre`, solo los hilos de ese tema, y el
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
  // Solo lo que nadie ha contestado. `sabeEsperar`: el lector sabe decirlo; uno anterior no.
  const [espera, setEspera] = useState(false);
  const [sabeEsperar, setSabeEsperar] = useState(false);
  const [temas, setTemas] = useState<TemaDelForo[]>([]);
  const [threads, setThreads] = useState<ThreadSummary[] | null>(null);
  const [hayMas, setHayMas] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [escribiendo, setEscribiendo] = useState(false);
  const [filtrando, setFiltrando] = useState(false);
  const [visitas, setVisitas] = useState<Visitas>({});
  const [failure, setFailure] = useState("");
  const [now, setNow] = useState(0);
  // La lista que se pidió al último: una respuesta lenta de otro filtro no la pisa.
  const pedido = useRef(0);

  const pedir = useCallback((offset: number) => {
    const query = new URLSearchParams({ sort: orden, limit: String(POR_PAGINA), lang: idioma, comments: "1" });
    if (espera) query.set("waiting", "1");
    if (offset) query.set("offset", String(offset));
    if (kind) query.set("kind", kind);
    if (sobre) {
      query.set("galaxy", sobre.galaxy);
      query.set("topic", sobre.topic);
    } else if (tema) query.set("galaxy", tema);
    return forumApi<ThreadSummary[]>(`threads?${query}`);
  }, [kind, orden, tema, espera, idioma, sobre?.galaxy, sobre?.topic]);

  const load = useCallback(async () => {
    const mio = ++pedido.current;
    setFailure("");
    try {
      const llegan = await pedir(0);
      if (mio !== pedido.current) return;
      setThreads(llegan);
      if (llegan.some((h) => h.waiting !== undefined)) setSabeEsperar(true);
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
  // Lo que quedó a medias en otra visita se encuentra abierto.
  const clave = sobre ? `abrir:${sobre.galaxy}/${sobre.topic}` : "abrir";
  useEffect(() => { if (hayBorrador(clave)) setEscribiendo(true); }, [clave]);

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
  const visibles = threads && ordenarHilos(threads.filter((h) => !tema || h.topic?.galaxy === tema), orden);
  const filtrado = Boolean(kind || tema || espera);
  const duelo = useDuelo();
  const fijados = sobre ? [] : [duelo?.current, duelo?.last].filter((d) => d != null);
  // Lo que ya está fijado arriba no se repite en la lista; con un filtro puesto, sí sale.
  const enLista = visibles && (filtrado ? visibles : visibles.filter((h) => !fijados.some((d) => d.thread_id === h.id)));

  return (
    <>
      <header className="forum-head jury-head">
        <EmblemaDelJurado size={72} />
        <div>
          <h1>{t.titulo}</h1>
          <p className="lead">{t.corta}</p>
        </div>
        <div className="jury-acciones">
          {available && (
            <button type="button" className="forum-open" aria-expanded={escribiendo} aria-controls="abrir-hilo" onClick={() => setEscribiendo(!escribiendo)}>
              {escribiendo ? t.lista.cerrar : t.lista.abrir}
            </button>
          )}
          <ForumDoor corta />
        </div>
      </header>

      {sobre && (
        <p className="talk-about">
          <Rico frase={p.sobre} con={{
            topic: <Enlace href={rutaDelTema(sobre.topic)}>{sobre.title}</Enlace>,
          }} />{" "}
          <Enlace href="/jury-room">{p.todo}</Enlace>
        </p>
      )}

      {available && (
        <>
          {/* Se esconde sin borrarse: lo que alguien ya escribió sigue ahí al volver a abrirlo. */}
          <div id="abrir-hilo" hidden={!escribiendo}><NewThread onCreated={load} sobre={sobre} clave={clave} /></div>
          {fijados.map((d) => <TarjetaDeDuelo key={d.id} duelo={d} />)}
          <Puerta id="house-rules" titulo={t.reglas.titulo} nota={t.reglas.nota}>
            <Reglas />
            <p className="note">
              <Rico frase={t.moderacion} con={{ enlace: (texto) => <Enlace href="/jury-room/moderation">{texto}</Enlace> }} />
            </p>
          </Puerta>
          {/* Un botón y qué se está viendo; los filtros, al abrirlo (docs/PUERTAS.md). */}
          <div className="forum-filtro">
            <button type="button" className="secondary" aria-expanded={filtrando} aria-controls="filtros-del-foro" aria-describedby="filtro-puesto"
                    onClick={() => setFiltrando(!filtrando)}>
              <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden="true" focusable="false">
                <path fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" d="M3 5h14M6 10h8M8.5 15h3" />
              </svg>
              {t.lista.filtrar}
            </button>
            <span id="filtro-puesto">
              {[espera && t.lista.espera, kind ? t.filtros[kind] : t.filtros.todo, tema && (temas.find((x) => x.slug === tema)?.nombre ?? tema), t.lista.ordenes[orden]]
                .filter(Boolean).join(todos.comun.punto)}
            </span>
          </div>
          <div id="filtros-del-foro" hidden={!filtrando}>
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
            {sabeEsperar && (
              <button type="button" className="chip chip-waiting" aria-pressed={espera} onClick={() => setEspera(!espera)}>
                {t.lista.espera}
              </button>
            )}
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
          </div>
          </div>

          {failure && <p className="sheet-error" role="alert">{failure}</p>}
          {enLista === null ? (
            <p className="note" aria-live="polite">{t.cargandoHilos}</p>
          ) : enLista.length === 0 ? (
            !failure && !(fijados.length && !filtrado) && (filtrado ? (
              <p className="note">{espera ? t.lista.nadieEspera : t.lista.nadaAqui}</p>
            ) : (
              <div className="forum-vacio">
                <svg viewBox="0 0 24 24" width={34} height={34} aria-hidden="true" focusable="false">
                  <path fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" d="M3 4h18v13h-8l-4 4v-4H3z" />
                </svg>
                <p><strong>{t.vacio}</strong> <span>{t.vacioDentro}</span></p>
              </div>
            ))
          ) : (
            <ol className="thread-cards">
              {enLista.map((h) => <ThreadCard key={h.id} hilo={h} now={now} zona={zona} nuevos={nuevosEnHilo(h, visitas)} porInicio={orden === "new"} />)}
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

function NewThread({ onCreated, sobre, clave }: { onCreated: () => void; sobre?: Sobre; clave: string }) {
  const ligado = useTextos().permanencia.conversacion.ligado;
  const { revisando } = useTextos().asistente;
  const todos = useTextos().foro;
  const t = todos.nuevo;
  const idioma = useIdioma();
  const decir = useDecir();
  const borrador = useBorrador(clave);
  const entrada = useEntrada();
  const { titulo: title = "", texto: body, tipo: kind = "discussion" } = borrador.valor;
  const favorito = favoritoVigente(borrador.valor, sobre?.candidates ?? []);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<number | null>(null);
  const arte = useFanArt(() => setProblem(""));

  async function publicar(texto: { title: string; text: string }): Promise<number> {
    // Una conversación abierta desde un tema queda ligada a él; una propuesta de tema nuevo, no.
    const liga = sobre && kind === "discussion" ? { galaxy: sobre.galaxy, topic: sobre.topic, ...(favorito && { backs: favorito }) } : {};
    const thread = await forumApi<{ id: number; posts: { id: number }[] }>("threads", {
      method: "POST", body: { kind, title: texto.title, body: texto.text, lang: idiomaDelBorrador(borrador.valor, idioma), ...liga, ...(borrador.valor.escritura && { written: borrador.valor.escritura }) },
    });
    borrador.limpiar();
    medir("forum_post");
    say("chico");
    setProblem((await arte.subir(thread.posts[0].id)).problema ?? "");
    onCreated();
    return thread.id;
  }
  const asistente = useAsistente({ kind: "topic", escrito: { title, text: body }, publicar, campo: "hilo-titulo" });
  const conAsistente = asistente.encendido && kind === "topic_proposal";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setCreated(null);
    const check = checkLength(title, LIMITS.title, todos.campos.titulo, todos.largo)
      || checkLength(body, LIMITS.body, todos.campos.mensaje, todos.largo) || arte.falta();
    setProblem(check);
    if (check) return;
    if (!entrada.dentro) return entrada.entrar();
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
                 onChange={() => borrador.cambiar({ tipo: "discussion" })} /> {t.conversacion}</label>
          <label className="check"><input type="radio" name="kind" checked={kind === "topic_proposal"}
                 onChange={() => borrador.cambiar({ tipo: "topic_proposal" })} /> {t.propuesta}</label>
        </fieldset>
        <label htmlFor="hilo-titulo">{t.campoTitulo}</label>
        <input id="hilo-titulo" value={title} maxLength={LIMITS.title[1]} onChange={(e) => borrador.cambiar({ titulo: e.target.value })}
               placeholder={kind === "topic_proposal" ? t.ejemplo : ""} />
        <label htmlFor="hilo-mensaje">{t.campoMensaje}</label>
        <textarea id="hilo-mensaje" rows={5} value={body} maxLength={LIMITS.body[1]} onChange={(e) => borrador.cambiar({ texto: e.target.value })} />
        {kind === "topic_proposal" && (
          <p className="note">{t.nota}</p>
        )}
        {sobre && kind === "discussion" && (
          <ElegirFavorito id="hilo-favorito" candidatos={sobre.candidates ?? []} valor={favorito} onCambio={(favorito) => borrador.cambiar({ favorito })} />
        )}
        {sobre && kind === "discussion" && <p className="note">{ligado}</p>}
        {arte.campo}
        {problem && <p className="sheet-error" role="alert">{problem}</p>}
        {created && (
          <p role="status">
            <Rico frase={t.publicado} con={{ ver: (texto) => <Enlace href={rutaDelHilo(created)}>{texto}</Enlace> }} />
          </p>
        )}
        <PieDePublicar entrada={entrada} borrador={borrador} ocupado={busy || asistente.ocupado}
                       publicar={t.publicar} publicando={asistente.ocupado ? revisando : t.publicando} />
        {conAsistente && asistente.panel}
      </form>
    </section>
  );
}
