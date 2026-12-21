"use client";
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { HojaDeCompartir, IconoCompartir } from "@/components/Compartir";
import { useZonaLocal } from "@/components/Fecha";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { ModTools, ReportForm } from "@/components/ForumThread";
import { CuerpoDelMensaje, MarcaDeSancion } from "@/components/EstadoDelMensaje";
import Identidad from "@/components/Identidad";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { useTraducible } from "@/components/Traducible";
import {
  juntar, quedan, rutaDeComentario, type Comentario, type PaginaDeComentarios,
} from "@/lib/comentarios";
import { ago, can, checkLength, LIMITS, shareable } from "@/lib/forum";
import { cue } from "@/lib/sound";
import { medir } from "@/components/Medicion";

const POR_PAGINA = 20;

// Los comentarios de un ranking (docs/COMENTARIOS.md), en su propia página.
// Leer no pide wallet; comentar sí. Cada comentario se puede compartir con un
// enlace propio, cuya vista previa es una tarjeta con el comentario. Si el foro
// no tiene servidor, no se muestra nada (como la conversación del ranking).
export default function RankingComments({ community, ranking, titulo }: {
  community: string; ranking: string; titulo: string;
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
  const mod = can(member, "moderator");

  const base = `rankings/${encodeURIComponent(community)}/${encodeURIComponent(ranking)}/comments`;

  const cargar = useCallback(async () => {
    try {
      const p = await forumApi<PaginaDeComentarios>(`${base}?limit=${POR_PAGINA}&lang=${idioma}`);
      setPagina(p);
      setLista(p.comments);
      setNow(Date.now());
      setProblema("");
    } catch (err) {
      // Sin servidor de foro no hay comentarios que ofrecer.
      if ((err as ForumProblem).code !== "no_server") setProblema(decir(err));
    }
  }, [base, idioma, decir]);

  // Al entrar o salir cambia lo que se ve (lo propio, lo oculto para el equipo).
  useEffect(() => { void cargar(); }, [cargar, member]);

  async function anteriores() {
    const ultimo = lista.at(-1);
    if (!ultimo || !pagina) return;
    setCargandoMas(true);
    try {
      const p = await forumApi<PaginaDeComentarios>(`${base}?limit=${POR_PAGINA}&before=${ultimo.id}&lang=${idioma}`);
      setLista((actual) => juntar(actual, p.comments));
      setPagina({ ...pagina, more: p.more });
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setCargandoMas(false);
    }
  }

  if (!pagina) {
    return problema ? (
      <section className="card comments" aria-labelledby="comments">
        <h2 id="comments">{t.titulo}</h2>
        <p className="sheet-error" role="alert">{problema}</p>
      </section>
    ) : null;
  }

  const abierta = pagina.open && !pagina.locked && !pagina.hidden;
  const aviso = !pagina.open ? t.despedida : pagina.hidden ? t.ocultos : pagina.locked ? t.cerrados : "";

  return (
    <section className="card comments" aria-labelledby="comments">
      <header className="comments-head">
        <h2 id="comments">{t.titulo}</h2>
        {pagina.count > 0 && <span className="comments-count">{t.cuenta(pagina.count)}</span>}
      </header>
      <p className="note">{lista.length ? t.entrada : !aviso ? t.vacia : ""}</p>
      {aviso && <p className="note comments-closed">{aviso}</p>}

      {abierta && (member ? (
        <NuevoComentario base={base} maximo={pagina.max_length || LIMITS.comment[1]}
                         onListo={(c) => { setLista((actual) => juntar(actual, [c])); setPagina({ ...pagina, count: pagina.count + 1 }); setNow(Date.now()); }} />
      ) : (
        <ForumDoor para="comentar" />
      ))}

      {lista.length > 0 && (
        <ol className="comment-list">
          {lista.map((c) => (
            <ItemDeComentario key={c.id} c={c} now={now} community={community} ranking={ranking} titulo={titulo}
                              onCambio={cargar} />
          ))}
        </ol>
      )}

      {pagina.more && (
        <p className="comments-more">
          <button type="button" className="secondary" onClick={() => void anteriores()} disabled={cargandoMas}>
            {cargandoMas ? t.cargando : t.anteriores}
          </button>
        </p>
      )}
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      {mod && pagina.thread_id && (
        <p className="note"><Enlace href={`/forum/thread/${pagina.thread_id}`}>{t.moderar}</Enlace></p>
      )}
    </section>
  );
}

function NuevoComentario({ base, maximo, onListo }: { base: string; maximo: number; onListo: (c: Comentario) => void }) {
  const todos = useTextos();
  const t = todos.comentarios;
  const idioma = useIdioma();
  const decir = useDecir();
  const id = useId();
  const [texto, setTexto] = useState("");
  const [problema, setProblema] = useState("");
  const [aviso, setAviso] = useState("");
  const [busy, setBusy] = useState(false);
  const restan = quedan(texto, maximo);

  async function mandar(event: FormEvent) {
    event.preventDefault();
    const revision = checkLength(texto, [LIMITS.comment[0], maximo], todos.foro.campos.comentario, todos.foro.largo);
    setProblema(revision);
    setAviso("");
    if (revision) return;
    setBusy(true);
    try {
      const nuevo = await forumApi<Comentario>(base, { method: "POST", body: { body: texto, lang: idioma } });
      setTexto("");
      medir("comment_post");
      setAviso(t.publicado);
      cue("rise");
      onListo(nuevo);
    } catch (err) {
      setProblema(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="forum-form comment-form" onSubmit={mandar} noValidate>
      <label htmlFor={`${id}-texto`}><strong>{t.campo}</strong></label>
      <textarea
        id={`${id}-texto`} rows={3} value={texto} maxLength={maximo + 200}
        aria-describedby={`${id}-ayuda ${id}-quedan`} onChange={(e) => setTexto(e.target.value)}
      />
      <p className="comment-form-help">
        <span id={`${id}-ayuda`} className="note">{t.ayuda(maximo)}</span>
        <span id={`${id}-quedan`} className={restan < 0 ? "comment-left is-over" : "comment-left"} aria-live="polite">
          {t.quedan(restan)}
        </span>
      </p>
      {problema && <p className="sheet-error" role="alert">{problema}</p>}
      <div className="sheet-actions">
        <button type="submit" disabled={busy}>{busy ? t.publicando : t.publicar}</button>
        <p role="status" className="note">{aviso}</p>
      </div>
    </form>
  );
}

function ItemDeComentario({ c, now, community, ranking, titulo, onCambio }: {
  c: Comentario; now: number; community: string; ranking: string; titulo: string; onCambio: () => void;
}) {
  const { member } = useForum();
  const todos = useTextos();
  const t = todos.comentarios;
  const h = todos.foro.hilo;
  const zona = useZonaLocal();
  const decir = useDecir();
  const mod = can(member, "moderator");
  const traducible = useTraducible("post", c.id, c.lang);
  const [reportando, setReportando] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [nota, setNota] = useState("");
  const destino = rutaDeComentario(community, ranking, c.id);
  // Plegado por una falta, en espera o retirado: no se comparte (escalera de alcance).
  const publico = shareable(c);

  async function retirar() {
    if (!window.confirm(h.confirmarRetiro)) return;
    try {
      await forumApi(`posts/${c.id}`, { method: "DELETE" });
      onCambio();
    } catch (err) {
      setNota(decir(err));
    }
  }

  return (
    <li className={c.hidden ? "comment is-hidden" : "comment"} id={`comment-${c.id}`}>
      <p className="post-meta">
        <Identidad address={c.author} />
        {c.author_role !== "fan" && <span className="role">{todos.foro.roles[c.author_role]}</span>}
        <MarcaDeSancion post={c} />
        <span>{now ? ago(c.created_at, now, todos, zona) : ""}</span>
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
          </CuerpoDelMensaje>
        </div>
      )}
      {!c.deleted && (
        <div className="post-actions">
          {publico && (
            <button type="button" className="link-button comment-share" aria-haspopup="dialog"
                    onClick={() => { cue("tap"); setCompartiendo(true); }}>
              <IconoCompartir />{t.compartir}<span className="sr-only"> {t.compartirQue}</span>
            </button>
          )}
          {publico && <Enlace href={destino} className="link-button">{t.enlace}</Enlace>}
          {c.mine && <button type="button" className="link-button" onClick={retirar}>{h.retirar}</button>}
          {member && !c.mine && !reportando && (
            <button type="button" className="link-button" onClick={() => setReportando(true)}>{h.reportar}</button>
          )}
          {mod && (c.open_reports ?? 0) > 0 && <span className="note">{h.sinRevisar(c.open_reports ?? 0)}</span>}
          {mod && <ModTools kind="post" targetId={c.id} hidden={c.hidden} reported={(c.open_reports ?? 0) > 0}
                            folded={c.folded} pending={c.pending} fan={c.author_role === "fan"} onDone={onCambio} />}
        </div>
      )}
      {reportando && (
        <ReportForm kind="post" targetId={c.id} onClose={(msg) => { setReportando(false); setNota(msg); onCambio(); }} />
      )}
      {nota && <p role="status" className="note">{nota}</p>}
      {publico && (
        <HojaDeCompartir abierta={compartiendo} destino={destino} texto={t.textoCompartido(titulo)}
                         sobre={t.sobre(titulo)} onClose={() => setCompartiendo(false)} />
      )}
    </li>
  );
}
