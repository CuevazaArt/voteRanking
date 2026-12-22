"use client";
import { useEffect, useState } from "react";
import { alCambiarDisfraz, disfrazDe, disfrazProbado, IDS_DE_DISFRAZ, probarDisfraz, type IdDeDisfraz } from "@/lib/disfraces";
import { cue } from "@/lib/sound";
import { useDisfraz } from "@/lib/usarDisfraz";
import { Guirnalda } from "./Banderines";
import { useTextos } from "./Idioma";

// El probador de la página /identity: deja ver cada disfraz sin esperar a su
// temporada. Lo que alguien se prueba se queda en su navegador y no cambia
// nada para los demás. Son botones de radio: uno siempre está puesto.
export default function Probador() {
  const t = useTextos().disfraces;
  const puesto = useDisfraz();
  // Lo que toca hoy y si la persona trae otro puesto: solo se sabe en el navegador.
  const [hoy, setHoy] = useState<IdDeDisfraz | null>(null);
  const [probado, setProbado] = useState<IdDeDisfraz | null>(null);
  useEffect(() => {
    const leer = () => { setHoy(disfrazDe(new Date())); setProbado(disfrazProbado()); };
    leer();
    return alCambiarDisfraz(leer);
  }, []);

  const elegir = (id: IdDeDisfraz) => {
    probarDisfraz(id === hoy ? null : id);
    cue("tap");
  };

  return (
    <div className="probador">
      <div role="radiogroup" aria-label={t.grupo} className="probador-lista">
        {IDS_DE_DISFRAZ.map((id) => (
          <label key={id} className="probador-opcion" data-puesto={puesto === id ? "true" : undefined}>
            <input type="radio" name="disfraz" value={id} checked={puesto === id} onChange={() => elegir(id)} />
            <span className="probador-muestra"><Guirnalda disfraz={id} cuantos={4} muestra /></span>
            <strong>{t.nombres[id]}</strong>
            <span className="note">{t.fechas[id]}</span>
            {hoy === id && <span className="probador-hoy">{t.hoy}</span>}
          </label>
        ))}
      </div>
      <p className="probador-dice" role="status">
        {hoy === null ? "\u00a0" : probado && probado !== hoy ? t.probando(t.nombres[probado]) : t.deHoy(t.nombres[hoy])}
      </p>
      {probado && probado !== hoy && (
        <button type="button" className="secondary" onClick={() => { probarDisfraz(null); cue("tap"); }}>{t.volver}</button>
      )}
    </div>
  );
}
