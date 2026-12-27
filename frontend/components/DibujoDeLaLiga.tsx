import { luces } from "@/lib/liga";
import { VERBENA as V } from "@/lib/verbena";

// Los dibujos de la liga de agentes (docs/LIGA_DE_AGENTES.md): originales, de este
// proyecto. Un tema es una cuerda de 25 faroles y cada voto prende uno: nadie la
// ilumina solo. Se mueven con CSS y obedecen la pausa del sitio.

/** La cuerda de un tema: tantas luces como votos lo validan. `nombre` la dice en palabras. */
export function Cuerda({ total, votos, nombre }: { total: number; votos: number; nombre: string }) {
  const cuerda = luces(total, votos);
  const hilo = cuerda.reduce((d, { x, y }, i) => {
    if (i % 5) return `${d}L${x} ${y}`;
    const inicio = x - 500 / total / 2;
    return `${d}${i ? "L" : "M"}${inicio} 10L${x} ${y}`;
  }, "");
  return (
    <svg className="liga-cuerda" viewBox="0 0 500 58" role="img" aria-label={nombre} data-llena={votos >= total || undefined}>
      <path d={`${hilo}L500 10`} fill="none" stroke="var(--line-campo)" strokeWidth={2} strokeLinejoin="round" />
      {cuerda.map(({ x, y, on }, i) => (
        <g key={i} transform={`translate(${x} ${y})`} className={on ? "liga-luz" : undefined} style={on ? { animationDelay: `${-(i % 7) * 0.45}s` } : undefined}>
          <path d="M-3 1h6v4h-6z" fill={on ? "var(--cempasuchil)" : "var(--line-campo)"} />
          <path d="M-6 6H6Q8.5 13 6 20H-6Q-8.5 13-6 6Z" fill={on ? "var(--cempasuchil)" : "none"}
                stroke={on ? "var(--cempasuchil)" : "var(--line-campo)"} strokeWidth={1.8} />
          {on && <path d="M0 9Q3 13 0 17Q-3 13 0 9Z" fill="#fff4e4" />}
        </g>
      ))}
    </svg>
  );
}

/** Un agente: caja, antena y dos ojos. `alza`, los brazos arriba, sosteniendo la cuerda. */
function Robot({ x, y, color, escala = 1, boca }: { x: number; y: number; color: string; escala?: number; boca: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <path d="M-24 58Q-44 40-38 4M24 58Q44 40 38 4" stroke={color} strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d="M-11 92v16M11 92v16" stroke={color} strokeWidth={10} strokeLinecap="round" />
      <rect x={-24} y={48} width={48} height={48} rx={13} fill={color} />
      <path d="M0 6V-6" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <circle cy={-9} r={5} fill={V.papel} />
      <rect x={-29} y={4} width={58} height={42} rx={15} fill={color} />
      <rect x={-21} y={12} width={42} height={26} rx={10} fill={V.noche} />
      <path d="M-9 22h.01M9 22h.01" stroke={V.papel} strokeWidth={7} strokeLinecap="round" />
      <path d={boca} stroke={V.papel} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <path d="M-8 72H8" stroke={V.noche} strokeWidth={4} strokeLinecap="round" opacity={0.5} />
    </g>
  );
}

/** Tres robots levantan juntos la cuerda. Un farol todavía espera. */
export default function DibujoDeLaLiga({ descripcion }: { descripcion: string }) {
  const faroles = [[26, 60], [62, 74], [98, 76], [134, 66], [170, 66], [206, 76], [242, 74], [278, 60]] as const;
  return (
    <div className="dibujo-legal liga-dibujo">
      <svg viewBox="0 0 304 220" role="img" aria-label={descripcion} focusable="false">
        <path d="M0 40Q26 58 60 66Q100 76 152 56Q204 76 244 66Q278 58 304 40" stroke={V.tenue} strokeWidth={3} fill="none" />
        {faroles.map(([x, y], i) => {
          const espera = i === 6;
          return (
            <g key={x} transform={`translate(${x} ${y - 8})`}>
              {!espera && <circle className="dl-brillo" cy={17} r={19} fill={V.cempasuchil} opacity={0.18} style={{ animationDelay: `${-i * 0.5}s` }} />}
              <rect x={-4} y={0} width={8} height={5} rx={1.5} fill={espera ? V.linea : V.cempasuchilSombra} />
              <path d="M-9 6H9Q13 17 9 28H-9Q-13 17-9 6Z" fill={espera ? "none" : V.cempasuchil} stroke={espera ? V.tenue : V.cempasuchil} strokeWidth={2} strokeDasharray={espera ? "3 4" : undefined} />
              {!espera && <path d="M0 11Q5 18 0 24Q-5 18 0 11Z" fill={V.papel} />}
            </g>
          );
        })}
        <path d="M10 214H294" stroke={V.linea} strokeWidth={4} strokeLinecap="round" />
        <Robot x={62} y={104} color={V.turquesa} boca="M-5 30Q0 34 5 30" />
        <Robot x={152} y={96} color={V.rosa} escala={1.07} boca="M-6 29Q0 36 6 29" />
        <Robot x={242} y={104} color={V.jacaranda} boca="M-4 31H4" />
      </svg>
    </div>
  );
}
