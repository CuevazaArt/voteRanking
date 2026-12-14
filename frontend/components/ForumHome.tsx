"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { ago, checkLength, KIND_LABEL, LIMITS, type ThreadKind, type ThreadSummary } from "@/lib/forum";

const FILTERS: { value: ThreadKind | ""; label: string }[] = [
  { value: "", label: "Todo" },
  { value: "discussion", label: "Conversaciones" },
  { value: "nomination", label: "Postulaciones" },
  { value: "ranking_proposal", label: "Propuestas de ranking" },
];

// La portada del foro: los hilos más recientes y un formulario para abrir uno.
export default function ForumHome() {
  const { member, available } = useForum();
  const [kind, setKind] = useState<ThreadKind | "">("");
  const [threads, setThreads] = useState<ThreadSummary[] | null>(null);
  const [failure, setFailure] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setFailure("");
    try {
      setThreads(await forumApi<ThreadSummary[]>(`hilos${kind ? `?kind=${kind}` : ""}`));
      setNow(Date.now());
    } catch (err) {
      setThreads([]);
      if ((err as ForumProblem).code !== "no_server") setFailure((err as Error).message);
    }
  }, [kind]);

  useEffect(() => { void load(); }, [load, member]);

  return (
    <>
      <header className="forum-head">
        <h1>Foro</h1>
        <p className="lead">
          Aquí se postulan candidatos, se discuten las listas y se proponen rankings nuevos. Cualquiera puede leer;
          para escribir se entra con la wallet.
        </p>
        <ForumDoor />
        <p className="note">
          <Link href="/foro/moderacion">Moderación y registro público</Link>: qué se ocultó, quién lo decidió y por qué.
        </p>
      </header>

      {available && (
        <>
          <nav aria-label="Tipo de hilo">
            <ul className="chips">
              {FILTERS.map((f) => (
                <li key={f.value}>
                  <button type="button" className="chip" aria-pressed={kind === f.value} onClick={() => setKind(f.value)}>
                    {f.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {failure && <p className="sheet-error" role="alert">{failure}</p>}
          {threads === null ? (
            <p className="note" aria-live="polite">Cargando hilos…</p>
          ) : threads.length === 0 ? (
            <p className="note">Todavía no hay hilos aquí. {member ? "Abre el primero abajo." : "Entra con tu wallet para abrir el primero."}</p>
          ) : (
            <ol className="thread-list">
              {threads.map((t) => (
                <li key={t.id} className={t.hidden ? "thread-row is-hidden" : "thread-row"}>
                  <Link href={`/foro/hilo/${t.id}`} className="thread-title">{t.title}</Link>
                  <span className="thread-meta">
                    <span className={`kind kind-${t.kind}`}>{KIND_LABEL[t.kind]}</span>
                    {t.ranking && <span>en {t.ranking.title}</span>}
                    <span>{t.post_count} {t.post_count === 1 ? "mensaje" : "mensajes"}</span>
                    <span>último {ago(t.last_post_at, now)}</span>
                    {t.locked && <span>cerrado a respuestas</span>}
                    {t.hidden && <span>oculto por moderación</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {member && <NewThread onCreated={load} />}
        </>
      )}
    </>
  );
}

function NewThread({ onCreated }: { onCreated: () => void }) {
  const [kind, setKind] = useState<"discussion" | "ranking_proposal">("discussion");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<number | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(title, LIMITS.title, "El título") || checkLength(body, LIMITS.body, "el mensaje");
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      const thread = await forumApi<{ id: number }>("hilos", { method: "POST", body: { kind, title, body } });
      setTitle("");
      setBody("");
      setCreated(thread.id);
      onCreated();
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="nuevo-hilo">
      <h2 id="nuevo-hilo">Abrir un hilo</h2>
      <form onSubmit={submit} className="forum-form" noValidate>
        <fieldset>
          <legend>Qué quieres abrir</legend>
          <label className="check"><input type="radio" name="kind" checked={kind === "discussion"}
                 onChange={() => setKind("discussion")} /> Una conversación</label>
          <label className="check"><input type="radio" name="kind" checked={kind === "ranking_proposal"}
                 onChange={() => setKind("ranking_proposal")} /> La propuesta de un ranking nuevo</label>
        </fieldset>
        <label htmlFor="hilo-titulo">Título</label>
        <input id="hilo-titulo" value={title} maxLength={LIMITS.title[1]} onChange={(e) => setTitle(e.target.value)}
               placeholder={kind === "ranking_proposal" ? "¿Cuál es el dragón más temido?" : ""} />
        <label htmlFor="hilo-mensaje">Mensaje</label>
        <textarea id="hilo-mensaje" rows={5} value={body} maxLength={LIMITS.body[1]} onChange={(e) => setBody(e.target.value)} />
        {kind === "ranking_proposal" && (
          <p className="note">Di qué se votaría y qué candidatos entrarían. Por ahora el equipo crea los rankings a partir de estas propuestas.</p>
        )}
        {problem && <p className="sheet-error" role="alert">{problem}</p>}
        {created && <p role="status">Hilo publicado. <Link href={`/foro/hilo/${created}`}>Ver el hilo</Link></p>}
        <button type="submit" disabled={busy}>{busy ? "Publicando…" : "Publicar hilo"}</button>
      </form>
    </section>
  );
}
