"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  deLaRama, destinoDeLaPieza, muestra, parteDelCamino, RAMAS, rankingDe, REGLAS, tarjetaDeLaEstanteria, tarjetaDeLaPieza,
  type Misiones as Datos, type Pieza,
} from "@/lib/misiones";
import { BotonDeTonada, EmblemaDeRama, Peldanos, Tronco } from "./ArteDelArbol";
import Avatar from "./Avatar";
import BotonCompartir from "./Compartir";
import { LoQueCrecio } from "./Estanteria";
import { Fecha } from "./Fecha";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useMisiones } from "./useMisiones";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// La página de las misiones (docs/MISIONES.md): el árbol de las trece piezas,
// los sellos de cada ranking y los de cada temporada. Con la sesión abierta es
// la estantería de la persona; sin ella, una muestra que enseña las cinco etapas.

export default function Misiones() {
  const t = useTextos().misiones;
  const estado = useMisiones();
  if (estado.fase === "cargando") return <p className="note" aria-live="polite">{t.estanteria.cargando}</p>;
  if (estado.fase !== "listo") return <Muestra falla={estado.fase === "falla"} />;
  const { datos, nuevas } = estado;
  if (datos.banned) return <p className="sanction-notice" role="status">{t.estanteria.sancionada}</p>;
  return (
    <>
      <LoQueCrecio nuevas={nuevas} />
      <p className="my-summary">
        <strong>{t.estanteria.resumen(datos.pieces.filter((p) => p.stage > 0).length, datos.pieces.length)}</strong>
      </p>
      <p className="note">{t.estanteria.soloTuya}</p>
      <Arbol piezas={datos.pieces} nuevas={nuevas} fiesta={datos.party} />
      <Temporadas datos={datos} />
      <Sellos datos={datos} />
    </>
  );
}

function Muestra({ falla }: { falla: boolean }) {
  const todos = useTextos();
  const t = todos.misiones;
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const id = useId();
  const [etapa, setEtapa] = useState(3);
  return (
    <>
      {falla && <p className="sheet-error" role="alert">{t.estanteria.sinLector}</p>}
      <section className="card mision-muestra" aria-labelledby={id}>
        <h2 id={id}>{t.muestra.titulo}</h2>
        <p>{t.muestra.texto}</p>
        <fieldset className="mision-etapas">
          <legend>{t.muestra.elegir}</legend>
          {t.etapas.map((nombre, i) => (
            <label key={nombre} data-elegida={etapa === i + 1 || undefined}>
              <input type="radio" name={id} value={i + 1} checked={etapa === i + 1} onChange={() => setEtapa(i + 1)} />
              {nombre}
            </label>
          ))}
        </fieldset>
        {/* La misma pieza en sus cinco etapas, lado a lado: de un vistazo se ve cómo madura. */}
        <ol className="mision-cinco" aria-hidden="true">
          {t.etapas.map((nombre, i) => (
            <li key={nombre} data-elegida={etapa === i + 1 || undefined}>
              <PiezaDeMision pieza="evolve" etapa={i + 1} size={84} quieta={etapa !== i + 1} />
              {nombre}
            </li>
          ))}
        </ol>
        {!wallet.address && (
          <p className="my-actions">
            <button type="button" disabled={wallet.busy} onClick={() => void wallet.connect()} {...acercarse}>
              {wallet.busy ? todos.wallet.conectando : wallet.connector.practice ? todos.wallet.practica : todos.wallet.conectar}
            </button>
          </p>
        )}
        {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
      </section>
      <Arbol piezas={muestra(etapa)} deMuestra />
    </>
  );
}

type Comun = { nuevas?: readonly string[]; fiesta?: Datos["party"]; deMuestra?: boolean };

/** La raíz arriba y, debajo, las cuatro ramas abiertas a la vez. */
function Arbol({ piezas, ...comun }: { piezas: Pieza[] } & Comun) {
  const t = useTextos().misiones;
  const id = useId();
  const raiz = piezas.find((p) => p.branch === "root")!;
  return (
    <div className="arbol">
      <section className="arbol-raiz" aria-labelledby={`${id}-root`}>
        <h2 id={`${id}-root`}>{t.ramas.root}</h2>
        <ol><Mision p={raiz} {...comun} /></ol>
      </section>
      <Tronco vivo={raiz.stage > 0} />
      <div className="arbol-ramas">
        {RAMAS.map((rama) => (
          <section key={rama} data-rama={rama} aria-labelledby={`${id}-${rama}`}>
            <h2 id={`${id}-${rama}`}><EmblemaDeRama rama={rama} />{t.ramas[rama]}</h2>
            <ol>{deLaRama(piezas, rama).map((p) => <Mision key={p.piece} p={p} {...comun} />)}</ol>
          </section>
        ))}
      </div>
    </div>
  );
}

function Mision({ p, nuevas = [], fiesta, deMuestra }: { p: Pieza } & Comun) {
  const todos = useTextos();
  const idioma = useIdioma();
  const { member } = useWallet();
  const t = todos.misiones;
  const { nombre, objeto, como } = t.piezas[p.piece];
  const etapa = p.stage ? t.etapas[p.stage - 1] : "";
  const oculto = Boolean(member?.votes_hidden);
  const crecioCon = deMuestra ? null : rankingDe(p);
  // Mientras suena su tonada, la pieza baila.
  const [sonando, setSonando] = useState(false);
  const cita = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (cita.current) clearTimeout(cita.current); }, []);
  const alSonar = (segundos: number) => {
    if (cita.current) clearTimeout(cita.current);
    setSonando(true);
    cita.current = setTimeout(() => setSonando(false), Math.max(900, segundos * 1000));
  };
  return (
    <li className="mision" data-estado={p.state} data-etapa={p.stage} data-nueva={nuevas.includes(p.piece) || undefined}
        data-sonando={sonando || undefined}>
      <span className="mision-pedestal">
        <PiezaDeMision pieza={p.piece} etapa={p.stage} size={92} />
        <Peldanos etapa={p.stage} />
      </span>
      <div className="mision-datos">
        <h3>{nombre}</h3>
        <p className="mision-objeto">
          {objeto}
          {p.stage > 0 && <span className="mision-etapa">{t.pieza.etapa(etapa, p.stage)}</span>}
          {nuevas.includes(p.piece) && <span className="mision-nueva">{t.pieza.nueva}</span>}
        </p>
        <p>{como}</p>
        {!deMuestra && p.state === "locked" && (
          <p className="note">
            {p.after === "evolve" ? t.pieza.conElPrimerVoto
              : t.pieza.cerrada(t.piezas[p.after!].objeto, t.etapas[REGLAS.opens_at_stage - 1])}
          </p>
        )}
        {p.next && (
          <>
            <progress className="mision-barra" max={1} value={parteDelCamino(p)} aria-label={t.pieza.avance(objeto)} />
            <p className="mision-falta">
              {p.next.missing > 0 && t.pieza.falta(p.next.missing, t.etapas[p.next.stage - 1])}
            </p>
          </>
        )}
        {p.waiting > 0 && p.state === "open" && p.next && <p className="note">{t.pieza.esperan(p.waiting)}</p>}
        {!deMuestra && p.stage === 5 && <p className="mision-falta">{t.pieza.completa}</p>}
        {p.piece === "cook" && fiesta && p.state !== "soon" && (
          <p className="note">
            {fiesta.on ? t.fiesta.ya : <Rico frase={t.fiesta.proxima} con={{ fecha: <Fecha iso={fiesta.starts_at} /> }} />}
          </p>
        )}
        {crecioCon && (
          <p className="note">
            <Rico frase={t.pieza.crecioCon} con={{
              ranking: (
                <Enlace href={`/r/${encodeURIComponent(crecioCon.community)}/${encodeURIComponent(crecioCon.ranking)}`}>
                  {crecioCon.title}
                </Enlace>
              ),
            }} />
          </p>
        )}
        {p.stage > 0 && (
          <div className="mision-acciones">
            {!deMuestra && (
              <BotonCompartir
                breve sobre={objeto} etiqueta={t.compartir.boton(objeto)}
                destino={destinoDeLaPieza(p, oculto)} imagen={tarjetaDeLaPieza(p.piece, idioma)}
                texto={p.piece === "evolve" && p.stage >= 4 ? t.compartir.leon : t.compartir.texto(objeto, etapa)}
              />
            )}
            <BotonDeTonada pieza={p.piece} etapa={p.stage} objeto={objeto} alSonar={alSonar} />
          </div>
        )}
      </div>
    </li>
  );
}

