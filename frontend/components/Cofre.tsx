/**
 * El signo de Trove: un cofre propio, con el mismo trazo que los dibujos de la
 * barra (docs/ACCESO_RAPIDO.md). Dentro de Trove, y al pasar por su botón, la
 * tapa se levanta (app/barra.css). Es adorno: el nombre siempre va escrito.
 */
export default function Cofre({ size = 20 }: { size?: number }) {
  return (
    <svg className="cofre" viewBox="0 0 20 20" width={size} height={size} aria-hidden="true" focusable="false">
      <path className="cofre-tapa" d="M3 9.2V8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1.2z" />
      <path d="M3 9.2h14v7.3H3zM10 9.2v3" />
    </svg>
  );
}
