"use client";
import { useId } from "react";
import { useRuta, useTextos } from "@/components/Idioma";
import Rico from "@/components/Rico";
import { useWallet } from "@/components/WalletProvider";
import { ESCRITURAS, type Escritura } from "@/lib/escritura";
import { AGENTES } from "@/lib/rutas";

// Cómo se escribió un mensaje (docs/AGENTES.md): la etiqueta de quien se ayudó
// con una IA y el sello de quien lo hizo con sus palabras. Las elige quien
// escribe, si quiere. Cada una se distingue por su dibujo, su texto y su borde,
// no solo por el color, y ninguna se pinta como premio ni como castigo.

/** Un lápiz para las propias palabras y un destello para la ayuda de una IA. */
function Dibujo({ de }: { de: Escritura }) {
  return (
    <svg viewBox="0 0 20 20" width={18} height={18} aria-hidden="true" focusable="false">
      {de === "own_words"
        ? <path fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinejoin="round" strokeLinecap="round" d="M4 16l.8-3.6L13.2 4a1.7 1.7 0 0 1 2.4 0l.4.4a1.7 1.7 0 0 1 0 2.4L7.6 15.2zM11.6 5.6l2.8 2.8" />
        : <path fill="currentColor" d="M8.5 3.5q.6 5.4 6 6-5.4.6-6 6-.6-5.4-6-6 5.4-.6 6-6zM15.5 2.5q.3 2.2 2.5 2.5-2.2.3-2.5 2.5-.3-2.2-2.5-2.5 2.2-.3 2.5-2.5zM15.5 13q.3 2.2 2.5 2.5-2.2.3-2.5 2.5-.3-2.2-2.5-2.5 2.2-.3 2.5-2.5z" />}
    </svg>
  );
}

/** Junto al nombre de quien escribe. Lo declara esa persona: el lector de pantalla lo dice así. */
export function MarcaDeEscritura({ de }: { de?: Escritura | null }) {
  const t = useTextos().foro.escritura;
  if (!de || !(de in t.marcas)) return null;
  return (
    <span className="escrito" data-de={de}>
      <Dibujo de={de} /><span>{t.marcas[de]}</span><span className="sr-only"> ({t.dice[de]})</span>
    </span>
  );
}

/** El campo para decirlo. No se ofrece con un lector que no lo guarda. */
export function ElegirEscritura({ valor, onCambio }: { valor?: Escritura; onCambio: (de?: Escritura) => void }) {
  const todos = useTextos();
  const t = todos.foro.escritura;
  const ruta = useRuta();
  const { rules } = useWallet();
  const id = useId();
  if (!rules?.written) return null;
  return (
    <fieldset className="como-se-escribio" aria-describedby={`${id}-nota`}>
      <legend>{t.titulo}</legend>
      <div className="como-opciones">
        {([undefined, ...ESCRITURAS] as const).map((de) => (
          <label key={de ?? "nada"} data-de={de}>
            <input type="radio" name={`${id}-como`} checked={valor === de} onChange={() => onCambio(de)} />
            {de && <Dibujo de={de} />}
            <span>{de ? t.opciones[de] : t.nada}</span>
          </label>
        ))}
      </div>
      {/* En otra pestaña: no todos los campos guardan lo escrito al salir. */}
      <p id={`${id}-nota`} className="note">
        <Rico frase={t.nota} con={{ agentes: (texto) => (
          <a href={ruta(AGENTES)} target="_blank" rel="noopener">{texto}<span className="sr-only"> ({todos.compartir.nuevaPestana})</span></a>
        ) }} />
      </p>
    </fieldset>
  );
}