/** Un sello por temporada cerrada, con la imagen de la estantería de ese día. */
function Temporadas({ datos }: { datos: Datos }) {
  const t = useTextos().misiones;
  const idioma = useIdioma();
  return (
    <section className="card" aria-labelledby="temporadas-titulo">
      <h2 id="temporadas-titulo">{t.temporadas.titulo}</h2>
      <p>{t.temporadas.entrada}</p>
      {datos.seasons.length === 0 && datos.season_ends_at && (
        <p className="note"><Rico frase={t.temporadas.primero} con={{ fecha: <Fecha iso={datos.season_ends_at} hora /> }} /></p>
      )}
      {datos.seasons.length > 0 && (
        <ul className="sellos-temporada">
          {datos.seasons.map((s) => (
            <li key={s.closed}>
              <span className="sello-temporada" aria-hidden="true">{s.season}</span>
              <div>
                <h3>{t.temporadas.sello(s.season)}</h3>
                <p className="note"><Fecha iso={s.ends_at} /></p>
                <p>{t.temporadas.detalle(s.rankings, s.votes)}</p>
                <BotonCompartir
                  breve sobre={t.temporadas.sello(s.season)} etiqueta={t.temporadas.compartir(s.season)}
                  destino="/missions?piece=shelf" imagen={tarjetaDeLaEstanteria(s.closed, idioma)}
                  texto={t.compartir.estanteria(s.season)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Un sello por cada ranking donde votó, con su avatar y su favorito. */
function Sellos({ datos }: { datos: Datos }) {
  const t = useTextos().misiones;
  const { address } = useWallet();
  if (!datos.stamps.length || !address) return null;
  return (
    <section className="card" aria-labelledby="sellos-titulo">
      <h2 id="sellos-titulo">{t.sellos.titulo}</h2>
      <p>{t.sellos.entrada}</p>
      <ul className="sellos">
        {datos.stamps.map((s) => (
          <li key={`${s.community}/${s.ranking}`}>
            <span className="sello-dibujo">
              <PostuladoImagen slug={s.candidate} size={64} />
              <Avatar address={address} size={30} />
            </span>
            <Enlace href={`/r/${encodeURIComponent(s.community)}/${encodeURIComponent(s.ranking)}`}>{s.title}</Enlace>
            <span className="note"><Rico frase={t.sellos.favorito} con={{ nombre: <strong>{s.name}</strong> }} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
