"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import {
  ago, can, checkLength, KIND_LABEL, LIMITS, REPORT_REASONS, ROLE_LABEL, STATUS_LABEL, type Post, type Thread,
} from "@/lib/forum";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Un hilo con sus mensajes. Los moderadores ven lo oculto y pueden actuar.
export default function ForumThread({ id }: { id: number }) {
  const { member, available } = useForum();
  const [thread, setThread] = useState<Thread | null>(null);
  const [missing, setMissing] = useState("");
  const [now, setNow] = useState(0);
  const mod = can(member, "moderator");

  const load = useCallback(async () => {
    try {
      setThread(await forumApi<Thread>(`hilos/${id}`));
      setNow(Date.now());
    } catch (err) {
      const p = err as ForumProblem;
      setMissing(p.code === "no_server" ? "" : p.message);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load, member]);

  if (!available) return <><h1>Foro</h1><ForumDoor /></>;
  if (missing) return <><h1>Hilo no disponible</h1><p>{missing}</p><p><Link href="/foro">Volver al foro</Link></p></>;
  if (!thread) return <p className="note" aria-live="polite">Cargando el hilo…</p>;

  return (
    <>
      <nav aria-label="Estás en" className="breadcrumb">
        <ol>
          <li><Link href="/foro">Foro</Link></li>
          {thread.ranking && (
            <li><Link href={`/r/${encodeURIComponent(thread.ranking.community)}/${encodeURIComponent(thread.ranking.slug)}`}>
              {thread.ranking.title}</Link></li>
          )}
          <li aria-current="page">{KIND_LABEL[thread.kind]}</li>
        </ol>
      </nav>
      <header className="forum-head">
        <h1 className="thread-h1">{thread.title}</h1>
        <p className="thread-meta">
          <span className={`kind kind-${thread.kind}`}>{KIND_LABEL[thread.kind]}</span>
          {thread.nomination && <span>Postulación: {STATUS_LABEL[thread.nomination.status]}</span>}
          {thread.locked && <span>Cerrado a respuestas</span>}
          {thread.hidden && <span>Oculto por moderación{thread.hidden_reason ? `: ${thread.hidden_reason}` : ""}</span>}
        </p>
        {mod && <ModTools kind="thread" targetId={thread.id} hidden={thread.hidden} locked={thread.locked} onDone={load} />}
      </header>

      <ol className="posts">
        {thread.posts.map((post, index) => (
          <PostItem key={post.id} post={post} first={index === 0} now={now} threadId={thread.id} onChange={load} />
        ))}
      </ol>

      {thread.hidden ? (
        <p className="note">Este hilo está oculto. Para responder, primero hay que restaurarlo.</p>
      ) : thread.locked ? (
        <p className="note">Este hilo está cerrado a respuestas.</p>
      ) : member ? (
        <Reply threadId={thread.id} onSent={load} />
      ) : (
        <ForumDoor why="para responder" />
      )}
    </>
  );
}

function PostItem({ post, first, now, threadId, onChange }: {
  post: Post; first: boolean; now: number; threadId: number; onChange: () => void;
}) {
  const { member } = useForum();
  const mod = can(member, "moderator");
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState("");

  async function withdraw() {
    if (!window.confirm("¿Retirar tu mensaje? Su texto se borra para siempre.")) return;
    try {
      await forumApi(`mensajes/${post.id}`, { method: "DELETE" });
      onChange();
    } catch (err) {
      setNote((err as Error).message);
    }
  }

  return (
    <li className={post.hidden ? "post is-hidden" : "post"} id={`m${post.id}`}>
      <p className="post-meta">
        <code>{short(post.author)}</code>
        {post.author_role !== "fan" && <span className="role">{ROLE_LABEL[post.author_role]}</span>}
        <span>{first ? "abrió el hilo" : "respondió"} {ago(post.created_at, now)}</span>
      </p>
      {post.deleted ? (
        <p className="note">Su autor retiró este mensaje.</p>
      ) : post.hidden && !mod ? (
        <p className="note">Mensaje oculto por moderación mientras se revisa.</p>
      ) : (
        <div className="post-body">
          {post.hidden && <p className="note">Oculto{post.hidden_reason ? `: ${post.hidden_reason}` : ""}. Solo moderación lo ve.</p>}
          {post.body.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
      )}
      {!post.deleted && (
        <div className="post-actions">
          {post.mine && <button type="button" className="link-button" onClick={withdraw}>Retirar mi mensaje</button>}
          {member && !post.mine && !reporting && (
            <button type="button" className="link-button" onClick={() => setReporting(true)}>Reportar</button>
          )}
          {mod && (post.open_reports ?? 0) > 0 && <span className="note">{post.open_reports} reportes sin revisar</span>}
          {mod && <ModTools kind="post" targetId={post.id} hidden={post.hidden} reported={(post.open_reports ?? 0) > 0}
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

function ReportForm({ kind, targetId, onClose }: { kind: "post" | "thread"; targetId: number; onClose: (msg: string) => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason) return setProblem("Elige un motivo.");
    setBusy(true);
    try {
      const r = await forumApi<{ already: boolean; hidden: boolean }>("reportes", {
        method: "POST", body: { target_kind: kind, target_id: targetId, reason, note },
      });
      onClose(r.already ? "Ya lo habías reportado." : r.hidden
        ? "Gracias. Con tu reporte se ocultó hasta que moderación lo revise."
        : "Gracias. Moderación lo va a revisar.");
    } catch (err) {
      setProblem((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="forum-form report-form" onSubmit={submit}>
      <fieldset>
        <legend>¿Por qué lo reportas{kind === "thread" ? " (se reporta el hilo completo)" : ""}?</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r.value} className="check">
            <input type="radio" name={`motivo-${targetId}`} value={r.value} checked={reason === r.value}
                   onChange={() => setReason(r.value)} /> {r.label}
          </label>
        ))}
      </fieldset>
      <label htmlFor={`nota-${targetId}`}>Algo más para moderación (opcional)</label>
      <textarea id={`nota-${targetId}`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="note">Tu reporte no se publica: el registro de moderación nunca dice quién reportó.</p>
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <div className="sheet-actions">
        <button type="submit" disabled={busy}>Mandar reporte</button>
        <button type="button" className="secondary" onClick={() => onClose("")}>Cancelar</button>
      </div>
    </form>
  );
}

/** Ocultar o dejar visible, cerrar o reabrir. Siempre con motivo, que queda en el registro público. */
export function ModTools({ kind, targetId, hidden, locked, reported, onDone }: {
  kind: "post" | "thread"; targetId: number; hidden: boolean; locked?: boolean; reported?: boolean; onDone: () => void;
}) {
  const [action, setAction] = useState<"hide" | "restore" | "lock" | "unlock" | null>(null);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(reason, LIMITS.reason, "El motivo");
    if (check) return setProblem(check);
    try {
      await forumApi("moderacion", { method: "POST", body: { target_kind: kind, target_id: targetId, action, reason } });
      setAction(null);
      setReason("");
      onDone();
    } catch (err) {
      setProblem((err as Error).message);
    }
  }

  const label = { hide: "Ocultar", restore: hidden ? "Dejar visible" : "Revisado: se queda", lock: "Cerrar a respuestas", unlock: "Reabrir" };
  const what = kind === "thread" ? "el hilo" : "el mensaje";
  const options: ("hide" | "restore" | "lock" | "unlock")[] = [hidden ? "restore" : "hide"];
  if (!hidden && reported) options.push("restore");
  if (kind === "thread") options.push(locked ? "unlock" : "lock");

  return (
    <span className="mod-tools">
      {!action ? options.map((a) => (
        <button key={a} type="button" className="link-button" onClick={() => setAction(a)}>
          {label[a]}<span className="sr-only"> {what}</span>
        </button>
      )) : (
        <form onSubmit={submit} className="forum-form inline-form">
          <label htmlFor={`motivo-mod-${kind}-${targetId}`}>Motivo (se publica en el registro)</label>
          <input id={`motivo-mod-${kind}-${targetId}`} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          {problem && <p className="sheet-error" role="alert">{problem}</p>}
          <div className="sheet-actions">
            <button type="submit">{label[action]}</button>
            <button type="button" className="secondary" onClick={() => { setAction(null); setProblem(""); }}>Cancelar</button>
          </div>
        </form>
      )}
    </span>
  );
}

function Reply({ threadId, onSent }: { threadId: number; onSent: () => void }) {
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(body, LIMITS.body, "tu respuesta");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      await forumApi(`hilos/${threadId}/mensajes`, { method: "POST", body: { body } });
      setBody("");
      onSent();
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card forum-form" onSubmit={submit} noValidate>
      <label htmlFor="respuesta"><strong>Responder</strong></label>
      <textarea id="respuesta" rows={4} value={body} maxLength={LIMITS.body[1]} onChange={(e) => setBody(e.target.value)} />
      {problem && <p className="sheet-error" role="alert">{problem}</p>}
      <button type="submit" disabled={busy}>{busy ? "Publicando…" : "Publicar respuesta"}</button>
    </form>
  );
}
