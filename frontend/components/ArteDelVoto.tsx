"use client";
import { useId, useState } from "react";
import { fetchVoteArt } from "@/lib/api";
import { renglonesDelArte, type RenglonDeArte } from "@/lib/arteDelVoto";
import { LADO_DEL_QR, RENGLONES_DEL_QR, type QrDelVoto } from "@/lib/qrDelVoto";
import { useTextos } from "./Idioma";

type Leido = Awaited<ReturnType<typeof fetchVoteArt>>;

/**
 * El arte que viaja en la nota de un voto (docs/ARTE_DEL_VOTO.md). Se le pide
 * al lector solo cuando la persona lo abre, y se pinta como texto de ancho
 * fijo, igual que lo enseña la wallet al firmar. Para un lector de pantalla es
 * una imagen con su descripción: el dibujo no se lee letra por letra.
 *
 * El voto puede llevar además un QR hacia la web (docs/QR_DEL_VOTO.md), en una
 * nota aparte, en bits. Aquí se pinta con cuadritos de verdad, oscuros sobre
 * fondo cempasúchil, debajo del dibujo: el dibujo grande y el QR chico, con a
 * dónde lleva escrito al lado. Es la forma que Juan eligió el 28 de diciembre
 * de 2026. La otra, con el QR en letras dentro del dibujo, ya no se escribe,
 * pero un voto quedó así en la red: ese se sigue pintando en su lugar del texto.
 */
