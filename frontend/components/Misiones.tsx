"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  deLaRama, destinoDeLaPieza, muestra, pistaDe, RAMAS, temaDe, tarjetaDeLaPieza, terminada,
  type Misiones as Datos, type Pieza,
} from "@/lib/misiones";
import { aspectoDe } from "@/lib/misiones/dibujos";
import { BotonDeTonada, EmblemaDeRama, Peldanos, Tronco } from "./ArteDelArbol";
import BotonCompartir from "./Compartir";
import Estanteria from "./Estanteria";
import { Fecha } from "./Fecha";
import EsperaDeXaman from "./EsperaDeXaman";
import { Enlace, useIdioma, useTextos } from "./Idioma";
import PiezaDeMision from "./PiezaDeMision";
import Rico from "./Rico";
import { useMisiones } from "./useMisiones";
import { useAlAcercarse, useWallet } from "./WalletProvider";
import { rutaDelTema, TROVE } from "@/lib/rutas";

// La pestaña de las misiones (docs/MISIONES.md): la estantería de la persona y,
// debajo, el árbol con lo que pide cada una de las catorce piezas. Sin la sesión
// abierta es una muestra con las catorce en boceto. Sus sellos son la pestaña de
// los trofeos (components/Trofeos.tsx).
// La página nunca enseña en qué se convierte una pieza ni cuántas etapas tiene
// (decisión del 22 de diciembre de 2026: es un secreto y un misterio).

export default function Misiones() {
  const t = useTextos().misiones;
  const estado = useMisiones();
  if (estado.fase === "cargando") return <p className="note" aria-live="polite">{t.estanteria.cargando}</p>;
  if (estado.fase !== "listo") return <Muestra reintentar={estado.fase === "falla" ? estado.reintentar : undefined} />;
  const { datos, nuevas } = estado;
  if (datos.banned) return <p className="sanction-notice" role="status">{t.estanteria.sancionada}</p>;
  return (
    <>
      <Estanteria piezas={datos.pieces} nuevas={nuevas} />
      <Arbol piezas={datos.pieces} nuevas={nuevas} fiesta={datos.party} />
    </>
  );
}

/** Los catorce bocetos de muestra. Con `reintentar`, el lector falló: lo dice y ofrece pedirlo otra vez. */
function Muestra({ reintentar }: { reintentar?: () => void }) {
  const todos = useTextos();
  const t = todos.misiones;
  const wallet = useWallet();
  const acercarse = useAlAcercarse();
  const id = useId();
  return (
    <>
      {reintentar && (
        <>
          <p className="sheet-error" role="alert" data-suena="error">{t.estanteria.sinLector}</p>
          <p className="my-actions"><button type="button" onClick={reintentar}>{todos.acceso.elegir.otraVez}</button></p>
        </>
      )}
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

/** La raíz arriba y, debajo, las cinco ramas abiertas a la vez. */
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
  const crecioCon = deMuestra ? null : temaDe(p);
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
          {/* La pieza que hoy no se puede empezar lo dice junto a su nombre; su renglón dice por qué y qué la abre. */}
          {p.state === "soon" && <span className="mision-cerrada">{t.pieza.pronto}</span>}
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
        {!deMuestra && p.ready && p.stage > 0 && <p className="note">{t.pieza.lista}</p>}
        {p.waiting > 0 && p.state === "open" && p.next && <p className="note">{t.pieza.esperan(p.waiting)}</p>}
        {completa && <p className="mision-falta">{t.pieza.completa}</p>}
        {p.piece === "cook" && fiesta && p.state !== "soon" && (
          <p className="note">
            {fiesta.on ? t.fiesta.ya : <Rico frase={t.fiesta.proxima} con={{ fecha: <Fecha iso={fiesta.starts_at} /> }} />}
          </p>
        )}
        {p.piece === "read" && !deMuestra && p.state === "open" && !completa && (
          <p className="my-actions"><Enlace href={TROVE}>{t.lectura.irAVotos}</Enlace></p>
        )}
        {crecioCon && (
          <p className="note">
            <Rico frase={t.pieza.crecioCon} con={{
              topic: (
                <Enlace href={rutaDelTema(crecioCon.topic)}>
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
