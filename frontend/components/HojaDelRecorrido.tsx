"use client";
import { ESTADO_DE_ESPERA, esperaDe, sinFondos } from "@/lib/fases";
import { soltarVoto, useEnLinea, type VotoEnCurso } from "@/lib/votoEnCurso";
import EscenaDelVoto from "./EscenaDelVoto";
import Hoja from "./Hoja";
import { Enlace, useTextos } from "./Idioma";
import { CopiarDetalles, EnlaceAlXrpDePrueba, EsperaDelVoto, EstadoDelRecorrido } from "./Recorrido";

/** En qué va, o en qué terminó, un voto ya firmado cuando la hoja del voto se cerró
 * (docs/FASES_DEL_VOTO.md). La abre la barra, que mientras tanto lo resume. */
export default function HojaDelRecorrido({ voto: v, onClose }: { voto: VotoEnCurso; onClose(): void }) {
  const t = useTextos().voto.hoja.recorrido;
  const enLinea = useEnLinea();
  const final = v.final && (v.final === "sin_saber" ? "tarda" : v.final);
  return (
    <Hoja titulo={t.tira.etiqueta} bajo={v.nombre} onClose={onClose}>
      <EscenaDelVoto key={v.id} estado={final || ESTADO_DE_ESPERA[esperaDe(v.camino, enLinea)]} />
      <div role="status" className="sheet-status">
        {v.final && final
          ? <EstadoDelRecorrido estado={final} texto={t.tira[v.final === "no_entro" && sinFondos(v.camino.red) ? "sin_fondos" : v.final](v.nombre)} />
          : <EsperaDelVoto camino={v.camino} />}
      </div>
      {(!v.final || v.final === "no_entro") && <EnlaceAlXrpDePrueba red={v.camino.red} />}
      {v.final && v.final !== "exito" && <CopiarDetalles />}
      <div className="sheet-actions">
        {v.final && <Enlace href={v.href} className="button-link" onClick={() => { soltarVoto(); onClose(); }}>{t.tira.ver}</Enlace>}
        {/* Quitarlo no cancela nada: el voto ya está firmado. */}
        <button type="button" className="secondary" onClick={() => { soltarVoto(); onClose(); }}>{t.tira.quitar}</button>
      </div>
    </Hoja>
  );
}
