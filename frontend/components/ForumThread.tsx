"use client";
import { useZonaLocal } from "@/components/Fecha";
import {
  useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode,
} from "react";
import { favoritoVigente, idiomaDelBorrador, PieDePublicar, respuestaGuardada, useBorrador, useEntrada } from "@/components/Borrador";
import BotonDeReporte, { NotaDeReporte } from "@/components/BotonDeReporte";
import { CampoDeRespuesta, ContestaA, Respuestas, useRecorrido, type Recorrido } from "@/components/Conversacion";
import { MarcaDeEscritura } from "@/components/ComoSeEscribio";
import { Bandos, colorDelFavorito, Defiende, ElegirFavorito } from "@/components/Favorito";
import TarjetaDeDuelo from "@/components/Duelo";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import Identidad, { useNombre } from "@/components/Identidad";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { FanArt, useFanArt } from "@/components/Fotos";
import Reacciones from "@/components/Reacciones";
import { seComento } from "@/components/Voces";
import { colorDelHilo, DibujoDelHilo } from "@/components/ThreadCard";
import { useTraducible } from "@/components/Traducible";
import {
  admiteRespuestas, anotarVisita, armarRamas, CLAVE_DE_VISITAS, contestable, leerVisitas, nuevosDesde, ordenarRamas,
  ORDENES_DE_RAMAS, type OrdenDeRamas,
} from "@/lib/conversacion";
import { confirmar } from "@/lib/confirmar";
import { alPintar } from "@/lib/foco";
import {
  ago, can, checkLength, LIMITS, REMOVAL_CATEGORIES, REPORT_REASONS, type Candidato, type Post, type Thread,
} from "@/lib/forum";
import { medir } from "@/components/Medicion";
import { useWallet } from "@/components/WalletProvider";
import { CuerpoDelMensaje, MarcaDeSancion } from "@/components/EstadoDelMensaje";
import { rutaDelTema } from "@/lib/rutas";
import { say } from "@/lib/sound";

const SIN_NUEVOS: ReadonlySet<number> = new Set();

/** Lo que había leído esta persona antes de esta visita, y anota la de ahora.
 * Dentro de la misma pestaña se conserva lo de antes, para que recargar no
 * borre las marcas de "Nuevo". Todo se queda en este navegador. */
function visitar(thread: Thread): number | null {
  const deAntes = `${CLAVE_DE_VISITAS}:${thread.id}`;
  try {
    const visitas = leerVisitas(localStorage.getItem(CLAVE_DE_VISITAS));
    const guardado = sessionStorage.getItem(deAntes);
    const antes = guardado !== null ? Number(guardado) || null : visitas[thread.id]?.hasta ?? null;
    if (guardado === null) sessionStorage.setItem(deAntes, String(antes ?? 0));
    localStorage.setItem(CLAVE_DE_VISITAS, JSON.stringify(
      anotarVisita(visitas, thread.id, thread.posts, thread.post_count, Date.now()),
    ));
    return antes;
  } catch {
    return null; // Sin almacenamiento no hay marcas, y el hilo se lee igual.
  }
}

