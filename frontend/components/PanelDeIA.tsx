"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { displayName } from "@/lib/explorer";
import { coincidencias, pedirPanel, sePuedeVer, type PanelDeIA as Datos, type PickDeIA } from "@/lib/panel";
import { cue } from "@/lib/sound";
import { Fecha } from "./Fecha";
import { useIdioma, useTextos } from "./Idioma";
import { medir } from "./Medicion";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useMiVotoEn } from "./useVotados";
import { useWallet } from "./WalletProvider";

// El panel de IA de un tema (docs/PANEL_DE_IA.md): el favorito que dio cada
// modelo, aparte del voto de los fans. No son votos y nunca se suman.
//
// Se abre después de votar: si alguien vota lo que dijo una IA, comparar ya no
// dice nada. Es un velo, no un candado: el lector contesta a quien pregunte.
// La página nunca lo espera; los favoritos se piden al tocar el botón.

type Props = {
  galaxy: string;
  topic: string;
  /** A cuántos modelos se les preguntó. */
  modelos: number;
  /** ¿El tema recibe votos hoy? Si no, no hay en qué influir y se puede abrir sin votar. */
  seVota: boolean;
  /** El primer lugar de los fans, si lo hay y no está empatado. */
  lider: string | null;
};

export default function PanelDeIA({ galaxy, topic, modelos, seVota, lider }: Props) {
  const t = useTextos().panel;
  const idioma = useIdioma();
  const { address, votesFrom } = useWallet();
  const voto = useMiVotoEn(galaxy, topic);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [fase, setFase] = useState<"cerrado" | "pidiendo" | "falla">("cerrado");
  const lista = useRef<HTMLUListElement>(null);
  const abierto = sePuedeVer(seVota, voto);
  const tuyo = voto?.free_vote?.candidate ?? null;

  const ver = async () => {
    if (fase === "pidiendo") return;
    cue("tap");
    setFase("pidiendo");
    const llego = await pedirPanel(topic, idioma);
    if (!llego) return setFase("falla");
    medir("ai_panel_open", seVota ? "voted" : "closed");
    setDatos(llego);
  };

  // El botón se va: el foco pasa a lo que salió en su lugar. Se le da al pintarse
  // la lista y no «en el siguiente cuadro»: si ese cuadro llegaba antes que la
  // lista, no había a quién dárselo y el foco se quedaba en la nada.
  useLayoutEffect(() => {
    if (datos) lista.current?.focus();
  }, [datos]);

  return (
    <section className="card panel-ia" aria-labelledby="panel-ia-titulo">
      <h2 id="panel-ia-titulo"><Robot forma={1} />{t.titulo}</h2>
      {datos ? (
        <Favoritos datos={datos} tuyo={tuyo} lider={lider} lista={lista} />
      ) : (
        <>
          <p className="summary">{abierto ? t.listo(modelos) : t.cerrado(modelos)}</p>
          {abierto ? (
            <button type="button" className="secondary" aria-disabled={fase === "pidiendo"} aria-busy={fase === "pidiendo"} onClick={() => void ver()}>
              {t.boton}
            </button>
          ) : (!address || votesFrom === "falta_entrar") && <p className="note">{t.yaVoto}</p>}
          <p role="status" className="panel-ia-aviso">{fase === "falla" && t.falla}</p>
        </>
      )}
    </section>
  );
}

