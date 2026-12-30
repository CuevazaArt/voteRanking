"use client";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { leerEdad } from "@/lib/cuenta";
import { anotar } from "@/lib/fases";
import { say } from "@/lib/sound";
import { useTextos } from "./Idioma";

/**
 * La edad de quien vota y conecta con una sola firma (docs/CUENTA.md, sección 6). Es la
 * misma pregunta neutral de Cuenta.tsx, pero va antes de abrir Xaman: después de firmar
 * el voto ya va en camino. La respuesta va al servidor y aquí no se guarda.
 *
 * Es también la pregunta de cada temporada (EdadDeTemporada.tsx), con `titulo`, lo que
 * haya dicho el servidor (`fallo`) y su propio botón de salida.
 */
export default function EdadParaVotar({ alContestar, alVolver, titulo, fallo = "", ocupado = false, volver, alEscribir, children }: {
  alContestar(anos: number): void; alVolver(): void; titulo?: string; fallo?: string; ocupado?: boolean; volver?: string;
  alEscribir?(): void; children?: ReactNode;
}) {
  const todos = useTextos();
  const t = todos.cuenta.edad;
  const una = todos.voto.hoja.unaFirma;
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [mal, setProblema] = useState("");
  const problema = mal || fallo;
  useEffect(() => { anotar("edad", "asked"); say("toca"); campo.current?.focus(); }, []);

  function contestar(e: FormEvent) {
    e.preventDefault();
    if (ocupado) return;
    const edad = leerEdad(texto);
    if (!edad.ok) {
      setProblema(t.numero);
      campo.current?.focus();
      return;
    }
    anotar("edad", "answered");
    alContestar(edad.anos);
  }

  return (
    <form className="edad-para-votar" onSubmit={contestar} noValidate>
      {titulo && <h3>{titulo}</h3>}
      <p className="edad-mundo">{t.mundo}</p>
      <label htmlFor={`${id}-edad`}>{t.campo}</label>
      <input id={`${id}-edad`} ref={campo} className="age-field" type="text" inputMode="numeric" autoComplete="off" maxLength={3}
             value={texto} aria-describedby={`${id}-nota${problema ? ` ${id}-problema` : ""}`} aria-invalid={problema ? true : undefined}
             onChange={(e) => { setTexto(e.target.value); setProblema(""); alEscribir?.(); }} />
      <p id={`${id}-nota`} className="note">{t.nota}{titulo ? "" : ` ${una.porQueAhora}`}</p>
      {problema && <p id={`${id}-problema`} className="sheet-error" role="alert">{problema}</p>}
      {children}
      <div className="sheet-actions">
        <button type="submit" disabled={ocupado}>{t.seguir}</button>
        <button type="button" className="secondary" onClick={alVolver}>{volver ?? una.volver}</button>
      </div>
    </form>
  );
}
