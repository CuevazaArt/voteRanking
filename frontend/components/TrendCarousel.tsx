"use client";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useReducedMotion } from "@/lib/motion";
import { slideDurations, step } from "@/lib/portada";
import type { Trend } from "@/lib/types";
import TrendCard from "./TrendCard";

// El carrusel de tendencias de la portada (docs/PORTADA.md). Cada lámina se
// queda según su puntaje: lo más relevante, más tiempo; lo demás, más breve.
// Se pausa con su botón, al pasar el puntero o el foco por encima y cuando la
// pestaña no se ve. Con "reducir movimiento" no avanza solo.
export default function TrendCarousel({ trends }: { trends: Trend[] }) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const durations = useMemo(
    () => slideDurations(trends.map((t) => t.score ?? t.recent_votes)),
    [trends],
  );
  const count = trends.length;
  const current = Math.min(index, Math.max(0, count - 1));
  const running = playing && !reduced && !hovered && !focused && visible && count > 1;

  useEffect(() => {
    const onVisibility = () => setVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex((i) => step(i, 1, count)), durations[current]);
    return () => clearTimeout(timer);
  }, [running, current, count, durations]);

  const go = useCallback((delta: number) => setIndex((i) => step(i, delta, count)), [count]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };

  if (!count) return <p className="summary">Todavía no hay votos para medir tendencias.</p>;
  const trend = trends[current];
  const seconds = Math.round(durations[current] / 1000);

  return (
    <div
      className="carousel"
      role="region"
      aria-roledescription="carrusel"
      aria-label="Lo que está en tendencia"
      onKeyDown={onKeyDown}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); }}
    >
      <div className="carousel-controls">
        <button type="button" className="secondary" onClick={() => go(-1)} aria-label="Tendencia anterior">
          <span aria-hidden="true">◀</span>
        </button>
        <button type="button" className="secondary carousel-play" onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pausar el carrusel" : "Reanudar el carrusel"} disabled={reduced}>
          <span aria-hidden="true">{playing && !reduced ? "❚❚" : "▶"}</span>
          <span className="carousel-play-text">{playing && !reduced ? "Pausar" : "Reanudar"}</span>
        </button>
        <button type="button" className="secondary" onClick={() => go(1)} aria-label="Tendencia siguiente">
          <span aria-hidden="true">▶</span>
        </button>
        <span className="carousel-count" aria-hidden="true">{current + 1} / {count}</span>
      </div>

      <div className="carousel-viewport" aria-live={running ? "off" : "polite"}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${trend.community}/${trend.ranking}`}
            role="group"
            aria-roledescription="lámina"
            aria-label={`${current + 1} de ${count}: ${trend.title}`}
            className="carousel-slide"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.35 }}
          >
            <TrendCard trend={trend} rank={current + 1} />
          </motion.div>
        </AnimatePresence>
        {running && (
          // La barra cuenta el tiempo de la lámina; al pausar, el tiempo vuelve a empezar.
          <span className="carousel-progress" aria-hidden="true">
            <span key={current} style={{ animationDuration: `${durations[current]}ms` }} />
          </span>
        )}
      </div>

      <ol className="carousel-dots" aria-label="Elegir tendencia">
        {trends.map((t, i) => (
          <li key={`${t.community}/${t.ranking}`} style={{ flexGrow: durations[i] }}>
            <button type="button" aria-current={i === current ? "true" : undefined}
                    aria-label={`Ver ${i + 1}: ${t.title}`} onClick={() => setIndex(i)}>
              <span aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <p className="note carousel-note">
        {reduced
          ? "Tu sistema pide reducir movimiento: el carrusel no avanza solo. Usa las flechas o los puntos."
          : `Lo más votado se queda más tiempo en pantalla; esta tendencia, unos ${seconds} segundos. Se pausa al pasar el puntero o el teclado.`}
      </p>
    </div>
  );
}
