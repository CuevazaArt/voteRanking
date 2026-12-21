"use client";
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { LayoutGroup, motion } from "motion/react";
import AnimatedNumber from "./AnimatedNumber";
import PostuladoImagen from "./PostuladoImagen";
import { cue } from "@/lib/sound";
import { useTextos } from "./Idioma";

export interface PodiumPlace {
  candidate: string;
  name: string;
  position: number;
  /** Lugar que se muestra: con los mismos votos, el mismo. */
  rank?: number;
  tied?: boolean;
  votes: number;
  color: string;
  /** Lugares que subió en la temporada. Quien bajó llega en negativo y no se anuncia. */
  climbed?: number;
}

// El podio grande de la página de ranking. Cuando cambia el orden (por ejemplo
// al pasar de Hoy a Histórico) los lugares se acomodan con un resorte, y quien
// sube suena, si la persona encendió los sonidos de la interfaz.
export default function Podium({ places }: { places: PodiumPlace[] }) {
  const t = useTextos();
  const before = useRef<string>(places.map((p) => p.candidate).join("|"));
  useEffect(() => {
    const now = places.map((p) => p.candidate).join("|");
    if (now !== before.current) cue("rise");
    before.current = now;
  }, [places]);
  return (
    <LayoutGroup>
      <ol className="podium-big" aria-label={t.ranking.podio}>
        {places.map((p) => (
          <motion.li
            key={p.candidate}
            layout
            className={`place-${p.position}`}
            style={{ "--accent": p.color } as CSSProperties}
            whileHover={{ y: -4 }}
            data-tied={p.tied ? "true" : undefined}
          >
            <span className="place-img">
              <PostuladoImagen slug={p.candidate} size={(p.rank ?? p.position) === 1 ? 132 : 104} />
            </span>
            <span className="place-number">{t.comun.lugar(p.rank ?? p.position)}</span>
            <span className="place-name">{p.name}</span>
            <span className="place-votes">
              <AnimatedNumber value={p.votes} unidad={t.comun.unidadDeVotos} />
            </span>
            {p.climbed && p.climbed > 0 ? (
              <span className="mover">▲ {t.ranking.subio(p.climbed)}</span>
            ) : null}
          </motion.li>
        ))}
      </ol>
    </LayoutGroup>
  );
}
