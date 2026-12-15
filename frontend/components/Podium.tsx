"use client";
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { LayoutGroup, motion } from "motion/react";
import AnimatedNumber from "./AnimatedNumber";
import PostuladoImagen from "./PostuladoImagen";
import { cue } from "@/lib/sound";

export interface PodiumPlace {
  candidate: string;
  name: string;
  position: number;
  /** Lugar que se muestra: con los mismos votos, el mismo. */
  rank?: number;
  tied?: boolean;
  votes: number;
  color: string;
  /** Lugares que subió en la temporada, si subió. */
  climbed?: number;
}

// El podio grande de la página de ranking. Cuando cambia el orden (por ejemplo
// al pasar de Hoy a Histórico) los lugares se acomodan con un resorte, y quien
// sube suena, si la persona encendió los sonidos de la interfaz.
export default function Podium({ places }: { places: PodiumPlace[] }) {
  const before = useRef<string>(places.map((p) => p.candidate).join("|"));
  useEffect(() => {
    const now = places.map((p) => p.candidate).join("|");
    if (now !== before.current) cue("rise");
    before.current = now;
  }, [places]);
  return (
    <LayoutGroup>
      <ol className="podium-big" aria-label="Podio">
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
            <span className="place-number">{p.rank ?? p.position}º</span>
            <span className="place-name">{p.name}</span>
            <span className="place-votes">
              <AnimatedNumber value={p.votes} /> {p.votes === 1 ? "voto" : "votos"}
            </span>
            {p.climbed ? (
              <span className="mover">▲ subió {p.climbed} {p.climbed === 1 ? "lugar" : "lugares"}</span>
            ) : null}
          </motion.li>
        ))}
      </ol>
    </LayoutGroup>
  );
}
