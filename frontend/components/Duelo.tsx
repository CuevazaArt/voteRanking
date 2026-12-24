"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { Fecha } from "@/components/Fecha";
import { forumApi } from "@/components/ForumSession";
import { Enlace, useIdioma, useTextos } from "@/components/Idioma";
import PostuladoImagen from "@/components/PostuladoImagen";
import Rico from "@/components/Rico";
import { displayName } from "@/lib/explorer";
import { daysUntil, type Duelo } from "@/lib/forum";
import { colorEn, coloresDeRanking } from "@/lib/palette";

/** El duelo que corre y cómo terminó el último. null mientras llega, o si el lector no sabe de duelos. */
export function useDuelo() {
  const idioma = useIdioma();
  const [duelo, setDuelo] = useState<{ current: Duelo | null; last: Duelo | null } | null>(null);
  useEffect(() => {
    let vivo = true;
    forumApi<{ current: Duelo | null; last: Duelo | null }>(`duel?lang=${idioma}`)
      .then((llega) => { if (vivo) setDuelo(llega); })
      .catch(() => { /* sin duelo, la portada sigue como siempre */ });
    return () => { vivo = false; };
  }, [idioma]);
  return duelo;
}

// El duelo de la semana (docs/FORO_Y_CICLO.md, sección 12): fijado arriba del
// Jury Room y, con `enHilo`, dentro de su conversación. Los votos son los del
// ranking, en totales.
export default function TarjetaDeDuelo({ duelo: d, enHilo = false }: { duelo: Duelo; enHilo?: boolean }) {
  const t = useTextos().foro.duelo;
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => { setAhora(Date.now()); }, []);
  const cerrado = d.phase === "closed";
  const colores = coloresDeRanking(d.sides.map((s) => s.candidate));
  const total = d.sides.reduce((suma, s) => suma + s.votes, 0);
  const primero = d.sides.find((s) => s.candidate === d.ahead);
  const resultado = primero
    ? <Rico frase={cerrado ? t.gano : t.arriba} con={{ quien: <strong>{displayName(primero)}</strong> }} />
    : cerrado ? t.empate : total ? t.iguales : t.sinVotos;
  // En la portada, el que ya terminó va en chico: solo dice cómo quedó.
  const chico = cerrado && !enHilo;
  const id = `duelo-${d.id}${enHilo ? "-hilo" : ""}`;
  const dias = ahora === null ? 0 : daysUntil(d.closes_at, ahora);
  const ranking = `/r/${encodeURIComponent(d.ranking.community)}/${encodeURIComponent(d.ranking.slug)}`;
  return (
    <section className={chico ? "duel is-over" : "duel"} aria-labelledby={id}
             style={{ "--izquierda": colorEn(colores, d.sides[0].candidate), "--derecha": colorEn(colores, d.sides[1].candidate) } as CSSProperties}>
      <p className="duel-tag" id={enHilo ? id : undefined}>
        <strong>{chico ? t.anterior : t.etiqueta}</strong>
        {!cerrado && ahora !== null && <span>{dias > 1 ? t.quedan(dias) : t.ultimoDia}</span>}
        <span><Rico frase={cerrado ? t.termino : t.termina} con={{ fecha: <Fecha iso={d.closes_at} hora={false} /> }} /></span>
      </p>
      {!enHilo && <h2 id={id} lang={d.lang}>{d.title}</h2>}
      <ul className="duel-sides">
        {d.sides.map((s, i) => (
          <li key={s.candidate} className={s.candidate === d.ahead ? "is-ahead" : undefined} data-contra={i === 0 && !chico ? t.contra : undefined}>
            <PostuladoImagen slug={s.candidate} size={chico ? 44 : enHilo ? 72 : 104} />
            <strong>{displayName(s)}</strong>
            <span>{t.votos(s.votes)}</span>
          </li>
        ))}
      </ul>
      {/* La barra repite lo que ya dicen los números. */}
      {total > 0 && !chico && (
        <div className="duel-bar" aria-hidden="true">
          {d.sides.map((s) => <span key={s.candidate} style={{ flexGrow: s.votes }} />)}
        </div>
      )}
      <p className="duel-result">{resultado}</p>
      <div className="duel-actions">
        {!enHilo && d.thread_id !== null && (
          <Enlace href={`/forum/thread/${d.thread_id}`} className={cerrado ? undefined : "button-link"}>{cerrado ? t.leer : t.conversar}</Enlace>
        )}
        {!cerrado && <Enlace href={ranking}>{t.votar}</Enlace>}
        {d.people > 1 && <span>{t.personas(d.people)}</span>}
      </div>
      {!cerrado && <p className="note">{t.nota}</p>}
    </section>
  );
}
