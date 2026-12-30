"use client";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { favoritoVigente, idiomaDelBorrador, PieDePublicar, respuestaGuardada, useBorrador, useEntrada } from "@/components/Borrador";
import BotonDeReporte, { NotaDeReporte } from "@/components/BotonDeReporte";
import { CampoDeRespuesta, ContestaA, Respuestas, useRecorrido } from "@/components/Conversacion";
import { HojaDeCompartir, IconoCompartir } from "@/components/Compartir";
import { MarcaDeEscritura } from "@/components/ComoSeEscribio";
import { useZonaLocal } from "@/components/Fecha";
import { Defiende, ElegirFavorito } from "@/components/Favorito";
import { ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { ConMotivo, ModTools, ReportForm } from "@/components/ForumThread";
import { CuerpoDelMensaje, MarcaDeSancion } from "@/components/EstadoDelMensaje";
import Identidad, { useNombre } from "@/components/Identidad";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { FanArt, useFanArt } from "@/components/Fotos";
import Reacciones from "@/components/Reacciones";
import SeccionEnCamino from "@/components/SeccionEnCamino";
import { useTraducible } from "@/components/Traducible";
import { alPublicar, seComento } from "@/components/Voces";
import {
  juntar, quedan, type Comentario, type PaginaDeComentarios,
} from "@/lib/comentarios";
import { confirmar } from "@/lib/confirmar";
import { armarRamas, contestable } from "@/lib/conversacion";
import { alPintar, enfocarElPrimero } from "@/lib/foco";
import { ago, can, checkLength, LIMITS, shareable, type Candidato } from "@/lib/forum";
import { cue, say } from "@/lib/sound";
import { medir } from "@/components/Medicion";
import { rutaDeComentario, rutaDelHilo } from "@/lib/rutas";

const POR_PAGINA = 20;
/** Lo que se publica en esta sección ya está en su lista: solo lo oyen los demás. */
const DE_AQUI = "comentarios";

/** El comentario más viejo de una página, sin contar el que se trajo por su enlace. */
const ultimaRaiz = (p: PaginaDeComentarios) =>
  p.comments.filter((c) => c.branch == null && c.id !== p.included).at(-1)?.id ?? null;

// Los comentarios de un tema (docs/COMENTARIOS.md), en su propia página.
// Leer no pide wallet; comentar sí. Cada comentario se puede compartir con un
// enlace propio, cuya vista previa es una tarjeta con el comentario. Si el
// servidor no contesta, la sección lo dice y deja volver a intentarlo.
export default function TopicComments({ galaxy, topic, titulo }: {
  galaxy: string; topic: string; titulo: string;
}) {
  const todos = useTextos();
  const t = todos.comentarios;
  const idioma = useIdioma();
  const decir = useDecir();
  const { member } = useForum();
  const [pagina, setPagina] = useState<PaginaDeComentarios | null>(null);
  const [lista, setLista] = useState<Comentario[]>([]);
  const [problema, setProblema] = useState("");
  const [cargandoMas, setCargandoMas] = useState(false);
  const [now, setNow] = useState(0);
  const [contestando, setContestando] = useState<number | null>(null);
  // La respuesta que quedó a medias en otra visita: su campo se abre solo, sin llevarse el foco.
  const [aMedias, setAMedias] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  const pendiente = useRef<number | null>(null);
  const llego = useRef(false);
  const abierto = useRef<number | null>(null);
  abierto.current = contestando;
  // El comentario viejo que trajo el enlace: se vuelve a pedir en cada lectura para no perderlo.
  const enlazado = useRef<number | null>(null);
  // Desde dónde se piden los anteriores. Una conversación que se trajo aparte no lo mueve.
  const [desde, setDesde] = useState<number | null>(null);
  const recorrido = useRecorrido("comment-");
  const { irA } = recorrido;
  const mod = can(member, "moderator");

  const base = `topics/${encodeURIComponent(topic)}/comments`;

  const cargar = useCallback(async () => {
    try {
      // Un enlace a un comentario (#comment-12) llega antes que los comentarios,
      // y el comentario puede ser de una página vieja: se pide también.
      const media = respuestaGuardada(`topic:${galaxy}/${topic}`);
      const pedido = llego.current ? null : Number(/^#comment-(\d{1,12})$/.exec(location.hash)?.[1]) || null;
      // Al entrar con la wallet se vuelve a leer: la respuesta que se escribe no se pierde de vista.
      const traer = pedido ?? (llego.current ? abierto.current ?? enlazado.current : media);
      const p = await forumApi<PaginaDeComentarios>(`${base}?limit=${POR_PAGINA}&lang=${idioma}${traer ? `&include=${traer}` : ""}`);
      if (!llego.current) {
        llego.current = true;
        pendiente.current = pedido;
        enlazado.current = pedido;
        setAMedias(media);
        setContestando(media);
      }
      setPagina(p);
      setDesde(ultimaRaiz(p));
      setLista(p.comments);
      setNow(Date.now());
      setProblema("");
    } catch (err) {
      setProblema(decir(err));
    }
  }, [base, galaxy, topic, idioma, decir]);

  // Al entrar o salir cambia lo que se ve (lo propio, lo oculto para el equipo).
  useEffect(() => { void cargar(); }, [cargar, member]);
  // Una frase dejada al votar (components/MomentoDelFan.tsx) también es un comentario de aquí.
  useEffect(() => {
    return alPublicar(() => void cargar(), DE_AQUI);
  }, [cargar]);

  // La respuesta recién publicada: se lleva a la persona a ella.
  useEffect(() => {
    const c = lista.find((x) => x.id === pendiente.current);
    if (!c) return;
    pendiente.current = null;
    irA(c);
  }, [lista, irA]);

  // Un enlace a la sección (#comments) llega antes que los comentarios: se le lleva en cuanto se pintan.
  const hayPagina = pagina !== null;
  useEffect(() => {
    if (!hayPagina || location.hash !== "#comments") return;
    const ir = () => document.getElementById("comments")?.scrollIntoView({ block: "start" });
    ir();
    // Las gráficas de arriba se dibujan después y lo empujan: se le sigue un momento, hasta que la persona toque algo.
    if (typeof ResizeObserver === "undefined") return;
    const crece = new ResizeObserver(ir);
    crece.observe(document.body);
    const deja = new AbortController();
    const parar = () => { crece.disconnect(); deja.abort(); clearTimeout(reloj); };
    const reloj = setTimeout(parar, 3_000);
    for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(e, parar, { passive: true, signal: deja.signal });
    return parar;
  }, [hayPagina]);

  // Las ramas, de la más nueva a la más vieja por el comentario que las abrió:
  // así las páginas nunca se mueven de lugar cuando alguien contesta.
  const ramas = armarRamas(lista).reverse();

  async function anteriores() {
    if (!desde || !pagina) return;
    setCargandoMas(true);
    try {
      const p = await forumApi<PaginaDeComentarios>(`${base}?limit=${POR_PAGINA}&before=${desde}&lang=${idioma}`);
      setLista((actual) => juntar(actual, p.comments));
      setPagina({ ...pagina, more: p.more });
      setDesde(ultimaRaiz(p) ?? desde);
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setCargandoMas(false);
    }
  }

  if (!pagina) {
    return problema ? (
      <section className="card comments" aria-labelledby="comments">
        <h2 id="comments" tabIndex={-1}>{t.titulo}</h2>
        <p className="sheet-error" role="alert">{problema}</p>
        {problema !== todos.foro.errores.not_found && (
          <p><button type="button" className="secondary" onClick={() => { setProblema(""); void cargar(); }}>{todos.acceso.elegir.otraVez}</button></p>
        )}
      </section>
    ) : <SeccionEnCamino clase="comments" titulo={t.titulo} />;
  }

  const abierta = pagina.open && !pagina.locked && !pagina.hidden;
  const cierre = !pagina.open ? t.despedida : pagina.hidden ? t.ocultos : pagina.locked ? t.cerrados : "";

  const candidatos = pagina.candidates ?? [];
  const clave = `topic:${galaxy}/${topic}`;
  const responde = abierta && Boolean(pagina.replies);
  const comentado = () => seComento({ galaxy, topic, title: titulo, lang: idioma }, DE_AQUI);
  const pintar = (c: Comentario) => (
    <ItemDeComentario
      key={c.id} c={c} now={now} topic={topic} titulo={titulo} onCambio={cargar}
      candidatos={candidatos} reacciona={abierta && Boolean(member) && !c.mine && contestable(c)}
      aQuien={<ContestaA post={c} posts={lista} recorrido={recorrido} />}
      responder={responde && contestable(c) ? () => { setAviso(""); setAMedias(null); setContestando(c.id); } : undefined}
      campo={responde && contestando === c.id && contestable(c) && (
        <CampoDeRespuesta a={c} clave={`${clave}:m${c.id}`} enfocar={aMedias !== c.id} ruta={base} limite={[LIMITS.comment[0], pagina.max_length || LIMITS.comment[1]]} medida="comment_post"
                          candidatos={candidatos}
                          onCancelar={() => setContestando(null)}
                          onListo={(id) => { comentado(); void respondido(id); }} />
      )}
    />
  );
  // Se pide solo la rama donde cayó la respuesta, que puede ser de una página
  // vieja; lo demás que ya se veía se queda.
  async function respondido(id: number) {
    const rama = lista.find((c) => c.id === contestando);
    setContestando(null);
    setAviso(todos.foro.conversacion.publicada);
    pendiente.current = id;
    try {
      const raiz = rama?.branch ?? rama?.id ?? id;
      const p = await forumApi<PaginaDeComentarios>(`${base}?limit=1&before=${raiz + 1}&lang=${idioma}`);
      setLista((actual) => juntar(actual, p.comments));
      setPagina((actual) => actual && { ...actual, count: p.count });
      setNow(Date.now());
    } catch (err) {
      setProblema(decir(err));
    }
  }

  return (
    <section className="card comments" aria-labelledby="comments">
      <header className="comments-head">
        <h2 id="comments" tabIndex={-1}>{t.titulo}</h2>
        {pagina.count > 0 && <span className="comments-count">{t.cuenta(pagina.count)}</span>}
      </header>
      <p className="note">{lista.length ? t.entrada : !cierre ? t.vacia : ""}</p>
      {cierre && <p className="note comments-closed">{cierre}</p>}

      {abierta && (
        <NuevoComentario base={base} clave={clave} candidatos={candidatos} maximo={pagina.max_length || LIMITS.comment[1]}
                         onListo={(c) => { comentado(); setLista((actual) => juntar(actual, [c])); setPagina({ ...pagina, count: pagina.count + 1 }); setNow(Date.now()); }} />
      )}

      <p role="status" className="sr-only">{aviso}</p>
      {lista.length > 0 && (
        <ol className="comment-list branches">
          {ramas.map((rama) => (
            <li key={rama.raiz.id} className="branch-group">
              <ol className="comment-list">{pintar(rama.raiz)}</ol>
              <Respuestas rama={rama} recorrido={recorrido}>{pintar}</Respuestas>
            </li>
          ))}
        </ol>
      )}

      {lista.length > 0 && <NotaDeReporte />}
      {pagina.more && (
        <p className="comments-more">
          <button type="button" className="secondary" onClick={() => void anteriores()} disabled={cargandoMas}>
            {cargandoMas ? t.cargando : t.anteriores}
          </button>
        </p>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {mod && pagina.thread_id && (
        <p className="note"><Enlace href={rutaDelHilo(pagina.thread_id)}>{t.moderar}</Enlace></p>
      )}
    </section>
  );
}

/** El campo para comentar un tema. Está en su página y en la hoja del Jury Room de la barra. */
export function NuevoComentario({ base, clave, maximo, candidatos, defiende, rotulo, onListo, children }: {
  base: string; clave: string; maximo: number; candidatos: readonly Candidato[];
  /** A quién se propone defender. Lo que la persona elija manda. */
  defiende?: string | null;
  /** Otro nombre para el campo. */
  rotulo?: string;
  onListo: (c: Comentario) => void;
  /** Otros botones, junto al de publicar. */
  children?: ReactNode;
}) {
  const todos = useTextos();
  const t = todos.comentarios;
  const idioma = useIdioma();
  const decir = useDecir();
  const id = useId();
  const borrador = useBorrador(clave);
  const entrada = useEntrada();
  const { texto } = borrador.valor;
  // ?defend=saturn: llega invitado a defender a su favorito, que ya viene elegido. Lo que él elija aquí manda.
  const enLaDireccion = useSearchParams().get("defend");
  const invitado = defiende ?? enLaDireccion ?? undefined;
  const favorito = favoritoVigente({ ...borrador.valor, favorito: borrador.valor.favorito ?? invitado }, candidatos);
  const [problema, setProblema] = useState("");
  const [aviso, setAviso] = useState("");
  const [busy, setBusy] = useState(false);
  const restan = quedan(texto, maximo);
  // Al lector de pantalla no se le dice el contador en cada tecla (el campo ya lo lleva en su
  // descripción): solo el momento en que se pasa del tope. Con la tecla siguiente se calla.
  const [pasado, setPasado] = useState("");
  const restaban = useRef(restan);
  useEffect(() => {
    setPasado(restan < 0 && restaban.current >= 0 ? t.quedan(restan) : "");
    restaban.current = restan;
  }, [restan]);
  const arte = useFanArt(() => setProblema(""));

  async function mandar(event: FormEvent) {
    event.preventDefault();
    const revision = checkLength(texto, [LIMITS.comment[0], maximo], todos.foro.campos.comentario, todos.foro.largo) || arte.falta();
    setProblema(revision);
    setAviso("");
    if (revision) return;
    if (!entrada.dentro) return entrada.entrar();
    setBusy(true);
    try {
      const nuevo = await forumApi<Comentario>(base, { method: "POST", body: { body: texto, lang: idiomaDelBorrador(borrador.valor, idioma), ...(favorito && { backs: favorito }), ...(borrador.valor.escritura && { written: borrador.valor.escritura }) } });
      borrador.limpiar();
      medir("comment_post");
      setAviso(t.publicado);
      say("chico");
      const { imagen, problema: sinImagen } = await arte.subir(nuevo.id);
      setProblema(sinImagen ?? "");
      onListo({ ...nuevo, image: imagen });
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="forum-form comment-form" onSubmit={mandar} noValidate>
      <label htmlFor={`${id}-texto`}><strong>{rotulo ?? t.campo}</strong></label>
      <textarea
        id={`${id}-texto`} rows={3} value={texto} maxLength={maximo + 200}
        aria-describedby={`${id}-ayuda ${id}-quedan`} onChange={(e) => borrador.cambiar({ texto: e.target.value })}
      />
      <p className="comment-form-help">
        <span id={`${id}-ayuda`} className="note">{t.ayuda(maximo)}</span>
        <span id={`${id}-quedan`} className={restan < 0 ? "comment-left is-over" : "comment-left"}>
          {t.quedan(restan)}
        </span>
        <span className="sr-only" role="status">{pasado}</span>
      </p>
      <ElegirFavorito id={`${id}-favorito`} candidatos={candidatos} valor={favorito} onCambio={(favorito) => borrador.cambiar({ favorito })} />
      {arte.campo}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      <PieDePublicar entrada={entrada} borrador={borrador} ocupado={busy} publicar={t.publicar} publicando={t.publicando}>
        {children}
        <p role="status" className="note">{aviso}</p>
      </PieDePublicar>
    </form>
  );
}

function ItemDeComentario({ c, now, topic, titulo, candidatos, reacciona, aQuien, responder, campo, onCambio }: {
  c: Comentario; now: number; topic: string; titulo: string;
  candidatos: readonly Candidato[]; reacciona: boolean;
  aQuien: ReactNode;
  /** Abre el campo para contestarle; sin él, no se puede. */
  responder?: () => void;
  campo: ReactNode;
  onCambio: () => unknown;
}) {
  const { member } = useForum();
  const todos = useTextos();
  const t = todos.comentarios;
  const h = todos.foro.hilo;
  const zona = useZonaLocal();
  const decir = useDecir();
  const mod = can(member, "moderator");
  const nombre = useNombre(c.author);
  const traducible = useTraducible("post", c.id, c.lang);
  const [reportando, setReportando] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [nota, setNota] = useState("");
  const destino = rutaDeComentario(topic, c.id);
  // Plegado por una falta, en espera o retirado: no se comparte (escalera de alcance).
  const publico = shareable(c);

  /** El foco se queda aquí cuando lo que se tocó ya no está; sin el comentario, en el título de la sección. */
  const alComentario = () => alPintar(() => enfocarElPrimero(document.getElementById(`comment-${c.id}`), document.getElementById("comments")));

  async function retirar() {
    if (!(await confirmar({ accion: h.retirar, texto: h.confirmarRetiro }))) return;
    try {
      await forumApi(`posts/${c.id}`, { method: "DELETE" });
      await onCambio();
      alComentario(); // el botón se fue con el texto, o el comentario entero
    } catch (err) {
      setNota(decir(err));
    }
  }

  return (
    <li className={c.hidden ? "comment is-hidden" : "comment"} id={`comment-${c.id}`} tabIndex={-1}>
      <p className="post-meta">
        <Identidad address={c.author} enlaza />
        {c.author_role !== "fan" && <span className="role">{todos.foro.roles[c.author_role]}</span>}
        <MarcaDeSancion post={c} />
        {c.mine && <span className="tag-you">{todos.foro.conversacion.tu}</span>}
        <span>{now ? ago(c.created_at, now, todos, zona) : ""}</span>
        {aQuien}
        <Defiende post={c} candidatos={candidatos} />
        <MarcaDeEscritura de={c.written} />
      </p>
      {c.removed ? (
        <p className="note">{todos.foro.estado.retirado}</p>
      ) : c.deleted ? (
        <p className="note">{h.retirado}</p>
      ) : c.hidden && !mod ? (
        <p className="note">{h.ocultoRevision}</p>
      ) : (
        <div className="post-body">
          {c.hidden && <p className="note">{h.ocultoMod(c.hidden_reason ?? "")}</p>}
          <CuerpoDelMensaje post={c}>
            <div lang={traducible.lang}>
              {(traducible.texto ?? c.body).split(/\n{2,}/).map((parrafo, i) => <p key={i}>{parrafo}</p>)}
            </div>
            {!c.hidden && traducible.controles && <p className="post-meta">{traducible.controles}</p>}
            <FanArt post={c} onChange={onCambio} />
          </CuerpoDelMensaje>
        </div>
      )}
      {!c.deleted && (
        <div className="post-actions">
          {responder && !campo && (
            <button type="button" className="link-button reply-button" onClick={responder}>
              {todos.foro.conversacion.responder}<span className="sr-only"> ({nombre})</span>
            </button>
          )}
          {publico && (
            <button type="button" className="link-button comment-share" aria-haspopup="dialog"
                    onClick={() => { cue("tap"); setCompartiendo(true); }}>
              <IconoCompartir />{t.compartir}<span className="sr-only"> {t.compartirQue}</span>
            </button>
          )}
          {publico && <Enlace href={destino} className="link-button">{t.enlace}</Enlace>}
          {c.mine && <button type="button" className="link-button" onClick={retirar}>{h.retirar}</button>}
          {member && !c.mine && !reportando && (
            <ConMotivo onClick={() => setReportando(true)} />
          )}
          {!c.mine && !c.hidden && <BotonDeReporte que={{ kind: "post", id: c.id }} sobre={nombre} />}
          {mod && (c.open_reports ?? 0) > 0 && <span className="note">{h.sinRevisar(c.open_reports ?? 0)}</span>}
          {mod && <ModTools kind="post" targetId={c.id} hidden={c.hidden} reported={(c.open_reports ?? 0) > 0}
                            folded={c.folded} pending={c.pending} fan={c.author_role === "fan"} onDone={onCambio} />}
          <Reacciones post={c} puede={reacciona} />
        </div>
      )}
      {reportando && (
        <ReportForm kind="post" targetId={c.id} onClose={(msg) => { setReportando(false); setNota(msg); alComentario(); void onCambio(); }} />
      )}
      {nota && <p role="status" className="note">{nota}</p>}
      {campo}
      {publico && (
        <HojaDeCompartir abierta={compartiendo} destino={destino} texto={t.textoCompartido(titulo)}
                         sobre={t.sobre(titulo)} onClose={() => setCompartiendo(false)} />
      )}
    </li>
  );
}