export default function ArteDelVoto({ cadena, tx, de }: { cadena: string; tx: string | null | undefined; de: string }) {
  const t = useTextos().cadena;
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [arte, setArte] = useState<Leido | null>(null);
  if (!tx) return null;
  const alternar = () => {
    const abre = !abierto;
    setAbierto(abre);
    if (abre && (arte === null || arte.estado === "falla")) {
      setArte(null);
      void fetchVoteArt(cadena, tx).then(setArte);
    }
  };
  const qr = arte?.estado === "arte" ? arte.qr : null;
  return (
    <div className="my-arte">
      <button
        type="button" className="link-button" aria-expanded={abierto} aria-controls={id} onClick={alternar}
        aria-label={`${abierto ? t.ocultarArte : t.verArte}: ${de}`}
      >
        {abierto ? t.ocultarArte : t.verArte}
      </button>
      <div id={id} hidden={!abierto}>
        {abierto && arte === null && <p className="note" role="status">{t.leyendoArte}</p>}
        {abierto && arte?.estado === "sin" && <p className="note">{t.sinArte}</p>}
        {abierto && arte?.estado === "falla" && <p className="note" role="status">{t.arteFalla}</p>}
        {abierto && arte?.estado === "arte" && (
          <figure className="arte-figura" data-qr={qr?.forma}>
            <pre className="arte-del-voto" role="img" aria-label={t.arteDe(de)}>
              {qr?.forma === "letters" ? <ConQrEnLetras texto={arte.texto} qr={qr} /> : <Renglones renglones={renglonesDelArte(arte.texto)} />}
            </pre>
            {qr?.forma === "bits" && (
              <div className="arte-qr-aparte">
                <QrPintado cuadritos={qr.cuadritos} aire={4} className="arte-qr-chico" nombre={t.arteQrAlt} />
                <p className="arte-qr-dice">
                  <span className="arte-qr-abre">{t.arteQrAbre}</span>
                  <strong className="arte-qr-sitio">{SITIO}</strong>
                  <span className="note">{t.arteQrPintado}</span>
                </p>
              </div>
            )}
            <figcaption className="note">
              {t.arteNota}{qr?.forma === "letters" && <> {t.arteQrLetras}</>}
            </figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}

/** A dónde lleva el QR, como se escribe la marca: igual en todos los idiomas. */
const SITIO = "voteRanking.app";

function Renglones({ renglones }: { renglones: RenglonDeArte[] }) {
  return <>{renglones.map((r, i) => <span key={i} className={`arte-${r.tipo}`}>{r.texto}{"\n"}</span>)}</>;
}

/** Aire a los lados del QR en letras, en letras: dos a la izquierda (las deja la pieza) y una a la derecha. */
const AIRE_IZQ = 2;
const AIRE_DER = 1;

/**
 * El arte con el QR en letras. Los renglones del QR, con el renglón vacío de
 * arriba y el de abajo, se parten en dos: a la izquierda el retrato, como
 * texto, y a la derecha el QR pintado, del mismo ancho y alto que ocupan sus
 * letras. Así no depende de cómo dibuje cada letra los medios bloques.
 */
function ConQrEnLetras({ texto, qr }: { texto: string; qr: Extract<QrDelVoto, { forma: "letters" }> }) {
  const renglones = renglonesDelArte(texto);
  // El renglón de arriba y el de abajo solo entran en el fondo si están vacíos.
  const arriba = qr.renglon > 0 && renglones[qr.renglon - 1].texto.trim() === "" ? 1 : 0;
  const fin = qr.renglon + RENGLONES_DEL_QR;
  const abajo = fin < renglones.length && renglones[fin].texto.trim() === "" ? 1 : 0;
  const izq = Math.min(AIRE_IZQ, qr.columna);
  const corte = qr.columna - izq;
  const lado = renglones.slice(qr.renglon - arriba, fin + abajo);
  return (
    <>
      <Renglones renglones={renglones.slice(0, qr.renglon - arriba)} />
      <span className="arte-qr-bloque">
        <span className="arte-dibujo arte-qr-lado">{lado.map((r) => r.texto.slice(0, corte).padEnd(corte)).join("\n")}</span>
        <QrPintado
          cuadritos={qr.cuadritos} className="arte-qr-en-letras"
          izq={izq} der={AIRE_DER} arriba={2 * arriba} abajo={2 * abajo + 1}
          estilo={{ width: `${izq + LADO_DEL_QR + AIRE_DER}ch`, height: `calc(${lado.length} * var(--renglon))` }}
        />
      </span>
      <Renglones renglones={renglones.slice(fin + abajo)} />
    </>
  );
}

/**
 * Un QR pintado con sus cuadritos: oscuros sobre fondo cempasúchil, el color
 * que Juan eligió el 26 de diciembre de 2026 ("usa el fondo cempasuchil"). Un
 * QR se lee cuando lo claro es el fondo, y ese fondo lo rodea como su aire.
 */
function QrPintado({ cuadritos, aire = 0, izq = aire, der = aire, arriba = aire, abajo = aire, className, estilo, nombre }: {
  cuadritos: boolean[][]; aire?: number; izq?: number; der?: number; arriba?: number; abajo?: number;
  className: string; estilo?: React.CSSProperties; nombre?: string;
}) {
  const ancho = izq + LADO_DEL_QR + der;
  const alto = arriba + LADO_DEL_QR + abajo;
  // Un trazo por renglón: los cuadritos oscuros seguidos se pintan de un jalón, sin rayas entre ellos.
  const trazo = cuadritos.map((renglon, y) => {
    let d = "";
    for (let x = 0; x < renglon.length; x++) {
      if (!renglon[x]) continue;
      let hasta = x;
      while (hasta + 1 < renglon.length && renglon[hasta + 1]) hasta++;
      d += `M${izq + x} ${arriba + y}h${hasta - x + 1}v1h-${hasta - x + 1}z`;
      x = hasta;
    }
    return d;
  }).join("");
  return (
    <svg
      className={`arte-qr ${className}`} style={estilo} viewBox={`0 0 ${ancho} ${alto}`} preserveAspectRatio="none"
      shapeRendering="crispEdges" {...(nombre ? { role: "img", "aria-label": nombre } : { "aria-hidden": true })}
    >
      <rect className="arte-qr-fondo" width={ancho} height={alto} />
      <path className="arte-qr-tinta" d={trazo} />
    </svg>
  );
}
