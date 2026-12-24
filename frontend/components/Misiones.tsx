"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  deLaRama, destinoDeLaPieza, muestra, pistaDe, RAMAS, rankingDe, tarjetaDeLaEstanteria, tarjetaDeLaPieza, terminada,
  type Misiones as Datos, type Pieza,
} from "@/lib/misiones";
import { aspectoDe } from "@/lib/misiones/dibujos";
import { BotonDeTonada, EmblemaDeRama, Peldanos, Tronco } from "./ArteDelArbol";
import Avatar from "./Avatar";
import BotonCompartir from "./Compartir";
import { LoQueCrecio } from "./Estanteria";
import { Fecha } from "./Fecha";
import EsperaDeXaman from "./EsperaDeXaman";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import PostuladoImagen from "./PostuladoImagen";
import Rico from "./Rico";
import { useMisiones } from "./useMisiones";
import { useAlAcercarse, useWallet } from "./WalletProvider";

// La página de las misiones (docs/MISIONES.md): el árbol de las trece piezas,
// los sellos de cada ranking y los de cada temporada. Con la sesión abierta es
// la estantería de la persona; sin ella, una muestra con las trece en boceto.
// La página nunca enseña en qué se convierte una pieza ni cuántas etapas tiene
// (Juan, 22 de diciembre de 2026: "debe ser secreto ... debe ser misterioso").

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
      <p className="note">{t.estanteria.soloTuya} {t.secreto}</p>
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
  return (
    <>
      {falla && <p className="sheet-error" role="alert">{t.estanteria.sinLector}</p>}
      <section className="card mision-muestra" aria-labelledby={id}>
        <h2 id={id}>{t.muestra.titulo}</h2>
        <p>{t.muestra.texto}</p>
        <p className="note">{t.secreto}</p>
        {!wallet.address && (
          <p className="my-actions">
            <button type="button" disabled={wallet.busy} onClick={() => void wallet.connect()} {...acercarse}>
              {wallet.busy ? todos.wallet.conectando : wallet.connector.practice ? todos.wallet.practica : todos.wallet.conectar}
            </button>
          <EsperaDeXaman />
          </p>
        )}
        {wallet.error && <p className="sheet-error" role="alert">{wallet.error}</p>}
      </section>
      <Arbol piezas={muestra()} deMuestra />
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
  const completa = !deMuestra && terminada(p);
  const pista = deMuestra || p.stage === 0 ? null : pistaDe(p);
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
    <li className="mision" data-estado={p.state} data-etapa={p.stage} data-aspecto={p.stage > 0 ? aspectoDe(p.piece, p.stage) : 0}
        data-completa={completa || undefined} data-pista={pista ?? undefined}
        data-nueva={nuevas.includes(p.piece) || undefined} data-sonando={sonando || undefined}>
      <span className="mision-pedestal">
        <PiezaDeMision pieza={p.piece} etapa={p.stage} size={92} />
        {!deMuestra && <Peldanos pieza={p.piece} etapa={p.stage} />}
      </span>
      <div className="mision-datos">
        <h3>{nombre}</h3>
        <p className="mision-objeto">
          {objeto}
          {!deMuestra && p.stage > 0 && <span className="mision-etapa">{t.pieza.forma(p.stage)}</span>}
          {nuevas.includes(p.piece) && <span className="mision-nueva">{t.pieza.nueva}</span>}
        </p>
        <p>{como}</p>
        {!deMuestra && p.state === "locked" && (
          <p className="note">
            {p.after === "evolve" ? t.pieza.conElPrimerVoto
              : t.pieza.cerrada(t.piezas[p.after!].objeto)}
          </p>
        )}
        {/* Sin números ni barra: solo qué tan cerca se siente el siguiente cambio. */}
        {pista && <p className="mision-pista" data-pista={pista}><i aria-hidden="true" />{t.pieza.pista[pista]}</p>}
        {p.waiting > 0 && p.state === "open" && p.next && <p className="note">{t.pieza.esperan(p.waiting)}</p>}
        {completa && <p className="mision-falta">{t.pieza.completa}</p>}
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
                texto={p.piece === "evolve" && aspectoDe(p.piece, p.stage) >= 4 ? t.compartir.leon : t.compartir.texto(objeto)}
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
