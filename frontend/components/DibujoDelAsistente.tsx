import { VERBENA as V } from "@/lib/verbena";

// El dibujo de la página de los asistentes (docs/AGENTES.md): el robot ofrece la
// papeleta ya marcada y la pluma la tiene una persona. Se mueve solo con CSS
// (las clases .dl-* de las páginas de soporte), así que obedece la pausa del
// sitio y el "reducir movimiento"; quieto se ve completo.

function Destello({ x, y, r, color, retraso }: { x: number; y: number; r: number; color: string; retraso: string }) {
  return (
    <path className="dl-titilar" style={{ animationDelay: retraso }} fill={color}
          d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`} />
  );
}

export default function DibujoDelAsistente({ descripcion }: { descripcion: string }) {
  return (
    <div className="dibujo-legal">
      <svg viewBox="0 0 300 220" role="img" aria-label={descripcion} focusable="false">
        <Destello x={30} y={40} r={7} color={V.cempasuchil} retraso="-0.6s" />
        <Destello x={270} y={34} r={6} color={V.turquesa} retraso="-1.8s" />
        <Destello x={150} y={24} r={5} color={V.rosa} retraso="-2.6s" />
        {/* El asistente: un robot pequeño que solo ofrece. */}
        <g>
          <path d="M70 58V44" stroke={V.jacaranda} strokeWidth={4} strokeLinecap="round" />
          <circle className="dl-brillo" cx={70} cy={38} r={8} fill={V.lima} />
          <rect x={34} y={58} width={72} height={56} rx={18} fill={V.jacaranda} />
          <rect x={43} y={68} width={54} height={34} rx={12} fill={V.noche} />
          <circle cx={58} cy={83} r={5.5} fill={V.turquesa} />
          <circle cx={82} cy={83} r={5.5} fill={V.turquesa} />
          <path d="M62 93q8 6 16 0" stroke={V.turquesa} strokeWidth={3} strokeLinecap="round" fill="none" />
          <rect x={42} y={120} width={56} height={58} rx={14} fill={V.jacaranda} />
          <circle cx={70} cy={146} r={8} fill={V.rosa} />
          <path d="M52 178v18M88 178v18" stroke={V.jacaranda} strokeWidth={10} strokeLinecap="round" />
          <path d="M42 134q-16 10-12 30" stroke={V.jacaranda} strokeWidth={9} strokeLinecap="round" fill="none" />
        </g>
        {/* La papeleta, ya marcada. El renglón de la firma sigue vacío. */}
        <rect x={122} y={62} width={104} height={134} rx={10} fill={V.papel} />
        <g fill={V.jacaranda} opacity={0.55}>
          <rect x={160} y={84} width={50} height={6} rx={3} />
          <rect x={160} y={110} width={42} height={6} rx={3} />
          <rect x={160} y={136} width={48} height={6} rx={3} />
        </g>
        <path fill={V.cempasuchil} stroke={V.cempasuchilSombra} strokeWidth={1.5} strokeLinejoin="round"
              d="M144 76l3.4 7 7.6 1-5.6 5.3 1.4 7.7-6.8-3.7-6.8 3.7 1.4-7.7-5.6-5.3 7.600-1z" />
        <circle cx={144} cy={113} r={6} fill="none" stroke={V.jacaranda} strokeWidth={2.5} />
        <circle cx={144} cy={139} r={6} fill="none" stroke={V.jacaranda} strokeWidth={2.5} />
        <path d="M136 178h62" stroke={V.noche} strokeWidth={2.5} strokeDasharray="5 5" />
        {/* El brazo del robot, por delante: la sostiene, no la firma. */}
        <path d="M98 134q14 8 28 2" stroke={V.jacaranda} strokeWidth={9} strokeLinecap="round" fill="none" />
        {/* La pluma la tiene la persona. */}
        <g className="dl-lapiz">
          <g transform="rotate(38 206 172)">
            <rect x={200} y={112} width={12} height={48} rx={3} fill={V.rosa} />
            <path d="M200 160h12l-6 14z" fill={V.cempasuchil} />
          </g>
          <path d="M300 128c-22-14-40-12-56-4-8 4-14 10-10 16 3 5 10 3 16 0-8 6-14 10-10 16 3 5 9 4 16 0 14 10 28 10 44 6z" fill="#e0a878" />
          <path d="M250 140q8-4 14-4M250 156q8-4 12-4" stroke={V.noche} strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" fill="none" />
        </g>
      </svg>
    </div>
  );
}
