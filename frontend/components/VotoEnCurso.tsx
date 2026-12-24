"use client";
import { soltarVoto, useVotoEnCurso } from "@/lib/votoEnCurso";
import { Enlace, useTextos } from "./Idioma";
import { CopiarDetalles, EsperaDelVoto, EstadoDelRecorrido } from "./Recorrido";

/**
 * La tira que sigue un voto firmado cuando la persona cierra la hoja o se va a
 * otra página (docs/FASES_DEL_VOTO.md). Antes nadie le decía en qué terminó. La
 * región viva está siempre, para que el lector de pantalla oiga lo que cambia.
 */
export default function VotoEnCurso() {
  const { voto, hojaAbierta } = useVotoEnCurso();
  const t = useTextos().voto.hoja.recorrido;
  const v = hojaAbierta ? null : voto;
  return (
    <div className={v ? "tira-voto" : undefined} role={v ? "region" : undefined} aria-label={v ? t.tira.etiqueta : undefined}>
      <div role="status">
        {v && (v.final
          ? <EstadoDelRecorrido estado={v.final === "sin_saber" ? "tarda" : v.final} texto={t.tira[v.final](v.nombre)} />
          : <><p className="tira-de">{t.tira.camino(v.nombre)}</p><EsperaDelVoto camino={v.camino} /></>)}
      </div>
      {v && (
        <div className="tira-acciones">
          {v.final && <Enlace href={v.href} onClick={soltarVoto}>{t.tira.ver}</Enlace>}
          {/* Quitarla no cancela nada: el voto ya está firmado. */}
          <button type="button" className="link-button" onClick={soltarVoto}>{t.tira.quitar}</button>
        </div>
      )}
      {v?.final && v.final !== "exito" && <CopiarDetalles />}
    </div>
  );
}
