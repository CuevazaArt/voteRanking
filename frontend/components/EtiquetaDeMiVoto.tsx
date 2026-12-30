"use client";
import { useTextos } from "./Idioma";

/**
 * "Tu voto" y "2 Empujones tuyos", junto al nombre de su candidato. Cada cosa lleva su
 * etiqueta: juntas en una sola no cabían en un celular, se partían en varios renglones y
 * las letras se salían del óvalo (30 de diciembre de 2026). Solo las ve quien votó.
 */
export default function EtiquetaDeMiVoto({ voto, empujones }: { voto: boolean; empujones: number }) {
  const t = useTextos().voto.mesa;
  const etiquetas = [voto && t.tuVotoGratis, empujones > 0 && t.empujonesTuyos(empujones)].filter((x) => typeof x === "string");
  return <>{etiquetas.map((x) => <span key={x}>{" "}<span className="arena-mine mia">{x}</span></span>)}</>;
}
