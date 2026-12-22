import { aspectoDe, trazosDePieza } from "@/lib/misiones/dibujos";

/**
 * Una pieza de las misiones en su etapa (lib/misiones/dibujos.ts, donde vive
 * el arte). Con etapa 0 sale su boceto, tenue. Es un dibujo de acompañamiento:
 * el nombre y la etapa van escritos al lado. `quieta` la pinta sin movimiento,
 * para cuando hay muchas a la vez. `velada` la deja en sombra: se ve que hay
 * algo sin enseñar en qué se convierte (la evolución es secreta).
 */
export default function PiezaDeMision({ pieza, etapa, size = 96, quieta = false, velada = false }: {
  pieza: string; etapa: number; size?: number; quieta?: boolean; velada?: boolean;
}) {
  return (
    <svg className="mision-dibujo" viewBox="0 0 64 64" width={size} height={size} data-etapa={etapa} data-pieza={pieza}
         data-aspecto={etapa > 0 ? aspectoDe(pieza, etapa) : 0} data-velada={velada || undefined}
         aria-hidden="true" focusable="false">
      {trazosDePieza(pieza, etapa).map((t, i) => (
        <path
          key={i} d={t.d} fill={t.fill ?? "none"} stroke={t.stroke} strokeWidth={t.width} strokeDasharray={t.dash}
          opacity={t.opacity} strokeLinecap="round" strokeLinejoin="round"
          transform={t.dx != null || t.dy != null ? `translate(${t.dx ?? 0} ${t.dy ?? 0})` : undefined}
          className={t.anima && !quieta ? `mision-${t.anima}` : undefined}
          style={t.anima && !quieta ? {
            ...(t.retraso ? { animationDelay: `${t.retraso * -0.37}s` } : null),
            ...(t.opacity != null ? { ["--o" as string]: t.opacity } : null),
          } : undefined}
        />
      ))}
    </svg>
  );
}
