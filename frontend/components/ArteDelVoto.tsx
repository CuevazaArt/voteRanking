"use client";
import { useId, useState } from "react";
import { fetchVoteArt } from "@/lib/api";
import { renglonesDelArte } from "@/lib/arteDelVoto";
import { useTextos } from "./Idioma";

type Leido = Awaited<ReturnType<typeof fetchVoteArt>>;

/**
 * El arte que viaja en la nota de un voto (docs/ARTE_DEL_VOTO.md). Se le pide
 * al lector solo cuando la persona lo abre, y se pinta como texto de ancho
 * fijo, igual que lo enseña la wallet al firmar. Para un lector de pantalla es
 * una imagen con su descripción: el dibujo no se lee letra por letra.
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
          <figure className="arte-figura">
            <pre className="arte-del-voto" role="img" aria-label={t.arteDe(de)}>
              {renglonesDelArte(arte.texto).map((r, i) => (
                <span key={i} className={`arte-${r.tipo}`}>{r.texto}{"\n"}</span>
              ))}
            </pre>
            <figcaption className="note">{t.arteNota}</figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}
