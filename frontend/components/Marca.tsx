import { VERBENA } from "@/lib/verbena";

// La marca de voteRanking (docs/IDENTIDAD.md): un podio de tres barras de
// papel picado. La más alta, al centro, es el primer lugar.
export default function Marca({ size = 30 }: { size?: number }) {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill={VERBENA.turquesa} fillRule="evenodd" d="M2 30V14a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v16zM6 16.4l2.2 2.8L6 22l-2.2-2.8z" />
      <path fill={VERBENA.cempasuchil} fillRule="evenodd" d="M12 30V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v25zM16 7.6l2.4 3.2-2.4 3.2-2.4-3.2zM16 17.2l2.2 2.8-2.2 2.8-2.2-2.8z" />
      <path fill={VERBENA.rosa} fillRule="evenodd" d="M22 30V20a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v10zM26 21.2l2 2.6-2 2.6-2-2.6z" />
    </svg>
  );
}
