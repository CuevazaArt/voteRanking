import { trazosDePieza } from "@/lib/misiones/dibujos";

/**
 * Una pieza de las misiones en su etapa (lib/misiones/dibujos.ts, donde vive
 * el arte provisional). Con etapa 0 sale su boceto, tenue. Es un dibujo de
 * acompañamiento: el nombre y la etapa van escritos al lado.
 */
export default function PiezaDeMision({ pieza, etapa, size = 96 }: { pieza: string; etapa: number; size?: number }) {
  return (
    <svg className="mision-dibujo" viewBox="0 0 64 64" width={size} height={size} data-etapa={etapa} aria-hidden="true" focusable="false">
      {trazosDePieza(pieza, etapa).map((t, i) => (
        <path
          key={i} d={t.d} fill={t.fill ?? "none"} stroke={t.stroke} strokeWidth={t.width} strokeDasharray={t.dash}
          strokeLinecap="round" strokeLinejoin="round" className={t.anima ? `mision-${t.anima}` : undefined}
        />
      ))}
    </svg>
  );
}
