"use client";
import { useId } from "react";
import { pretty } from "@/lib/explorer";
import { dibujoDelTreasure, esHuella, tonadaDe, type Pieza } from "@/lib/sorteo";
import { audition, type Note } from "@/lib/sound";
import { useTextos } from "./Idioma";
import Rico from "./Rico";

// Un Treasure (docs/SORTEO.md): la pieza única que sale de un sorteo. Su dibujo
// y su tonada salen de la huella que señaló al ganador, así que no hay dos iguales.

/** Las nueve notas de la pieza, como las toca el sitio. */
export const notasDeLaPieza = (huella: string): Note[] =>
  tonadaDe(huella).map((freq, i) => ({ freq, at: i * 0.19, length: 0.18, gain: 0.22, wave: "triangle" as const }));

export default function Treasure({ pieza, size = 150, conTonada = true }: { pieza: Pieza; size?: number; conTonada?: boolean }) {
  const t = useTextos().sorteo.pieza;
  const uid = useId();
  if (!esHuella(pieza.hash)) return null;
  return (
    <figure className="treasure">
      <span
        className="treasure-arte" style={{ width: size, height: size }}
        // El dibujo se arma solo con números que salen de la huella, ya comprobada (lib/sorteo.ts).
        dangerouslySetInnerHTML={{ __html: dibujoDelTreasure(pieza.hash, `tr${uid}`, t.titulo(pieza.name)) }}
      />
      <figcaption>
        <strong className="treasure-nombre">{pieza.name}</strong>
        <span className="note">{t.unica}{pieza.season ? ` · ${t.temporada(pieza.season)}` : ""}</span>
        {pieza.candidate && (
          <span className="note">
            <Rico frase={t.candidato} con={{ nombre: <strong>{pieza.candidate.name ?? pretty(pieza.candidate.slug)}</strong> }} />
          </span>
        )}
        {conTonada && (
          <button type="button" className="secondary treasure-tonada" onClick={() => audition(notasDeLaPieza(pieza.hash))}>
            <span aria-hidden="true">♪</span> {t.tonada}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
