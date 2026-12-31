"use client";
import { useState, type ReactNode } from "react";
import { detalles, ESTADO_DE_ESPERA, ESTADOS, esperaDe, sinFondos, type Camino, type Estado } from "@/lib/fases";
import { useEnLinea } from "@/lib/votoEnCurso";
import { Enlace, useTextos } from "./Idioma";

// Los estados de un voto, dichos siempre igual (docs/FASES_DEL_VOTO.md). Quien
// los usa los pone dentro de una región viva: aquí no se anuncia nada.
// `data-estado` es de donde cuelgan el dibujo y el color de cada uno.

/** Un estado: qué pasa ahora y, debajo, qué hacer. */
export function EstadoDelRecorrido({ estado, texto, children }: { estado: Estado; texto: ReactNode; children?: ReactNode }) {
  return (
    <div className="recorrido" data-estado={estado}>
      <p className={ESTADOS[estado].sigue ? "recorrido-texto sigue" : "recorrido-texto"}>{texto}</p>
      {children}
    </div>
  );
}

/** Lo que se dice después de firmar, mientras no se sabe en qué termina. */
export function EsperaDelVoto({ camino }: { camino: Camino }) {
  const t = useTextos().voto.hoja.recorrido;
  const que = esperaDe(camino, useEnLinea());
  return (
    <EstadoDelRecorrido estado={ESTADO_DE_ESPERA[que]} texto={t.espera[que]}>
      {(que === "escribiendo" || que === "en_fila" || que === "sin_fondos") && <p className="note">{t.notas[que]}</p>}
    </EstadoDelRecorrido>
  );
}

/** Dónde conseguir XRP de prueba, si es lo que faltó. Va fuera de la región viva, como los demás enlaces. */
export function EnlaceAlXrpDePrueba({ red }: { red?: string }) {
  const t = useTextos().voto.hoja.recorrido;
  return sinFondos(red) ? <p><Enlace href="/guide/wallet#pasos-titulo" className="button-link secondary">{t.conseguirXrp}</Enlace></p> : null;
}

/** Copia las fases, sus horas y el número del pago. No manda nada: decide el fan. */
export function CopiarDetalles() {
  const t = useTextos().voto.hoja.recorrido.detalles;
  const [aviso, setAviso] = useState("");
  const [aMano, setAMano] = useState("");
  async function copiar() {
    const texto = detalles();
    try {
      await navigator.clipboard.writeText(texto);
      setAviso(t.copiados);
      setAMano("");
    } catch {
      setAviso(t.sinCopiar);
      setAMano(texto); // se puede seleccionar y copiar a mano
    }
  }
  return (
    <div className="recorrido-detalles">
      <button type="button" className="link-button" onClick={() => void copiar()}>{t.copiar}</button>
      <span role="status">{aviso}</span>
      <p className="note">{t.nota}</p>
      {aMano && <pre tabIndex={0}>{aMano}</pre>}
    </div>
  );
}
