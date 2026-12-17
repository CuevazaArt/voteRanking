"use client";
import { useZonaLocal } from "@/components/Fecha";
import { useEffect, useState } from "react";
import { ForumProblem, forumApi } from "@/components/ForumSession";
import { Enlace, useTextos } from "@/components/Idioma";
import { ago, type ThreadSummary } from "@/lib/forum";
import { foroDe } from "@/lib/siguiente";

// En la página de un ranking: lo último que se conversa de él en el foro y la
// puerta para seguir ahí. Si el foro no tiene servidor, no se muestra nada.
export default function RankingTalk({ community, ranking }: { community: string; ranking: string }) {
  const todos = useTextos();
  const zona = useZonaLocal();
  const t = todos.permanencia.conversacion;
  const fila = todos.foro.fila;
  const [threads, setThreads] = useState<ThreadSummary[] | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let alive = true;
    forumApi<ThreadSummary[]>(`threads?community=${encodeURIComponent(community)}&ranking=${encodeURIComponent(ranking)}&limit=3`)
      .then((found) => {
        if (!alive) return;
        setThreads(found.filter((h) => !h.hidden));
        setNow(Date.now());
      })
      .catch((err) => {
        // Sin servidor de foro no hay conversación que ofrecer; con otro tropiezo, queda la puerta.
        if (alive && (err as ForumProblem).code !== "no_server") setThreads([]);
      });
    return () => { alive = false; };
  }, [community, ranking]);

  if (threads === null) return null;
  const destino = foroDe(community, ranking);

  return (
    <section className="card talk" aria-labelledby="conversacion">
      <h2 id="conversacion">{t.titulo}</h2>
      <p className="note">{threads.length ? t.entrada : t.vacia}</p>
      {threads.length > 0 && (
        <ol className="thread-list">
          {threads.map((h) => (
            <li key={h.id} className="thread-row">
              <Enlace href={`/forum/thread/${h.id}`} className="thread-title">{h.title}</Enlace>
              <span className="thread-meta">
                <span className={`kind kind-${h.kind}`}>{todos.foro.tipos[h.kind]}</span>
                <span>{fila.mensajes(h.post_count)}</span>
                <span>{fila.ultimo(ago(h.last_post_at, now, todos, zona))}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="talk-door">
        <Enlace href={destino} className="button-link">{threads.length ? t.ver : t.abrir}</Enlace>
      </p>
    </section>
  );
}
