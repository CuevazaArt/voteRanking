"use client";
import { useState } from "react";
import type { TopicSummary } from "@/lib/api";
import { pretty } from "@/lib/explorer";
import { destino } from "@/lib/siguiente";
import { Enlace, useTextos } from "./Idioma";

const A_LA_VISTA = 12;

// En Trove, con sus votos: los temas abiertos donde su voto todavía espera. Van en el
// orden del lector, los más movidos primero, y cada uno lleva a donde se vota.
export default function PorVotar({ topics }: { topics: TopicSummary[] }) {
  const todos = useTextos();
  const t = todos.permanencia.misVotos.faltan;
  const [todas, setTodas] = useState(false);
  return (
    <section className="por-votar" aria-labelledby="por-votar">
      <h2 id="por-votar">{t.titulo}</h2>
      {topics.length === 0 ? <p>{t.completo}</p> : (
        <>
          <p className="my-waiting">{todos.cierre.porVotar(topics.length)}</p>
          <ul className="next-list">
            {(todas ? topics : topics.slice(0, A_LA_VISTA)).map((r) => (
              <li key={`${r.galaxy}/${r.topic}`}>
                <Enlace href={destino(r)} className="next-card">
                  <span className="next-title" lang={r.lang_of?.title}>{r.title ?? pretty(r.topic)}</span>
                  <span className="next-why">
                    {r.galaxy_name ?? pretty(r.galaxy)}{todos.comun.punto}{r.votes > 0 ? todos.comun.votos(r.votes) : t.primero}
                  </span>
                </Enlace>
              </li>
            ))}
          </ul>
          {!todas && topics.length > A_LA_VISTA && (
            <p className="comments-more">
              <button type="button" className="secondary" onClick={() => setTodas(true)}>{t.verTodos(topics.length)}</button>
            </p>
          )}
        </>
      )}
    </section>
  );
}
