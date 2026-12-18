"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ForumDoor, ForumProblem, forumApi, useForum } from "@/components/ForumSession";
import { Enlace, useDecir, useIdioma, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { ago, checkLength, LIMITS, type ThreadKind, type ThreadSummary } from "@/lib/forum";
import { medir } from "@/components/Medicion";

// Los comentarios de cada ranking se leen en su página, no aquí (docs/COMENTARIOS.md).
const FILTERS: (Exclude<ThreadKind, "comments"> | "")[] = ["", "discussion", "nomination", "ranking_proposal"];

/** El ranking del que se quiere conversar, cuando se llega al foro desde su página. */
export type Sobre = { community: string; ranking: string; title: string };

// La portada del foro: los hilos más recientes y un formulario para abrir uno.
// Con `sobre`, solo los hilos de ese ranking, y el hilo nuevo queda ligado a él.
export default function ForumHome({ sobre }: { sobre?: Sobre }) {
  const { member, available } = useForum();
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.foro;
  const p = todos.permanencia.conversacion;
  const decir = useDecir();
  const [kind, setKind] = useState<ThreadKind | "">("");
  const [threads, setThreads] = useState<ThreadSummary[] | null>(null);
  const [failure, setFailure] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    setFailure("");
    try {
      const query = new URLSearchParams();
      if (kind) query.set("kind", kind);
      if (sobre) {
        query.set("community", sobre.community);
        query.set("ranking", sobre.ranking);
      }
      const filtro = query.toString();
      setThreads(await forumApi<ThreadSummary[]>(`threads${filtro ? `?${filtro}` : ""}`));
      setNow(Date.now());
    } catch (err) {
      setThreads([]);
      if ((err as ForumProblem).code !== "no_server") setFailure(decir(err));
    }
  }, [kind, decir, sobre?.community, sobre?.ranking]);

  useEffect(() => { void load(); }, [load, member]);

  return (
    <>
      <header className="forum-head">
        <h1>{t.titulo}</h1>
        <p className="lead">{t.entrada}</p>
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
          <nav aria-label={t.filtros.etiqueta}>
            <ul className="chips">
              {FILTERS.map((f) => (
                <li key={f}>
                  <button type="button" className="chip" aria-pressed={kind === f} onClick={() => setKind(f)}>
                    {f === "" ? t.filtros.todo : t.filtros[f]}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {failure && <p className="sheet-error" role="alert">{failure}</p>}
          {threads === null ? (
            <p className="note" aria-live="polite">{t.cargandoHilos}</p>
          ) : threads.length === 0 ? (
            <p className="note">{t.vacio} {member ? t.vacioDentro : t.vacioFuera}</p>
          ) : (
            <ol className="thread-list">
              {threads.map((h) => (
                <li key={h.id} className={h.hidden ? "thread-row is-hidden" : "thread-row"}>
                  <Enlace href={`/forum/thread/${h.id}`} className="thread-title">{h.title}</Enlace>
                  <span className="thread-meta">
                    <span className={`kind kind-${h.kind}`}>{t.tipos[h.kind]}</span>
                    {h.ranking && <span>{t.fila.en(h.ranking.title)}</span>}
                    <span>{t.fila.mensajes(h.post_count)}</span>
                    <span>{t.fila.ultimo(ago(h.last_post_at, now, todos, zona))}</span>
                    {h.locked && <span>{t.fila.cerrado}</span>}
                    {h.hidden && <span>{t.fila.oculto}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {member && <NewThread onCreated={load} sobre={sobre} />}
        </>
      )}
    </>
  );
}

function NewThread({ onCreated, sobre }: { onCreated: () => void; sobre?: Sobre }) {
  const ligado = useTextos().permanencia.conversacion.ligado;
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

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = checkLength(title, LIMITS.title, todos.campos.titulo, todos.largo)
      || checkLength(body, LIMITS.body, todos.campos.mensaje, todos.largo);
    setProblem(check);
    if (check) return;
    setBusy(true);
    try {
      // Una conversación abierta desde un ranking queda ligada a él; una propuesta de ranking nuevo, no.
      const liga = sobre && kind === "discussion" ? { community: sobre.community, ranking: sobre.ranking } : {};
      const thread = await forumApi<{ id: number }>("threads", { method: "POST", body: { kind, title, body, lang: idioma, ...liga } });
      setTitle("");
      setBody("");
      setCreated(thread.id);
      medir("forum_post");
      onCreated();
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
        {sobre && kind === "discussion" && <p className="note">{ligado}</p>}
        {problem && <p className="sheet-error" role="alert">{problem}</p>}
        {created && (
          <p role="status">
            <Rico frase={t.publicado} con={{ ver: (texto) => <Enlace href={`/forum/thread/${created}`}>{texto}</Enlace> }} />
          </p>
        )}
        <button type="submit" disabled={busy}>{busy ? t.publicando : t.publicar}</button>
      </form>
    </section>
  );
}
