import { GUION_DE_BIENVENIDA } from "@/lib/bienvenida";
import type { Textos } from "@/lib/i18n/es";
import { BotonDeBienvenida, EleccionEnEspera } from "./BienvenidaViva";
import { EscenaDelVoto } from "./Diagramas";
import { Enlace } from "./Idioma";

type Props = {
  t: Textos;
  /** A dónde lleva "Elige a tu favorito": la mesa de votación de la portada o, si no la hay, la lista de rankings. */
  destino: string;
};

// La bienvenida de la portada (docs/BIENVENIDA.md): por qué vale la pena votar
// (punto 1 de la revisión de la alpha), cómo se entra (punto 2) y el dibujo de
// qué, cómo y dónde es voteRanking (punto 30). Va entre el teatro y el gran
// ranking. Se puede plegar, y el navegador lo recuerda (lib/bienvenida.ts).
export default function Bienvenida({ t, destino }: Props) {
  const b = t.portada.bienvenida;
  const nombres: Record<string, string> = t.identidad.nombres;
  return (
    <section className="bienvenida" aria-labelledby="bienvenida-titulo">
      {/* Antes de pintar: si la persona ya la ocultó, llega plegada. */}
      <script dangerouslySetInnerHTML={{ __html: GUION_DE_BIENVENIDA }} />
      <div className="bienvenida-cabeza">
        <p className="bienvenida-etiqueta">{b.etiqueta}</p>
        <h2 id="bienvenida-titulo">{b.titulo}</h2>
        <BotonDeBienvenida controla="bienvenida-cuerpo" />
      </div>
      <EleccionEnEspera />
      <div className="bienvenida-cuerpo" id="bienvenida-cuerpo">
        <p className="lead">{b.entrada}</p>
        <EscenaDelVoto t={b.escena} nombres={nombres} />

        <h3 className="sr-only">{b.pasos.titulo}</h3>
        <ol className="bienvenida-pasos">
          {b.pasos.lista.map((paso, i) => (
            <li key={i}>
              <span className="bienvenida-numero" aria-hidden="true">{i + 1}</span>
              <strong>{paso.titulo}</strong>
              <span>{paso.texto}</span>
            </li>
          ))}
        </ol>

        <div className="bienvenida-donde">
          <div>
            <h3>{b.donde.titulo}</h3>
            <p>{b.donde.texto}</p>
          </div>
          {/* El cuaderno público: tres hojas unidas. */}
          <svg viewBox="0 0 190 56" aria-hidden="true" focusable="false">
            <path d="M52 28h16M122 28h16" className="union" />
            {[0, 70, 140].map((x, i) => (
              <g key={x} data-hoja={i}>
                <rect x={x} y="2" width="50" height="52" rx="9" />
                <path d={`M${x + 10} 17h30M${x + 10} 28h30M${x + 10} 39h18`} />
              </g>
            ))}
          </svg>
        </div>

        <h3>{b.razones.titulo}</h3>
        <ul className="bienvenida-razones">
          {b.razones.lista.map((razon, i) => (
            <li key={i}>
              <strong>{razon.titulo}</strong>
              <span>{razon.texto}</span>
            </li>
          ))}
        </ul>

        <p className="bienvenida-acciones">
          <a href={destino} className="button-link">{b.elegir}</a>
          <Enlace href="/guide/wallet" className="button-link secondary">{b.wallet}</Enlace>
        </p>
      </div>
    </section>
  );
}
