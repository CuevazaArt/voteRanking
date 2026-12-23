import { VERBENA } from "@/lib/verbena";

// La marca de voteRanking (docs/IDENTIDAD.md): un podio de tres barras con
// gemas, el mismo dibujo del ícono del sitio (lib/iconos.ts). La más alta, al
// centro, es el primer lugar. Es de la base: no cambia con el disfraz.
export default function Marca({ size = 30 }: { size?: number }) {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="1.5" y="27.5" width="29" height="2.6" rx="1.3" fill={VERBENA.tenue} />
      <path fill={VERBENA.turquesa} d="M3.5 27V15.5a3.5 3.5 0 0 1 7 0V27z" />
      <path fill={VERBENA.cempasuchil} d="M12.5 27V6.5a3.5 3.5 0 0 1 7 0V27z" />
      <path fill={VERBENA.jacaranda} d="M21.5 27v-6.5a3.5 3.5 0 0 1 7 0V27z" />
      {/* Las gemas: rubíes, un diamante y esmeraldas. */}
      <path fill={VERBENA.rosa} d="M7 15.3l1.6 2.2L7 19.7l-1.6-2.2zM7 20.8l1.6 2.2L7 25.2l-1.6-2.2z" />
      <path fill={VERBENA.papel} stroke={VERBENA.noche} strokeWidth="0.7" strokeLinejoin="round" d="M16 9.5l2.3 3.3L16 16.1l-2.3-3.3z" />
      <path fill={VERBENA.lima} d="M25 20.5l1.5 2-1.5 2-1.5-2z" />
    </svg>
  );
}