function Favoritos({ datos, tuyo, lider, lista }: {
  datos: Datos; tuyo: string | null; lider: string | null; lista: React.RefObject<HTMLUListElement | null>;
}) {
  const t = useTextos().panel;
  const nombres = new Map(datos.candidates.map((c) => [c.candidate, displayName(c)]));
  const nombre = (slug: string) => nombres.get(slug) ?? displayName({ candidate: slug });
  const iguales = tuyo && nombres.has(tuyo) ? coincidencias(datos.picks, tuyo) : null;
  return (
    <>
      <ul className="panel-ia-lista" ref={lista} tabIndex={-1} aria-labelledby="panel-ia-titulo">
        {datos.picks.map((p, i) => (
          <li key={p.model} data-igual={p.state === "picked" && p.candidate === tuyo}>
            <span className="panel-ia-modelo">
              <Robot forma={i} />
              <span className="panel-ia-nombre">{p.model_name}{p.maker && <small>{p.maker}</small>}</span>
            </span>
            <Eleccion pick={p} nombre={nombre} />
            {p.state === "picked" && p.candidate === tuyo && <span className="panel-ia-igual">{t.igualQueTu}</span>}
          </li>
        ))}
      </ul>
      {iguales && <p className="panel-ia-comparar">{t.coinciden(iguales.n, iguales.de, nombre(tuyo!))}</p>}
      {lider && <p className="panel-ia-comparar"><Rico frase={t.fans} con={{ nombre: <strong>{lider}</strong> }} /></p>}
      <p className="note">{datos.times > 1 ? t.otraVez(datos.times) : t.unaVez}</p>
      <p className="note">{t.noVotan}</p>
      {datos.newer > 0 && <p className="note">{t.nuevos(datos.newer)}</p>}
      <details>
        <summary>{t.como}</summary>
        <p className="note">{t.simulacion} {t.porQue}</p>
        {datos.served_by && <p className="note">{t.servidoPor(datos.served_by)}</p>}
        <h3>{t.pregunta}</h3>
        <blockquote lang="en">{datos.question}</blockquote>
        <h3>{t.instrucciones}</h3>
        <blockquote lang="en">{datos.instructions}</blockquote>
        <h3>{t.orden}</h3>
        <dl className="panel-ia-ordenes">
          {datos.picks.map((p) => (
            <div key={p.model}>
              <dt>{p.model_name} <code>{p.model}</code></dt>
              <dd>
                <span className="note"><Rico frase={t.fecha} con={{ fecha: <Fecha iso={p.asked_at} /> }} /></span>
                <ol>{p.shown.map((s) => <li key={s}>{nombre(s)}</li>)}</ol>
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  );
}

function Eleccion({ pick, nombre }: { pick: PickDeIA; nombre: (slug: string) => string }) {
  const t = useTextos().panel;
  if (pick.state !== "picked" || !pick.candidate) {
    return <span className="panel-ia-nada">{pick.state === "declined" ? t.noQuiso : t.sinRespuesta}</span>;
  }
  return (
    <span className="panel-ia-favorito">
      <PostuladoImagen slug={pick.candidate} size={64} />
      <strong>{nombre(pick.candidate)}</strong>
    </span>
  );
}

/** Tres robots de papel, dibujados para esto: no son el logo de nadie. */
const ANTENAS = [
  <path key="0" d="M12 7V3.5M10.3 3.2h3.4" />,
  <path key="1" d="M9 7 7 3.5M15 7l2-3.5" />,
  <path key="2" d="M12 7V5.4M9.4 4.2a3.7 3.7 0 0 1 5.2 0" />,
];
const CARAS = [
  <path key="0" d="M9 12h.01M15 12h.01M9.5 15.5h5" />,
  <path key="1" d="M8.4 12.4 9.4 11.4l1 1M13.6 12.4l1-1 1 1M9.8 15.2q2.2 1.8 4.4 0" />,
  <path key="2" d="M8.5 11.8h2M13.5 11.8h2M11 15.4h2" />,
];
const Robot = ({ forma }: { forma: number }) => (
  <svg className="panel-ia-robot" data-forma={forma % 3} viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
    <rect x="5" y="7" width="14" height="12" rx={[3, 6, 1.5][forma % 3]} />
    <path d="M3 11.5v3M21 11.5v3" />
    {ANTENAS[forma % 3]}
    {CARAS[forma % 3]}
  </svg>
);
