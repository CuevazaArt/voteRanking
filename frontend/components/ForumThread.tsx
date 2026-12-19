"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import { useTraducible } from "@/components/Traducible";
import {
  ago, can, checkLength, LIMITS, REMOVAL_CATEGORIES, REPORT_REASONS, type Post, type Thread,
} from "@/lib/forum";
import { medir } from "@/components/Medicion";
import { CuerpoDelMensaje, MarcaDeSancion } from "@/components/EstadoDelMensaje";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Un hilo con sus mensajes. Los moderadores ven lo oculto y pueden actuar.
export default function ForumThread({ id }: { id: number }) {
  const { member, available } = useForum();
  const todos = useTextos();
  const F = todos.foro;
  const t = F.hilo;
  const decir = useDecir();
  const [thread, setThread] = useState<Thread | null>(null);
  const [missing, setMissing] = useState("");
  const [now, setNow] = useState(0);
  const mod = can(member, "moderator");
  const titulo = useTraducible("thread", id, thread?.lang);

  const load = useCallback(async () => {
    try {
      setThread(await forumApi<Thread>(`threads/${id}`));
      setNow(Date.now());
    } catch (err) {
      const p = err as ForumProblem;
      setMissing(p.code === "no_server" ? "" : decir(err));
    }
  }, [id, decir]);

  useEffect(() => { void load(); }, [load, member]);

  if (!available) return <><h1>{F.titulo}</h1><ForumDoor /></>;
  if (missing) return <><h1>{t.noDisponible}</h1><p>{missing}</p><p><Enlace href="/forum">{t.volver}</Enlace></p></>;
  if (!thread) return <p className="note" aria-live="polite">{t.cargando}</p>;

  return (
    <>
      <nav aria-label={t.migas} className="breadcrumb">
        <ol>
          <li><Enlace href="/forum">{F.titulo}</Enlace></li>
          {thread.ranking && (
            <li><Enlace href={`/r/${encodeURIComponent(thread.ranking.community)}/${encodeURIComponent(thread.ranking.slug)}`}>
              {thread.ranking.title}</Enlace></li>
          )}
          <li aria-current="page">{F.tipos[thread.kind]}</li>
        </ol>
      </nav>
      <header className="forum-head">
        <h1 className="thread-h1" lang={titulo.lang}>{titulo.texto ?? thread.title}</h1>
        {titulo.controles && <p className="thread-meta">{titulo.controles}</p>}
        <p className="thread-meta">
          <span className={`kind kind-${thread.kind}`}>{F.tipos[thread.kind]}</span>
          {thread.nomination && <span>{t.postulacion(todos.ciclo.estados[thread.nomination.status])}</span>}
          {thread.locked && <span>{t.cerrado}</span>}
          {thread.hidden && <span>{t.oculto(thread.hidden_reason ?? "")}</span>}
        </p>
        {mod && <ModTools kind="thread" targetId={thread.id} hidden={thread.hidden} locked={thread.locked} onDone={load} />}
      </header>

      <ol className="posts">
        {thread.posts.map((post, index) => (
          <PostItem key={post.id} post={post} first={index === 0} now={now} threadId={thread.id} onChange={load} />
        ))}
      </ol>

      {thread.hidden ? (
        <p className="note">{t.notaOculto}</p>
      ) : thread.locked ? (
        <p className="note">{t.notaCerrado}</p>
      ) : member ? (
        <Reply threadId={thread.id} onSent={load} />
      ) : (
        <ForumDoor para="responder" />
      )}
    </>
  );
}

function PostItem({ post, first, now, threadId, onChange }: {
  post: Post; first: boolean; now: number; threadId: number; onChange: () => void;
}) {
  const { member } = useForum();
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.foro.hilo;
  const decir = useDecir();
  const mod = can(member, "moderator");
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState("");
  const traducible = useTraducible("post", post.id, post.lang);

  async function withdraw() {
    if (!window.confirm(t.confirmarRetiro)) return;
    try {
      await forumApi(`posts/${post.id}`, { method: "DELETE" });
      onChange();
    } catch (err) {
      setNote(decir(err));
    }
  }

  return (
    <li className={post.hidden ? "post is-hidden" : "post"} id={`m${post.id}`}>
      <p className="post-meta">
        <code>{short(post.author)}</code>
        {post.author_role !== "fan" && <span className="role">{todos.foro.roles[post.author_role]}</span>}
        <MarcaDeSancion post={post} />
        <span>{(first ? t.abrio : t.respondio)(ago(post.created_at, now, todos, zona))}</span>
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
          </CuerpoDelMensaje>
        </div>
      )}
      {!post.deleted && (
        <div className="post-actions">
          {post.mine && <button type="button" className="link-button" onClick={withdraw}>{t.retirar}</button>}
          {member && !post.mine && !reporting && (
            <button type="button" className="link-button" onClick={() => setReporting(true)}>{t.reportar}</button>
          )}
          {mod && (post.open_reports ?? 0) > 0 && <span className="note">{t.sinRevisar(post.open_reports ?? 0)}</span>}
          {mod && <ModTools kind="post" targetId={post.id} hidden={post.hidden} reported={(post.open_reports ?? 0) > 0}
                            folded={post.folded} pending={post.pending} fan={post.author_role === "fan"}
                            onDone={onChange} />}
        </div>
      )}
      {reporting && (
        <ReportForm kind={first ? "thread" : "post"} targetId={first ? threadId : post.id}
                    onClose={(msg) => { setReporting(false); setNote(msg); onChange(); }} />
      )}
      {note && <p role="status" className="note">{note}</p>}
    </li>
  );
}

export function ReportForm({ kind, targetId, onClose }: { kind: "post" | "thread"; targetId: number; onClose: (msg: string) => void }) {
  const todos = useTextos().foro;
  const t = todos.hilo.reporte;
  const decir = useDecir();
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
        {REPORT_REASONS.map((r) => (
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
  const decir = useDecir();
  const [action, setAction] = useState<ModAction | null>(null);
  const [reason, setReason] = useState("");
  const [category, setCategory] = useState("");
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(reason, LIMITS.reason, todos.campos.motivo, todos.largo)
      || (action === "remove" && !category ? t.categoria : "");
    if (check) return setProblem(check);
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
            <button type="submit">{label[action]}</button>
            <button type="button" className="secondary" onClick={() => { setAction(null); setProblem(""); }}>{t.cancelar}</button>
          </div>
        </form>
      )}
      {result && <span role="status" className="note">{result}</span>}
    </span>
  );
}

function Reply({ threadId, onSent }: { threadId: number; onSent: () => void }) {
  const todos = useTextos().foro;
  const t = todos.hilo.responder;
  const idioma = useIdioma();
  const decir = useDecir();
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(body, LIMITS.body, todos.campos.respuesta, todos.largo);
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      await forumApi(`threads/${threadId}/posts`, { method: "POST", body: { body, lang: idioma } });
      setBody("");
      medir("forum_post");
      onSent();
    } catch (err) {
      setProblem(decir(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card forum-form" onSubmit={submit} noValidate>
      <label htmlFor="respuesta"><strong>{t.titulo}</strong></label>
      <textarea id="respuesta" rows={4} value={body} maxLength={LIMITS.body[1]} onChange={(e) => setBody(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>{busy ? t.publicando : t.publicar}</button>
    </form>
  );
}
