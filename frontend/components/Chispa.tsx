/** La chispa que queda en el botón al que señala la guía (docs/ACCESO_RAPIDO.md). Es adorno: el paso también se dice. */
export default function Chispa() {
  return (
    <svg className="chispa" viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" focusable="false">
      <path d="M8 0.5l1.7 5.3 5.8 2.2-5.8 2.2L8 15.5l-1.7-5.3L0.5 8l5.8-2.2z" />
    </svg>
  );
}
