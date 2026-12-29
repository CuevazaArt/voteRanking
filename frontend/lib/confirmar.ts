// La pregunta antes de borrar (docs/ACCESIBILIDAD.md, "One confirmation sheet").
// Decisión del 28 de diciembre de 2026: el sitio confirma con un solo estilo, y
// todo lo que borra pregunta antes. Antes había dos: el aviso del navegador
// (`window.confirm`) en unos lugares y hojas propias en otros, y varias acciones
// borraban sin preguntar.
//
// Aquí vive la pregunta abierta; la hoja que la pinta es una sola y va en la
// plantilla (components/HojaDeConfirmar.tsx). Quien borra algo la pide así:
//
//   if (!(await confirmar({ accion: t.quitar, texto: t.confirmar }))) return;
//
// `window.confirm` no vuelve a `components` ni a `app`: lo cuida confirmar.test.ts.
import type { ReactNode } from "react";

export type Pregunta = {
  /** El título de la hoja. Si falta, es el mismo letrero que `accion`. */
  titulo?: string;
  /** Qué pasa si sigue: una frase corta o, si hace falta, una lista. */
  texto: ReactNode;
  /** Lo que dice el botón que sí lo hace. Dice qué hace ("Borrar foto"), nunca "Aceptar". */
  accion: string;
  /** Lo que dice el botón que no hace nada. Si falta, "Cancelar". */
  quedarse?: string;
};

export type PreguntaAbierta = Pregunta & {
  /** La hoja contesta una vez, al cerrarse: `true` solo si se tocó el botón que sí lo hace. */
  responder(si: boolean): void;
};

let abierta: PreguntaAbierta | null = null;
const oyentes = new Set<() => void>();
const poner = (nueva: PreguntaAbierta | null) => { abierta = nueva; oyentes.forEach((f) => f()); };

/**
 * Abre la hoja y espera la respuesta. `true` solo si la persona tocó el botón que
 * sí lo hace; con Cancelar, Escape o un toque afuera, `false`. Si llega otra
 * pregunta con una abierta, la primera se contesta con `false`.
 */
export function confirmar(pregunta: Pregunta): Promise<boolean> {
  abierta?.responder(false);
  return new Promise((listo) => {
    const esta: PreguntaAbierta = {
      ...pregunta,
      responder(si) {
        if (abierta !== esta) return;
        poner(null);
        listo(si);
      },
    };
    poner(esta);
  });
}

/** Para la hoja: avisa cuando cambia la pregunta abierta. Devuelve cómo dejar de oír. */
export const oirPregunta = (f: () => void): (() => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const preguntaAbierta = (): PreguntaAbierta | null => abierta;