// Un hilo y su conversación, en ramas (docs/FORO_Y_CICLO.md, sección 8). Los
// moderadores ven lo oculto y pueden actuar.
export default function ForumThread({ id }: { id: number }) {
  const { member, available } = useForum();
  const todos = useTextos();
  const F = todos.foro;
  const t = F.hilo;
  const c = F.conversacion;
  const decir = useDecir();
  const idioma = useIdioma();
  const [thread, setThread] = useState<Thread | null>(null);
  const [missing, setMissing] = useState("");
  const [now, setNow] = useState(0);
  const [orden, setOrden] = useState<OrdenDeRamas>("viejas");
  const [nuevos, setNuevos] = useState<number[]>([]);
  const [paso, setPaso] = useState(0); // cuántos de los nuevos ya se recorrieron
  const [contestando, setContestando] = useState<number | null>(null);
  // La respuesta que quedó a medias en otra visita: su campo se abre solo, sin llevarse el foco.
  const [aMedias, setAMedias] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  // undefined: todavía no se sabe; null: es la primera visita.
  const antes = useRef<number | null | undefined>(undefined);
  // El mensaje al que hay que llegar en cuanto esté pintado.
  const pendiente = useRef<number | null>(null);
  const recorrido = useRecorrido("m");
  const { irA } = recorrido;
  const mod = can(member, "moderator");
  const titulo = useTraducible("thread", id, thread?.lang);

  const load = useCallback(async () => {
    try {
      const llega = await forumApi<Thread>(`threads/${id}?lang=${idioma}`);
      const previo = visitar(llega);
      if (antes.current === undefined) {
        antes.current = previo;
        // Un enlace a un mensaje (#m12): los mensajes llegan después que la página.
        pendiente.current = Number(/^#m(\d{1,12})$/.exec(location.hash)?.[1]) || null;
        const media = respuestaGuardada(`hilo:${id}`);
        setAMedias(media);
        setContestando(media);
      }
      setThread(llega);
      setNuevos(nuevosDesde(llega.posts, antes.current));
      setNow(Date.now());
    } catch (err) {
      const p = err as ForumProblem;
      setMissing(p.code === "no_server" ? "" : decir(err));
    }
  }, [id, idioma, decir]);

  useEffect(() => { void load(); }, [load, member]);
  useEffect(() => {
    const post = thread?.posts.find((p) => p.id === pendiente.current);
    if (!post) return;
    pendiente.current = null;
    irA(post);
  }, [thread, irA]);

  const marcados = useMemo(() => (nuevos.length ? new Set(nuevos) : SIN_NUEVOS), [nuevos]);

  if (!available) return <><h1>{F.titulo}</h1><ForumDoor /></>;
  if (missing) return <><h1>{t.noDisponible}</h1><p>{missing}</p><p><Enlace href="/jury-room">{t.volver}</Enlace></p></>;
  if (!thread) return <p className="note" aria-live="polite">{t.cargando}</p>;

  // El primer mensaje presenta el tema. En la sección de comentarios de un
  // tema (que el equipo abre aquí para moderar) no hay uno que presente.
  const presenta = thread.kind === "comments" ? null : thread.posts[0] ?? null;
  const ramas = ordenarRamas(armarRamas(presenta ? thread.posts.slice(1) : thread.posts), orden);
  const conRespuestas = ramas.filter((x) => x.respuestas.length > 0).map((x) => x.raiz.id);
  const todoPlegado = conRespuestas.length > 0 && conRespuestas.every((x) => recorrido.plegadas.has(x));
  const abierto = !thread.hidden && !thread.locked;
  const candidatos = thread.candidates ?? [];
  // Un lector anterior no sabe de reacciones: tampoco se ofrece ordenar por ellas.
  const ordenes = ORDENES_DE_RAMAS.filter((o) => o !== "apoyadas" || thread.posts.some((p) => p.support !== undefined));
  const responde = abierto && admiteRespuestas(thread.posts);

  function siguienteNuevo() {
    // Se recorren en el orden en que se ven, no en el que llegaron.
    const enPantalla = [...(presenta ? [presenta] : []), ...ramas.flatMap((x) => [x.raiz, ...x.respuestas])]
      .filter((p) => marcados.has(p.id));
    if (!enPantalla.length) return;
    irA(enPantalla[paso % enPantalla.length]);
    setPaso((paso % enPantalla.length) + 1);
  }

  async function publicada(nuevo: number) {
    setContestando(null);
    setAviso(c.publicada);
    pendiente.current = nuevo;
    // Hablar de un tema también es tocarlo: queda cargado en la barra. Las propuestas todavía no se votan.
    const de = thread?.kind === "discussion" || thread?.kind === "comments" ? thread.topic : null;
    if (de) seComento({ galaxy: de.galaxy, topic: de.slug, title: de.title, lang: idioma });
    await load();
  }

  const pintar = (post: Post, extra: { presenta?: boolean } = {}) => (
    <PostItem
      key={post.id} post={post} now={now} thread={thread} presenta={Boolean(extra.presenta)} onChange={load}
      nuevo={marcados.has(post.id)} recorrido={recorrido}
      reacciona={abierto && Boolean(member) && !post.mine && contestable(post)}
      responder={responde && !extra.presenta && contestable(post) ? () => { setAviso(""); setAMedias(null); setContestando(post.id); } : undefined}
      campo={responde && contestando === post.id && contestable(post) && (
        <CampoDeRespuesta a={post} clave={`hilo:${thread.id}:m${post.id}`} enfocar={aMedias !== post.id} ruta={`threads/${thread.id}/posts`} limite={LIMITS.body} medida="forum_post" candidatos={candidatos}
                          onListo={(n) => void publicada(n)} onCancelar={() => setContestando(null)} />
      )}
    />
  );

  return (
    <>
      <nav aria-label={t.migas} className="breadcrumb">
        <ol>
          <li><Enlace href="/jury-room">{F.titulo}</Enlace></li>
          {thread.topic && (
            <li><Enlace href={rutaDelTema(thread.topic.slug)}>
              {thread.topic.title}</Enlace></li>
          )}
          <li aria-current="page">{F.tipos[thread.kind]}</li>
        </ol>
      </nav>
      <div className="thread-open" style={{ "--accent": colorDelHilo(thread) } as CSSProperties}>
        <header className="thread-head">
          <span className="thread-face"><DibujoDelHilo hilo={thread} size={88} /></span>
          <div>
            <h1 className="thread-h1" lang={titulo.lang}>{titulo.texto ?? thread.title}</h1>
            {titulo.controles && <p className="thread-meta">{titulo.controles}</p>}
            <p className="thread-meta">
              <span className={`kind kind-${thread.kind}`}>{F.tipos[thread.kind]}</span>
              {thread.proposal && <span>{t.postulacion(todos.ciclo.estados[thread.proposal.status])}</span>}
              {thread.locked && <span>{t.cerrado}</span>}
              {thread.hidden && <span>{t.oculto(thread.hidden_reason ?? "")}</span>}
            </p>
            {mod && <ModTools kind="thread" targetId={thread.id} hidden={thread.hidden} locked={thread.locked} onDone={load} />}
          </div>
        </header>
        {presenta && <ol className="posts">{pintar(presenta, { presenta: true })}</ol>}
        {thread.duel && <TarjetaDeDuelo duelo={thread.duel} enHilo />}
        <Bandos posts={thread.posts} candidatos={candidatos} />
      </div>

      <div className="thread-tools" role="group" aria-label={c.herramientas}>
        <span className="thread-total">{c.mensajes(thread.posts.length)}</span>
        {nuevos.length > 0 && (
          <button type="button" className="thread-jump" onClick={siguienteNuevo}>
            {paso === 0 ? c.irANuevo(nuevos.length) : c.siguienteNuevo((paso % nuevos.length) + 1, nuevos.length)}
          </button>
        )}
        {ramas.length > 1 && (
          <label>
            <span className="sr-only">{c.orden}</span>
            <select value={orden} onChange={(e) => { setOrden(e.target.value as OrdenDeRamas); setPaso(0); }}>
              {ordenes.map((o) => <option key={o} value={o}>{c.ordenes[o]}</option>)}
            </select>
          </label>
        )}
        {conRespuestas.length > 1 && (
          <button type="button" className="link-button"
                  onClick={() => recorrido.setPlegadas(todoPlegado ? new Set() : new Set(conRespuestas))}>
            {todoPlegado ? c.desplegarTodo : c.plegarTodo}
          </button>
        )}
        {abierto && <a className="thread-answer" href="#respuesta">{c.responderAlHilo}</a>}
      </div>
      <p role="status" className="sr-only">{aviso}</p>

      {ramas.length > 0 && (
        <ol className="posts branches">
          {ramas.map((rama) => (
            <li key={rama.raiz.id} className="branch-group" style={{ "--accent": rama.raiz.backs ? colorDelFavorito(rama.raiz.backs, candidatos) : colorDelHilo(thread) } as CSSProperties}>
              <ol className="posts">{pintar(rama.raiz)}</ol>
              <Respuestas rama={rama} recorrido={recorrido}>{(post) => pintar(post)}</Respuestas>
            </li>
          ))}
        </ol>
      )}

      <NotaDeReporte />

      {thread.hidden ? (
        <p className="note">{t.notaOculto}</p>
      ) : thread.locked ? (
        <p className="note">{t.notaCerrado}</p>
      ) : (
        <Reply threadId={thread.id} candidatos={candidatos} onSent={(n) => void publicada(n)} />
      )}
    </>
  );
}

function PostItem({ post, presenta, now, thread, nuevo, recorrido, reacciona, responder, campo, onChange }: {
  post: Post;
  /** Es el mensaje que presenta el hilo. */
  presenta: boolean;
  now: number; thread: Thread; nuevo: boolean; recorrido: Recorrido; reacciona: boolean;
  /** Abre el campo para contestarle; sin él, no se puede. */
  responder?: () => void;
  campo: ReactNode;
  onChange: () => unknown;
}) {
  const { member } = useForum();
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.foro.hilo;
  const c = todos.foro.conversacion;
  const decir = useDecir();
  const mod = can(member, "moderator");
  const nombre = useNombre(post.author);
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState("");
  const traducible = useTraducible("post", post.id, post.lang);

  /** El foco se queda en este mensaje cuando lo que se tocó ya no está. */
  const alMensaje = () => alPintar(() => document.getElementById(`m${post.id}`)?.focus());

  async function withdraw() {
    if (!(await confirmar({ accion: t.retirar, texto: t.confirmarRetiro }))) return;
    try {
      await forumApi(`posts/${post.id}`, { method: "DELETE" });
      await onChange();
      alMensaje(); // el botón se fue con el texto
    } catch (err) {
      setNote(decir(err));
    }
  }

  return (
    <li className={`post${post.hidden ? " is-hidden" : ""}${nuevo ? " is-new" : ""}`} id={`m${post.id}`} tabIndex={-1}>
      <p className="post-meta">
        <Identidad address={post.author} enlaza />
        {post.mine && <span className="tag-you">{c.tu}</span>}
        {/* Quien abrió el hilo: se reconoce en medio de una conversación larga. */}
        {!presenta && !post.mine && thread.kind !== "comments" && post.author === thread.author && <span className="tag-author">{c.autor}</span>}
        {post.author_role !== "fan" && <span className="role">{todos.foro.roles[post.author_role]}</span>}
        <MarcaDeSancion post={post} />
        <span>{(presenta ? t.abrio : thread.kind === "comments" && post.reply_to == null ? t.comento : t.respondio)(ago(post.created_at, now, todos, zona))}</span>
        <ContestaA post={post} posts={thread.posts} recorrido={recorrido} />
        {nuevo && <span className="tag-new">{c.nuevo}</span>}
        <Defiende post={post} candidatos={thread.candidates ?? []} />
        <MarcaDeEscritura de={post.written} />
      </p>
      {post.removed ? (
        <p className="note">{todos.foro.estado.retirado}</p>
      ) : post.deleted ? (
        <p className="note">{t.retirado}</p>
      ) : post.hidden && !mod ? (
        <p className="note">{t.ocultoRevision}</p>
      ) : (
        <div className="post-body">
          {post.hidden && <p className="note">{t.ocultoMod(post.hidden_reason ?? "")}</p>}
          <CuerpoDelMensaje post={post}>
            <div lang={traducible.lang}>
              {(traducible.texto ?? post.body).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
            </div>
            {!post.hidden && traducible.controles && <p className="post-meta">{traducible.controles}</p>}
            <FanArt post={post} onChange={onChange} />
          </CuerpoDelMensaje>
        </div>
      )}
      {!post.deleted && (
        <div className="post-actions">
          {responder && !campo && (
            <button type="button" className="link-button reply-button" onClick={responder}>
              {c.responder}<span className="sr-only"> ({nombre})</span>
            </button>
          )}
          {post.mine && <button type="button" className="link-button" onClick={withdraw}>{t.retirar}</button>}
          {member && !post.mine && !reporting && (
            <ConMotivo onClick={() => setReporting(true)} />
          )}
          {!post.mine && !post.hidden && (
            <BotonDeReporte que={presenta ? { kind: "thread", id: thread.id } : { kind: "post", id: post.id }} sobre={nombre} />
          )}
          {mod && (post.open_reports ?? 0) > 0 && <span className="note">{t.sinRevisar(post.open_reports ?? 0)}</span>}
          {mod && <ModTools kind="post" targetId={post.id} hidden={post.hidden} reported={(post.open_reports ?? 0) > 0}
                            folded={post.folded} pending={post.pending} fan={post.author_role === "fan"}
                            onDone={onChange} />}
          <Reacciones post={post} puede={reacciona} />
        </div>
      )}
      {reporting && (
        <ReportForm kind={presenta ? "thread" : "post"} targetId={presenta ? thread.id : post.id}
                    onClose={(msg) => { setReporting(false); setNote(msg); alMensaje(); void onChange(); }} />
      )}
      {note && <p role="status" className="note">{note}</p>}
      {campo}
    </li>
  );
}

/** Abre el reporte con motivo, el que cuenta para ocultar. Con el de un toque a la
 * vista (docs/REPORTE_RAPIDO.md) dice en qué se distingue. */
export function ConMotivo({ onClick }: { onClick: () => void }) {
  const todos = useTextos();
  const { quickReport } = useWallet();
  return (
    <button type="button" className="link-button" onClick={onClick}>
      {quickReport ? todos.reporte.conMotivo : todos.foro.hilo.reportar}
    </button>
  );
}

export function ReportForm({ kind, targetId, onClose }: { kind: "post" | "thread"; targetId: number; onClose: (msg: string) => void }) {
  const todos = useTextos().foro;
  const t = todos.hilo.reporte;
  const decir = useDecir();
  // Un lector anterior rechazaría un motivo que no conoce: no se ofrece.
  const { rules } = useWallet();
  const motivos = REPORT_REASONS.filter((r) => r !== "agent_orders" || rules?.written);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason) return setProblem(t.elige);
    setBusy(true);
    try {
      const r = await forumApi<{ already: boolean; hidden: boolean }>("reports", {
        method: "POST", body: { target_kind: kind, target_id: targetId, reason, note },
      });
      say("chico");
      onClose(r.already ? t.ya : r.hidden ? t.ocultado : t.gracias);
    } catch (err) {
      setProblem(decir(err));
      setBusy(false);
    }
  }

  return (
    <form className="forum-form report-form" onSubmit={submit}>
      <fieldset>
        <legend>{kind === "thread" ? t.porQueHilo : t.porQue}</legend>
        {motivos.map((r) => (
          <label key={r} className="check">
            <input type="radio" name={`motivo-${targetId}`} value={r} checked={reason === r}
                   onChange={() => setReason(r)} /> {todos.motivos[r]}
          </label>
        ))}
      </fieldset>
      <label htmlFor={`nota-${targetId}`}>{t.nota}</label>
      <textarea id={`nota-${targetId}`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="note">{t.privado}</p>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <div className="sheet-actions">
        <button type="submit" disabled={busy}>{t.mandar}</button>
        <button type="button" className="secondary" onClick={() => onClose("")}>{t.cancelar}</button>
      </div>
    </form>
  );
}

/** Ocultar o dejar visible, cerrar o reabrir. Siempre con motivo, que queda en el registro público. */
type ModAction = "hide" | "restore" | "lock" | "unlock" | "fault" | "remove" | "approve";

export function ModTools({ kind, targetId, hidden, locked, reported, folded, pending, fan = true, onDone }: {
  kind: "post" | "thread"; targetId: number; hidden: boolean; locked?: boolean; reported?: boolean;
  /** Escalera de alcance (solo mensajes): ya plegado, esperando aprobación, y si el autor es fan. */
  folded?: boolean; pending?: boolean; fan?: boolean;
  onDone: () => void;
}) {
  const todos = useTextos().foro;
  const t = todos.hilo.mod;
  const alRetirar = useTextos().confirmar.mensaje;
  const decir = useDecir();
  const [action, setAction] = useState<ModAction | null>(null);
  const [reason, setReason] = useState("");
  const [category, setCategory] = useState("");
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false); // un doble toque no manda la acción dos veces: cada una sube un escalón

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const check = checkLength(reason, LIMITS.reason, todos.campos.motivo, todos.largo)
      || (action === "remove" && !category ? t.categoria : "");
    if (check) return setProblem(check);
    // Retirar borra el texto para siempre: con el motivo ya escrito, pregunta antes de hacerlo.
    if (action === "remove" && !(await confirmar({ accion: alRetirar.accion, texto: alRetirar.texto }))) return;
    setBusy(true);
    try {
      const out = await forumApi<{ step?: "folded" | "review_required" | "forum_banned" }>("moderation", {
        method: "POST", body: { target_kind: kind, target_id: targetId, action, reason, category },
      });
      setResult(out?.step ? t.escalon[out.step] : "");
      setAction(null);
      setReason("");
      setCategory("");
      onDone();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  const label: Record<ModAction, string> = {
    hide: t.ocultar, restore: hidden ? t.dejarVisible : t.seQueda, lock: t.cerrar, unlock: t.reabrir,
    fault: t.falta, remove: t.retirar, approve: t.aprobar,
  };
  const what = kind === "thread" ? t.elHilo : t.elMensaje;
  const options: ModAction[] = [hidden ? "restore" : "hide"];
  if (!hidden && reported) options.push("restore");
  if (kind === "thread") options.push(locked ? "unlock" : "lock");
  if (kind === "post") {
    if (pending) options.push("approve");
    if (fan && !folded) options.push("fault");
    if (fan) options.push("remove");
  }

  return (
    <span className="mod-tools">
      {!action ? options.map((a) => (
        <button key={a} type="button" className="link-button" onClick={() => { setAction(a); setResult(""); }}>
          {label[a]}<span className="sr-only"> ({what})</span>
        </button>
      )) : (
        <form onSubmit={submit} className="forum-form inline-form">
          {action === "remove" && (
            <>
              <label htmlFor={`categoria-mod-${targetId}`}>{t.categoria}</label>
              <select id={`categoria-mod-${targetId}`} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="" />
                {REMOVAL_CATEGORIES.map((c) => <option key={c} value={c}>{t.categorias[c]}</option>)}
              </select>
            </>
          )}
          <label htmlFor={`motivo-mod-${kind}-${targetId}`}>{t.motivo}</label>
          <input id={`motivo-mod-${kind}-${targetId}`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          {problem && <p className="sheet-error" role="alert">{problem}</p>}
          <div className="sheet-actions">
            <button type="submit" disabled={busy}>{label[action]}</button>
            <button type="button" className="secondary" onClick={() => { setAction(null); setProblem(""); }}>{t.cancelar}</button>
          </div>
        </form>
      )}
      {result && <span role="status" className="note">{result}</span>}
    </span>
  );
}

function Reply({ threadId, candidatos, onSent }: { threadId: number; candidatos: readonly Candidato[]; onSent: (id: number) => void }) {
  const todos = useTextos().foro;
  const t = todos.hilo.responder;
  const idioma = useIdioma();
  const decir = useDecir();
  const borrador = useBorrador(`hilo:${threadId}`);
  const entrada = useEntrada();
  const body = borrador.valor.texto;
  const favorito = favoritoVigente(borrador.valor, candidatos);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const arte = useFanArt(() => setProblem(""));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(body, LIMITS.body, todos.campos.respuesta, todos.largo) || arte.falta();
    setProblem(check);
    if (check) return;
    if (!entrada.dentro) return entrada.entrar();
    setBusy(true);
    try {
      const nuevo = await forumApi<{ id: number }>(`threads/${threadId}/posts`, {
        method: "POST", body: { body, lang: idiomaDelBorrador(borrador.valor, idioma), ...(favorito && { backs: favorito }), ...(borrador.valor.escritura && { written: borrador.valor.escritura }) },
      });
      borrador.limpiar();
      medir("forum_post");
      say("chico");
      setProblem((await arte.subir(nuevo.id)).problema ?? "");
      onSent(nuevo.id);
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card forum-form" onSubmit={submit} noValidate>
      <label htmlFor="respuesta"><strong>{todos.conversacion.responderAlHilo}</strong></label>
      <textarea id="respuesta" rows={4} value={body} maxLength={LIMITS.body[1]} onChange={(e) => borrador.cambiar({ texto: e.target.value })} />
      <ElegirFavorito id="respuesta-favorito" candidatos={candidatos} valor={favorito} onCambio={(favorito) => borrador.cambiar({ favorito })} />
      {arte.campo}
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <PieDePublicar entrada={entrada} borrador={borrador} ocupado={busy} publicar={t.publicar} publicando={t.publicando} />
    </form>
  );
}
