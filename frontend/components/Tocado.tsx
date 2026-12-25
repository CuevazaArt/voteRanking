"use client";
import { useEffect } from "react";
import { anotarToque, temaParaElCandidato, ultimo } from "@/lib/ultimo";
import { useIdioma } from "./Idioma";

/**
 * Para las páginas que arma el servidor: abrir esta es tocar ese tema, o ese
 * candidato, y queda cargado en la barra (docs/ACCESO_RAPIDO.md). No pinta nada.
 * `temas`: dónde se puede votar por él, del más movido al menos.
 */
export default function Tocado({ temas, candidate, name }: {
  temas: readonly { galaxy: string; topic: string; title: string }[]; candidate?: string; name?: string;
}) {
  const lang = useIdioma();
  const cuales = JSON.stringify(temas); // llega nuevo en cada vuelta del servidor, aunque diga lo mismo
  useEffect(() => {
    const tema = temaParaElCandidato(ultimo(), JSON.parse(cuales) as typeof temas);
    if (tema) anotarToque({ ...tema, candidate, name, lang });
  }, [cuales, candidate, name, lang]);
  return null;
}
