"use client";
import type { ReactNode } from "react";
import BotonCompartir from "./Compartir";
import { Enlace, useTextos } from "./Idioma";
import { rutaDeLaSala } from "@/lib/rutas";

// Compartir y conversar, juntos y a la vista (pedido del 23 de diciembre de 2026:
// los botones del foro y de compartir en redes van cerca, en esa interfaz).
// Los dos hablan del mismo tema: van en el teatro de la portada, en su
// cinta y en la hoja del voto.
type Props = {
  topic: string;
  /** Lo que se comparte, sin idioma delante, y con qué texto. */
  destino: string;
  texto: string;
  /** De qué se trata, para el encabezado de la hoja de compartir. */
  sobre: string;
  /** Al irse a la Sala del jurado (la hoja del voto se cierra). */
  alSalir?(): void;
  /** La guía de después de votar señala el botón de compartir. */
  toca?: boolean;
  alCompartir?(): void;
  /** Pide la imagen al mostrarse, sin esperar a que el dedo se acerque: aquí compartir es lo más probable. */
  prepararYa?: boolean;
  /** Otro nombre para el botón de compartir. */
  children?: ReactNode;
};

export default function CompartirYForo({ topic, destino, texto, sobre, alSalir, toca, alCompartir, prepararYa, children }: Props) {
  const todos = useTextos();
  return (
    <div className="juntos">
      <BotonCompartir destino={destino} texto={texto} sobre={sobre} toca={toca} alCompartir={alCompartir} prepararYa={prepararYa}>{children}</BotonCompartir>
      <Enlace href={rutaDeLaSala(topic)} className="button-link juntos-foro" onClick={alSalir}>
        <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" focusable="false">
          <path fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"
                d="M4 5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM20 9a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1v3l-4-3h-4" />
        </svg>
        {/* Corto, para que quepan los dos en la misma línea de un celular; completo, para quien lo oye. */}
        <span aria-hidden="true">{todos.cabecera.navegacion.foro}</span><span className="sr-only">{todos.cinta.mandos.hablar}</span>
      </Enlace>
    </div>
  );
}
